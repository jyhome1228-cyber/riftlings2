import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {collarHold,collarTarget} from './collar.js'

function dummy(x,z,props={}){
 const root=new Group()
 root.position.set(x,0,z)
 return {root,pos:root.position,hp:100,...props}
}

test('A collar grip is limited to the visible standing adult in front, clear of furniture',()=>{
 const p=dummy(0,0),person=dummy(0,-.71)
 const choose=(roles,blocks=[],visible=true,priority=false)=>collarTarget(p,roles,0,blocks,()=>visible,priority)
 assert.equal(choose([person]),person)
 assert.equal(choose([person],[],false),null)
 assert.equal(choose([person],[[0,-.31,.24,.22]]),null)
 assert.equal(choose([person],[],true,true),null)
 const near=dummy(.1,-.57)
 assert.equal(choose([person,near],[],true,true),near)
 assert.equal(choose([dummy(-.51,-.12),dummy(0,.51),dummy(.62,-.18),dummy(0,-.88)]),null)
 for(const flags of [{role:'clean'},{role:'date'},{role:'seat'},{seatBlend:.34},{riseAt:.21},{down:1.5},
   {hp:0},{gun:{}},{flight:{}},{swing:{airborne:true}},{holding:{}}]){
  assert.equal(choose([dummy(0,-.58,flags)]),null)
 }
})

test('A blocked approach or a newly shut door aborts the grip without lifting anyone',()=>{
 const p=dummy(0,0),k=dummy(0,-.807)
 const c=collarHold(p)
 for(const visible of [true,false]){
  c.start(k)
  for(let i=0;i<50;i++)c.step(1/60,()=>{},()=>visible,()=>assert.fail('cannot reach through obstruction'))
  assert.equal(c.target,null)
  assert.equal(k.pos.z,-.807)
 }
})

test('Contact provokes once. Interruption blends out before pursuit resumes',()=>{
 const p=dummy(0,0),k=dummy(0,-.621)
 const c=collarHold(p)
 let reactions=0
 const advance=()=>c.step(1/60,()=>{},()=>true,()=>reactions++)
 c.start(k)
 for(let i=0;i<44;i++)advance()
 assert.equal(reactions,1)
 c.release()
 assert.ok(c.releasing)
 for(let i=0;i<10;i++)advance()
 assert.equal(c.target,k)
 for(let i=0;i<20;i++)advance()
 assert.equal(c.target,null)
 assert.equal(reactions,1)
 assert.ok(k.cd>.42)
})
