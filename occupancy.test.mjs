import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Color} from 'three'
import {occupancy} from './occupancy.js'
import {roster} from './tenants.js'
import {crowd} from './crowd.js'
import {selectable} from './interact.js'

test('Each game has one empty pair of washrooms and four different occupied layouts',()=>{
 const seen=new Set()
 for(const seed of [0,.22,.57,.78,.999]){
  const plan=occupancy(()=>seed)
  assert.equal(plan.get(1).length,roster(1).length+1)
  assert.equal(plan.get(1).find(o=>o.role==='clean').name,'문 여사님')
  const casts=[]
  for(let n=2;n<=6;n++){
   const list=plan.get(n)
   assert.equal(list.filter(o=>!o.role).length,roster(n).length)
   assert.equal(list.filter(o=>o.role==='clean'&&o.gender==='female').length,n===4?1:0)
   const roles=list.filter(o=>o.role&&o.role!=='clean').map(o=>o.role)
   assert.equal(roles.includes('partner'),roles.includes('date'))
   casts.push(roles.join(','))
  }
  seen.add(casts.join('|'))
  assert.equal(new Set(casts).size,5)
  assert.equal(casts.filter(c=>!c).length,1)
  assert.ok(casts.some(c=>c.split(',').length===5))
 }
 assert.ok(seen.size>=3)
 assert.equal(selectable({absent:true}),false)
})

test('The lift counts active occupants on every floor, persists defeats and keeps the phone facing the stall entrance',()=>{
 const plan=occupancy(()=>.999)
 const actor=()=>{
  const root=new Group()
  return {root,pos:root.position,homePos:new Vector3(),floor:new Group(),suit:{color:new Color()},
   tag:{firstChild:{},childNodes:[{},{}]}}
 }
 const cast=crowd(actor,{},()=>new Group(),()=>{},plan)
 for(let n=1;n<=7;n++)assert.equal(cast.population(n),plan.get(n).length)
 cast.enter(4)
 const seat=()=>cast.npcs.find(o=>o.role==='seat')
 assert.equal(seat().root.rotation.y,Math.PI/2)
 const before=cast.population(4)
 cast.npcs.find(o=>o.role==='lip').hp=0
 assert.equal(cast.population(4),before-1)
 cast.enter(2)
 assert.equal(cast.population(4),before-1)
 assert.equal(cast.population(2),roster(2).length)
 cast.enter(4)
 assert.equal(cast.population(4),before-1)
 assert.equal(seat().root.rotation.y,Math.PI/2)
})
