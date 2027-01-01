import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createPose} from './motion.js'
import {createGolfClub,equipClub,playerGrip,playerSocket,leadSocket} from './golf.js'
import {agilityPose,windup} from './agility.js'
import {contactGap,contactPoint,strikePoint} from './contact.js'
function node(parent,x=0,y=0,z=0){
 const n=new T.Group()
 n.position.set(x,y,z)
 parent.add(n)
 return n
}
function actor(){
 const root=new T.Group(),body=node(root),torso=node(body),head=node(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=node(torso,j*.218,.505),elbow=node(arm,0,-.31),hand=node(elbow,0,-.29)
  const thigh=node(body,j*.108),knee=node(thigh,0,-.432)
  return {j,arm,elbow,hand,fingers:node(hand,0,-.09),thigh,knee,shoe:node(knee,0,-.417)}
 })
 return {i:0,root,body,torso,head,limbs,pos:root.position,hit:0,block:0,stride:0,floor:new T.Group(),expression(){},stance:1,combatUntil:20}
}
const point=(n,x=0,y=0,z=0)=>n.localToWorld(new T.Vector3(x,y,z))
function setup(move,side=1,club=false){
 const p=actor(),state={rise:0,air:0,elapsed:0,look:0,tilt:0}
 if(club)equipClub(createGolfClub(),p)
 const pose=createPose({p,dist:()=>.77,state:()=>state})
 return (t)=>{
   if(move==='spin')p.swing={type:'뒤돌려차기',leg:true,side:-1,t}
   else p[move]={t,side}
   state.elapsed=t
   pose(p,.007)
   agilityPose(p)
   return p
 }
}

test('Forward roll takes the weight on an arm and an outer shoulder, then unfolds',()=>{
 const frame=setup('roll')
 const forearm=frame(.288)
 assert.ok(point(forearm.limbs[1].hand,0,-.055).y<.082)
 const curl=frame(.43)
 assert.ok(point(curl.limbs[1].arm).y<.123)
 assert.ok(point(curl.limbs[0].arm).y>.315)
 assert.ok(point(curl.head,0,.17).y<point(curl.body).y)
 assert.ok(curl.limbs.every(l=>l.knee.rotation.x>2))
 const tucked=frame(.61)
 assert.ok(point(tucked.body).y<.17)
 const standing=frame(.86)
 assert.ok(standing.limbs.every(l=>point(l.shoe).y<.085))
 assert.ok(point(frame(1).head,0,.17).y>1.49)
})

test('an airborne kick flows into a roll and the landing feet stay on the floor while the hips rise',()=>{
 const p=actor(),state={rise:0,air:.36,elapsed:0,look:0,tilt:0}
 const pose=createPose({p,dist:()=>.98,state:()=>state})
 p.combatUntil=p.stance=0
 p.root.rotation.y=.82
 equipClub(createGolfClub(),p)
 const dt=.76/400
 p.swing={type:'날아차기',leg:true,side:-1,contact:.43,duration:.56,t:.43}
 pose(p,dt)
 p.roll={length:3.25,windup:windup(p)}
 p.swing=null;state.air=0
 const joints=[p.club,p.body,p.torso,p.head,...p.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.knee,l.shoe])]
 const last=joints.map(n=>n.quaternion.clone()),anchors=[]
 for(let i=0;i<=400;i++){
  const t=p.roll.t=i/400
  p.pos.set(0,0,p.roll.length*T.MathUtils.smoothstep(t,0,1)).applyQuaternion(p.root.quaternion)
  state.elapsed+=dt
  pose(p,dt);agilityPose(p)
  joints.forEach((n,k)=>{
   assert.ok(last[k].angleTo(n.quaternion)<(i===0?1e-6:.12),'joint '+k+' frame '+i)
   last[k].copy(n.quaternion)
  })
  const palm=p.limbs[0].hand.localToWorld(playerSocket.clone())
  assert.ok(palm.distanceTo(point(p.club,0,playerGrip))<.001)
  for(const [k,l] of p.limbs.entries()){
   assert.ok(point(l.shoe,0,-.055,.185).y>-.001&&point(l.shoe,0,-.055,-.075).y>-.001)
   if(t<.75)continue
   const ankle=point(l.shoe)
   anchors[k]??=ankle
   assert.ok(ankle.distanceTo(anchors[k])<.004,'landing slide at '+t)
  }
 }
})

test('Both dodge directions push off the trailing foot and catch on the lead foot',()=>{
 for(const side of [-1,1]){
  const frame=setup('dodge',side)
  for(const t of [.16,.19,.23,.72,.77,.837]){
   const o=frame(t),j=t<.5?side:-side
   const planted=point(o.limbs.find(l=>l.j===j).shoe)
   const lifted=point(o.limbs.find(l=>l.j!==j).shoe)
   const world=planted.x-side*1.28*T.MathUtils.smoothstep(t,0,1)
   assert.ok(Math.abs(world-j*.17+(t<.5?0:side*1.28))<.004)
   assert.ok(planted.y<.065&&lifted.y>.115)
  }
 }
})

