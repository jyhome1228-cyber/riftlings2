// Coordinates are relative to the facing root (+Z forwards, -X right).
// Only the pelvis and its descendants turn. Movement and hit timing remain
// in the game controller, so the camera can stay on the target.
import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {bend} from './combat.js'
import {driveHeel} from './kinetics.js'
import {playerGrip,playerSocket,braceClub} from './golf.js'
import {contactPoint,heelY,heelZ} from './contact.js'
const {sin,cos,PI,min,max}=Math
const {smoothstep:ss,lerp}=MathUtils
const q=new Quaternion(),inv=new Quaternion(),joint=new Quaternion()
const v=new Vector3(),pole=new Vector3(),up=new Vector3(0,1,0),down=new Vector3(0,-1,0)
const e=new Euler()
// Load the pivot in the opposite direction first. Overlap both parts of
// the turn so the hip still has angular velocity as the heel connects.
const spinAngle=t=>.254*pulse(t,.01,.139,.312)-2*PI*(.585*ss(t,.106,.625)+.415*ss(t,.408,.915))
const pulse=(x,a,b,c)=>ss(x,a,b)*(1-ss(x,b,c))
const span=(x,a,b,c,d)=>ss(x,a,b)*(1-ss(x,c,d))
function rotate(node,x,y,z,w,order='XYZ'){
 node.quaternion.slerp(q.setFromEuler(e.set(x,y,z,order)),w)
}
function position(node,x,y,z,w){
 node.position.lerp(v.set(x,y,z),w)
}

// Foot IK with a free pole for the knee. A spinning support foot pivots
// under the ball of the foot. The heel turns with the hip during extension.
function plant(o,l,x,y,z,yaw,pitch,w,dx=sin(yaw),dy=0,dz=cos(yaw)){
 const {thigh,knee,shoe}=l
 inv.copy(o.body.quaternion).invert()
 v.set(x,y,z).sub(o.body.position).applyQuaternion(inv)
 pole.set(dx,dy,dz).applyQuaternion(inv)
 bend(thigh,knee,v,pole,.432,.417,1,w)
 joint.copy(o.body.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion).invert()
 shoe.quaternion.slerp(joint.multiply(q.setFromEuler(e.set(pitch,yaw,0,'YXZ'))),w)
}
function guard(l,x,y,z,wide,w){
 const {arm,elbow,j}=l
 bend(arm,elbow,v.set(j*x,y,z),pole.set(j*wide,-.97,-.33),.31,.346,-1,w)
 rotate(l.hand,.06,0,j*.045,w)
 l.fingers.rotation.z=lerp(l.fingers.rotation.z,-j*2.04,w)
}
function point(o,node,x,y,z){
 v.set(x,y,z)
 while(node!==o.root){
  v.applyQuaternion(node.quaternion).add(node.position)
  node=node.parent
 }
 return v
}

// Find contact under the actual pose. As the weight crosses the curved
// back, it goes from forearm to shoulder blade to hips and then to soles.
export function ground(o){
 const {body,head,torso}=o
 let depth=-Infinity
 function touch(node,x,y,z,r){
  const d=r-point(o,node,x,y,z).y
  if(d>depth)depth=d
 }
 touch(body,0,.011,0,.134)
 touch(torso,0,.19,-.012,.13)
 touch(torso,0,.414,-.015,.142)
 touch(head,0,.137,-.007,.121)
 touch(head,0,.223,-.021,.078)
 for(const l of o.limbs){
  touch(l.arm,0,0,0,.106)
  touch(l.elbow,0,0,0,.071)
  touch(l.hand,0,-.054,0,.057)
  touch(l.knee,0,0,0,.094)
  touch(l.shoe,0,0,o.roll?-.067:-.029,.06)
  touch(l.shoe,0,0,o.roll?.183:.146,.06)
 }
 return depth
}

