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
export const playerGrip=-.055
// On the right hand the thumb and curled fingertips meet on the +X side.
// The knuckle row runs along local Z. The shaft should sit against the
// palm here, not inside the middle of the metacarpals.
export const playerSocket=new T.Vector3(.041,-.065,0)
// The finger line runs diagonally from the little finger to the thumb.
const gripSlope=.46
export const leadSocket=new T.Vector3(-playerSocket.x,playerSocket.y,0)

// Origin halfway between the palms. Shaft points down the local Y axis.
// The ferrule, socket, hollow chrome back, grooved face and inlaid badge
// occupy just two draw calls. Bake a narrow highlight along the steel.
export function createGolfClub(){
 const club=new T.Group(),steel=[],rubber=[]
 club.name='골프채';club.userData.kind='golf'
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
  flights.delete(prev)
  for(const {hand,fingers} of prev.limbs||[])if(fingers){
   hand.rotation.reorder('XYZ')
   fingers.position.set(0,-.09,0)
   fingers.rotation.set(0,0,0)
  }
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
export function golfFrame(o,t,elapsed,walk,leg,seat,stagger,player){
 if(player)return swingFrame(o,t,walk,leg,seat,stagger)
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

// The grip follows the shoulders, the head trails the wrists. Values in the
// moving chest frame: phase, hand centre XYZ, shaft yaw and tilt. At impact
// the hands are well ahead of the hips. The head carries on past the body.
const forehand=[
 [.202,-.115,.541,.361,-.985,2.19],
 [.289,-.114,.512,.34,-1.15,2.104],
 [.358,-.091,.431,.37,-.843,1.87],
 [.430,-.052,.392,.439,-.234,1.68],
 [.504, .04,.39,.397, .436,1.525],
 [.609, .115,.501,.331,.881,2.01],
 [.694, .091,.454,.334,.92,2.036],
 [.817, .042,.375,.322, .65,2.34],
 [.934,-.038,.29,.341,-.38,2.24]
]
const overhead=[
 [.16,-.115,.698,.321,-.723,2.61],
 [.268,-.044,.933,.197,-.091,3.81],
 [.307,-.029,.928,.238,-.051,3.59],
 [.374,-.016,.694,.415,-.041,2.71],
 [.430,-.021,.509,.452,-.027,2.1],
 [.50,-.032,.348,.431, .033,1.31],
 [.578,-.041,.281,.391, .048,1.25],
 [.677,-.036,.316,.362,-.045,1.28],
 [.817,-.062,.366,.31,-.805,1.795]
]
const outward=[
 [.181,.094,.341,.33, .593,1.66],
 [.267,.119,.449,.349,.786,2.01],
 [.352,.072,.401,.403, .558,1.651],
 [.430,.046,.396,.444, .216,1.78],
 [.514,-.106,.434,.388,-.743,1.892],
 [.631,-.113,.509,.351,-1.21,2.125],
 [.735,-.129,.463,.332,-1.19,2.18],
 [.891,-.091,.323,.353,-1.134,2.02]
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

const qHand=new T.Quaternion(),qGrip=new T.Quaternion(),shoulderSpace=new T.Quaternion()
const pole=new T.Vector3(),wrist=new T.Vector3(),centre=new T.Vector3()
const offsetR=new T.Vector3(),offsetL=new T.Vector3()
let rollR=0,rollL=PI,handGap=playerGrip

// The lead (left) hand holds the butt, trail hand below it, thumbs toward the
// club head. Fix the whole knuckle line to the shaft, not just a palm point.
function socketFrame(l,frame){
 const j=l.j
 qHand.copy(frame).multiply(rot.setFromAxisAngle(up,j<0?rollR:rollL))
  .multiply(rot.setFromAxisAngle(right,PI/2-gripSlope))
 const delta=j<0?offsetR:offsetL
 return delta.copy(up).applyQuaternion(frame).multiplyScalar(-j*handGap)
  .sub(wrist.copy(j<0?playerSocket:leadSocket).applyQuaternion(qHand))
}

function fitGrip(o){
 // Project the shared grip centre into both shoulder workspaces before
 // posing either elbow. A little reserve avoids locking the elbow straight.
 const {club,body,torso}=o
 local.copy(body.quaternion).multiply(torso.quaternion)
 shoulderSpace.copy(local).invert()
 qGrip.copy(shoulderSpace).multiply(club.quaternion)
 centre.copy(club.position).sub(body.position).applyQuaternion(shoulderSpace)
 for(const l of o.limbs)socketFrame(l,qGrip)
 for(let i=0;i<3;i++)for(const l of o.limbs){
  reach.copy(centre).add(l.j<0?offsetR:offsetL).sub(l.arm.position)
  const d=reach.length()
  if(d>.579)centre.addScaledVector(reach,(.579-d)/d)
  else if(d<.218)centre.addScaledVector(reach,(.218-d)/Math.max(.0001,d))
 }
 club.position.copy(centre).applyQuaternion(local).add(body.position)
}

export function clubHand(o,l){
 const {arm,elbow,hand,fingers,j}=l
 const shift=socketFrame(l,qGrip)
 wrist.copy(centre).add(shift)
 pole.set(.99*j,-.65-.25*Math.max(0,wrist.y-.43),.16)
 bend(arm,elbow,wrist,pole,.31,.29,-1)
 hand.rotation.order='YXZ'
 hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(qHand)
 fingers.position.set(-j*.015,-.095,0)
 fingers.rotation.set(gripSlope,0,-j*1.61)
}

// Preserve the previous stroke in shoulder space. A return stroke can
// reuse that finish directly, even if the actor turns or leaves the floor.
const flights=new WeakMap()
function newPose(){
 return {body:new T.Quaternion(),torso:new T.Quaternion(),head:new T.Quaternion(),
  hip:new T.Vector3(),grip:new T.Vector3()}
}
function swingFrame(o,t,walk,leg,seat,stagger){
 const {body,torso,head,club}=o
 const kind=club.userData?.kind
 const mop=kind==='mop',umbrella=kind==='umbrella'
 // Slide the trail hand down the mop handle to oppose its extra torque.
 handGap=mop?-.097:umbrella?-.047:playerGrip
 const swinging=o.swing?.type==='골프채'
 let flight=flights.get(o)
 if(!flight){
  flight={current:newPose(),prior:newPose()}
  flights.set(o,flight)
 }
 if(flight.swing!==o.swing){
  flight.join=flight.active&&!!o.swing&&flight.t<.97&&t<.15&&t<flight.t
  if(flight.join){
   const temp=flight.prior
   flight.prior=flight.current
   flight.current=temp
  }
  flight.swing=o.swing
 }
 const {current,prior}=flight
 // Keep the full crouch of the outgoing swing, including the knee
 // compression from clubChain. Only jump height lives in world space.
 const liftY=o.lastLift||0
 const join=flight.join?1-ss(t,0,swinging?.245:.23):0
 flight.active=swinging
 flight.t=t
 const top=swinging&&o.swing.style==='overhead',reverse=swinging&&o.swing.style==='outward'
 const path=top?overhead:reverse?outward:forehand
 const prepare=swinging?ss(t,0,top?.219:reverse?.246:.205):0
 const amount=(flight.join&&swinging?1:prepare)*(1-ss(t,.679,.97))
 const direction=top?.21:reverse?-1:1
 // Hips start turning before the chest. Load onto the back knee, drive
 // forward through contact, and catch the momentum on the forward leg.
 const hip=(2*ss(t,.203,.559)-1)*direction
 const shoulder=(2*ss(t,.281,.586)-1)*direction
 const drive=ss(t,.241,.465)*(1-ss(t,.469,.679))
 const compress=top?ss(t,.346,.558)*(1-ss(t,.591,.81)):0
 const lift=top?prepare*(1-ss(t,.29,.439)):0
 body.position.x=lerp(body.position.x,.065*hip,amount)
 body.position.y+=.022*lift-.091*compress-.043*amount*(1-drive)
 body.position.z+=amount*(.059*drive-.016*shoulder)
 body.rotation.y=lerp(body.rotation.y,.456*hip,amount)
 torso.rotation.y=lerp(torso.rotation.y,.681*shoulder,amount)
 torso.rotation.x=lerp(torso.rotation.x,.107+.037*drive+.342*compress-.199*lift,amount)
 torso.rotation.z=lerp(torso.rotation.z,.126*shoulder-.081*lift,amount)
 head.rotation.y=lerp(head.rotation.y,-.734*shoulder-.162*hip,amount)
 head.rotation.x+=.139*lift-.265*compress
 if(join){
  body.position.y-=liftY
  body.position.lerp(prior.hip,join)
  body.position.y+=liftY
  body.quaternion.slerp(prior.body,join)
  torso.quaternion.slerp(prior.torso,join)
  head.quaternion.slerp(prior.head,join)
 }
 const kick=leg?ss(t,0,.23)*(1-ss(t,.61,.95)):0
 const guard=Math.max(o.block||0,.35*(o.stance||0))
 const run=o.footwork?.run||0
 // Clear the rising knee by drawing the shaft towards the lead shoulder.
 const airborne=o.swing?.type==='날아차기'?ss(t,.054,.298)*(1-ss(t,.55,.84)):0
 const carryX=-.049+.049*walk-.033*guard+.119*airborne
 const carryY=.208+.148*guard+.125*run+.165*kick+.053*seat+.032*Math.abs(walk)+.092*airborne
 const carryZ=.333+.047*guard+.028*walk
 const carryYaw=(mop?-1.16:umbrella?-.835:-1.04)+.097*walk-.073*kick+.192*airborne
 const carryTilt=(mop?2.028:umbrella?2.391:2.186)+.299*guard+.128*run+.34*kick+.067*walk
 let i=0
 while(i<path.length-2&&t>path[i+1][0])i++
 const yaw=lerp(lerp(carryYaw,sample(path,t,i,4),amount),prior.yaw??0,join)
 const weight=mop?-.076:umbrella?.051:0
 const tilt=lerp(lerp(carryTilt,sample(path,t,i,5)+weight*drive,amount),prior.tilt??0,join)
 local.copy(body.quaternion).multiply(torso.quaternion)
 club.position.set(carryX,carryY,carryZ)
  .lerp(centre.set(sample(path,t,i,1),sample(path,t,i,2),sample(path,t,i,3)),amount)
  .lerp(prior.grip,join).applyQuaternion(local).add(body.position)
 club.quaternion.copy(local).multiply(rot.setFromAxisAngle(up,yaw))
  .multiply(rot.setFromAxisAngle(right,-tilt)).multiply(rot.setFromAxisAngle(up,-PI/2))
 // Let the trail hand unwind as the lead wrist turns over. In an overhead
 // stroke the shaft passes vertical, so use the lift rather than yaw.
 const wristLift=top?ss(t,.163,.27)*(1-ss(t,.309,.459)):0
 rollR=lerp(lerp(-.231,.51*yaw+.193*(tilt-1.66)+.324*wristLift,amount),prior.right??0,join)
 rollL=lerp(lerp(1.58,PI+.687*yaw-.537*wristLift,amount),prior.left??0,join)
 fitGrip(o)
 if(swinging){
  current.hip.copy(body.position)
  current.hip.y-=liftY
  current.body.copy(body.quaternion)
  current.torso.copy(torso.quaternion)
  current.head.copy(head.quaternion)
  current.grip.copy(centre)
  current.yaw=yaw
  current.tilt=tilt
  current.right=rollR
  current.left=rollL
 }
 club.visible=!o.down&&!stagger&&!o.gun
}

// Side steps and turning kicks replace the torso pose. Attach both wrists
// again in that moving frame, keeping the club clear of the attacking leg.
export function braceClub(o,t){
 swingFrame(o,t,0,!o.dodge,0,0)
 for(const limb of o.limbs)clubHand(o,limb)
}