test('Spinning heel arrives at 56% while the ball of the pivot foot stays planted',()=>{
 const frame=setup('spin')
 for(const t of [.2,.34,.51,.56,.642,.816]){
  const o=frame(t),[r,l]=o.limbs
  const heel=point(r.shoe),pivot=point(l.shoe,0,-.061,.19)
  assert.ok(Math.hypot(pivot.x-.196,pivot.y,pivot.z-.299)<.008)
  if(t===.56)assert.ok(heel.z>.991&&Math.abs(heel.x)<.051&&heel.y>1.08)
  if(t===.51)assert.ok(heel.x>.27)
  if(t===.642)assert.ok(heel.x<-.27)
 }
})

test('No pose changes camera heading, flips a joint or separates the grip during a roll, sidestep or kick',()=>{
 for(const [move,side] of [['dodge',-1],['dodge',1],['spin',1],['roll',1]]){
  const frame=setup(move,side,true)
  let previous
  for(let i=0;i<=200;i++){
   const o=frame(i/200)
   assert.equal(o.root.quaternion.w,1)
   assert.equal(o.root.position.lengthSq(),0)
   const palm=point(o.limbs[0].hand,playerSocket.x,playerSocket.y,playerSocket.z)
   const grip=o.club.worldToLocal(palm.clone())
   assert.ok(Math.hypot(grip.x,grip.z,grip.y-playerGrip)<.002)
   if(move!=='roll'){
    const lead=o.limbs[1].hand.localToWorld(leadSocket.clone())
    assert.ok(lead.distanceTo(point(o.club,0,-playerGrip))<.002)
   }
   assert.ok(point(o.club,.065,-.995).y>.061)
   assert.ok(point(o.head,0,.17).y>.117)
   const rotations=[o.body,o.torso,o.head,o.club]
   for(const l of o.limbs){
    rotations.push(l.arm,l.elbow,l.thigh,l.knee,l.shoe)
    assert.ok(point(l.shoe,0,0,.145).y>.058)
    assert.ok(point(l.hand,0,-.055).y>.053)
   }
   if(previous)rotations.forEach((part,i)=>assert.ok(previous[i].angleTo(part.quaternion)<.28))
   previous=rotations.map(part=>part.quaternion.clone())
  }
 }
})

test('The grounded heel, including its shoe offset, touches the jacket at 56%',()=>{
 const state={rise:0,air:0,elapsed:0,look:0,tilt:0}
 const p=actor(),target=actor()
 target.i=1
 const pose=createPose({p,dist:()=>.995,state:()=>state})
 for(const yaw of [0,-1.58,.732,2.95]){
  p.pos.set(.3,0,-1.83)
  p.root.rotation.y=yaw
  target.pos.copy(point(p.root,0,0,.995))
  target.root.rotation.y=yaw+Math.PI
  const s=p.swing={type:'뒤돌려차기',side:-1,t:0,leg:true,contact:.56,target}
  for(let i=0;i<=28;i++){
   state.elapsed+=.015
   s.t=i===28?.56:i*.02
   pose(target,.015);pose(p,.015);agilityPose(p)
  }
  const heel=strikePoint(p)
  assert.ok(contactGap(p)<.002,'heel gap '+contactGap(p))
  assert.ok(contactPoint(p).distanceTo(heel)<.002)
  assert.ok(heel.y>1.2&&heel.y<1.32)
  assert.equal(p.root.rotation.y,yaw)
  target.pos.z+=1.2
  s.t=.575
  pose(p,.015);agilityPose(p)
  assert.ok(strikePoint(p).distanceTo(heel)<.19)
 }
})

test('rolling out of a club stroke preserves knuckle alignment without spinning the shaft or wrist',()=>{
 for(const [style,phase] of [['sweep',.62],['outward',.25],['overhead',.57]]){
  const p=actor(),state={rise:0,air:0,elapsed:0,look:0,tilt:0}
  const pose=createPose({p,dist:()=>1,state:()=>state})
  equipClub(createGolfClub(),p)
  const dt=.76/400
  p.swing={type:'골프채',style,t:phase,club:true,side:-1}
  pose(p,dt)
  p.roll={windup:windup(p)}
  p.swing=null
  const {hand,fingers}=p.limbs[0]
  const priorWrist=hand.quaternion.clone(),priorClub=p.club.quaternion.clone()
  for(let i=0;i<=400;i++){
   p.roll.t=i/400
   state.elapsed+=dt
   pose(p,dt);agilityPose(p)
   const row=new T.Vector3(0,0,1).applyQuaternion(fingers.getWorldQuaternion(new T.Quaternion()))
   const shaft=new T.Vector3(0,-1,0).applyQuaternion(p.club.quaternion)
   assert.ok(row.dot(shaft)>.99999)
   assert.ok(hand.localToWorld(playerSocket.clone()).distanceTo(point(p.club,0,playerGrip))<.0001)
   assert.ok(priorWrist.angleTo(hand.quaternion)<.12&&priorClub.angleTo(p.club.quaternion)<.12)
   assert.ok(point(p.club,.065,-.995).y>.06)
   priorWrist.copy(hand.quaternion);priorClub.copy(p.club.quaternion)
  }
 }
})
