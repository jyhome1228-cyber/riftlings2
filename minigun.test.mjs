import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createMinigun} from './minigun.js'
import {frameShoulder} from './shoulder.js'
import {createPose} from './motion.js'

function actor(){
 const group=(parent,x=0,y=0,z=0)=>{
  const child=new T.Group()
  parent?.add(child)
  child.position.set(x,y,z)
  return child
 }
 const root=group(),body=group(root),torso=group(body),head=group(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=group(torso,j*.218,.505),elbow=group(arm,0,-.31),hand=group(elbow,0,-.29)
  return {j,arm,elbow,hand,fingers:group(hand,0,-.09),shoe:group(),thigh:group(body,j*.108),knee:group()}
 })
 const gun=createMinigun()
 root.add(gun)
 return {i:0,hp:100,root,body,head,torso,limbs,pos:root.position,gun,hit:0,phase:0,floor:group(),expression(){}}
}

test('Rotary display fits the executive shelf, sharing meshes but not spin state with the carried gun',()=>{
 const display=createMinigun(true),gun=createMinigun()
 const bounds=new T.Box3().setFromObject(display,true)
 for(const [axis,max] of [['x',.71],['y',.22],['z',.17]]){
  assert.ok(bounds.max[axis]<=max&&bounds.min[axis]>=-max)
 }
 assert.ok(display.children[0].geometry===gun.children[0].geometry)
 assert.ok(display.children[1]!==gun.userData.rotor)
 assert.equal(gun.children.filter(m=>m.isMesh).length,3)
})

test('Both grips stay in the hands during hip fire and the actual muzzle projects inside the shoulder view',()=>{
 const p=actor(),state={gunMode:true,elapsed:0,air:0,look:0,tilt:0,rise:0}
 const pose=createPose({p,state:()=>state,dist:()=>1})
 const camera=new T.PerspectiveCamera(56,1,.047,90)
 const {rotor,muzzle}=p.gun.userData
 for(let i=0;i<240;i++){
  const age=state.elapsed=i/60
  p.root.rotation.y=Math.PI-.3
  p.stride=i>=60&&i<180?1:0;p.moving=!!p.stride
  p.phase=age*8
  if(i<120&&i%4===0)p.kickback=.14
  pose(p,1/60)
  for(const {j,hand} of p.limbs){
   const centre=hand.localToWorld(new T.Vector3(-j*.041,-.065,0))
   const grip=p.gun.localToWorld(j<0?new T.Vector3(0,.197,-.123):new T.Vector3(.184,.205,.153))
   assert.ok(centre.distanceTo(grip)<.001,'grip '+j+' gap '+centre.distanceTo(grip)+' at '+i)
  }
  if(i===90){
   assert.ok(rotor.rotation.z>0)
   assert.ok(p.gun.userData.rpm>30)
   for(const aspect of [390/844,16/9]){
    camera.aspect=aspect;camera.updateProjectionMatrix()
    frameShoulder(camera,p.pos,.3,.16,0,0,0,false,true,()=>1,()=>1,null,true)
    const q=muzzle.getWorldPosition(new T.Vector3()).project(camera)
    assert.ok(Math.abs(q.x)<.95&&Math.abs(q.y)<.95&&q.z>0&&q.z<1)
   }
  }
 }
 assert.ok(p.gun.userData.rpm<.01)
})
