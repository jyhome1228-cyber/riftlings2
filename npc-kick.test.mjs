import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {tryFlyingKick,kickHeight} from './npc-kick.js'
import {createPose} from './motion.js'
import {contactGap} from './contact.js'
import {roster} from './tenants.js'

function actor(i){
 function node(parent,x=0,y=0){
  const n=new Group()
  n.position.set(x,y,0)
  parent?.add(n)
  return n
 }
 const root=node(),body=node(root),torso=node(body),head=node(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=node(torso,j*.218,.505),elbow=node(arm,0,-.31),hand=node(elbow,0,-.29)
  const thigh=node(body,j*.108),knee=node(thigh,0,-.432)
  return {arm,elbow,hand,fingers:node(hand,0,-.09),j,thigh,knee,shoe:node(knee,0,-.417)}
 })
 return {i,hp:80,count:1,hit:0,root,body,torso,head,limbs,pos:root.position,floor:node(),expression(){}}
}
test('Only designated employees can leap, after speaking and inside the approach range',()=>{
 const player=actor(0)
 for(const floor of [2,3,4,5,6]){
  const list=roster(floor)
  const attacks=list.filter((r,i)=>tryFlyingKick({...r,i:i+1,count:1},player,5,1.95))
  assert.ok(attacks.length>0&&attacks.length<list.length/2)
  if(floor===3)assert.ok(attacks.some(o=>o.responder))
 }
 for(const d of [0,1.53,2.17,4,NaN])assert.equal(tryFlyingKick(actor(4),player,5,d),false)
 for(const flag of ['swing','down','flight','security','unarmedGuard','seatBlend','holding','throwTime','client','golf','riseAt','cd','hit'])
  assert.equal(tryFlyingKick({...actor(4),[flag]:1},player,5,1.89),false)
 const o=actor(4)
 o.quietUntil=5
 assert.ok(!tryFlyingKick(o,player,4.99,1.89))
 assert.ok(tryFlyingKick(o,player,5,1.89))
 assert.ok(o.time>o.swing.duration&&o.msg.length&&o.swing.contact*o.swing.duration>=.4)
 const first=o.msg
 o.swing=null;o.cd=0
 assert.ok(!tryFlyingKick(o,player,7,1.89))
 assert.ok(tryFlyingKick(o,player,15,1.89))
 assert.notEqual(o.msg,first)
})

test('the push and landing compression follow the airborne velocity at ground contact',()=>{
 const h=1e-5
 for(const t of [.155,.758]){
  const a=(kickHeight(t)-kickHeight(t-h))/h
  const b=(kickHeight(t+h)-kickHeight(t))/h
  assert.ok(Math.abs(a-b)<.002)
  assert.ok(Math.abs(a)>2.6)
 }
})

test('The NPC jumps independently of player airtime and makes sole contact at 43%',()=>{
 for(const distance of [1.54,1.86,2.16]){
  const p=actor(0),o=actor(4),state={rise:0,air:0,elapsed:0,look:0,tilt:0}
  p.pos.z=distance;p.root.rotation.y=Math.PI
  const pose=createPose({p,state:()=>state,dist:a=>p.pos.distanceTo(a.pos)})
  const foot=j=>o.limbs[j].shoe.getWorldPosition(new Vector3()).y
  assert.ok(tryFlyingKick(o,p,5,distance))
  const swing=o.swing,dt=swing.duration/100
  for(let i=0;i<=100;i++){
   if(i>0&&i<=43){
    const left=Math.max(dt,(swing.contact-swing.t)*swing.duration)
    o.pos.z+=Math.min(6*dt,(p.pos.z-o.pos.z-.98)*dt/left)
   }
   swing.t=i/100
   state.elapsed+=dt
   pose(p,dt);pose(o,dt)
   if(i===9)assert.ok(o.body.position.y<.80&&foot(1)<.066)
   if(i===43){
    assert.ok(contactGap(o)<.002)
    assert.ok(foot(0)>1.1&&foot(1)>.6&&o.body.position.y>1.17)
   }
   if(i===84)assert.ok(o.body.position.y<.8&&foot(1)<.07)
   if(i===100)assert.ok(foot(0)<.07&&foot(1)<.07)
  }
 }
})
