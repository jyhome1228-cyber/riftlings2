import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatcher} from './gpu.js'
import {prepare} from './rag.js'
import {deskAhead} from './workstation.js'
import {executiveSuite} from './executive.js'
import {occupancy} from './occupancy.js'
import {crowd} from './crowd.js'
import {liftReinforcements,roster} from './tenants.js'
import {towerUI} from './tower-ui.js'

function cast(){
 function actor(i,name,x,z){
  const root=new T.Group()
  root.position.set(x,0,z)
  return {root,name,i,pos:root.position,homePos:new T.Vector3(),floor:new T.Group(),suit:{color:new T.Color()},
   tag:{firstChild:{},childNodes:[{},{}]},count:0}
 }
 return crowd(actor,{},()=>({}),undefined,occupancy(()=>.999))
}

test('Lift counts include active responders and guards and remember cleared offices on return',()=>{
 const team=cast()
 const plan=occupancy(()=>.999)
 for(let n=1;n<=7;n++)assert.equal(team.population(n),plan.get(n).length)
 const reinforcements=liftReinforcements().map(team.add)
 assert.equal(team.population(3),plan.get(3).length+5)
 for(const o of reinforcements)o.hp=0
 for(const o of team.npcs)o.hp=0
 assert.equal(team.population(3),0)
 team.enter(7)
 assert.equal(team.staff.length,11)
 assert.equal(team.npcs.length,11)
 assert.equal(team.staff.filter(o=>o.director&&!o.ceo).length,10)
 team.staff[0].hp=0
 assert.equal(team.population(7),10)
 team.enter(1)
 assert.equal(team.population(7),10)
 assert.equal(team.population(3),0)
 for(const o of team.guards)o.hp=0
 assert.equal(team.population(1),team.staff.length+1)
 team.enter(7)
 assert.equal(team.staff[0].hp,0)
 for(const o of team.npcs)o.hp=0
 team.enter(3)
 assert.equal(team.population(3),0)
 assert.equal(team.population(7),0)
 team.enter(7)
 assert.equal(team.population(7),0)
 assert.ok(team.staff.every(o=>o.fall))
})

test('7F shows current count, zero and a direct control for touch and keyboard',t=>{
 const buttons=[],nodes={liftPanel:{hidden:true},landings:{append:b=>buttons.push(b)},closeLift:{focus(){}}}
 const prev=globalThis.document
 t.after(()=>{globalThis.document=prev})
 globalThis.document={getElementById:id=>nodes[id]??={},body:{classList:{toggle(){}}},createElement:()=>({dataset:{},lastChild:{}})}
 const team=cast(),requests=[]
 const car={floor:3,choosing:true}
 const ui=towerUI(car,{reset(){},travel:n=>requests.push(n),hasKit:()=>false,population:team.population})
 ui.update()
 assert.equal(buttons.length,7)
 assert.equal(buttons[0].lastChild.textContent,'11명')
 buttons[0].onclick()
 for(const code of ['Digit7','Numpad7','Digit8'])ui.key({code,preventDefault(){}})
 assert.deepEqual(requests,[7,7,7])
 car.choosing=false
 ui.update()
 car.floor=7;team.enter(7);car.choosing=true
 for(const o of team.npcs)o.hp=0
 ui.update()
 assert.ok(buttons[0].disabled)
 assert.match(buttons[0].lastChild.textContent,/0명.*현재/)
})

test('Executive suite swaps physical desks and glazing, starts a staggered encounter and exposes the front of the desk',t=>{
 const prev=globalThis.document
 t.after(()=>{globalThis.document=prev})
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})}
 const scene=new T.Scene(),cube=new T.BoxGeometry(),oak=new T.MeshPhongMaterial()
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z);parent.add(g)
  return g
 }
 function mesh(parent,color,x,y,z,w,h,d,geo=cube){
  const m=new T.Mesh(geo,color.isMaterial?color:new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 const anchor=group(scene),station={x:2,z:-5,rect:[2,-5,1.03,.49]}
 station.rect.station=station
 const blocks=[station.rect]
 prepare(blocks,[],[])
 const world=station.collider.world,initial=world.bodies.length
 const board=executiveSuite({scene,mesh,group,batch:createBatcher(new T.MeshLambertMaterial({vertexColors:true})),
  blocks,stations:[station],oak,steel:0x345678,white:0xffffff,windows:[{anchor}]})
 const team=cast(),staff=team.staff,p={pos:new T.Vector3(0,0,-8.3),hp:100}
 for(const n of [7,2,7,1,7,3]){
  team.enter(n);board.enter(n,staff)
  if(n!==7){
   assert.ok(!board.root.visible&&!board.near({x:0,z:3.77}))
   assert.ok(world.bodies.length===initial&&station.collider.world===world)
   assert.equal(anchor.parent,scene)
   assert.equal(blocks.length,1)
   assert.equal(blocks[0],station.rect)
   continue
  }
  assert.equal(anchor.parent,board.root)
  assert.ok(board.root.visible&&!station.collider.world)
  assert.ok(!blocks.includes(station.rect))
  assert.equal(deskAhead([station],{x:2,z:-6},0,1,1.55,()=>true),null)
  for(const o of staff){
   assert.ok(!blocks.some(([x,z,w,d])=>Math.abs(o.pos.x-x)<w+.28&&Math.abs(o.pos.z-z)<d+.28))
  }
  assert.ok(!blocks.some(([x,z,w,d])=>Math.abs(x)<w+.28&&z-d<4))
  p.pos.z=-8.3
  board.update(staff,p,1,()=>true,false)
  assert.ok(staff.every(o=>!o.count))
  p.pos.z=-7.31
  board.update(staff,p,2,()=>true,false)
  assert.equal(staff[0].msg,'소식 들었다. 덤벼라!')
  assert.ok(staff.every(o=>o.count&&o.join&&o.quietUntil>2))
  assert.ok(staff[1].quietUntil<staff[0].quietUntil)
  assert.ok(staff[0].quietUntil<staff[10].quietUntil)
  p.pos.z=3.75
  assert.ok(board.near(p.pos)&&board.weapon.visible)
  board.update(staff,p,3,()=>true,true)
  assert.ok(!board.weapon.visible)
 }
})
