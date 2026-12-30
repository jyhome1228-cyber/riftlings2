import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {planarReflections} from './reflections.js'
import {restroomFinishes} from './restroom-finish.js'

function make(options={}){
 const camera=new T.PerspectiveCamera(56,1.77,.04,80),scene=new T.Scene()
 const glass=new T.MeshPhongMaterial(),{mirror}=restroomFinishes(),stone=new T.MeshStandardMaterial()
 stone.userData.planar='lobby'
 for(const mat of [glass,mirror,stone])scene.add(new T.Mesh(new T.PlaneGeometry(),mat))
 const windows=[{broken:false}],p={root:new T.Group()}
 p.root.visible=false
 let bound=null
 const draws=[],renderer={
  shadowMap:{autoUpdate:true,needsUpdate:true},
  setRenderTarget(t){bound=t},getRenderTarget(){return bound},
  render(scene,view){
   assert.equal(this.shadowMap.autoUpdate,false)
   assert.equal(this.shadowMap.needsUpdate,false)
   assert.ok(p.root.visible)
   assert.ok(!glass.visible&&!mirror.visible&&!stone.visible)
   draws.push({buffer:bound,eye:view.position.clone(),view:view.clone()})
  }
 }
 const system=planarReflections({scene,camera,renderer,glass,windows,p,...options})
 function look(x,y,z,tx,ty,tz){
  camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)
 }
 look(0,1.55,3,0,1.55,8)
 return {look,draws,windows,p,glass,mirror,stone,renderer,...system}
}

test('One clipped capture is shared across coplanar panes, vanity mirrors and polished stone',()=>{
 const {look,draws,update,dispose,renderer,glass,mirror,stone,p}=make()
 update(.5,3)
 assert.equal(draws.length,1)
 const {buffer,eye,view}=draws[0]
 assert.ok(Math.abs(eye.z-12.94)<1e-6)
 assert.ok(new T.Vector3(0,1,7.88).project(view).z>-1)
 assert.ok(new T.Vector3(0,1,8.04).project(view).z< -1)
 update(.51,3)
 assert.equal(draws.length,1)
 look(-4.2,1.65,-21,-4,1.5,-18.17)
 update(.6,2)
 assert.ok(Math.abs(draws[1].eye.z+15.34)<1e-6)
 look(0,1.6,-29,0,0,-34)
 update(.8,1)
 assert.equal(draws.length,3)
 assert.equal(draws[2].eye.y,-1.6)
 assert.ok(draws.every(d=>d.buffer===buffer))
 assert.equal(renderer.getRenderTarget(),null)
 assert.ok(renderer.shadowMap.autoUpdate&&renderer.shadowMap.needsUpdate)
 assert.ok(glass.visible&&mirror.visible&&stone.visible&&!p.root.visible)
 dispose()
})

test('No capture on limited devices, outside, off axis, after glass breaks or when frame times deteriorate',()=>{
 for(const variant of [{compact:true},{mobile:true}]){
  const {draws,update,glass}=make(variant)
  update(.5,3)
  assert.equal(draws.length,0)
  assert.ok(!glass.customProgramCacheKey().includes('-planar-'))
 }
 const {look,draws,windows,update}=make()
 update(.51,3,false)
 look(0,1.6,3,0,1.6,-7)
 update(.53,3)
 look(0,1.6,-68,0,0,-75)
 update(.54,1)
 look(0,1.6,4,0,1,7.97)
 windows[0].broken=true
 update(.55,3)
 assert.equal(draws.length,0)
 windows[0].broken=false
 for(let i=0;i<15;i++)update(.6+.05*i,3)
 const count=draws.length
 assert.ok(count>0&&count<5)
 update(2,3);assert.equal(draws.length,count)
 update(5,3);assert.equal(draws.length,count+1)
})

test('A cancelled pass restores the scene, player visibility, shadows and caller framebuffer',()=>{
 const {renderer,glass,p,update}=make()
 const prior={}
 renderer.setRenderTarget(prior)
 renderer.render=()=>{throw new Error('interrupted')}
 assert.throws(()=>update(.65,3),/interrupted/)
 assert.equal(renderer.getRenderTarget(),prior)
 assert.ok(glass.visible&&renderer.shadowMap.autoUpdate&&!p.root.visible)
})

test('A regular sun redraw can defer a cached mirror by at most one frame',()=>{
 const {renderer,update,draws,look}=make()
 renderer.shadowMap.autoUpdate=false
 const tick=1/60
 update(.5,3)
 assert.equal(draws.length,1)
 for(let i=1;i<=7;i++)update(.5+tick*i,3)
 assert.equal(draws.length,1)
 update(.5+8*tick,3)
 assert.equal(draws.length,2)
 look(-4.2,1.65,-21,-4,1.5,-18.17)
 update(.5+9*tick,2)
 assert.equal(draws.length,3)
 renderer.shadowMap.needsUpdate=false
 for(let i=10;i<=13;i++)update(.5+i*tick,2)
 assert.equal(draws.length,4)
})
