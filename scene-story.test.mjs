import test from 'node:test'
import assert from 'node:assert/strict'
import {opening,officeEscalation} from './scene-story.js'
test('Message, approach, single impact, two seconds of stun, separate reflection, then counter',()=>{
 const a=opening()
 assert.equal(a.phase,'thought')
 assert.equal(a.step(.73,false),'notify')
 assert.equal(a.phase,'message')
 assert.equal(a.step(10,false),undefined)
 assert.equal(a.step(.01,true),'complain')
 assert.equal(a.step(1.32,true),undefined)
 assert.equal(a.step(1.01,true),'scold')
 assert.equal(a.step(2.75,true),undefined)
 assert.equal(a.step(.05,true),'hit')
 assert.equal(a.step(.2,true),undefined)
 a.struck()
 assert.equal(a.phase,'stung')
 assert.ok(a.locked&&!a.fight())
 a.step(1.99,true);assert.equal(a.phase,'stung')
 assert.equal(a.step(.02,true),'think')
 assert.equal(a.phase,'reflection')
 assert.ok(a.locked)
 a.step(3.01,true);assert.equal(a.phase,'reflection')
 assert.equal(a.step(.05,true),'tutorial')
 assert.equal(a.phase,'counter')
 assert.ok(!a.locked&&a.fight()&&!a.fight())
})
for(const moment of ['message','confront','scold','strike','stung','reflection']){
 test('Skip '+moment+' waits for a single live impact and unlocks the counter',()=>{
  const a=opening()
  assert.equal(a.skip(),false)
  a.notify()
  let hits=0,stuns=0,tutorials=0,used=false
  function request(){
   assert.ok(a.skip())
   assert.ok(!a.skip()&&!a.skippable)
   used=true
  }
  if(moment==='message')request()
  a.step(4,false)
  assert.equal(a.phase,'message')
  assert.equal(a.step(.01,true),'complain')
  for(let n=0;n<340&&a.phase!=='counter';n++){
   if(!used&&a.phase===moment)request()
   const action=a.step(.033,true)
   if(action==='scold'){
    assert.equal(used,false)
    if(moment==='scold')request()
   }
   if(action==='hit')hits++
   if(a.phase==='strike'){
    assert.ok(a.locked)
    if(a.time>.35){a.struck();stuns++}
   }
   if(action==='tutorial')tutorials++
  }
  assert.ok(used)
  assert.deepEqual([hits,stuns,tutorials],[1,1,1])
  assert.equal(a.phase,'counter')
  assert.ok(!a.locked&&!a.skip()&&a.fight()&&!a.skip())
 })
}
function staff(){
 return [{golf:true},{seat:{},responder:true},{seat:{},responder:true},{seat:{},responder:true},{seat:{},responder:true},{seat:{}},{seat:{}},{}].map((o,i)=>({...o,record:{z:i===7?-10:1},home:1,hp:100,seatBlend:!!o.seat,count:0}))
}
test('Wave progression waits for defeated actors and cannot reactivate or duplicate a wave',()=>{
 const a=officeEscalation(),people=staff()
 assert.ok(a.start(people,0)&&!a.start(people,1))
 assert.equal(a.stage,1)
 assert.equal(people.filter(o=>o.join).length,2)
 assert.equal(a.group(people[0]),1)
 a.step(people,20);assert.equal(a.stage,1)
 people.slice(0,3).forEach(o=>o.hp=0)
 people[0].flight={}
 a.step(people,25)
 assert.equal(a.stage,1)
 people[0].flight=null
 a.step(people,26);assert.equal(a.stage,1)
 assert.ok(a.step(people,26.7))
 assert.equal(a.stage,2)
 assert.equal(people.filter(o=>o.waveCoffee==='seek').length,1)
 assert.equal(people.filter(o=>o.join).length,4)
 assert.ok(!people[7].count)
 people.slice(3,5).forEach(o=>o.hp=0)
 a.step(people,30);a.step(people,32.5)
 assert.equal(a.stage,3);assert.ok(!people[7].count)
 people.slice(5,7).forEach(o=>o.hp=0)
 a.step(people,35);a.step(people,36)
 assert.equal(a.stage,4);assert.ok(people[7].join)
 assert.equal(a.step(people,100),false)
})
