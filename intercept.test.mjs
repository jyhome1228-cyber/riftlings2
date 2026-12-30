import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {intercept,tacticalGear} from './intercept.js'
import {crowd} from './crowd.js'
import {commute} from './commute.js'
import {streetBounds} from './street-scene.js'

function scenario(market){
 const p={hp:100,pos:new T.Vector3(market?0:4,0,market?-64:-42)}
 let rigs=0,now=0,clear=true
 const shots=[],messages=[],created=[]
 function actor(){
  rigs++
  const root=new T.Group()
  return {root,pos:root.position,homePos:new T.Vector3(),floor:new T.Group(),suit:{color:new T.Color()},
   tag:{firstChild:{},childNodes:[{},{}]}}
 }
 const occupants=crowd(actor,p,()=>new T.Group(),()=>{},null,true)
 const route=commute()
 const valid=market?streetBounds:(x,z)=>z< -41.9&&z> -64.5&&route.valid(x,z)
 const dispute={seize(o){this.actor=o;return true}}
 const detail=intercept({occupants,p,dispute,move(o,dx,dz){
  if(valid(o.pos.x+dx,o.pos.z))o.pos.x+=dx
  if(valid(o.pos.x,o.pos.z+dz))o.pos.z+=dz
 },face(){},canSee:()=>clear,arm(o){
  assert.ok(valid(o.pos.x,o.pos.z))
  created.push(o)
  o.gun=true
 },fire(o,target){
  assert.equal(target,p)
  assert.ok(o.gun&&o.hp&&o.drawTime===0)
  shots.push([now,o.i])
 },warn:t=>messages.push(t)})
 function step(n=1,active=true){
  for(let i=0;i<n;i++){
   now+=.05
   detail.update(active,market,now)
   for(const o of detail.team){
    o.cd-=.05;o.drawTime=Math.max(0,o.drawTime-.05)
    detail.pursue(o,.05,now,active,!dispute.actor&&!p.roll&&!p.dodge)
   }
  }
 }
 return {p,detail,occupants,created,messages,shots,step,dispute,visible(v){clear=v},
  get rigs(){return rigs},get now(){return now}}
}

for(const market of [false,true])test('Ten SWAT waves arm 50 officers using five rigs in '+(market?'market':'crossing'),()=>{
 const s=scenario(market),{step,detail,occupants,created}=s
 step(80,false);assert.equal(created.length,0)
 step(20);assert.equal(created.length,0)
 for(let i=0;i<10;i++){
  step(200)
  assert.equal(detail.wave,i+1)
  assert.equal(detail.deployed,5*(i+1))
  assert.equal(detail.remaining,50-5*i)
  assert.equal(detail.team.length,5)
  assert.equal(s.rigs,5)
  assert.equal(occupants.guards.length,0)
  assert.equal(occupants.staff.length,0)
  assert.equal(occupants.npcs.length,5)
  for(const o of detail.team){
   assert.equal(o.root,created[o.slot].root)
   assert.ok(o.gun&&o.hp>0)
   o.hp=0;o.replaceAt=s.now+4
  }
  step(60)
  assert.equal(created.length,(i+1)*5)
  assert.equal(detail.remaining,45-5*i)
 }
 step(1000)
 assert.equal(created.length,50)
 assert.equal(new Set(created.map(o=>o.name)).size,50)
 assert.equal(detail.remaining,0)
 assert.equal(detail.total,50)
 assert.equal(occupants.all.length,6)
})

test('SWAT advances, observes sight and evasion, pauses on re-entry and spaces its shots',()=>{
 const {detail,p,step,visible,shots,dispute}=scenario(false)
 visible(false)
 step(25)
 const lead=detail.team[0],start=lead.pos.distanceTo(p.pos)
 step(22)
 assert.ok(lead.pos.distanceTo(p.pos)<start)
 step(80);assert.equal(shots.length,0)
 visible(true)
 p.roll=true;step(40)
 assert.equal(shots.length,0)
 p.roll=false
 p.pos.set(4,0,-53)
 step(30,false)
 assert.equal(shots.length,0)
 assert.equal(detail.deployed,5)
 step(45)
 assert.ok(shots.length>0)
 const n=shots.length
 dispute.actor=lead;step(50)
 assert.equal(shots.length,n)
 dispute.actor=null
 p.pos.set(15,0,-62)
 step(100)
 assert.ok(detail.team.some(o=>o.pos.z< -60))
 assert.ok(shots.length>n)
 const gaps=shots.slice(1).map(([time],i)=>time-shots[i][0])
 assert.ok(gaps.every(t=>t>=.78),'No overlapping team shots')
 assert.ok(gaps.some(t=>t<1),'A free teammate fires within one second')
})

test('SWAT equipment follows the aiming hand and reuses the carbine across patrol replacements',()=>{
 const hand=new T.Group(),base={torso:new T.Group(),head:new T.Group(),limbs:[{hand}]}
 function group(parent,x=0,y=0,z=0){
  const node=new T.Group()
  node.position.set(x,y,z);parent.add(node)
  return node
 }
 const kit={group,mesh:(parent,c,...args)=>group(parent,...args),oval:()=>{},batch:()=>{}}
 const first={...base,swat:true}
 tacticalGear(base,first,kit)
 assert.equal(first.gun.parent,hand)
 assert.equal(first.muzzle.parent,first.gun)
 hand.rotation.x=-Math.PI/2
 assert.ok(first.muzzle.getWorldPosition(new T.Vector3()).z>.5)
 first.gun.removeFromParent()
 const second={...base,swat:true}
 tacticalGear(base,second,kit)
 assert.equal(second.gun,first.gun)
 assert.equal(second.muzzle,first.muzzle)
 assert.equal(hand.children.length,1)
 tacticalGear(base,{...base,swat:false},kit)
 assert.equal(hand.children.length,0)
 assert.ok(base.armor.every(g=>!g.visible))
})

test('Lead officer fires from the street before trying to seize a stationary player',()=>{
 for(const market of [false,true]){
  const {step,shots,dispute}=scenario(market)
  step(64)
  assert.ok(shots.length===1&&shots[0][1]===1)
  assert.equal(dispute.actor,undefined)
 }
})
