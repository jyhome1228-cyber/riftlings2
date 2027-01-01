import test from 'node:test'
import assert from 'node:assert/strict'
import {MathUtils,Vector3 as V} from 'three'
import {roster} from './tenants.js'
import {actor} from './combat-rig.mjs'
import {createPose} from './motion.js'
import {manner,stroll} from './stride.js'

function worker(floor,i){
 const r=roster(floor)[i-1]
 const o=Object.assign(actor(i),r,{home:r.z})
 o.pos.set(r.x,0,r.z)
 return o
}
const move=(o,x,z)=>{o.pos.x+=x;o.pos.z+=z}
function tick(o,dt,now,action){
 o.moving=false
 action?.(o,now,dt,move)
 o.stride=MathUtils.damp(o.stride||0,+o.moving,13,dt)
 state.elapsed=now
 pose(o,dt)
}
const state={air:0,rise:0,tilt:0,look:0,elapsed:0}
const pose=createPose({p:actor(0),dist:()=>5,state:()=>state})
const at=node=>node.getWorldPosition(new V())
const shoes=o=>o.limbs.map(l=>at(l.shoe))

test('A recycled roster slot gets the new employee’s bearing, independent of paint order',()=>{
 const a=worker(3,8),b=worker(4,8),c=worker(3,8)
 assert.deepEqual(manner(a),manner(c))
 assert.notDeepEqual(manner(a),manner(b))
 assert.equal(manner(a),manner(a))
 const visitors=roster(1).map((_,i)=>worker(1,i+1))
 const hands=new Set(),widths=new Set()
 for(const o of visitors){
  tick(o,0,0)
  hands.add(o.limbs.map(l=>at(l.hand).y.toFixed(2)).join(' '))
  widths.add(shoes(o)[0].distanceTo(shoes(o)[1]).toFixed(2))
 }
 assert.ok(hands.size>=4&&widths.size>=4)
})
test('A stance transfers weight through both hips without dragging either sole',()=>{
 for(const o of [worker(3,8),worker(3,10),worker(1,2),worker(7,4)]){
  tick(o,0,0)
  const start=o.pos.clone(),feet=shoes(o)
  let left=1,right=-1,low=1,high=-1
  for(let i=0;i<390;i++){
   tick(o,1/30,i/30)
   left=Math.min(left,o.body.position.x);right=Math.max(right,o.body.position.x)
   low=Math.min(low,o.head.rotation.y);high=Math.max(high,o.head.rotation.y)
   for(const [j,l] of o.limbs.entries()){
    const f=at(l.shoe)
    assert.ok(f.distanceTo(feet[j])<.001&&Math.abs(f.y-.061)<.001)
    assert.ok(at(l.elbow).distanceTo(at(l.arm))<.311)
   }
  }
  assert.ok(o.pos.equals(start))
  assert.ok(right-left>.054&&high-low>.14)
 }
})
test('Returning from a throw shifts only one shoe at a time before resuming the same stance',()=>{
 for(const fps of [30,60]){
  const o=worker(3,8),dt=1/fps
  tick(o,dt,0)
  const original=shoes(o)
  o.throwTime=.00001
  tick(o,dt,.5)
  const held=shoes(o)
  o.throwTime=0
  const lifts=new Set()
  for(let i=1;i<=fps/2;i++){
   tick(o,dt,.5+i*dt)
   const feet=shoes(o)
   const raised=feet.map(f=>f.y>.064)
   assert.ok(!raised.every(Boolean))
   raised.forEach((lift,j)=>{if(lift)lifts.add(j)})
   if(i*dt<.21)assert.ok(feet[0].distanceTo(held[0])<.001)
  }
  assert.deepEqual([...lifts],[1,0])
  shoes(o).forEach((foot,j)=>assert.ok(foot.distanceTo(original[j])<.001))
 }
})
test('Shorter and longer walkers keep alternating treads planted at equal travel speed',()=>{
 for(const fps of [30,60]){
  const cadence=[],reach=[]
  for(const o of [worker(3,8),worker(3,10),worker(2,9)]){
   const dt=1/fps,feet=shoes(o)
   let moved=0,n=0,min=10,max=-10
   const walk=()=>{o.moving=true;o.pos.z+=dt*.86}
   for(let i=0;i<fps*3;i++){
    tick(o,dt,i*dt,walk)
    if(i<fps)continue
    for(const [j,l] of o.limbs.entries()){
     const f=at(l.shoe)
     if(i>fps&&f.y<.065&&feet[j].y<.065){moved+=feet[j].distanceTo(f);n++}
     feet[j].copy(f)
     const heel=l.shoe.localToWorld(new V(0,-.055,-.075))
     const toe=l.shoe.localToWorld(new V(0,-.055,.185))
     assert.ok(Math.min(heel.y,toe.y)>-.002)
     const hand=at(l.hand).z-o.pos.z
     min=Math.min(min,hand);max=Math.max(max,hand)
    }
   }
   assert.ok(n>10&&moved/n<.003)
   cadence.push(o.footwork.step);reach.push(max-min)
  }
  assert.ok(Math.max(...cadence)-Math.min(...cadence)>.04)
  assert.ok(Math.max(...reach)-Math.min(...reach)>.04)
 }
})
test('Pacing alternates walking, pivoting and waiting, without half-turn snaps or pushing into walls',()=>{
 for(const o of [worker(3,8),worker(3,10),worker(3,11)]){
  const dt=1/60
  let turning=0,waiting=0,moving=0
  for(let i=0;i<600;i++){
   const before=o.root.rotation.y
   tick(o,dt,i*dt,stroll)
   const angle=Math.abs(o.root.rotation.y-before)
   assert.ok(angle<.09)
   assert.ok(Math.abs(o.pos.z-o.home)<=(o.home===-19.04?.22:.77)+1e-7)
   if(o.moving)moving++
   else if(angle>.005)turning++
   else waiting++
  }
  assert.ok(turning&&waiting&&moving)
  o.moving=false
  stroll(o,12,dt,()=>{})
  assert.equal(o.moving,false)
 }
})
