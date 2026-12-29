import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {slidingPair} from './door.js'

for(const angle of [0,-Math.PI/2,Math.PI/2]){
 test('Passage, safety and alignment for track angle '+angle,()=>{
  const parent=new T.Group()
  const mesh=(group,mat,x,y,z,w,h,d,geo)=>{
   const o=new T.Mesh(geo)
   group.add(o)
   o.position.set(x,y,z)
   return o
  }
  const door=slidingPair({parent,mesh,batch:()=>{},x:2,z:-10,half:1.1,angle})
  const midpoint={x:2,z:-10}
  const inside={x:2+Math.sin(angle),z:-10+Math.cos(angle)}
  const outside={x:2-Math.sin(angle),z:-10-Math.cos(angle)}
  const panels=parent.children[0].children.filter(o=>o.isGroup)
  function advance(t,p){
   const n=Math.ceil(60*t)
   for(let j=0;j<n;j++){
    door.update(t/n,p)
    panels.forEach((part,k)=>{
     const pos=part.getWorldPosition(new T.Vector3())
     const rect=door.rectangles[k]
     assert.ok(Math.hypot(rect[0]-pos.x,rect[1]-pos.z)<1e-6)
    })
   }
  }
  const canCross=()=>door.rectangles.every(([x,z,w,d])=>Math.abs(x-2)>w+.23||Math.abs(z+10)>d+.23)
  assert.ok(door.near(inside)&&door.near(outside))
  assert.ok(!door.near({x:0,z:0})&&!canCross())
  assert.ok(door.toggle(inside))
  advance(.08,inside)
  assert.equal(canCross(),false)
  advance(.78,inside)
  assert.ok(door.open&&canCross())
  assert.equal(door.toggle(midpoint),false)
  assert.ok(door.toggle(outside))
  advance(.21,outside)
  advance(.82,midpoint)
  assert.ok(door.open&&canCross())
  door.toggle(outside)
  advance(.87,outside)
  assert.ok(!door.open&&!canCross()&&!door.moving)
  for(let k=0;k<10;k++){
   door.toggle(inside);advance(.31,inside);door.toggle(inside);advance(.53,inside)
   assert.ok(!door.open&&!canCross())
  }
 })
}
