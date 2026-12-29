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
