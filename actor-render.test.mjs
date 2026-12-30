import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {jointShadows,skipHiddenBranch} from './actor-render.js'

function rig(scene,i){
 const root=new T.Group()
 scene.add(root)
 const limb={arm:root,elbow:root,hand:root,thigh:root,knee:root,shoe:root}
 return {i,root,body:root,torso:root,head:root,limbs:[limb,limb]}
}
for(const compact of [false,true])test('Sun-only silhouettes update with the shadow pass, compact='+compact,()=>{
 const scene=new T.Scene(),sun=new T.DirectionalLight()
 const hero=rig(scene,0),staff=rig(scene,1)
 const mesh=jointShadows(scene,sun,[hero,staff],compact)
 assert.ok(!new T.Camera().layers.test(mesh.layers))
 assert.ok(sun.shadow.camera.layers.test(mesh.layers))
 function frame(needsUpdate){
  scene.updateMatrixWorld()
  scene.onBeforeRender({shadowMap:{needsUpdate}})
 }
 frame(true)
 assert.equal(mesh.count,compact?36:18)
 const version=mesh.instanceMatrix.version
 staff.root.position.x=3
 frame(false)
 assert.equal(mesh.instanceMatrix.version,version)
 frame(true)
 const m=new T.Matrix4()
 mesh.getMatrixAt(compact?18:0,m)
 assert.equal(m.elements[12],3)
 staff.root.visible=false
 frame(true)
 assert.equal(mesh.count,compact?18:0)
})

test('A parked branch propagates changes as soon as it becomes visible',()=>{
 const root=new T.Group(),child=new T.Group()
 root.add(child);skipHiddenBranch(root)
 root.updateMatrixWorld()
 root.visible=false
 root.position.x=3;child.position.x=4
 root.updateMatrixWorld(true)
 assert.equal(child.matrixWorld.elements[12],0)
 root.visible=true
 root.updateMatrixWorld()
 assert.equal(child.matrixWorld.elements[12],7)
})

test('Camera broad phase includes a padded boundary and drops stale obstacles',async t=>{
 globalThis.Image=class{}
 t.after(()=>{delete globalThis.Image})
 const {nearSegment}=await import('./floors.js')
 const a={x:3,z:7},b={x:1,z:5},out=[]
 const wall=[0,5,.75,1],offset=[-2,6,.2,.5]
 assert.deepEqual(nearSegment([wall,offset],out,a,b,.25),[wall])
 wall[1]=2
 assert.deepEqual(nearSegment([wall,offset],out,b,a,.25),[])
})
