import {CylinderGeometry,MeshLambertMaterial,Mesh,Group} from 'three'
import {trainingRoom} from './training-room.js'
import {practiceThrows} from './practice-throws.js'
import {practiceInput} from './practice-input.js'
import {practiceGrip} from './practice-grip.js'
import {practiceSwing} from './practice-swing.js'
import {practiceSpar} from './practice-spar.js'
import {stations,reachable,walkMat,goalMarker,keepOnMat} from './practice-walk.js'
import {beginFlyingSide} from './flying-side.js'
import {sideTravel} from './run-attack.js'
import {createPose} from './motion.js'
import {guardContact,releasePressure,isPerfect} from './guard-contact.js'
import {punchStyle} from './punch-style.js'
import {windup} from './agility.js'
import {strikeFeedback} from './impact.js'
import {sip,swallow} from './coffee.js'
import {thud} from './impulse.js'
import {contactGap} from './contact.js'

const {PI,min,max,sin,cos,atan2,hypot}=Math
const storageKey='riftlings.tutorial.v2'
export function needsPractice(){
 try{return localStorage.getItem(storageKey)!=='1'}catch{return true}
}
export function rememberPractice(){
 try{localStorage.setItem(storageKey,'1')}catch{}
}
const lessons=[
 ['walk','이동','W A S D','왼쪽 스틱','W, A, S, D로 앞뒤와 좌우로 움직여 보세요.','왼쪽 스틱을 밀어 움직여 보세요.'],
 ['look','시점 회전','마우스 이동','화면 밀기','마우스를 움직여 연습실을 둘러보세요.','빈 화면을 밀어 연습실을 둘러보세요.'],
 ['run','달리기','Shift + W A S D','스틱 끝까지','이동하면서 Shift를 누르고 달려 보세요.','왼쪽 스틱을 끝까지 밀어 달려 보세요.'],
 ['punch','주먹','좌클릭','훅','코치에게 다가가 주먹을 뻗으세요.'],
 ['kick','날아차기','Space → 좌클릭','점프 → 날아차기','점프한 뒤 공중에서 마우스 왼쪽 버튼을 누르세요.','점프한 뒤 공중에서 날아차기를 누르세요.'],
 ['guard','가드','우클릭 유지','가드 유지','가드를 올린 채 발차기를 막으세요.'],
 ['combo','5연타','좌클릭 × 5','훅 × 5','마우스 왼쪽 버튼을 연속으로 5번 누르세요.','훅 버튼을 연속으로 5번 누르세요.'],
 ['grip','멱살 잡기','E','멱살 잡기','코치 앞에서 E를 눌러 멱살을 잡으세요.','코치에게 다가가 멱살을 잡으세요.'],
 ['fling','상대 던지기','우클릭','던지기','멱살을 잡은 채 앞으로 던지세요.'],
 ['coffee','커피 집기','E','커피 집기','표시된 테이블로 가서 빨간 컵을 집으세요.'],
 ['drink','커피 마시기','E 한 번 더','커피 마시기','E를 한 번 더 눌러 체력을 회복하세요.','손에 든 커피를 마셔 체력을 회복하세요.'],
 ['bat','방망이 집기','E','방망이 집기','방망이까지 이동해 손에 드세요.'],
 ['swing','방망이 휘두르기','좌클릭 × 3','스윙 × 3','코치에게 다가가 방망이로 세 번 맞히세요.'],
 ['throw','방망이 던지기','우클릭','던지기','시점을 코치 쪽으로 돌려 방망이를 던지세요.'],
 ['monitor','물건 집기','F','모니터 집기','표시된 모니터에 다가가 양손으로 드세요.'],
 ['toss','물건 던지기','좌클릭','던지기','코치를 바라보고 모니터를 던지세요.'],
 ['spar','코치와 대련','좌클릭 공격 · 우클릭 가드','실전','공격을 막고 반격해 코치의 체력을 모두 깎으세요.','공격을 막고 반격해 코치를 이기세요.']
]
// The practice ring gets fresh actor state, never the office inventory,
// mission clock, attack queue or health. It uses the live skeleton solver,
// contact points, guard timing, coffee serving and bat trajectory.
export function practice({root,screenLoop,actor,skyline,renderer,contacts,cupModel,monitorModel,audio,reduceMotion,touch,done}){
 const get=id=>root.querySelector('#'+id)
 const hud=get('training'),title=get('drillName'),hint=get('drillHint'),prompt=get('drillKey')
 const cue=get('drillCue'),meter=get('drillMeter'),skip=get('skipDrill'),buttons=get('drillButtons')
 const duel=get('drillDuel'),actionButton=Array.from(buttons.children).find(b=>b.dataset.act==='punch')
 const bars=[['drillPlayer','drillPlayerHP'],['drillCoach','drillCoachHP']].map(([id,hp])=>[get(id),get(hp)])
 const room=trainingRoom(skyline),{scene,camera}=room
 const marker=goalMarker(scene,get('drillMarker'))
 const parent=contacts.mesh.parent
 const p=actor(0,'박 대리',-.56,4.9,180,0x243958,''),coach=actor(5,'코치',0,-.35,180,0x824832,'')
 const fighters=[p,coach]
 for(const o of fighters){
  o.tag.remove()
  scene.add(o.root,o.floor)
  o.root.rotation.y=o===p?PI:0
  o.combatUntil=0;o.stance=0
 }
 scene.add(contacts.mesh)
 const stand=new Group()
 const standMat=new MeshLambertMaterial({color:0x414853})
 const topMat=new MeshLambertMaterial({color:0xc39164})
 for(const [r,h,y,mat] of [[.19,.035,.74,topMat],[.026,.71,.365,standMat],[.15,.027,.014,standMat]]){
  const m=new Mesh(new CylinderGeometry(r,r,h,18),mat)
  m.position.y=y;stand.add(m)
 }
 stand.position.copy(stations.coffee)
 scene.add(stand)
 const cup={node:cupModel.clone(),kind:'coffee',full:true}
 cup.node.visible=true
 cup.node.position.copy(stand.position).y=.83
 scene.add(cup.node)
 p.hp=155
 const state={guarded:false,elapsed:0,air:0,rise:0,look:0,tilt:0,holding:null,throwTime:0,reachTime:0,onMat:true}
 const pose=createPose({p,dist:()=>coach.pos.distanceTo(p.pos),state:()=>state})
 const {move,walk}=walkMat(p,coach,state)
 let stage=-1,task='',now=0,start=0,raised=-Infinity,guardSource=null
 let hits=0,queued=0,chainUntil=0,travel=0,originYaw=0,originPitch=0
 let advance=0,exitAt=0,freeze=0,drinking=false,last=0,raf,closed=false,thrown=false
 const home=coach.pos.clone()
 let shoulder=0,pickupView=0,queuedThrow=false,sparLive=false
 const grip=practiceGrip({p,coach,move,audio,
  onLift:()=>select(stage+1),
  onDrop:()=>{select(lessonIndex('grip'));say('다시 잡아 보세요','retry')},
  onCast:()=>say('앞으로 던지기','go'),
  onLand:()=>impact(p,coach,'내동댕이',false),
  onDone:()=>complete('던지기 성공',.35)})
 const bat=practiceSwing({p,coach,state,move,pose,audio,
  hit(count,point){
   impact(p,coach,'골프채',false,null,point)
   say(count===3?'3타 성공!':count+' / 3',count===3?'ok':'go')
  },
  done(){
   select(stage+1)
   if(queuedThrow){queuedThrow=false;act('throw')}
  }})
 const spar=practiceSpar({p,coach,state,pose,move,walk,impact,say,complete,touch})
 const props=practiceThrows({p,coach,state,scene,audio,monitorModel,
  hit(kind,item){
   impact(p,coach,'던지기',false,item)
   complete(kind==='bat'?'방망이 적중':'모니터 적중',.95)
  },
  miss(kind){
   props.place(kind,stations[kind])
   if(kind==='monitor')state.onMat=true
   select(lessonIndex(kind))
   say('빗나갔어요. 다시 집어 보세요.','retry')
  }})
 props.place('bat',stations.bat)
 props.place('monitor',stations.monitor)
 const listeners=new AbortController()
 const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:listeners.signal})
 const input=practiceInput({hud,stick:get('drillStick'),on,touch,act,release})
 function finish(){
  if(closed)return
  closed=true
  cancelAnimationFrame(raf)
  listeners.abort()
  input.dispose();props.dispose();marker.dispose()
  parent.add(contacts.mesh);contacts.advance(0,true)
  room.dispose()
  stand.children.forEach(m=>m.geometry.dispose())
  standMat.dispose();topMat.dispose()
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
  if(task==='spar'&&sparLive)spar.release(source)
  if(source!=null&&guardSource!==source)return
  guardSource=null;state.guarded=false;raised=-Infinity
 }
 function lessonIndex(name){return lessons.findIndex(lesson=>lesson[0]===name)}
 function select(i){
  // A missed throw only requires retrieving the bat again.
  if(lessons[i]?.[0]==='swing'&&bat.hits===3)i++
  stage=i;start=now;advance=travel=0;release()
  thrown=false
  const view=input.read()
  originYaw=view.yaw;originPitch=view.pitch
  hud.dataset.step=i
  const lesson=lessons[i]
  task=hud.dataset.task=lesson?.[0]||'end'
  duel.hidden=task!=='spar'
  for(const [j,part] of Array.from(meter.children).entries())part.dataset.state=j<i?'done':j===i?'active':''
  get('drillCount').textContent=String(min(i+1,lessons.length)).padStart(2,'0')+' / '+String(lessons.length).padStart(2,'0')
  say('')
  if(!lesson){
   title.textContent='튜토리얼 완료';prompt.textContent='본편 시작';hint.textContent='박 대리의 퇴근 1분 전으로 돌아갑니다.'
   skip.textContent='바로 시작';buttons.hidden=true;exitAt=now+1.35
   return
  }
  title.textContent=lesson[1];prompt.textContent=lesson[touch?3:2]
  hint.textContent=(touch&&lesson[5])||lesson[4]
  for(const b of buttons.children)b.hidden=!b.dataset.steps.split(' ').includes(task)
  if(task==='combo')say('0 / 5')
  if(task==='swing')say('0 / 3')
  if(task==='spar'){
   hud.dataset.range=''
   say('마지막 대련  ·  준비','go')
   drawDuel()
  }
  if(task==='drink')say(p.hp+' / 180 HP')
 }
 function drawDuel(){
  const {hp,maxHP,coachHP,coachMaxHP,counter,phase}=spar.read()
  function health([bar,label],value,limit){
   const amount=String(Math.ceil(max(0,value)))
   if(label.textContent===amount)return
   label.textContent=amount
   bar.style.setProperty('--hp',String(max(0,min(1,value/limit))))
  }
  health(bars[0],hp,maxHP)
  health(bars[1],coachHP,coachMaxHP)
  const label=state.air?'날아차기':counter?'반격':'훅'
  if(actionButton.textContent!==label)actionButton.textContent=label
  if(hud.dataset.spar!==phase)hud.dataset.spar=phase
 }
 function distance(){return p.pos.distanceTo(coach.pos)}
 function facing(yaw){
  return ((coach.pos.x-p.pos.x)*sin(yaw)-(coach.pos.z-p.pos.z)*cos(yaw))/max(.01,distance())
 }
 function nearCoach(yaw){
  return distance()<=(task==='kick'?3.02:1.46)&&facing(yaw)>.08
 }
 function faceCoach(){
  p.root.rotation.y=atan2(coach.pos.x-p.pos.x,coach.pos.z-p.pos.z)
 }
 function guide(view){
  const pickup=!!stations[task]
  const aim=task==='throw'||task==='toss'
  if(task==='spar'){
   drawDuel()
   marker.update(!advance&&facing(view.yaw)<.35&&'coach',coach.pos,camera,p,view.yaw,false)
   return
  }
  const fighting=['punch','kick','guard','combo','grip','swing'].includes(task)
  const kind=advance||exitAt||thrown||task==='drink'||grip.active||task==='fling'?null:pickup?task:'coach'
  const ready=pickup?reachable(p.pos,task,view.yaw):aim?
    facing(view.yaw)>.961&&view.pitch>-.29&&view.pitch<.55:
    task==='grip'?grip.canGrab(view.yaw):task==='swing'?bat.ready(view.yaw):nearCoach(view.yaw)
  const show=kind&&(!fighting||!ready)
  marker.update(show&&kind,pickup?stations[task]:coach.pos,camera,p,view.yaw,ready)
  const status=!kind?'':pickup?(ready?'ready':'far'):aim?(ready?'aimed':'aim'):fighting&&!ready?'far':''
  if(hud.dataset.range!==status)hud.dataset.range=status
  if(!kind||advance)return
  if(pickup&&cue.dataset.kind!=='retry'){
   say(ready?'지금 집기':'가까이 다가가세요',ready?'go':'')
  }
  if(pickup&&ready&&cue.dataset.kind==='retry')say('지금 집기','go')
  if(aim)say(ready?'코치를 향해 던지세요':'코치를 화면 가운데에 맞추세요',ready?'go':'')
  if(task==='swing'&&!p.swing){
   if(!ready)say(distance()>2.1?'코치에게 다가가세요':'코치 쪽을 바라보세요','near')
   else if(cue.dataset.kind==='near')say(bat.hits+' / 3')
   return
  }
  if(fighting&&!ready&&!p.swing&&!coach.swing&&!state.air)
   say(distance()>(task==='kick'?3.02:1.46)?'코치에게 다가가세요':'코치 쪽을 바라보세요','near')
  else if(fighting&&ready&&cue.dataset.kind==='near')say(task==='combo'?hits+' / 5':'')
 }
 function complete(text,delay=.61){
  if(advance)return
  advance=now+delay
  say(text,'ok')
 }
 function punch(link){
  faceCoach()
  const beat=hits%4,left=beat%2===1
  p.swing={type:left?'왼훅':'오른훅',target:coach,leg:false,side:left?1:-1,t:0,contact:.43,
   beat,duration:.39*[1,.84,.94,1.12][beat],link:link?windup(p):null}
 }
 function act(action,source){
  if(closed||advance||exitAt||drinking||thrown)return
  const view=input.read()
  if(task==='spar'){
   if(!['punch','left','guard','right','jump'].includes(action))return
   if(!sparLive)startSpar()
   spar.act(action,source,view)
   return
  }
  const {yaw,pitch}=view
  if(task==='grip'||task==='fling'){
   if(action==='grip'&&!grip.active){
    if(grip.grab(yaw))say('멱살을 잡았습니다','go')
   }else if(action==='right'||action==='fling'){
    if(grip.active)grip.fling()
   }
   return
  }
  if(task==='swing'){
   if(action==='left'||action==='swing')bat.press(yaw)
   else if(action==='right'||action==='throw'){
    if(bat.finishing)queuedThrow=true
    else say('먼저 방망이로 세 번 맞히세요','retry')
   }
   return
  }
  if(action==='left')action=task==='kick'?'kick':task==='toss'?'toss':'punch'
  if(action==='right')action=task==='throw'?'throw':'guard'
  if(task==='combo'&&action==='punch'){
   if(!p.swing&&nearCoach(yaw))punch(false)
   else if(p.swing&&hits+queued+Number(!p.swing.done)<5)queued++
   return
  }
  if(p.swing)return
  if(task==='punch'&&action==='punch'&&nearCoach(yaw)){
   punch(false)
  }else if(task==='kick'&&action==='jump'&&!state.air){
   state.air=.72
   say(touch?'지금 날아차기!':'지금 좌클릭!','go')
  }else if(task==='kick'&&action==='kick'){
   if(!state.air){say(touch?'먼저 점프하세요':'Space로 먼저 점프하세요','retry');return}
   if(!nearCoach(yaw)){say('코치 쪽으로 다가가세요','retry');return}
   faceCoach()
   p.swing={type:'날아차기',target:coach,leg:true,side:-1,t:0,airborne:true}
   beginFlyingSide(p,state.air)
   state.air=0
   say('')
  }else if(task==='guard'&&action==='guard'){
   if(!guardSource){raised=now;state.guarded=true;guardSource=source}
  }else if(stations[task]&&action===task){
   if(!reachable(p.pos,task,yaw)){
    say('표시된 물건 가까이로 이동하세요','retry')
    return
   }
   if(task==='coffee'){
    cup.start=cup.node.position.clone();cup.rot=cup.node.quaternion.clone()
    cup.owner=p;state.holding=cup;state.reachTime=.78;thud(audio,'swish',.33)
    select(stage+1)
   }else if(props.pick(task)){
    if(task==='monitor')state.onMat=false
    complete(task==='bat'?'야구방망이 장착':'모니터 들기 성공',task==='bat'?.42:.82)
   }
  }else if(task==='drink'&&action==='drink'&&state.holding===cup){
   drinking=true;p.drinkPhase=0
  }else if((task==='throw'||task==='toss')&&action===task){
   thrown=props.toss(task==='throw'?'bat':'monitor',PI-yaw,pitch)
   if(thrown)say('')
  }
 }
 function impact(o,k,type,blocked,prop,sample){
  const feel=strikeFeedback(audio,type,{blocked,received:k===p,style:o.swing?.style||punchStyle(o.swing),
   tool:o.swing?.weapon?.userData?.kind,projectile:prop?.kind,bulky:prop?.bulky,finisher:task==='combo'&&hits===4})
  freeze=max(freeze,feel.stop)
  if(!reduceMotion.matches)contacts.strike(o,k,feel,prop,sample,k===p)
  k.hit=blocked?.12:.34;k.guardedHit=blocked;k.react=type
  if(!blocked)k.guardImpact=0
 }
 function connect(o,s){
  const k=s.target
  if(o===coach){
   if(distance()>1.55){start=now;return}
   const held=state.guarded&&facing(input.read().yaw)>.08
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
   if(task==='combo'){
    hits++
    chainUntil=now+1.33
    if(hits===5)complete('5연타 성공!')
    else say(hits+' / 5  ·  '+(punchStyle(s)||s.type),'go')
   }else complete(s.leg?'날아차기 적중':'주먹 적중')
  }
 }
 function frameActors(view,dt){
  const close=max(0,min(1,(2.5-distance())/1.35))*max(0,facing(view.yaw))
  const spot=stations[task]
  const reach=spot?max(0,min(1,(2.8-p.pos.distanceTo(spot))/1.4)):0
  const ease=1-Math.exp(-7*dt)
  shoulder+=(close*(1-reach)-shoulder)*ease
  pickupView+=(reach-pickupView)*ease
 }
 function startSpar(){
  sparLive=true
  say('')
  spar.start()
 }
 function returnCoach(dt){
  const dx=home.x-coach.pos.x,dz=home.z-coach.pos.z,d=hypot(dx,dz)
  const returning=d>.055&&!(coach.hit>0)&&task!=='swing'
  const step=returning?min(d,2.4*dt):0
  const x=coach.pos.x,z=coach.pos.z
  if(step){
   coach.pos.x+=dx*step/d
   coach.pos.z+=dz*step/d
   keepOnMat(coach,p,state)
  }
  const walking=hypot(coach.pos.x-x,coach.pos.z-z)>.0001
  coach.stride=(coach.stride||0)+((walking?1:0)-(coach.stride||0))*(1-Math.exp(-dt*14))
  coach.moving=walking
  coach.phase=(coach.phase||0)+9*dt*coach.stride
  const target=walking&&d>.3?atan2(dx,dz):atan2(p.pos.x-coach.pos.x,p.pos.z-coach.pos.z)
  const a=target-coach.root.rotation.y
  coach.root.rotation.y+=atan2(sin(a),cos(a))*(1-Math.exp(-dt*15))
 }
 function update(dt){
  state.elapsed=now+=dt
  if(advance&&now>=advance)select(stage+1)
  if(exitAt&&now>=exitAt){finish();return}
  const view=input.read()
  frameActors(view,dt)
  if(task==='end'){props.step(dt);return}
  if(task==='spar'){
   if(!sparLive&&now-start>=1.1)startSpar()
   if(sparLive)spar.step(dt,view)
   else{
    walk(dt,view,false)
    for(const o of fighters){o.combatUntil=Infinity;pose(o,dt)}
   }
   props.step(dt)
   return
  }
  if(grip.active){
   grip.step(dt,view,pose,now)
   props.step(dt)
   return
  }
  const moved=walk(dt,view,drinking)
  if(!advance){
   if(task==='walk' || task==='run'&&p.sprinting)travel+=moved
   if(task==='walk'&&travel>=.85)complete('이동 성공',.25)
   if(task==='look'&&hypot(view.yaw-originYaw,view.pitch-originPitch)>=.23)complete('시점 회전 성공',.25)
   if(task==='run'&&travel>=1.05)complete('달리기 성공',.25)
  }
  if(!advance&&task==='combo'&&hits&&now>chainUntil&&!p.swing){
   hits=0
   say('0 / 5  ·  조금 더 빠르게!','retry')
  }
  if(!advance&&task==='guard'&&nearCoach(view.yaw)&&!coach.swing&&now-start>.77){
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
  if(!coach.swing)returnCoach(dt)
  p.combatUntil=['punch','kick','guard','combo','grip'].includes(task)&&!p.sprinting?Infinity:0
  for(const o of fighters){
   o.hit=max(0,o.hit-dt)
   releasePressure(o,dt,move)
   const s=o.swing
   if(s?.batThrow){props.wind(dt,pose);continue}
   if(o===p&&s?.club){bat.step(dt,view.yaw);continue}
   let contact=false
   if(s){
    o.stride=0
    if(s.flyingSide)sideTravel(o,dt,move)
    else if(s.t<s.contact){
     const dx=s.target.pos.x-o.pos.x,dz=s.target.pos.z-o.pos.z
     const gap=hypot(dx,dz)
     const step=(gap-(s.leg?.985:.695))*min(1,dt/((s.contact-s.t)*s.duration))
     if(gap>.01&&(o!==coach||gap<1.6)){
      o.root.rotation.y=atan2(dx,dz)
      move(o,dx*step/gap,dz*step/gap)
     }
    }
    s.t=min(1,s.t+dt/s.duration)
    if(!s.done&&s.t>=s.contact){s.done=true;contact=true;s.t=s.contact}
   }
   pose(o,dt)
   if(contact)connect(o,s)
   if(o===p&&task==='combo'&&queued&&s?.done&&s.t>.72){
    queued--;punch(true)
   }else if(s?.t>=1)o.swing=null
  }
  if(p.drinkFrame&&state.holding===cup){
   cup.node.position.copy(p.drinkFrame.position)
   cup.node.quaternion.copy(p.drinkFrame.quaternion)
  }
  props.step(dt)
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
  const view=input.read()
  room.follow(p,innerWidth/Math.max(1,innerHeight),view.yaw,view.pitch,shoulder,pickupView)
  guide(view)
  if(!screenLoop||screenLoop.begin(t)){
   renderer.render(scene,camera)
   screenLoop?.end()
  }
  raf=requestAnimationFrame(frame)
 }
 on(skip,'click',finish)
 on(window,'blur',()=>release())
 on(window,'keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  const key=e.code
  if(key==='Escape'||key==='Enter'||key==='NumpadEnter'){e.preventDefault();finish();return}
  const action={KeyQ:'guard',Space:'jump',KeyF:'monitor',KeyE:['coffee','drink','grip'].includes(task)?task:'bat'}[key]
  if(action){e.preventDefault();act(action,key)}
 })
 on(window,'keyup',e=>release(e.code))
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
 return ()=>({task,...input.read(),x:p.pos.x,z:p.pos.z,hp:p.hp,range:hud.dataset.range,
  grip:grip.active?grip.phase:'idle',batHits:bat.hits,spar:task==='spar'?spar.read():null,
  held:p.club?'bat':state.holding?.kind||'',target:(stations[task]||coach.pos).clone()})
}
