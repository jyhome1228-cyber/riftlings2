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
