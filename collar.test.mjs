import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {createPose} from './motion.js'
import {collarHold,collarTarget} from './collar.js'

function dummy(x,z,props={}){
 const root=new Group()
 root.position.set(x,0,z)
 return {root,pos:root.position,hp:100,...props}
}

test('A collar grip is limited to the visible standing adult in front, clear of furniture',()=>{
 const p=dummy(0,0),person=dummy(0,-.71)
 const choose=(roles,blocks=[],visible=true,priority=false)=>collarTarget(p,roles,0,blocks,()=>visible,priority)
 assert.equal(choose([person]),person)
 assert.equal(choose([person],[],false),null)
 assert.equal(choose([person],[[0,-.31,.24,.22]]),null)
 assert.equal(choose([person],[],true,true),null)
 const near=dummy(.1,-.57)
 assert.equal(choose([person,near],[],true,true),near)
 assert.equal(choose([dummy(-.51,-.12),dummy(0,.51),dummy(.62,-.18),dummy(0,-.88)]),null)
 for(const flags of [{role:'clean'},{role:'date'},{role:'seat'},{seatBlend:.34},{riseAt:.21},{down:1.5},
   {hp:0},{club:{}},{flight:{}},{swing:{airborne:true}},{holding:{}}]){
  assert.equal(choose([dummy(0,-.58,flags)]),null)
 }
})

test('A blocked approach or a newly shut door aborts the grip without lifting anyone',()=>{
 const p=dummy(0,0),k=dummy(0,-.807)
 const c=collarHold(p)
 for(const visible of [true,false]){
  c.start(k)
  for(let i=0;i<50;i++)c.step(1/60,()=>{},()=>visible,()=>assert.fail('cannot reach through obstruction'))
  assert.equal(c.target,null)
  assert.equal(k.pos.z,-.807)
 }
})

test('Contact provokes once. Interruption blends out before pursuit resumes',()=>{
 const p=dummy(0,0),k=dummy(0,-.621)
 const c=collarHold(p)
 let reactions=0
 const advance=()=>c.step(1/60,()=>{},()=>true,()=>reactions++)
 c.start(k)
 for(let i=0;i<44;i++)advance()
 assert.equal(reactions,1)
 c.release()
 assert.ok(c.releasing)
 for(let i=0;i<10;i++)advance()
 assert.equal(c.target,k)
 for(let i=0;i<20;i++)advance()
 assert.equal(c.target,null)
 assert.equal(reactions,1)
 assert.ok(k.cd>.42)
})

test('Sprinting ramps the paired hold to 3.09m/s, and releasing Shift slows it again',()=>{
 const p=dummy(0,0),k=dummy(0,-.652),c=collarHold(p)
 const drive={x:0,y:1,yaw:0,moving:true,valid:()=>true,fast:false}
 c.start(k)
 const step=(dt,drive)=>c.step(dt,()=>{},()=>true,()=>{},drive)
 for(let i=0;i<30;i++)step(1/60)
 for(let i=0;i<30;i++)step(1/60,drive)
 assert.ok(Math.abs(p.pos.z+.715)<1e-6)
 drive.fast=true
 const z=p.pos.z
 for(let i=0;i<60;i++){
  step(1/60,drive)
  assert.ok(Math.abs(p.pos.distanceTo(k.pos)-.652)<1e-6)
 }
 assert.ok(c.running&&p.pos.z<z-2.8)
 const fast=p.pos.z
 drive.fast=false
 for(let i=0;i<30;i++)step(1/60,drive)
 assert.ok(!c.running&&Math.abs(p.pos.z-fast)<.90)
 assert.ok(c.target===k)
})

test('A narrow obstruction stops both participants even on a slow frame while sprinting',()=>{
 const p=dummy(0,0),k=dummy(0,-.652),c=collarHold(p)
 const drive={x:0,y:1,yaw:0,moving:true,fast:true,valid:(x,z)=>z>-.94||z< -1.04}
 c.start(k)
 for(let i=0;i<30;i++)c.step(1/60,()=>{},()=>true,()=>{})
 for(let i=0;i<4;i++)c.step(.21,()=>{},()=>true,()=>{},drive)
 assert.ok(c.target===k&&k.pos.z>-.94&&p.pos.z>-.288)
 assert.ok(Math.abs(p.pos.distanceTo(k.pos)-.652)<1e-6)
})

