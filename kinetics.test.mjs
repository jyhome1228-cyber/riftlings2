import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3 as V,Quaternion} from 'three'
import {createPose} from './motion.js'
import {contactGap} from './contact.js'
import {beginDive,divePose,landDive} from './dropkick.js'

function joint(parent,x=0,y=0){
 const n=new Group()
 parent?.add(n)
 n.position.set(x,y,0)
 return n
}
function rig(i){
 const root=joint(),body=joint(root),torso=joint(body),head=joint(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=joint(torso,j*.218,.505),elbow=joint(arm,0,-.31),hand=joint(elbow,0,-.29)
  const thigh=joint(body,j*.108),knee=joint(thigh,0,-.432)
  return {j,arm,elbow,hand,fingers:joint(hand,0,-.09),thigh,knee,shoe:joint(knee,0,-.417)}
 })
 return {i,root,body,torso,head,limbs,pos:root.position,floor:joint(),hp:100,hit:0,expression(){}}
}
function fixture(distance=.695){
 const p=rig(0),target=rig(1)
 const state={air:0,rise:0,look:0,tilt:0,elapsed:0,reachTime:0,throwTime:0}
 target.pos.z=distance;target.root.rotation.y=Math.PI
 const pose=createPose({p,dist:()=>distance,state:()=>state})
 const tick=dt=>{
  state.elapsed+=dt
  pose(target,dt);pose(p,dt)
 }
 return {p,target,state,tick}
}
const at=n=>n.getWorldPosition(new V())
const hingeDistance=(l)=>l.arm.position.distanceTo(new V(0,.505,0))

for(const j of [-1,1])test('pelvis precedes the shoulder and the fist closes on the head, side '+j,()=>{
 const {p,target,tick}=fixture()
 p.stance=1;p.combatUntil=4
 const s=p.swing={type:j<0?'오른훅':'왼훅',side:j,leg:false,target,t:0,duration:.39,contact:.43}
 const l=p.limbs.find(l=>l.j===j),dt=s.duration/200
 const hip=[],ribs=[]
 let hand,rotation
 for(let i=0;i<=200;i++){
  s.t=i/200;tick(dt)
  hip.push(-j*p.body.rotation.y);ribs.push(-j*p.torso.rotation.y)
  assert.ok(Math.abs(hingeDistance(l)-.218)<1e-6)
  if(i===86){
   assert.ok(contactGap(p)<.002)
   assert.ok(l.arm.position.z>.045&&l.arm.position.y>.529)
  }
  const next=at(l.hand)
  if(hand){
   assert.ok(hand.distanceTo(next)<18*dt,'hand jumped at '+i)
   assert.ok(rotation.angleTo(l.arm.quaternion)<.14,'shoulder flipped at '+i)
  }
  hand=next;rotation=l.arm.quaternion.clone()
 }
 const peak=track=>track.indexOf(Math.max(...track))
 assert.ok(peak(hip)+13<peak(ribs))
 p.swing=null;tick(1/60)
 assert.ok(l.arm.position.distanceTo(new V(j*.218,.505,0))<1e-6)
 assert.equal(p.pos.length(),0)
})

test('heavy pickup lowers the hips before both shoulders lift',()=>{
 const {p,state,tick}=fixture()
 state.holding={kind:'chair',bulky:true,node:joint(),start:new V(0,.558,.77),rot:new Quaternion()}
 const hips=[],shoulders=[]
 for(let i=0;i<100;i++){
  state.reachTime=Math.max(0,.78-i/100);tick(.01)
  hips.push(p.body.position.y)
  shoulders.push(Math.min(...p.limbs.map(l=>l.arm.position.y)))
  for(const l of p.limbs)assert.ok(Math.abs(hingeDistance(l)-.218)<1e-6)
 }
 assert.ok(Math.min(...hips)<.70&&shoulders.at(-1)>.532)
 assert.ok(hips.indexOf(Math.min(...hips))<shoulders.findIndex(y=>y>.53))
})

test('dive lands on the boot and rolls over one shoulder before standing',()=>{
 const {p,target,tick}=fixture(.992)
 tick(.01)
 const s=p.swing={type:'발차기',side:-1,leg:true,target,t:0}
 beginDive(p)
 function pose(time){
  s.t=time/s.duration;tick(.01);divePose(p)
  for(const l of p.limbs)assert.ok(Math.abs(hingeDistance(l)-.218)<1e-6)
 }
 pose(s.duration*s.contact)
 assert.ok(contactGap(p)<.002)
 landDive(p,true)
 pose(.682)
 assert.ok(p.limbs[1].arm.position.y-p.limbs[0].arm.position.y>.025)
 assert.ok(p.body.position.y<.38)
 p.down=0;p.tumble=null
 pose(s.duration)
 assert.ok(p.body.position.y>.8)
 for(const l of p.limbs)assert.equal(l.arm.position.z,0)
})

test('The four punch paths roll the forearm under a neutral wrist without stretching either arm segment',()=>{
 for(const beat of [0,1,2,3])for(const j of [-1,1]){
  const {p,target,tick}=fixture()
  p.stance=1;p.combatUntil=4
  const s=p.swing={type:j<0?'오른훅':'왼훅',side:j,beat,leg:false,target,t:0,contact:.43}
  const l=p.limbs.find(l=>l.j===j)
  const heel=()=>l.shoe.localToWorld(new V(0,-.061,-.067)).y
  const pivot=()=>l.shoe.localToWorld(new V(0,-.061,.19))
  let anchor,high=0,peak=0
  for(let i=0;i<=200;i++){
   s.t=i/200;tick(.39/200)
   if(!i)anchor=pivot()
   if(heel()>high){high=heel();peak=s.t}
   assert.ok(pivot().distanceTo(anchor)<.0035)
   assert.ok(Math.abs(hingeDistance(l)-.218)<1e-6)
   assert.ok(Math.abs(at(l.arm).distanceTo(at(l.elbow))-.31)<1e-6)
   assert.ok(Math.abs(at(l.elbow).distanceTo(at(l.hand))-.29)<1e-6)
   assert.ok(Math.abs(l.hand.rotation.y)<.25)
   if(i===86){
    const knuckles=l.hand.localToWorld(new V(0,-.102,0))
    const height=knuckles.y-at(l.elbow).y
    assert.ok(contactGap(p)<.002)
    assert.ok(Math.abs(l.elbow.rotation.y)>.4)
    assert.ok(l.elbow.rotation.y*j*(beat===1?1:-1)>0)
    if(beat===0)assert.ok(Math.abs(height)<.075)
    if(beat===1)assert.ok(height>.25)
    if(beat===2)assert.ok(height<.13)
    if(beat===3)assert.ok(Math.abs(l.elbow.rotation.x)<1.2)
   }
  }
  assert.ok(peak<.43&&high>.05&&heel()<.003)
  assert.ok(Math.abs(l.elbow.rotation.y)<.001)
 }
})
