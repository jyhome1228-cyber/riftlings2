const {sin,cos,hypot,atan2,min,max}=Math
const internLines=['이번엔 이쪽이요!','늦었어요, 대리님!','뒤에요!']
const mzLines=['잡아 보시죠!','아직 안 끝났는데요?','퇴근은 제가 먼저!']

// The intern breaks away after contact. All steps pass through the
// normal sweep, so he can be cornered, interrupted, or caught on a miss.
export function rush(o,p,now,dt,visible,move,face,navigate){
 const mz=o.sprinter==='mz'
 const d=o.pos.distanceTo(p.pos)
 if(!visible||d>4.85){
  o.runUp=null;o.followKick=0
  navigate(o,p.pos,dt,mz?5.8:4.94)
  return
 }
 face(o,p)
 const a=atan2(p.pos.x-o.pos.x,p.pos.z-o.pos.z)
 const side=o.passSide||1
 function step(angle,speed){
  const {x,z}=o.pos
  move(o,sin(angle)*speed*dt,cos(angle)*speed*dt)
  o.moving=hypot(x-o.pos.x,z-o.pos.z)>.001
 }
 if(p.down||p.flight){o.runUp=null;o.followKick=0;return}
 // MZ staff can follow a short rush with a kick. A roll, counter,
 // well-timed guard or step out of range interrupts the pair.
 if(mz&&o.followKick){
  if(now>o.followKick||now<o.openUntil||d>1.47)o.followKick=0
  else if(o.cd<=0){
   o.followKick=0
   o.swing={type:'발차기',target:p,side,leg:true,t:0,duration:.48,running:true,power:8}
   o.cd=1.4;o.openUntil=now+.62
   return
  }else return
 }
 if(o.cd>0){
  if(now<o.openUntil)return
  // Cut diagonally away, leaving a punishable pause before the next pass.
  if(d<(mz?3.18:2.86)&&o.cd>(mz?.32:.49))step(a+side*2.17,mz?6.55:5.4)
  return
 }
 if(!o.runUp){
  o.runUp={at:now,side}
  o.msg=(mz?mzLines:internLines)[(o.passes||0)%3]
  o.time=1.06
 }
 const t=now-o.runUp.at
 const lead=mz?.23:.25
 if(t<lead){
  const feint=mz&&t<.096?-1:1
  step(a+o.runUp.side*feint*1.61,mz?4.73:2.36)
  if(!o.moving)o.runUp.side*=-1
  return
 }
 if(d<=1.29){
  const left=side<0
  o.swing={type:left?'왼훅':'오른훅',target:p,side:left?1:-1,leg:false,
   t:0,duration:mz?.36:.405,running:true,power:7}
  o.passes=(o.passes||0)+1
  o.passSide=-side;o.runUp=null;o.cd=mz?1.12:1.34
  if(mz&&o.passes%2){o.followKick=now+.68;o.cd=.46}
  return
 }
 if(t>1.07){
  navigate(o,p.pos,dt,4.78)
  if(t>1.6)o.runUp=null
  return
 }
 const bend=o.runUp.side*min(mz?.49:.36,max(0,d-1.38)*.23)
 step(a+bend,mz?6.1+3.55*min(1,(t-lead)/.115):5.7+2.8*min(1,(t-lead)/.14))
 if(!o.moving)navigate(o,p.pos,dt,4.36)
}
