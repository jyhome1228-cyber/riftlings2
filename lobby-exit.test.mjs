import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatcher} from './gpu.js'
import {entrance} from './commute.js'
import {roster} from './tenants.js'
import {duel} from './bosses.js'

globalThis.Image=class {}
const {buildFloors}=await import('./floors.js')

function lobby(exitClear){
 const img=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({
  measureText:text=>({width:text.length*12}),
  createImageData:img,getImageData:(x,y,w,h)=>img(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx
 },{get:(t,k)=>t[k]||(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const scene=new T.Scene(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,10,8)
 const mats=new Map()
 function mesh(root,c,x,y,z,w,h,d,geometry=cube){
  if(!mats.has(c))mats.set(c,c.isMaterial?c:new T.MeshLambertMaterial({color:c}))
  const obj=new T.Mesh(geometry,mats.get(c))
  root.add(obj);obj.position.set(x,y,z);obj.scale.set(w,h,d)
  return obj
 }
 function group(root,x=0,y=0,z=0){
  const obj=new T.Group()
  obj.position.set(x,y,z);root.add(obj)
  return obj
 }
 function texture(draw){
  draw(ctx)
  return new T.CanvasTexture({})
 }
 const batch=createBatcher(new T.MeshLambertMaterial({vertexColors:true}))
 const city=new T.MeshBasicMaterial({map:texture(()=>{})})
 const floors=buildFloors(scene,mesh,batch,city,0x354352,0xe6e5df,0xbca567,(...args)=>mesh(...args,ball),group,texture,exitClear)
 const inside={x:0,z:-24.7}
 function ride(floor){
  floors.animate(.45,inside)
  assert.ok(floors.choose(floor))
  for(let i=0;i<80;i++)floors.animate(.066,inside)
  assert.equal(floors.floor,floor)
  floors.animate(.1,{x:0,z:floor===1?-28:-22})
 }

 ride(1)
 return {floors,ride}
}

test('Lobby blocks early exits, preserves the captain’s route and opens after the final mission',t=>{
 const doc=globalThis.document
 t.after(()=>{globalThis.document=doc})
 let cleared=false
 const {floors,ride}=lobby(()=>cleared)
 const captain=roster(1).find(o=>o.boss)
 const door=new T.Vector3(4,0,entrance+1.5)
 for(const n of [0,1]){
  assert.ok(floors.valid(captain.x,captain.z))
  for(let z=captain.z;z<-27;z+=.12)assert.ok(floors.valid(0,z))
  for(let t=0;t<100;t++)floors.animate(.05,door)
  assert.ok(floors.valid(4,entrance+.5))
  assert.ok(!floors.valid(4,entrance))
  assert.ok(!floors.valid(4,entrance-2))
  assert.ok(!floors.valid(1.5,entrance))
  if(!n){ride(4);ride(1)}
 }
 assert.equal(floors.route.unlock({x:20,z:-65}),false)
 floors.route.animate(true,.1,{x:20,z:-67})
 assert.equal(floors.route.complete,false)
 cleared=true
 floors.animate(.05,door)
 assert.ok(!floors.valid(4,entrance),'wait for sliding panels')
 floors.animate(.6,door)
 for(let z=-34;z> -45;z-=.11)assert.ok(floors.valid(4,z))
 assert.ok(!floors.valid(1.5,entrance))
 assert.ok(floors.clear({x:4,z:-40},{x:4,z:-35}))
})

test('The final opponent closes distance and chains a kick, a hook, then a recovery',()=>{
 const o=roster(1).find(o=>o.boss)
 const p={pos:new T.Vector3(0,0,-34)}
 o.root={rotation:{y:0}}
 o.cd=0
 let pursued=false
 const step=(now,d)=>duel(o,p,.016,now,d,true,[o],()=>{},()=>{},()=>{pursued=true})
 step(0,4.5)
 assert.ok(pursued)
 step(1,1.3)
 assert.equal(o.swing.type,'발차기')
 assert.equal(o.swing.target,p)
 const t=1+o.cd
 o.swing=null;o.cd=0
 step(t,1)
 assert.equal(o.swing.type,'오른훅')
 assert.ok(o.openUntil>t+o.swing.duration)
})
