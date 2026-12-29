import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {upholsteredFoam} from './studio-seat.js'

test('Woven cushions keep a rolled edge, lumbar curve and valid normals inside the chair pickup volume',()=>{
 let triangles=0
 for(const back of [false,true]){
  const g=upholsteredFoam(back)
  const {position:p,normal:n,uv}=g.attributes
  assert.equal(n.count,p.count)
  assert.equal(uv.count,p.count)
  const v=new Vector3(),direction=new Vector3()
  const bump=[]
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i)
   direction.fromBufferAttribute(n,i)
   assert.ok(Math.abs(direction.length()-1)<1e-5&&direction.dot(v)>0)
   assert.ok(Math.abs(v.x)<=.253&&Math.abs(v.z+(back?.232:0))<=.334)
   assert.ok(v.y+(back?.818:.475)<=1.116)
   if(back&&v.z<0&&Math.abs(v.x)<.001)bump.push(v.z-.132*v.y)
   if(!back&&v.y>0&&Math.abs(v.z)<.001)bump.push(v.y)
  }
  assert.ok(Math.max(...bump)-Math.min(...bump)>.008)
  triangles+=g.index.count/3
 }
 assert.ok(triangles<750)
})
