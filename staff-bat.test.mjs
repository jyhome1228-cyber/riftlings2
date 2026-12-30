import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Scene,Vector3,Box3} from 'three'
import {roster} from './tenants.js'
import {createGolfClub,equipClub} from './golf.js'
import {meleeRack} from './melee-weapons.js'
import {rush} from './sprinter.js'
import {swingAtPlayer} from './staff-bat.js'
import {confrontation} from './confrontation.js'
import {weaponSwing} from './club-combat.js'

const clear=()=>true,noop=()=>{}
function actor(record={}){
 const root=new Group()
 return {...record,record,root,pos:root.position,cd:0,hp:90}
}
test('Standing staff carry and drop reusable bat and timber props without leaking into the next floor',()=>{
 const scene=new Scene(),rack=meleeRack(scene,createGolfClub(),new Vector3())
 const employees=roster(4).filter(o=>o.staffWeapon).map(actor)
 const [bat,wood]=employees
 for(const o of employees)scene.add(o.root)
 rack.enter(4,employees)
 const a=bat.club,b=wood.club
 assert.equal(a.name,'야구 방망이')
 assert.equal(b.name,'각목')
 assert.deepEqual([a.parent,b.parent],[bat.root,wood.root])
 assert.equal(b.children.length,2)
 assert.equal(rack.closest(wood.pos,clear),undefined)
 const drop=rack.drop(wood,4,0,clear)
 assert.equal(drop.node,b)
 assert.equal(wood.club,null)
 assert.equal(rack.closest(wood.pos,clear),drop)
 const box=new Box3().setFromObject(b,true)
 assert.ok(box.min.y>=0&&box.min.y<.016)
 const p=actor()
 scene.add(p.root)
 equipClub(b,p)
 rack.leave(employees)
 rack.enter(5)
 assert.ok(a.parent===scene&&!a.visible)
 assert.ok(b.parent===p.root&&b.visible)
 const next=employees.map(o=>actor(o.record))
 rack.enter(4,next)
 assert.equal(next[0].club,a)
 assert.ok(!next[1].club&&p.club===b)
 assert.equal(rack.closest(p.pos,clear),undefined)
})

test('Two-handed staff wait for the lane, alternate attacks, and cannot initiate a collar grab',()=>{
 const rack=meleeRack(new Scene(),createGolfClub(),new Vector3())
 const staff=roster(5).filter(o=>o.staffWeapon).map(actor)
 rack.enter(5,staff)
 const p=actor()
 p.pos.z=1.65
 for(const o of staff){
  const c=confrontation()
  p.moving=true
  c.update([o],p,1,.033,true,clear,noop,noop)
  assert.ok(!o.msg&&!o.wantsGrip)
  const other={swing:{target:p}}
  const tick=()=>swingAtPlayer(o,p,.033,2,1.65,true,[o,other],noop,noop,noop)
  tick()
  assert.ok(!o.swing)
  other.swing=null
  tick()
  const first=o.swing
  assert.equal(first.weapon,o.club)
  assert.equal(first.style,o.staffWeapon==='bat'?'sweep':'overhead')
  assert.equal(first.power,o.staffWeapon==='bat'?9:12)
  assert.match(weaponSwing(o.club,first.style).label,/방망이|각목/)
  assert.ok(o.cd>first.duration)
  o.swing=null;o.cd=0
  tick()
  assert.notEqual(o.swing.style,first.style)
 }
})

test('One MZ runner per department feints and bursts into a hook and kick, with time to evade',()=>{
 for(const floor of [2,4,5,6]){
  const team=roster(floor)
  const runners=team.filter(o=>o.sprinter==='mz')
  assert.equal(runners.length,1)
  assert.ok(runners[0].mz&&!runners[0].seat&&!runners[0].staffWeapon)
  assert.ok(team.some(o=>o.staffWeapon&&!o.seat))
 }
 assert.deepEqual(roster(3).filter(o=>o.sprinter).map(o=>o.name),['유 인턴'])
 const dt=1/60,p=actor(),o=actor({sprinter:'mz'})
 p.pos.z=4.46
 const move=(o,x,z)=>{o.pos.x+=x;o.pos.z+=z}
 const tick=t=>rush(o,p,t,dt,true,move,noop,noop)
 let t=0,peak=0
 const sideways=new Set()
 for(;!o.swing&&t<1.25;t+=dt){
  const start=o.pos.clone()
  tick(t)
  peak=Math.max(peak,start.distanceTo(o.pos)/dt)
  if(t<.21)sideways.add(Math.sign(o.pos.x-start.x))
 }
 assert.ok(sideways.has(1)&&sideways.has(-1)&&peak>9)
 assert.equal(o.swing?.type,'오른훅')
 const attack=()=>{o.swing=null;o.cd=0;tick(t+.46)}
 const branch={...o}
 attack()
 assert.equal(o.swing?.type,'발차기')
 Object.assign(o,branch)
 p.pos.z+=2
 attack()
 assert.ok(!o.swing&&!o.followKick)
})
