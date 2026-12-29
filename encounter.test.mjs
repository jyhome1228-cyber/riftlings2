import test from 'node:test'
import assert from 'node:assert/strict'
import {lobbyEncounter,provoke} from './encounter.js'
test('speech precedes a counter, a second hit cannot reset the delay',()=>{
 const o={count:1,i:2}
 provoke(o,4,()=> 'first')
 assert.ok(o.quietUntil>5.25)
 const deadline=o.quietUntil
 o.count++
 provoke(o,4.8,()=> 'another')
 assert.equal(o.msg,'first')
 assert.equal(o.quietUntil,deadline)
 provoke(o,6,()=> 'again')
 assert.equal(o.msg,'again')
})
test('a witnessed fight prompts only after finding the hidden sidearm, guards react to a draw',()=>{
 const e=lobbyEncounter(),guards=[{hp:0},{hp:75}]
 assert.equal(e.toggle(0),false)
 assert.equal(e.alert({},guards,{},()=>false,1),false)
 assert.equal(e.alert({},guards,{},()=>true,2),true)
 assert.equal(e.offer(2),false)
 assert.equal(e.toggle(2),false)
 assert.equal(e.armed(500),false)
 e.leave();e.find()
 assert.equal(e.toggle(3),false)
 assert.equal(e.alert({},guards,{},()=>true,4),true)
 assert.equal(e.offer(4),true)
 e.decline()
 assert.equal(e.offer(4.1),false)
 assert.equal(e.armed(100),false)
 assert.equal(e.toggle(5),true)
 assert.equal(e.drawn,true)
 assert.equal(e.armed(5.5),false)
 assert.equal(e.armed(6),true)
 e.toggle(7);assert.equal(e.armed(7),true)
 e.leave()
 assert.equal(e.found,true);assert.equal(e.active,false)
 assert.equal(e.drawn,false);assert.equal(e.armed(20),false)
})