// Exercise the same joint lengths and motion update order as the game.
function actor(i){
 const joint=(parent,x=0,y=0)=>{
  const n=new Group()
  n.position.set(x,y,0)
  parent.add(n)
  return n
 }
 const root=new Group(),body=joint(root),torso=joint(body),head=joint(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=joint(torso,j*.218,.505),elbow=joint(arm,0,-.31),hand=joint(elbow,0,-.29)
  const thigh=joint(body,j*.108),knee=joint(thigh,0,-.432)
  return {j,thigh,knee,shoe:joint(knee,0,-.417),arm,elbow,hand,fingers:joint(hand,0,-.09)}
 })
 return {root,pos:root.position,body,torso,head,limbs,i,hit:0,hp:100,stance:1,combatUntil:20,
  floor:new Group(),expression(){}}
}

for(const mode of ['throw','slam'])test(mode+' stays on both lapels, transfers weight through the feet and follows through on release',()=>{
 const p=actor(0),k=actor(1),c=collarHold(p)
 k.pos.z=.652;k.root.rotation.y=Math.PI
 const state={rise:0,look:0,tilt:0,air:0,elapsed:0}
 const pose=createPose({p,dist:()=>.652,state:()=>state})
 const dt=1/120,phases=new Set(),previous=new Map()
 let contacts=0,releases=0,squat=1,back=1,front=-1,high=0
 c.start(k)
 c[mode]()
 // Additional taps during the wind-up cannot change a committed action.
 c[mode==='slam'?'throw':'slam']()
 const impact=(victim,kind)=>{
  assert.equal(victim,k)
  assert.equal(kind,mode)
  assert.equal(c.target,null)
  assert.equal(c.phase,'recover')
  assert.ok(mode==='slam'?k.body.position.y<.81:k.body.position.y>1.14)
  assert.ok(mode==='slam'?p.torso.rotation.x>.66:p.torso.rotation.x<.37)
  releases++
 }
 for(let i=0;i<185;i++){
  c.step(dt,()=>{},()=>true,()=>contacts++,null,impact)
  state.elapsed+=dt
  pose(k,dt);pose(p,dt);c.pose(state.elapsed)
  phases.add(c.phase)
  assert.ok(c.progress>=0&&c.progress<=1)
  if(c.latched){
   assert.equal(c.slamming,true)
   assert.equal(c.throwing,mode==='throw')
   high=Math.max(high,k.body.position.y)
   if(c.phase==='lift')squat=Math.min(squat,p.body.position.y)
   if(c.phase===mode){
    back=Math.min(back,p.body.position.x)
    front=Math.max(front,p.body.position.x)
   }
  }
  for(const l of p.limbs){
   if(c.latched){
    const grip=l.hand.localToWorld(new Vector3(0,-.062,0))
    const lapel=k.torso.localToWorld(new Vector3(-l.j*.077,.476,.126))
    assert.ok(grip.distanceTo(lapel)<.002)
    assert.ok(Math.abs(l.arm.position.distanceTo(new Vector3(0,.505,0))-.218)<.0001)
    assert.ok(l.elbow.rotation.x<-.2&&l.elbow.rotation.x> -2.55)
   }
   if(c.phase!=='idle'){
    for(const z of [-.06,.19])assert.ok(l.shoe.localToWorld(new Vector3(0,-.061,z)).y>-.003)
    assert.ok(2*Math.acos(Math.min(1,Math.abs(l.hand.quaternion.w)))<.65)
    for(const joint of [l.arm,l.elbow,l.hand]){
     if(previous.has(joint))assert.ok(joint.quaternion.angleTo(previous.get(joint))<.165)
     previous.set(joint,joint.quaternion.clone())
    }
   }
  }
 }
 assert.deepEqual([...phases],['reach','lift',mode,'recover','idle'])
 assert.equal(contacts,1)
 assert.equal(releases,1)
 assert.ok(squat<.738&&high>1.092)
 assert.ok(back<-.06&&front>.06)
 assert.ok(p.body.position.y>.8)
 assert.equal(p.root.rotation.y,0)
})

test('An early forward throw can be cancelled and a new action is independent of the previous hold',()=>{
 const p=dummy(0,0),k=dummy(0,-.652),c=collarHold(p)
 const impacts=[]
 function advance(n){
  for(let i=0;i<n;i++)c.step(1/60,()=>{},()=>true,()=>{},null,(_,mode)=>impacts.push(mode))
 }
 c.start(k);c.throw()
 advance(22);c.release();advance(30)
 assert.equal(c.phase,'idle')
 assert.deepEqual(impacts,[])
 c.start(k);c.slam();advance(80)
 assert.deepEqual(impacts,['slam'])
})
