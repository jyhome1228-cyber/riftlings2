import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bend} from './combat.js'
import {clavicle} from './kinetics.js'
import {clubPhase} from './club-combat.js'

const {sin,cos,PI}=Math
const {smoothstep:ss,lerp}=T.MathUtils
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
const offset=new T.Vector3(),reach=new T.Vector3()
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
 club.userData.grounded=false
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
 club.userData.grounded=true
}
export function equipClub(club,actor){
 detach(club)
 club.userData.grounded=false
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
 // Kim's warm-up has a lower strike plane. For a live swing or a carry,
 // use exactly the two-hand grip and timing of the corresponding action.
 if(player||!o.practice||o.swing||seat||o.moving||o.down||o.flight)
  return swingFrame(o,t,walk,leg,seat,stagger)
 const {body,torso,head,club}=o
 handGap=playerGrip
 wind=elbowFinish=extension=0
 const phase=(elapsed*.267+.078)%1
 const load=ss(phase,.01,.25),unwind=ss(phase,.252,.608)
 const back=1-ss(phase,.645,1)
 const sweep=load*back,turn=(2*unwind-load)*back
 const cock=(load-ss(phase,.275,.43))*back
 const release=ss(phase,.43,.626)*sweep
 const contact=ss(phase,.291,.43)*(1-ss(phase,.43,.57))*sweep
 const yaw=turn*1.22
 body.position.x+=turn*.069
 body.position.y-=.028*cock+.01702
 body.position.z+=.062*contact
 body.rotation.y+=.42*yaw+.088*contact
 torso.rotation.y=lerp(torso.rotation.y,.58*yaw-.073*contact,sweep)
 torso.rotation.x+=.1998+.064*cock-.11*release
 torso.rotation.z+=.16*turn
 head.rotation.y=lerp(head.rotation.y,-yaw*.78,sweep)
 head.rotation.x+=.1295
 const handYaw=yaw*.72+.18*turn
 const radius=.339+.035*sweep+.11*contact
 club.position.set(body.position.x+sin(handYaw)*radius+.045*(1-sweep),
  .972+.295*cock+.409*release,
  body.position.z+cos(handYaw)*radius)
 const azimuth=(2*ss(phase,.265,.595)-1)*sweep*1.76
 const tilt=.463+1.39*cock+1.62*release
 club.quaternion.setFromAxisAngle(up,azimuth)
  .multiply(rot.setFromAxisAngle(right,-tilt))
  .multiply(rot.setFromAxisAngle(up,-.5*PI))
 // Keep the finger axes parallel to the shaft. The lead wrist winds up
 // during the backswing, then the trail wrist rolls through the finish.
 const relative=azimuth-yaw
 rollR=.51*relative+.193*(tilt-1.66)+.155+.09*cock-.74*release
 rollL=PI+.687*relative+.15+.57*cock-.19*release
 fitGrip(o)
 club.visible=!o.down&&!stagger
}

