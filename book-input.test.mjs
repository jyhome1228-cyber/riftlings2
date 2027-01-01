import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | book stays in the hand after a cover strike and can then be thrown',()=>{
 const {counter,state,step,byId,tap,hit,kick,use,until}=session(mobile)
 counter()
 const {p,kim}=state()
 state().lookDownAisle()
 p.pos.set(-1.55,0,3.48)
 step(4)
 for(let i=0;i<16&&!byId('tip').textContent.includes('다이어리');i++){
  if(mobile)byId('next').onpointerdown()
  else tap('KeyR')
  step()
 }
 use()
 const item=state().holding
 assert.equal(item?.label,'다이어리')
 step(27)
 assert.equal(byId('jab').textContent,'후려치기')
 assert.equal(byId('special').textContent,'던지기')
 if(mobile)assert.equal(byId('actionRow').dataset.state,'book')
 p.pos.set(0,0,5.41)
 kim.pos.set(0,0,4.5)
 kim.cd=4
 step(2)
 hit()
 assert.ok(p.swing?.book===item&&p.swing.target===kim)
 until(()=>p.swing?.done,12)
 assert.equal(kim.hp,97)
 assert.equal(state().holding,item)
 assert.ok(!item.live&&item.owner===p)
 assert.match(byId('hit').textContent,/후려치기/)
 kick()
 until(()=>!state().holding,28)
 assert.ok(!item.owner&&item.thrower===p&&!item.dropped)
 until(()=>kim.hp<97,24)
 assert.equal(kim.hp,79)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | a book reaches seated workers from behind and both sides, but not through a desk',()=>{
 const {state,step,byId,counter,use,hit,until}=session(mobile)
 counter()
 const {p,kim,npcs,lookDownAisle,blocks}=state()
 p.pos.set(-1.45,0,1.16)
 lookDownAisle(Math.PI)
 step(4)
 use()
 const item=state().holding
 assert.equal(item?.label,'책')
 step(24)
 kim.cd=6
 for(const [name,side] of [['오 팀장',0],['김 과장',1],['박 과장',-1],['임 주임',0]]){
  const k=npcs.find(o=>o.name===name)
  assert.ok(k.seatBlend)
  const hp=k.hp,yaw=side*Math.PI/2
  p.pos.copy(k.pos)
  p.pos.x-=Math.sin(yaw)*.93
  p.pos.z+=Math.cos(yaw)*.93
  lookDownAisle(yaw)
  step(1,22)
  assert.equal(byId('jab').textContent,'후려치기')
  hit()
  const s=p.swing
  assert.ok(s?.book===item&&s.target===k,name)
  // Put an obstruction in the lane after acquiring the last target.
  // Neither a direct hit, a graze nor a later sweep may bypass it.
  const blocked=name==='임 주임'
  if(blocked)blocks.push([k.pos.x,k.pos.z+.41,.295,.055])
  until(()=>s.done,12)
  assert.equal(hp-k.hp,blocked?0:23)
  if(!blocked){
   assert.ok(k.riseAt&&s.landed)
   assert.match(byId('hit').textContent,/책 후려치기/)
   assert.ok(p.haul.position.y<1.38,'cover should follow a seated head')
  }
  until(()=>!p.swing,24)
  assert.equal(hp-k.hp,blocked?0:23)
  assert.ok(state().holding===item&&item.owner===p)
 }
})
