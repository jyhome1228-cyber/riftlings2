import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,Scene,PlaneGeometry} from 'three'
import {contactEffects} from './contact-fx.js'
import {practice,needsPractice,rememberPractice} from './practice.js'
import {actor} from './combat-rig.mjs'
import {lookRate} from './touch-pad.js'

function setup(t,touch){
 const canvas=new Proxy({getImageData:()=>({data:[]}),createLinearGradient:()=>canvas,createRadialGradient:()=>canvas},{get:(o,k)=>o[k]||(()=>{})})
 const globals={document:{createElement:()=>({getContext:()=>canvas})},innerWidth:1024,innerHeight:576,
  window:new EventTarget(),localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v}},
  requestAnimationFrame:f=>{tick=f},cancelAnimationFrame:()=>{tick=null}}
 let tick,camera,now=0,completed=0
 for(const [k,v] of Object.entries(globals)){
  const old=globalThis[k]
  globalThis[k]=v;t.after(()=>{if(old===undefined)delete globalThis[k];else globalThis[k]=old})
 }
 const el=()=>Object.assign(new EventTarget(),{children:[],dataset:{},style:{setProperty(k,v){this[k]=v}},classList:{add(){},remove(){},toggle(){}},setPointerCapture(){},closest(){return null}})
 const nodes={},get=id=>nodes[id]??=el()
 const stick=get('drillStick'),hud=get('training')
 stick.firstElementChild=el()
 stick.getBoundingClientRect=()=>({left:0,top:0,width:100,height:100})
 const buttons={guard:'guard spar',punch:'punch combo spar',jump:'kick spar',grip:'grip',fling:'fling',swing:'swing',kick:'kick',coffee:'coffee',
  drink:'drink',bat:'bat',throw:'throw',monitor:'monitor',toss:'toss'}
 for(const [act,steps] of Object.entries(buttons)){
  get(act).dataset={act,steps}
  get('drillButtons').children.push(get(act))
 }
 get('drillMeter').children=Array.from({length:17},el)
 const office=new Scene(),contacts=contactEffects(office),cast=[]
 const make=(i,name,x,z,maxHP)=>{
  const a=actor(i)
  a.tag={remove(){}}
  a.floor.geometry=new PlaneGeometry()
  a.pos.set(x,0,z)
  a.maxHP=maxHP
  a.hp=maxHP
  a.count=a.phase=a.cd=0
  cast.push(a)
  return a
 }
 assert.ok(needsPractice())
 const read=practice({root:{...get('boot'),querySelector:q=>get(q.slice(1))},actor:make,contacts,cupModel:new Group(),
  renderer:{render(s,c){s.updateMatrixWorld();camera=c}},touch,reduceMotion:{matches:false},done:()=>completed++})
 function step(n=1){for(let j=0;j<n;j++)tick?.(now+=40)}
 const send=(dest,evt,props={})=>dest.dispatchEvent(Object.assign(new Event(evt),props))
 function press(act){
  if(touch){
   assert.equal(get(act).hidden,false,act)
   send(get(act),'pointerdown',{pointerId:act})
   if(act!=='guard')send(get(act),'pointerup',{pointerId:act})
  }else if(['guard','punch','kick','throw','toss','swing','fling'].includes(act)){
   const button=['guard','throw','fling'].includes(act)?2:0
   send(hud,'mousedown',{button})
   if(act!=='guard')send(window,'mouseup',{button})
  }else{
   const code={jump:'Space',grip:'KeyE',coffee:'KeyE',drink:'KeyE',bat:'KeyE',monitor:'KeyF'}[act]
   send(window,'keydown',{code})
   send(window,'keyup',{code})
  }
 }
 // Use only game inputs. Read the player and marker to steer, without
 // teleporting the actors or changing the active lesson.
 function move(run=false){
  if(touch)send(stick,'pointerdown',{pointerId:1,clientX:50,clientY:run?2:15})
  else{
   send(window,'keydown',{code:'KeyW'})
   if(run)send(window,'keydown',{code:'ShiftLeft'})
  }
 }
 function stop(){
  if(touch)send(stick,'pointerup',{pointerId:1})
  else for(const code of ['KeyW','ShiftLeft'])send(window,'keyup',{code})
 }
 function turn(angle){
  const delta=angle-read().yaw
  const change=Math.atan2(Math.sin(delta),Math.cos(delta))
  if(touch){
   const finger={pointerId:2,pointerType:'touch',clientX:510,clientY:250}
   send(hud,'pointerdown',finger)
   send(hud,'pointermove',{...finger,clientX:finger.clientX+change/lookRate(innerWidth)})
   send(hud,'pointerup',finger)
  }else{
   const n=Math.ceil(Math.abs(change)/.36)
   for(let i=0;i<n;i++)send(hud,'mousemove',{movementX:change/.003/n,movementY:0})
  }
  step()
 }
 function aim(offset=0){
  const {x,z,target}=read()
  turn(Math.atan2(target.x-x,z-target.z)+offset)
 }
 function approach(){
  aim()
  move()
  for(let i=0;i<90&&read().target.distanceTo(cast[0].pos)>1;i++)step()
  stop()
  assert.ok(read().target.distanceTo(cast[0].pos)<=1,read().task)
 }
 function release(){if(touch)send(get('guard'),'pointerup',{pointerId:'guard'});else send(window,'mouseup',{button:2})}
 function wait(id,text){
  for(let j=0;j<82&&get(id).textContent!==text;j++)step()
  assert.equal(get(id).textContent,text,get('drillName').textContent+' '+get('drillCue').textContent)
 }
 function end(){
  assert.equal(completed,1)
  assert.equal(tick,null)
  assert.equal(contacts.mesh.parent,office)
  assert.equal(contacts.mesh.visible,false)
  assert.equal(needsPractice(),false)
 }
 step()
 return {get,step,press,release,wait,send,end,camera,player:cast[0],read,move,stop,turn,aim,approach}
}

