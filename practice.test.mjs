import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,Scene,PlaneGeometry} from 'three'
import {contactEffects} from './contact-fx.js'
import {practice,needsPractice} from './practice.js'
import {actor} from './combat-rig.mjs'

function setup(t,touch){
 const canvas=new Proxy({getImageData:()=>({data:[]}),createLinearGradient:()=>canvas,createRadialGradient:()=>canvas},{get:(o,k)=>o[k]||(()=>{})})
 const globals={document:{createElement:()=>({getContext:()=>canvas})},innerWidth:1024,innerHeight:576,
  window:new EventTarget(),localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v}},
  requestAnimationFrame:f=>{tick=f},cancelAnimationFrame:()=>{tick=null}}
 let tick,now=0,completed=0
 for(const [k,v] of Object.entries(globals)){
  const old=globalThis[k]
  globalThis[k]=v;t.after(()=>{if(old===undefined)delete globalThis[k];else globalThis[k]=old})
 }
 const el=()=>Object.assign(new EventTarget(),{children:[],dataset:{},classList:{add(){},remove(){}},setPointerCapture(){},closest(){return null}})
 const nodes={},get=id=>nodes[id]??=el()
 const buttons={guard:'23',punch:'03',kick:'1',drink:'4',pick:'5',throw:'6'}
 for(const [act,steps] of Object.entries(buttons)){
  get(act).dataset={act,steps}
  get('drillButtons').children.push(get(act))
 }
 get('drillMeter').children=Array.from({length:7},el)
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
  renderer:{render(s){s.updateMatrixWorld()}},touch,reduceMotion:{matches:false},done:()=>completed++})
 function step(n=1){for(let j=0;j<n;j++)tick?.(now+=40)}
 const send=(dest,evt,props={})=>dest.dispatchEvent(Object.assign(new Event(evt),props))
 function press(act){
  if(touch){
   assert.equal(get(act).hidden,false,act)
   send(get(act),'pointerdown',{pointerId:act})
  }else if(['guard','punch','throw'].includes(act))send(get('training'),'mousedown',{button:act==='punch'?0:2})
  else send(window,'keydown',{code:{kick:'KeyK',drink:'KeyH',pick:'KeyE'}[act]})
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
 return {get,step,press,release,wait,send,end,player:cast[0]}
}

for(const touch of [false,true])test((touch?'Touch':'Mouse')+' training covers every move and restores the office',t=>{
 const {press,step,wait,release,end,player}=setup(t,touch)
 press('punch')
 wait('drillName','발차기')
 press('kick')
 wait('drillName','가드')
 press('guard')
 wait('drillCue','가드 성공')
 release()
 wait('drillName','카운터펀치')
 // An early held guard cannot auto-complete the timing lesson.
 press('guard')
 wait('drillCue','조금 빨랐어요. 가드를 풀고 다시!')
 release()
 wait('drillCue','지금 가드!')
 press('guard')
 wait('drillCue',touch?'지금 훅!':'지금 좌클릭!')
 press('punch')
 release()
 wait('drillName','커피 마시기')
 assert.equal(player.hp,155)
 press('drink')
 wait('drillName','방망이 집기')
 assert.equal(player.hp,180)
 press('pick')
 wait('drillName','방망이 던지기')
 press('throw')
 wait('drillName','연습 완료')
 step(40)
 end()
})
test('Skipping a drill removes the practice controls and returns only once',t=>{
 const {send,get,end}=setup(t,false)
 send(get('skipDrill'),'click')
 send(get('skipDrill'),'click')
 end()
})
