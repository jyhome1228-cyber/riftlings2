import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {bend,support} from './combat.js'
import {reachLane} from './reach-lane.js'
import {clavicle} from './kinetics.js'
import {palmLength} from './contact.js'

const {smoothstep:ss,clamp,lerp}=MathUtils
const {cos,sin}=Math
const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))
const frame=new Quaternion(),inv=new Quaternion(),e=new Euler()
const dir=new Vector3(),goal=new Vector3(),hand=new Vector3(),offset=new Vector3(),pole=new Vector3()

export function isBook(item){
 return !!item&&!item.bulky&&(item.label==='책'||item.label==='다이어리'||item.label==='서류철')
}

// Same local cover dimensions as the desk meshes. The binding stays in
// the right palm. Contact is on the broad face, across from the binding.
function cover(item,out){
 return item.label==='서류철'?out.set(.065,.041,-.014):out.set(.041,.029,-.014)
}
export function bookPoint(o,out=new Vector3()){
 const f=o.haul
 return cover(f.item,out).applyQuaternion(f.quaternion).add(f.position)
}
function cheek(o,out){
 const k=o.swing.target
 dir.subVectors(o.pos,k.pos).setY(0).normalize()
 k.head.localToWorld(out.set(0,.119,0))
 return out.addScaledVector(dir,.111)
}
export function bookGap(o,blocks){
 if(!o.swing?.target||o.haul?.item!==o.swing.book)return Infinity
 if(blocks&&!reachLane(o,o.swing.target,blocks))return Infinity
 return bookPoint(o,offset).distanceTo(cheek(o,goal))
}

// Let the book rebound in the attacker's frame instead of following a
// recoiling face. Limit the aim to the reach of a single step.
function destination(o,s,t){
 if(s.bookAim)return goal.copy(s.bookAim)
 if(s.target)o.root.worldToLocal(cheek(o,goal))
 else if(s.glassAim)o.root.worldToLocal(goal.copy(s.glassAim.point))
 else goal.set(.008,1.521,.796)
 goal.x=clamp(goal.x,-.235,.235)
 goal.y=clamp(goal.y,1.018,1.756)
 goal.z=clamp(goal.z,.445,.996)
 if(t>=.45-1e-6)s.bookAim=goal.clone()
 return goal
}

function feet(o,l,t,w){
 const {j,thigh,knee,shoe}=l
 const lead=j>0
 const step=ss(t,.04,.343)*(1-ss(t,.664,.957))
 const rock=pulse(t,.163,.429,.749)
 const turn=lead?.116:-.117+.364*rock
 const pitch=lead?-.078*pulse(t,.089,.242,.336):.417*rock
 const tread=.19*(1-cos(pitch))+.061*sin(pitch)
 const z=lead?.085+.139*step:-.115
 const y=.061*cos(pitch)+(pitch>0?.19:-.067)*sin(pitch)+
  (lead?.062*pulse(t,.044,.19,.343)+.046*pulse(t,.668,.802,.959):0)
 support(thigh,knee,shoe,o.body,j*.148+tread*sin(turn),y,z+tread*cos(turn),turn,pitch,w)
}

