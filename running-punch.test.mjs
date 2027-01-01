import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {createPose} from './motion.js'
import {contactGap,strikePoint} from './contact.js'
import {punchTravel} from './run-attack.js'

function part(parent,x=0,y=0){
 const node=new Group()
 parent?.add(node)
 node.position.set(x,y,0)
 return node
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
const foot=(l,z=.19)=>l.shoe.localToWorld(new V(0,-.061,z))
const move=(p,x,z)=>{p.pos.x+=x;p.pos.z+=z}

for(const side of [-1,1])test((side<0?'Right':'Left')+' sprint straight transfers weight between three fixed sole contacts',()=>{
 const p=actor(0),target=actor(1),state={air:0,rise:0,look:0,tilt:0,elapsed:0}
 const pose=createPose({p,state:()=>state,dist:()=>p.pos.distanceTo(target.pos)})
 function step(dt){
  state.elapsed+=dt
  pose(target,dt);pose(p,dt)
 }
 target.root.rotation.y=Math.PI
 p.sprinting=p.moving=true;p.stride=1
 for(let i=0;i<30+side*4;i++){
  p.pos.z+=6.65/60
  target.pos.z=p.pos.z+1.78
  step(1/60)
 }
 const s=p.swing={type:side<0?'오른훅':'왼훅',side,running:true,momentum:true,target,contact:.43,t:0,duration:.42}
 const back=p.limbs.find(l=>l.j===side),front=p.limbs.find(l=>l.j!==side)
 const dt=s.duration/200
 let push,plant,catchFoot,heel,loaded,hip,rib,brace,approach
 for(let i=0;i<=200;i++){
  if(i)punchTravel(p,dt,move)
  s.t=i/200
  step(dt)
  for(const l of p.limbs){
   assert.ok(Math.min(foot(l).y,foot(l,-.067).y)>-.002,'shoe below floor at '+s.t)
   assert.ok(l.knee.rotation.x>.075&&l.knee.rotation.x<2.5,'knee outside bend range at '+s.t)
  }
  if(i===28){push=foot(back);heel=foot(back,-.067).y}
  if(i>=28&&i<=41)assert.ok(foot(back).distanceTo(push)<.002)
  if(i===34){
   assert.ok(side*p.body.position.x>.02)
   loaded=p.body.position.y
  }
  if(i===41)assert.ok(foot(back,-.067).y>heel+.04)
  if(i===68)plant=foot(front)
  if(i>=68&&i<=110)assert.ok(foot(front).distanceTo(plant)<.002)
  if(i===70){hip=p.body.rotation.y;rib=p.torso.rotation.y}
  if(i===84)approach=strikePoint(p)
  if(i===86){
   s.done=s.landed=true
   assert.ok(contactGap(p)<.002)
   assert.ok(Math.abs(back.fingers.rotation.z)>2)
   assert.ok(strikePoint(p).distanceTo(back.arm.getWorldPosition(new V()))>.55)
   assert.ok(side*p.body.position.x<-.04&&p.body.position.y>loaded+.035)
   assert.ok(-side*hip>.31&&side*(p.body.rotation.y-hip)>0)
   assert.ok(-side*(p.torso.rotation.y-rib)>.025)
   assert.ok(Math.abs(plant.y)<.002&&foot(back).y>.10)
   brace=front.knee.rotation.x
  }
  if(i===88)assert.ok((strikePoint(p).z-approach.z)/(4*dt)>3.8)
  if(i===110)assert.ok(front.knee.rotation.x>brace+.1)
  if(i===140)catchFoot=foot(back)
  if(i>=140&&i<=150)assert.ok(foot(back).distanceTo(catchFoot)<.002)
 }
 assert.ok(Math.abs(push.y)<.002&&Math.abs(catchFoot.y)<.002&&catchFoot.z>plant.z+.13)
})
