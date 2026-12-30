import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createBatcher,instanceAccessories} from './gpu.js'

test('Rigid buffers are shared only for identical transformed attributes',()=>{
 const flat=new T.MeshLambertMaterial({vertexColors:true}),batch=createBatcher(flat)
 function piece(x,color=0x334477){
  const root=new T.Group(),material=new T.MeshLambertMaterial({color})
  const mesh=new T.Mesh(new T.BoxGeometry(),material)
  mesh.position.set(x,1,2);mesh.rotation.set(.31,-.03,.22);mesh.scale.set(.7,1.2,.6)
  mesh.updateMatrix()
  const expected=mesh.geometry.clone().applyMatrix4(mesh.matrix)
  root.add(mesh);batch(root)
  const g=root.children[0].geometry
  for(const k of ['position','normal','uv'])assert.deepEqual(g.attributes[k].array,expected.attributes[k].array)
  assert.deepEqual(g.index.array,expected.index.array)
  return g
 }
 const a=piece(.3),b=piece(.3),c=piece(.3,0x662233),d=piece(.302)
 assert.equal(a,b)
 assert.notEqual(a,c)
 assert.equal(a.attributes.position,c.attributes.position)
 assert.equal(a.index,d.index)
 assert.notEqual(a.attributes.position,d.attributes.position)
})

test('Glove and shoe instance transforms, colour and shadows track movement, hidden rigs and roster reuse',()=>{
 const scene=new T.Scene(),actors=[]
 const batch=createBatcher(new T.MeshLambertMaterial({vertexColors:true}))
 const shape=new T.BoxGeometry(.12,.06,.16)
 function add(i){
  const root=new T.Group(),hand=new T.Group(),shoe=new T.Group(),elbow=new T.Group()
  root.position.set(i,.91,1);root.add(elbow,shoe);elbow.add(hand)
  for(const part of [hand,shoe]){
   const m=new T.Mesh(shape,new T.MeshPhongMaterial({color:i*7711}))
   part.add(m);batch(part)
   part.children[0].castShadow=part.children[0].receiveShadow=true
  }
  scene.add(root)
  actors.push({root,limbs:[{hand,elbow,shoe}]})
 }
 for(let i=0;i<13;i++)add(i)
 instanceAccessories(scene,actors)
 const ordered=[...actors]
 function render(){
  scene.updateMatrixWorld()
  scene.onBeforeRender()
  const pools=scene.children.filter(m=>m.isInstancedMesh)
  assert.equal(pools.length,1)
  const pool=pools[0]
  assert.ok(pool.castShadow&&pool.receiveShadow)
  const visible=ordered.filter(o=>o.root.visible).flatMap(o=>{
   const {hand,shoe}=o.limbs[0]
   return [hand,shoe].filter(n=>n.visible).map(n=>n.children[0])
  })
  assert.equal(visible.length,pool.count)
  const mat=new T.Matrix4(),color=new T.Color()
  for(const [i,m] of visible.entries()){
   pool.getMatrixAt(i,mat);pool.getColorAt(i,color)
   assert.deepEqual(mat.elements,m.matrixWorld.elements.map(Math.fround))
   assert.deepEqual(color.toArray(),m.material.color.toArray().map(Math.fround))
   assert.equal(m.visible,false)
  }
 }
 render()
 // Add five more rigs at the lift, then reuse the first 16 on 2F.
 for(let i=13;i<18;i++){add(i);ordered.push(actors.at(-1))}
 actors[1].limbs[0].hand.rotation.set(.612,-.3,.12)
 actors[1].limbs[0].shoe.visible=false
 actors[0].root.visible=false
 render()
 for(const o of actors.splice(16))o.root.visible=false
 actors[2].root.position.set(-8,0,4)
 actors[0].root.visible=true
 render()
 for(const o of actors)o.root.visible=false
 render()
})

function coatRig(scene,batch,shape,mat,i){
 const root=new T.Group(),torso=new T.Group()
 const arm=new T.Group(),elbow=new T.Group(),hand=new T.Group()
 const thigh=new T.Group(),knee=new T.Group(),shoe=new T.Group()
 root.add(torso,thigh);torso.add(arm);arm.add(elbow);elbow.add(hand)
 thigh.add(knee);knee.add(shoe);scene.add(root)
 root.position.set(i*.7,.944,-i)
 arm.position.set(-.23,.48,0);elbow.position.y=-.31
 thigh.position.x=-.097;knee.position.y=-.43
 const parts=[torso,arm,elbow,thigh,knee].map((joint,j)=>{
  const m=new T.Mesh(shape,mat)
  m.scale.set(1+j/7,.87,1)
  joint.add(m);batch(joint)
  const shell=joint.children.find(n=>n.isMesh)
  shell.castShadow=shell.receiveShadow=true
  return shell
 })
 return {root,torso,parts,limbs:[{arm,elbow,hand,thigh,knee,shoe}]}
}

