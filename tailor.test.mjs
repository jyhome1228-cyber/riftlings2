import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Matrix4,Raycaster} from 'three'
import {dressActor} from './tailor.js'

function group(parent,x=0,y=0,z=0){
 const g=new Group();parent.add(g);g.position.set(x,y,z);return g
}
function person(i){
 const root=new Group(),body=group(root,0,.91),torso=group(body),head=group(torso,0,.58)
 const rig=dressActor({body,torso,head,group,oval:(p,m,...v)=>group(p,...v),coat:0x243958,i})
 let hem
 torso.traverse(n=>{if(n.material===rig.suit&&n.morphTargetInfluences&&!n.isSkinnedMesh)hem=n})
 root.updateMatrixWorld(true)
 return {root,torso,hem,...rig}
}
test('wool, cotton and silk share texture storage and retain distinct finishes as suits change colour',()=>{
 const a=person(2),b=person(2)
 const cloth=actor=>new Set(actor.torso.children.map(m=>m.material).filter(m=>m?.map===actor.suit.map))
 const finishes=cloth(a),other=cloth(b)
 assert.equal(finishes.size,3)
 assert.equal(new Set([...finishes].map(m=>m.roughness)).size,3)
 for(const m of finishes){
  assert.equal(m.normalMap,a.suit.normalMap)
  assert.equal(m.roughnessMap,a.suit.roughnessMap)
  assert.equal(other.has(m),m!==a.suit)
 }
 a.suit.color.set(0x641629)
 assert.equal(b.suit.color.getHex(),0x243958)
})
test('lifting a thigh moves the coat tails without tearing the waist or splitting its shading',()=>{
 const {torso,hem,suit,limbs}=person(1)
 const base=torso.children.filter(m=>m.material===suit).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0]
 const p=hem.geometry.attributes.position
 let start=p.count-1
 while(p.getY(start-1)===p.getY(start))start--
 assert.ok(p.count-start>16)
 for(const name of ['position','normal','color','uv']){
  const a=hem.geometry.attributes[name],b=base.geometry.attributes[name]
  assert.deepEqual(a.array.subarray(start*a.itemSize),b.array.subarray(0,(p.count-start)*b.itemSize))
 }
 limbs[0].thigh.rotation.x=-.93
 limbs[0].curl()
 assert.ok(hem.morphTargetInfluences.some(v=>v>.5))
 const deformed=new Vector3(),flat=new Vector3()
 for(let i=start;i<p.count;i++)assert.ok(hem.getVertexPosition(i,deformed).distanceTo(flat.fromBufferAttribute(p,i))<1e-7)
})
test('trousers stay within the coat in a relaxed stance on slim and broad rigs',()=>{
 for(const i of [1,2]){
  const {root,torso,hem,limbs}=person(i)
  torso.rotation.set(.05,.08,.06)
  for(const {thigh,j,curl} of limbs){
   thigh.rotation.set(-.17,.04,.03*j);curl()
   root.updateMatrixWorld(true)
   const mesh=thigh.children.find(m=>m.isSkinnedMesh)
   const transform=new Matrix4().copy(torso.matrixWorld).invert().multiply(mesh.matrixWorld)
   const v=new Vector3(),origin=new Vector3(),ray=new Raycaster()
   let sampleCount=0
   for(let k=0;k<mesh.geometry.attributes.position.count;k++){
    mesh.getVertexPosition(k,v).applyMatrix4(transform)
    if(v.y<-.032||v.y>.052||Math.hypot(v.x,v.z)<.07)continue
    origin.set(0,v.y,0).applyMatrix4(torso.matrixWorld)
    const distance=v.applyMatrix4(torso.matrixWorld).distanceTo(origin)
    ray.set(origin,v.sub(origin).normalize())
    const hit=ray.intersectObject(hem,false)[0]
    assert.ok(hit&&hit.distance>=distance-.0001)
    sampleCount++
   }
   assert.ok(sampleCount>0)
  }
 }
})
