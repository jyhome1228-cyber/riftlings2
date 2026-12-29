import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,PerspectiveCamera} from 'three'
import {throwLane,openingAt,startFall} from './window-fall.js'
import {collarHold} from './collar.js'

function actor(x,z){
 const root=new Group(),pos=root.position.set(x,0,z)
 const limbs=[-1,1].map(j=>({j,...Object.fromEntries(['arm','elbow','thigh','knee','shoe','fingers'].map(k=>[k,new Group()]))}))
 return {hp:100,pos,root,body:new Group(),torso:new Group(),head:new Group(),limbs}
}
const bay={axis:'x',anchor:{position:new Vector3(.7,2.14,7.97)},width:1.35,exterior:true,broken:true}

test('Exterior breach is local to one bay, clear of the frame and above ground',()=>{
 assert.equal(openingAt([bay],.7,3),bay)
 for(const bad of [{broken:false},{door:true},{axis:'z'},{exterior:false},{anchor:{position:new Vector3(.7,0,4)}}])
  assert.ok(!openingAt([{...bay,...bad}],.7,3))
 assert.ok(!openingAt([bay],.7,1))
 assert.ok(!openingAt([bay],1.19,5))
})
test('Throw lane must clear obstacles, align with the grip and match the camera bearing',()=>{
 const p=actor(.7,5.33),k=actor(.7,5.99)
 const path=(yaw=Math.PI,blocks=[],people=[])=>throwLane(p,k,[bay],4,yaw,blocks,people)
 assert.equal(path().pane,bay)
 assert.ok(!path(0))
 assert.ok(!path(Math.PI,[[.8,7,.28,.25]]))
 assert.ok(!path(Math.PI,[],[actor(.54,6.95)]))
 k.pos.x=.94
 assert.ok(!path())
 k.pos.x=.753
 const shot=path()
 assert.ok(shot.slope>0&&shot.x>.8)
})
test('Falling accelerates below the sill and preserves the level height at different simulation rates',()=>{
 for(const thrown of [true,false])for(const floor of [2,3,6]){
  const ends=[]
  for(const hz of [30,90]){
   const p=actor(.7,thrown?6.4:7.5),flight=startFall(p,floor,0,thrown)
   const camera=new PerspectiveCamera()
   let done=false
   for(let n=0;n<hz*4&&!done;n++){
    done=flight.advance(1/hz)
    flight.frame(camera)
    assert.ok(camera.quaternion.toArray().every(Number.isFinite))
   }
   assert.ok(done&&p.pos.y<-(floor-1)*3.84&&p.pos.z>9)
   ends.push(p.pos)
  }
  assert.ok(ends[0].distanceTo(ends[1])<1e-7)
 }
})
test('Walking extends the lift, but releasing on hit cancels even with the stick held',()=>{
 const p=actor(.7,1),k=actor(.7,1.652),grip=collarHold(p)
 const drive={x:0,y:1,yaw:Math.PI,moving:true,valid:()=>true}
 const tick=()=>grip.step(1/60,()=>{},()=>true,()=>{},drive)
 grip.start(k)
 for(let i=0;i<140;i++)tick()
 assert.ok(grip.latched&&!grip.releasing&&p.pos.z>3.5)
 const pos=p.pos.clone()
 drive.valid=()=>false
 tick()
 assert.ok(pos.equals(p.pos))
 grip.release()
 drive.valid=()=>true
 for(let i=0;i<24;i++)tick()
 assert.ok(!grip.target&&pos.equals(p.pos))
})