const stanceFeet=[new Vector3(),new Vector3()]
function roll(o,t,w){
 const {body,torso,head}=o
 // Cache the feet of the stance we're returning to before rotating the
 // pelvis. Cancel the remaining forward travel while rising over them.
 const remaining=(o.roll.length??3.25)*(1-ss(t,0,1))
 if(t>.55)for(const l of o.limbs)stanceFeet[+(l.j>0)].copy(point(o,l.shoe,0,0,0))
 const push=ss(t,.08,.295),land=ss(t,.685,.785),rise=ss(t,.785,.986)
 const tuck=span(t,.121,.343,.594,.815),shoulder=pulse(t,.176,.405,.664)
 // Keep the club on the high shoulder. Reach diagonally with the free
 // hand, take weight on that forearm, tuck the chin towards the other side.
 const pitch=2*PI*(.165*ss(t,.055,.355)+.639*ss(t,.204,.754)+.196*ss(t,.619,.968))
 const height=lerp(.832-.327*push-.179*tuck,.139+.25*ss(t,.629,.796)+.444*rise,ss(t,.512,.615))
 position(body,.146*shoulder-.036*tuck,height,
  .087*push-.169*land+.082*rise,w)
 rotate(body,pitch,-.12*shoulder,.167*shoulder,w)
 rotate(torso,.147+.785*span(t,.038,.237,.73,.981),
  -.403*shoulder,.665*shoulder,w)
 rotate(head,.12+.768*tuck,-.689*shoulder,.426*shoulder,w)
 for(const l of o.limbs){
  const {j,thigh,knee,shoe,arm,elbow,hand,fingers}=l
  const lead=j===1
  const gather=span(t,lead?.18:.22,lead?.379:.432,lead?.683:.657,.803)
  const fold=span(t,.139,.331,.7,.828)
  const extend=pulse(t,.504,lead?.676:.691,.791)
  const tuckWeight=w*span(t,.125,.205,.721,.801)
  rotate(thigh,-1.46-.745*gather-.137*j*tuck+.866*extend,.11*j,.168*j,tuckWeight)
  rotate(knee,1.69+.748*fold+.062*j*gather,0,0,tuckWeight)
  rotate(shoe,.233+.297*gather-.493*extend,0,0,tuckWeight)
  const step=1-ss(t,.135,lead?.284:.246)
  const plantWeight=max(step,ss(t,lead?.607:.623,lead?.724:.741))
  if(plantWeight>0){
   const dest=stanceFeet[+lead]
   const catchFoot=ss(t,.606,lead?.724:.741)
   const x=lerp(j*.183,dest.x,catchFoot)
   const reach=stepReach(remaining+dest.z,.728)
   const z=lerp(j*.117-.172*push,reach,ss(t,.443,.601))
   const toe=.38*pulse(t,.101,.227,.284)
   const y=.061+.19*sin(toe)+.156*span(t,.41,.56,.599,lead?.724:.741)
   const yaw=j*lerp(.061+.133*(o.stance||0),.173,w)
   const support=t<.5?w:1-ss(t,.955,1)
   // As the shin comes around the hip, steer the kneecap upward first.
   // A purely forward bend pole passes through the leg axis here.
   const kneeUp=.775*span(t,.5,.6,.721,.875)
   plant(o,l,x,y,z,yaw,toe,plantWeight*support,sin(yaw)*(.65+.35*w),kneeUp,1)
  }
  const reach=lead?pulse(t,.02,.228,.414):pulse(t,.046,.265,.394)
  const brace=span(t,.305,.423,.612,.823)
  rotate(arm,-.262-1.108*reach-.424*brace,j*.172,j*(.302+.072*reach+.177*brace),w,'YXZ')
  rotate(elbow,-1.365+.91*reach+.103*brace,0,0,w)
  rotate(hand,.151+.294*reach,0,-j*.098,w)
  const grip=!lead&&o.club?.visible
  fingers.rotation.z=lerp(fingers.rotation.z,-j*(grip?1.61:1.52-1.32*reach),w)
 }
 // At the beginning and end the planted foot solver already sets height.
 // During inversion support is entirely determined by body contacts.
 const depth=ground(o)
 body.position.y+=max(depth*span(t,.004,.139,.608,.656),depth)
}

