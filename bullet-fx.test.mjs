import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3 as V} from 'three'
import {bulletEffects} from './bullet-fx.js'

function setup(){
 const scene=new Scene(),camera=new PerspectiveCamera(62,16/9,.04,90)
 camera.position.set(1,1.6,4)
 camera.updateMatrixWorld()
 const fx=bulletEffects(scene),mesh=scene.children[0]
 const center=(i,j)=>{
  const attr=mesh.geometry.attributes.position
  return new V().fromBufferAttribute(attr,i).lerp(new V().fromBufferAttribute(attr,j),.5)
 }
 return {fx,camera,scene,mesh,center}
}
test('Shots snapshot the muzzle and clipped endpoint, progress on display frames and expire',()=>{
 const {fx,camera,mesh,center}=setup()
 const a=new V(.38,1.14,2.75),b=new V(1.32,1.45,-4)
 const start=a.clone(),end=b.clone()
 fx.emit(a,b,true)
 a.set(10,20,30);b.set(0,1,2)
 fx.paint(camera,120.4,720)
 assert.equal(mesh.visible,true)
 assert.equal(mesh.geometry.drawRange.count,8*6)
 assert.ok(center(0,3).distanceTo(start)<1e-5)
 assert.ok(center(1,2).distanceTo(end)<start.distanceTo(end))
 assert.ok(center(20,22).distanceTo(start)<1e-5)
 fx.paint(camera,120.48,720)
 assert.ok(center(0,3).distanceTo(start)>.5)
 assert.ok(center(1,2).distanceTo(end)<1e-5)
 assert.equal(mesh.geometry.drawRange.count,5*6)
 fx.paint(camera,120.55,720)
 assert.equal(mesh.visible,false)
 assert.equal(mesh.geometry.drawRange.count,0)
})
test('Repeated volleys reuse one depth-tested mesh and bounded buffers even on mobile',()=>{
 const {fx,scene,camera,mesh}=setup()
 const buffer=mesh.geometry.attributes.position.array
 const a=new V(1,1.6,2),b=new V(1,1.6,-10)
 for(let i=0;i<900;i++)fx.emit(a,i%2?a:b,true)
 fx.paint(camera,1,390)
 assert.equal(mesh.geometry.drawRange.count,12*8*6)
 assert.ok(buffer.every(Number.isFinite))
 assert.equal(mesh.material.depthTest,true)
 assert.equal(mesh.material.depthWrite,false)
 assert.equal(mesh.material.forceSinglePass,true)
 fx.paint(camera,1.4,390)
 fx.emit(a,b)
 fx.paint(camera,2,390,true)
 assert.equal(mesh.geometry.drawRange.count,5*6,'no muzzle burst with reduced motion')
 assert.equal(scene.children.length,1)
 assert.equal(buffer,mesh.geometry.attributes.position.array)
})
