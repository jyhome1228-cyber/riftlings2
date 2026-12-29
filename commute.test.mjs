import test from 'node:test'
import assert from 'node:assert/strict'
import {commute,entrance,apartment} from './commute.js'

test('Both thresholds open continuously, reject a wall bypass and permit the way back',()=>{
 const trip=commute(),p={x:4,z:entrance+1.4}
 const tick=(seconds=.03)=>trip.animate(true,seconds,p)
 const open=()=>trip.valid(4,entrance)
 assert.ok(!open())
 tick(.05);assert.ok(!open())
 tick(.5);assert.ok(open())
 p.z=entrance-.05;tick(.6)
 assert.ok(open())
 assert.equal(trip.valid(5.06,entrance),false)
 p.z=entrance-3.41;tick(.51);assert.ok(!open())
 assert.ok(!trip.valid(6.4,-51))
 assert.ok(!trip.unlock(p))
 p.x=20;p.z=apartment+.74;tick()
 assert.ok(trip.atDoor(p)&&trip.unlock(p))
 tick(.05);assert.ok(!trip.valid(20,apartment))
 tick(.65);assert.ok(trip.valid(20,apartment))
 assert.ok(!trip.valid(21.4,apartment))
 assert.equal(trip.complete,false)
 p.z-=2;tick()
 assert.ok(trip.inside&&trip.welcome>4&&trip.complete)
 tick(6)
 for(const [x,z] of [[20,-62],[4,-62],[4,-44.3],[4,-40.5]]){
  const a=p.x,b=p.z
  for(let i=1;i<=300;i++){
   p.x=a+(x-a)*i/300;p.z=b+(z-b)*i/300;tick()
   assert.ok(trip.valid(p.x,p.z),'blocked at '+p.x+','+p.z)
  }
 }
 assert.ok(!trip.inside&&trip.complete&&trip.welcome===0)
})
