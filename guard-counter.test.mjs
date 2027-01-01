import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

const right={pointerType:'mouse',pointerId:1,clientX:400,clientY:250,button:2,buttons:2}

function spar(mobile=false){
 const run=session(mobile,false,true)
 const {state,step,use,walk,stop,tap,byId,dispatch}=run
 const {story}=state()
 use();step(9,165);walk(true)
 for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
 stop();tap('Enter')
 for(let i=0;i<7&&story.phase!=='counter';i++)step(1,66)
 assert.equal(story.phase,'counter')
 const {p,kim,lookDownAisle,canvas,damage}=state()
 lookDownAisle()
 p.pos.set(0,0,4.6);kim.pos.set(0,0,3.55)
 kim.cd=5
 step(2)
 // Meet face to face. Flanking Kim would turn K into a rear slap.
 kim.root.rotation.y=0
 const guard=byId('guard')
 function raise(){
  if(mobile)guard.onpointerdown({pointerId:7,currentTarget:guard})
  else canvas.onpointerdown(right)
  step(3)
  assert.ok(state().guarded)
 }
 function incoming(type='오른훅'){
  kim.swing={type,side:-1,target:p,power:11,leg:type==='발차기'}
  damage(kim,p,type)
  kim.swing=null
 }
 // A real mouse with RMB still pressed generates mousedown, not another
 // pointerdown. The guard finger also stays on the pad during a touch jab.
 function answer(){
  if(mobile)return run.hit()
  dispatch('mousedown',{target:canvas,button:0,buttons:3})
  dispatch('mouseup',{target:canvas,button:0,buttons:2})
 }
 return {...run,p,kim,raise,incoming,answer}
}

for(const mobile of [false,true])test((mobile?'Touch guard + jab':'RMB + LMB')+' immediately returns one 32 HP punch to the attacker',()=>{
 const {p,kim,byId,raise,incoming,answer,step,state,until,pointerLock}=spar(mobile)
 if(!mobile)pointerLock(true)
 raise()
 incoming(mobile?'발차기':'오른훅')
 assert.equal(p.hp,180)
 assert.match(byId('hit').textContent,/정확한 가드/)
 if(mobile){
  step(2)
  assert.equal(byId('jab').textContent,'반격')
 }
 answer()
 assert.ok(p.swing?.counter&&p.swing.target===kim)
 assert.ok(state().guarded)
 until(()=>p.swing?.done,14)
 assert.equal(kim.hp,88)
 assert.match(byId('hit').textContent,/카운터펀치.*32/)
 until(()=>!p.swing,15)
 step(4)
 assert.ok(p.block>.68&&state().guarded)
 assert.equal(kim.hp,88)
 answer()
 assert.ok(p.swing&&!p.swing.counter)
})

test('A held guard chips a single point and yields farther to kicks than punches, then stops',()=>{
 const {p,state,raise,incoming,step,byId,answer}=spar()
 raise();step(7)
 for(const [type,amount,remaining] of [['오른훅',.087,179],['발차기',.159,178]]){
  const start=p.pos.clone()
  incoming(type)
  assert.equal(p.hp,remaining)
  assert.match(byId('hit').textContent,/가드.*1/)
  step(3)
  assert.ok(p.guardImpact>0&&p.guardImpact<1)
  assert.ok(p.pos.z>start.z&&p.pos.z<start.z+amount)
  step(12)
  assert.equal(p.guardImpact,0)
  assert.ok(Math.abs(p.pos.z-start.z-amount)<.001)
  assert.ok(Math.abs(p.pos.x-start.x)<.001)
  assert.ok(state().guarded)
 }
 answer()
 assert.ok(p.swing&&!p.swing.counter)
})

test('A click after the return window expires starts an ordinary punch',()=>{
 const {p,state,raise,incoming,hit,until}=spar()
 raise()
 const at=state().elapsed
 incoming()
 state().canvas.onpointerup(right)
 assert.ok(!state().guarded)
 until(()=>state().elapsed-at>.65,30)
 assert.ok(p.hp===180&&!p.swing)
 hit()
 assert.ok(p.swing&&!p.swing.counter)
})

test('Blur discards a pending counter and stale mouse chords cannot fire it',()=>{
 const {p,raise,incoming,answer,blur,state,hit}=spar()
 raise();incoming()
 blur()
 assert.ok(!state().guarded)
 answer()
 assert.ok(!p.swing)
 hit()
 assert.ok(p.swing&&!p.swing.counter)
})

test('Choosing a kick consumes the opening and cannot queue a free extra counter',()=>{
 const {p,raise,incoming,state,kick,hit}=spar()
 raise();incoming()
 state().canvas.onpointerup(right)
 kick()
 assert.ok(p.swing?.leg&&!p.swing.counter)
 hit()
 assert.ok(p.swing?.leg&&!p.swing.counter)
})

test('A released guard still permits a short return, but a second blocked hit revokes it',()=>{
 const {p,state,raise,incoming,hit,step,byId}=spar()
 raise();incoming()
 state().canvas.onpointerup(right)
 step(7)
 assert.equal(byId('jab').textContent,'반격')
 raise();incoming()
 step(2)
 assert.equal(p.hp,180)
 assert.equal(byId('jab').textContent,'반격')
 incoming('발차기')
 assert.equal(p.hp,179)
 state().canvas.onpointerup(right)
 hit()
 assert.ok(p.swing&&!p.swing.counter)
})

for(const early of [true,false])test('A closed office door blocks the return '+(early?'during the wind-up':'before input'),()=>{
 const {p,kim,raise,incoming,answer,state,step}=spar()
 raise();incoming()
 if(early){answer();assert.ok(p.swing?.counter)}
 p.pos.set(-.63,0,-7.47)
 kim.pos.set(-.63,0,-8.54)
 assert.ok(!state().floors.clear(p.pos,kim.pos))
 if(!early){answer();assert.ok(!p.swing?.counter)}
 step(15)
 assert.equal(kim.hp,120)
 assert.ok(p.pos.z> -8)
})
