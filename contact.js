import {Vector3 as V} from 'three'

const temp=new V(),front=new V(),side=new V(),test=new V()
const up=new V(0,1,0)
const lead=(o,s)=>o.limbs.find(l=>l.j===s.side)
export const fistLength=.102,soleY=-.037,soleZ=.16,kneeZ=.073
export const palmLength=.056,heelY=-.043,heelZ=-.067
export const palmPad=.029

// Shared by the animation and damage pass. Positions are on the knuckle
// ridge, the front of the kneecap or the ball of the sole, not at a joint.
export function strikePoint(o,s=o.swing,out=new V()){
 const l=lead(o,s)
 if(s.rear)return l.hand.localToWorld(out.set(-l.j*palmPad,-palmLength,0))
 if(!s.leg)return l.hand.localToWorld(out.set(0,-fistLength,0))
 if(s.type==='되돌려차기'||s.type==='뒤돌려차기')return l.shoe.localToWorld(out.set(0,heelY,heelZ))
 if(s.type==='니킥')return l.knee.localToWorld(out.set(0,0,kneeZ))
 return l.shoe.localToWorld(out.set(0,soleY,soleZ))
}

// Turn a hit toward the near face of the head or jacket, even when a
// moving opponent is sidestepping or facing away from the attacker.
export function contactPoint(o,s=o.swing,out=new V()){
 const k=s.target,j=s.side
 if(!k){
  if(s.glassAim)return out.copy(s.glassAim.point)
  if(s.flyingSide)return o.root.localToWorld(out.set(j*.052,1.595,.967))
  if(s.type==='되돌려차기')return o.root.localToWorld(out.set(j*.05,1.415,.844))
  if(s.type==='날아차기')return o.root.localToWorld(out.set(j*.052,1.4,.916))
  return o.root.localToWorld(out.set(j*.05,s.leg?1.14:1.45,s.leg?.92:.66))
 }
 front.subVectors(o.pos,k.pos).setY(0).normalize()
 side.crossVectors(up,front)
 if(s.flyingSide){
  k.head.localToWorld(out.set(0,.14,0))
  return out.addScaledVector(front,.108).addScaledVector(side,-j*.048)
 }
 if(s.rear){
  // Sample the back half of the hair profile, tracking the cranium rather
  // than the employee's facing or the centre of the chair.
  k.head.localToWorld(out.set(0,.221,0))
  k.head.worldToLocal(temp.copy(out).add(front))
  const a=Math.max(-.83,Math.min(.83,Math.atan2(temp.x,-temp.z)))
  return k.head.localToWorld(out.set(.09*Math.sin(a),.221,-.01-.111*Math.cos(a)))
 }
 if(s.leg){
  const knee=s.type==='니킥',fly=s.type==='날아차기'||s.type==='되돌려차기'
  k.torso.localToWorld(out.set(0,knee?.235:fly?.511:.389,0))
  return out.addScaledVector(front,knee?.125:.141).addScaledVector(side,-j*.051)
 }
 k.head.localToWorld(out.set(0,.116,0))
 out.addScaledVector(front,.087).addScaledVector(side,-j*.043)
 if(k.block>.68&&!k.swing){
  let best=Infinity
  for(const l of k.limbs){
   l.hand.localToWorld(test.set(0,-palmLength,0))
   const d=test.distanceToSquared(out)
   if(d<best){best=d;temp.copy(test)}
  }
  if(best<.23&&temp.sub(out).dot(front)>0)out.add(temp).addScaledVector(front,.038)
 }
 return out
}

export function contactGap(o,s=o.swing){
 return strikePoint(o,s).distanceTo(contactPoint(o,s))
}