function stepReach(a,b){
 const blend=max(.093-Math.abs(a-b),0)
 return min(a,b)-blend*blend/(4*.093)
}
function dodge(o,t,w){
 const {body,torso,head}=o,j=-Math.sign(o.dodge.side||1)
 const set=pulse(t,0,.176,.456),push=pulse(t,.126,.414,.712),land=pulse(t,.468,.748,.986)
 position(body,j*(.076*push-.046*land),.794-.065*set+.059*push-.079*land,.039+.066*land,w)
 rotate(body,0,j*(.26*push-.151*land),-j*.061*push,w)
 rotate(torso,.225+.19*set+.106*land,-j*(.236+.182*push),-j*(.221*push-.131*land),w)
 rotate(head,.083-.177*push,j*.185,j*.108*push,w)
 for(const l of o.limbs){
  const leading=l.j===j
  const step=leading?span(t,.038,.282,.416,.673):span(t,.277,.532,.685,.939)
  // Counter the root's eased lateral travel during each stance phase.
  // The lead foot catches the step first and waits for the rear foot.
  const travel=1.28*ss(t,0,1)
  const out=leading?stepReach(1.28-travel,.359*ss(t,.061,.479)):
   stepReach(travel,.359*(1-ss(t,.612,.965)))
  const yaw=l.j*(.195+.53*out)
  plant(o,l,l.j*(.17+out),.061+step*(leading?.154:.183),l.j*.115-.081*step,yaw,.23*step,w)
  guard(l,.167+.091*step,.56+.051*push-.072*land,.271+.065*(leading?land:push),.31+.245*step,w)
 }
 body.position.y+=max(0,ground(o))
}

// Interpolating the ankle in the fighter's facing frame gives a curved
// heel trajectory. A central difference at each knot keeps speed continuous.
const arc=[
 [0,-.18,.061,-.14],[.14,-.18,.061,-.14],[.262,-.082,.309,-.252],
 [.379,.363,.631,-.052],[.455,.57,.846,.332],[.516,.339,1.078,.814],
 [.56,.009,1.142,1.03],[.623,-.409,1.032,.72],[.719,-.456,.614,.127],
 [.819,-.286,.205,-.155],[.899,-.18,.061,-.14],[1,-.18,.061,-.14]
]
function ankle(t){
 let i=1
 while(i<arc.length-1&&t>arc[i][0])i++
 const a=arc[i-1],b=arc[i],prev=arc[max(i-2,0)],next=arc[min(i+1,arc.length-1)]
 const width=b[0]-a[0],s=(t-a[0])/width
 for(let k=1;k<=3;k++){
  const left=(a[k]-prev[k])*(b[k]-a[k])>0?(b[k]-prev[k])/(b[0]-prev[0]):0
  const right=(next[k]-b[k])*(b[k]-a[k])>0?(next[k]-a[k])/(next[0]-a[0]):0
  v.setComponent(k-1,lerp(a[k],b[k],s*s*(3-2*s))+width*s*(1-s)*(left*(1-s)-right*s))
 }
 return v
}
// Match the actual heel of the tailored shoe to the contact point. Preserve
// the ankle's sweep through the jacket, then stop tracking the victim.
const aim=new Vector3(),delta=new Vector3()
const heelAtHit=new Vector3(0,heelY,heelZ)
 .applyEuler(new Euler(1.482,spinAngle(.56)-.179+.932,0,'YXZ'))
 .add(ankle(.56))
function alignHeel(o,t){
 const s=o.swing
 delta.set(0,0,0)
 if(!s.target&&!s.glassAim)return
 const steer=pulse(t,.348,.56,.738)
 if(!steer)return
 if(t>=.56&&s.impact)aim.copy(s.impact)
 else contactPoint(o,s,aim)
 o.root.worldToLocal(aim)
 delta.subVectors(aim,heelAtHit).clampLength(0,.51).multiplyScalar(steer)
}

