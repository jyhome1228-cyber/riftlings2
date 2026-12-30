import {incident,startWitness,witnessLine,witnessStep,witnessPose} from './witness.js'

// Only the owner's assigned desk matters, even after a monitor was carried
// away. The chair and the monitor share the seat coordinates from registerDesk.
function owns(o,d){
 return o.seat&&Math.abs(o.seat.x-d.x)<.05&&Math.abs(o.seat.z-d.z)<.05
}
const free=o=>o.hp>0&&!o.golf&&!o.client&&!o.security&&!o.reinforcement&&!o.unarmedGuard&&
 !o.down&&!o.flight&&!o.flee&&!o.swing&&!o.count&&!o.riseAt&&!o.holding
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

const brokenLines=[
 '야! 내 모니터를 왜 부숴!',
 '이 ㅅㄲ뭐야, 내 컴퓨터잖아!',
 '내 모니터! 너 거기 딱 서!',
 '지금 내 컴퓨터에 뭔 짓을 한 거야!'
]
const upsetLines=['아, 내 모니터… 이거 누가 물어내요?','아직 저장도 안 했는데!','화면이 안 나오잖아요!']
const pickLines=['뭘 그렇게 꼬라봐?', '박 대리, 아까부터 눈빛이 왜 그래?', '야, 나한테 불만 있어?', '거, 자꾸 알짱거리네?']
const taunts=['박 대리, 혼자 퇴근하게?', '야, 내 말 안 들려?', '아까부터 사람을 빤히 보네?', '지금 나 무시하는 거야?']

function challenge(o,line,now){
 // Use the normal pursuit and speech gates. A challenge deals no damage
 // and the first attack must wait for the outburst and chair exit.
 o.witness=null
 o.msg=line;o.time=2.36;o.count=1;o.lost=false;o.search=null
 if(o.seatBlend)o.riseAt=1.22
 o.quietUntil=now+1.58
 o.nextThrow=now+5.6
 o.nextShout=now+4.12
 o.cd=Math.max(.6,o.cd||0)
 return o
}

