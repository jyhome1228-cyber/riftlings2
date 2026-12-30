import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatcher} from './gpu.js'
import {policeResponse} from './police-response.js'
import {pane} from './glass.js'

test('Dispatch shares one car, reflects in intact sheets only, moves to road and silences on mute or exit',t=>{
 const g=new Proxy({createRadialGradient:()=>g},{get:(o,k)=>o[k]||(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>g})}
 t.after(()=>{delete globalThis.document})
 const scene=new T.Scene(),glass=new T.MeshBasicMaterial()
 const panes=[-1.5,2.5,5.5,6.5].map(x=>pane({parent:scene,x,y:1.87,z:-31.515,width:.95,height:3.7,exterior:true,material:glass}))
 function add(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
 function group(p,...xyz){return add(p,new T.Group(),...xyz)}
 function mesh(p,c,x,y,z,w,h,d,geo=new T.BoxGeometry()){
  const m=add(p,new T.Mesh(geo,c.isMaterial?c:new T.MeshLambertMaterial({color:c})),x,y,z)
  m.scale.set(w,h,d)
  return m
 }
 const batch=createBatcher(new T.MeshLambertMaterial({vertexColors:true}))
 const effect=policeResponse({scene,group,mesh,batch,panes}),p={x:0,z:-38}
 let voices=0
 const param=()=>({setTargetAtTime(){}})
 const gain=()=>({connect(){},disconnect(){},gain:param(),frequency:param()})
 const audio={createOscillator:()=>({...gain(),start(){voices++},stop(){voices--;this.onended?.()}}),
  createGain:gain,createBiquadFilter:gain,currentTime:1}
 effect.update(false,false,p,0,audio)
 assert.equal(voices,0)
 effect.update(true,false,p,1,audio)
 const car=scene.getObjectByName('112 출동')
 const vehicle=car.children[0],x=vehicle.position.x
 effect.update(true,false,p,4,audio)
 assert.ok(vehicle.position.x<x)
 assert.equal(voices,2)
 const glare=panes[1].sheet.children[1]
 assert.ok(glare.visible)
 panes[1].sheet.visible=false
 let active=false
 scene.traverseVisible(n=>{if(n===glare)active=true})
 assert.equal(active,false)
 effect.update(true,true,p,6,null)
 assert.equal(voices,0)
 assert.equal(glare.visible,false)
 assert.ok(vehicle.position.x>3.2&&vehicle.position.z< -65)
 effect.update(true,true,p,8,audio,true)
 assert.equal(voices,2)
 assert.equal(scene.getObjectByName('112 출동'),car)
 effect.update(false,true,p,10,audio)
 assert.ok(!car.visible)
 assert.equal(voices,0)
 assert.ok(!scene.getObjectByName('경찰특공대 장갑차'))
 effect.update(true,false,p,11,audio,false,true)
 const van=scene.getObjectByName('경찰특공대 장갑차')
 assert.ok(van.visible)
 const door=van.getObjectByName('장갑차 슬라이딩 도어')
 assert.equal(Math.abs(door.position.z),0)
 const from=van.position.x
 effect.update(true,false,p,12.7,audio,false,true)
 assert.ok(van.position.x<from&&door.position.z< -1.4)
 let calls=0
 van.traverseVisible(o=>{if(o.isMesh||o.isSprite)calls++})
 assert.ok(calls<=14,'armour and wheel details must batch')
 const footprint=()=>{
  const box=new T.Box3()
  van.updateMatrixWorld()
  van.traverseVisible(m=>{
   // Ignore the transparent light pools projected onto the ground.
   if(m.isMesh&&!m.material.transparent)box.expandByObject(m,true)
  })
  return box
 }
 const cross=footprint()
 assert.ok(cross.min.x>6.02&&cross.min.z> -54.3&&cross.max.z< -51.05)
 assert.ok(!scene.userData.responseLane)
 effect.update(true,true,p,13,audio,true,true)
 assert.equal(Math.abs(door.position.z),0)
 effect.update(true,true,p,15,audio,true,true)
 assert.equal(scene.getObjectByName('경찰특공대 장갑차'),van)
 assert.ok(scene.userData.responseLane)
 const market=footprint()
 assert.ok(market.min.x>3.62&&market.max.x<6.73)
 assert.ok(market.min.z>vehicle.position.z+2.34)
 assert.equal(voices,2,'both vehicles share the one siren')
 effect.update(false,true,p,16,audio,true)
 assert.equal(voices,0)
 assert.ok(!van.visible&&!scene.userData.responseLane)
})
