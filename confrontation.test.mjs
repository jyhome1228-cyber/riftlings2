import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {confrontation} from './confrontation.js'
function setup(i){
 const p={pos:new Vector3(),moving:true},o={i,pos:new Vector3(0,0,.65),hp:90,cd:0}
 const c=confrontation()
 const step=(now,dt=.02,visible=true)=>c.update([o],p,now,dt,true,()=>visible,()=>{},()=>{})
 return {o,p,c,step}
}
test('Passing three staff can trigger a warning, a grab or a verbal objection',()=>{
 const replies=new Set()
 for(let i=0;i<3;i++){
  const {c,step,o}=setup(i)
  step(1);replies.add(o.msg);assert.equal(c.actor,null)
  step(1.6);assert.equal(c.actor,i===1?o:null)
  if(i===2)assert.ok(!o.count)
 }
 assert.equal(replies.size,3)
})
test('Interrupt a grab with a hook, dodge or loss of sight, and release on timeout',()=>{
 for(const event of ['swing','dodge','hidden','time']){
  const {c,step,p,o}=setup(1)
  step(0);step(.6);assert.equal(c.actor,o)
  p[event]=true
  step(1.6,event==='time'?1:.05,event!=='hidden')
  assert.equal(c.actor,null);assert.ok(o.cd>0&&!o.grabbing)
 }
})
test('Do not activate waiting staff, seated staff or people behind a partition',()=>{
 const {o,step}=setup(1)
 step(0,.02,false);o.seatBlend=1;step(1);o.seatBlend=0;o.incidentGroup=3;step(2)
 assert.ok(!o.msg&&!o.count)
})
