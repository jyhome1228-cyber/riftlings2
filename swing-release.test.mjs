import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Quaternion} from 'three'
import {createPose} from './motion.js'
import {equipClub,leadSocket,playerGrip,playerSocket} from './golf.js'
import {weaponSwing} from './club-combat.js'
import {contactGap,strikePoint} from './contact.js'

function part(parent,x=0,y=0){
 const joint=new Group()
 joint.position.set(x,y,0)
 parent?.add(joint)
 return joint
}
function actor(i){
 const root=part(),body=part(root),torso=part(body),head=part(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=part(torso,j*.218,.505),elbow=part(arm,0,-.31),hand=part(elbow,0,-.29)
  const thigh=part(body,j*.108),knee=part(thigh,0,-.432)
  return {j,arm,elbow,hand,fingers:part(hand,0,-.09),thigh,knee,shoe:part(knee,0,-.417)}
 })
 return {i,root,body,torso,head,limbs,pos:root.position,floor:part(),hp:100,hit:0,expression(){}}
}
function combatants(distance){
 const p=actor(0),target=actor(1),state={air:0,rise:0,look:0,tilt:0,elapsed:0}
 target.pos.z=distance;target.root.rotation.y=Math.PI
 p.stance=1;p.combatUntil=3
 const pose=createPose({p,dist:()=>distance,state:()=>state})
 function step(dt){state.elapsed+=dt;pose(target,dt);pose(p,dt)}
 return {p,target,step}
}

for(const style of ['sweep','outward'])test(style+' recovers through the hips without a second full-speed stroke',()=>{
 const hips={}
 for(const kind of ['golf','bat']){
  const {p,step}=combatants(1.49)
  const club=new Group()
  club.userData.kind=kind
  equipClub(club,p)
  const s=p.swing={style,type:'골프채',side:-1,club:true,duration:weaponSwing(club,style).duration}
  const dt=s.duration/200
  let last,fastest=0,returnSpeed=0,gripSpeed=0,hand
  hips[kind]=[]
  for(let i=0;i<=200;i++){
   s.t=i/200;step(dt)
   const head=club.localToWorld(new Vector3(kind==='bat'?0:.065,-.995,0))
   const grip=club.position.clone()
   for(const l of p.limbs){
    const palm=l.hand.localToWorld((l.j<0?playerSocket:leadSocket).clone())
    assert.ok(palm.distanceTo(club.localToWorld(new Vector3(0,-l.j*playerGrip,0)))<.0001)
   }
   hips[kind].push(p.body.position.y)
   if(i===86){
    const gaze=new Vector3(0,0,1).applyQuaternion(p.head.getWorldQuaternion(new Quaternion()))
    assert.ok(Math.abs(Math.atan2(gaze.x,gaze.z))<.065)
   }
   if(i>=79&&i<=96)fastest=Math.max(fastest,head.distanceTo(last)/dt)
   if(i>=142){
    returnSpeed=Math.max(returnSpeed,head.distanceTo(last)/dt)
    gripSpeed=Math.max(gripSpeed,grip.distanceTo(hand)/dt)
   }
   last=head;hand=grip
  }
  assert.ok(fastest>35&&returnSpeed<.56*fastest)
  assert.ok(gripSpeed<9)
 }
 // Extra knee compression on the heavier barrel only before and after the strike.
 assert.ok(hips.bat[44]+.012<hips.golf[44]&&hips.bat[132]+.015<hips.golf[132])
 assert.ok(Math.abs(hips.bat[86]-hips.golf[86])<.002)
})

for(const side of [-1,1])test('hook '+side+' accelerates through contact without doubling back over the chest',()=>{
 const {p,target,step}=combatants(.695)
 const s=p.swing={type:side<0?'오른훅':'왼훅',side,leg:false,contact:.43,duration:.39,target}
 const dt=s.duration/200
 let before,last
 for(let i=0;i<=88;i++){
  s.t=i/200;step(dt)
  const fist=strikePoint(p)
  if(i>=58)assert.ok(side*(fist.x-last.x)<.001)
  if(i===84)before=fist
  if(i===86)assert.ok(contactGap(p)<.002)
  if(i===88)assert.ok(-side*(fist.x-before.x)/(dt*4)>6.2)
  last=fist
 }
})
