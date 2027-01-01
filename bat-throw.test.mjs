import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Scene,Vector3 as V} from 'three'
import {createPose} from './motion.js'
import {batThrow,canThrowBat} from './bat-throw.js'
import {meleeRack} from './melee-weapons.js'
import {createGolfClub,equipClub} from './golf.js'
import {castGlass} from './glass.js'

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
const clear=()=>true
function setup(z=4,pitch=.145,desks=[],panes=[]){
 const p=actor(0),target=actor(1),state={air:0,rise:0,look:0,tilt:0,elapsed:0}
 const scene=new Scene(),rack=meleeRack(scene,createGolfClub(),new V(0,0,15))
 const old=new V(-.82,0,5.95),node=rack.closest(old,clear).node
 scene.add(p.root,target.root)
 equipClub(node,p);target.pos.z=z
 const pose=createPose({p,dist:()=>p.pos.distanceTo(target.pos),state:()=>state})
 const log=[]
 const toss=batThrow({p,npcs:[target],scene,rack,floors:{clip:()=>1,glassAt:(...v)=>castGlass(panes,...v)},
  tables:{desks},free:clear,clear,hit:(k,f)=>{assert.equal(k,target);assert.equal(node,f.node);log.push('hit')},
  desk:()=>log.push('desk'),glass:()=>log.push('glass'),release:()=>log.push('throw'),land:()=>log.push('floor')})
 assert.ok(canThrowBat(node)&&!canThrowBat(createGolfClub()))
 assert.ok(toss.start(3,0,pitch))
 assert.ok(!toss.start(3,0,pitch))
 const step=(dt=1/60)=>{
  state.elapsed+=dt
  if(p.swing)toss.wind(dt,pose)
  else{pose(p,dt);toss.recover(p)}
  toss.step(dt)
 }
 for(let i=0;i<18;i++)step()
 assert.equal(node.parent,p.root)
 assert.equal(p.club,node)
 step()
 assert.equal(p.swing,null)
 assert.equal(p.club,null)
 assert.equal(node.parent.parent,scene)
 assert.notEqual(rack.closest(old,clear)?.node,node)
 return {log,toss,step,p,node,rack,scene}
}
test('Overhand release sends the carried bat spinning, hits once and returns the mesh to the rack',()=>{
 for(const dt of [1/24,1/60]){
  const {log,toss,step,p,node,rack,scene}=setup()
  const initial=node.quaternion.clone()
  step(dt)
  assert.ok(initial.angleTo(node.quaternion)>.19)
  for(let i=0;i<120&&toss.active;i++)step(dt)
  assert.deepEqual(log,['throw','hit','floor'])
  assert.equal(node.parent,scene)
  const spot=node.localToWorld(new V(0,-.5,0)).setY(0)
  assert.equal(rack.closest(spot,clear).node,node)
  equipClub(node,p);assert.equal(p.club,node)
 }
})
test('A downward toss breaks a desktop; an intervening pane stops a shot at an employee',()=>{
 const desktop={x:0,z:3.7,topY:.755,rect:[0,3.7,1,.49]}
 const pane={anchor:new Group(),width:2,height:2,axis:'x'}
 pane.anchor.position.set(0,1.2,2.85)
 for(const [obstacle,desks,panes] of [['desk',[desktop],[]],['glass',[],[pane]]]){
  const {log,toss,step}=setup(5,.29,desks,panes)
  for(let i=0;i<50&&toss.active;i++)step(1/25)
  assert.deepEqual(log,['throw',obstacle,'floor'])
 }
})
test('A floor change parks an airborne bat on the launch floor without creating another pickup',()=>{
 const {toss,step,node,rack,scene}=setup(10)
 step(.22);toss.reset()
 assert.equal(node.parent,scene);assert.ok(!toss.active)
 rack.enter(4);assert.ok(!node.visible)
 rack.enter(3);assert.ok(node.visible)
 assert.equal(rack.closest(node.position,clear)?.node,node)
})
