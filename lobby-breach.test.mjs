import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatcher} from './gpu.js'
globalThis.Image=class {}
const {buildFloors}=await import('./floors.js')
import {entrance} from './commute.js'
import {restoreGlass} from './glass.js'

function lobby(){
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
 const floors=buildFloors(scene,mesh,batch,city,0x354352,0xe6e5df,0xbca567,(...args)=>mesh(...args,ball),group,texture)
 const inside={x:0,z:-24.7}
 function ride(floor){
  floors.animate(.45,inside)
  assert.ok(floors.choose(floor))
  for(let i=0;i<80;i++)floors.animate(.066,inside)
  assert.equal(floors.floor,floor)
  floors.animate(.1,{x:0,z:floor===1?-28:-22})
 }
 assert.equal(scene.getObjectByName('특공대 궤도 장갑차'),undefined)
 ride(1)
 const b=floors.breach,model=scene.getObjectByName('특공대 궤도 장갑차')
 return {floors,b,model,scene,ride}
}
test('The tracked carrier breaks the facade once, opens both hatches before dismount, keeps the right exit accessible',()=>{
 const {floors,b,model,ride}=lobby()
 const frontage=floors.panes.filter(p=>p.anchor.position.z===-31.515)
 const mid=frontage.find(p=>p.anchor.position.x===1.5)
 const mark={seed:87,at:new T.Vector3()}
 restoreGlass(mid,{damage:2,mark})
 const deploy=[],burst=[]
 let impacts=0
 assert.ok(!b.active&&model&&!model.parent.visible)
 assert.ok(floors.valid(1.35,-37))
 assert.equal(b.start({burst:s=>burst.push(s)}),true)
 assert.equal(b.start(),false)
 const impact=()=>{
  impacts++
  floors.stationary.find(r=>r.station?.z===-39).station.collapsed=true
 }
 const exits=(i,x,z)=>{
  assert.ok(floors.valid(x,z))
  assert.ok(model.getObjectByName('하차문').position.z< -1.48)
  deploy.push([i,x,z])
 }
 const actor={pos:new T.Vector3(1.34,0,-37.3),hp:80}
 const step=dt=>b.step(dt,[actor],impact,exits)
 step(.51)
 assert.equal(frontage.filter(p=>p.broken).length,1)
 step(.04)
 assert.ok(b.broken)
 assert.equal(frontage.filter(p=>p.broken).length,3)
 assert.equal(mid.mark,mark)
 assert.equal(burst.length,1)
 assert.equal(burst[0].z,entrance)
 assert.equal(impacts,1)
 for(let i=0;i<110;i++)step(.033)
 assert.equal(impacts,1)
 assert.ok(b.done)
 assert.deepEqual(deploy.map(a=>a[0]),[0,1,2,3])
 assert.ok(floors.valid(actor.pos.x,actor.pos.z))
 assert.ok(actor.pos.z> -35.82)
 assert.equal(floors.valid(1.35,-37),false)
 assert.equal(floors.valid(1.35,-37,true),false)
 const from=new T.Vector3(1.36,1,-35),to=new T.Vector3(1.36,1,-41)
 assert.ok(floors.clip(from,to)<.21)
 assert.equal(floors.clear(from,to),false)
 const pos=new T.Vector3(4,0,-40)
 floors.animate(.62,pos)
 for(let z=-34;z> -45;z-=.11)assert.equal(floors.valid(4,z),true)
 assert.equal(floors.clear({x:4,z:-40},{x:4,z:-35}),true)
 ride(4)
 assert.equal(b.hull[0],256)
 ride(1)
 assert.equal(floors.valid(1.35,-37),false)
 assert.equal(b.start(),false)
 const count=deploy.length
 step(3)
 assert.equal(deploy.length,count)
 b.reset()
 assert.equal(frontage.filter(p=>p.broken).length,1)
 assert.ok(floors.valid(1.35,-37))
 assert.equal(mid.mark.seed,87)
})
test('Frame stalls still trigger the impact before dismount and leave a bounded model',()=>{
 const {b,model}=lobby()
 const events=[]
 b.start()
 b.step(4,[],()=>events.push('crash'),i=>events.push(i),true)
 assert.deepEqual(events,['crash',0,1,2,3])
 let calls=0
 model.traverse(m=>{if(m.isMesh||m.isSprite)calls++})
 assert.ok(calls<=25,'batched model draws '+calls)
 const center=model.getWorldPosition(new T.Vector3())
 assert.ok(Math.abs(center.z-b.hull[1])<.001)
 assert.ok(Math.abs(center.x-b.hull[0])<.001)
 model.updateWorldMatrix(true,true)
 const bounds=new T.Box3().setFromObject(model.getObjectByName('장갑판'))
 assert.ok(bounds.max.x<2.7&&bounds.min.x>0)
 assert.ok(bounds.max.y<2.45)
})
