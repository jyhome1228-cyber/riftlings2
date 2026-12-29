import {MathUtils,Vector3} from 'three'
import {bend,support} from './combat.js'
const {sin,cos}=Math
const {smoothstep:ss,lerp,damp}=MathUtils
const hand=new Vector3(),pole=new Vector3()

// Local offsets only. The existing combat solver owns both hands during
// attacks, and the physics rig takes over without a competing idle pose.
export function cleanerPose(o,elapsed,dt){
 if(!o.hp||o.hit>0||o.swing||o.down||o.flight||o.holding||o.throwTime){
  o.working=0
  return
 }
 const weight=o.working=damp(o.working??1,o.count?0:1,13,dt)
 if(weight<.001)return
 const still=weight*(1-ss(o.stride||0,.01,.72))
 const duration=o.scoldLength||2.7,age=duration-(o.time||0)
 const speech=still*ss(age,0,.29)*ss(o.time||0,0,.58)
 const beat=sin(6.5*age+.4),breath=sin(2.15*elapsed)
 const foot=sin(1.24*elapsed)
 const glance=ss(age,.8,1.23)*(1-ss(age,1.45,1.87))
 const point=speech*(.84+.15*beat)
 const step=sin(o.footwork?.phase||0)
 const lean=.475*weight+.034*still*breath+.021*step*(weight-still)+.036*point
 // The hips counterbalance the forward tilt. Solve each leg again from
 // the shifted pelvis so neither shoe slides when she changes support.
 if(still>.001){
  o.body.position.y-=still*(.052+.009*breath)
  o.body.position.z-=.109*still
  o.body.position.x=lerp(o.body.position.x,(.017+.025*foot),still)
  for(const l of o.limbs){
   support(l.thigh,l.knee,l.shoe,o.body,.125*l.j,.061,.047*l.j,.129*l.j,0,still)
  }
 }
 o.torso.rotation.x+=lean
 o.torso.rotation.z+=.041*weight+.038*step*(weight-still)
 o.torso.rotation.y-=.107*point
 o.head.rotation.x-=.27*weight
 o.head.rotation.x=lerp(o.head.rotation.x,-.18+.047*breath+(.31*glance-.275+.058*beat)*speech,still)
 o.head.rotation.y*=1-.78*speech
 o.head.rotation.z+=.055*point
 if(still<.001)return
 // One glove braces the small of her back. The other opens towards the wet
 // floor, then comes up in a small warning gesture with the next word.
 for(const l of o.limbs){
  const j=l.j,lead=j===-1
  if(lead)hand.set(j*(.246-.089*point),.064+.015*breath+point*(.454-.22*glance),.287+.208*point)
  else hand.set(.202,.133+.012*foot,-.112)
  pole.set((lead?.61:1.04)*j,-.79,lead?-.63:-1.23)
  bend(l.arm,l.elbow,hand,pole,.31,.29,-1,still)
  l.hand.rotation.y=lerp(l.hand.rotation.y,lead?.36+.59*point:-1.02,still)
  l.hand.rotation.x-=lead?point*(.42+.23*cos(6.5*age)):0
  l.fingers.rotation.z=lerp(l.fingers.rotation.z,-j*(.5-(lead?.42*point:0)),still)
  l.curl?.()
 }
}
