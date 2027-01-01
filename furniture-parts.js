import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {upholsteredFoam} from './studio-seat.js'
import {chipShadows,supported} from './debris.js'

const V=T.Vector3,Q=T.Quaternion,{PI,sin,cos}=Math
const steel=0x52616b,black=0x18202a,alloy=0xb5c0c6
const box=(w,h,d)=>new T.BoxGeometry(w,h,d)
const rod=(r,h)=>new T.CylinderGeometry(r,r,h,10)
function paint(g,color,x=0,y=0,z=0){
 const face=g.index?g.toNonIndexed():g
 const n=face.attributes.position.count,colors=new Float32Array(3*n)
 const tint=new T.Color(color)
 for(let i=0;i<n;i++)tint.toArray(colors,3*i)
 face.setAttribute('color',new T.BufferAttribute(colors,3))
 return face.translate(x,y,z)
}

// Assemble the two sides of a fractured LCD along a shared jagged seam. The
// inactive glass stays in the bezel, revealing the backplate and torn tabs.
function panel(side){
 const seam=[[.034,-.239],[-.018,-.161],[.026,-.086],[-.034,-.031],[.031,.031],[-.076,.144],[-.042,.239]]
 const face=(edge,cut,depth)=>{
  const border=[[edge,-.239],...seam.map(([x,y])=>[x+side*cut,y]),[edge,.239]]
  return new T.ExtrudeGeometry(new T.Shape(border.map(([x,y])=>new T.Vector2(x,y))),
   {depth,bevelEnabled:false})
 }
 const pieces=[
  paint(face(side*.404,0,.042),black,0,.091,-.022),
  paint(face(side*.392,.012,.004),0x34475b,0,.091,.02),
  paint(box(.184,.21,.033),steel,side*.127,.065,-.036),
  paint(box(.128,.036,.008),0x275443,side*.15,.015,-.057),
  paint(box(.12,.005,.007),alloy,side*.15,.032,-.062)
 ]
 for(let i=0;i<6;i++){
  const [x,y]=seam[i],[u,v]=seam[i+1]
  pieces.push(paint(box(.004,Math.hypot(u-x,v-y),.003).rotateZ(Math.atan2(x-u,v-y)),alloy,
   (x+u)*.5+side*.013,.091+(y+v)*.5,.024))
  pieces.push(paint(box(.027,.006,.003),0xb38a5a,(x+u)*.5+side*.01,.091+(y+v)*.5,-.023))
 }
 return pieces
}

function furniture(){
 const base=[
  paint(rod(.046,.212),steel,0,-.39),
  paint(rod(.027,.083),alloy,0,-.246),
  paint(rod(.054,.028),black,0,-.31)
 ]
 for(let j=0;j<5;j++){
  const a=j*PI*.4
  base.push(paint(box(.045,.041,.31).rotateX(.196).rotateY(a),steel,.146*sin(a),-.451,.146*cos(a)))
 }
 const chair=[
  ['Seat',[paint(upholsteredFoam(),0x3c4d56,0,-.083),paint(box(.28,.068,.256),black,0,-.157)]],
  ['Backrest',[paint(upholsteredFoam(true),0x394852,0,.26,.232),
   paint(box(.067,.34,.054).rotateX(.12),steel,0,.075,.244),
   paint(box(.303,.055,.034),black,0,.186,.258)]],
  ['Swivel',base],
  ...[-1,1].map(j=>['Armrest '+j,[
   paint(box(.067,.041,.29),black,j*.277,.111),
   paint(box(.034,.245,.074),steel,j*.274,-.024),
   paint(box(.126,.031,.059),alloy,j*.226,-.143)
  ]])
 ]
 const monitor=[
  ['Left display',panel(-1)],['Right display',panel(1)],
  ['Stand',[paint(box(.286,.016,.209),steel,0,-.323,.02),
   paint(box(.057,.313,.068),black,0,-.163,-.029),
   paint(box(.039,.169,.005),alloy,0,-.189,-.064)]]
 ]
 return {chair,monitor}
}

