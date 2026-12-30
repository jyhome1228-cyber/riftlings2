import {makeBabble} from './babble.js'

const $=id=>document.getElementById(id)
const palettes=['#eed5ae','#bbd9df','#b9ceec','#c2dcd0','#e8c5bf','#d5c8e3']
const summons='박 대리, 이걸 시안이라고 보냈어? 지금 당장 내 자리로 와.'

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
  if(!active||active.remote||!enabled||played||!synth||now>=active.end)return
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
  $('voice').title=enabled?'음악·대화음 끄기 (M)':'음악·대화음 켜기 (M)'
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
  name.textContent=remote?who.name:who.displayName||who.name
  line.textContent=text
  banner.dataset.urgent=who.grabbing||rank>=4?'yes':'no'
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
   banner.animate?.([{opacity:.28,translate:'0 -5px'},{opacity:1,translate:'0 0'}],{duration:155,easing:'ease-out'})
  play(now)
  next=now+Math.min(2.85,duration*.86)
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
   if(phase==='message'){
    p.time=0
    if(!document.querySelector?.('#phoneScene'))show(kim,summons,now,Infinity,'팀 메시지  ·  지금',5,true)
   }else if(['confront','strike','stung','reflection','counter','brawl'].includes(phase)){
    if(active)stop()
    next=now;p.time=0
   }
  }
  if(phase==='message'&&!active&&!document.querySelector?.('#phoneScene'))show(kim,summons,now,Infinity,'팀 메시지  ·  지금',5,true)
  if(active&&now>=active.end)stop()
  // A player can leave Kim's office without throwing a punch. In that case
  // the counter objective still belongs to 3F, not every subsequent floor.
  if(['message','thought','stung','reflection'].includes(phase)||phase==='counter'&&floor===3)return
  let best=null
  for(const o of npcs){
   const prev=seen.get(o)
   if(!o.msg||o.time<=0){if(prev)seen.delete(o);continue}
   if(prev===o.msg)continue
   seen.set(o,o.msg)
   const d=dist(o)
   if(!o.hp||d>(o.security?14:o.witness?.style==='whisper'?7.8:7)||!clear(p.pos,o.pos))continue
   const reply=o.street&&o.answered&&o.msg===o.answer
   const rank=o.grabbing?5:o.hit>0||o.golf&&story.waiting?4:o.security||o.throwTime?3:o.role==='clean'?2.5:o.count||reply?2:1
   const priority=rank*10-d
   if(!best||priority>best.priority)best={o,priority,rank,reply}
  }
  if(!best)return
  // E / touch explicitly advances the exchange. Accept the response even
  // during the greeting's hold time, while preserving emergency priority.
  const {o,rank,reply}=best
  // Both scripted lines must finish before the punch, even when normal speech is on cooldown.
  if(o===kim&&phase==='confront'){
   show(o,o.msg,now,o.time,'3F',4)
   return
  }
  if(active&&!(reply&&active.rank<=2)&&now<next&&(rank<=active.rank||rank<5&&active.end-now>2.25))return
  if(active&&rank<active.rank&&(now<spokenUntil||now<active.end-.25))return
  show(o,o.msg,now,Math.max(3.25,Math.min(5.8,Math.max(o.time,2.05+o.msg.length*.109))),o.street?'퇴근길  ·  지금':floor+'F  ·  지금',rank)
 }
 return {unlock,mute,stop,update,pause:()=>synth?.stop(),get current(){return active},get enabled(){return enabled}}
}
