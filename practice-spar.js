import {MathUtils} from 'three'
import {keepOnMat,stations} from './practice-walk.js'
import {guardBeat,bossDefense} from './boss-guard.js'
import {guardContact,releasePressure,counterPunch,isPerfect,returnTime} from './guard-contact.js'
import {windup} from './agility.js'
import {beginFlyingSide} from './flying-side.js'
import {runUp,punchTravel,sideTravel} from './run-attack.js'
import {contactGap} from './contact.js'
import {sweptContact} from './strike-sweep.js'

const {min,max,atan2,sin,cos,abs,PI}=Math
const {clamp,damp}=MathUtils
const clear=()=>true
const hp=180,coachHP=100

// The last lesson is a short, repeatable duel. The actors, movement, arm
// recoil, hit volumes and guard/counter windows are the ones used upstairs.
export function practiceSpar({p,coach,state,pose,move,walk,impact,say,complete,touch}){
 const actors=[p,coach]
 const distance=()=>p.pos.distanceTo(coach.pos)
 const heading=o=>atan2(o.pos.x-p.pos.x,o.pos.z-p.pos.z)
 const counter=()=>phase==='fight'&&state.elapsed<replyUntil&&!p.swing&&!state.air&&distance()<1.74
 let phase='ready',round=0,turn=0,queued=0,beat=0
 let guardSource,raised,replyUntil=0,cueUntil=0,readyAt=0,chainUntil=0
 function cue(text,kind='',duration=.68){
  cueUntil=state.elapsed+duration
  say(text,kind)
 }
 function release(source){
  if(source!=null&&source!==guardSource)return
  state.guarded=false;guardSource=null;raised=-Infinity
 }
 function start(){
  phase='fight';round++;turn=queued=beat=replyUntil=chainUntil=0
  release()
  state.air=0
  for(const o of actors){
   o.hp=o.maxHP=o===p?hp:coachHP
   o.guardImpact=o.block=o.hit=o.down=o.stride=0
   o.swing=o.tumble=null
   o.moving=o.sprinting=false
  }
  Object.assign(coach,{count:1,boss:'gym',cd:0,openUntil:0,answerAt:0,coverUntil:0,coverReady:0,probeUntil:0})
  readyAt=state.elapsed+.86
  cue(round===1?'대련 시작!':'다시 시작!','go',.6)
 }
 function strike(view,linked=false){
  const d=distance(),angle=PI-view.yaw,aim=heading(coach)-angle
  const flying=state.air>0,running=runUp(p,angle)
  const inLine=flying?d<3.34&&cos(aim)>.67&&abs(sin(aim)*d)<1.02:
   running?d<2.06&&cos(aim)>.54:d<1.46&&cos(aim)>.1
  const target=inLine?coach:null
  p.root.rotation.y=target?heading(coach):angle
  if(flying){
   p.swing={type:'날아차기',target,t:0,leg:true,side:-1,airborne:true,running}
   beginFlyingSide(p,state.air)
   state.air=beat=0
  }else{
   if(state.elapsed>chainUntil)beat=0
   const left=beat%2===1
   p.swing={type:left?'왼훅':'오른훅',target,side:left?1:-1,t:0,contact:.43,
    duration:running?.42:.39*[1,.84,.94,1.12][beat],running,beat,link:linked?windup(p):null}
   beat=(beat+1)%4
   chainUntil=state.elapsed+.78
  }
 }
 function act(action,source,view){
  if(phase!=='fight')return
  if(action==='right'||action==='guard'){
   if(guardSource==null){
    guardSource=source;raised=state.elapsed;state.guarded=true;queued=0
   }
  }else if(action==='jump'){
   if(!p.swing&&!state.air&&!state.guarded)state.air=.72
  }else if(action==='left'||action==='punch'||action==='kick'&&state.air){
   if(counter()){
    replyUntil=beat=queued=0
    counterPunch(p,coach)
   }else if(p.swing)queued=min(4,queued+1)
   else strike(view)
  }
 }
 function slide(o,x,z){
  move(o,x,z)
  if(o===coach)keepOnMat(coach,p,state)
 }
 function approach(o,target,dt,speed){
  const a=o.root.rotation.y,dx=sin(a),dz=cos(a)
  const x=stations.coffee.x-o.pos.x,z=stations.coffee.z-o.pos.z
  const ahead=x*dx+z*dz,across=x*dz-z*dx
  // Step around the coffee table instead of pushing straight into its base.
  const dodge=ahead>0&&ahead<min(.96,o.pos.distanceTo(target))&&abs(across)<.46?(across>0?-1:1)*.82:0
  const step=dt*speed
  slide(o,(dx+dodge*dz)*step,(dz-dodge*dx)*step)
  o.moving=true
 }
 function pursue(dt){
  const o=coach,d=distance(),now=state.elapsed
  o.cd=max(0,o.cd-dt);o.moving=false
  if(o.swing||o.hit>.13)return
  o.root.rotation.y=heading(o)+PI
  const guarding=o.coverUntil>now
  if(guardBeat(o,p,dt,now,d,true,false,approach)){
   if(o.swing)cue('코치 반격!','retry')
   else if(!guarding)cue('코치 가드')
   return
  }
  const leg=turn%2===1
  if(d>(leg?1.36:1.08))approach(o,p.pos,dt,d>2.4?2.85:1.92)
  else if(!o.cd&&now>=readyAt){
   const side=turn%4<2?-1:1
   o.swing={type:leg?'발차기':side<0?'오른훅':'왼훅',target:p,leg,side,
    t:0,contact:.46,duration:leg?.94:.76,power:leg?15:11}
   o.cd=o.swing.duration+.57
   turn++
   cue('코치 '+o.swing.type+'!','retry')
  }
 }
 function finish(loser){
  release()
  loser.down=1.65;loser.swing=null
  state.air=queued=0
  coach.coverUntil=coach.answerAt=0
  if(loser===coach){
   phase='won'
   complete('대련 승리',1.45)
  }else{
   phase='retry';readyAt=state.elapsed+1.87
   say('잠시 후 다시 도전!','retry')
  }
 }
 function hit(o,s,view){
  const now=state.elapsed,mine=o===p,k=mine?coach:p
  const blocked=mine?bossDefense(coach,p,s.type,now,s.counter):
   state.guarded&&!p.swing&&!state.air&&cos(heading(coach)-(PI-view.yaw))>.08
  const perfect=!mine&&blocked&&isPerfect(now,raised)
  const amount=perfect?0:blocked?1:!mine?s.power:
   s.counter||s.leg?32:(s.side<0?16:19)+(s.running?4:0)
  s.landed=true
  k.hp=max(0,k.hp-amount)
  impact(o,k,s.type,blocked)
  if(blocked)guardContact(k,o,s.type,perfect)
  if(!k.hp){finish(k);return}
  if(!mine)replyUntil=0
  if(perfect){
   raised=-Infinity
   replyUntil=now+returnTime
   coach.cd=max(coach.cd,1.24);coach.openUntil=now+1.12
   cue(touch?'정확한 가드! 반격하세요':'정확한 가드! 좌클릭으로 반격','go',returnTime)
  }else if(blocked)cue(mine?'코치 가드 · 반격 주의':'가드 성공',mine?'retry':'go')
  else if(mine)cue(s.counter?'카운터펀치!':s.leg?'날아차기 적중':'','go',.42)
  else cue('피격  −'+amount,'retry',.42)
 }
 function animate(o,dt,view){
  const s=o.swing
  if(!s){pose(o,dt);return}
  o.stride=0
  if(s.flyingSide)sideTravel(o,dt,slide)
  else if(s.running)punchTravel(o,dt,slide)
  else if(!s.done&&s.target){
   const d=distance()
   // Once the coach has committed, a sidestep or retreat can evade.
   if(o===p||s.t<.16)o.root.rotation.y=heading(coach)+(o===p?0:PI)
   const a=o.root.rotation.y
   const step=clamp((d-(s.leg?.995:.695))*dt/max(dt,(s.contact-s.t)*s.duration),
    -3*dt,(o===coach?1.58:s.counter?7.8:5)*dt)
   if(o===p||s.t<.29)slide(o,sin(a)*step,cos(a)*step)
  }
  s.t=min(1,s.t+dt/s.duration)
  const contact=!s.done&&s.t>=s.contact
  if(contact){s.done=true;s.t=s.contact}
  pose(o,dt)
  if(phase==='fight'){
   const crossing=o===p&&sweptContact(o,s,actors,clear,[])
   const aimed=o===p||cos(heading(coach)+PI-o.root.rotation.y)>.85
   if(crossing||contact&&s.target&&aimed&&contactGap(o,s)<.15)hit(o,s,view)
   if(o===p&&queued&&s.t>=(s.linkAt||.72)){
    queued--;strike(view,true);return
   }
  }
  if(s.t>=1)o.swing=null
 }
 function step(dt,view){
  if(phase==='retry'&&state.elapsed>=readyAt)start()
  const fighting=phase==='fight'
  if(fighting){
   if(cueUntil&&state.elapsed>=cueUntil){say('');cueUntil=0}
   state.air=max(0,state.air-dt)
   walk(dt,view,false)
   p.combatUntil=p.sprinting?0:Infinity
   pursue(dt)
   coach.stride=damp(coach.stride,coach.moving?1:0,13,dt)
   coach.phase+=dt*9*coach.stride
  }
  for(const o of actors){
   o.hit=max(0,o.hit-dt)
   releasePressure(o,dt,slide)
   if(!fighting){
    o.moving=false;o.stride=0;o.combatUntil=0
    if(o.down)o.down=max(phase==='won'?.85:0,o.down-dt)
   }
   animate(o,dt,view)
  }
 }
 function read(){
  return {phase,round,hp:phase==='ready'?hp:p.hp,maxHP:hp,coachHP:phase==='ready'?coachHP:coach.hp,coachMaxHP:coachHP,
   counter:counter(),blocking:state.elapsed<coach.coverUntil,attack:coach.swing?.type||''}
 }
 return {start,step,act,release,read}
}
