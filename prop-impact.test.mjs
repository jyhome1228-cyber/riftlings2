import test from 'node:test'
import assert from 'node:assert/strict'
import {launch,propImpulse,advanceFlight,rebound,spillOver} from './impulse.js'

test('A chair and a monitor follow the incoming bearing at every display rate and land once',()=>{
 for(const [kind,range] of [['chair',3.9],['monitor',3.38]])for(const hz of [15,24,60,120]){
  const o={pos:{x:0,z:0}},angle=kind==='chair'?-.76:.94
  const f=propImpulse(launch(o,'던지기',angle,true),kind)
  assert.equal(f.tool,kind)
  assert.equal(f.stroke,'projectile')
  assert.ok(f.lift>.12)
  let count=0
  const rules={glassAt(){},move(o,x,z){o.pos.x+=x;o.pos.z+=z},land(){count++}}
  for(let i=0;i<hz;i++)advanceFlight(o,1/hz,rules)
  assert.ok(Math.abs(o.pos.x-Math.sin(angle)*range)<1e-6)
  assert.ok(Math.abs(o.pos.z-Math.cos(angle)*range)<1e-6)
  assert.equal(count,1)
 }
 const laptop=launch({},'던지기',0,true)
 assert.deepEqual(propImpulse(laptop,'laptop'),launch({},'던지기',0,true))
})

test('A secondary collision cuts the flight short, then the victim slides or rebounds only once',()=>{
 for(const tool of ['chair','monitor'])for(const surface of ['glass','desk'])for(const hz of [15,24,60,120]){
  const o={pos:{x:0,z:5.44}}
  const f=propImpulse(launch(o,'던지기',.109,true),tool)
  let strikes=0,landings=0
  const rules={
   glassAt(pos,x,z,d){if(surface==='glass'&&pos.z+z*d>7.97)return {pane:{exterior:true}}},
   atSill(pos){return pos.z>6.8},
   crash(o,hit,f){strikes++;rebound(f,'glass',0,-1);return true},
   move(o,x,z){
    if(surface==='desk'&&!f.deskImpact&&o.pos.z+z>7.16){
     strikes++;spillOver(f,{});return true
    }
    o.pos.x+=x;o.pos.z+=z
   },
   land(){landings++}
  }
  for(let i=0;i<hz;i++)advanceFlight(o,1/hz,rules)
  assert.equal(strikes,1)
  assert.equal(landings,1)
  if(surface==='glass')assert.ok(f.surface==='glass'&&o.pos.z<6.74&&o.pos.z>6.56)
  else assert.ok(f.deskImpact&&o.pos.z>7.88&&o.pos.z<8.65)
 }
})
