import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,MeshStandardMaterial,Vector3,Box3} from 'three'
import {tailoredLimb} from './detail.js'
import {createPose} from './motion.js'

function at(parent,x=0,y=0,z=0){
 const node=new Group()
 node.position.set(x,y,z)
 parent.add(node)
 return node
}
function seatedPlayer(){
 const root=new Group(),body=at(root,0,.91),torso=at(body),head=at(torso,0,.58)
 root.position.set(-2.17,0,3.05)
 root.rotation.y=Math.PI
 const limbs=[-1,1].map(j=>{
  const arm=at(torso,j*.218,.505),elbow=at(arm,0,-.31),hand=at(elbow,0,-.29)
  const fingers=at(hand,0,-.088),thigh=at(body,j*.108),knee=at(thigh,0,-.432),shoe=at(knee,0,-.417)
  return {arm,elbow,hand,fingers,thigh,knee,shoe,j}
 })
 const p={root,pos:root.position,head,body,torso,limbs,hit:0,expression(){},i:0,floor:new Group()}
 const state={seated:true,seatX:-2.17,elapsed:.45,rise:0,crouch:false,air:0,gunMode:false,guarded:false,look:0,tilt:0,reachTime:0,throwTime:0}
 const pose=createPose({p,dist:()=>0,state:()=>state})
 return {p,state,pose}
}
test('Seated typing and mouse hands stay over the desktop as the player breathes',()=>{
 const {p,state,pose}=seatedPlayer()
 for(let t=0;t<3;t+=.03){
  state.elapsed=t;state.look=.15*Math.sin(t)
  pose(p,.03)
  for(const {j,hand,fingers} of p.limbs){
   const wrist=hand.getWorldPosition(new Vector3())
   const fingertip=fingers.localToWorld(new Vector3(0,-.08,0))
   const x=state.seatX+(j<0?.343:-.109)
   assert.ok(Math.abs(x-wrist.x)<.019)
   assert.ok(fingertip.y>.799&&fingertip.y<.866)
   assert.ok(fingertip.z<wrist.z-.13)
  }
 }
})
test('Release from the seat reaches a finite standing pose for all joints',()=>{
 const {p,state,pose}=seatedPlayer()
 state.seated=false
 for(let i=0;i<=60;i++){
  state.rise=1-i/60
  state.elapsed+=1/60
  p.pos.x=state.seatX+i/60*1.54
  pose(p,1/60)
  p.root.updateMatrixWorld()
  p.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 }
 assert.ok(p.body.position.y>.875)
})
test('All tailored shells have complete vertex attributes and smooth outward normals',()=>{
 for(const [kind,length,width] of [['arm',.31,.154],['elbow',.279,.125],['thigh',.43,.196],['knee',.41,.151]]){
  for(const sign of [-1,1]){
   const mesh=tailoredLimb(new Group(),new MeshStandardMaterial(),length,width,sign,kind)
   const {position,uv,normal}=mesh.geometry.attributes
   assert.equal(uv.count,position.count)
   assert.equal(normal.count,position.count)
   assert.ok(normal.array.every(Number.isFinite))
   const box=new Box3().setFromObject(mesh)
   assert.ok(box.max.y>0&&box.min.y<-.93*length)
   let valid=0
   for(let i=0;i<position.count;i++)if(position.getX(i)*normal.getX(i)+position.getZ(i)*normal.getZ(i)>0)valid++
   assert.ok(valid>position.count*.85)
  }
 }
})
