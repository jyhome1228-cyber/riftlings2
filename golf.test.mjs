import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createGolfClub,restClub,equipClub,unequipClub} from './golf.js'
import {createPose} from './motion.js'

function node(parent,x=0,y=0,z=0){
 const n=new T.Group()
 n.position.set(x,y,z)
 parent.add(n)
 return n
}
function actor(i){
 const root=node(scene),body=node(root),torso=node(body),head=node(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=node(torso,j*.218,.505),elbow=node(arm,0,-.31),hand=node(elbow,0,-.29)
  const thigh=node(body,j*.108),knee=node(thigh,0,-.432)
  return {j,arm,elbow,hand,fingers:node(hand,0,-.09),thigh,knee,shoe:node(knee,0,-.417)}
 })
 return {i,root,body,torso,head,limbs,pos:root.position,hit:0,block:0,stride:0,floor:node(scene),expression(){}}
}
const scene=new T.Scene(),p=actor(0),boss=actor(1),club=createGolfClub(),state={rise:0,air:0,elapsed:0,look:0,tilt:0}
const pose=createPose({p,dist:()=>.77,state:()=>state})
const tip=()=>club.localToWorld(new T.Vector3(.065,-.995,0))
const gap=o=>Math.max(...o.limbs.map(({hand,j})=>hand.localToWorld(new T.Vector3(0,-.055,0)).distanceTo(club.localToWorld(new T.Vector3(0,j*.052,0)))))

test('club sole rests above the floor, grip changes hands without duplicating',()=>{
 restClub(club,scene,-1,2)
 const box=new T.Box3().setFromObject(club,true)
 assert.ok(Math.abs(box.min.y-.005)<1e-5)
 assert.ok(box.max.y>1.1)
 equipClub(club,boss)
 equipClub(club,p)
 assert.equal(boss.club,null)
 assert.equal(p.club,club)
 assert.equal(club.parent,p.root)
 unequipClub(club,scene)
 assert.equal(p.club,null)
 assert.equal(club.parent,scene)
})

test('practice and full swings keep both grips attached with contact at 43%',()=>{
 equipClub(club,boss)
 boss.practice=true
 for(let i=0;i<240;i++){
  state.elapsed=i/60
  pose(boss,1/60)
  assert.ok(gap(boss)<.002)
  assert.ok(tip().y>.065)
 }
 equipClub(club,p)
 p.swing={type:'골프채',t:0}
 for(let i=0;i<=100;i++){
  p.swing.t=i/100
  pose(p,.007)
  assert.ok(gap(p)<.002)
  const head=tip()
  if(i===25)assert.ok(head.x<-.9)
  if(i===43){
   assert.ok(Math.abs(head.x)<.05)
   assert.ok(head.y>1.15&&head.y<1.45)
   assert.ok(head.z>1.48&&head.z<1.65)
  }
  if(i===57)assert.ok(head.x>.9)
 }
})

test('staff work with feet planted and both hands above the desk',()=>{
 boss.practice=false
 boss.seatBlend=1
 pose(boss,.1)
 for(const limb of boss.limbs){
  const shoe=limb.shoe.getWorldPosition(new T.Vector3())
  const hand=limb.hand.getWorldPosition(new T.Vector3())
  assert.ok(Math.abs(shoe.y-.061)<1e-5)
  assert.ok(hand.y>.82&&hand.z>.47)
 }
})
