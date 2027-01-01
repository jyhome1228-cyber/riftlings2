import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

// Match the capture routes from the actual 3F spawn, including the club
// beside Kim. Neither character nor any damage/flight state is repositioned.
for(const mobile of [false,true])test(mobile?'Touch grip and throw against an intact window':'E and right click throw Kim through one desk',()=>{
 const {step,state,walk,stop,key,up,tap,use,kick,until,byId}=session(mobile,false,true)
 const {story,collar,kim,tables,windows}=state()
 use();step(9,165);walk(true)
 for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
 stop()
 assert.equal(story.phase,'confront')
 if(mobile)byId('skipKim').click()
 else tap('Enter')
 for(let i=0;i<7&&story.phase!=='counter';i++)step(1,66)
 assert.equal(story.phase,'counter')
 if(mobile){
  // The joystick is centred at (77,333) in the test renderer.
  byId('stick').onpointerdown({pointerId:2,clientX:116,clientY:333})
  step(1,164);stop();walk(true);step(1,63);stop()
  step(17,1000/24)
 }else{
  key('KeyA');walk(true);step(2,180);step(1,52);stop();up('KeyA')
  key('ArrowRight');step(4,180);step(1,74);up('ArrowRight')
  walk(true);step(1,180);step(1,66);stop()
 }
 if(mobile){
  byId('view').onpointerdown({timeStamp:100})
  byId('view').onclick({timeStamp:710})
 }else tap('KeyB')
 step(1,42)
 assert.ok(state().cinema)
 assert.equal(state().action,'grab')
 use()
 step(7,1000/24)
 assert.ok(collar.target===kim&&collar.phase==='lift')
 assert.ok(kim.root.visible,'Kim visible while lifting')
 step(9,1000/24)
 assert.equal(collar.phase,'hold')
 kick() // Right mouse or the touch special button, now labelled 던지기.
 assert.equal(collar.phase,'throw')
 step(5,1000/24)
 assert.ok(collar.latched&&!kim.flight&&kim.hp===120)
 assert.ok(kim.root.visible,'Kim visible while throwing')
 until(()=>kim.flight?.cast,16)
 assert.ok(!collar.target&&collar.phase==='recover')
 assert.ok(kim.root.visible,'Kim visible when released')
 assert.equal(kim.hp,90)
 assert.ok(windows.every(w=>!w.broken)&&tables.desks.every(d=>!d.collapsed))
 until(()=>kim.tumble===(mobile?'glass':'desk'),20)
 assert.ok(kim.root.visible,'Kim visible at impact')
 if(mobile)assert.ok(kim.flight.z<0)
 else assert.ok(kim.flight.deskImpact.wound.cast)
 until(()=>!kim.flight&&collar.phase==='idle',40)
 assert.equal(windows.filter(w=>w.broken).length,mobile?1:0)
 assert.equal(tables.desks.filter(d=>d.collapsed).length,mobile?0:1)
 assert.ok(kim.down&&!kim.windowFlight&&kim.hp===90)
})
