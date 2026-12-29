import {intro as thought} from './nicknames.js'
import {makeBabble} from './babble.js'

const $=id=>document.getElementById(id)
const palettes=['#eed5ae','#bbd9df','#b9ceec','#c2dcd0','#e8c5bf','#d5c8e3']
const summons='박 대리, 이걸 시안이라고 보냈어? 지금 당장 내 자리로 와.'
const reply='아.. 진짜 아프다.. 나도 진짜 한 대 패고 아.. 그냥 다 패버릴까?'

// One active line, one voice. During simultaneous reactions, the victim's
// reaction wins over nearby exclamations. Don't build a backlog of old lines.
export function conversation(){
 const banner=$('notification'),name=$('speaker'),line=$('words'),meta=$('channel')
 let synth,active=null,enabled=true,played=false,stage='',next=0,spokenUntil=0
 const seen=new WeakMap()
 function stop(){
  synth?.stop()
  if(active)active.who.speechLevel=undefined
  active=null;banner.hidden=true;played=false
 }
 function play(now){
  if(!active||!enabled||played||!synth||now>=active.end)return
  const span=synth.say(active.who.voiceKey||active.who.name,active.text,active.remote?.78:.91)
  played=true
  spokenUntil=now+span
  if(!active.remote)active.who.voiceUntil=spokenUntil
 }
 function unlock(ctx,now){
  if(!ctx||ctx.state==='closed')return
  if(!synth)synth=makeBabble(ctx)
  play(now)
 }
 function mute(now){
  enabled=!enabled
  $('voice').dataset.muted=enabled?'no':'yes'
  $('voice').title=enabled?'대화음 끄기 (M)':'대화음 켜기 (M)'
  $('voice').setAttribute?.('aria-label',$('voice').title)
  $('voice').setAttribute?.('aria-pressed',String(enabled))
  if(enabled){played=false;play(now)}
  else synth?.stop()
 }
 function show(who,text,now,duration,channel,rank,remote=false){
  if(!text)return
  if(active&&active.who!==who){active.who.voiceUntil=0;active.who.speechLevel=undefined}
  active={who,text,end:now+duration,rank,remote}
  played=false
  name.textContent=who.displayName||(who.nickname?who.nickname+' '+who.name:who.name)
  line.textContent=text
  meta.textContent=who.role==='clean'?who.workFloor+'F · 청소 담당':channel
  banner.dataset.self=who.i===0?'yes':'no'
  banner.dataset.remote=remote?'yes':'no'
  $('profile').style.backgroundColor=palettes[who.i%palettes.length]
  const elder=who.role==='clean'
  $('bun').style.display=elder?'':'none'
  const collar=$('coat').nextElementSibling
  if(collar){
   collar.style.fill=elder?'#afdacd':'#faf7f0'
   collar.nextElementSibling.style.display=elder?'none':''
  }
  $('coat').style.fill=elder?'#247e78':who.i===0?'#243958':who.golf?'#505760':who.security?'#1b3243':who.i%2?'#586a82':'#775e4e'
  $('hair').style.fill=elder?'#969899':who.i===0?'#211d20':who.i%2?'#443c39':'#322521'
  $('spectacles').style.display=elder||who.golf?'':'none'
  banner.hidden=false
  if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
   banner.animate?.([{opacity:.12,transform:'translate(-50%,-12px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:180,easing:'ease-out'})
  play(now)
  next=now+Math.min(1.4,duration*.7)
 }
 function update(now,story,p,kim,npcs,dist,clear,blocked,floor){
  if(active&&!active.remote){
   active.who.speechLevel=enabled&&played&&synth?synth.envelope():undefined
  }
  const phase=story.phase
  if(blocked||!p.hp){
   if(active)stop()
   return
  }
  if(phase!==stage){
   stage=phase
   if(phase==='thought'||phase==='counter'){
    const text=phase==='thought'?thought:reply
    p.msg=text;p.time=phase==='thought'?2.2:4.95
    show(p,text,now,p.time,phase==='counter'?'속마음':'혼잣말',5)
   }else if(phase==='message'){
    p.time=0
    show(kim,summons,now,Infinity,'디자인팀  ·  지금',5,true)
   }else if(phase==='confront'||phase==='brawl'){
    if(active)stop()
    next=now
    if(phase==='brawl')p.time=0
   }
  }
  if(active&&now>=active.end)stop()
  if(phase==='message'||phase==='thought')return
  let best=null
  for(const o of npcs){
   const prev=seen.get(o)
   if(!o.msg||o.time<=0){if(prev)seen.delete(o);continue}
   if(prev===o.msg)continue
   seen.set(o,o.msg)
   const d=dist(o)
   if(!o.hp||d>(o.security?14:7)||!clear(p.pos,o.pos))continue
   const rank=o.hit>0||o.golf&&story.waiting?4:o.security||o.throwTime?3:o.role==='clean'?2.5:o.count?2:1
   const priority=rank*10-d
   if(!best||priority>best.priority)best={o,priority,rank}
  }
  if(!best)return
  const {o,rank}=best
  if(active&&now<next&&rank<=active.rank)return
  if(active&&rank<active.rank&&(now<spokenUntil||now<active.end-.25))return
  show(o,o.msg,now,Math.max(1.55,Math.min(2.5,o.time)),o.street?'퇴근길  ·  지금':floor+'F  ·  지금',rank)
 }
 return {unlock,mute,stop,update,pause:()=>synth?.stop(),get current(){return active},get enabled(){return enabled}}
}
