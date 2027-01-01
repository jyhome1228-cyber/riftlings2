import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {support,bend} from './combat.js'
import {clavicle} from './kinetics.js'
import {windup} from './agility.js'
import {contactPoint,soleY,soleZ} from './contact.js'

const {smoothstep:ss,lerp,clamp}=MathUtils
const {max,min,sin,cos}=Math
const duration=.744,hit=.284,touch=.524
const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))
const q=new Quaternion(),inverse=new Quaternion(),e=new Euler(),zero=new Quaternion()
const goal=new Vector3(),ankle=new Vector3(),hip=new Vector3(),v=new Vector3()

export function beginFlyingSide(o,air=0){
 const s=o.swing
 s.flyingSide=true
 s.duration=duration
 s.contact=hit/duration
 s.linkAt=.61/duration
 s.windup=windup(o)
 if(air>0)s.takeoff={y:o.body.position.y,velocity:clamp((air*2-.72)*4.75,-1.85,3.42)}
}

// The sole travels with the kicker after impact, even if the opponent
// is now falling away. Before contact, account for the remaining approach.
function aim(o,s,t){
 if(s.sideGoal)return goal.copy(s.sideGoal)
 o.root.worldToLocal(contactPoint(o,s,goal))
 if(s.target&&t<hit)goal.z-=clamp(goal.z-.967,-2*(hit-t),7.15*(hit-t))
 goal.x=clamp(goal.x,-.254,.254)
 goal.y=clamp(goal.y,.966,1.825)
 goal.z=clamp(goal.z,.676,1.11)
 if(t>=hit-.00001)s.sideGoal=goal.clone()
 return goal
}

function rotate(node,x,y,z,w){
 node.quaternion.slerp(q.setFromEuler(e.set(x,y,z,'XYZ')),w)
}

function flightHeight(s,t){
 const u=min(t/hit,1)
 const peak=s.takeoff?clamp(s.takeoff.y+.082,1.156,1.386):1.156
 if(t<hit){
  if(s.takeoff)return lerp(s.takeoff.y,peak,ss(u,0,1))+s.takeoff.velocity*hit*u*(1-u)**2
  const rise=clamp((t-.062)/(hit-.062),0,1)
  return .746+.087*(1-ss(t,0,.062))+(peak-.746)*(2*rise-rise*rise)
 }
 // Continue downward through touchdown. The ankle and knee stop the
 // descent together, with zero vertical speed at maximum compression.
 if(t<touch)return peak-(peak-.808)*((t-hit)/(touch-hit))**2
 const dt=.063
 const give=(peak-.808)*dt/(touch-hit)
 return .808-give*(1-(1-min(1,(t-touch)/dt))**2)+(.047+give)*ss(t,touch+dt,duration)
}

// Roll over the front tread at push-off and reverse the roll as the
// support foot takes the landing. Anchor the ball through the last glide.
function foot(o,l,t,w,lead,fold,extension,yaw,pitch){
 const {body,swing:s}=o
 const {thigh,knee,shoe,j}=l
 const lift=lead?pulse(t,.035,.173,.581):pulse(t,.076,.211,touch)
 const reach=ss(t,lead?.344:.319,lead?.581:touch)
 const push=s.takeoff?0:pulse(t,.008,.103,.198)
 const toe=push*.49+(lead?.169:.279)*pulse(t,.432,lead?.549:.51,lead?.634:.607)
 const turn=j*(.104+.127*reach)
 const tread=.19*(1-cos(toe))+.061*sin(toe)
 let x=j*(.136+.047*lift)
 let y=.061*cos(toe)+.19*sin(toe)
 if(s.takeoff)y+=max(0,body.position.y-.756)*(1-ss(t,.128,.234))
 let z=lerp(lead?.054:-.149,lead?.206:-.126,reach)+tread
 if(lead){
  // Tuck first, then press the heel out. The knee folds again before
  // lowering the kicking foot in front of the planted support leg.
  const tuck=ss(t,.035,.183)*(1-ss(t,.371,.581))
  x=lerp(lerp(x,j*.249,tuck),goal.x,extension)
  y=lerp(lerp(y,body.position.y-.323,tuck),goal.y,extension)
  z=lerp(lerp(z,.289,tuck),goal.z,extension)
  support(thigh,knee,shoe,body,x,y,z,lerp(turn,yaw,extension),
   lerp(toe+.364*tuck,pitch,extension),w,.48*tuck+.52*extension)
 }else{
  y+=lift*.355+(s.takeoff?.162:.081)*pulse(t,.359,.448,touch)
  if(t>=touch&&t<.65){
   const r=.19*cos(toe)-.061*sin(toe)
   if(!s.tread)s.tread=o.root.localToWorld(new Vector3(x+r*sin(turn),0,z+r*cos(turn)))
   o.root.worldToLocal(v.copy(s.tread))
   const plant=1-ss(t,.598,.65)
   x=lerp(x,v.x-r*sin(turn),plant)
   z=lerp(z,v.z-r*cos(turn),plant)
  }
  support(thigh,knee,shoe,body,x,y,z,turn,toe+.469*lift,w)
  // Fold the trailing shin underneath the hips. Turning the thigh out
  // carries that boot across the silhouette, well below the striking leg.
  rotate(thigh,-.441,j*1.322,j*.511,fold*w)
  rotate(knee,2.243,0,0,fold*w)
  rotate(shoe,.173,-j*.119,j*.087,fold*w)
 }
 const flex=shoe.quaternion.angleTo(zero)
 if(flex>1.14)shoe.quaternion.slerp(zero,1-1.14/flex)
}