export function officeReactions(){
 let first,entry,bully,watcher,linger=null,lastCheck=0,nextNoise=0,nextFight=0
 let challengeIndex=0,rumorAt=0,managerHit=false,nextGesture=0
 const takes=new Map()
 const handled=new Set()
 function visit(staff,now){
  // The crowd recycles one array but gives us new actor records on entry.
  if(first===staff[0])return
  first=staff[0];entry=now
  nextNoise=nextFight=nextGesture=rumorAt=0;managerHit=false
  watcher=null;linger=null;handled.clear()
  bully=staff.find(o=>free(o)&&!o.responder&&o.seat?.x===2.17&&o.seat.z<0)
 }
 function broken(it,staff,now){
  visit(staff,now)
  if(!it||it.kind!=='monitor')return null
  if(it.broken===false){handled.delete(it);return null}
  if(handled.has(it))return null
  handled.add(it)
  const pos=it.original||it.start||it.node?.position
  const desk=it.desk||(pos&&{x:pos.x,z:pos.z+1.15})
  const owner=desk&&staff.find(o=>owns(o,desk))
  if(!owner||!free(owner))return null
  nextNoise=Math.max(nextNoise,now+1.78)
  // Some employees demand compensation from their desks instead.
  if(owner.seat.x===4.25||desk.index===0||desk.index===13){
   owner.msg=upsetLines[challengeIndex++%upsetLines.length]
   owner.time=2.63
   return owner
  }
  nextFight=now+21
  return challenge(owner,brokenLines[challengeIndex++%brokenLines.length],now)
 }
 // One line per incident. Up to two other employees may react silently.
 // A new hit, weapon or story event immediately preempts a spectator pose.
 function observer(o,now){
  return free(o)&&!o.responder&&!o.hit&&!o.throwTime&&!o.gun&&!o.club&&!(now<o.quietUntil)
 }
 function react(o,now,dt,move){
  if(!o.witness)return false
  if(!observer(o,now)){
   o.witness=null
   return false
  }
  return witnessStep(o,now,dt,move)
 }
 function pose(o,now){
  if(o.witness&&observer(o,now))witnessPose(o,now)
 }
 function observe(event,staff,p,now,canSee,victim,prop,silent=false){
  const speak=!silent&&now>=nextNoise
  const gesture=now>=nextGesture
  if(!p.hp||!speak&&!gesture)return null
  const at=victim?.pos||p.pos
  const candidates=[]
  for(const o of staff){
   if(o===victim||!observer(o,now))continue
   const d=range(o.pos,p.pos)
   // Only talk about what is visible. A witness on the far side of a
   // closed door should not know that a colleague on our side fell over.
   if(d>(event==='noise'?4.26:event==='manager'?7.8:6.35)||!canSee(o.pos,p.pos)||
    at!==p.pos&&(range(o.pos,at)>6.35||!canSee(o.pos,at)))continue
   candidates.push({o,d})
  }
  candidates.sort((a,b)=>a.d-b.d)
  if(gesture){
   let count=0
   for(const {o} of candidates){
    if(now<o.nextWitness)continue
    startWitness(o,event,at,now)
    if(++count===3)break
   }
   if(count)nextGesture=now+1.08
  }
  if(!speak)return null
  const nearest=candidates.find(({o})=>!(now<o.noiseUntil)&&!(o.time>0))?.o
  if(!nearest)return null
  const take=takes.get(event)||0
  nearest.msg=witnessLine(event,nearest,prop,take)
  takes.set(event,take+1)
  nearest.time=2.14;nearest.noiseUntil=now+12
  nearest.nextRemark=Math.max(nearest.nextRemark||0,now+4.1)
  nextNoise=now+4.6
  return nearest
 }
 function noise(staff,p,now,canSee,type,victim,prop){
  visit(staff,now)
  if(victim?.golf&&!managerHit){
   // Kim's four scripted responders speak first. If the player stays in
   // earshot, another employee will discuss the incident a few seconds later.
   managerHit=true;rumorAt=now+3.5
   nextNoise=Math.max(nextNoise,rumorAt)
  }
  return observe(incident(type,victim),staff,p,now,canSee,victim,prop,type==='스윙')
 }
 function ambient(staff,p,now,canSee){
  visit(staff,now)
  for(const item of handled)if(item.broken===false)handled.delete(item)
  if(rumorAt&&now>=rumorAt){
   if(now>rumorAt+8)rumorAt=0
   else if(now>=nextNoise){
    const speaker=observe('manager',staff,p,now,canSee)
    rumorAt=0
    if(speaker)return speaker
   }
  }
  // Measure uninterrupted exposure. A passer-by can walk away, break line
  // of sight or keep moving after the first call without starting a fight.
  if(now-lastCheck>.45){linger=null;watcher=null}
  lastCheck=now
  if(!p.hp||p.moving||p.pace>.18||p.down||p.dodge||p.roll||p.swing||p.flight||
     now<entry+4||now<nextFight||now<nextNoise||p.pos.z< -21.7||
     staff.some(k=>k.hp&&k.count&&!k.lost&&range(k.pos,p.pos)<7)){
   linger=null;watcher=null;return null
  }
  const eligible=o=>o&&!o.role&&free(o)&&!o.witness&&!o.hit&&
    range(o.pos,p.pos)<5.6&&canSee(o.pos,p.pos)
  if(!eligible(watcher)){
   let nearest,score=Infinity
   for(const o of staff){
    if(!eligible(o))continue
    const d=range(o.pos,p.pos)
    const rank=d-(o===bully&&d<2.1?1.45:0)+(o.responder?.42:0)
    if(rank<score){score=rank;nearest=o}
   }
   watcher=nearest;linger=now
   if(!watcher)return null
  }
  if(now-linger<2.2)return null
  const o=watcher
  if(now-linger<4.35){
   if(o.calledAt===linger)return null
   o.calledAt=linger;o.msg=taunts[(o.i+challengeIndex)%taunts.length];o.time=2
   o.nextRemark=now+4.7
   return o
  }
  watcher=null;linger=null;nextFight=now+26
  return challenge(o,pickLines[challengeIndex++%pickLines.length],now)
 }
 return {broken,noise,ambient,react,pose}
}
