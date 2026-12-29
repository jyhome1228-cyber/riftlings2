import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {scatterWitnesses,withdraw,frightenedPose} from './response.js'
import {tryFlyingKick} from './npc-kick.js'
import {riseFromDesk} from './scene-story.js'
import {roster} from './tenants.js'

function actor(i,x=1,z=0){
 const root=new Group(),pos=root.position.set(x,0,z)
 return {i,root,pos,homePos:pos.clone(),record:{},hp:80,torso:new Group(),head:new Group(),
  limbs:[-1,1].map(j=>({j,arm:new Group(),elbow:new Group()}))}
}
const clear=()=>true,move=(o,x,z)=>{o.pos.x+=x;o.pos.z+=z}

test('Two visible bystanders scatter, leaving the victim, designated responders and distant desks alone',()=>{
 const p=actor(0,0),victim=actor(3),hidden=actor(6),far=actor(9,5.66)
 const skipped=['responder','join','golf','client','role','security','reinforcement','holding','swing',
  'flight','hit','down','count','riseAt'].map(key=>({...actor(3),[key]:1}))
 const witnesses=[{...actor(2),mz:true,witness:{}},actor(12),actor(15)]
 const see=(from,to)=>from!==victim.pos||to!==hidden.pos
 const ineligible=[...skipped,victim,far,hidden,{...actor(3),hp:0},{...actor(3),safeUntil:11}]
 assert.equal(scatterWitnesses([...ineligible,...witnesses],p,victim,10,see),2)
 assert.ok(ineligible.every(o=>!o.flee))
 const [a,b,c]=witnesses
 assert.ok(a.flee&&a.msg&&a.time&&b.flee&&b.msg&&!c.flee)
 assert.ok(!a.witness&&a.nextWitness>a.flee.end)
 assert.equal(scatterWitnesses([a,b],p,victim,10.2,clear),0)
})

test('Seated witness finishes standing before flight, then stops at a new home with a cooldown',()=>{
 const p=actor(0,0),o=actor(3,2)
 o.seatBlend=1;o.seat={x:2,z:0,exitX:1.2,exitZ:.66}
 const victim=actor(1),dt=1/60
 assert.equal(scatterWitnesses([o],p,victim,2,clear),1)
 const {at,end}=o.flee
 let calls=0
 const step=(o,x,z)=>{
  assert.ok(!o.seatBlend&&!o.riseAt&&o.record.stood)
  calls++;move(o,x,z)
 }
 for(let i=1;i<=(end-2)*60;i++){
  const now=2+i*dt
  assert.ok(withdraw(o,p,now,dt,step))
  if(now<at)assert.equal(calls,0)
 }
 assert.ok(calls>60&&o.pos.distanceTo(p.pos)>5)
 assert.equal(withdraw(o,p,end+dt,dt,step),false)
 assert.ok(!o.flee&&o.home===o.pos.z&&o.homePos.equals(o.pos))
 o.pos.set(1,0,0)
 assert.equal(scatterWitnesses([o],p,victim,end+1,clear),0)
 assert.equal(scatterWitnesses([o],p,victim,o.safeUntil+.01,clear),1)
})

test('Withdrawal changes direction at a blocked aisle and yields to a direct hit or fight assignment',()=>{
 const p=actor(0,0),o=actor(3)
 scatterWitnesses([o],p,actor(1),0,clear)
 const {at,side}=o.flee
 for(let i=0;i<24;i++)withdraw(o,p,at+i/60,1/60,()=>{})
 assert.equal(o.flee.side,-side)
 assert.ok(o.pos.x===1&&!o.moving)
 for(const key of ['count','swing','flight','down','holding','join']){
  const interrupted={...o,[key]:1}
  assert.equal(withdraw(interrupted,p,at+.5,.016,move),false)
  assert.ok(!interrupted.flee)
 }
})

