import test from 'node:test'
import assert from 'node:assert/strict'
import {gestures,advanceMove,inLane,evading} from './gestures.js'

test('Gestures consume pairs once and ignore stale, mixed or cancelled input',()=>{
 const g=gestures()
 assert.equal(g.double('kick',0),false)
 assert.equal(g.double('kick',325),false)
 assert.equal(g.double('kick',512),true)
 assert.equal(g.double('kick',560),false)
 assert.equal(g.double('forward',606),false)
 assert.equal(g.double('forward',910),true)
 assert.equal(g.double('KeyA',1000),false)
 assert.equal(g.double('KeyD',1030),false)
 g.clear()
 assert.equal(g.double('KeyD',1070),false)
})
test('Distance and lane coverage stay stable from 30 through 144 updates per second',()=>{
 for(const fps of [30,60,90,144]){
  for(const [length,duration] of [[3.25,.76],[1.28,.36]]){
   const move={t:0,length,duration},start={x:0,z:0},touched=new Set()
   while(move.t<1){
    const step=advanceMove(move,1/fps)
    for(const [i,[x,z]] of [[.55,-.2],[0,-.8],[-.57,-1.5],[0,-3.21],[.8,-1],[0,.35],[0,-4.12]].entries()){
     if(inLane(start,{x,z},0,-1,step))touched.add(i)
    }
    start.z-=step
   }
   assert.ok(Math.abs(start.z+length)<1e-8)
   assert.deepEqual([...touched],length>2?[0,1,2,3]:[0,1,2])
  }
 }
})
test('Evasion protects the middle of a move from melee only',()=>{
 for(const key of ['roll','dodge']){
  const p={[key]:{t:0}}
  assert.ok(!evading(p,'오른훅'))
  p[key].t=.4
  assert.ok(evading(p,'니킥'))
  assert.ok(!evading(p,'사격'))
  assert.ok(!evading(p,'던지기'))
  p[key].t=.81
  assert.ok(!evading(p,'왼훅'))
 }
})
