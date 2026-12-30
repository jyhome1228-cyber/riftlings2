import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bend} from './combat.js'

const {PI,sin,cos}=Math
const up=new T.Vector3(0,1,0)
const dark=0x121823,carbon=0x242c37,blue=0x394653,steel=0x8b969e,
 brass=0xe5a341,bronze=0xa66730,knurl=0x0f1318
const grips=[new T.Vector3(0,.197,-.123),new T.Vector3(.184,.205,.153)]
let asset

// Local +Z is forward. One shared receiver, one rotating barrel assembly and
// one wearable feed. No per-round meshes are created while the trigger is held.
function build(){
 const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x7e8896,shininess:41})
 let parts=[]
 function put(geo,color,x,y,z,rotation){
  if(rotation)geo.applyQuaternion(rotation)
  geo.translate(x,y,z)
  const c=new T.Color(color),rgb=new Float32Array(3*geo.attributes.position.count)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(geo)
 }
 function finish(){
  const result=new T.Mesh(mergeGeometries(parts),material)
  result.castShadow=result.receiveShadow=true
  parts=[]
  return result
 }
 const box=(color,x,y,z,w,h,d,q)=>put(new T.BoxGeometry(w,h,d),color,x,y,z,q)
 function tube(color,x,y,z,r,h,n=14){
  put(new T.CylinderGeometry(r,r,h,n).rotateX(PI/2),color,x,y,z)
 }
 function bar(color,a,b,r){
  const u=a.clone().lerp(b,.5),dir=b.clone().sub(a)
  put(new T.CylinderGeometry(r,r,dir.length(),10),color,u.x,u.y,u.z,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 tube(carbon,0,0,.018,.129,.48,24)
 tube(blue,0,0,-.158,.151,.217,24)
 for(const z of [-.274,-.226,-.065,.011,.132,.209])tube(dark,0,0,z,z<0?.157:.138,.022,24)
 tube(steel,0,0,-.286,.121,.012,24)
 tube(carbon,0,0,-.295,.104,.015,24)
 tube(brass,0,0,-.307,.048,.011)
 tube(dark,0,0,-.315,.036,.01)
 for(let i=0;i<18;i++){
  const a=i*PI/9,x=cos(a),y=sin(a)
  box(steel,x*.151,y*.151,-.15,.012,.012,.136)
  tube(steel,x*.091,y*.091,-.307,.007,.009,6)
  box(blue,x*.126,y*.126,.07,.016,.016,.102)
 }
 // Asymmetric bridge with two distinct rubber handholds.
 for(const g of grips){
  for(const s of [-1,1]){
   const anchor=g.clone();anchor.z+=s*.082
   bar(blue,new T.Vector3(g.x*.44,.094,anchor.z),anchor,.016)
  }
  tube(knurl,g.x,g.y,g.z,.021,.166)
  for(const sign of [-1,1])tube(steel,g.x,g.y,g.z+.071*sign,.024,.012)
 }
 box(bronze,0,.163,-.061,.025,.049,.016)
 box(blue,-.128,-.014,.051,.093,.146,.205)
 box(dark,-.172,-.027,.051,.036,.095,.143)
 for(let i=0;i<5;i++)tube(brass,-.18,-.064+i*.016,.059,.007,.118,8)
 tube(steel,0,0,.236,.135,.03,24)
 tube(carbon,0,0,.263,.139,.036,24)
 const receiver=finish()
 // A single off-centre index mark makes spin readable even at low FPS.
 tube(dark,0,0,.617,.032,.686)
 for(let i=0;i<6;i++){
  const a=i*PI/3,x=sin(a)*.077,y=cos(a)*.077
  tube(blue,x,y,.658,.025,.796)
  tube(steel,x,y,.841,.027,.131)
  tube(carbon,x,y,1.041,.029,.07)
  tube(steel,x,y,1.077,.027,.009)
  tube(0x070b10,x,y,1.082,.022,.003)
 }
 for(const z of [.317,.624,.967]){
  tube(carbon,0,0,z,.118,.055,24)
  for(const s of [-1,1])tube(steel,0,0,z+s*.028,.119,.007,24)
  box(brass,0,.118,z,.045,.012,.042)
 }
 const rotor=finish()
 // Curved linked brass belt from the hip-mounted canister into the feed tray.
 tube(blue,-.003,-.069,-.467,.16,.263,20)
 for(const z of [-.606,-.558,-.376,-.329])tube(dark,-.003,-.069,z,.169,.018,20)
 tube(steel,-.003,-.069,-.619,.132,.014,20)
 tube(carbon,-.003,-.069,-.629,.114,.013,20)
 tube(brass,-.003,-.069,-.641,.051,.012)
 box(blue,.1,.056,-.439,.176,.063,.195)
 for(let i=0;i<20;i++){
  const t=i/19,a=t*PI
  const x=-.161-.112*sin(a),y=-.054-.178*sin(a),z=-.478+.539*t
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.81*cos(a))
  const at=(h)=>new T.Vector3(0,h,0).applyQuaternion(q).add(new T.Vector3(x,y,z))
  bar(brass,at(-.064),at(.054),.0133)
  bar(bronze,at(.054),at(.083),.009)
  bar(steel,at(-.067),at(-.059),.0144)
  box(carbon,x,y,z,.032,.033,.044,q)
 }
 const feed=finish()
 return {receiver,rotor,feed}
}

