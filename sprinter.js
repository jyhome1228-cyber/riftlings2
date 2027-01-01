const {sin,cos,hypot,atan2,min,max}=Math

// One runner in each corridor. The track intern sticks to hit-and-run
// passes. The other four change pace and finish at different distances.
const runners={
 2:{lead:.21,cut:4.74,speed:9.48,bend:.33,exit:2.32,follow:'왼훅',
    lines:['회식 빠진 거 저만 알아요.','아, 단톡방에도 썼구나.','저 이번에 대리 달아요.']},
 3:{lead:.22,cut:3.72,speed:9.36,bend:.39,exit:2.24,
    lines:['모니터는 두고 가세요.','인수인계는 메일로요.','의자 높이는 맞춰 놨어요.']},
 4:{lead:.23,cut:4.82,speed:9.98,bend:.47,exit:2.19,follow:'발차기',
    lines:['퇴직금에 세금 빼셨어요?','검색 기록은 제가 봐요.','그거 회사 컴이잖아요.']},
 5:{lead:.26,cut:5.37,speed:9.59,bend:.61,exit:2.05,follow:'오른훅',
    lines:['본계정으로도 보이는데요?','캡처는 해 뒀어요.','친한 친구에 왜 절 넣어요?']},
 6:{lead:.19,cut:4.36,speed:10.16,bend:.31,exit:2.46,follow:'니킥',
    lines:['진료비에 주차비도 넣으셨네요?','법카는 놓고 가세요.','그날 병원 쉬는 날인데요?']}
}

export function rush(o,p,now,dt,visible,move,face,navigate){
 const mz=o.sprinter==='mz'
 const runner=runners[o.runnerFloor]||runners[mz?4:3]
 const d=o.pos.distanceTo(p.pos)
 if(!visible||d>4.85){
  o.runUp=null;o.followKick=0
  navigate(o,p.pos,dt,mz?5.8:5.25)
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
 // The second strike is interruptible. If the player left the lane, cut
 // away instead of pulling them back into the combo.
 if(mz&&o.followKick){
  const type=runner.follow,kick=type==='발차기',knee=type==='니킥'
  if(now>o.followKick||now<o.openUntil||d>(kick?1.47:knee?1.01:1.2))o.followKick=0
  else if(o.cd<=0){
   o.followKick=0
   const leg=kick||knee
   const duration=kick?.48:knee?.45:.37
   o.swing={type,target:p,side:leg?side:type==='왼훅'?1:-1,leg,t:0,duration,
    running:leg,beat:leg?0:type==='왼훅'?1:2,power:8}
   o.cd=duration+.78;o.openUntil=now+duration+.27
   return
  }else return
 }
 if(o.cd>0){
  if(now<o.openUntil)return
  if(d<(mz?3.18:2.86)&&o.cd>(mz?.27:.32))step(a+side*runner.exit,mz?6.55:6.07)
  return
 }
 if(!o.runUp){
  o.runUp={at:now,side}
  if(!(o.time>0)){
   o.msg=runner.lines[(o.passes||0)%runner.lines.length]
   o.time=1.4
  }
 }
 const t=now-o.runUp.at
 const lead=runner.lead
 if(t<lead){
  const feint=mz&&t<lead*.42?-1:1
  step(a+o.runUp.side*feint*1.61,runner.cut)
  if(!o.moving)o.runUp.side*=-1
  return
 }
 if(d<=1.29){
  const left=side<0
  o.swing={type:left?'왼훅':'오른훅',target:p,side:left?1:-1,leg:false,
   t:0,duration:mz?.36:.387,running:true,power:7}
  o.passes=(o.passes||0)+1
  o.passSide=-side;o.runUp=null;o.cd=mz?1.06:1.17
  if(mz&&o.passes%2){o.followKick=now+.68;o.cd=.46}
  return
 }
 if(t>1.07){
  navigate(o,p.pos,dt,4.78)
  if(t>1.6)o.runUp=null
  return
 }
 const bend=o.runUp.side*min(runner.bend,max(0,d-1.38)*.23)
 step(a+bend,6.1+(runner.speed-6.1)*min(1,(t-lead)/.115))
 if(!o.moving)navigate(o,p.pos,dt,4.36)
}
