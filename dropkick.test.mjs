import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Quaternion,Vector3} from 'three'
import {createPose} from './motion.js'
import {beginDive,diveTravel,divePose,landDive,cancelDive} from './dropkick.js'
import {contactGap,strikePoint} from './contact.js'

const point=(node,y=0,z=0)=>node.localToWorld(new Vector3(0,y,z))
const identity=new Quaternion()
const angle=node=>node.quaternion.angleTo(identity)
function rig(i){
 function joint(parent,x=0,y=0){
  const n=new Group()
  parent?.add(n)
  n.position.set(x,y,0)
  return n
 }
 const root=joint(),body=joint(root),torso=joint(body),head=joint(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=joint(torso,j*.218,.505),elbow=joint(arm,0,-.31),hand=joint(elbow,0,-.29)
  const thigh=joint(body,j*.108),knee=joint(thigh,0,-.432)
  return {j,arm,elbow,hand,fingers:joint(hand,0,-.09),thigh,knee,shoe:joint(knee,0,-.417)}
 })
 return {i,root,body,torso,head,limbs,pos:root.position,floor:joint(),hp:100,hit:0,expression(){}}
}
const move=(o,x,z)=>{o.pos.x+=x;o.pos.z+=z}
const toe=l=>point(l.shoe,-.061,.19)
const heel=l=>point(l.shoe,-.061,-.067)
for(const [steps,side,yaw] of [[15,-1,0],[31,1,-1.3]]){
 test('Sprint dropkick pushes off the planted '+(side<0?'left':'right')+' forefoot and recovers heel by heel',()=>{
  const p=rig(0),target=rig(1),state={air:0,rise:0,elapsed:1,look:0,tilt:0}
  const pose=createPose({p,state:()=>state,dist:()=>p.pos.distanceTo(target.pos)})
  const heading=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
  p.root.rotation.y=yaw
  p.sprinting=p.moving=true;p.stride=1
  for(let i=0;i<steps;i++){
   p.pos.addScaledVector(heading,6.65/60)
   state.elapsed+=1/60
   pose(p,1/60)
  }
  target.root.rotation.y=yaw+Math.PI
  target.pos.copy(p.pos).addScaledVector(heading,2.9)
  pose(target,1/60)
  const [left,right]=p.limbs,plant=p.limbs.find(l=>l.j===side)
  const anchor=toe(plant),startHeight=p.body.position.y,startKnee=angle(plant.knee)
  const s=p.swing={type:'발차기',leg:true,running:true,momentum:true,side:-1,t:0,target}
  beginDive(p)
  p.sprinting=p.moving=false
  let replant
  for(let ms=0;ms<=1490;ms+=2){
   const dt=ms?.002:0
   diveTravel(p,dt,move)
   s.t=ms/1000/s.duration
   state.elapsed+=dt
   if(p.down>0)p.down=Math.max(0,p.down-dt)
   pose(p,dt);divePose(p)
   for(const l of p.limbs){
    assert.ok(toe(l).y>-.001&&heel(l).y>-.001,'shoe through floor at '+ms)
    assert.ok(point(l.hand).y>.04&&point(l.fingers,-.073).y>0,'hand through floor at '+ms)
    assert.ok(angle(l.knee)<2.49&&angle(l.shoe)<1.17)
   }
   if(ms>=30&&ms<=66)assert.ok(anchor.distanceTo(toe(plant))<.003,'sliding plant at '+ms)
   if(ms===66){
    assert.ok(p.body.position.y<startHeight-.08&&p.body.position.x*side>.04)
    assert.ok(angle(plant.knee)>startKnee+.25&&heel(plant).y>.06)
   }
   if(ms===192){
    assert.ok(p.body.position.y>1.04&&p.torso.rotation.y*side<-.2)
    assert.ok(p.limbs.every(l=>angle(l.knee)>1.8&&toe(l).y>.5))
   }
   if(ms===328){
    assert.ok(contactGap(p)<.002)
    assert.ok(strikePoint(p).distanceTo(strikePoint(p,{...s,side:1}))<.21)
    assert.ok(p.limbs.every(l=>angle(l.knee)<.7))
    landDive(p,true);s.done=true
    target.pos.addScaledVector(heading,5)
   }
   if(ms===660)assert.ok(point(right.hand).y<.067&&point(left.hand).y>.12&&p.body.position.y>.35)
   if(ms===730)assert.ok(heel(right).y<.025&&heel(left).y>.2&&p.body.position.y<.2)
   if(ms===854)assert.ok(heel(left).y<.015&&heel(right).y>.035)
   if(ms===1100){
    replant=toe(left)
    assert.ok(replant.y<.004&&heel(left).y<.004&&toe(right).y>.07)
   }
   if(ms>=1100&&ms<=1240)assert.ok(toe(left).distanceTo(replant)<.005)
   if(ms===1240)assert.ok(toe(right).y<.004&&heel(right).y<.004&&p.body.position.y>.6)
  }
  assert.ok(p.body.position.y>.83)
 })
}

