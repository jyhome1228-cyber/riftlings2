import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,ShaderLib} from 'three'
import {articulatedHand} from './hands.js'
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
