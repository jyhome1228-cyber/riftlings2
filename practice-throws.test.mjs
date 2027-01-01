import assert from 'node:assert/strict'
import test from 'node:test'
import {Group,Scene,Vector3} from 'three'
import {actor} from './combat-rig.mjs'
import {createPose} from './motion.js'
import {practiceThrows} from './practice-throws.js'

function setup(){
 const scene=new Scene(),p=actor(0),coach=actor(5),monitorModel=new Group()
 scene.add(p.root,coach.root,monitorModel)
 const state={elapsed:0,air:0,rise:0,look:0,tilt:0,holding:null,throwTime:0,reachTime:0}
 const spots={bat:new Vector3(2,0,2),monitor:new Vector3(-2,0,2)}
 const log=[]
 const throws=practiceThrows({p,coach,state,scene,monitorModel,
  hit:(kind,item)=>{assert.equal(item.node.visible,kind==='bat');log.push('hit '+kind)},
  miss:kind=>{log.push('miss '+kind);throws.place(kind,spots[kind])}})
 for(const k of Object.keys(spots))throws.place(k,spots[k])
 const pose=createPose({p,dist:()=>p.pos.distanceTo(coach.pos),state:()=>state})
 function step(seconds,dt=1/60){
  for(let i=0;i<Math.ceil(seconds/dt);i++){
   state.elapsed+=dt
   if(p.swing?.batThrow)throws.wind(dt,pose)
   else pose(p,dt)
   throws.step(dt)
  }
 }
 function close(){
  throws.dispose()
  assert.equal(scene.children.length,3)
  assert.ok(!p.club&&!p.swing&&!state.holding&&!state.reachTime&&!state.throwTime)
  assert.ok(monitorModel.visible)
  assert.deepEqual(monitorModel.position.toArray(),[0,0,0])
 }
 return {scene,spots,throws,log,p,coach,state,step,close}
}

for(const kind of ['bat','monitor']){
 test(kind+' can miss and must be picked up again before a second aimed throw',()=>{
  const {throws,log,p,coach,state,step,close}=setup()
  p.pos.set(1.6,0,1.9)
  coach.pos.set(0,0,-.35)
  const facing=Math.atan2(-1.6,-2.25)
  assert.equal(throws.toss(kind,facing,.16),false)
  assert.ok(throws.pick(kind))
  step(.81)
  assert.ok(throws.toss(kind,facing+Math.PI,.16))
  assert.equal(throws.toss(kind,facing,.16),false)
  step(2.1)
  assert.deepEqual(log,['miss '+kind])
  assert.ok(!state.holding&&!p.club)
  assert.equal(throws.toss(kind,facing,.16),false)
  assert.ok(throws.pick(kind))
  assert.ok(throws.toss(kind,facing+.12,.16))
  step(2.8)
  assert.deepEqual(log,['miss '+kind,'hit '+kind])
  close()
 })
 test(kind+' hits a facing coach at several distances and frame rates',()=>{
  for(const [x,z,rate] of [[0,.95,60],[.46,.95,56],[0,1.25,56],[1.5,0,48],[-3,2.5,120],[1,5.4,30]]){
   const {throws,log,p,step,close}=setup()
   p.pos.set(x,0,z)
   assert.ok(throws.pick(kind))
   step(.85,1/rate)
   assert.ok(throws.toss(kind,Math.atan2(-x,-z),.16))
   step(1.8,1/rate)
   assert.deepEqual(log,['hit '+kind],JSON.stringify({x,z,rate}))
   close()
  }
 })
 test('skipping during '+kind+' pickup or flight cannot affect the restored office',()=>{
  for(const during of [0,.14,.37]){
   const {throws,p,step,log,close}=setup()
   p.pos.z=4.7
   throws.pick(kind)
   if(!during)step(.14)
   else{
    step(.82)
    throws.toss(kind,Math.PI,.16)
    step(during)
   }
   close()
   assert.deepEqual(log,[])
  }
 })
}