for(const [air,range,yaw] of [[.72,3.13,0],[.36,1.74,1.18],[.108,.74,-1.75]]){
 test('Airborne dropkick keeps the jump pose, chambers, extends both boots and braces on landing at '+air,()=>{
  const p=rig(0),target=rig(1),state={air,rise:0,elapsed:1,look:0,tilt:0}
  p.root.rotation.y=yaw;target.root.rotation.y=yaw+Math.PI
  target.pos.set(Math.sin(yaw)*range,0,Math.cos(yaw)*range)
  const pose=createPose({p,state:()=>state,dist:()=>p.pos.distanceTo(target.pos)})
  pose(p,.016);pose(target,.016)
  const start=p.body.position.clone()
  const joints=[p.body,p.torso,p.head,...p.limbs.flatMap(l=>[l.thigh,l.knee,l.shoe,l.arm,l.elbow,l.hand])]
  const prior=joints.map(n=>n.quaternion.clone())
  const s=p.swing={type:'날아차기',leg:true,airborne:true,side:-1,t:0,target}
  beginDive(p,air);state.air=0
  let touched=false
  for(let i=0;i<=745;i++){
   const dt=i?.002:0
   diveTravel(p,dt,move)
   const time=i*.002
   s.t=time/s.duration
   state.elapsed+=dt
   pose(p,dt);divePose(p)
   if(i===0)assert.ok(start.distanceTo(p.body.position)<.001)
   if(air===.36&&time<.15)assert.ok(p.body.position.y>1.39,'replayed the grounded crouch')
   for(const [j,n] of joints.entries()){
    assert.ok(n.quaternion.angleTo(prior[j])<(i?.066:.0001),'abrupt joint '+j+' at '+time)
    prior[j].copy(n.quaternion)
   }
   for(const l of p.limbs){
    assert.ok(angle(l.elbow)<2.48&&angle(l.knee)<2.49)
    assert.ok(angle(l.hand)<1.13&&angle(l.shoe)<1.17)
    assert.ok(point(l.shoe,-.056,.18).y>-.006&&point(l.shoe,-.056,-.058).y>-.006)
    assert.ok(point(l.hand,0).y>.04&&point(l.elbow).y>.055)
    if(i===96)assert.ok(angle(l.knee)>1.64,'heel not tucked before extension')
   }
   if(!s.done&&s.t>=s.contact-1e-6){
    assert.ok(contactGap(p)<.002)
    const toe=strikePoint(p),other=strikePoint(p,{...s,side:1})
    assert.ok(toe.distanceTo(other)<.21&&other.y>1.16)
    assert.ok(p.torso.rotation.x< -1.21&&p.limbs.every(l=>angle(l.knee)<.74))
    landDive(p,true);s.done=true
    target.pos.multiplyScalar(3)
   }
   if(time>.71&&time<.84&&point(p.limbs[1].hand).y<.067)touched=true
   if(i===250)assert.ok(p.limbs.every(l=>angle(l.knee)>.96),'no recoil after impact')
  }
  assert.ok(touched&&p.body.position.y>.83)
  cancelDive(p)
  assert.equal(p.swing,null)
 })
}

test('A missed sprint carries farther than a standing jump without extra movement on slow frames',()=>{
 function travel(fast,dt){
  const p=rig(0)
  const s=p.swing={type:'날아차기',leg:true,airborne:true,side:-1,t:0,fast}
  beginDive(p,.34)
  while(s.t<1){
   diveTravel(p,dt,move)
   s.t+=dt/s.duration
   if(!s.done&&s.t>=s.contact){s.t=s.contact;s.done=true;landDive(p,false)}
  }
  return p.pos.z
 }
 const full=travel(true,.033),idle=travel(false,.033)
 assert.ok(full>idle+.7)
 assert.ok(Math.abs(full-travel(true,.008))<.001)
 assert.ok(Math.abs(idle-travel(false,.008))<.001)
})
