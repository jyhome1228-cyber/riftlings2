import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,missions} from './missions.js'
import {towerUI} from './tower-ui.js'

test('The elevator explains each lock, lights only the permitted next floor and names its opponent in transit',t=>{
 const previous=globalThis.document
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous})
 const buttons=[],nodes={rideReadout:{dataset:{}},liftPanel:{hidden:true},landings:{append:b=>buttons.push(b)}}
 globalThis.document={
  getElementById:id=>nodes[id]??={},body:{classList:{toggle(){}}},
  createElement:()=>({dataset:{},lastChild:{},classList:{add(){},remove(){}}})
 }
 const route=campaign(),floors={floor:3,level:'3F',choosing:true,dismiss(){this.choosing=false}}
 const ui=towerUI(floors,{
  route,reset(){},orient(){},
  travel(n){Object.assign(floors,{riding:true,choosing:false,destination:n,doorState:'closing',focus:0})}
 })
 const press=n=>ui.key({code:'Digit'+n,preventDefault(){}})
 const lit=()=>buttons.filter(b=>b.dataset.next==='yes')
 for(const [i,m] of missions.entries()){
  ui.update()
  assert.equal(nodes.liftPanel.hidden,false)
  assert.ok(buttons.every(b=>b.disabled))
  assert.equal(lit().length,0)
  assert.ok(nodes.liftTitle.textContent.includes(m.target))
  assert.match(nodes.assignment.textContent,/잠김.*그대로 내리기/)
  press(m.floor%7+1)
  assert.ok(floors.choosing)
  nodes.closeLift.onclick()
  assert.ok(route.clear(m.floor,{name:m.target,boss:m.boss,hp:0}))
  floors.choosing=true
  ui.update()
  const next=route.current
  if(!next)break
  assert.equal(lit().length,1)
  assert.deepEqual(buttons.filter(b=>!b.disabled),lit())
  assert.equal(+lit()[0].dataset.level,next.floor)
  const destination=next.floor+'층 '+next.department
  assert.ok(nodes.liftTitle.textContent.includes(destination))
  assert.ok(nodes.assignment.textContent.includes(next.floor+'층 버튼'))
  assert.ok(nodes.assignment.textContent.includes(next.target))
  press(next.floor%7+1)
  assert.ok(floors.choosing)
  if(i%2)press(next.floor)
  else lit()[0].onclick()
  ui.update()
  assert.equal(floors.destination,next.floor)
  assert.equal(nodes.rideReadout.hidden,false)
  assert.equal(nodes.rideWhere.textContent,destination+' · '+next.target)
  Object.assign(floors,{floor:next.floor,level:next.floor+'F',riding:false,choosing:true})
 }
 assert.ok(route.done)
 assert.equal(nodes.assignment.hidden,true)
 assert.equal(lit().length,0)
 assert.equal(buttons.filter(b=>!b.disabled).length,6)
})
