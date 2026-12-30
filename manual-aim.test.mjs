import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3 as V} from 'three'
import {manualAim} from './manual-aim.js'

function node(parent,x,y,z){
 const n=new Group()
 parent?.add(n);n.position.set(x,y,z)
 return n
}
function rig(x,z){
 const root=node(null,x,0,z),body=node(root,0,.9,0),torso=node(body,0,0,0),head=node(torso,0,.58,0)
 const limbs=[-1,1].map(j=>{
  const arm=node(torso,j*.218,.505,0),elbow=node(arm,0,-.31,0),hand=node(elbow,0,-.29,0)
  const thigh=node(body,j*.108,0,0),knee=node(thigh,0,-.432,0),shoe=node(knee,0,-.417,0)
  return {arm,elbow,hand,thigh,knee,shoe}
 })
 return {root,pos:root.position,body,torso,head,limbs,hp:100}
}
function lens(y=1.3,x=0){
 const camera=new PerspectiveCamera(63,16/9,.05,45)
 camera.position.set(x,y,0)
 return camera
}
const muzzle=new V(.32,1,-1)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

test('Manual aim never pulls a miss toward nearby staff, including security',()=>{
 const camera=lens(),k=rig(.35,-8)
 k.security=true
 const hit=manualAim(camera,muzzle,[k])
 assert.equal(hit.target,null)
 assert.ok(hit.point.equals(new V(0,1.3,-27)))
 assert.ok(camera.quaternion.equals(new Group().quaternion))
 k.pos.x=0
 assert.equal(manualAim(lens(.33),muzzle,[k]).target,null,'between legs')
 assert.equal(manualAim(lens(1.9),muzzle,[k]).target,null,'above head')
})

test('Manual aim follows a moving head, jacket, hips, arm, leg and shoe',()=>{
 const k=rig(0,-5)
 for(const [part,x,y] of [['head',0,1.63],['torso',0,1.3],['hips',0,.85],
    ['arm',.24,1.3],['hand',.218,.74],['leg',-.108,.3],['foot',.108,.04]]){
  const hit=manualAim(lens(y,x),muzzle,[k])
  assert.equal(hit.part,part)
  assert.ok(hit.target===k&&hit.point.z> -5)
  close(hit.point.x,x);close(hit.point.y,y)
 }
 k.torso.rotation.z=.61
 assert.equal(manualAim(lens(1.63),muzzle,[k]).target,null)
 const center=k.head.localToWorld(new V(0,.147,0))
 assert.equal(manualAim(lens(center.y,center.x),muzzle,[k]).part,'head')
})

test('The first actual intersection wins without scoring, including an angled camera and scaled rig',()=>{
 const camera=lens(),near=rig(0,-4),far=rig(0,-10),behind=rig(0,-.6)
 const world={player:rig(0,-2)}
 near.root.scale.setScalar(.91)
 for(const group of [[far,near,behind],[near,behind,far]]){
  const shot=manualAim(camera,muzzle,group,world)
  assert.ok(shot.target===near)
  near.hp=0
  assert.ok(manualAim(camera,muzzle,group,world).target===far)
  near.hp=100
 }
 near.pos.set(3,0,-5)
 camera.lookAt(near.torso.localToWorld(new V(0,.38,0)))
 const shot=manualAim(camera,muzzle,[near,far])
 assert.ok(shot.target===near)
 const ndc=shot.point.clone().project(camera)
 close(ndc.x,0);close(ndc.y,0)
})

test('A desk protects the legs until it collapses and an intact wall blocks the chest',()=>{
 const k=rig(0,-6),desk=[0,-3,1,.55],floors={stationary:[],moving:[]}
 const world={floors,blocks:[desk]}
 const low=()=>manualAim(lens(.46,.108),muzzle,[k],world)
 const high=()=>manualAim(lens(),muzzle,[k],world)
 assert.ok(high().target===k)
 assert.equal(low().target,null);close(low().point.z,-2.45)
 desk.station={collapsed:true}
 assert.ok(low().target===k)
 floors.stationary.push([0,-3,.4,.08,3.5])
 assert.equal(high().target,null);close(high().point.z,-2.92)
 floors.stationary.length=0
 floors.moving.push([0,-2,.41,.01,3])
 assert.equal(high().target,null);close(high().point.z,-1.99)
})

test('Sightline and barrel are independently blocked, with a single glass hit only when unobstructed',()=>{
 const k=rig(0,-6),glass={pane:{},point:new V(0,1.3,-4),distance:4}
 const floors={glassAt:(from,dx,dz,span)=>from===muzzle||span<4?null:glass}
 const world={floors,blocks:[]}
 const fire=()=>manualAim(lens(),muzzle,[k],world)
 const pane=fire()
 assert.ok(pane.glass===glass&&!pane.target)
 close(pane.point.z,-4)
 world.blocks.push([.24,-2,.07,.08,2])
 const blocked=fire()
 assert.ok(!blocked.target&&!blocked.glass)
 close(blocked.point.z,-1.92)
 floors.glassAt=()=>null
 assert.equal(fire().target,null)
 world.blocks.length=0
 assert.ok(fire().target===k)
})

test('Mounted props stop the shot, but removing the physics body restores the line of fire',()=>{
 const k=rig(0,-5),mount={world:{},position:new V(0,1.28,-2.2),shapes:[{halfExtents:new V(.4,.24,.035)}]}
 const fire=()=>manualAim(lens(),muzzle,[k],{items:[{mount}]})
 assert.equal(fire().target,null);close(fire().point.z,-2.165)
 mount.world=null
 assert.ok(fire().target===k)
})
