import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' rear slap hits seated and standing workers once via the secondary attack',()=>{
 const {state,byId,step,walk,stop,use,tap,kick}=session(mobile)
 const {p,story,npcs,lookDownAisle}=state()
 use();step(9,165);walk(true)
 for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
 stop()
 if(mobile)byId('skipKim').click()
 else tap('Enter')
 for(let i=0;i<7&&story.phase!=='counter';i++)step(1,66)
 assert.equal(story.phase,'counter')
 for(const seated of [true,false]){
  const k=seated?npcs.find(o=>o.seatBlend&&o.name==='임 주임'):npcs.find(o=>o.name==='유 인턴')
  assert.ok(k)
  const hp=k.hp,angle=k.root.rotation.y
  p.pos.copy(k.pos);p.pos.x-=Math.sin(angle)*.93;p.pos.z-=Math.cos(angle)*.93
  lookDownAisle(Math.PI-angle)
  step(1,22)
  const prompt=byId(mobile?'special':'tip').textContent
  kick()
  assert.ok(p.swing?.hardSlap,'secondary attack selected '+p.swing?.type+' for '+k.name+' from '+prompt)
  assert.ok(p.swing.target===k)
  for(let i=0;i<14&&hp===k.hp;i++)step(1,33)
  assert.equal(hp-k.hp,38,k.name+' at '+p.pos.distanceTo(k.pos)+' m')
  assert.equal(k.react,'뒤통수')
  assert.ok(seated?k.riseAt:k.down)
  assert.match(byId('hit').textContent,/뒤통수 강타/)
  for(let i=0;i<9&&p.swing;i++)step(1,88)
  assert.equal(hp-k.hp,38)
  assert.match(prompt,/뒤통수/)
 }
})
