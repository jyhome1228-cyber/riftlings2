import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,ShaderLib} from 'three'
import {articulatedHand} from './hands.js'
import {dressActor} from './tailor.js'
import {fittedShell} from './apparel.js'
import {skinMat,fabric,portrait} from './human.js'
import {hairHeight} from './hairline.js'
function group(parent,x=0,y=0,z=0){
 const g=new Group();g.position.set(x,y,z);parent.add(g);return g
}
function weights(mesh){
 const {skinWeight:w,skinIndex:i}=mesh.geometry.attributes
 for(let n=0;n<w.count;n++){
  assert.ok(Math.abs(w.getX(n)+w.getY(n)+w.getZ(n)+w.getW(n)-1)<1e-5)
  assert.ok(i.getX(n)<mesh.skeleton.bones.length&&i.getY(n)<mesh.skeleton.bones.length)
 }
}
test('each hand has independently flexing knuckles and continuous skin weight sums',()=>{
 for(const j of [-1,1]){
  const root=new Group(),hand=group(root,0,1,0)
  const rig=articulatedHand(hand,j,skinMat(0xcfac92),group)
  const mesh=hand.children.find(x=>x.isSkinnedMesh)
  assert.equal(mesh.skeleton.bones.length,16);weights(mesh)
  root.updateMatrixWorld(true)
  const before=mesh.getVertexPosition(211,new Vector3())
  rig.fingers.rotation.z=-j*1.92;rig.close();root.updateMatrixWorld(true)
  const after=mesh.getVertexPosition(211,new Vector3())
  const joints=mesh.skeleton.bones
  assert.ok(before.distanceTo(after)>.012)
  assert.ok(Math.abs(joints[4].rotation.z-joints[7].rotation.z)>.01)
  assert.ok(Math.abs(joints[15].rotation.z)>.2)
 }
})
test('tailored cloth has blended weights across the hinge and follows joint pose independently of parent',()=>{
 const actor=new Group(),arm=group(actor,0,1,0),joint=group(arm,0,-.31)
 const upper=[[-.30,.05,.05],[-.28,.06,.066],[-.15,.065,.07],[0,.07,.073],[.05,.01,.012]]
 const lower=[[-.27,.042,.046],[-.24,.048,.05],[-.08,.055,.058],[-.048,.055,.058],[-.02,.055,.06]]
 const mesh=fittedShell(arm,joint,fabric(0x192941),upper,lower,1,1,'arm')
 weights(mesh)
 assert.ok(mesh.geometry.attributes.skinWeight.array.some(x=>x>.1&&x<.9))
 actor.updateMatrixWorld(true)
 const before=mesh.getVertexPosition(7,new Vector3())
 joint.rotation.x=-1.4;actor.rotation.y=.4;actor.updateMatrixWorld(true)
 assert.ok(mesh.skeleton.bones[1].quaternion.angleTo(joint.quaternion)<.0001)
 assert.ok(before.distanceTo(mesh.getVertexPosition(7,new Vector3()))>.2)
})
test('facial action channels independently react to speech and impacts; hairlines actually vary',()=>{
 const head=new Group(),skin=skinMat(0xdca99a)
 const expression=portrait(head,2,skin,0x211d20)
 const material=head.children[0].levels[0].object.children.find(x=>x.material?.map===skin.map).material
 const shader={...ShaderLib.standard,uniforms:{}}
 material.onBeforeCompile(shader)
 expression(.1,0,0,true,.8);expression(.2,1,.8,false,0)
 const channels=shader.uniforms.faceAction.value
 assert.ok(channels.x>.5&&channels.y>.65&&channels.z>.1)
 expression(.3,0,0,false,0)
 assert.ok(channels.x<.09&&channels.y<.09)
 assert.ok(new Set(Array.from({length:8},(_,i)=>hairHeight(.83,i).toFixed(4))).size===8)
 for(let i=0;i<8;i++)for(let a=-Math.PI;a<=Math.PI;a+=.12)
  assert.ok(hairHeight(a,i)>.065&&hairHeight(a,i)<.29)
})

test('matching outfits reuse immutable buffers without sharing hand, sleeve or trouser movement',()=>{
 function actor(i,coat){
  const root=new Group(),body=group(root,0,.91),torso=group(body),head=group(torso,0,.58)
  const rig=dressActor({body,torso,head,group,oval:(p,m,...v)=>group(p,...v),coat,i})
  root.updateMatrixWorld(true)
  const meshes=[]
  root.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
  const cap=head.children.find(n=>n.isLOD).levels[0].object.children.find(o=>o.geometry?.userData.scalpCap)
  return {root,rig,meshes,cap:cap.geometry}
 }
 const a=actor(2,0x243958),b=actor(10,0x212129)
 assert.equal(a.meshes.length,6)
 assert.equal(new Set([...a.meshes,...b.meshes].map(m=>m.geometry)).size,6)
 for(const [i,m] of a.meshes.entries()){
  const other=b.meshes[i]
  assert.equal(m.geometry,other.geometry)
  assert.notEqual(m.skeleton,other.skeleton)
  assert.notEqual(m.skeleton.bones[0],other.skeleton.bones[0])
  if(m.morphTargetInfluences)assert.notEqual(m.morphTargetInfluences,other.morphTargetInfluences)
 }
 assert.notEqual(a.rig.suit,b.rig.suit)
 assert.equal(a.cap.index,b.cap.index)
 assert.notDeepEqual(a.cap.attributes.position.array,b.cap.attributes.position.array)
 const still=b.meshes.map(m=>m.getVertexPosition(7,new Vector3()))
 const limb=a.rig.limbs[0]
 limb.fingers.rotation.z=1.7;limb.elbow.rotation.x=-1.1;limb.knee.rotation.x=1
 limb.curl();a.root.updateMatrixWorld(true);b.root.updateMatrixWorld(true)
 b.meshes.forEach((m,k)=>assert.ok(still[k].distanceTo(m.getVertexPosition(7,new Vector3()))<1e-6))
 const vertex=new Vector3()
 for(const actor of [a,b])for(const mesh of actor.meshes){
  assert.ok(mesh.frustumCulled&&mesh.boundingSphere)
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
   assert.ok(mesh.boundingSphere.containsPoint(mesh.getVertexPosition(i,vertex)),mesh.name)
  }
 }
 const sleeve=m=>m.meshes.find(o=>o.name==='Tailored sleeve')
 assert.ok(sleeve(a).morphTargetInfluences.some(w=>w>0))
 assert.ok(sleeve(b).morphTargetInfluences.every(w=>w===0))
})