function spin(o,t,w){
 const {body,torso,head}=o
 const load=pulse(t,.01,.156,.339),drive=span(t,.182,.448,.65,.855)
 const strike=pulse(t,.351,.56,.783),brake=pulse(t,.615,.834,.986)
 const turn=spinAngle(t)
 const lead=span(t,.082,.274,.653,.903),spot=span(t,.041,.213,.623,.884)
 const gather=pulse(t,.183,.389,.566),sweep=pulse(t,.38,.601,.857)
 const open=span(t,.311,.542,.658,.889)
 alignHeel(o,t)
 // Keep the supporting hip over the forefoot when the opponent is close.
 // Extending the pelvis as far as on a miss leaves the heel cramped and
 // the striking knee folded against the supporting shin.
 const room=MathUtils.clamp(delta.z*.63,-.159,.044)
 position(body,.118*load+.153*drive-.04*brake,.829-.124*load+.025*strike-.114*brake,
  .078*load+.197*drive+.018*strike+room,w)
 rotate(body,.083*load-.081*brake,turn,-.141*drive+.054*brake,w,'YXZ')
 // Spot over the shoulder before the belt turns. The forearms gather
 // close during acceleration and open in opposite directions to brake.
 rotate(torso,.162+.619*strike+.294*brake,-.739*lead-.209*gather+.267*brake,
  -.193*drive+.105*brake,w,'YXZ')
 rotate(head,.056-.47*strike,-1.004*spot+.139*brake,.135*drive,w,'YXZ')
 for(const l of o.limbs){
  if(l.j===1){
   const yaw=turn+.157-.257*lead
   // Anchor the tread itself so the ankle circles the ball of the
   // foot and the heel stays clear of the floor through the turn.
   const toe=.341*span(t,.124,.331,.691,.914)
   const radius=.19*cos(toe)-.061*sin(toe)
   plant(o,l,.196-radius*sin(yaw),.061*cos(toe)+.19*sin(toe),.299-radius*cos(yaw),yaw,toe,w)
   guard(l,.182-.136*gather+.408*open,.525+.056*gather-.267*sweep,
    .328-.387*sweep,.408+.121*strike,w)
  }else{
   const {x,y,z}=ankle(t).add(delta)
   const kick=span(t,.269,.487,.657,.862)
   const yaw=turn-.179+.932*strike
   const flex=.334*pulse(t,.143,.293,.473)+.274*pulse(t,.661,.797,.886)
   const pitch=1.482*kick+flex
   const extend=span(t,.257,.414,.678,.821)
   // Release the ankle from the floor pose as the heel sweeps out.
   // Aim the heel at the original arc and let the tibia carry the toes.
   if(extend<1)plant(o,l,x,y,z,yaw,pitch,w,sin(turn-.24),-1.2*kick,cos(turn-.24))
   if(extend){
    v.set(0,heelY,heelZ).applyQuaternion(q.setFromEuler(e.set(pitch,yaw,0,'YXZ')))
    v.x+=x;v.y+=y;v.z+=z
    pole.set(sin(turn-.24),-1.2*kick,cos(turn-.24))
    driveHeel(l,body,v,pole,.236-.591*strike,extend)
   }
   guard(l,.164-.072*gather+.164*sweep,.584-.071*gather-.116*sweep,
    .287+.215*sweep,.331+.241*drive,w)
  }
 }
 body.position.y+=max(0,ground(o))
}
function carry(o,t,w){
 const {club,limbs}=o
 if(!club?.visible)return
 if(!o.roll)return braceClub(o,t)
 // Keep one hand available to brace the body against the floor during
 // the roll. The lead hand closes on the butt again as the player rises.
 const {arm,elbow,hand,fingers}=limbs.find(l=>l.j===-1)
 const tilt=1.725+.287*pulse(t,.156,.415,.756)
 q.setFromEuler(e.set(-tilt,-1.835,0,'YXZ'))
 q.multiply(joint.setFromAxisAngle(up,-PI/2))
 // Use the takeoff shaft as a fixed start for this interpolation.
 // A moving start can change which side of a half-turn is shorter.
 if(t<.19&&o.roll.windup?.club){
  const start=o.roll.windup.club,u=ss(t,0,.19)
  club.quaternion.copy(start)
  v.copy(down).applyQuaternion(start)
  if(v.x>.25||v.z<-.35){
   inv.setFromEuler(e.set(-2.382,.157,0,'YXZ')).multiply(joint.setFromAxisAngle(up,-PI/2))
   club.quaternion.slerp(inv,u).slerp(inv.slerp(q,u),u)
  }else club.quaternion.slerp(q,u)
 }else club.quaternion.slerp(q,w)
 // The shoulder rolls underneath the shaft. Turn the forearm to keep the
 // whole row of curled knuckles parallel to the handle, then recompute
 // the socket so that the grip follows the hand through the turn.
 inv.copy(o.body.quaternion).multiply(o.torso.quaternion).multiply(arm.quaternion)
  .multiply(elbow.quaternion).invert()
 // At takeoff the club is still in the two-handed stroke. Blend in
 // the extra clearance as the fingers release and the shoulder drops.
 const clearance=.095+.067*ss(t,0,.112)
 const floor=MathUtils.clamp((clearance-point(o,hand,0,0,0).y)/(.995+playerGrip),-1,1)
 pole.copy(down).applyQuaternion(club.quaternion)
 if(pole.y<floor){
  v.copy(pole).setY(0).setLength(Math.sqrt(1-floor*floor)).setY(floor)
  club.quaternion.premultiply(q.setFromUnitVectors(pole,v))
  pole.copy(v)
 }
 pole.applyQuaternion(inv)
 v.set(0,0,1).applyQuaternion(fingers.quaternion).applyQuaternion(hand.quaternion)
 hand.quaternion.premultiply(q.setFromUnitVectors(v,pole))
 // Unwind the wrist around the handle as the shoulder bears weight.
 v.copy(down).applyQuaternion(hand.quaternion)
 const twist=Math.atan2(v.z*pole.x-v.x*pole.z,-v.y+v.dot(pole)*pole.y)
 hand.quaternion.premultiply(q.setFromAxisAngle(pole,.61*twist*w))
 club.position.copy(point(o,hand,playerSocket.x,playerSocket.y,playerSocket.z))
 club.position.addScaledVector(v.copy(up).applyQuaternion(club.quaternion),-playerGrip)
}

