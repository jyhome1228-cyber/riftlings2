import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,MeshLambertMaterial,Quaternion,Scene,ShaderLib,Vector3} from 'three'
import {windowLight} from './daylight.js'
import {contactEffects} from './contact-fx.js'

const book={kind:'book',weight:.77}

test('A book strike lights the moving cover, with depth-tested fragments that outlast the light',()=>{
 const scene=new Scene(),fx=contactEffects(scene)
 const item={label:'책'}
 const position=new Vector3(2,1.3,4)
 const quaternion=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2)
 const o={swing:{book:item},haul:{item,position,quaternion},pos:new Vector3(2,0,5)}
 fx.strike(o,{pos:new Vector3(2,0,4)},book)
 assert.ok(new Vector3().copy(fx.flash).distanceTo(new Vector3(1.986,1.329,3.959))<1e-6)
 assert.equal(fx.flash.w,.77)
 assert.ok(fx.mesh.material.depthTest&&fx.mesh.visible)
 const g=fx.mesh.geometry
 const first=g.drawRange.count
 const v=g.attributes.position
 for(const k of ['getX','getY','getZ']){
  const axis=Array.from({length:first},(_,i)=>v[k](i))
  assert.ok(Math.max(...axis)-Math.min(...axis)>.1)
 }
 fx.advance(.18)
 assert.equal(fx.flash.w,0)
 assert.ok(g.drawRange.count>0&&g.drawRange.count<first)
 fx.advance(.55)
 assert.equal(g.drawRange.count,0)
 assert.equal(fx.mesh.visible,false)
})

test('Consecutive impacts reuse a bounded batch on desktop and mobile and reset on floor changes',()=>{
 for(const compact of [false,true]){
  const scene=new Scene(),fx=contactEffects(scene,compact)
  const g=fx.mesh.geometry,buf=g.attributes.position.array
  const p=new Vector3(0,1,2),axis=new Vector3(0,1,0)
  for(let i=0;i<30;i++){
   fx.emit(p,axis,{kind:'book',weight:1.2})
   assert.ok(g.drawRange.count>0&&g.drawRange.count<=g.attributes.position.count)
   fx.advance(.01)
  }
  assert.equal(scene.children.length,1)
  assert.equal(g.attributes.position.array,buf)
  assert.ok(buf.every(Number.isFinite))
  fx.advance(0,true)
  assert.equal(fx.flash.w,0)
  assert.equal(g.drawRange.count,0)
 }
})

test('Guard and incoming strike use different shared lighting at the sampled contact point',()=>{
 const scene=new Scene(),fx=contactEffects(scene)
 const m=new MeshLambertMaterial()
 scene.add(new Mesh(undefined,m))
 windowLight(scene,fx)
 const shader={...ShaderLib.lambert,uniforms:{}}
 m.onBeforeCompile(shader)
 assert.equal(shader.uniforms.officeFlash.value,fx.flash)
 assert.equal(shader.uniforms.officeTint.value,fx.tint)
 assert.match(shader.fragmentShader,/officeFlash.xyz-worldEye/)
 const target={pos:new Vector3(0,0,-1)},source={pos:new Vector3()}
 const sample=new Vector3(2,1.5,3)
 fx.strike(source,target,{kind:'guard',weight:.44},null,sample,true)
 assert.ok(fx.tint.b>fx.tint.r)
 assert.deepEqual(fx.flash.toArray(),[2,1.5,3,.44])
 fx.advance(.13)
 fx.strike(source,target,{kind:'hook',weight:.65},null,sample,true)
 assert.ok(fx.tint.r>fx.tint.b)
})
