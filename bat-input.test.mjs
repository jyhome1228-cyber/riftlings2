import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | pick up, swing, throw and retrieve the same baseball bat',()=>{
 const {state,step,until,byId,use,walk,stop,tap,hit,kick}=session(mobile,false,true)
 const {p,kim,story,rack,lookDownAisle}=state()
 // Keep the live introduction and its release of the equipment lock.
 use();step(9,165);walk(true)
 for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
 stop()
 if(mobile)byId('skipKim').click()
 else tap('Enter')
 until(()=>story.phase==='counter',18)
 function collect(){
  if(!mobile)return tap('KeyU')
  step()
  if(state().action==='club')return use()
  if(!byId('weaponAction').hidden)return byId('weaponAction').onpointerdown()
  assert.ok(!byId('quickItem').hidden)
  assert.match(byId('extraLabel').textContent,/야구 방망이/)
  byId('quickItem').onpointerdown()
 }
 // The iron is nearby. Pick the marked handle, then throw down the aisle
 // with the boss beyond the maximum reach of the left-button swing.
 p.pos.set(-.82,0,5.95);kim.pos.set(0,0,-1.1)
 const bat=rack.closest(p.pos,()=>true).node
 assert.equal(bat.userData.profile,'baseball')
 collect()
 assert.ok(p.club===bat)
 p.pos.set(0,0,3.4)
 lookDownAisle();step(3)
 assert.equal(byId('special').textContent,'던지기')
 const hp=kim.hp
 hit()
 assert.equal(p.swing?.style,'sweep')
 assert.ok(p.swing.weapon===bat)
 if(mobile){
  // The right command can also be buffered during the backswing.
  step(5);kick()
  assert.ok(p.swing.tossNext)
  until(()=>p.swing?.batThrow,40)
 }else{
  until(()=>!p.swing,40)
  kick()
 }
 assert.ok(p.swing?.batThrow)
 assert.ok(p.club===bat)
 assert.equal(kim.hp,hp)
 until(()=>!p.club,16)
 assert.ok(!p.swing&&!bat.userData.grounded)
 assert.equal(kim.hp,hp)
 until(()=>kim.hp<hp,22)
 assert.equal(kim.react,'던지기')
 assert.equal(kim.hp,hp-30)
 assert.equal(story.phase,'brawl')
 until(()=>bat.userData.grounded,44)
 assert.equal(kim.hp,hp-30)
 const spot=bat.localToWorld(p.pos.clone().set(0,-.5,0)).setY(0)
 assert.ok(rack.closest(spot,()=>true)?.node===bat)
 p.pos.copy(spot);collect()
 assert.ok(p.club===bat&&bat.parent===p.root&&!bat.userData.grounded)
})
