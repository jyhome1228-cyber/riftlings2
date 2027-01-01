import test from 'node:test'
import assert from 'node:assert/strict'
import {actor} from './combat-rig.mjs'
import {createPose} from './motion.js'
import {practiceSpar} from './practice-spar.js'
import {walkMat,stations} from './practice-walk.js'

function fight({touch=false,range=2.9,dt=1/60}={}){
 const p=actor(0),coach=actor(5),events=[],wins=[]
 p.pos.z=range;p.root.rotation.y=Math.PI
 p.phase=coach.phase=0
 const state={air:0,elapsed:15,rise:0,look:0,tilt:0,reachTime:0,throwTime:0}
 const pose=createPose({p,dist:()=>coach.pos.distanceTo(p.pos),state:()=>state})
 const view={x:0,y:0,yaw:0,pitch:.16,sprint:false}
 const spar=practiceSpar({p,coach,state,pose,...walkMat(p,coach,state),touch,
  say(){},complete:(text,delay)=>wins.push([text,delay]),
  impact(o,k,type,blocked){
   events.push({player:o===p,blocked,type,counter:o.swing.counter,hp:k.hp})
   k.hit=blocked?.12:.34;k.guardedHit=blocked;k.react=type
   if(!blocked)k.guardImpact=0
  }})
 const {read,release}=spar
 assert.equal(read().phase,'ready')
 spar.start()
 function step(time=dt){
  for(let i=0;i<Math.round(time/dt);i++){
   state.elapsed+=dt
   spar.step(dt,view)
  }
 }
 function until(fn,timeout=6){
  for(let j=0;j<timeout/dt&&!fn();j++)step()
  assert.ok(fn(),JSON.stringify(read()))
 }
 function press(a=touch?'punch':'left'){spar.act(a,touch?8:'mouse',view)}
 return {step,press,release,read,until,events,wins,p,coach,state,view}
}

test('Coach closes distance, alternates attacks, can win and lets the player retry without advancing',()=>{
 const {read,step,until,events,wins,coach,press}=fight()
 step(.4)
 assert.ok(coach.pos.z>.5)
 until(()=>events.length>=2)
 assert.deepEqual(events.slice(0,2).map(e=>e.type),['오른훅','발차기'])
 assert.equal(read().hp,154)
 until(()=>read().phase==='retry',36)
 assert.equal(read().hp,0)
 press();step(.7)
 assert.equal(read().coachHP,100)
 assert.equal(wins.length,0)
 until(()=>read().round===2)
 assert.equal(read().phase,'fight')
 assert.equal(read().hp,180)
 assert.equal(read().coachHP,100)
})

test('Holding a guard chips health, a timed guard enables exactly one counterpunch',()=>{
 const {read,press,step,events,until,p}=fight()
 press('right')
 until(()=>events.length===1)
 assert.equal(read().hp,179)
 assert.equal(read().counter,false)
 assert.ok(p.guardImpact>0)
 const before=p.pos.z
 step(.3)
 assert.ok(p.pos.z>before)
})

for(const touch of [false,true])test((touch?'Touch':'Mouse')+' perfect guard, reply, jumping opener and chained punches end the fight once',()=>{
 const {read,press,release,events,until,step,wins,p,coach}=fight({touch})
 until(()=>coach.swing&&coach.swing.t>.25)
 press(touch?'guard':'right')
 until(()=>events.length===1)
 assert.equal(read().counter,true)
 assert.equal(read().hp,180)
 press()
 assert.ok(p.swing.counter)
 assert.equal(read().counter,false)
 release(touch?8:'mouse')
 until(()=>!p.swing)
 assert.equal(read().coachHP,68)
 press('jump');step(.12);press()
 assert.ok(p.swing.flyingSide)
 for(let i=0;i<5;i++){press();step(.07)}
 until(()=>read().phase==='won')
 assert.ok(events.some(e=>e.player&&e.type==='날아차기'&&!e.blocked))
 assert.equal(read().coachHP,0)
 assert.equal(wins.length,1)
 press();step(2)
 assert.equal(wins.length,1)
 assert.ok(coach.down>0)
})

test('A guarded flurry draws a real reply, and continuous taps can win after the opening',()=>{
 for(const dt of [1/46,1/60,1/120]){
  const {step,press,read,events}=fight({dt})
  for(let j=0;j<45&&read().phase==='fight';j++){
   press();step(.18)
  }
  assert.ok(events.some(e=>e.player&&e.blocked))
  assert.ok(events.some(e=>!e.player&&e.counter))
  assert.equal(read().phase,'won')
 }
})

test('A swing away from the coach, an early punch and a sidestep do not cause phantom damage',()=>{
 const {press,step,view,until,read,coach}=fight()
 press()
 step(.5)
 assert.equal(read().coachHP,100)
 view.yaw=Math.PI
 press()
 step(.4)
 assert.equal(read().coachHP,100)
 until(()=>coach.swing)
 view.yaw=0;view.x=1;view.sprint=true
 step(.56)
 assert.equal(read().hp,180)
})

test('Coach goes around the empty coffee stand and remains inside the mat',()=>{
 const {coach,p,events,step}=fight()
 coach.pos.set(3.93,0,stations.coffee.z)
 p.pos.set(.52,0,stations.coffee.z)
 for(let i=0;i<255&&!events.length;i++){
  step()
  assert.ok(coach.pos.distanceTo(stations.coffee)>=.4399)
  assert.ok(Math.abs(coach.pos.x)<=4.1)
 }
 assert.ok(events.length)
})