// Preserve the live jump, kick and grip when transitioning into another
// move. Only allocate on the transition.
export function windup(o){
 const joints=[o.body,o.torso,o.head]
 for(const l of o.limbs)joints.push(l.thigh,l.knee,l.shoe,l.arm,l.elbow,l.hand,l.fingers)
 if(o.club?.visible)joints.push(o.club)
 const shoulders=o.limbs.map(l=>[l.arm.position,l.arm.position.clone()])
 return {hip:o.body.position.clone(),shoulders,club:o.club?.visible?o.club.quaternion.clone():null,rotations:joints.map(n=>[n,n.quaternion.clone(),n.quaternion.clone()])}
}
export function agilityPose(o){
 if(o.down||o.flight)return
 const action=o.roll||o.dodge||(o.swing?.type==='뒤돌려차기'?o.swing:null)
 if(!action)return
 const t=MathUtils.clamp(action.t,0,1)
 const w=span(t,0,o.roll?.125:.138,o.roll?.87:.888,1)
 if(w<=0&&!(action.windup&&t===0))return
 if(o.roll)roll(o,t,w)
 else if(o.dodge)dodge(o,t,w)
 else spin(o,t,w)
 if(action.windup){
  const from=1-ss(t,0,.19)
  o.body.position.lerp(action.windup.hip,from)
  if(action.windup.shoulders)for(const [socket,rest] of action.windup.shoulders)socket.lerp(rest,from)
  for(const [node,rotation,previous] of action.windup.rotations){
   // A rolling shoulder can cross the half-turn while the arm moves
   // from a kick into a brace. Keep interpolating on the same arc.
   const a=node.quaternion,b=rotation
   const sign=a.dot(previous)<0?-1:1
   previous.set(sign*a.x,sign*a.y,sign*a.z,sign*a.w)
   const k=(1-from)*sign
   a.set(a.x*k+b.x*from,a.y*k+b.y*from,a.z*k+b.z*from,a.w*k+b.w*from).normalize()
  }
  if(o.roll)o.body.position.y+=max(0,ground(o))
  if(!from)action.windup=null
 }
 carry(o,t,w)
 // Refit the jacket hem and finger tips after changing the base pose.
 for(const limb of o.limbs)limb.curl?.()
}