// The grip follows the shoulders, the head trails the wrists. Values in the
// moving chest frame: phase, hand centre XYZ, shaft yaw and tilt. At impact
// the hands are well ahead of the hips. The head carries on past the body.
const forehand=[
 [.202,-.112,.688,.313,-.865,2.17],
 [.289,-.119,.659,.29,-.964,2.005],
 [.358,-.091,.513,.358,-.933,1.91],
 [.430,-.052,.392,.439,-.234,1.68],
 [.504, .04,.39,.397, .436,1.525],
 [.609, .115,.636,.315,.845,2.102],
 [.694, .091,.683,.267,.922,2.244],
 [.817, .065,.486,.31, .65,2.34],
 [.934,-.038,.29,.341,-.38,2.24]
]
// The iron winds behind the trailing shoulder. The wrists turn over
// later than the hips, then the grip crosses the usual contact plane.
const fullSwing=[
 [.174,-.253,.711,.265,-.765,1.91],
 [.246,-.247,.706,.265,-1.015,1.735],
 [.311,-.151,.605,.348,-1.008,1.86],
 [.362,-.078,.495,.376,-.904,1.91],
 ...forehand.slice(3,5),
 [.580,.121,.542,.333,.88,1.78],
 [.650,.132,.641,.306,1.025,1.96],
 [.730,.125,.637,.28,1.045,2.12],
 [.790,.130,.632,.278,1.00,2.16],
 [.875,.065,.486,.31,.65,2.34],
 [.972,-.038,.29,.341,-.38,2.24]
]
const overhead=[
 [.16,-.093,.789,.296,-.62,2.68],
 [.264,-.028,1.084,.142,-.091,3.93],
 [.302,-.016,1.078,.163,-.051,3.81],
 [.374,-.016,.796,.385,-.04,2.89],
 [.430,-.021,.509,.452,-.027,2.1],
 // Check the downswing with the wrists before the head reaches the floor.
 // Leave room for the trail hand to take the shaft alone on a diving roll.
 [.50,-.032,.357,.431, .033,1.39],
 [.578,-.041,.308,.391, .048,1.39],
 [.677,-.036,.324,.362,-.045,1.37],
 [.817,-.062,.366,.31,-.805,1.795]
]
const toolOutward=[
 [.181,.094,.341,.33, .593,1.66],
 [.267,.119,.449,.349,.786,2.01],
 [.352,.072,.401,.403, .558,1.651],
 [.430,.046,.396,.444, .216,1.78],
 [.514,-.106,.485,.38,-.743,1.892],
 [.631,-.113,.683,.296,-1.13,2.125],
 [.735,-.129,.631,.295,-1.14,2.18],
 [.891,-.091,.323,.353,-1.134,2.02]
]
const outward=[
 [.094,.025,.467,.358,.18,2.12],
 [.169,.155,.587,.335,.56,1.94],
 [.243,.221,.605,.290,.81,1.79],
 [.307,.153,.538,.357,.91,1.86],
 [.362,.081,.427,.405,.60,1.69],
 [.430,.046,.396,.444,.216,1.78],
 [.514,-.106,.485,.38,-.743,1.892],
 [.592,-.137,.602,.319,-1.00,1.86],
 [.666,-.186,.659,.301,-1.14,1.94],
 [.744,-.163,.680,.295,-1.13,2.04],
 [.806,-.140,.651,.294,-1.11,2.12],
 [.889,-.096,.425,.329,-.89,2.14],
 [.972,-.091,.323,.353,-1.134,2.02]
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
const wristAxis=new T.Vector3(),forearmAxis=new T.Vector3(),armAxis=new T.Vector3(),comfortPole=new T.Vector3()
let rollR=0,rollL=PI,handGap=playerGrip,wind=0,elbowFinish=0,strokeSide=1,extension=0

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
 // The elbow on the loading side folds behind the raised wrist.
 // The opposite elbow tracks underneath, then opens as the grip crosses
 // the chest. Keep a smooth pole trajectory and solve the wrist once.
 const trail=j===-strokeSide
 const bent=trail?wind:elbowFinish
 const across=trail?elbowFinish:wind
 pole.set(j*(.99+.11*bent-.09*across),
  -.65-.25*Math.max(0,wrist.y-.43)+.16*bent-.08*across,
  .16-.17*bent+.10*across)
 bend(arm,elbow,wrist,pole,.31,.29,-1)
 if(wind||elbowFinish||extension){
  // Use the forearm direction and the true hand axis to keep wrist
  // flexion comfortable, while retaining the original two grip sockets.
  wristAxis.set(0,-1,0).applyQuaternion(qHand)
  forearmAxis.set(0,-1,0).applyQuaternion(elbow.quaternion).applyQuaternion(arm.quaternion)
  const flex=forearmAxis.angleTo(wristAxis)
  // Blend gradually to avoid snapping the elbow across the shoulder
  // at the top of the backswing. The butt hand folds under the shaft
  // as the lower hand extends, then the roles reverse after contact.
  const correction=ss(flex,.48,1.35)*(j<0?.77:strokeSide===1?.65:.53)*
   ss(Math.max(wind,elbowFinish,extension),0,.97)
  if(correction){
   armAxis.copy(wrist).sub(arm.position).normalize()
   pole.addScaledVector(armAxis,-pole.dot(armAxis)).normalize()
   comfortPole.copy(wristAxis).negate().addScaledVector(armAxis,wristAxis.dot(armAxis)).normalize()
   pole.lerp(comfortPole,correction).normalize()
   bend(arm,elbow,wrist,pole,.31,.29,-1)
  }
 }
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
 if(swinging)t=clubPhase(t,club,o.swing.style)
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
 const top=swinging&&o.swing.style==='overhead',reverse=swinging&&o.swing.style==='outward'
 const wide=swinging&&!top&&!reverse&&!mop&&!umbrella
 const backhand=swinging&&reverse&&!mop&&!umbrella
 const horizontal=wide||backhand
 // Spread the longer return across the blend without a mid-turn speed spike.
 const blend=flight.join?1-ss(t,0,horizontal?.264:swinging?.245:.23):0
 const join=horizontal?blend+.34*blend*(1-blend)*(1-2*blend):blend
 flight.active=swinging
 flight.t=t
 const path=top?overhead:reverse?(mop||umbrella?toolOutward:outward):wide?fullSwing:forehand
 const prepare=swinging?ss(t,0,top?.204:reverse?(backhand?.249:.246):wide?.211:.209):0
 // Start recovering the hips while the grip is still wrapping. Keeping
 // every joint at the finish until .77 made the return nearly as fast as
 // the stroke itself, especially on the forehand.
 const bat=horizontal&&kind==='bat'
 const striking=swinging&&(kind==='bat'||kind==='golf'||mop)
 const baseball=club.userData.profile==='baseball'
 const loaded=flight.join&&swinging?1:prepare
 const amount=loaded*(1-ss(t,horizontal?.682:mop&&!top?.586:.679,horizontal||mop&&!top?.996:.97))
 const hands=horizontal?loaded*(1-ss(t,bat?.677:.710,.996)):amount
 const direction=top?.21:reverse?-1:1
 // Hips start turning before the chest. Load onto the back knee, drive
 // forward through contact, and catch the momentum on the forward leg.
 // Pelvis leads, rib cage trails, then weight settles past the lead foot.
 const settle=ss(t,.46,horizontal?.69:.63)*(1-ss(t,horizontal?.78:.65,horizontal?.96:.905))
 const hip=(2*ss(t,.203,.559)-1)*direction
 const shoulder=(2*ss(t,.281,.586)-1)*direction
 const drive=ss(t,.241,.465)*(1-ss(t,.469,.679))
 const compress=top?ss(t,.346,.558)*(1-ss(t,.591,.81)):0
 const lift=top?prepare*(1-ss(t,.29,.439)):0
 // A side-on ready position reveals both arms from the shoulder camera.
 // Cock over the trail shoulder, let the hips lead, then wrap the shaft
 // around the opposite shoulder. Match the existing strike plane at .43.
 const ready=!leg&&!o.dodge&&!o.roll&&!seat?(1-amount)*(1-.78*(o.footwork?.run||0)):0
 const coil=!swinging||top?0:direction*(-ss(t,.01,.218)*(1-ss(t,.238,.43))+
  ss(t,.43,horizontal?.65:.61)*(1-ss(t,horizontal?.78:.71,horizontal?.97:.91)))
 const load=!swinging?0:top?lift:ss(t,0,.215)*(1-ss(t,.26,.43))
 const finish=!swinging?0:top?compress:ss(t,.43,horizontal?.645:.58)*(1-ss(t,horizontal?.77:.64,horizontal?.956:.922))
 body.position.x=lerp(body.position.x,.065*hip,amount)+.045*coil
 body.position.y-=.034*ready+.028*amount*(1-drive)+.033*load*(top?0:1)+.032*finish
 body.rotation.y-=.146*ready
 torso.rotation.y-=.411*ready
 head.rotation.y+=.462*ready
 torso.rotation.z-=.065*ready
 torso.rotation.x+=.064*ready
 body.position.y+=.034*lift-.077*compress-.043*amount*(1-drive)
 body.position.z+=amount*(.059*drive-.016*shoulder)+.035*settle
 body.position.x+=direction*.023*settle
 body.rotation.y=lerp(body.rotation.y,.456*hip+.121*coil,amount)
 torso.rotation.y=lerp(torso.rotation.y,.681*shoulder+.248*coil,amount)
 torso.rotation.x=lerp(torso.rotation.x,.107+.037*drive+.342*compress-.199*lift,amount)
 torso.rotation.z=lerp(torso.rotation.z,.126*shoulder-.081*lift,amount)
 head.rotation.y=lerp(head.rotation.y,-.734*shoulder-.162*hip-.113*coil,amount)
 head.rotation.x+=.139*lift-.265*compress
 // Wind against the rear leg. Keep the impact pose fixed at .43.
 if(swinging&&(!reverse||backhand)){
  const brace=ss(t,.028,.214)*(1-ss(t,.234,.403))
  body.position.y-=.025*brace+.012*settle
  torso.rotation.x+=.067*brace+.071*settle
  torso.rotation.z+=direction*(.066*brace-.054*settle)
  torso.rotation.y+=direction*.103*settle
  head.rotation.x-=.055*brace
  head.rotation.y-=direction*.085*settle
 }
 // Match the target at contact. The pelvis starts to unwind first,
 // then the ribs, while the head remains turned towards the target.
 if(horizontal||((mop||umbrella)&&swinging&&!top)){
  const scale=horizontal?(backhand?-1.86:1.97):(mop?.64:.8)*direction
  const draw=ss(t,.008,.196)
  const turn=draw*(1-ss(t,.198,.38))
  const lag=draw*(1-ss(t,.235,.405))
  body.rotation.y-=.16*turn*scale
  torso.rotation.y-=.17*lag*scale
  head.rotation.y+=.258*lag*scale
  body.position.z-=.085*turn*Math.abs(scale)
  body.position.y+=.032*turn*Math.abs(scale)
 }
 if(horizontal){
  // Let the hips finish turning before the club comes around the
  // back of the far shoulder. The head spots the target and then follows.
  const wrap=ss(t,.464,.668)*(1-ss(t,.782,.975))
  // Catch the swing on the lead leg first, then allow the chest and
  // wrists to decelerate after the club head reaches the far shoulder.
  const brakeHip=ss(t,.462,.603)*(1-ss(t,.698,.912))
  const brakeRib=ss(t,.555,.724)*(1-ss(t,.817,.979))
  body.rotation.y+=direction*(.226*wrap-.067*brakeHip)
  torso.rotation.y+=direction*(.328*wrap+.068*brakeRib)
  body.position.x+=direction*(.034*wrap+.016*brakeHip)
  body.position.y-=.014*brakeHip
  torso.rotation.x-=.069*wrap-.033*brakeRib
  head.rotation.y-=direction*(.113*wrap+.043*brakeRib)
  // Keep the gaze on the swing line during acceleration, then spot the
  // target again before the torso uncoils into the ready stance.
  const track=ss(t,.19,.373)*(1-ss(t,.458,.573))
  const spot=ss(t,.55,.694)*(1-ss(t,.799,.967))
  head.rotation.y-=direction*(.096*track+.146*spot)
  head.rotation.x-=.048*track+.033*spot
  if(bat){
   // The heavier barrel loads the rear knee and settles into the lead
   // thigh after contact, leaving the shared collision pose unchanged.
   const gather=ss(t,.052,.21)*(1-ss(t,.235,.409))
   const check=ss(t,.475,.657)*(1-ss(t,.737,.932))
   body.position.y-=.018*gather+.021*check
   body.position.z-=.015*check+.014*gather
   torso.rotation.x+=.036*gather+.031*check
   head.rotation.x-=.026*gather+.042*check
  }
 }
 // The rear heel turns first, followed by the hips, ribs and arms.
 // The release passes the original .43 contact. Spread the braking
 // force over the lead knee while the barrel or mop is still travelling.
 const pivot=striking?ss(t,.112,.266)*(1-ss(t,.266,.43)):0
 const pull=striking?ss(t,.181,.322)*(1-ss(t,.322,.43)):0
 const absorb=striking?ss(t,.43,.568)*(1-ss(t,.568,.823)):0
 const coast=striking?ss(t,.492,.669)*(1-ss(t,.692,.958)):0
 if(striking){
  const side=reverse?-1:1
  const leverage=top?.36:mop?1.22:bat?.79:1
  const pivotYaw=side*leverage*(.11*pivot-.064*absorb)
  const reachYaw=side*leverage*(.045*pivot-.026*pull+.053*coast)
  body.rotation.y+=pivotYaw
  torso.rotation.y+=reachYaw
  head.rotation.y-=.87*(pivotYaw+reachYaw)
  body.position.x+=side*((top?-.038:-.021)*load+.029*pull+.022*absorb-.024*coast)
  body.position.z+=.022*pull+(top?.043:.021)*absorb-.015*coast
  body.position.y-=.018*pull+(top?.037:bat?.024:.018)*absorb-.022*coast
  torso.rotation.x+=(top?.089:.037)*absorb-.021*coast
  torso.rotation.z+=side*(.061*pull-.047*absorb)
  head.rotation.x-=.057*absorb
  // Glide each shoulder on the arc of the clavicle. The reaching
  // blade slides forward as the bent arm retracts behind the ribs.
  for(const l of o.limbs){
   const lead=l.j===side
   const rest=l.socketRest??=l.arm.position.clone()
   const rise=top?.034*lift-.028*absorb:
    (lead?.007:.024)*load+(lead?.021:.009)*coast-.013*pull
   const slide=top?.024*lift+.033*absorb:
    (lead?.044:-.022)*load+(lead?-.016:.049)*coast+(lead?-.01:.035)*pull
   clavicle(l,l.arm.position.y-rest.y+rise,l.arm.position.z-rest.z+slide)
  }
 }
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
 // Carry above the rising knee and roll the shaft toward the lead shoulder.
 const airborne=o.swing?.type==='날아차기'?ss(t,.054,.298)*(1-ss(t,.55,.84)):0
 // The mop and umbrella balance farther from the grip. Keep their
 // carry low and wide, and the iron tucked high over the shoulder.
 const tool=mop||umbrella
 const carryX=(tool?-.049+.049*walk-.033*guard:-.082+.047*walk-.032*guard)+.119*airborne
 const carryY=(tool?.208+.148*guard+.125*run:.331+.143*guard+.082*run)+
  .165*kick+.053*seat+.032*Math.abs(walk)+.092*airborne
 const carryZ=tool?.333+.047*guard+.028*walk:.361+.027*guard+.025*walk
 const carryYaw=(tool?(mop?-1.16:-.835)+.097*walk-.073*kick:-.519-.319*run+.084*walk-.29*kick)+.192*airborne
 const carryTilt=tool?(mop?2.028:2.391)+.299*guard+.128*run+.34*kick+.067*walk:
  2.54+.221*guard+.059*run+.12*kick+.063*walk
 let i=0
 while(i<path.length-2&&t>path[i+1][0])i++
 // Delay the club head, then release it through the unchanged strike point.
 const release=(t-.43)*ss(t,.347,.427)*(1-ss(t,.433,.519))
 const whip=top?0:direction*(wide?5.4:backhand?4.5:mop?1.65:1.24)*release
 // The bat chambers closer to the shoulder. The mop follows a
 // longer, flatter arc and its head trails the hands for longer.
 const lag=!striking||top?0:direction*((mop?-.18:bat?-.095:-.068)*pull+
  (mop?.12:bat?.045:.023)*coast)
 const yaw=lerp(lerp(carryYaw,sample(path,t,i,4)+whip+lag,hands),prior.yaw??0,join)
 const weight=mop?-.076:umbrella?.051:0
 // Brake the longer mop after contact, before its cotton head clips the floor.
 const brake=mop&&top?.182*ss(t,.43,.523)*(1-ss(t,.625,.745)):0
 const plane=top?(mop?.231:bat?.164:.137)*absorb:
  mop?-.163*load-.204*coast:bat?(baseball?.164:.118)*load-.112*coast:.012*load+.062*coast
 const tilt=lerp(lerp(carryTilt,sample(path,t,i,5)+weight*drive+brake+plane+(top?1.12*release:0),hands),prior.tilt??0,join)
 local.copy(body.quaternion).multiply(torso.quaternion)
 club.position.set(carryX,carryY,carryZ)
  .lerp(centre.set(sample(path,t,i,1),sample(path,t,i,2)+(mop?-.061*coast:bat?.023*load:0),sample(path,t,i,3)+(reverse?-.015:.032)*pull+.025*absorb),hands)
  .lerp(prior.grip,join).applyQuaternion(local).add(body.position)
 club.quaternion.copy(local).multiply(rot.setFromAxisAngle(up,yaw))
  .multiply(rot.setFromAxisAngle(right,-tilt)).multiply(rot.setFromAxisAngle(up,-PI/2))
 // Let the trail hand unwind as the lead wrist turns over. In an overhead
 // stroke the shaft passes vertical, so use the lift rather than yaw.
 const wristLift=top?ss(t,.163,.27)*(1-ss(t,.309,.459)):0
 rollR=lerp(lerp(-.231,.51*yaw+.193*(tilt-1.66)+.324*wristLift,hands),prior.right??0,join)
 const hinge=horizontal?direction*.204*ss(t,0,.192)*(1-ss(t,.311,.425)):0
 rollL=lerp(lerp(1.58,PI+.687*yaw-.537*wristLift,hands)+hinge,prior.left??0,join)
 if(horizontal){
  rollR-=.39*ss(yaw,.22,.83)*(1-join)
  rollL+=.22*ss(yaw,.22,.83)*(1-join)
 }
 // Articulate the elbow plane throughout loading and the finish.
 // Carry and overhead continue to use the more vertical elbow path.
 strokeSide=reverse?-1:1
 const arc=swinging&&!top&&(horizontal||mop)
 wind=arc?ss(t,.015,.178)*(1-ss(t,.245,.463))*(1-join):0
 elbowFinish=arc?ss(t,.421,.638)*(1-ss(t,.769,.985))*(1-join):0
 extension=striking?(top?.6*lift+.49*absorb:.81*pull+.71*absorb)*(1-join):0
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
 club.visible=!o.down&&!stagger
}

// Side steps and turning kicks replace the torso pose. Attach both wrists
// again in that moving frame, keeping the club clear of the attacking leg.
export function braceClub(o,t){
 swingFrame(o,t,0,!o.dodge,0,0)
 for(const limb of o.limbs)clubHand(o,limb)
}
