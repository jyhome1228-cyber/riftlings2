import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {approachPlan} from './approach.js'
test('Multiple pursuing actors receive distinct sides and keep those slots across a small movement',()=>{
 const player={pos:new Vector3()},actors=Array.from({length:5},(_,i)=>({i,hp:100,count:1,pos:new Vector3((i-2)*.13,0,3+i*.47)}))
 const plan=approachPlan(),free=()=>true
 plan.update(player,actors,0,free)
 const original=actors.map(o=>plan.slots().get(o).i)
 assert.equal(new Set(original).size,5)
 const spots=actors.map(o=>plan.target(o,player,free))
 assert.ok(spots.some(v=>v.x<-1)&&spots.some(v=>v.x>1))
 player.pos.x=.14;plan.update(player,actors,.12,free)
 assert.deepEqual(actors.map(o=>plan.slots().get(o).i),original)
 assert.equal(plan.target(actors[0],player,()=>false),null)
 // In a single file hallway only valid slots are reserved; others can
 // take the standard navigation route instead of walking through walls.
 plan.update(player,actors,1,(x,z)=>Math.abs(x)<.35)
 assert.ok(plan.slots().size<=4)
})
