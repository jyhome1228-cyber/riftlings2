import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {responseDeck,responder,patrolPost,suppress,policePower} from './response-units.js'
import {fitResponder,supportPose,armResponder} from './patrol-kit.js'
import {createPose} from './motion.js'

function actor(){
 const add=(parent,x=0,y=0,z=0)=>{
  const child=new T.Group()
  parent?.add(child);child.position.set(x,y,z)
  return child
 }
 const root=add(),body=add(root,0,.91),torso=add(body),head=add(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=add(torso,j*.218,.505),elbow=add(arm,0,-.31),hand=add(elbow,0,-.29)
  return {j,arm,elbow,hand,fingers:add(hand,0,-.09),shoe:add(),thigh:add(body,j*.108),knee:add()}
 })
 return {i:3,hp:100,root,body,head,torso,limbs,pos:root.position,hit:0,cd:0,count:0,phase:0,floor:add(),expression(){}}
}

test('Randomized police groups always show shield and both specialists, with an independent four-seat team',()=>{
 const orders=[]
 for(const seed of [.02,.97]){
  const deck=responseDeck(()=>seed)
  const group=[deck.next(1),deck.next(2),deck.next(3)]
  assert.equal(group[0],'shield')
  assert.deepEqual(group.slice(1).sort(),['gunner','heavy'])
  orders.push(group.join())
  for(let n=4;n<120;n+=4){
   const seats=Array.from({length:4},(_,i)=>deck.seat(i))
   assert.deepEqual(seats.sort(),['gunner','gunner','heavy','shield'])
   const group=Array.from({length:4},(_,i)=>deck.next(n+i))
   assert.deepEqual(group.sort(),['gunner','heavy','patrol','shield'])
  }
 }
 assert.notEqual(...orders)
})

test('Only ordinary officers can be replaced, even if four specialists arrive before the first patrol',()=>{
 const team=[0,1,2,3].map(i=>responder('gunner',1,-32,i,i))
 team[0].hp=0;team[0].replaceAt=0
 for(let i=0;i<3;i++){
  assert.deepEqual(patrolPost(team,5),{slot:i+4,lane:i})
  team.push(responder('shield',2.4,-43,i+1))
 }
 assert.equal(patrolPost(team,5),undefined)
 const down=team[5]
 down.hp=0;down.replaceAt=8
 assert.equal(patrolPost(team,7),undefined)
 assert.deepEqual(patrolPost(team,8),{slot:5,lane:1})
})

test('A single gunner fires a burst, never all officers at once, and moving out of the line avoids rounds',()=>{
 for(const [unit,n,power] of [['gunner',7,3],['heavy',5,5]]){
  const o={...actor(),...responder(unit,0,0,1),gun:{}}
  const p=actor(),rounds=[]
  p.pos.z=8
  let next=0
  for(let i=0;i<44;i++){
   if(i===2)p.pos.x=1.35
   next=suppress(o,p,i/60,next,true,(_,__,r)=>rounds.push(r))
  }
  assert.equal(rounds.length,n)
  assert.ok(rounds[0].hit&&!rounds[1].hit&&rounds.at(-1).hit)
  assert.equal(policePower(o),power)
  assert.ok(!o.salvo)
  assert.ok(next>.85)
  o.cd=0
  suppress(o,p,.78,next,true,()=>assert.fail('burst overlap'))
  suppress(o,p,1.4,next,true,()=>{})
  assert.ok(o.salvo)
  suppress(o,p,1.54,next,false,()=>assert.fail('shot through a wall'))
  assert.ok(!o.salvo)
 }
 assert.equal(policePower({swat:true}),4)
 assert.equal(policePower({security:true}),9)
})

test('No stale vest or firearm on a reassigned officer or civilian rig, weapon survives an exit and return',()=>{
 const base=actor(),gunner={...base,...responder('gunner',0,0,1)}
 fitResponder(base,gunner)
 assert.ok(gunner.gun.isMesh&&gunner.gun.parent===base.root)
 const gun=gunner.gun
 const model=gun.geometry
 gunner.gun.removeFromParent();gunner.gun=null
 armResponder(gunner)
 assert.equal(gunner.gun,gun)
 const heavy={...base,...responder('heavy',0,0,2)}
 fitResponder(base,heavy)
 assert.equal(heavy.gun,gun)
 assert.notEqual(heavy.gun.geometry,model)
 assert.ok(heavy.patrolKit.vest.visible&&heavy.patrolKit.helmet.visible)
 const regular={...base,...responder('patrol',0,0,3)}
 fitResponder(base,regular)
 assert.ok(!base.patrolKit.helmet.visible&&!base.patrolKit.vest.visible&&!gun.parent)
 assert.ok(!regular.gun)
})

test('Both moving supports remain attached to the grips through recoil',()=>{
 const base=actor(),p=actor(),o={...base,...responder('heavy',0,0,2)}
 fitResponder(base,o)
 const state={gunMode:false,elapsed:0,air:0,look:0,tilt:0,rise:0}
 const pose=createPose({p,state:()=>state,dist:()=>5})
 let maxGap=0
 for(let i=0;i<144;i++){
  state.elapsed=i/60;o.root.rotation.y=i/13;o.phase=i*.1
  o.stride=i<60?1:0;o.moving=!!o.stride
  if(i%8===0)o.kickback=.14
  pose(o,1/60)
  supportPose(o,state.elapsed)
  for(const {j,hand} of o.limbs){
   const at=hand.localToWorld(new T.Vector3(-j*.041,-.065,0))
   const grip=o.gun.localToWorld(new T.Vector3(0,-.065,j>0?.208:.014))
   maxGap=Math.max(maxGap,at.distanceTo(grip))
  }
  assert.ok(o.muzzle.position.z>.56)
 }
 assert.ok(maxGap<.009,'hand detached by '+maxGap)
})
