import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createGolfClub,restClub,equipClub,unequipClub,playerGrip,playerSocket} from './golf.js'
import {createPose} from './motion.js'
import {palmLength} from './contact.js'
import {swings} from './club-combat.js'

// Exercise the actual shoulder, wrist and finger hierarchy without a renderer.
const ctx=new Proxy({createImageData:()=>({data:{set(){}}}),createRadialGradient:()=>ctx},
 {get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {dressActor}=await import('./tailor.js')
delete globalThis.document

function node(parent,x=0,y=0,z=0){
 const n=new T.Group()
 n.position.set(x,y,z)
 parent.add(n)
 return n
}
function actor(i){
 const root=node(scene),body=node(root),torso=node(body),head=node(torso,0,.58)
 const rig=dressActor({body,torso,head,group:node,oval:(parent,mat,...v)=>node(parent,...v),coat:0x334455,i})
 return {...rig,i,root,body,torso,head,pos:root.position,hit:0,block:0,stride:0,floor:node(scene)}
}
const scene=new T.Scene(),p=actor(0),boss=actor(1),club=createGolfClub(),state={rise:0,air:0,elapsed:0,look:0,tilt:0}
const pose=createPose({p,dist:()=>.77,state:()=>state})
const tip=()=>club.localToWorld(new T.Vector3(.065,-.995,0))
const palm=limb=>limb.hand.localToWorld(new T.Vector3(0,-palmLength,0))
const grip=y=>club.localToWorld(new T.Vector3(0,y,0))
function checkRightHand(){
 const [right,left]=p.limbs
 assert.ok(right.hand.localToWorld(playerSocket.clone()).distanceTo(grip(playerGrip))<.002)
 const line=new T.Line3(grip(.155),tip())
 const free=palm(left)
 assert.ok(free.distanceTo(line.closestPointToPoint(free,true,new T.Vector3()))>.15)
 assert.ok(new T.Box3().setFromObject(club,true).min.y>0)
}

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
 assert.equal(p.limbs[0].fingers.rotation.x,0)
 assert.equal(p.limbs[0].fingers.position.x,0)
 assert.equal(club.parent,scene)
})

test('the boss practises with two hands',()=>{
 equipClub(club,boss)
 boss.practice=true
 for(let i=0;i<240;i++){
  state.elapsed=i/60
  pose(boss,1/60)
  for(const limb of boss.limbs)assert.ok(palm(limb).distanceTo(grip(limb.j*.052))<.002)
  assert.ok(tip().y>.065)
 }
})

for(const [style,duration,height] of [['sweep',.63,1.21],['outward',.65,1.30],['overhead',.74,1.54]]){
 test(style+' keeps one grip and both feet planted through impact and recovery',()=>{
  equipClub(club,p)
  p.stance=0
  p.swing={type:'골프채',style,t:0,duration,side:-1,club:true}
  let previous
  assert.equal(swings[style].duration,duration)
  const samples=400
  for(let i=0;i<=samples;i++){
   const phase=p.swing.t=i/samples
   const dt=duration/samples
   state.elapsed+=dt
   pose(p,dt)
   checkRightHand()
   const elbows=p.limbs.map(l=>l.elbow.getWorldPosition(new T.Vector3()))
   const head=tip(),wrist=grip(playerGrip)
   // Use the dressed hand's actual finger line to check the full grip width,
   // not just a single point in the centre of the palm.
   const {hand,arm,fingers}=p.limbs[0]
   const row=new T.Vector3(0,0,1).applyQuaternion(fingers.getWorldQuaternion(new T.Quaternion()))
   for(const edge of [-.031,.031]){
    const pad=hand.localToWorld(new T.Vector3(.041,-.065,0)).addScaledVector(row,edge)
    assert.ok(pad.distanceTo(grip(playerGrip+edge))<(style==='overhead'?.0015:.006))
   }
   const shoulder=arm.quaternion.clone(),knuckles=hand.getWorldQuaternion(new T.Quaternion())
   assert.ok(Math.abs(hand.rotation.x)<1.04)
   assert.ok(Math.abs(p.limbs[0].elbow.rotation.x)<2.46)
   for(const l of p.limbs){
    const ankle=l.shoe.getWorldPosition(new T.Vector3())
    assert.ok(Math.abs(ankle.y-.061)<.002)
   }
   if(previous){
    assert.ok(previous.wrist.distanceTo(wrist)/dt<12)
    assert.ok(previous.shoulder.angleTo(shoulder)/dt<26)
    assert.ok(previous.knuckles.angleTo(knuckles)/dt<(style==='overhead'?46:57))
    for(let j=0;j<2;j++)assert.ok(previous.elbows[j].distanceTo(elbows[j])/dt<12)
    assert.ok(previous.head.distanceTo(head)/dt<50)
   }
   if(phase===.25){
    if(style==='overhead')assert.ok(head.y>2.44&&head.z<0)
    else assert.ok(style==='outward'?head.x>1:head.x<-.9)
   }
   if(phase===.43){
    assert.ok(Math.abs(head.x)<.05)
    assert.ok(Math.abs(head.y-height)<.05)
    assert.ok(head.z>1.48&&head.z<1.65)
    const velocity=head.clone().sub(previous.head).divideScalar(dt)
    if(style==='overhead')assert.ok(velocity.y< -16)
    else assert.ok(style==='outward'?velocity.x< -16:velocity.x>16)
   }
   if(phase===.57){
    if(style==='overhead')assert.ok(head.y<.4&&head.z>1)
    else assert.ok(style==='outward'?head.x<-.9:head.x>.9)
   }
   previous={head,wrist,elbows,knuckles,shoulder}
  }
 })
}

test('player keeps a single grip while walking, running, guarding, crouching and kicking',()=>{
 equipClub(club,p)
 p.swing=null
 for(let i=0;i<240;i++){
  state.elapsed=i/60
  p.root.rotation.y=i*.031
  p.moving=i<120
  p.stride=p.moving?1:0
  if(p.moving)p.pos.z+=(i<60?.042:.074)
  state.guarded=i>=112&&i<146
  state.crouch=i>=150&&i<174
  if(i>=180)p.swing={type:'발차기',t:(i-180)/60,leg:true,side:-1}
  pose(p,1/60)
  checkRightHand()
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

test('grip stays seated on a running jump and through the landing',()=>{
 const runner=actor(0),carry=createGolfClub(),input={rise:0,elapsed:0,look:0,tilt:0,air:0}
 equipClub(carry,runner)
 const tick=createPose({p:runner,dist:()=>1,state:()=>input})
 runner.moving=true
 runner.stride=1
 runner.swing={style:'overhead',type:'골프채',t:0,club:true,side:-1,duration:.74}
 for(let i=0;i<=240;i++){
  input.elapsed=i/240
  input.air=Math.max(0,.72-input.elapsed)
  runner.pos.z+=2.52/240
  runner.root.rotation.y=.68*Math.sin(input.elapsed*2.7)
  if(input.elapsed>=.74)runner.swing=null
  else runner.swing.t=input.elapsed/.74
  tick(runner,1/240)
  const contact=runner.limbs[0].hand.localToWorld(playerSocket.clone())
  assert.ok(contact.distanceTo(carry.localToWorld(new T.Vector3(0,playerGrip,0)))<.0001)
  assert.ok(new T.Box3().setFromObject(carry,true).min.y>0)
 }
 unequipClub(carry,scene)
 assert.equal(runner.limbs[0].fingers.rotation.x,0)
 assert.equal(runner.limbs[0].fingers.position.x,0)
})
