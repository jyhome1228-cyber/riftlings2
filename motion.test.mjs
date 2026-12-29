import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {createPose} from './motion.js'

function rig(){
 const add=(parent,x=0,y=0,z=0)=>{
  const part=new Group()
  part.position.set(x,y,z)
  parent.add(part)
  return part
 }
 const root=new Group(),body=add(root),torso=add(body),head=add(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=add(torso,j*.218,.505),elbow=add(arm,0,-.31),hand=add(elbow,0,-.29)
  const thigh=add(body,j*.108),knee=add(thigh,0,-.432)
  return {j,arm,elbow,hand,thigh,knee,shoe:add(knee,0,-.417),fingers:add(hand,0,-.088)}
 })
 const p={root,body,torso,head,limbs,pos:root.position,floor:new Group(),hp:70,hit:0,i:0,time:0,
  expression(t,e,r,line){p.line=line}}
 const state={air:0,tilt:.07,look:.25,rise:0,elapsed:5,throwTime:0,reachTime:0}
 const pose=createPose({p,dist:()=>1,state:()=>state})
 return {p,state,tick:()=>pose(p,1/60)}
}

test('Mug follows the handle, meets the lips and returns to the same carry pose',()=>{
 const {p,state,tick}=rig()
 state.holding={kind:'coffee',start:new V(0,.86,0)}
 p.root.position.set(.83,0,-3.1)
 p.root.rotation.y=2.36
 tick()
 const start=p.drinkFrame.position.clone()
 let last=start.clone()
 for(let i=0;i<=100;i++){
  p.drinkPhase=i*.01
  tick()
  const f=p.drinkFrame
  const point=(x,y,z)=>new V(x,y,z).applyQuaternion(f.quaternion).add(f.position)
  const grip=p.limbs[0].hand.localToWorld(new V(0,-.076,0))
  assert.ok(point(.129,.008,0).distanceTo(grip)<.0001)
  assert.ok(last.distanceTo(f.position)<.035)
  if(i>=41&&i<=68){
   const mouth=p.head.localToWorld(new V(0,.08,.115))
   assert.ok(mouth.distanceTo(point(0,.079,.065))<.001)
  }
  if(i===59)assert.ok(new V(0,1,0).applyQuaternion(f.quaternion).y<.9)
  last.copy(f.position)
 }
 assert.ok(start.distanceTo(last)<.0001)
 state.holding=null
 tick()
 assert.equal(p.drinkFrame,null)
})

test('Punches and kicks preserve world position, guard and their contact frame',()=>{
 for(const type of ['오른훅','왼훅','발차기','니킥','날아차기']){
  const {p,tick}=rig()
  const leg=type.includes('차기')||type==='니킥'
  p.swing={leg,type,t:0,side:type==='왼훅'?1:-1}
  p.combatUntil=7
  for(let i=0;i<=100;i++){
   p.swing.t=i*.01
   tick()
   assert.ok(p.root.position.lengthSq()===0)
   p.root.traverse(node=>assert.ok(Math.abs(node.quaternion.lengthSq()-1)<1e-6))
   if(i===43){
    const strike=p.limbs.find(l=>l.j===p.swing.side)
    const guard=p.limbs.find(l=>l.j!==p.swing.side)
    assert.ok(guard.hand.getWorldPosition(new V()).y>1.13)
    if(leg)assert.ok(strike.knee.getWorldPosition(new V()).y>.86)
    else assert.ok(strike.hand.getWorldPosition(new V()).z>.52)
   }
  }
 }
})

test('Face receives the active line only while the speaker is alive',()=>{
 const {p,tick}=rig()
 p.time=1;p.msg='잠깐만!'
 tick()
 assert.equal(p.line,p.msg)
 p.hp=0
 tick()
 assert.equal(p.line,false)
})
