import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bend} from './combat.js'

const {sin,cos,PI}=Math
const {smoothstep:ss,lerp}=T.MathUtils
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
const aim=new T.Vector3(),offset=new T.Vector3(),reach=new T.Vector3()
const local=new T.Quaternion(),rot=new T.Quaternion()
const owner=new WeakMap()
export const playerGrip=.047
// On the right hand the thumb and curled fingertips meet on the +X side.
// The knuckle row runs along local Z. The shaft should sit against the
// palm here, not inside the middle of the metacarpals.
export const playerSocket=new T.Vector3(.041,-.065,0)
// The finger line runs diagonally from the little finger to the thumb.
const gripSlope=.26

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
 if(prev?.club===club){
  prev.club=null
  const fingers=prev.limbs?.[0]?.fingers
  if(fingers){fingers.position.set(0,-.09,0);fingers.rotation.x=0}
 }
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
export function golfFrame(o,t,elapsed,walk,leg,seat,stagger,single){
 if(single)return oneHandFrame(o,t,walk,leg,seat,stagger)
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

// The player's right wrist leads the club around the shoulder. The club head
// trails it through the wind-up and crosses the centre line at 43 percent.
// Time, wrist XYZ relative to the hips, shaft azimuth and tilt from vertical.
const forehand=[
 [.190,-.507,.526,-.103,-2.53,2.12],
 [.285,-.612,.554, .023,-2.19,2.17],
 [.367,-.479,.449, .369,-1.04,1.89],
 [.430,-.139,.372, .512, .132,1.51],
 [.491, .182,.325, .462, 1.11,1.36],
 [.590, .401,.387, .235, 1.92,1.66],
 [.684, .338,.396, .252, 1.77,1.73],
 [.790, .084,.278, .369,  .58,1.02],
 [.911,-.274,.168, .246,-1.03, .86]
]
// Lift over the right shoulder, then lead with the elbow as the shaft
// accelerates from behind the head. The knees flex as the club decelerates.
const overhead=[
 [.213,-.433,.875, .118,.114,3.46],
 [.274,-.324,.986, .102,.164,3.74],
 [.346,-.253,.881, .355,.182,3.08],
 [.430,-.161,.441, .516,.162,1.78],
 [.497,-.145,.237, .542,.121,1.12],
 [.579,-.164,.122, .498,.063, .79],
 [.674,-.193,.136, .415,.017, .86],
 [.787,-.278,.196, .311,-.67,1.12],
 [.918,-.358,.165, .191,-1.98,1.21]
]
// Backhand. Pass the grip in front of the shirt to load the inside hip.
// Release out to the player's right and let the club fall beside the leg.
const outward=[
 [.190, .056,.294,.419, 1.05,1.47],
 [.272, .121,.342,.430, 1.39,1.73],
 [.343, .029,.378,.473, 1.08,1.67],
 [.430,-.238,.384,.512, .251,1.58],
 [.510,-.483,.451,.364,-.977,1.79],
 [.603,-.586,.526,.036,-1.95,1.94],
 [.714,-.536,.459,-.09,-2.41,1.83],
 [.856,-.416,.245,-.06,-2.59,1.47]
]

// Cubic tangents preserve velocity across impact instead of pausing to
// change direction at every key. The first and last tangents are zero.
function sample(path,t,i,k){
 const a=path[i],b=path[i+1],p=path[i-1],n=path[i+2]
 const d=b[0]-a[0],u=T.MathUtils.clamp((t-a[0])/d,0,1)
 const m=p?d*(b[k]-p[k])/(b[0]-p[0]):0
 const v=n?d*(n[k]-a[k])/(n[0]-a[0]):0
 return lerp(a[k],b[k],u*u*(3-2*u))+u*(1-u)*((1-u)*m-u*v)
}

function oneHandFrame(o,t,walk,leg,seat,stagger){
 const {body,torso,head,club}=o
 const swinging=o.swing?.type==='골프채'
 const top=swinging&&o.swing.style==='overhead',reverse=swinging&&o.swing.style==='outward'
 const path=top?overhead:reverse?outward:forehand
 const prepare=swinging?ss(t,0,top?.218:reverse?.238:.192):0
 const recover=1-ss(t,.658,.987)
 const amount=prepare*recover
 const drive=ss(t,.210,.566)
 const direction=top?.35:reverse?-1:1
 const turn=amount*(drive*2-1)*direction
 const strike=amount*ss(t,.262,.43)*(1-ss(t,.43,.63))
 const pivot=amount*(2*ss(t,.161,.503)-1)*direction
 body.position.x+=turn*.056
 body.position.y-=.033*amount*(1-drive)
 body.position.z+=.048*strike
 body.rotation.y+=pivot*.412
 torso.rotation.y=lerp(torso.rotation.y,.68*turn-.05*strike,amount)
 torso.rotation.z+=.126*turn
 torso.rotation.x+=.049*strike-.056*amount*(1-drive)
 head.rotation.y=lerp(head.rotation.y,-.72*turn,amount)
 if(reverse){
  // The shoulder stays in front of the chest until the backhand has
  // cleared the target. This leaves room to unfold without locking.
  const lead=ss(t,.26,.43)*(1-ss(t,.43,.63))
  torso.rotation.y+=.65*lead
  body.rotation.y+=.31*lead
  head.rotation.y-=.69*lead
 }
 if(top){
  const compress=ss(t,.365,.574)*(1-ss(t,.59,.843))
  const lift=prepare*(1-ss(t,.275,.439))
  body.position.y+=.027*lift-.083*compress
  torso.rotation.x+=.345*compress-.164*lift
  torso.rotation.z-=.179*lift
  head.rotation.x+=.169*lift-.255*compress
 }

 // Leave space for the kicking leg. When running, let the grip swing next
 // to the hip, with the head trailing behind clear of the planted shoe.
 const kick=leg?ss(t,0,.24)*(1-ss(t,.61,.95)):0
 const ready=Math.max(o.block||0,.34*(o.stance||0))
 const guard=ready*(1-kick)
 const run=o.footwork?.run||0
 const sway=walk*(1-guard)*(1-kick)
 const carryX=-.331-.052*guard-.098*kick
 const carryY=.011+.333*guard+.095*run+.204*kick+.048*Math.abs(sway)
 const carryZ=.066+.222*guard-.145*kick+sway*(.149+.062*run)
 let i=0
 while(i<path.length-2&&t>path[i+1][0])i++
 club.position.set(lerp(carryX,sample(path,t,i,1),amount),lerp(carryY,sample(path,t,i,2),amount),
  lerp(carryZ,sample(path,t,i,3),amount)).add(body.position)
 if(top){
  // Move around the shoulder on the way up, keeping the crook of the
  // elbow open as the hand passes the height of the collar.
  const open=sin(PI*prepare)
  club.position.x-=.174*open
  club.position.z+=.085*open
 }
 // Keep the grip attached at full reach, even on a crouch or hard turn.
 local.copy(body.quaternion).multiply(torso.quaternion)
 offset.copy(o.limbs[0].arm.position).applyQuaternion(local).add(body.position)
 reach.copy(club.position).sub(offset)
 const d=reach.length()
 if(d>.648)club.position.addScaledVector(reach,(.648-d)/d)
 const carryYaw=-2.80+.28*guard+.09*sway
 const carryTilt=.904+1.55*guard+.33*run+.53*kick+.18*seat+.082*sway
 const yaw=lerp(carryYaw,sample(path,t,i,4),amount)
 // Keep the first half of the cross-body draw low, below the hitting arc.
 const dip=reverse?.824*prepare*(1-ss(t,.151,.25)):0
 const angle=lerp(carryTilt,sample(path,t,i,5),amount)-dip
 const clearance=Math.acos(T.MathUtils.clamp((club.position.y-.069)/1.103,0,1))
 club.quaternion.setFromAxisAngle(up,yaw)
  .multiply(rot.setFromAxisAngle(right,-Math.max(clearance,angle)))
  .multiply(rot.setFromAxisAngle(up,-.5*PI))
 if(top&&prepare<1){
  // Lift behind the shoulder, avoiding a phantom strike on the way up.
  local.setFromAxisAngle(up,carryYaw)
   .multiply(rot.setFromAxisAngle(right,-Math.max(clearance,carryTilt)))
   .multiply(rot.setFromAxisAngle(up,-.5*PI))
  club.quaternion.setFromAxisAngle(up,path[0][4])
   .multiply(rot.setFromAxisAngle(right,-path[0][5]))
   .multiply(rot.setFromAxisAngle(up,-.5*PI))
   .slerp(local,1-prepare)
 }
 club.position.addScaledVector(aim.copy(up).applyQuaternion(club.quaternion),-playerGrip)
 club.visible=!o.down&&!stagger&&!o.gun
}

const shoulderSpace=new T.Quaternion(),forearm=new T.Quaternion()
const grip=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
const wrist=new T.Vector3(),shaft=new T.Vector3(),socket=new T.Vector3()

// Fit the wrist to the intended grip, then solve the two rigid segments
// again with the offset of the thumb web. At maximum reach let the club
// give a little rather than stretching the arm or detaching the fingers.
export function rightGrip(o,l,high){
 const {body,torso,club}=o
 const {arm,elbow,hand,fingers}=l
 local.copy(body.quaternion).multiply(torso.quaternion)
 shoulderSpace.copy(local).invert()
 aim.copy(up).applyQuaternion(club.quaternion)
 axis.copy(aim).applyQuaternion(shoulderSpace)
 grip.copy(club.position).addScaledVector(aim,playerGrip).sub(body.position).applyQuaternion(shoulderSpace)
 const back=o.swing?.style==='outward'?ss(o.swing.t,.14,.263)*(1-ss(o.swing.t,.375,.594)):0
 pole.set(-.84-.34*high+.43*back,-.69+.36*high-.23*back,-.41+.49*back)
 bend(arm,elbow,grip,pole,.31,.346,-1)
 for(let i=0;i<4;i++){
  forearm.copy(arm.quaternion).multiply(elbow.quaternion)
  shaft.copy(axis).applyQuaternion(rot.copy(forearm).invert())
  const roll=Math.atan2(shaft.x,Math.max(.292,shaft.z))
  const flex=T.MathUtils.clamp(gripSlope-Math.atan2(shaft.y,Math.max(.19,Math.hypot(shaft.x,shaft.z))),-1.03,1.03)
  hand.rotation.set(flex,roll,0,'YXZ')
  socket.copy(playerSocket).applyQuaternion(hand.quaternion)
  if(i===3)break
  wrist.copy(grip).sub(socket.applyQuaternion(forearm))
  bend(arm,elbow,wrist,pole,.31,.29,-1)
 }
 grip.copy(elbow.position).applyQuaternion(arm.quaternion).add(arm.position)
 grip.add(socket.add(hand.position).applyQuaternion(forearm))
 club.position.copy(grip).applyQuaternion(local).add(body.position).addScaledVector(aim,-playerGrip)
 fingers.position.set(.015,-.095,0)
 fingers.rotation.set(-gripSlope,0,1.61)
}
