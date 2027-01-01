import test from 'node:test'
import assert from 'node:assert/strict'
import {actor} from './combat-rig.mjs'
import {collarHold} from './collar.js'
import {createPose} from './motion.js'
import {practiceGrip} from './practice-grip.js'
import {stations,walkMat} from './practice-walk.js'
import {castTime} from './impulse.js'

function setup(distance=.69){
 const p=actor(0),coach=actor(5)
 coach.pos.z=-.35;p.pos.z=coach.pos.z+distance;p.root.rotation.y=Math.PI
 p.phase=coach.phase=0
 const events=[],state={elapsed:0,look:0,tilt:0,rise:0,air:0,onMat:true}
 const {move}=walkMat(p,coach,state)
 const pose=createPose({p,state:()=>state,dist:()=>p.pos.distanceTo(coach.pos)})
 const note=name=>()=>events.push({name,time:state.elapsed,pos:coach.pos.clone()})
 const grip=practiceGrip({p,coach,move,onLift:note('lift'),onDrop:note('drop'),
  onCast:note('cast'),onLand:note('land'),onDone:note('done')})
 function run(seconds,view={},dt=1/60){
  for(let i=0;i<Math.round(seconds/dt);i++){
   state.elapsed+=dt
   grip.step(dt,view,pose,state.elapsed)
  }
 }
 return {p,coach,grip,events,run,move}
}

test('Grip after the combo uses the office approach cone and never grabs at a distance or while armed',()=>{
 const {grip,p,coach,events,run}=setup(1.49)
 assert.equal(grip.fling(),false)
 assert.equal(grip.grab(0),false)
 p.pos.z-=.08
 assert.equal(grip.grab(Math.PI),false)
 p.club={}
 assert.equal(grip.grab(0),false)
 p.club=null
 assert.ok(grip.grab(0))
 assert.equal(grip.phase,'approach')
 run(.4)
 assert.equal(events.length,0)
 run(.5)
 assert.equal(grip.phase,'hold')
 assert.deepEqual(events.map(e=>e.name),['lift'])
 assert.ok(coach.body.position.y>1.08)
 assert.ok(p.pos.distanceTo(coach.pos)<.72)
})

for(const hz of [48,120])test('Buffered throw at '+hz+' Hz waits for the lift, lands once on the mat and recovers',()=>{
 const {grip,p,coach,events,run}=setup()
 assert.ok(grip.grab(0))
 assert.ok(grip.fling())
 assert.equal(grip.fling(),false)
 run(1.1,{},1/hz)
 assert.equal(grip.phase,'flight')
 assert.equal(coach.tumble,'cast')
 assert.ok(coach.body.position.y>1)
 run(.39,{},1/hz)
 assert.equal(grip.phase,'rise')
 assert.ok(coach.body.position.y<.34)
 run(2,{},1/hz)
 assert.deepEqual(events.map(e=>e.name),['lift','cast','land','done'])
 const [,release,contact]=events
 assert.ok(Math.abs(contact.time-release.time-castTime)<1/hz+.0001)
 assert.ok(contact.pos.z< -1.53&&contact.pos.z>=-1.65)
 assert.ok(coach.pos.z>=-1.1)
 assert.ok(coach.body.position.y>.78)
 assert.equal(coach.down,0)
 assert.equal(coach.flight,null)
 assert.equal(grip.active,false)
 assert.equal(grip.phase,'idle')
 assert.equal(coach.hp,100)
 assert.equal(p.hp,100)
})

test('A reader can pause at the throw prompt then carry and throw the coach without disturbing the coffee',()=>{
 const {grip,p,coach,events,run}=setup()
 assert.ok(grip.grab(0))
 run(9)
 assert.equal(grip.phase,'hold')
 run(.6,{x:1,yaw:Math.PI/2})
 assert.ok(p.pos.z>.86&&p.pos.distanceTo(coach.pos)<.72)
 assert.ok(grip.fling())
 run(2.5)
 assert.deepEqual(events.map(e=>e.name),['lift','cast','land','done'])
 assert.ok(coach.pos.x>1.7&&coach.pos.distanceTo(stations.coffee)>.83)
 assert.ok(coach.pos.x<=4.1&&coach.pos.z<=5.6)
})

test('The ordinary office grip still expires when left unattended',()=>{
 const {p,coach,move}=setup()
 const hold=collarHold(p)
 hold.start(coach)
 for(let i=0;i<138;i++)hold.step(1/60,move,()=>true,()=>{},{moving:false})
 assert.equal(hold.phase,'idle')
})
