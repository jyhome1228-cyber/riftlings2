import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,ShaderLib} from 'three'
import {longHair,portrait,skinMat} from './human.js'
import {strands} from './portrait-surfaces.js'
import {hairHeight} from './hairline.js'

test('Different cuts close at the nape, keep the bob outside the neck and share the same fibre maps',()=>{
 let length
 for(const i of [0,1,2,3,4,5,6,7,8,10,14]){
  const head=new Group()
  portrait(head,i,skinMat(0xdab19a),0x211d20)
  let cap
  head.traverse(node=>{if(node.geometry?.userData.scalpCap)cap=node})
  const {position:p,color,uv}=cap.geometry.attributes
  const [rows,cols]=cap.geometry.userData.grid
  assert.equal(cap.material.normalMap,strands.normalMap)
  const shader={...ShaderLib.standard}
  cap.material.onBeforeCompile(shader)
  assert.ok(shader.fragmentShader.includes('tbn[1]'))
  for(const field of [p,uv,color,cap.geometry.attributes.normal])assert.ok(field.array.every(Number.isFinite))
  for(let v=0;v<=rows;v++){
   const end=cols*(rows+1)+v
   assert.ok(Math.abs(p.getX(v)-p.getX(end))<1e-5)
   assert.ok(Math.abs(p.getY(v)-p.getY(end))<1e-5)
   assert.ok(Math.abs(p.getZ(v)-p.getZ(end))<1e-5)
   assert.ok(Math.abs(uv.getX(end)-uv.getX(v)-1)<1e-5)
  }
  if(i%8===3||i%8===6){
   for(let v=0;v<p.count;v++){
    if(p.getY(v)<.036)assert.ok(Math.hypot(p.getX(v),p.getZ(v))>.064,'clear of shirt and neck')
   }
  }else assert.ok(hairHeight(Math.PI/2,i)>.15)
  const drape=longHair(head)
  assert.equal(drape.material,cap.material)
  assert.equal(drape.geometry,length??=drape.geometry)
  drape.visible=false
  assert.ok(cap.visible)
 }
})