for(const touch of [false,true])test((touch?'Touch':'Mouse')+' training covers every move and restores the office',t=>{
 const {press,step,wait,release,end,player,camera,get,send,read,move,stop,turn,aim,approach}=setup(t,touch)
 assert.equal(needsPractice(),false)
 assert.equal(camera.fov,58)
 assert.ok(camera.position.z>player.pos.z+2.5)
 assert.equal(get('drillCount').textContent,'01 / 17')
 assert.equal(read().task,'walk')
 const initial=read()
 move();step(10);stop()
 wait('drillName','시점 회전')
 assert.ok(initial.z-read().z>.85)
 turn(.34)
 wait('drillName','달리기')
 assert.ok(Math.abs(read().yaw-.34)<.01)
 aim()
 move();step(11);stop()
 assert.equal(read().task,'run')
 move(true);step(5)
 assert.equal(player.sprinting,true)
 stop()
 wait('drillName','주먹')
 assert.equal(read().range,'far')
 press('punch')
 assert.ok(!player.swing)
 approach()
 press('punch')
 wait('drillName','날아차기')
 send(window,'keydown',{code:'KeyK'})
 press('kick')
 assert.equal(player.swing,null)
 press('jump')
 step(20)
 assert.match(get('drillCue').textContent,/다시 점프/)
 press('jump')
 step(5)
 press('kick')
 assert.ok(player.swing.flyingSide)
 wait('drillName','가드')
 press('guard')
 wait('drillCue','가드 성공')
 release()
 wait('drillName','5연타')
 assert.equal(get('guard').hidden,true)
 // A single tap and a hold must not complete the five distinct hits.
 press('punch')
 step(13)
 assert.match(get('drillCue').textContent,/^1 \/ 5/)
 step(32)
 assert.match(get('drillCue').textContent,/^0 \/ 5/)
 for(let i=0;i<4;i++){press('punch');step(touch?1:4)}
 wait('drillCue','4 / 5  ·  스트레이트')
 press('punch')
 wait('drillCue','5연타 성공!')
 wait('drillName','멱살 잡기')
 aim(Math.PI);press('grip');step(4)
 assert.equal(read().task,'grip')
 aim()
 press('grip')
 if(!touch)press('fling') // Queue while both hands are closing.
 wait('drillName','상대 던지기')
 if(touch){
  step(75)
  assert.equal(read().grip,'hold')
  press('fling')
 }
 for(let i=0;i<36&&read().grip!=='flight';i++)step()
 assert.equal(read().grip,'flight')
 wait('drillName','커피 집기')
 assert.equal(player.hp,155)
 assert.equal(get('drillKey').textContent,touch?'커피 집기':'E')
 function take(kind){
  assert.equal(read().task,kind)
  assert.equal(read().range,'far')
  const origin=player.pos.clone()
  press(kind);step(25)
  assert.equal(read().task,kind)
  assert.equal(read().held,'')
  assert.equal(player.pos.distanceTo(origin),0)
  approach()
  assert.equal(read().range,'ready')
  press(kind)
  assert.equal(read().held,kind)
 }
 take('coffee')
 send(window,'keydown',{code:'KeyE',repeat:true})
 wait('drillName','커피 마시기')
 assert.equal(get('drillKey').textContent,touch?'커피 마시기':'E 한 번 더')
 if(!touch)step(48)
 assert.equal(player.hp,155)
 assert.equal(get('drillName').textContent,'커피 마시기')
 press('drink')
 wait('drillName','방망이 집기')
 assert.equal(player.hp,180)
 take('bat')
 wait('drillName','방망이 휘두르기')
 if(!touch)press('throw')
 press('swing');step(15)
 assert.equal(read().batHits,0)
 assert.equal(read().held,'bat')
 aim()
 move()
 for(let i=0;i<85&&read().target.distanceTo(player.pos)>1.75;i++)step()
 stop()
 press('swing');step(20)
 assert.equal(read().batHits,1)
 if(!touch)press('throw')
 assert.equal(read().task,'swing')
 press('swing');step(3);press('swing')
 if(!touch)press('throw')
 wait('drillName','방망이 던지기')
 assert.equal(read().batHits,3)
 if(touch){
  // A miss returns the bat to the rack. The three hits still count.
  aim(Math.PI);press('throw')
  wait('drillName','방망이 집기')
  assert.equal(read().held,'')
  approach();press('bat')
  wait('drillName','방망이 던지기')
  aim()
  assert.equal(read().range,'aimed')
  press('throw')
 }
 wait('drillName','물건 집기')
 take('monitor')
 wait('drillName','물건 던지기')
 if(!touch){
  press('throw')
  step(20)
  assert.equal(get('drillCount').textContent,'16 / 17')
 }
 aim()
 assert.equal(read().range,'aimed')
 press('toss')
 wait('drillName','코치와 대련')
 assert.equal(get('drillCount').textContent,'17 / 17')
 assert.equal(get('drillDuel').hidden,false)
 assert.equal(get('drillCoachHP').textContent,'100')
 assert.equal(read().held,'')
 aim()
 step(75)
 assert.equal(read().spar.phase,'fight')
 assert.ok(read().hp<180)
 press('guard');step(15);release()
 press('jump');step(3);press('punch')
 for(let i=0;i<60&&read().spar.phase==='fight';i++){
  aim();press('punch');step(4)
 }
 assert.equal(read().spar.phase,'won')
 assert.equal(get('drillCoachHP').textContent,'0')
 wait('drillName','튜토리얼 완료')
 assert.ok(get('drillDuel').hidden)
 step(40)
 end()
})
test('Skipping a drill removes the practice controls and returns only once',t=>{
 const {send,get,end}=setup(t,false)
 send(get('skipDrill'),'click')
 send(get('skipDrill'),'click')
 end()
})

test('The decline choice persists even without entering the tutorial',t=>{
 const old=globalThis.localStorage
 globalThis.localStorage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
 t.after(()=>{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old})
 localStorage.setItem('riftlings.training.v1','1')
 assert.equal(needsPractice(),true)
 rememberPractice()
 assert.equal(needsPractice(),false)
})