test('Fixed jacket, sleeves and trousers keep their joint poses, shadows and new floor colours. Moving pieces stay local.',()=>{
 const scene=new T.Scene(),batch=createBatcher(new T.MeshLambertMaterial())
 const shape=new T.BoxGeometry(.12,.21,.13)
 shape.setAttribute('color',new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3).fill(.79),3))
 const coat=new T.MeshStandardMaterial({vertexColors:true,normalMap:new T.Texture(),roughnessMap:new T.Texture()})
 const rigs=Array.from({length:4},(_,i)=>{
  const mat=coat.clone();mat.color.set(0x15233a+i*42)
  const rig=coatRig(scene,batch,shape,mat,i)
  const pivot=new T.Object3D(),hinge=new T.Mesh(shape,mat)
  pivot.add(new T.Mesh(shape,mat));batch(pivot)
  // Both of these use the same finish and geometry as a fixed shell.
  // One is nested inside a moving pivot, the other updates its own pose.
  const moving=rig.parts[0].geometry
  pivot.children[0].geometry=moving;hinge.geometry=moving
  rig.torso.add(pivot,hinge)
  rig.local=[pivot.children[0],hinge]
  return rig
 })
 const sync=instanceAccessories(scene,rigs)
 const pools=scene.children.filter(n=>n.isInstancedMesh)
 assert.equal(pools.length,5)
 function check(){
  scene.updateMatrixWorld();sync()
  for(const rig of rigs)assert.ok(rig.local.every(m=>m.visible))
  for(const [j,source] of rigs[0].parts.entries()){
   const pool=pools.find(p=>p.geometry===source.geometry)
   assert.ok(pool.castShadow&&pool.receiveShadow&&pool.material.vertexColors)
   assert.equal(pool.material.normalMap,coat.normalMap)
   assert.equal(pool.material.roughnessMap,coat.roughnessMap)
   assert.equal(pool.material.color.getHex(),0xffffff)
   const expected=rigs.map(r=>r.parts[j]).filter(m=>{
    for(let p=m.parent;p;p=p.parent)if(!p.visible)return false
    return true
   })
   assert.equal(pool.count,expected.length)
   assert.equal(pool.visible,expected.length>0)
   for(const [i,part] of expected.entries()){
    const matrix=new T.Matrix4(),tint=new T.Color()
    pool.getMatrixAt(i,matrix);pool.getColorAt(i,tint)
    assert.deepEqual(matrix.elements,part.matrixWorld.elements.map(Math.fround))
    assert.deepEqual(tint.toArray(),part.material.color.toArray().map(Math.fround))
    assert.ok(!part.visible)
   }
  }
 }
 check()
 rigs[0].limbs[0].arm.visible=false
 rigs[1].root.visible=false
 rigs[2].torso.rotation.y=-1.72
 rigs[2].limbs[0].elbow.rotation.x=-1.42
 rigs[3].limbs[0].thigh.rotation.z=.812
 rigs[3].parts[0].material.color.setHex(0xd8d9dd)
 check()
 for(const rig of rigs)rig.torso.visible=false
 check()
})

test('The same geometry only instances together when PBR data, shader variant and shadow flags match',()=>{
 const scene=new T.Scene(),actors=[],batch=createBatcher(new T.MeshLambertMaterial())
 const shape=new T.BoxGeometry(.2,.4,.13)
 const base=new T.MeshStandardMaterial({
  normalMap:new T.Texture(),roughnessMap:new T.Texture(),metalnessMap:new T.Texture(),roughness:.75
 })
 const hook=shader=>{shader.uniforms.facing={value:1}}
 const key=()=>'shared-finish'
 function add(change){
  const mat=base.clone();mat.customProgramCacheKey=key;mat.onBeforeCompile=hook
  const rig=coatRig(scene,batch,shape,mat,actors.length)
  change?.(mat,rig)
  actors.push(rig)
 }
 for(let i=0;i<4;i++)add()
 for(const change of [
  m=>m.normalMap=new T.Texture(),m=>m.normalScale.x=.33,m=>m.normalScale.y=-1,
  m=>m.roughnessMap=new T.Texture(),m=>m.roughness=.38,m=>m.metalness=.72,
  m=>m.metalnessMap=new T.Texture(),m=>m.envMapIntensity=.7,
  m=>m.customProgramCacheKey=()=>'different-finish',
  (m,r)=>r.parts.forEach(p=>p.castShadow=false),
  (m,r)=>r.parts.forEach(p=>p.receiveShadow=false),
  m=>m.transparent=true
 ])add(change)
 instanceAccessories(scene,actors)()
 const pools=scene.children.filter(n=>n.isInstancedMesh)
 assert.equal(pools.length,5)
 for(const pool of pools){
  assert.equal(pool.count,4)
  assert.equal(pool.material.onBeforeCompile,hook)
  assert.equal(pool.material.customProgramCacheKey(),key())
 }
 for(const actor of actors.slice(4))assert.ok(actor.parts.every(p=>p.visible))
})

test('A second view reuses identical joint buffers and only moved slots dirty the upload',()=>{
 const scene=new T.Scene(),batch=createBatcher(new T.MeshLambertMaterial())
 const shape=new T.BoxGeometry(.12,.21,.13),coat=new T.MeshStandardMaterial()
 const rigs=Array.from({length:5},(_,i)=>coatRig(scene,batch,shape,coat,i))
 const sync=instanceAccessories(scene,rigs)
 const draw=()=>{scene.updateMatrixWorld();sync()}
 draw()
 const pool=scene.children.find(m=>m.isInstancedMesh&&m.geometry===rigs[0].parts[0].geometry)
 const attr=pool.instanceMatrix,version=attr.version
 attr.clearUpdateRanges()
 draw()
 assert.equal(attr.version,version)
 rigs[3].root.position.x+=1
 draw()
 assert.deepEqual(attr.updateRanges,[{start:48,count:32}])
 assert.equal(attr.version,version+1)
 rigs[4].root.visible=false
 rigs[1].root.position.x+=1
 draw()
 assert.deepEqual(attr.updateRanges,[{start:16,count:64}])
 attr.clearUpdateRanges()
 rigs[4].root.visible=true
 draw()
 assert.equal(pool.count,5)
 assert.equal(attr.updateRanges.length,0)
 coat.color.setHex(0x123456)
 const colors=pool.instanceColor.version
 draw()
 assert.equal(pool.instanceColor.version,colors+1)
 assert.equal(attr.updateRanges.length,0)
})
