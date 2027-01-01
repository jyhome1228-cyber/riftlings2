import test from 'node:test'
import assert from 'node:assert/strict'
import {launch,advanceFlight} from './impulse.js'
import {strikeFeedback} from './impact.js'
import {session} from './tower-session.mjs'

test('A finishing throw reaches the desk before the ragdoll takes over',()=>{
 const {state,counter,until,step,byId}=session(false,false,true)
 counter()
 const {p,kim,tables,damage,blocks,windows}=state()
 const desk=tables.desks.find(d=>d.x===-4.25&&d.z===5.55)
 const start=kim.pos.clone()
 p.root.rotation.y=Math.atan2(desk.x-start.x,desk.z-start.z)
 kim.hp=30
 damage(p,kim,'메치기')
 assert.equal(kim.hp,0)
 assert.ok(kim.flight?.cast&&kim.tumble==='cast')
 step(2)
 assert.ok(kim.pos.distanceTo(start)>.38&&desk.level===0)
 until(()=>kim.tumble==='desk',15)
 const contact=kim.pos.clone()
 assert.ok(contact.distanceTo(start)>1.2&&desk.wound.cast)
 assert.equal(desk.level,2)
 assert.equal(kim.flight.deskImpact,desk)
 assert.match(byId('hit').textContent,/책상 파손/)
 until(()=>desk.collapsed&&!kim.flight,40)
 assert.ok(contact.x-kim.pos.x>.5)
 assert.ok(desk.fragments.visible&&!blocks.includes(desk.rect))
 assert.ok(windows.every(w=>!w.broken))
 assert.equal(tables.desks.filter(d=>d.level===2).length,1)
 // Keep the solver from kicking the defeated actor back up through a falling desk.
 for(let i=0;i<15;i++){step();assert.ok(kim.body.position.y<.56)}
})

test('Slams and throws contact the floor exactly once, even when horizontal travel stops early',()=>{
 for(const [mode,duration,distance] of [['내동댕이',.23,.91],['메치기',.42,3.28]]){
  for(const blocked of [true,false])for(const dt of [1/24,1/60,1/120]){
   const o={pos:{x:0,z:0}}
   const f=launch(o,mode,0)
   const hits=[]
   let t=0
   const rules={
    glassAt(){},
    move(o,dx,dz){if(!blocked)o.pos.z+=dz},
    land(){hits.push(t)}
   }
   assert.ok(f.cast&&!f.kick)
   for(;t<1;){
    t+=dt
    advanceFlight(o,dt,rules)
   }
   assert.equal(hits.length,1)
   assert.ok(hits[0]>=duration-1e-6&&hits[0]<duration+dt+1e-6)
   assert.ok(Math.abs(o.pos.z-(blocked?0:distance))<1e-5)
  }
 }
 assert.ok(!launch({},'던지기',0,true).cast)
})

test('Desk, glass and slam have distinct contact pauses and preserve the normal punch response',()=>{
 const grab={cast:true,finisher:true,collision:true}
 const floor=strikeFeedback(null,'내동댕이',grab)
 const desk=strikeFeedback(null,'책상',grab)
 const pane=strikeFeedback(null,'유리',grab)
 const hook=strikeFeedback(null,'오른훅')
 assert.deepEqual([floor.kind,desk.kind,pane.kind,hook.kind],['floor','crash','glass','hook'])
 assert.ok(floor.stop>desk.stop&&desk.stop>pane.stop&&pane.stop>hook.stop)
 assert.ok(desk.stop>strikeFeedback(null,'책상',{collision:true,finisher:true}).stop)
})
