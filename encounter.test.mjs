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
test('Building security responds once per witnessed fight and resets after leaving',()=>{
 const e=lobbyEncounter(),guards=[{hp:0},{hp:75}]
 assert.equal(e.alert({},guards,{},()=>false),false)
 assert.equal(e.alert({},guards,{},()=>true),true)
 assert.equal(e.active,true)
 assert.equal(e.alert({},guards,{},()=>true),false)
 e.leave()
 assert.equal(e.active,false)
 assert.equal(e.alert(guards[1],guards,{},()=>false),true)
 e.leave()
 guards[1].hp=0
 assert.equal(e.alert({},guards,{},()=>true),false)
})
