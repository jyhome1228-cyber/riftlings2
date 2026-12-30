const {sin,cos,hypot,atan2,min,max}=Math

// The intern breaks away after contact. All steps pass through the
// normal sweep, so he can be cornered, interrupted, or caught on a miss.
export function rush(o,p,now,dt,visible,move,face,navigate){
 const d=o.pos.distanceTo(p.pos)
 if(!visible||d>4.85){
  o.runUp=null
  navigate(o,p.pos,dt,4.94)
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
 if(p.down||p.flight){o.runUp=null;return}
 if(o.cd>0){
  if(now<o.openUntil)return
  // Cut diagonally away, leaving a punishable pause before the next pass.
  if(d<2.86&&o.cd>.49)step(a+side*2.17,5.4)
  return
 }
 if(!o.runUp){
  o.runUp={at:now,side}
  o.msg=['이번엔 이쪽이요!','늦었어요, 대리님!','뒤에요!'][(o.passes||0)%3]
  o.time=1.06
 }
 const t=now-o.runUp.at
 if(t<.25){
  step(a+side*1.61,2.36)
  if(!o.moving)o.runUp.side=-side
  return
 }
 if(d<=1.29){
  const left=side<0
  o.swing={type:left?'왼훅':'오른훅',target:p,side:left?1:-1,leg:false,
   t:0,duration:.405,running:true,power:7}
  o.passes=(o.passes||0)+1
  o.passSide=-side;o.runUp=null;o.cd=1.34
  return
 }
 if(t>1.07){
  navigate(o,p.pos,dt,4.78)
  if(t>1.6)o.runUp=null
  return
 }
 const bend=o.runUp.side*min(.36,max(0,d-1.38)*.23)
 step(a+bend,5.7+2.8*min(1,(t-.25)/.14))
 if(!o.moving)navigate(o,p.pos,dt,4.36)
}
