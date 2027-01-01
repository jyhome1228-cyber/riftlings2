import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

test('A single hook drives Kim over a workstation, with contact before collapse',()=>{
 const {state,key,up,step,until,counter,hit}=session(false,false,true)
 counter()
 const {kim,tables,blocks}=state()
 const desk=tables.desks.find(d=>d.x===-4.25&&d.z===5.55)
 // Walk around the window side of Kim. No actor or camera overrides.
 for(const [code,n] of [['KeyA',6],['KeyW',8],['ArrowRight',24]]){
  key(code);step(n);up(code)
 }
 step(3)
 const start=kim.pos.clone(),hp=kim.hp
 hit()
 until(()=>kim.hp<hp,18)
 assert.equal(hp-kim.hp,16)
 assert.equal(desk.level,0)
 assert.ok(!kim.down)
 until(()=>kim.pos.distanceTo(start)>.85,12)
 assert.equal(desk.level,0)
 until(()=>desk.level===2,12)
 const contact=kim.pos.clone()
 assert.ok(contact.distanceTo(start)>1.4)
 assert.ok(kim.flight?.deskImpact===desk)
 assert.equal(kim.tumble,'desk')
 assert.ok(!desk.collapsed&&blocks.includes(desk.rect))
 until(()=>desk.collapsed&&!kim.flight,32)
 assert.ok(contact.x-kim.pos.x>.5)
 assert.ok(!blocks.includes(desk.rect)&&!desk.collider.world)
 assert.ok(kim.down>0&&kim.body.position.y<.3)
 assert.equal(tables.desks.filter(d=>d.level===2).length,1)
 assert.equal(kim.hp,hp-16)
 until(()=>!kim.down,60)
 assert.ok(kim.body.position.y>.8)
})