test('Fear covers the face first and looks back later, without changing a seated or struck pose',()=>{
 function pose(t,flags={}){
  const o={...actor(3),flee:{at:2,side:-1},...flags}
  frightenedPose(o,2+t)
  return o
 }
 const start=pose(.19),glance=pose(1.15)
 assert.ok(start.torso.rotation.x>.24&&start.head.rotation.x>.2)
 assert.ok(start.limbs.every(l=>l.arm.rotation.x< -1&&l.arm.rotation.z*l.j>.28&&l.elbow.rotation.x<-.5))
 assert.ok(glance.head.rotation.y<-.7&&glance.limbs.every(l=>!l.arm.rotation.x))
 for(const key of ['seatBlend','riseAt','down','hit','count']){
  assert.equal(pose(.19,{[key]:1}).torso.rotation.x,0)
  assert.equal(pose(1.15,{[key]:1}).head.rotation.y,0)
 }
 assert.equal(pose(1.59).head.rotation.y,0)
})

test('A clear run-up extends only the upper flying kick range and preserves warning and recovery gates',()=>{
 const p=actor(0,0),fighter=()=>({...actor(7),responder:true,count:1})
 assert.equal(tryFlyingKick(fighter(),p,8,2.17),false)
 for(const d of [1.53,2.651,NaN])assert.equal(tryFlyingKick(fighter(),p,8,d,true),false)
 for(const stop of [{count:0},{quietUntil:9},{down:1},{holding:{}},{flying:false},{cd:.1},{seatBlend:.1}])
  assert.equal(tryFlyingKick({...fighter(),...stop},p,8,2.4,true),false)
 const o=fighter()
 assert.ok(tryFlyingKick(o,p,8,2.65,true))
 assert.ok(o.swing.target===p&&o.swing.airborne&&o.msg&&o.time>o.swing.duration)
 assert.equal(o.swing.type,'날아차기')
 o.swing=null;o.cd=0
 assert.equal(tryFlyingKick(o,p,9,2.65,true),false)
 assert.ok(tryFlyingKick(o,p,o.nextFlyingKick,1.54,true))
})

test('The 3F outer witness clears the chair backs before turning into the side aisle',()=>{
 const person=roster(3).find(o=>o.seat?.x===-4.25&&!o.responder)
 const p=actor(0,-.85,3.29),victim=actor(1,-.33,1.92)
 const blocks=[]
 for(const x of [-4.25,-2.17,2.17,4.25])for(const z of [-4.8,-1.35,2.1,5.55])
  blocks.push([x,z,1.03,.49],[x,z+.95,.25,.24])
 function moveInOffice({pos},dx,dz){
  const free=(x,z)=>Math.abs(x)<5.94&&!blocks.some(([a,b,w,h])=>Math.abs(x-a)<w+.21&&Math.abs(z-b)<h+.2)
  if(free(pos.x+dx,pos.z))pos.x+=dx
  if(free(pos.x,pos.z+dz))pos.z+=dz
 }
 for(const dt of [1/60,1/30,.05]){
  const o={...actor(12,person.x,person.z),...person,seatBlend:1}
  assert.equal(scatterWitnesses([o],p,victim,0,clear),1)
  for(let t=0;t<3;t+=dt)withdraw(o,p,t,dt,moveInOffice)
  assert.ok(!o.flee&&o.record.stood)
  assert.ok(o.pos.x< -5.49&&o.pos.z<o.seat.exitZ-1)
 }
})

test('Taking a hit during a startled rise releases the witness to the normal stand and fight path',()=>{
 const o={...actor(3,2),seatBlend:1,seat:{x:2,z:0,exitX:.74,exitZ:.66}}
 const p=actor(0,0)
 scatterWitnesses([o],p,actor(1),0,clear)
 for(let i=0;i<30;i++)withdraw(o,p,i/60,1/60,move)
 assert.ok(o.seatBlend>0&&o.seatBlend<1)
 o.count=1
 assert.equal(withdraw(o,p,.5,1/60,move),false)
 assert.ok(!o.flee&&o.riseAt)
 for(let i=0;i<75;i++)riseFromDesk(o,1/60)
 assert.ok(o.record.stood&&!o.seatBlend&&!o.riseAt&&o.count)
 assert.ok(tryFlyingKick({...o,flying:true},p,5,1.89))
})
