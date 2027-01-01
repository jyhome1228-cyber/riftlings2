import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

const right={pointerType:'mouse',pointerId:1,clientX:400,clientY:250,button:2}

function ready(){
 const run=session(false,false,true)
 const {state,step,use,walk,stop,tap}=run
 const {story}=state()
 use();step(9,165);walk(true)
 for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
 stop();tap('Enter')
 for(let i=0;i<7&&story.phase!=='counter';i++)step(1,66)
 assert.equal(story.phase,'counter')
 return run
}
test('Mouse guard catches a timed counter, chips subsequent hits, then releases into a punch',()=>{
 const {state,step,hit,byId}=ready()
 const {p,kim,canvas,damage}=state()
 const incoming=()=>{
  kim.swing={type:'오른훅',side:-1,target:p,power:11}
  damage(kim,p,'오른훅')
  kim.swing=null
 }
 canvas.onpointerdown(right)
 assert.ok(state().guarded&&!p.swing)
 step(4)
 assert.ok(p.block>.8)
 assert.equal(byId('playerMeter').dataset.guard,'on')
 incoming()
 assert.equal(p.hp,180)
 assert.match(byId('hit').textContent,/정확한 가드/)
 assert.ok(kim.openUntil>state().elapsed)
 step(10)
 incoming()
 assert.equal(p.hp,179)
 assert.match(byId('hit').textContent,/가드  −1/)
 canvas.onpointerup(right)
 assert.ok(!state().guarded&&!p.swing)
 hit()
 assert.equal(p.swing.type,'오른훅')
})

test('A held right button guards while walking, survives mouse lock entry and releases on blur and cancel',()=>{
 const {state,step,key,up,walk,stop,pointerLock,dispatch,blur}=ready()
 const {p,canvas,lookDownAisle}=state()
 lookDownAisle()
 p.pos.set(0,0,5.6)
 key('ShiftLeft');walk(true);step(5)
 assert.ok(p.sprinting)
 canvas.onpointerdown(right)
 const yaw=state().yaw
 canvas.onpointermove({...right,clientX:425})
 assert.notEqual(yaw,state().yaw)
 pointerLock(true)
 canvas.onlostpointercapture(right)
 step(9)
 assert.ok(p.moving&&!p.sprinting&&p.block>.78&&!p.swing)
 canvas.onpointerup(right)
 step(2)
 assert.ok(!state().guarded&&p.sprinting&&!p.swing)
 stop();up('ShiftLeft')
 canvas.onpointerdown(right)
 key('KeyQ');up('KeyQ')
 assert.ok(state().guarded)
 dispatch('mouseup',{button:2})
 assert.ok(!state().guarded)
 canvas.onpointerdown(right)
 pointerLock(false)
 assert.ok(!state().guarded&&!p.swing)
 canvas.onpointerdown(right)
 canvas.onpointercancel(right)
 assert.ok(!state().guarded&&!p.swing)
 canvas.onpointerdown(right)
 blur()
 assert.ok(!state().guarded&&!p.swing)
})

for(const sprint of [false,true])test((sprint?'Sprint':'Stationary')+' jump with left click chains one flying foot, hook and K finisher',()=>{
 const {state,step,key,up,tap,jump,hit,walk,stop,until,pointerLock}=ready()
 const {p,kim,lookDownAisle}=state()
 lookDownAisle()
 p.pos.set(0,0,5.83);kim.pos.set(0,0,3.48)
 kim.cd=5
 if(sprint){
  pointerLock(true)
  key('ShiftLeft');walk(true);step(3)
 }
 jump();step(2);hit()
 stop();up('ShiftLeft')
 assert.ok(p.swing?.flyingSide&&p.swing.airborne&&!p.swing.dive)
 assert.equal(p.swing.target,kim)
 until(()=>p.swing?.done,15)
 assert.equal(kim.hp,88)
 hit()
 until(()=>p.swing?.linked&&p.swing.done,26)
 assert.equal(kim.hp,72)
 tap('KeyK')
 until(()=>p.swing?.dive&&p.swing.done,30)
 assert.equal(kim.hp,32)
})
