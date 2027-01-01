import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3 as V} from 'three'
import {createPose} from './motion.js'
import {contactGap,strikePoint} from './contact.js'

function rig(){
 const add=(parent,x=0,y=0,z=0)=>{
  const part=new Group()
  part.position.set(x,y,z)
  parent.add(part)
  return part
 }
 const root=new Group(),body=add(root),torso=add(body),head=add(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=add(torso,j*.218,.505),elbow=add(arm,0,-.31),hand=add(elbow,0,-.29)
  const thigh=add(body,j*.108),knee=add(thigh,0,-.432)
  return {j,arm,elbow,hand,thigh,knee,shoe:add(knee,0,-.417),fingers:add(hand,0,-.088)}
 })
 const p={root,body,torso,head,limbs,pos:root.position,floor:new Group(),hp:70,hit:0,i:0,time:0,
  expression(t,e,r,line){p.line=line}}
 const state={air:0,tilt:.07,look:.25,rise:0,elapsed:5,throwTime:0,reachTime:0}
 const pose=createPose({p,dist:()=>1,state:()=>state})
 return {p,state,tick:()=>pose(p,1/60)}
}

import {rearPose,rearContact,rearTarget} from './rear-slap.js'

const clear=()=>true
test('Rear slap selects a standing or seated person behind their desk, never through furniture or glass',()=>{
 const {p}=rig(),k=rig().p
 const pick=(blocks=[],visible=clear)=>rearTarget(p,[k],Math.PI,blocks,visible)
 k.pos.z=.87
 const chair=[0,.87,.25,.24]
 chair.item={kind:'chair'}
 assert.equal(pick(),k)
 assert.equal(pick([chair]),null)
 k.seatBlend=1
 assert.equal(pick([chair,[0,1.82,1.03,.49]]),k)
 assert.equal(pick([chair,[0,.41,.48,.01]]),null)
 assert.equal(pick([],()=>false),null)
 assert.equal(rearTarget(p,[k],0,[],clear),null)
 k.root.rotation.y=Math.PI
 assert.equal(pick(),null)
 k.root.rotation.y=0
 k.pos.z=1.51
 assert.equal(pick(),null)
 k.pos.z=.7
 for(const invalid of [{riseAt:1},{down:1},{hp:0},{flight:{}},{windowFlight:{}},{friendly:true}]){
  assert.equal(rearTarget(p,[{...k,...invalid}],Math.PI,[],clear),null)
 }
})

test('Open palm reaches the nape from either side at standing and seated heights, then brakes past it',()=>{
 for(const seatBlend of [0,1])for(const angle of [-60,0,60]){
  const {p,state}=rig(),k=rig().p
  k.i=1;k.pos.z=.655;k.seatBlend=seatBlend;k.root.rotation.y=angle*Math.PI/180
  const pose=createPose({p,state:()=>state,dist:()=>.655})
  const s=p.swing={type:'오른훅',side:-1,rear:true,hardSlap:true,target:k,t:0,duration:.54,contact:.49}
  const {arm,elbow,hand,fingers}=p.limbs[0],nodes=[arm,elbow,hand]
  const previous=nodes.map(n=>n.quaternion.clone())
  for(let i=0;i<=200;i++){
   s.t=i/200;state.elapsed+=.54/200
   pose(k,.54/200);pose(p,.54/200);rearPose(p)
   if(i===51)assert.ok(strikePoint(p).x<-.29)
   if(i===98){
    assert.ok(rearContact(p,[],clear))
    assert.ok(contactGap(p)<.03)
    assert.ok(Math.abs(fingers.rotation.z)<.16)
    assert.ok(k.head.worldToLocal(strikePoint(p)).z<-.06)
    assert.equal(rearContact(p,[[0,.35,.23,.02]],clear),false)
    assert.equal(rearContact(p,[],()=>false),false)
   }
   if(i===125)assert.ok(strikePoint(p).x>.12)
   for(const [j,n] of nodes.entries()){
    if(i)assert.ok(previous[j].angleTo(n.quaternion)<.3,'arm jump at '+seatBlend+' / '+angle+' / '+i)
    previous[j].copy(n.quaternion)
   }
  }
 }
})
