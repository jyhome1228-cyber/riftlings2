import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,MeshLambertMaterial} from 'three'
import {createBatcher} from './gpu.js'
import {washroomProps,washroomPose} from './washroom-pose.js'

const batch=createBatcher(new MeshLambertMaterial({vertexColors:true}))
function joint(parent,x=0,y=0,z=0){
 const g=new Group()
 g.position.set(x,y,z);parent?.add(g)
 return g
}
function actor(role){
 const torso=joint(),head=joint(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=joint(torso,.218*j,.505),elbow=joint(arm,0,-.31),hand=joint(elbow,0,-.29)
  return {j,arm,elbow,hand,thumb:joint(hand),fingers:joint(hand),curl(){this.thumb.rotation.set(0,0,0)}}
 })
 return {i:10,torso,head,limbs,role,hp:65,seatBlend:role==='seat'?1:0}
}
test('A seated visitor scrolls, looks down, yields to the startle pose and gives up the phone on a floor change',()=>{
 const assign=washroomProps(batch),o=actor('seat')
 assign(o,o)
 const {root,progress}=o.routine,scroll=[],thumb=[]
 for(let i=0;i<140;i++){
  washroomPose(o,i/60)
  assert.ok(root.visible&&o.head.rotation.x>.7)
  scroll.push(progress.position.y);thumb.push(o.limbs[0].thumb.rotation.z)
  for(const l of o.limbs){
   const grip=o.torso.worldToLocal(l.hand.localToWorld(new Vector3(0,-.068,0)))
   assert.ok(grip.distanceTo(o.routine.tool.position)<.063)
  }
 }
 assert.ok(Math.max(...scroll)-Math.min(...scroll)>.012)
 assert.ok(Math.max(...thumb)-Math.min(...thumb)>.4)
 o.startled=4;washroomPose(o,2.5);assert.ok(!root.visible)
 washroomPose(o,5);assert.ok(root.visible)
 assign(o,actor('clean'))
 assert.ok(!root.visible)
 const next=actor('seat')
 assign(next,next)
 assert.equal(next.routine.root,root)
 assert.equal(root.parent,next.torso)
})
for(const role of ['powder','lip'])test(role+' application follows the cheek or lips and releases both hands for the thrown item',()=>{
 const o=actor(role)
 washroomProps(batch)(o,o)
 const {root,tool,left}=o.routine
 const distance=[]
 for(let i=0;i<300;i++){
  washroomPose(o,i/60)
  assert.ok(root.visible&&left.children.length)
  const tip=tool.localToWorld(new Vector3(0,role==='lip'?.065:.011,0))
  const mark=o.head.localToWorld(role==='lip'?new Vector3(0,.081,.111):new Vector3(-.054,.108,.092))
  distance.push(tip.distanceTo(mark))
  for(const l of o.limbs){
   const grip=o.torso.worldToLocal(l.hand.localToWorld(new Vector3(0,-.068,0)))
   const delta=grip.distanceTo(l.j>0?left.position:tool.position)
   assert.ok(delta<.06,String(delta))
  }
 }
 assert.ok(Math.min(...distance)<.012&&Math.max(...distance)>.18)
 o.holding={};const before=o.limbs[0].arm.quaternion.clone()
 washroomPose(o,5.6)
 assert.ok(!root.visible&&before.equals(o.limbs[0].arm.quaternion))
})
