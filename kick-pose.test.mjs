import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {createPose} from './motion.js'
import {agilityPose} from './agility.js'
import {contactGap,strikePoint} from './contact.js'

function actor(i){
 const joint=(parent,x=0,y=0)=>{
  const n=new Group()
  n.position.set(x,y,0)
  parent.add(n)
  return n
 }
 const root=new Group(),body=joint(root),torso=joint(body),head=joint(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=joint(torso,j*.218,.505),elbow=joint(arm,0,-.31),hand=joint(elbow,0,-.29)
  const thigh=joint(body,j*.108),knee=joint(thigh,0,-.432)
  return {j,thigh,knee,shoe:joint(knee,0,-.417),arm,elbow,hand,fingers:joint(hand,0,-.09)}
 })
 return {root,pos:root.position,body,torso,head,limbs,i,hit:0,hp:100,stance:1,combatUntil:20,
  floor:new Group(),expression(){}}
}

const point=n=>n.getWorldPosition(new Vector3())
function fight(){
 const p=actor(0),target=actor(1)
 target.root.rotation.y=Math.PI
 const state={rise:0,look:0,tilt:0,air:0,elapsed:0}
 const pose=createPose({p,dist:()=>.98,state:()=>state})
 return {p,target,tick(t){
  const s=p.swing,dt=s.duration/200
  state.elapsed+=dt
  state.air=s.airborne?s.duration*(1-t):0
  s.t=t
  pose(target,dt);pose(p,dt);agilityPose(p)
 }}
}

test('Flying kick leads with the knee and unfolds the sole while the rear heel and opposite arm balance it',()=>{
 const {p,target,tick}=fight()
 target.pos.z=.98
 p.swing={type:'날아차기',side:-1,leg:true,target,airborne:true,contact:.46,duration:.64}
 const [front,back]=p.limbs
 for(let i=0;i<=200;i++){
  tick(i/200)
  if(i===48){
   assert.ok(point(front.knee).y>p.body.position.y+.13)
   assert.ok(front.knee.rotation.x>2)
  }
  if(i===92){
   assert.ok(contactGap(p)<.002)
   assert.ok(front.knee.rotation.x<1.2&&back.knee.rotation.x>2)
   assert.ok(point(back.shoe).z<-.16)
   assert.ok(point(front.hand).z<-.1)
   assert.ok(point(back.hand).y>p.body.position.y+.43)
   target.pos.z+=2
  }
 }
 assert.ok(p.limbs.every(l=>point(l.shoe).y<.085))
})

test('A missed running jump retracts with the moving hips without whipping the ankle backwards',()=>{
 const {p,tick}=fight()
 p.swing={type:'날아차기',side:-1,leg:true,airborne:true,contact:.46,duration:.64}
 let last
 for(let i=0;i<=200;i++){
  p.pos.z+=5.6*.64/200
  tick(i/200)
  const shoe=p.limbs[0].shoe
  if(i===92)assert.ok(strikePoint(p).y>1.34)
  if(i>92&&i<131)assert.ok(point(shoe).z>p.pos.z+.238)
  if(last)assert.ok(last.angleTo(shoe.quaternion)<.088,'ankle at '+i)
  last=shoe.quaternion.clone()
 }
})

test('Turning back kick extends from the planted leg and the heel travels through the jacket',()=>{
 const {p,target,tick}=fight()
 target.pos.z=.995
 p.swing={type:'뒤돌려차기',side:-1,leg:true,target,contact:.56,duration:.76}
 const [right,left]=p.limbs
 let gathered,angle=0,last=p.body.quaternion.clone()
 for(let i=0;i<=200;i++){
  tick(i/200)
  angle+=last.angleTo(p.body.quaternion)
  last.copy(p.body.quaternion)
  if(i===78)gathered=point(left.hand).distanceTo(point(right.hand))
  if(i===107)assert.ok(strikePoint(p).x>.11)
  if(i===112){
   assert.ok(contactGap(p)<.002)
   assert.ok(right.knee.rotation.x<1.1)
   assert.ok(point(left.hand).distanceTo(point(right.hand))>gathered+.44)
  }
  if(i===117)assert.ok(strikePoint(p).x<-.104)
 }
 assert.ok(angle>Math.PI*2&&p.root.rotation.y===0)
})