export function createMinigun(preview=false){
 asset??=build()
 const gun=new T.Group(),rotor=asset.rotor.clone()
 gun.name='회전식 기관총'
 rotor.name='회전 총열'
 gun.add(asset.receiver.clone(),rotor)
 if(preview){
  gun.rotation.y=-PI/2
  gun.scale.set(.79,.924,.94)
  gun.position.set(.36,-.074,-.008)
 }else{
  const feed=asset.feed.clone(),muzzle=new T.Object3D()
  muzzle.name='총구';muzzle.position.z=1.087
  gun.add(feed,muzzle)
  Object.assign(gun.userData,{muzzle,feed,rotor,rpm:0})
  gun.position.set(-.308,.911,.239)
 }
 return gun
}

const wrist=new T.Vector3(),pole=new T.Vector3(),rel=new T.Quaternion(),handQ=new T.Quaternion()
const contact=new T.Vector3(),roll=new T.Quaternion(),zAxis=new T.Vector3(0,0,1)
export function minigunPose(o,elapsed,dt,draw){
 const {gun,body,torso,head}=o
 const data=gun.userData
 const force=Math.min(1,(o.kickback||0)/.14)
 const walk=Math.min(1,o.stride||0)
 const beat=sin(elapsed*74)*force
 data.rpm=T.MathUtils.damp(data.rpm,force>0?41:0,force>0?24:5,dt)
 data.rotor.rotation.z=(data.rotor.rotation.z+dt*data.rpm)%(2*PI)
 gun.visible=gun.visible&&!o.roll&&!o.flight&&!o.dodge
 if(!gun.visible)return
 // Lower the shoulder nearest the receiver. The gun follows hip translation
 // while its barrel stays level through the hips' walking rotation.
 torso.rotation.y-=.206
 torso.rotation.z+=.054
 torso.rotation.x+=.085-.039*force
 head.rotation.y+=.148
 head.rotation.x-=.045
 gun.position.copy(body.position)
 gun.position.x-=.321
 gun.position.y+=.019+.008*sin(elapsed*4)+.004*beat
 gun.position.z+=.236-.033*force
 gun.rotation.set(.285*(1-draw)-.082-.031*force+.012*beat,-.036+.009*walk*sin(o.phase||0),-.025,'YXZ')
 data.feed.rotation.x=.033*walk*sin(o.phase||0)+.008*beat
 for(const {arm,elbow,hand,fingers,j,curl} of o.limbs){
  const g=grips[j<0?0:1]
  // Keep the knuckle row parallel to the handle, with the web of the
  // thumb offset from its centre. Solve both elbows after recoil.
  handQ.copy(gun.quaternion).multiply(roll.setFromAxisAngle(zAxis,-j*.61))
  wrist.set(-j*.041,-.065,0).applyQuaternion(handQ).negate()
  wrist.add(gun.position).add(contact.copy(g).applyQuaternion(gun.quaternion))
  wrist.sub(body.position).applyQuaternion(rel.copy(body.quaternion).invert())
  wrist.sub(torso.position).applyQuaternion(rel.copy(torso.quaternion).invert())
  pole.set(j*.98,-1,-.88)
  bend(arm,elbow,wrist,pole,.31,.29,-1)
  rel.copy(body.quaternion).multiply(torso.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion)
  hand.quaternion.copy(rel.invert()).multiply(handQ)
  fingers.rotation.set(0,0,-j*1.67)
  curl?.()
 }
}
