import {test} from 'node:test'
import assert from 'node:assert/strict'
import {launch,rushImpulse,advanceFlight,rebound,spillOver} from './impulse.js'

test('Run-up travel is frame independent. A desk catches the body once, an exterior window sends it back inside',()=>{
 for(const fps of [15,24,60,120])for(const kind of ['sprintPunch','dropkick'])for(const target of ['desk','glass',null]){
  const boots=kind==='dropkick',o={pos:{x:0,z:0}}
  const f=rushImpulse(launch(o,boots?'발차기':'오른훅',0),kind)
  let lands=0,hits=0
  const rules={
   move({pos},dx,dz){
    if(target==='desk'&&!f.deskImpact&&pos.z+dz>=1.6){
     hits++
     spillOver(f,{})
     return true
    }
    pos.z+=dz
   },
   glassAt(pos,x,z,d){
    if(target==='glass'&&pos.z+d>=1.935)return {pane:{exterior:true}}
   },
   crash(){
    hits++
    rebound(f,'glass',0,-1)
    return true
   },
   land(){lands++}
  }
  for(let i=0;i<fps;i++)advanceFlight(o,1/fps,rules)
  assert.equal(lands,1)
  assert.equal(hits,target?1:0)
  assert.equal(o.flight,null)
  if(!target)assert.ok(Math.abs(o.pos.z-(boots?4.12:3.32))<1e-6)
  if(target==='desk')assert.ok(o.pos.z>2.25&&o.pos.z<3.25)
  if(target==='glass')assert.ok(o.pos.z>.5&&o.pos.z<.8)
 }
})

test('A regular punch and jump kick retain their usual range without a run-up',()=>{
 for(const type of ['오른훅','발차기','날아차기']){
  const f=launch({},type,1.1),before={...f}
  assert.deepEqual(rushImpulse(f,null),before)
 }
})
