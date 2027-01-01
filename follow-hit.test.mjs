import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {contactGap} from './contact.js'
import {followDamage,followHit,followPose,groundTarget} from './follow-hit.js'

function joint(parent,x,y,z){
 const object=new Group()
 parent.add(object)
 object.position.set(x,y,z)
 return object
}
function fighter(x,z,flags={}){
 const root=new Group()
 root.position.set(x,0,z)
 const body=joint(root,0,.91,0),torso=joint(body,0,0,0),head=joint(torso,0,.58,0)
 const hand=joint(torso,.025,.628,.674),shoe=joint(body,.053,.22,.81)
 return {root,pos:root.position,body,torso,head,hp:90,count:1,limbs:[{j:-1,hand,shoe}],...flags}
}
const clear=()=>true
const punch={type:'오른훅',side:-1}
const kick={type:'발차기',side:-1,leg:true}

test('An engaged downed opponent in front of a desk wins the aim, but furniture between the two bodies blocks it',()=>{
 for(const angle of [0,Math.PI/2,-.76]){
  const p=fighter(0,0),x=Math.sin(angle),z=Math.cos(angle)
  const k=fighter(.76*x,.76*z,{down:.67,flight:{range:2}})
  const front=[.41*x,.41*z,.1,.1],back=[1.3*x,1.3*z,.23,.23]
  const choose=(s,blocks,visible=clear)=>groundTarget(p,s,[k],visible,blocks,x,z)
  assert.equal(choose({...kick,glassAim:{distance:1.12}},[back]),k)
  assert.equal(choose({...kick,glassAim:{distance:.65}},[]),null)
  assert.equal(choose(punch,[front]),null)
  assert.equal(choose(punch,[],()=>false),null)
  for(const flag of ['running','airborne','sweeping','dive'])assert.equal(choose({...kick,[flag]:true},[]),null)
  p.root.rotation.y=angle
  const s={...punch,target:k}
  assert.deepEqual(followHit(p,s,[k],clear,[]),{target:k,grounded:true})
  assert.equal(followHit(p,s,[k],clear,[]),null)
  assert.equal(k.down,.67)
  assert.deepEqual(k.flight,{range:2})
 }
})

test('A slipped head can expose the shoulder. A clean dodge to the side, a retreat or a closed door still evades',()=>{
 const p=fighter(0,0),k=fighter(.13,.8)
 k.head.position.x=.24
 for(const attack of [punch,kick]){
  const s={...attack,target:k}
  assert.ok(contactGap(p,s)>.065)
  assert.deepEqual(followHit(p,s,[k],clear,[]),{target:k,grounded:false})
  assert.equal(followHit(p,s,[k],clear,[]),null)
  assert.equal(followHit(p,{...attack,target:k},[k],()=>false,[]),null)
  for(const miss of [fighter(.67,.62),fighter(0,1.82),fighter(0,-.82)]){
   assert.equal(followHit(p,{...attack,target:miss},[miss],clear,[]),null)
  }
 }
 assert.ok(followDamage(24,true)<followDamage(24,false)&&followDamage(24,false)<24)
 assert.equal(followDamage(0,true),0)
})

test('No assistance on bystanders, allies, defeated people, special moves or a previous hit',()=>{
 const p=fighter(0,0)
 for(const flags of [{count:0},{friendly:true},{ally:true},{hp:0},{windowFlight:{}},{flee:{}},{settled:true}]){
  assert.equal(followHit(p,{...punch},[fighter(0,.73,{down:1,...flags})],clear,[]),null)
 }
 for(const flags of [{type:'던지기'},{type:'메치기'},{type:'구르기'},{sweeping:true},{glassAim:{}},{contactHandled:true},{dive:true}]){
  assert.equal(followHit(p,{...punch,...flags},[fighter(0,.73,{down:1})],clear,[]),null)
 }
})

test('The entire weapon sweep has priority and cannot deal a second hit through the fallback',()=>{
 const p=fighter(0,0),k=fighter(0,1.56,{down:.71})
 for(const kind of ['bat','golf','mop']){
  const s={type:'골프채',style:'overhead',club:true,t:.43,weapon:{userData:{kind}},trace:{hits:new Set()}}
  assert.equal(followHit(p,s,[k],clear,[]),null)
  s.t=.64
  assert.deepEqual(followHit(p,s,[k],clear,[]),{target:k,grounded:true})
  assert.equal(followHit(p,{...s,contactHandled:false},[k],clear,[]),null)
 }
})

test('The brief recoil overlays the existing pose and leaves the attack clock and travel intact',()=>{
 const k=fighter(0,.79,{swing:{t:.3},flight:{t:.1},followAt:2})
 followPose(k,2.06)
 assert.ok(Math.abs(k.torso.rotation.y)>.075)
 assert.ok(Math.abs(k.head.rotation.y)>.02)
 followPose(k,2.25)
 assert.equal(k.followAt,null)
 assert.deepEqual(k.flight,{t:.1})
 assert.deepEqual(k.swing,{t:.3})
 assert.equal(k.pos.z,.79)
})