// Short-lived subassemblies share a render batch per shape across all throws.
// Their bounds rotate with the object, so a panel can land edge first, then
// flop onto its face. No dynamic colliders are added to the gameplay solver.
export function furnitureParts(scene,desks){
 const limit=4,parts=[],batches=[]
 const shadows=chipShadows(scene,limit*10,'Furniture contact')
 const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x576375,shininess:48})
 function batch(name,geometry,count=1){
  const g=mergeGeometries(geometry)
  g.computeBoundingBox()
  const offset=g.boundingBox.getCenter(new V()),size=g.boundingBox.getSize(new V())
  g.translate(-offset.x,-offset.y,-offset.z)
  const axis=new V()
  axis.setComponent(size.toArray().indexOf(Math.min(size.x,size.y,size.z)),1)
  const mesh=new T.InstancedMesh(g,material,limit*count)
  mesh.name='Broken '+name
  mesh.count=0;mesh.frustumCulled=mesh.visible=false;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh);batches.push(mesh)
  return {mesh,offset,size,axis}
 }
 const {chair,monitor}=furniture()
 const shapes={chair:chair.map(args=>batch(...args)),monitor:monitor.map(args=>batch(...args))}
 const wheel=batch('Casters',[paint(rod(.04,.055),black),paint(rod(.022,.058),alloy)],5)
 const matrix=new T.Matrix4(),rot=new Q(),tmp=new V(),up=new V(0,1,0)
 let serial=0
 function scatter(item,velocity){
  serial++
  const body=item.b,origin=body.position||item.node.position
  const attitude=body.quaternion||item.node.quaternion
  const spin=body.angularVelocity||new V()
  const swivel=sin(Number(item.variant?.at(-1))||0)*.55
  const speed=Math.max(.1,Math.hypot(velocity.x,velocity.z))
  const across=new V(velocity.z/speed,0,-velocity.x/speed)
  function emit(shape,index,offset=shape.offset){
   const q=new Q().copy(attitude)
   if(shape===shapes.chair[2])q.multiply(rot.setFromAxisAngle(up,swivel))
   const r=offset.clone().applyQuaternion(q)
   const pos=r.clone().add(origin)
   const caster=shape===wheel
   if(caster)q.multiply(rot.setFromAxisAngle(tmp.set(1,0,0),PI/2))
   // Conserve some of the tangential velocity at the instant of separation.
   const v=new V().crossVectors(spin,r).multiplyScalar(.51)
   v.addScaledVector(velocity,caster?.25:.13).addScaledVector(r,caster?4.3:3.25)
   const side=r.dot(across)
   v.addScaledVector(across,(Math.abs(side)>.04?Math.sign(side):index%2?-1:1)*(caster?1.34:.94))
   v.y+=caster?1.42:1.02
   const axis=tmp.copy(r).cross(velocity).addScaledVector(spin,.45).normalize().clone()
   if(!axis.lengthSq())axis.set(1,0,0)
   parts.push({serial,shape,pos,q,v,axis,omega:caster?17:5+index*.94,
    age:0,bounces:0,base:0,rest:null,desk:null})
  }
  shapes[item.kind].forEach((shape,i)=>emit(shape,i))
  if(item.kind==='chair')for(let j=0;j<5;j++){
   const a=j*PI*.4+swivel
   emit(wheel,j,new V(.294*sin(a),-.517,.294*cos(a)))
  }
  while(parts[0].serial<=serial-limit)parts.shift()
 }
 function advance(f,dt){
  const {pos,q,v,shape}=f
  if(f.desk&&!supported(f.desk,pos.x,pos.z)){
   f.base=0;f.desk=null;f.rest=null;f.bounces=0
  }
  if(f.rest){
   q.slerp(f.rest,1-Math.exp(-21*dt))
   v.multiplyScalar(Math.exp(-10*dt))
   pos.addScaledVector(v,dt)
  }else{
   q.premultiply(rot.setFromAxisAngle(f.axis,f.omega*dt))
   pos.addScaledVector(v,dt);pos.y-=4.905*dt*dt
   v.y-=9.81*dt
  }
  const {x,y,z,w}=q,s=shape.size
  const height=Math.abs(x*y+z*w)*s.x+Math.abs(.5-x*x-z*z)*s.y+Math.abs(y*z-x*w)*s.z
  if(pos.y>3.48-height){pos.y=3.48-height;v.y=-Math.abs(v.y)*.27}
  if(!f.desk&&v.y<0&&pos.y-height>=.65){
   const d=desks.find(d=>supported(d,pos.x,pos.z)&&pos.y-height>=(d.topY??.755)-.08)
   if(d){f.desk=d;f.base=(d.topY??.755)+.026}
  }
  const floor=height+f.base+.006
  if(f.rest||pos.y<floor){
   pos.y=floor
   if(f.rest||v.y>=0)return
   v.y*=-.29;v.x*=.64;v.z*=.64;f.omega*=-.62
   if(++f.bounces>=3||v.y<.71){
    const normal=tmp.copy(shape.axis).applyQuaternion(q)
    if(normal.y<0)normal.negate()
    f.rest=new Q().setFromUnitVectors(normal,up).multiply(q)
    v.y=0
   }
  }
 }
 function reset(){
  for(const mesh of batches){mesh.count=0;mesh.visible=false}
 }
 function update(dt){
  if(!parts.length)return
  reset()
  let count=0
  for(const f of parts){
   f.age+=dt
   if(f.age>=5)continue
   for(let left=dt;left>0;left-=1/60)advance(f,Math.min(left,1/60))
   const {mesh,size}=f.shape,fade=T.MathUtils.smoothstep(5-f.age,0,.76)
   shadows.add(f.pos,f.q,size,f.base,fade)
   matrix.compose(f.pos,f.q,tmp.setScalar(fade))
   mesh.setMatrixAt(mesh.count++,matrix)
   parts[count++]=f
  }
  parts.length=count;shadows.flush()
  for(const mesh of batches)if(mesh.count)mesh.instanceMatrix.needsUpdate=mesh.visible=true
 }
 return {scatter,update,clear(){parts.length=0;reset();shadows.flush()}}
}
