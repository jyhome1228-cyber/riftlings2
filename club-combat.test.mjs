import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nextSwing,swings,swingVictims} from './club-combat.js'
test('Forehand into overhead, a direct guarded overhead and an independent backhand',()=>{
 assert.equal(nextSwing(false,false,null),'sweep')
 assert.equal(nextSwing(false,false,'sweep'),'overhead')
 assert.equal(nextSwing(false,false,'overhead'),'sweep')
 assert.equal(nextSwing(false,true,null),'overhead')
 assert.equal(nextSwing(true,true,'sweep'),'outward')
 assert.ok(swings.sweep.deflection*swings.outward.deflection<0)
 assert.ok(swings.overhead.damage>swings.sweep.damage)
})
test('Lateral swings can catch a group. The overhead stops at one central target.',()=>{
 for(const y of [0,Math.PI/2,-1.1]){
  const p={pos:{x:2,z:3},root:{rotation:{y}}}
  function target(x,z){return {pos:{x:2+x*Math.cos(y)+z*Math.sin(y),z:3-x*Math.sin(y)+z*Math.cos(y)},hp:100}}
  const c=target(.04,1.52),l=target(.78,1.1),r=target(-.9,1.05),blocked=target(0,1)
  const people=[l,c,r,blocked,target(0,-.61),target(0,2.34),{...target(0,1.21),down:1}]
  const clear=(a,b)=>b!==blocked.pos
  assert.deepEqual(swingVictims(p,people,'overhead',clear),[c])
  for(const style of ['sweep','outward'])assert.deepEqual(new Set(swingVictims(p,people,style,clear)),new Set([c,l,r]))
 }
})
