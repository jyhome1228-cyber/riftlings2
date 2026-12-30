import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createGolfClub,equipClub,restClub,unequipClub,playerSocket,leadSocket,golfFrame,clubHand} from './golf.js'
import {createTool,meleeRack} from './melee-weapons.js'
import {weaponSwing,weaponOffset,swingVictims} from './club-combat.js'
import {strikeFeedback} from './impact.js'
import {witnessLine} from './witness.js'

function rig(){
 function node(parent,x=0,y=0,z=0){
  const v=new T.Group()
  parent?.add(v);v.position.set(x,y,z)
  return v
 }
 const root=node(),body=node(root,0,.91),torso=node(body),head=node(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=node(torso,.218*j,.505),elbow=node(arm,0,-.31),hand=node(elbow,0,-.29)
  return {j,arm,elbow,hand,fingers:node(hand,0,-.09)}
 })
 return {pos:root.position,body,torso,head,root,limbs}
}
const clear=()=>true
test('An owned or detached iron has no pickup until it is placed on the active floor',()=>{
 const scene=new T.Scene(),p=rig(),club=createGolfClub()
 scene.add(p.root)
 const rack=meleeRack(scene,club,new T.Vector3())
 equipClub(club,p)
 assert.equal(rack.closest(p.pos,clear),undefined)
 unequipClub(club,scene)
 club.position.set(0,.92,0)
 assert.equal(rack.closest(p.pos,clear),undefined)
 restClub(club,scene,0,.1)
 assert.equal(rack.closest(p.pos,clear)?.node,club)
 p.pos.z=-1
 assert.ok(rack.closest(p.pos,clear,5)?.node!==club)
 p.pos.z=0
 equipClub(club,p)
 rack.enter(2)
 rack.drop(p,2,0,clear)
 assert.equal(rack.closest(p.pos,clear)?.node,club)
 rack.enter(3)
 assert.equal(rack.closest(p.pos,clear),undefined)
})
test('Umbrella and mop can be picked back up after an elevator ride, alongside the original equipment',()=>{
 const scene=new T.Scene(),p=rig(),club=createGolfClub()
 scene.add(club,p.root)
 const rack=meleeRack(scene,club,new T.Vector3(.88,0,1.92))
 for(const [kind,px,pz] of [['umbrella',2.35,-7.56],['mop',-2.44,-21.95]]){
  rack.enter(3)
  p.pos.set(px,0,pz+.45)
  assert.equal(rack.closest(p.pos,()=>false),undefined)
  const first=rack.closest(p.pos,clear)
  assert.equal(first.node.userData.kind,kind)
  assert.equal(first.node.children.length,2)
  equipClub(first.node,p)
  assert.ok(p.club.visible&&!rack.closest(p.pos,clear))
  rack.enter(4)
  const duplicate=rack.closest(p.pos,clear)
  assert.notEqual(duplicate.node,p.club)
  assert.ok(duplicate.node.children[0].geometry===p.club.children[0].geometry)
  assert.ok(p.club.visible&&!club.visible)
  p.pos.set(px,0,2)
  const dropped=rack.drop(p,4,.3,(x,z)=>z<2.3)
  assert.ok(dropped===first)
  assert.equal(p.club,null)
  const box=new T.Box3().setFromObject(first.node,true)
  assert.ok(box.min.y>=0&&box.min.y<.012)
  assert.ok(rack.closest(p.pos,clear)===first)
  rack.enter(3)
  assert.ok(!first.node.visible&&club.visible)
  p.pos.set(px,0,pz)
  assert.equal(rack.closest(p.pos,clear),undefined)
  rack.enter(4)
  assert.ok(rack.closest(p.pos,clear)===duplicate)
  p.pos.set(px,0,2)
  equipClub(rack.closest(p.pos,clear).node,p)
  assert.ok(p.club===first.node)
  rack.drop(p,4,0,clear)
 }
 rack.enter(1)
 const lobby=rack.closest(new T.Vector3(2.74,0,-30.6),clear)
 assert.equal(lobby.node.name,'장우산')
})
test('Tool dimensions set reach, attack cadence, impact and reactions independently',()=>{
 const p=rig(),golf=createGolfClub(),mop=createTool('mop'),umbrella=createTool('umbrella')
 const candidates=[1.32,1.81,2.023].map(z=>({pos:new T.Vector3(0,0,z),hp:100}))
 for(const [tool,n,kind] of [[umbrella,1,'umbrella'],[golf,2,'club'],[mop,3,'mop']]){
  p.club=tool
  assert.equal(swingVictims(p,candidates,'sweep',clear).length,n)
  assert.equal(swingVictims(p,candidates,'overhead',clear).length,1)
  assert.equal(swingVictims(p,candidates,'outward',()=>false).length,0)
  assert.equal(strikeFeedback(null,'골프채',{tool:tool.userData.kind}).kind,kind)
  if(tool!==golf){
   assert.ok(!witnessLine('club',{name:'강 사원',i:1},tool,1).includes('골프'))
   assert.ok(weaponSwing(tool,'sweep').label.startsWith(tool.name))
  }
 }
 assert.ok(weaponSwing(umbrella,'sweep').duration<weaponSwing(mop,'sweep').duration)
 assert.ok(weaponOffset(mop)>weaponOffset(umbrella))
})
test('Each wrist stays on its own grip while lifting and sweeping the improvised weapons',()=>{
 const p=rig()
 for(const kind of ['umbrella','mop','bat']){
  const tool=createTool(kind)
  equipClub(tool,p)
  for(const style of ['sweep','overhead','outward']){
   const s=p.swing={type:'골프채',club:true,style}
   for(let i=0;i<=60;i++){
    p.body.position.set(0,.91,0)
    for(const n of [p.body,p.torso,p.head])n.rotation.set(0,0,0)
    golfFrame(p,s.t=i/60,0,0,0,0,0,true)
    for(const l of p.limbs){
     clubHand(p,l)
     const palm=l.j<0?playerSocket:leadSocket
     const at=tool.worldToLocal(l.hand.localToWorld(palm.clone()))
     assert.ok(Math.hypot(at.x,at.z)<.0001)
     assert.ok(Math.abs(at.y-l.j*(kind==='mop'?.097:kind==='bat'?.055:.047))<.0001)
    }
   }
  }
 }
})
