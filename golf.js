import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const {smoothstep:ss,lerp}=T.MathUtils
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
const aim=new T.Vector3(),offset=new T.Vector3(),reach=new T.Vector3()
const local=new T.Quaternion(),rot=new T.Quaternion()
const owner=new WeakMap()

// Origin halfway between the palms. Shaft points down the local Y axis.
// The ferrule, socket, hollow chrome back, grooved face and inlaid badge
// occupy just two draw calls. Bake a narrow highlight along the steel.
export function createGolfClub(){
 const club=new T.Group(),steel=[],rubber=[]
 club.name='골프채'
 function add(list,geo,col,x,y,z,roll=0){
  if(geo.index)geo=geo.toNonIndexed()
  const color=new T.Color(col),normal=geo.attributes.normal
  const rgb=new Float32Array(3*normal.count)
  for(let i=0;i<normal.count;i++){
   const sheen=list===steel?.75+.38*Math.abs(normal.getZ(i))+.6*Math.pow(Math.abs(normal.getX(i)),18):1
   rgb[i*3]=color.r*sheen;rgb[i*3+1]=color.g*sheen;rgb[i*3+2]=color.b*sheen
  }
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  list.push(geo.rotateZ(roll).translate(x,y,z))
 }
 const ring=(list,col,y,h,r,r2=r)=>add(list,new T.CylinderGeometry(r,r2,h,18),col,0,y,0)
 const face=(col,x,y,z,w,h,d,r)=>add(steel,new RoundedBoxGeometry(w,h,d,1,r),col,x,y,z,.12)
 ring(steel,0xe5eef2,-.547,.878,.011,.0076)
 ring(rubber,0x182432,0,.299,.0195,.016)
 ring(steel,0xe1ae59,.15,.009,.0205)
 for(const y of [-.133,-.123,.119,.129])ring(steel,0xfbd48a,y,.004,y>0?.0199:.0174)
 for(let i=-8;i<=8;i++)ring(rubber,0x3a4650,i*.014,.002,.018+i*.00021)
 ring(steel,0x283249,-.163,.029,.014)
 ring(steel,0xc99b51,-.198,.017,.0119)
 ring(rubber,0x111820,-.91,.042,.012,.015)
 ring(steel,0xdbaf62,-.924,.006,.015)
 ring(steel,0xd7dbe3,-.958,.066,.015,.018)
 face(0xbcc9d0,.065,-.995,0,.176,.088,.047,.013)
 face(0x152431,.072,-.992,-.022,.135,.056,.016,.008)
 face(0xf7bd62,.079,-1.005,-.031,.108,.009,.003,.001)
 face(0xdce7ee,.091,-.985,-.031,.043,.014,.004,.002)
 for(let j=-4;j<=4;j++)face(0x50606b,.069,-.995+j*.006,.0238,.134,.0016,.0016,.0005)
 for(const list of [steel,rubber]){
  const metal=list===steel
  const mat=new T.MeshPhongMaterial({vertexColors:true,specular:metal?0xf5edd9:0x335168,shininess:metal?55:14})
  const part=new T.Mesh(mergeGeometries(list),mat)
  part.castShadow=part.receiveShadow=true
  club.add(part)
 }
 return club
}

function detach(club){
 const prev=owner.get(club)
 if(prev?.club===club)prev.club=null
 owner.delete(club)
}
export function unequipClub(club,scene){
 detach(club)
 scene.attach(club)
}
export function restClub(club,scene,x,z){
 detach(club)
 scene.add(club)
 club.visible=true
 club.rotation.set(-.09,.25,-.225,'YXZ')
 club.position.set(0,0,0)
 const bounds=new T.Box3().setFromObject(club,true)
 offset.set(.065,-.995,0).applyQuaternion(club.quaternion)
 club.position.set(x-offset.x,.005-bounds.min.y,z-offset.z)
}
export function equipClub(club,actor){
 detach(club)
 actor.root.add(club)
 actor.club=club
 owner.set(club,actor)
 club.visible=true
 club.position.set(-.09,1.08,.35)
 club.rotation.set(-.83,.66,0,'YXZ')
}

// Track the wrist turn separately from the shoulders. Unwind the hips before
// the shaft arrives at contact, follow through, then return to the same carry.
export function golfFrame(o,t,elapsed,walk,leg,seat,stagger){
 const {body,torso,head,club}=o
 const swing=o.swing?.type==='골프채'
 const practice=o.practice&&!o.swing&&!seat&&!o.moving&&!o.down&&!o.flight
 const phase=practice?(elapsed*.267+.078)%1:t
 const active=swing||practice
 const load=active?ss(phase,.01,.25):0
 const unwind=active?ss(phase,.252,.608):0
 const back=active?1-ss(phase,.645,1):0
 const sweep=load*back,turn=(2*unwind-load)*back
 const brace=leg?.79*ss(t,0,.24)*(1-ss(t,.64,.97)):0
 const block=practice?0:Math.max((o.block||0)*(1-sweep),brace)
 const cock=(load-ss(phase,.275,.43))*back
 const release=ss(phase,.43,.626)*sweep
 const contact=ss(phase,.291,.43)*(1-ss(phase,.43,.57))*sweep
 const line=practice?.37:0
 const yaw=turn*(practice?1.22:1.36)
 body.position.x+=turn*.069
 body.position.y-=.028*cock+.046*line
 body.position.z+=.062*contact
 body.rotation.y+=.42*yaw+.088*contact
 torso.rotation.y=lerp(torso.rotation.y,.58*yaw-.073*contact,sweep)
 torso.rotation.x+=.54*line+.064*cock-.11*release
 torso.rotation.z+=.16*turn
 head.rotation.y=lerp(head.rotation.y,-yaw*.78,sweep)
 head.rotation.x+=line*.35
 const handYaw=yaw*.72+.18*turn
 const radius=.339+.035*sweep+.11*contact
 club.position.set(body.position.x+sin(handYaw)*radius+.045*(1-sweep),
  body.position.y+.125+.018*walk+.29*block+.082*seat+.248*contact+.284*cock+.39*release,
  body.position.z+cos(handYaw)*radius+.038*block)
 if(practice)club.position.y=.972+.295*cock+.409*release
 const arc=(2*ss(phase,.265,.595)-1)*sweep
 const azimuth=lerp(lerp(.806,1.133,block)+.047*walk,arc*(practice?1.76:1.96),practice?1:sweep)
 const tilt=practice?.463+1.39*cock+1.62*release:
  lerp(.819+1.327*block+.64*seat,.819+1.41*cock+.751*contact+1.645*release,sweep)
 club.quaternion.setFromAxisAngle(up,azimuth)
  .multiply(rot.setFromAxisAngle(right,-tilt))
  .multiply(rot.setFromAxisAngle(up,-.5*PI))
 // Project both palm targets inside the reach of their shoulders. At full
 // extension this allows a small give without separating a wrist from the grip.
 local.copy(body.quaternion).multiply(torso.quaternion)
 aim.copy(up).applyQuaternion(club.quaternion)
 for(let i=0;i<3;i++)for(const {arm,j} of o.limbs){
  offset.copy(arm.position).applyQuaternion(local).add(body.position)
  reach.copy(club.position).addScaledVector(aim,j*.052).sub(offset)
  const d=reach.length()
  if(d>.657)club.position.addScaledVector(reach,(.657-d)/d)
 }
 club.visible=!o.down&&!stagger&&!o.gun
}
