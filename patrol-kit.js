import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bend} from './combat.js'
import {automaticOfficer} from './response-units.js'

const rubber=0x0e151c,frame=0x25323d,steel=0x566676,trim=0xb4c2c6
const factory=new Map()

// One static mesh per moving piece, shared between all patrol slots.
// No texture uploads or shadow casters when another squad dismounts.
function parts(){
 const all=[]
 function part(geo,c,x,y,z,rx=0){
  if(rx)geo.rotateX(rx)
  geo.translate(x,y,z)
  const color=new T.Color(c),rgb=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  all.push(geo)
 }
 return {
  box:(c,x,y,z,w,h,d,rx)=>part(new T.BoxGeometry(w,h,d),c,x,y,z,rx),
  tube:(c,x,y,z,r,d)=>part(new T.CylinderGeometry(r,r,d,12).rotateX(Math.PI/2),c,x,y,z),
  dome:(c,x,y,z,w,h,d)=>part(new T.SphereGeometry(.5,14,10).scale(w,h,d),c,x,y,z),
  finish(){
   const mesh=new T.Mesh(mergeGeometries(all),new T.MeshPhongMaterial({vertexColors:true,specular:0x323a41,shininess:23}))
   all.length=0
   return mesh
  }
 }
}

function equipment(heavy){
 const {box,tube,dome,finish}=parts()
 const paint=heavy?0x43505e:0x4d6258
 const stripe=heavy?0xf59028:0xbfcfd3
 // A shoulder stock, vented barrel shroud, belt box, optics and links.
 box(rubber,0,.007,-.174,.064,.078,.192)
 box(frame,0,-.011,-.254,.066,.13,.046)
 box(steel,0,.026,-.146,.057,.026,.103)
 box(frame,0,0,.038,.088,.104,.292)
 box(rubber,0,-.064,.014,.04,.111,.06,.14)
 box(rubber,0,.057,.046,.073,.018,.236)
 box(steel,0,.045,.032,.09,.016,.193)
 tube(rubber,0,.09,.013,.032,.108)
 tube(0xb77142,0,.09,.068,.023,.005)
 tube(steel,0,0,.263,.034,.283)
 for(let i=0;i<9;i++)tube(frame,0,0,.188+i*.026,.043,.019)
 box(rubber,0,-.056,.208,.038,.092,.041)
 tube(rubber,0,0,.438,.021,.13)
 tube(steel,0,0,.518,.03,.082)
 tube(0x06090d,0,0,.559,.024,.006)
 box(paint,-.068,-.082,.12,.132,.133,.12)
 box(rubber,-.069,-.139,.12,.135,.028,.121)
 for(let i=0;i<7;i++){
  const t=i/6
  tube(0xf6bd64,-.05-.077*t,.014+.019*Math.sin(Math.PI*t)-.032*t,.117,.0074,.078)
 }
 if(heavy){
  box(stripe,0,.01,.161,.09,.076,.015)
  box(paint,0,.018,.29,.095,.068,.202)
  for(let i=0;i<6;i++)box(rubber,0,.02,.209+i*.031,.097,.024,.015)
 }
 const gun=finish()
 gun.name=heavy?'기갑병 중기관총':'경찰 기관총'
 // Distinct profiles: olive open helmet vs steel visor and neck guard.
 dome(paint,0,.211,-.017,.314,.258,.345)
 box(rubber,0,.18,.128,.278,.037,.104)
 box(steel,0,.202,.155,.249,.016,.049)
 for(const sign of [-1,1]){
  box(frame,.135*sign,.133,-.037,.059,.137,.116)
  box(stripe,.163*sign,.153,-.037,.006,.019,.097)
 }
 if(heavy){
  box(rubber,0,.123,.13,.276,.147,.065)
  box(0x49616e,0,.135,.167,.263,.075,.014)
  box(0xa1c2cd,0,.158,.176,.253,.009,.004)
  box(frame,0,.054,.139,.232,.068,.066)
  for(let x=-2;x<=2;x++)box(rubber,x*.021,.053,.174,.011,.043,.006)
  box(stripe,0,.291,.078,.031,.025,.12,-.5)
  box(rubber,0,.236,.14,.082,.054,.062)
 }
 const helmet=finish()
 const front=heavy?.193:.168
 box(frame,0,.322,0,heavy?.451:.399,.415,front*2)
 box(paint,0,.401,front,.339,.177,.026)
 box(rubber,0,.432,front+.015,.221,.047,.012)
 for(const j of [-1,1]){
  box(paint,j*.151,.469,0,.078,.183,front*2+.028)
  box(stripe,j*.151,.492,front+.018,.066,.026,.012)
 }
 for(let i=-1;i<=1;i++){
  box(paint,i*.092,.254,front+.009,.085,.128,.049)
  box(rubber,i*.092,.274,front+.035,.085,.027,.015)
 }
 box(rubber,0,.318,-front-.051,.322,.324,.117)
 box(steel,0,.342,-front-.109,.285,.194,.013)
 if(heavy){
  box(paint,0,.537,-.042,.373,.133,.282)
  box(stripe,0,.393,-front-.119,.285,.031,.012)
  for(const s of [-1,1]){
   box(paint,s*.151,.305,-front-.098,.094,.316,.089)
   dome(steel,s*.234,.45,0,.197,.228,.293)
   box(stripe,s*.235,.478,.12,.12,.03,.027)
  }
 }
 return {gun,helmet,vest:finish()}
}

