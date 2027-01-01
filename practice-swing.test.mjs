import assert from 'node:assert/strict'
import test from 'node:test'
import {Scene,Vector3} from 'three'
import {actor} from './combat-rig.mjs'
import {createPose} from './motion.js'
import {practiceSwing} from './practice-swing.js'
import {practiceThrows} from './practice-throws.js'
import {walkMat} from './practice-walk.js'

function drill(distance,yaw=0){
 const p=actor(0),coach=actor(5),scene=new Scene()
 scene.add(p.root,coach.root)
 const home=coach.pos.set(0,0,-.35).clone()
 p.pos.copy(home).add(new Vector3(-Math.sin(yaw)*distance,0,Math.cos(yaw)*distance))
 p.root.rotation.y=Math.PI-yaw
 p.phase=0
 const state={elapsed:0,air:0,rise:0,look:0,tilt:0,holding:null,throwTime:0,reachTime:0}
 const {move,walk}=walkMat(p,coach,state)
 const pose=createPose({p,dist:()=>coach.pos.distanceTo(p.pos),state:()=>state})
 const events=[]
 const props=practiceThrows({p,coach,state,scene,
  hit:()=>events.push('thrown'),miss:()=>events.push('missed')})
 props.place('bat',p.pos)
 const bat=practiceSwing({p,coach,state,move,pose,
  hit(count,point){
   assert.equal(count,events.length+1)
   assert.equal(p.swing.trace.hits.size,1)
   assert.ok(p.swing.trace.hits.has(coach))
   if(point)assert.ok(point.y>.47&&point.y<1.8)
   coach.hit=.34
   coach.react='골프채'
   events.push(p.swing.style)
  },
  done(){
   assert.equal(p.swing,null)
   events.push('ready')
  }})
 function step(seconds,dt=1/60,view=yaw){
  for(let i=0;i<Math.ceil(seconds/dt);i++){
   state.elapsed+=dt
   walk(dt,{x:0,y:0,yaw:view,pitch:.16})
   coach.pos.lerp(home,1-Math.exp(-dt*9))
   coach.hit=Math.max(0,coach.hit-dt)
   if(p.swing?.batThrow)props.wind(dt,pose)
   else if(p.swing?.club)bat.step(dt,view)
   else pose(p,dt)
   pose(coach,dt)
   props.step(dt)
  }
 }
 assert.equal(bat.press(yaw),false)
 assert.ok(props.pick('bat'))
 step(.16)
 return {bat,p,coach,props,events,step}
}

test('One swing counts once and the coach recovers before the next left click',()=>{
 const {bat,p,step,events,props}=drill(1.46)
 assert.ok(bat.press(0))
 step(.9)
 assert.equal(p.swing,null)
 assert.equal(bat.hits,1)
 assert.ok(bat.press(0))
 step(2)
 assert.deepEqual(events,['sweep','overhead'])
 assert.ok(bat.press(0))
 step(1.1)
 assert.deepEqual(events,['sweep','overhead','sweep','ready'])
 assert.equal(bat.press(0),false)
 props.dispose()
})

test('Three rapid presses produce three separate contacts before the close-range throw',()=>{
 for(const [d,yaw,rate] of [[.67,0,48],[.67,2.97,48],[.73,Math.PI,60],[1.25,-1.3,90],[1.735,0,120],[2.1,0,60]]){
  const {bat,p,step,events,props}=drill(d,yaw)
  assert.ok(bat.press(yaw))
  assert.ok(bat.press(yaw))
  assert.equal(bat.finishing,false)
  assert.ok(bat.press(yaw))
  assert.ok(bat.finishing)
  assert.equal(bat.press(yaw),false)
  assert.equal(bat.hits,0)
  step(3,1/rate)
  assert.deepEqual(events,['sweep','outward','sweep','ready'])
  assert.equal(p.club.userData.profile,'baseball')
  assert.ok(props.toss('bat',Math.PI-yaw))
  step(1.9,1/rate)
  assert.equal(p.club,null)
  assert.equal(bat.hits,3)
  assert.equal(events.at(-1),'thrown')
  props.dispose()
 }
})

test('The player must approach and face the coach, and looking away cancels queued strokes',()=>{
 const {bat,p,step,events,props}=drill(3.5)
 assert.equal(bat.press(0),false)
 p.pos.z=1
 assert.equal(bat.press(Math.PI),false)
 assert.ok(bat.press(0))
 assert.ok(bat.press(0))
 step(2,1/60,Math.PI)
 assert.deepEqual(events,['sweep'])
 assert.equal(bat.hits,1)
 assert.equal(p.swing,null)
 props.dispose()
})
