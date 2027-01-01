import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,Scene,PlaneGeometry} from 'three'
import {contactEffects} from './contact-fx.js'
import {practice,needsPractice,rememberPractice} from './practice.js'
import {actor} from './combat-rig.mjs'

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
 const el=()=>Object.assign(new EventTarget(),{children:[],dataset:{},classList:{add(){},remove(){}},setPointerCapture(){},closest(){return null}})
 const nodes={},get=id=>nodes[id]??=el()
 const buttons={guard:'2',punch:'03',jump:'1',kick:'1',cup:'4',drink:'5',pick:'6',throw:'7',lift:'8',toss:'9'}
 for(const [act,steps] of Object.entries(buttons)){
  get(act).dataset={act,steps}
  get('drillButtons').children.push(get(act))
 }
 get('drillMeter').children=Array.from({length:10},el)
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
 practice({root:{...get('boot'),querySelector:q=>get(q.slice(1))},actor:make,contacts,cupModel:new Group(),
  renderer:{render(s,c){s.updateMatrixWorld();camera=c}},touch,reduceMotion:{matches:false},done:()=>completed++})
 function step(n=1){for(let j=0;j<n;j++)tick?.(now+=40)}
 const send=(dest,evt,props={})=>dest.dispatchEvent(Object.assign(new Event(evt),props))
 function press(act){
  if(touch){
   assert.equal(get(act).hidden,false,act)
   send(get(act),'pointerdown',{pointerId:act})
  }else if(['guard','punch','kick','throw','toss'].includes(act))send(get('training'),'mousedown',{button:['guard','throw'].includes(act)?2:0})
  else send(window,'keydown',{code:{jump:'Space',cup:'KeyE',drink:'KeyE',pick:'KeyE',lift:'KeyF'}[act]})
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
 return {get,step,press,release,wait,send,end,camera,player:cast[0]}
}

for(const touch of [false,true])test((touch?'Touch':'Mouse')+' training covers every move and restores the office',t=>{
 const {press,step,wait,release,end,player,camera,get,send}=setup(t,touch)
 assert.equal(needsPractice(),false)
 assert.equal(camera.fov,58)
 assert.ok(camera.position.z>player.pos.z+2.5)
 assert.equal(get('drillCount').textContent,'01 / 10')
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
 wait('drillName','커피 집기')
 assert.equal(player.hp,155)
 assert.equal(get('drillKey').textContent,touch?'커피 집기':'E')
 press('cup')
 send(window,'keydown',{code:'KeyE',repeat:true})
 wait('drillName','커피 마시기')
 assert.equal(get('drillKey').textContent,touch?'커피 마시기':'E 한 번 더')
 if(!touch)step(48)
 assert.equal(player.hp,155)
 assert.equal(get('drillName').textContent,'커피 마시기')
 press('drink')
 wait('drillName','방망이 집기')
 assert.equal(player.hp,180)
 press('pick')
 wait('drillName','방망이 던지기')
 press('throw')
 wait('drillName','물건 집기')
 press('lift')
 wait('drillName','물건 던지기')
 if(!touch){
  press('throw')
  step(20)
  assert.equal(get('drillCount').textContent,'10 / 10')
 }
 press('toss')
 wait('drillName','튜토리얼 완료')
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
