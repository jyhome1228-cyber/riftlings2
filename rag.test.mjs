import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {prepare,collapse,clearRagdolls,simulate,toss,retrieve} from './rag.js'

function node(parent,x=0,y=0,z=0){
 const n=new Group()
 n.position.set(x,y,z)
 parent?.add(n)
 return n
}
function actor(x=0){
 const root=node(null,x),body=node(root,0,.91),torso=node(body),head=node(torso,0,.58)
 const limbs=[-1,1].map(side=>{
  const arm=node(torso,.218*side,.505),elbow=node(arm,0,-.31)
  const thigh=node(body,.125*side),knee=node(thigh,0,-.432)
  return {arm,elbow,thigh,knee}
 })
 return {root,body,torso,head,limbs}
}
function pose(o){
 const result=[]
 o.root.traverse(n=>result.push(...n.position.toArray(),...n.quaternion.toArray()))
 return result
}
function advance(n,dt=1/60){
 for(let i=0;i<n;i++)simulate(dt)
}
const station={},block=[4,0,.6,.4,.75]
block.station=station
prepare([block],[],[])
const world=station.collider.world,initial=world.bodies.length

test('A short fall comes to rest, releasing the solver and ignoring later contacts',()=>{
 const o=actor(),before=pose(o)
 collapse(o,0)
 assert.equal(world.constraints.length,10)
 assert.equal(world.bodies.length,initial+11)
 advance(17)
 assert.notDeepEqual(pose(o),before)
 assert.equal(o.settled,false)
 advance(100)
 assert.ok(o.body.position.y<.36,'hip landed near floor at '+o.body.position.y)
 assert.ok(o.settled)
 assert.equal(world.constraints.length,0)
 assert.equal(world.bodies.length,initial)
 const after=pose(o)
 const cup=node(null,o.body.position.x,1.7,o.body.position.z)
 const prop=toss(cup,new Vector3(0,-5,0),{kind:'coffee'})
 advance(40)
 assert.ok(prop.position.y<.2)
 retrieve(prop)
 advance(60)
 assert.deepEqual(pose(o),after)
})

test('Overlapping knockouts retire independently, even with slow render frames',()=>{
 const a=actor(),b=actor(.02)
 collapse(a,0,2)
 simulate(1)
 assert.equal(a.settled,false,'a long frame is not a full second of physics')
 advance(39,1/90)
 collapse(b,Math.PI)
 advance(102,1/90)
 assert.equal(a.settled,true)
 const after=pose(a)
 advance(100,1/90)
 assert.equal(b.settled,true)
 assert.deepEqual(pose(a),after)
 assert.equal(world.constraints.length,0)
 assert.equal(world.bodies.length,initial)
})

test('Changing floors mid-impact detaches every old limb before reusing a rig',()=>{
 const a=actor(),b=actor(-2)
 collapse(a,Math.PI/2)
 collapse(b,0)
 advance(3)
 clearRagdolls()
 assert.equal(world.constraints.length,0)
 assert.equal(world.bodies.length,initial)
 a.body.position.set(0,.91,0)
 const fresh=pose(a)
 advance(80)
 assert.deepEqual(pose(a),fresh)
})

test('Idle fixtures do not advance Cannon, but the first toss immediately does',()=>{
 const before=world.stepnumber
 advance(60)
 assert.equal(world.stepnumber,before)
 const b=toss(node(null,0,1.8,0),new Vector3(0,-1,0),{kind:'coffee'})
 simulate(1/30)
 assert.ok(world.stepnumber>before)
 retrieve(b)
})
