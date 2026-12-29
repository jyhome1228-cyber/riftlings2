import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {createPose} from './motion.js'
import {contactGap,strikePoint} from './contact.js'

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

test('Open palm meets the rear of a seated head from angled approaches and sweeps across it',()=>{
 for(const angle of [-60,-30,0,30,60]){
  const {p,state}=rig(),target=rig().p
  target.i=1
  target.pos.z=.655
  target.root.rotation.y=angle*Math.PI/180
  target.seatBlend=1
  const pose=createPose({p,state:()=>state,dist:()=>.655})
  const swing=p.swing={type:'오른훅',rear:true,target,side:-1,contact:.49,duration:.49,t:0}
  const {arm,elbow,hand,fingers}=p.limbs[0]
  const last=[arm,elbow,hand].map(n=>n.quaternion.clone())
  for(let i=0;i<=200;i++){
   swing.t=i/200
   state.elapsed+=.49/200
   pose(target,.49/200)
   pose(p,.49/200)
   if(i===48)assert.ok(strikePoint(p).x<-.245&&strikePoint(p).y>1.46)
   if(i===98){
    assert.ok(contactGap(p)<.002)
    assert.ok(target.head.worldToLocal(strikePoint(p)).z<-.079)
    assert.ok(Math.abs(fingers.rotation.z)<.16)
   }
   if(i===124)assert.ok(strikePoint(p).x>.068)
   let j=0
   for(const node of [arm,elbow,hand]){
    if(i)assert.ok(last[j].angleTo(node.quaternion)<.24,'wrist or elbow flipped at '+angle+' / '+i)
    last[j++].copy(node.quaternion)
   }
  }
 }
})

test('Rear impact dips the head towards the desk while the hips stay on the chair',()=>{
 const {p,state}=rig(),worker=rig().p
 worker.i=1
 worker.seatBlend=1
 const pose=createPose({p,state:()=>state,dist:()=>.655})
 const at=t=>{
  state.elapsed=5+t
  worker.hit=.34-t
  worker.react='뒤통수'
  pose(worker,.01)
  return worker.head.localToWorld(new V(0,.16,0))
 }
 const start=at(0),height=worker.body.position.y
 const dip=at(.104)
 assert.ok(dip.z>start.z+.245&&dip.y<start.y-.13)
 assert.ok(Math.abs(worker.body.position.y-height)<.01)
 assert.ok(at(.34).distanceTo(start)<.025)
})
