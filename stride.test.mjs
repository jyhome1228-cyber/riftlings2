import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, Vector3, MathUtils} from 'three'
import {createPose} from './motion.js'

function group(parent,x=0,y=0){
 const part=new Group()
 parent?.add(part);part.position.set(x,y,0)
 return part
}
function runner(){
 const root=group(),body=group(root),torso=group(body),head=group(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=group(torso,j*.218,.505),elbow=group(arm,0,-.31),hand=group(elbow,0,-.29)
  const thigh=group(body,j*.108),knee=group(thigh,0,-.432)
  return {j,arm,elbow,hand,thigh,knee,fingers:group(hand,0,-.09),shoe:group(knee,0,-.417)}
 })
 const p={pos:root.position,root,body,torso,head,limbs,expression(){},floor:group(),i:0,stride:0}
 const state={air:0,look:0,tilt:0,elapsed:0,rise:0}
 const pose=createPose({p,dist:()=>2,state:()=>state})
 const step=(dt,speed)=>{
  state.elapsed+=dt
  p.pos.z+=speed*dt
  p.sprinting=p.moving=speed>0
  p.stride=MathUtils.damp(p.stride,+p.moving,13,dt)
  pose(p,dt)
 }
 return {p,step}
}

test('front foot brakes before touchdown and trailing knee stays bent across toe-off',()=>{
 for(const fps of [30,60,120]){
  const {p,step}=runner()
  const last=new Map()
  let peak=0,low=4,plants=0,drift=0
  for(let i=0;i<fps*2;i++){
   step(1/fps,6.65)
   if(i<fps)continue
   for(const leg of p.limbs){
    const knee=leg.knee.rotation.x
    const foot=leg.shoe.getWorldPosition(new Vector3())
    const previous=last.get(leg)
    low=Math.min(low,knee)
    if(previous){
     peak=Math.max(peak,Math.abs(previous.knee-knee)*fps)
     if(previous.foot.y<.075&&foot.y<.075){
      drift+=Math.abs(previous.foot.z-foot.z);plants++
     }
    }
    last.set(leg,{foot,knee})
   }
  }
  assert.ok(peak<20&&low>.25,'knee locked or snapped at '+fps+' Hz '+peak+' / '+low)
  assert.ok(plants>1&&drift/plants<.003,'sole moved while planted at '+fps+' Hz '+drift/plants)
 }
})

test('running counter-rotation keeps the gaze steady and wrists recover after braking',()=>{
 const {p,step}=runner(),l=p.limbs[0]
 let hip=0,shoulders=0,neck=0,wrist=0,opposed=0
 for(let i=0;i<180;i++){
  step(1/60,6.65)
  if(i<60)continue
  hip=Math.max(hip,Math.abs(p.body.rotation.y))
  shoulders=Math.max(shoulders,Math.abs(p.torso.rotation.y))
  const direction=p.head.getWorldDirection(new Vector3())
  neck=Math.max(neck,Math.abs(direction.x))
  wrist=Math.max(wrist,Math.abs(l.hand.rotation.y))
  if(p.body.rotation.y*p.torso.rotation.y<0)opposed++
 }
 assert.ok(hip>.115&&shoulders>.257&&opposed>92)
 assert.ok(neck<.087&&wrist>.225)
 for(let i=0;i<42;i++)step(1/60,0)
 assert.ok(Math.abs(l.hand.rotation.y)<.002&&Math.abs(p.torso.rotation.x)<.003)
})
