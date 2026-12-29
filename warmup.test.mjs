import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Color,Vector3} from 'three'
import {crowd} from './crowd.js'
import {occupancy} from './occupancy.js'

test('Preparing the adjacent landing never exposes or resets a rig on the live floor',()=>{
 const created=[]
 function actor(){
  const root=new Group()
  const o={root,pos:root.position,homePos:new Vector3(),floor:new Group(),suit:{color:new Color()},
   tag:{firstChild:{},childNodes:[{},{}]}}
  created.push(o)
  return o
 }
 const plan=occupancy(()=>.999)
 const team=crowd(actor,{},()=>new Group(),()=>{},plan)
 const first=team.npcs[0],before=created.length,old=team.npcs.slice()
 first.hp=17
 while(team.prepareOne(4)){
  const rig=created.at(-1)
  assert.ok(rig.tag.hidden&&!rig.root.visible&&!rig.floor.visible)
  assert.equal(first.hp,17)
  assert.deepEqual(team.npcs,old)
  assert.ok(created.length<30)
 }
 const ready=created.length
 assert.ok(ready>before)
 team.enter(4)
 assert.equal(created.length,ready)
 assert.ok(team.npcs.every(o=>o.root.visible&&o.floor.visible))
 assert.ok(team.npcs.some(o=>o.role==='clean'))
 team.enter(3)
 assert.equal(team.npcs[0].hp,17)
 assert.equal(team.prepareOne(4),false)
})
