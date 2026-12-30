// A continuous skin mesh for each hand, with metacarpal, PIP and DIP
// joints. The external grip pivots remain the controls used by the IK.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {form} from './detail.js'
const {clamp,smoothstep:ss}=T.MathUtils
const {abs,sin,exp,PI}=Math
const bell=(v,s)=>exp(-((v/s)**2))

// The topology, crease colours and bind weights are identical for every
// actor of a given handedness. Only the skeleton and skin tint are per actor.
const handShapes=new Map()
export function articulatedHand(hand,j,skin,group){
 const fingers=group(hand,0,-.09,0),thumb=group(hand,-j*.025,-.055,.04)
 let geometry=handShapes.get(j)
 const frame=new T.Group(),pieces=[],bones=[]
 const bone=(parent,x=0,y=0,z=0)=>{
  const b=new T.Bone();b.position.set(x,y,z);parent.add(b)
  bones.push(b);return b
 }
 const carpus=bone(frame),row=bone(carpus,0,-.09,0)
 const thumbBase=bone(carpus,-j*.025,-.055,.04)
 const digits=[]
 // Build all vertices and skin weights in the detached wrist space.
 function piece(rings,cols,weight,color){
  if(geometry)return
  const m=form(frame,skin,rings,cols),g=m.geometry,a=g.attributes.position
  const n=a.count,indices=new Uint16Array(4*n),weights=new Float32Array(4*n),rgb=new Float32Array(3*n)
  for(let i=0;i<n;i++){
   const r=Math.floor(i/(cols+1)),theta=2*PI*((i%(cols+1))/cols-.5)
   const [b,c,t]=weight(r,a.getY(i))
   indices[4*i]=bones.indexOf(b);indices[4*i+1]=bones.indexOf(c||b)
   weights[4*i]=1-t;weights[4*i+1]=t
   rgb.set(color(r,theta,a.getY(i)),3*i)
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  frame.remove(m);pieces.push(g)
 }
 const flesh=(v=1)=>[v,v*.983,v*.964]
 // The palm narrows at the carpal bones, with the thenar mound on the
 // thumb side and the heads of the metacarpals beneath the knuckle row.
 piece([[-.106,.014,.031],[-.099,.02,.038],[-.087,.024,.041],[-.072,.023,.043],[-.055,.026,.042,-.002],
  [-.04,.027,.039,-.002],[-.025,.025,.034,-.003],[-.01,.023,.03,-.002],
  [.011,.026,.029],[.029,.028,.033],[.038,.021,.025]],18,()=>[carpus,null,0],
  (r,a,y)=>{
   const valleys=bell(y+.083,.019)*bell(sin(a)+j*.25,.4)
   const folds=(bell(y+.061-.006*sin(a),.0018)+.8*bell(y+.036+.004*sin(a),.00165))*Math.max(0,-j*sin(a))
   return flesh(.995-.075*valleys-.112*folds)
  })
 for(let f=0;f<4;f++){
  // Little, ring, middle, index. Preserve the existing .062 m grip row.
  const z=(f-1.5)*.0207,L=[.061,.074,.082,.076][f],scale=[.8,.96,1,.96][f]
  const m=L*.49,d=L*.78
  const baseY=-.09+[.003,-.001,-.003,0][f]
  const a=bone(row,0,baseY+.09,z),b=bone(a,0,-m,0),c=bone(b,0,m-d,0)
  digits.push([a,b,c])
  if(geometry)continue
  const profile=[[1,.001,.003],[.985,.0048,.0062],[.95,.0072,.0075],[.88,.0081,.0087],
    [.79,.0086,.0088],[.735,.0091,.0092],[.64,.0084,.0088],[.54,.0085,.0085],
    [.49,.0104,.0098],[.425,.0099,.0093],[.33,.0088,.009],[.18,.0099,.010],[.07,.011,.0105],[-.11,.0092,.0094]]
  const rings=profile.map(([t,w,h])=>[baseY-t*L,scale*w,scale*h,z,0])
  piece(rings,14,(r)=>{
   const t=profile[r][0]*L
   if(t<m-.005)return t<.003?[carpus,a,ss(t,-.007,.003)]:[a,null,0]
   if(t<m+.005)return [a,b,ss(t,m-.005,m+.005)]
   if(t<d-.004)return [b,null,0]
   if(t<d+.004)return [b,c,ss(t,d-.004,d+.004)]
   return [c,null,0]
  },(r,angle)=>{
   const t=profile[r][0],back=j*sin(angle),nail=ss(t,.805,.84)*(1-ss(t,.956,.993))*ss(back,.30,.7)
   const crease=(bell(t-.47,.023)+.8*bell(t-.778,.021))*Math.max(0,-back)
   const socket=bell(t-.07,.11)*(1-abs(back))
   const v=1-.14*crease-.075*socket
   return [v+.105*nail,.98*v+.15*nail,.96*v+.18*nail]
  })
 }
 // Opposable thumb, with a wide root and a separate last joint.
 const tip=bone(thumbBase,0,-.026,0)
 const hx=-j*.025,hz=.04,hy=-.055
 const tp=[[.051,.002,.003],[.048,.007,.008],[.039,.0105,.0098],[.03,.011,.011],[.025,.0125,.012],[.019,.0118,.012],[.008,.014,.015],[-.007,.017,.018],[-.016,.008,.01]]
 piece(tp.map(([d,w,h])=>[hy-d,w,h,hz,hx]),16,(r)=>{
  const d=tp[r][0]
  if(d<.003)return [carpus,thumbBase,ss(d,-.014,.003)]
  if(d<.021)return [thumbBase,null,0]
  if(d<.031)return [thumbBase,tip,ss(d,.021,.031)]
  return [tip,null,0]
 },(r,a)=>{
  const d=tp[r][0],nail=ss(d,.033,.038)*(1-ss(d,.047,.05))*ss(j*sin(a),.32,.72)
  const v=1-.133*bell(d-.027,.0019)*abs(sin(a))
  return [v+.1*nail,v*.98+.15*nail,v*.96+.16*nail]
 })
 if(!geometry){
  geometry=mergeGeometries(pieces)
  handShapes.set(j,geometry)
  for(const g of pieces)g.dispose()
 }
 const material=skin.clone();material.vertexColors=true
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.name='Articulated hand'
 frame.remove(carpus);mesh.add(carpus)
 mesh.updateMatrixWorld(true)
 mesh.bind(new T.Skeleton(bones))
 // The .09 m knuckle offset plus the longest finger, grip displacement
 // and palm thickness fit within this wrist-centred sphere. Supplying it
 // also prevents a CPU skinning pass for depth sorting on first use.
 mesh.boundingSphere=new T.Sphere(new T.Vector3(),.26)
 hand.add(mesh)
 function close(){
  const grip=clamp(abs(fingers.rotation.z)/2.15,0,1)
  row.position.copy(fingers.position);row.quaternion.copy(fingers.quaternion)
  for(let i=0;i<4;i++){
   const [a,b,c]=digits[i],bias=(1.5-i)
   a.rotation.set(.018*bias*(1-grip),.019*bias*(1-grip),-j*(.065+.146*grip)*(1+.06*bias))
   b.rotation.z=-j*(.125+(.88+.055*bias)*grip)
   c.rotation.z=-j*(.074+(.48+.023*bias)*grip)
  }
  thumb.position.y=-.055-.016*grip
  thumb.rotation.x=-.095+1.16*grip
  thumb.rotation.z=-j*(.19+.129*grip)
  thumbBase.position.copy(thumb.position);thumbBase.quaternion.copy(thumb.quaternion)
  tip.rotation.z=-j*(.08+.36*grip)
 }
 close()
 return {fingers,thumb,close}
}
