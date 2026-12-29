import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatcher} from './gpu.js'
import {rooms} from './washroom.js'
import {restroomFinishes} from './restroom-finish.js'

test('Wet-room finishes reuse one repeatable sample across both vanities and tile planes',()=>{
 const {tile,mirror,quartz}=restroomFinishes()
 assert.ok(tile.map===quartz.map&&tile.map===mirror.map&&tile.map.generateMipmaps)
 assert.equal(tile.map.image.data.byteLength,256*256*4)
 const restored=restroomFinishes().tile.map.image.data
 assert.ok(tile.map.image.data.every((v,i)=>v===restored[i]))
})

test('Batched bathroom geometry stays finite and leaves all four pocket doors operable',()=>{
 const hall=new T.Group(),portals=[],cube=new T.BoxGeometry()
 const batch=createBatcher(new T.MeshLambertMaterial({vertexColors:true}))
 function mesh(parent,m,x,y,z,w,h,d,g=cube){
  const o=new T.Mesh(g,m.isMaterial?m:new T.MeshLambertMaterial({color:m}))
  o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o)
  return o
 }
 rooms({hall,b:(...a)=>mesh(hall,...a),mesh,label(){},divider(){},solid(){},portals,
   chrome:new T.MeshPhongMaterial(),white:0xeeeeee,led:new T.MeshBasicMaterial(),batch})
 batch(hall)
 let draws=0
 hall.traverse(o=>{
  if(!o.isMesh)return
  assert.ok(Object.values(o.geometry.attributes).every(a=>a.array.every(Number.isFinite)))
  ++draws
 })
 assert.ok(draws>0&&draws<21)
 assert.equal(portals.length,4)
 for(const door of portals){
  const p={x:door.x-.71,z:door.z}
  assert.ok(door.near(p)&&!door.obstructed(p)&&door.toggle(p))
  door.update(1,p)
  assert.ok(door.open&&!door.toggle(door))
  assert.ok(door.toggle(p))
  door.update(1,p)
  assert.ok(!door.open&&!door.moving)
 }
})