export function fitResponder(base,o){
 const armed=automaticOfficer(o)
 if(base.patrolKit){
  base.patrolKit.helmet.visible=base.patrolKit.vest.visible=false
  base.patrolKit.gun.removeFromParent()
 }
 if(!armed)return
 if(!factory.has(o.unit))factory.set(o.unit,equipment(o.unit==='heavy'))
 const template=factory.get(o.unit)
 if(!base.patrolKit){
  base.patrolKit={gun:template.gun.clone(),vest:template.vest.clone(),helmet:template.helmet.clone(),muzzle:new T.Object3D()}
  base.patrolKit.muzzle.position.set(0,0,.563)
  base.patrolKit.gun.add(base.patrolKit.muzzle)
  o.torso.add(base.patrolKit.vest);o.head.add(base.patrolKit.helmet)
 }
 o.patrolKit=base.patrolKit
 for(const key of ['vest','helmet','gun']){
  const dst=o.patrolKit[key],src=template[key]
  dst.geometry=src.geometry;dst.material=src.material;dst.name=src.name;dst.visible=true
 }
 armResponder(o)
}

export function armResponder(o){
 o.gun=o.patrolKit.gun;o.muzzle=o.patrolKit.muzzle
 o.root.add(o.gun)
 o.gun.position.set(-.128,1.35,.291)
 o.gun.rotation.set(0,0,0)
}

const wrist=new T.Vector3(),pole=new T.Vector3(),grip=new T.Vector3()
const relative=new T.Quaternion(),handQ=new T.Quaternion(),zAxis=new T.Vector3(0,0,1)
export function supportPose(o,now){
 const {gun,head,body,torso}=o
 if(!gun?.visible||o.down||o.swing)return
 const kick=Math.min(1,(o.kickback||0)/.14)
 const beat=Math.sin(now*11)*(o.stride||0)
 const ready=Math.min(1,(o.drawTime||0)*2)
 torso.rotation.y+=.242
 torso.rotation.x+=.107-.034*kick
 head.rotation.y-=.203
 head.rotation.x-=.062
 gun.position.copy(body.position)
 gun.position.x-=.096
 gun.position.y+=.453-.163*ready+.008*beat
 gun.position.z+=.277-.039*kick
 gun.rotation.set(.26*ready-.044*kick+.013*beat,.014,-.013)
 for(const {arm,elbow,hand,fingers,j,curl} of o.limbs){
  const fore=j>0
  grip.set(0,-.065,fore?.208:.014)
  handQ.setFromAxisAngle(zAxis,-j*.21).premultiply(gun.quaternion)
  wrist.set(-j*.041,-.065,0).applyQuaternion(handQ).negate()
  wrist.add(gun.position).add(grip.applyQuaternion(gun.quaternion))
  wrist.sub(body.position).applyQuaternion(relative.copy(body.quaternion).invert())
  wrist.sub(torso.position).applyQuaternion(relative.copy(torso.quaternion).invert())
  pole.set(j*.82,-1,-.44)
  bend(arm,elbow,wrist,pole,.31,.29,-1)
  relative.copy(body.quaternion).multiply(torso.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion)
  hand.quaternion.copy(relative.invert()).multiply(handQ)
  fingers.rotation.set(0,0,-j*1.68)
  curl?.()
 }
}