export function flyingSidePose(o){
 const {swing:s,body,torso,head}=o
 const t=s.t*duration,j=s.side
 const w=1-ss(t,.577,duration)
 const load=s.takeoff?0:pulse(t,0,.064,.144)
 const twist=ss(t,.062,.254)*(1-ss(t,.335,.551))
 const open=ss(t,.095,.274)*(1-ss(t,.328,.535))
 const spread=ss(t,.074,.266)*(1-ss(t,.354,.55))
 const fold=ss(t,.086,.238)*(1-ss(t,.337,.512))
 const extension=ss(t,.156,hit)*(1-ss(t,.313,.445))
 const catchStep=pulse(t,.435,.584,.724)
 const brace=ss(t,.426,.586)
 const drive=ss(t,.124,.261)*(1-ss(t,.329,.433))
 const yaw=j*.072,pitch=-1.674
 aim(o,s,t)
 // Offset the ankle to put the ball of the shoe against the face.
 goal.sub(ankle.set(0,soleY,soleZ).applyQuaternion(q.setFromEuler(e.set(pitch,yaw,0,'YXZ'))))
 body.position.lerp(v.set(-j*(.056*load+.066*catchStep),flightHeight(s,t),.057*load-.018*twist+.033*brace),w)
 rotate(body,-.129*twist,j*(.177*load-1.247*twist-.131*brace),j*(-.083*load+.082*twist+.101*catchStep),w)
 hip.set(j*.108,0,0).applyQuaternion(body.quaternion).add(body.position)
 ankle.subVectors(goal,hip)
 const d=ankle.length()
 if(d>.001)body.position.addScaledVector(ankle,drive*clamp(d-.841,-.207,.196)/d)
 // Open the chest broadside as the pelvis turns. The chin stays facing
 // the opponent while the arms reach along opposite diagonals.
 q.setFromEuler(e.set(.197+.214*load-.643*open+.096*catchStep,-j*(1.091*open+.187*brace),j*(.06*open-.086*catchStep),'XYZ'))
 torso.quaternion.slerp(inverse.copy(body.quaternion).invert().multiply(q),w)
 rotate(head,-.122+.254*open-.113*catchStep,j*.92*open,-j*.177*open,w)
 for(const l of o.limbs){
  const lead=l.j===j
  foot(o,l,t,w,lead,fold,extension,yaw,pitch)
  const swing=lead?spread:open
  clavicle(l,(.034*swing+.022*catchStep)*w,((lead?.041:-.043)*swing+.034*brace)*w)
  rotate(l.arm,lerp(-.429-.224*brace,lead?-.346:.112,swing),-l.j*.191,
   l.j*lerp(.215,lead?1.438:2.375,swing),w)
  rotate(l.elbow,lerp(-1.633-.44*brace,lead?-.421:-.316,swing),0,0,w)
  bend(l.arm,l.elbow,v.set(l.j*.154,.622+l.j*.027,.286),ankle.set(l.j*.31,-1,-.28),.31,.346,-1,brace*w)
  rotate(l.hand,.051,l.j*.087*swing,-l.j*.119*swing,w)
  l.fingers.rotation.z=lerp(l.fingers.rotation.z,-l.j*(1.97-1.328*swing),w)
 }
 if(s.windup){
  const from=1-ss(t,0,.137)
  if(s.takeoff){
   body.position.x=lerp(body.position.x,s.windup.hip.x,from)
   body.position.z=lerp(body.position.z,s.windup.hip.z,from)
  }else body.position.lerp(s.windup.hip,1-ss(t,0,.079))
  for(const [socket,rest] of s.windup.shoulders)socket.lerp(rest,from)
  for(const [node,start] of s.windup.rotations)node.quaternion.slerp(start,from)
  if(!from)s.windup=null
 }
 let depth=0
 for(const l of o.limbs){
  depth=max(depth,-l.shoe.localToWorld(v.set(0,-.061,.19)).y,-l.shoe.localToWorld(v.set(0,-.061,-.067)).y)
  l.curl?.()
 }
 body.position.y+=depth
}