// Called after the normal carry pose. The same haul frame is consumed
// by attachment, throwing and rendering, so no second book is needed.
export function bookStrikePose(o){
 const {swing:s,haul:f,root,body,torso,head}=o
 if(!s?.book||f?.item!==s.book)return
 const t=s.t<s.contact?.45*s.t/s.contact:.45+.55*(s.t-s.contact)/(1-s.contact)
 const w=ss(t,0,.162)*(1-ss(t,.716,1))
 if(!w)return
 const wind=pulse(t,0,.18,.376)
 const hips=pulse(t,.153,.39,.784),ribs=pulse(t,.211,.456,.851)
 const brake=pulse(t,.443,.58,.805)
 const recoil=pulse(t,.45,.539,.718)
 const high=ss(t,0,.22)*(1-ss(t,.537,.96))
 const drive=ss(t,.216,.45)*(1-ss(t,.493,.844))
 const follow=pulse(t,.45,.657,.929)
 const hit=destination(o,s,t)
 const deep=clamp(hit.z-.766,-.119,.115)
 const low=clamp(1.452-hit.y,0,.41)*ribs
 body.position.x+=-.047*wind+.042*hips+.022*brake
 body.position.y+=-.084*wind-.047*hips-.075*brake-.182*low
 body.position.z+=-.056*wind+(.049+deep*.51)*hips+.034*brake
 body.rotation.y+=-.282*wind+.318*hips+.093*brake
 body.rotation.z+=.056*wind-.048*hips
 torso.rotation.x+=-.109*wind+.153*ribs+.129*brake+.41*low
 torso.rotation.y+=-.387*wind+.435*ribs+.115*follow
 torso.rotation.z+=-.117*wind+.121*ribs+.071*brake
 head.rotation.y+=.473*wind-.579*ribs-.112*brake
 head.rotation.x+=.071*wind-.098*ribs-.075*brake-.218*low
 // A moving stride can be lower than the crouched pose during the blend.
 // Settle onto the actual tread before solving the palm against the face.
 let floor=0
 for(const l of o.limbs){
  feet(o,l,t,w)
  floor=Math.max(floor,-l.shoe.localToWorld(dir.set(0,-.061,.19)).y,
   -l.shoe.localToWorld(dir.set(0,-.061,-.067)).y)
 }
 body.position.y+=floor
 for(const l of o.limbs){
  if(l.j>0){
   // The free hand comes up to guard and pulls back as the book accelerates.
   clavicle(l,.024*wind-.021*ribs,.038*wind-.046*ribs)
   hand.set(.268-.082*wind+.035*brake,.429+.103*wind-.131*ribs,.318-.139*ribs)
   bend(l.arm,l.elbow,hand,pole.set(.67,-1,-.38),.31,.346,-1,w)
   l.fingers.rotation.z=lerp(l.fingers.rotation.z,-1.36,w)
   l.curl?.()
   continue
  }
  clavicle(l,.061*wind+.033*ribs-.025*brake,-.046*wind+.056*ribs-.018*recoil)
  // Turn the cover from horizontal carry to a broadside slap. The elbow
  // starts the swing, the wrist finishes it and springs back on impact.
  frame.setFromEuler(e.set(-.24-.433*wind+1.631*drive-.237*recoil+.717*follow,
   .298*wind-.351*drive+.414*follow,.071-.563*wind+.204*drive+.317*follow,'YXZ'))
  cover(f.item,offset).sub(f.grip).applyQuaternion(frame)
  hit.sub(offset)
  // Move the palm in actor space, then solve fixed-length bones. Contact
  // comes from the actual wrist even if another object blocks the step.
  hand.copy(f.grip).applyQuaternion(f.quaternion).add(f.position)
  root.worldToLocal(hand)
  hand.x=lerp(hand.x-.39*high+.512*follow,hit.x,drive)+.127*recoil
  hand.y=lerp(hand.y+.568*high-.172*follow,hit.y,drive)-.084*recoil
  hand.z=lerp(hand.z-.207*wind+.093*follow,hit.z,drive)-.107*recoil
  root.localToWorld(hand)
  torso.worldToLocal(hand)
  const r=hand.distanceTo(l.arm.position)
  if(r>.583)hand.lerp(l.arm.position,1-(.583+.069*Math.tanh((r-.583)/.069))/r)
  pole.set(-.74-.26*w-.226*wind,-.62+.448*wind-.348*brake,-.41+.559*hips)
  bend(l.arm,l.elbow,hand,pole,.31,.29+palmLength,-1)
  f.quaternion.slerp(frame.premultiply(root.quaternion),w)
  l.elbow.getWorldQuaternion(inv).invert()
  dir.set(1,0,0).applyQuaternion(f.quaternion).applyQuaternion(inv)
  l.hand.rotation.y=lerp(l.hand.rotation.y,clamp(Math.atan2(-dir.z,Math.max(.34+.47*follow,dir.x)),-1.08,1.08),w)
  l.hand.localToWorld(f.position.set(0,-palmLength,0))
  f.position.sub(offset.copy(f.grip).applyQuaternion(f.quaternion))
  l.curl?.()
 }
}
