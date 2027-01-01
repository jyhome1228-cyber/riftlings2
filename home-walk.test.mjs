import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {crowd} from './crowd.js'
import {createBatcher} from './gpu.js'
import {homeWalk} from './home-walk.js'
import {streetBounds,streetClip,arrival} from './street-scene.js'

function game(exitClear){
 const scene=new T.Scene(),sun=new T.DirectionalLight()
 scene.add(sun,new T.HemisphereLight())
 scene.background=new T.Color()
 const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
 }
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,10,8)
 const mesh=(parent,color,x,y,z,w,h,d,geo=cube)=>{
  const m=new T.Mesh(geo,color.isMaterial?color:new T.MeshLambertMaterial({color}))
  parent.add(m)
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  return m
 }
 const oval=(...args)=>mesh(...args,ball)
 const batch=createBatcher(new T.MeshLambertMaterial({vertexColors:true}))
 function actor(i,name,x,z,hp){
  const root=group(scene,x,0,z),torso=group(root),head=group(torso,0,.58)
  const arm=group(torso,-.2,.5,0),elbow=group(arm,0,-.31),hand=group(elbow,0,-.29),fingers=group(hand)
  return {i,name,root,torso,head,hp,pos:root.position,homePos:root.position.clone(),time:0,hit:0,count:0,
   suit:{color:new T.Color()},tag:{firstChild:{},childNodes:[{},{}]},floor:group(scene),limbs:[{arm,elbow,hand,fingers}]}
 }
 const p=actor(0,'박 대리',0,-40,69)
 const occupants=crowd(actor,p,o=>group(o.torso))
 occupants.enter(1)
 const walk=homeWalk({scene,p,occupants,sun,mesh,group,batch,oval,exitClear})
 return {walk,p,occupants,scene}
}

test('Sidewalk is continuous past planters, the crosswalk and the entrance pillars',()=>{
 for(let z=-64;z>=arrival+.29;z-=.056)assert.ok(streetBounds(0,z))
 for(const [x,z] of [[2.8,-68],[-3,-76],[3.06,-93],[5,-100],[0,arrival],[0,-60]])assert.ok(!streetBounds(x,z))
 assert.equal(streetClip({x:0,z:-92},{x:0,z:-96}),1)
 assert.ok(streetClip({x:0,z:-141},{x:0,z:-143})<.6)
 assert.ok(streetClip({x:0,z:-74},{x:-4,z:-74})<.85)
})

for(const talk of [true,false])test('Walking home '+(talk?'with':'without')+' optional conversations',t=>{
 const doc=globalThis.document
 t.after(()=>{globalThis.document=doc})
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})}
 let cleared=false
 const {walk,p,occupants,scene}=game(()=>cleared)
 const {guards,staff,npcs,all}=occupants
 const initial=scene.children.length
 assert.ok(guards.length>0)
 assert.equal(walk.byExit(),false)
 assert.equal(walk.start(),false)
 walk.update(.01)
 assert.equal(initial,scene.children.length)
 cleared=true
 assert.equal(walk.byExit(),true)
 walk.update(.01)
 assert.equal(scene.children.length,initial+1)
 assert.ok(walk.start())
 assert.equal(walk.start(),false)
 assert.equal(walk.byExit(),false)
 assert.equal(p.hp,69)
 assert.equal(guards.length,0)
 assert.equal(all.length,12)
 assert.equal(npcs.length,11)
 assert.equal(walk.finish(),false)
 assert.equal(new Set(staff.map(o=>o.street)).size,7)
 assert.ok(staff.every(o=>o.hp&&o.root.visible&&!o.security))
 const labels=new Set(),areas=new Set()
 function move(o,x,z){
  const pos=o.pos
  if(walk.valid(pos.x+x,pos.z+z))pos.set(pos.x+x,0,pos.z+z)
 }
 const dt=.02
 for(let frame=0;frame<2000&&!walk.nearDoor();frame++){
  move(p,0,-dt*(talk?2.98:5.31))
  walk.update(dt)
  for(const o of npcs){
   o.time=Math.max(0,o.time-dt)
   walk.idle(o,dt,move)
   assert.ok(o.pos.distanceTo(p.pos)>.48,'standing in the path: '+o.name)
   if(frame%18===0){
    walk.pose(o)
    assert.ok(o.limbs[0].arm.quaternion.toArray().every(Number.isFinite))
   }
  }
  if(talk&&walk.label){
   labels.add(walk.label)
   assert.ok(walk.interact())
   assert.ok(!walk.interact())
  }
  areas.add(walk.area)
 }
 assert.equal(areas.size,4)
 assert.equal(labels.size,talk?8:0)
 assert.equal(walk.met,walk.total)
 assert.ok(walk.nearDoor())
 p.hp=0
 assert.ok(!walk.finish())
 p.hp=69
 assert.ok(walk.finish())
 assert.equal(walk.done,true)
 assert.ok(!walk.finish())
})
