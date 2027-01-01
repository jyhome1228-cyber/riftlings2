import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatcher} from './gpu.js'
import {coffeeStation,vendingMachines} from './vending-machine.js'

test('Lift-side machines face the hall, expose the cup and leave all locker doors usable',async t=>{
 const saved={Image:globalThis.Image,document:globalThis.document}
 t.after(()=>Object.assign(globalThis,saved))
 const ctx=new Proxy({
  getImageData:()=>({data:[]}),createLinearGradient:()=>ctx,createRadialGradient:()=>ctx
 },{get:(o,k)=>o[k]||(()=>{})})
 globalThis.Image=class {}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const {createLockers}=await import('./lockers.js')
 const scene=new T.Scene(),hall=new T.Group(),lobby=new T.Group(),cube=new T.BoxGeometry()
 scene.add(hall,lobby)
 const liftZ=lobby.position.z=-10
 function mesh(root,c,x,y,z,w,h,d,g=cube){
  const m=new T.Mesh(g,c.isMaterial?c:new T.MeshLambertMaterial({color:c}))
  root.add(m);m.position.set(x,y,z);m.scale.set(w,h,d)
  return m
 }
 const batch=createBatcher(new T.MeshLambertMaterial({vertexColors:true}))
 const machines=vendingMachines({hall,lobby,mesh,batch,liftZ})
 const lockers=createLockers({scene,mesh,batch})
 scene.updateMatrixWorld()
 for(const n of [1,2,3,4,5,6,7]){
  const {x,z,cup,front}=coffeeStation(n),parent=n===1?lobby:hall
  const [,,w,d,h]=machines.rects.find(r=>r[0]===x&&r[1]===z)
  const bounds=new T.Box3().setFromObject(parent,true)
  assert.ok(bounds.min.x>=x-w&&bounds.max.x<=x+w)
  assert.ok(bounds.min.z>=z-d&&bounds.max.z<=z+d&&bounds.max.y<=h+.001)
  assert.ok(Math.abs(x)-w>1.56&&Math.abs(x)+w<2.94,'clear of lift and partitions')
  assert.equal(front,n===1?-1:1)
  const approach=new T.Vector3(x,0,z+front)
  assert.equal(lockers.near(approach),null)
  // The cup can exit the recess without clipping the grille or the back panel.
  const eye=cup.clone();eye.z+=front
  const ray=new T.Raycaster(eye,new T.Vector3(0,0,-front))
  assert.ok(ray.intersectObject(parent)[0].distance>1.07)
 }
 for(const [x,z] of lockers.blocks){
  assert.equal(lockers.near({x,z:z+1})?.x,x)
 }
})
