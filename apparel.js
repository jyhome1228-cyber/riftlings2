// Skin a continuous sleeve or trouser leg across the same hinge used
// by the gameplay rig. This avoids two separate rounded mesh caps
// hanging out of the joint during a bent pose.
import * as T from 'three'
import {form} from './detail.js'
const {smoothstep:ss}=T.MathUtils
const {exp,abs,sin,cos,sqrt}=Math
const bell=(x,w)=>exp(-((x/w)**2))
function garmentGeometry(material,upper,lower,side,width,cut,leg){
 const raw=lower.filter(r=>r[0]<-.003).map(([y,w,d,z=0,x=0,f=0])=>[y-cut,w*width,d*width,z,x*side,f])
 raw.push(...upper.filter(r=>r[0]>=-cut).map(([y,w,d,z=0,x=0,f=0])=>[y,w*width,d*width,z,x*side,f]))
 // Extra samples in areas that fold in a deep kneel or elbow bend.
 const rows=[]
 for(let k=0;k<raw.length-1;k++){
  const a=raw[k],b=raw[k+1],n=Math.max(1,Math.ceil((b[0]-a[0])/.022))
  for(let j=0;j<n;j++)rows.push(a.map((v,c)=>T.MathUtils.lerp(v,b[c],j/n)))
 }
 rows.push(raw.at(-1))
 const temp=new T.Group()
 const swivel=leg?.088:.069
 const seam=(y,s,c)=>{
  const h=bell(y+cut,swivel)
  const rib=h*(.0022*sin((y+cut)*115+2.7*s*side)+.0017*cos((y+cut)*78-2.5*c))+.0012*(1-h)*sin(y*86+s*side*5)
  const crease=leg?.0048*(1-h)*Math.pow(abs(c),18):.0012*(1-h)*Math.pow(abs(s),12)
  return [rib,crease]
 }
 const shape=form(temp,material,rows,20,seam).geometry
 const {position:p,uv}=shape.attributes,n=p.count
 const indices=new Uint16Array(4*n),weights=new Float32Array(4*n),rgb=new Float32Array(3*n)
 for(let k=0;k<n;k++){
  const y=p.getY(k),x=p.getX(k),z=p.getZ(k)
  const w=1-ss(y,-cut-swivel,-cut+swivel)
  indices[k*4+1]=1;weights[k*4]=1-w;weights[k*4+1]=w
  const h=bell(y+cut,swivel),cloth=.971-.102*bell(y+cut+.021,.008)*h-
   .115*bell(x*side+.055,.033)-.061*bell(z,.035)
  rgb[3*k]=rgb[3*k+1]=rgb[3*k+2]=cloth
  if(material.map)uv.setX(k,(k%21)/20*(leg?2:1)/material.map.repeat.x)
 }
 shape.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
 shape.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
 shape.setAttribute('color',new T.BufferAttribute(rgb,3))
 // Two opposed cloth-compression morphs, driven by the real hinge
 // axis. Fold crests only appear inside a bent joint, and fade as
 // the arm or knee straightens. Skinning weights stay unchanged.
 shape.morphTargetsRelative=true
 shape.morphAttributes.position=[-1,1].map(sign=>{
  const a=new Float32Array(n*3)
  for(let k=0;k<n;k++){
   const y=p.getY(k),x=p.getX(k),z=p.getZ(k)
   const radius=Math.max(.008,sqrt(x*x+z*z)),s=x/radius,c=z/radius
   const zone=bell(y+cut,swivel*.87)
   const compress=ss(c*sign,-.12,.72)
   const ridge=(leg?.0069:.0057)*zone*compress*
    (.32+.68*cos((y+cut)*(leg?132:168)+s*side*3.6))
   a[3*k]=s*ridge;a[3*k+1]=.0025*zone*compress*sin((y+cut)*114+3*s*side)
   a[3*k+2]=c*ridge
  }
  return new T.BufferAttribute(a,3)
 })
 // Rotating either side of a two-bone limb preserves distance from
 // the hinge. Linear blending stays inside the same ball. Allow another
 // 2 cm for both compression morphs and roundoff.
 let radiusSq=0
 for(let k=0;k<n;k++){
  const x=p.getX(k),y=p.getY(k)+cut,z=p.getZ(k)
  radiusSq=Math.max(radiusSq,x*x+y*y+z*z)
 }
 shape.userData.hingeRadius=sqrt(radiusSq)+.02
 return shape
}
// Animation only varies the skeleton and morph weights, never the sewn
// surface. Cache by both cut profiles and their exact fitting parameters.
const patterns=new WeakMap()
export function fittedShell(parent,joint,material,upper,lower,side,width,kind){
 const cut=abs(joint.position.y),leg=kind==='leg'
 let matches=patterns.get(upper)
 if(!matches)patterns.set(upper,matches=new WeakMap())
 let sizes=matches.get(lower)
 if(!sizes)matches.set(lower,sizes=new Map())
 const key=[leg,side,width,cut,material.map?.repeat.x].join('/')
 let shape=sizes.get(key)
 if(!shape){
  shape=garmentGeometry(material,upper,lower,side,width,cut,leg)
  sizes.set(key,shape)
 }
 const mesh=new T.SkinnedMesh(shape,material)
 mesh.name=leg?'Tailored trouser leg':'Tailored sleeve'
 const root=new T.Bone(),hinge=new T.Bone()
 mesh.add(root);root.add(hinge);hinge.position.copy(joint.position)
 mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton([root,hinge]))
 // Avoid CPU skinning thousands of vertices for first-frame sorting.
 const radius=shape.userData.hingeRadius
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,-cut,0),radius)
 const axis=new T.Vector3()
 parent.add(mesh)
 // Ragdolls and pose overrides can move a joint after the ordinary
 // animation pass. Always take the actual pose at world transform time.
 const update=mesh.updateMatrixWorld
 mesh.updateMatrixWorld=function(force){
  hinge.position.copy(joint.position);hinge.quaternion.copy(joint.quaternion)
  mesh.boundingSphere.radius=radius+joint.position.distanceTo(mesh.boundingSphere.center)
  axis.set(0,-1,0).applyQuaternion(joint.quaternion)
  const compression=ss(1+axis.y,.035,.7)
  mesh.morphTargetInfluences[0]=compression*ss(-axis.z,-.05,.48)
  mesh.morphTargetInfluences[1]=compression*ss(axis.z,-.05,.48)
  update.call(this,force)
 }
 return mesh
}
