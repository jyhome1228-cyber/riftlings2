import {CylinderGeometry,MeshLambertMaterial,Mesh,Group} from 'three'
import {trainingRoom} from './training-room.js'
import {practiceProp} from './practice-prop.js'
import {beginFlyingSide} from './flying-side.js'
import {sideTravel} from './run-attack.js'
import {createPose} from './motion.js'
import {createTool} from './melee-weapons.js'
import {batThrow} from './bat-throw.js'
import {equipClub,restClub} from './golf.js'
import {guardContact,releasePressure,isPerfect} from './guard-contact.js'
import {punchStyle} from './punch-style.js'
import {windup} from './agility.js'
import {strikeFeedback} from './impact.js'
import {sip,swallow} from './coffee.js'
import {thud} from './impulse.js'
import {contactGap} from './contact.js'

const {PI,min,max}=Math
const storageKey='riftlings.tutorial.v2'
export function needsPractice(){
 try{return localStorage.getItem(storageKey)!=='1'}catch{return true}
}
export function rememberPractice(){
 try{localStorage.setItem(storageKey,'1')}catch{}
}
const lessons=[
 ['주먹','좌클릭','훅','연습 상대에게 주먹을 뻗으세요.'],
 ['날아차기','Space → 좌클릭','점프 → 날아차기','점프한 뒤 공중에서 마우스 왼쪽 버튼을 누르세요.'],
 ['가드','우클릭 유지','가드 유지','가드를 올린 채 발차기를 막으세요.'],
 ['5연타','좌클릭 × 5','훅 × 5','마우스 왼쪽 버튼을 연속으로 5번 누르세요.'],
 ['커피 집기','E','커피 집기','먼저 커피를 손에 드세요.'],
 ['커피 마시기','E 한 번 더','커피 마시기','E를 한 번 더 눌러 체력을 회복하세요.'],
 ['방망이 집기','E','방망이 집기','발밑의 야구방망이를 집으세요.'],
 ['방망이 던지기','우클릭','던지기','방망이를 들면 가드가 던지기로 바뀝니다.'],
 ['물건 집기','F','모니터 집기','모니터를 양손으로 들어 올리세요.'],
 ['물건 던지기','좌클릭','던지기','의자나 모니터는 공격 버튼으로 던지세요.']
]
// The practice ring gets fresh actor state, never the office inventory,
// mission clock, attack queue or health. It uses the live skeleton solver,
// contact points, guard timing, coffee serving and bat trajectory.
export function practice({root,actor,skyline,renderer,contacts,cupModel,monitorModel,audio,reduceMotion,touch,done}){
 const get=id=>root.querySelector('#'+id)
 const hud=get('training'),title=get('drillName'),hint=get('drillHint'),prompt=get('drillKey')
 const cue=get('drillCue'),meter=get('drillMeter'),skip=get('skipDrill'),buttons=get('drillButtons')
 const room=trainingRoom(skyline),{scene,camera}=room
 const parent=contacts.mesh.parent
 const p=actor(0,'박 대리',0,.54,180,0x243958,''),coach=actor(5,'코치',0,-.54,180,0x824832,'')
 const fighters=[p,coach]
 for(const o of fighters){
  o.tag.remove()
  scene.add(o.root,o.floor)
  o.root.rotation.y=o===p?PI:0
  o.combatUntil=Infinity;o.stance=1
 }
 scene.add(contacts.mesh)
 const stand=new Group()
 const standMat=new MeshLambertMaterial({color:0x414853})
 const topMat=new MeshLambertMaterial({color:0xc39164})
 for(const [r,h,y,mat] of [[.19,.035,.74,topMat],[.026,.71,.365,standMat],[.15,.027,.014,standMat]]){
  const m=new Mesh(new CylinderGeometry(r,r,h,18),mat)
  m.position.y=y;stand.add(m)
 }
 stand.visible=false
 scene.add(stand)
 const bat=createTool('baseball'),cup={node:cupModel.clone(),kind:'coffee',full:true,owner:p}
 cup.node.visible=false
 scene.add(cup.node)
 p.hp=155
 const state={guarded:false,elapsed:0,air:0,rise:0,look:0,tilt:0,holding:null,throwTime:0,reachTime:0}
 const pose=createPose({p,dist:()=>coach.pos.distanceTo(p.pos),state:()=>state})
 const prop=practiceProp({p,coach,state,scene,audio,monitorModel,
  hit:item=>{impact(p,coach,'던지기',false,item);complete('모니터 적중',.95)}})
 const flight=batThrow({p,npcs:[coach],scene,free:()=>true,clear:()=>true,tables:{desks:[]},
  floors:{clip:()=>1,glassAt:()=>null},rack:{drop(){bat.visible=false}},
  release:()=>thud(audio,'swish',1),land:()=>thud(audio,'wood',.52),
  hit:(victim,item)=>{impact(p,victim,'던지기',false,item);complete('던지기 적중',.9)}})
 let stage=-1,now=0,start=0,raised=-Infinity,guardSource=null
 let hits=0,queued=0,chainUntil=0
 let advance=0,exitAt=0,freeze=0,drinking=false,last=0,raf,closed=false
 const listeners=new AbortController()
 const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:listeners.signal})
 function finish(){
  if(closed)return
  closed=true
  cancelAnimationFrame(raf)
  listeners.abort()
  flight.reset();prop.dispose()
  parent.add(contacts.mesh);contacts.advance(0,true)
  room.dispose()
  stand.children.forEach(m=>m.geometry.dispose())
  standMat.dispose();topMat.dispose()
  // Bat and floor planes are local. Rigs and cup use shared office materials.
  bat.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
  for(const o of fighters)o.floor.geometry.dispose()
  root.classList.remove('practicing')
  hud.hidden=true
  done()
 }
 function say(text,kind=''){
  if(cue.textContent!==text)cue.textContent=text
  if(cue.dataset.kind!==kind)cue.dataset.kind=kind
 }
 function release(source){
  if(source!=null&&guardSource!==source)return
  guardSource=null;state.guarded=false;raised=-Infinity
 }
 function select(i){
  stage=i;start=now;advance=0;release()
  hud.dataset.step=i
  const lesson=lessons[i]
  for(const [j,part] of Array.from(meter.children).entries())part.dataset.state=j<i?'done':j===i?'active':''
  get('drillCount').textContent=String(min(i+1,lessons.length)).padStart(2,'0')+' / '+String(lessons.length).padStart(2,'0')
  say('')
  if(!lesson){
   title.textContent='튜토리얼 완료';prompt.textContent='본편 시작';hint.textContent='박 대리의 퇴근 1분 전으로 돌아갑니다.'
   skip.textContent='바로 시작';buttons.hidden=true;exitAt=now+1.35
   return
  }
  title.textContent=lesson[0];prompt.textContent=lesson[touch?2:1];hint.textContent=lesson[3]
  for(const b of buttons.children)b.hidden=!b.dataset.steps.includes(i)
  if(i===1&&touch)hint.textContent='점프한 뒤 공중에서 날아차기를 누르세요.'
  if(i===3){
   if(touch)hint.textContent='훅 버튼을 연속으로 5번 누르세요.'
   say('0 / 5')
  }
  if(i===4){
   cup.node.visible=true
   stand.visible=true
   stand.position.set(.36,0,.19)
   cup.node.position.set(stand.position.x,.83,stand.position.z)
   cup.start=cup.node.position.clone();cup.rot=cup.node.quaternion.clone()
   say(p.hp+' / 180 HP')
  }
  if(i===5){
   if(touch)hint.textContent='손에 든 커피를 마셔 체력을 회복하세요.'
   say(p.hp+' / 180 HP')
  }
  if(i===6){stand.visible=false;restClub(bat,scene,.42,.38)}
  if(i===8)prop.show()
 }
 function complete(text,delay=.61){
  if(advance)return
  advance=now+delay
  say(text,'ok')
 }
 function punch(link){
  const beat=hits%4,left=beat%2===1
  p.swing={type:left?'왼훅':'오른훅',target:coach,leg:false,side:left?1:-1,t:0,contact:.43,
   beat,duration:.39*[1,.84,.94,1.12][beat],link:link?windup(p):null}
 }
 function act(action,source){
  if(closed||advance||exitAt||drinking)return
  if(stage===3&&action==='punch'){
   // Buffer rapid taps through hit stop, but never invent an extra strike.
   if(!p.swing)punch(false)
   else if(hits+queued+Number(!p.swing.done)<5)queued++
   return
  }
  if(p.swing)return
  if(stage===0&&action==='punch'){
   punch(false)
  }else if(stage===1&&action==='jump'&&!state.air){
   state.air=.72
   say(touch?'지금 날아차기!':'지금 좌클릭!','go')
  }else if(stage===1&&action==='kick'){
   if(!state.air){say(touch?'먼저 점프하세요':'Space로 먼저 점프하세요','retry');return}
   p.swing={type:'날아차기',target:coach,leg:true,side:-1,t:0,airborne:true}
   beginFlyingSide(p,state.air)
   state.air=0
   say('')
  }else if(stage===2&&action==='guard'){
   if(!guardSource){raised=now;state.guarded=true;guardSource=source}
  }else if(stage===4&&action==='cup'){
   state.holding=cup;state.reachTime=.78;thud(audio,'swish',.33)
   select(5)
  }else if(stage===5&&action==='drink'&&state.holding===cup){
   drinking=true;p.drinkPhase=0
  }else if(stage===6&&action==='pick'){
   equipClub(bat,p);complete('야구방망이 장착')
  }else if(stage===7&&action==='throw'&&p.club){
   flight.start(0,PI,.16)
  }else if(stage===8&&action==='lift'){
   prop.pick();complete('모니터 들기 성공',.86)
  }else if(stage===9&&action==='toss'){
   prop.toss()
  }
 }
 function impact(o,k,type,blocked,prop){
  const feel=strikeFeedback(audio,type,{blocked,received:k===p,style:punchStyle(o.swing),finisher:stage===3&&hits===4})
  freeze=max(freeze,feel.stop)
  if(!reduceMotion.matches)contacts.strike(o,k,feel,prop,null,k===p)
  k.hit=blocked?.12:.34;k.guardedHit=blocked;k.react=type
  if(!blocked)k.guardImpact=0
 }
 function connect(o,s){
  const k=s.target
  if(o===coach){
   const held=state.guarded
   const perfect=held&&isPerfect(now,raised)
   impact(o,p,s.type,held)
   if(held){
    guardContact(p,coach,s.type,perfect)
    complete('가드 성공')
   }else{
    say('다시 한 번!','retry')
    start=now+.13
   }
  }else if(contactGap(o,s)<.15){
   impact(o,k,s.type,false)
   s.landed=true
   if(stage===3){
    hits++
    chainUntil=now+1.33
    if(hits===5)complete('5연타 성공!')
    else say(hits+' / 5  ·  '+(punchStyle(s)||s.type),'go')
   }else complete(s.leg?'날아차기 적중':'주먹 적중')
  }
 }
 function move(o,x,z){o.pos.x+=x;o.pos.z+=z}
 function update(dt){
  state.elapsed=now+=dt
  if(advance&&now>=advance)select(stage+1)
  if(exitAt&&now>=exitAt){finish();return}
  if(!advance&&stage===3&&hits&&now>chainUntil&&!p.swing){
   hits=0
   say('0 / 5  ·  조금 더 빠르게!','retry')
  }
  if(!advance&&stage===2&&!coach.swing&&now-start>.77){
   coach.swing={type:'발차기',leg:true,side:-1,target:p,t:0,contact:.53,duration:1.21}
   say('가드 유지')
  }
  if(state.air){
   state.air=max(0,state.air-dt)
   if(!state.air)say('다시 점프한 뒤 착지 전에 공격하세요','retry')
  }
  if(state.holding===cup)state.reachTime=max(0,state.reachTime-dt)
  if(drinking&&!state.reachTime){
   p.drinkPhase=min(1,p.drinkPhase+dt/.98)
   if(cup.full&&p.drinkPhase>=.52){
    const gain=sip(cup,p);swallow(audio);say('+'+gain+' HP  ·  '+p.hp+' / 180','ok')
   }
   if(p.drinkPhase>=1){
    drinking=false;p.drinkPhase=null;state.holding=null;cup.node.visible=false
    complete('회복 완료  ·  180 HP',.34)
   }
  }
  for(const o of fighters){
   o.hit=max(0,o.hit-dt)
   releasePressure(o,dt,move)
   const s=o.swing
   if(s?.batThrow){flight.wind(dt,pose);continue}
   const base=(o===p?1:-1)*(stage>=6?.97:stage===1?.74:.51)
   if(!s&&!o.guardImpact){
    const dz=base-o.pos.z
    o.pos.z+=dz*(1-Math.exp(-dt*8))
    o.stride=min(1,Math.abs(dz)*3)
    o.phase+=dt*o.stride*8
   }
   let contact=false
   if(s){
    o.stride=0
    if(s.flyingSide)sideTravel(o,dt,move)
    else if(s.t<s.contact){
     const target=s.target.pos.z+(o===p?1:-1)*(s.leg?.985:.695)
     o.pos.z+=(target-o.pos.z)*min(1,dt/((s.contact-s.t)*s.duration))
    }
    s.t=min(1,s.t+dt/s.duration)
    if(!s.done&&s.t>=s.contact){s.done=true;contact=true;s.t=s.contact}
   }
   pose(o,dt)
   if(contact)connect(o,s)
   if(o===p&&stage===3&&queued&&s?.done&&s.t>.72){
    queued--;punch(true)
   }else if(s?.t>=1)o.swing=null
  }
  if(p.drinkFrame&&state.holding===cup){
   cup.node.position.copy(p.drinkFrame.position)
   cup.node.quaternion.copy(p.drinkFrame.quaternion)
  }
  flight.recover(p)
  flight.step(dt)
  if(stage>=8)prop.step(dt)
  if(stage===7&&!advance&&!p.club&&!flight.active){restClub(bat,scene,p.pos.x,.3);equipClub(bat,p);say('다시 던져 보세요')}
 }
 function frame(t){
  if(closed)return
  let dt=last?min(.14,max(0,(t-last)/1000)):0
  last=t
  if(document.hidden){raf=requestAnimationFrame(frame);return}
  contacts.advance(dt,reduceMotion.matches)
  const held=min(freeze,dt)
  dt-=held;freeze-=held
  while(dt>.0001){
   const part=min(.022,dt);update(part);dt-=part
   if(closed)return
   if(freeze>0)break
  }
  room.follow(p,innerWidth/Math.max(1,innerHeight))
  renderer.render(scene,camera)
  raf=requestAnimationFrame(frame)
 }
 on(skip,'click',finish)
 on(window,'blur',()=>release())
 on(window,'keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.code
  if(key==='Escape'||key==='Enter'||key==='NumpadEnter'){e.preventDefault();finish();return}
  const action={KeyQ:'guard',Space:'jump',KeyF:'lift',KeyE:stage===4?'cup':stage===5?'drink':'pick'}[key]
  if(action){e.preventDefault();act(action,key)}
 })
 on(window,'keyup',e=>release(e.code))
 on(hud,'contextmenu',e=>e.preventDefault())
 on(hud,'mousedown',e=>{
  if(e.target.closest('button'))return
  if(e.button===2)act(stage===7?'throw':'guard','mouse')
  else if(e.button===0)act(stage===1?'kick':stage===9?'toss':'punch','mouse')
 })
 on(window,'mouseup',e=>{if(e.button===2)release('mouse')})
 for(const b of buttons.children){
  on(b,'pointerdown',e=>{
   e.preventDefault()
   b.setPointerCapture(e.pointerId)
   act(b.dataset.act,e.pointerId)
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(b,name,e=>release(e.pointerId))
  on(b,'keydown',e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();act(b.dataset.act,e.code)}})
 }
 rememberPractice()
 root.classList.add('practicing')
 hud.hidden=false
 select(0)
 for(const o of fighters)pose(o,.08)
 raf=requestAnimationFrame(frame)
}
