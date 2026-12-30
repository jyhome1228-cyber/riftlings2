import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Quaternion,Vector3 as V} from 'three'
import {createPose,carryFrame} from './motion.js'

function rig(i){
 function part(parent,x=0,y=0){
  const n=new Group()
  parent?.add(n)
  n.position.set(x,y,0)
  return n
 }
 const root=part(),body=part(root),torso=part(body),head=part(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=part(torso,j*.218,.505),elbow=part(arm,0,-.31),hand=part(elbow,0,-.29)
  const thigh=part(body,j*.108),knee=part(thigh,0,-.432)
  return {j,arm,elbow,hand,fingers:part(hand,0,-.09),thigh,knee,shoe:part(knee,0,-.417)}
 })
 return {i,body,torso,head,limbs,root,pos:root.position,hit:0,hp:100,expression(){},floor:part()}
}
const palm=l=>l.hand.localToWorld(new V(0,-.056,0))
const tread=l=>l.shoe.localToWorld(new V(0,-.061,.19))
function fixture(kind,npc){
 const p=rig(0),actor=npc?rig(1):p
 const state={air:0,rise:0,look:0,tilt:0,elapsed:0}
 const input=npc?actor:state
 const pose=createPose({p,dist:()=>3,state:()=>state})
 const item=input.holding={kind,bulky:kind!=='coffee',node:new Group(),start:new V(0,.78,.77),rot:new Quaternion()}
 actor.root.rotation.y=npc?1.84:0
 actor.pos.set(2.4,0,3.9)
 return {actor,item,tick(i){
  state.elapsed=i*.002
  input.throwTime=.54-state.elapsed
  if(i===156)input.holding=null
  pose(actor,.002)
 }}
}

for(const npc of [false,true]){
 const role=npc?'Colleague':'Player'
 test(role+' plants the lead shoe and follows through with both hands after a weighted throw',()=>{
  for(const kind of ['chair','monitor','laptop','pot']){
   const {actor,item,tick}=fixture(kind,npc)
   const [rear,lead]=actor.limbs
   let anchor,step,release,previous,back
   for(let i=0;i<=270;i++){
    tick(i)
    const hands=actor.limbs.map(palm)
    if(i===0)anchor=tread(rear)
    assert.ok(tread(rear).distanceTo(anchor)<.001,kind+' rear foot slides at '+i)
    if(i===60){
     back=actor.body.position.x
     assert.ok(back<-.025&&tread(lead).y>.025,kind+' lacks a weight shift')
    }
    if(i===111)step=tread(lead)
    if(i>=111&&i<193)assert.ok(tread(lead).distanceTo(step)<.001,kind+' unstable step '+i)
    if(i<=155){
     const f=carryFrame(actor,item)
     for(const [k,l] of actor.limbs.entries()){
      const spot=f.grip.clone()
      spot.x*=l.j*f.dir
      assert.ok(hands[k].distanceTo(spot.applyQuaternion(f.quaternion).add(f.position))<.002)
     }
    }
    if(i===155){
     release=hands
     assert.ok(actor.body.position.x>back+.075&&actor.body.position.z>.1,kind+' needs more forward drive')
    }
    if(i===173)for(const [k,h] of hands.entries())assert.ok(release[k].y-h.y>.035,kind+' hands stopped at release')
    if(previous)for(const [k,h] of hands.entries())assert.ok(previous[k].distanceTo(h)<.028,kind+' wrist snap at '+i)
    previous=hands
   }
  }
 })
 test(role+' keeps the mug handle attached while winding up and avoids an elbow lock at release',()=>{
  const {actor,item,tick}=fixture('coffee',npc)
  let previous
  for(let i=0;i<=155;i++){
   tick(i)
   const {hand,elbow}=actor.limbs[0]
   const mug=carryFrame(actor,item)
   const handle=new V(.129,.008,0).applyQuaternion(mug.quaternion).add(mug.position)
   assert.ok(handle.distanceTo(hand.localToWorld(new V(0,-.076,0)))<.001)
   if(previous)assert.ok(previous.angleTo(elbow.quaternion)<.065,'elbow snapped at '+i)
   previous=elbow.quaternion.clone()
  }
 })
}
