import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Quaternion,Vector3 as V} from 'three'
import {createPose} from './motion.js'
import {isBook,bookGap,bookPoint,bookStrikePose} from './book-strike.js'

// Use the game's joint hierarchy and lengths. Only texture drawing and
// decorative ovals are stubbed so this can run without a browser or GPU.
const ctx=new Proxy({createImageData:()=>({data:{set(){}}}),createRadialGradient:()=>ctx},
 {get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {dressActor}=await import('./tailor.js')
delete globalThis.document

function group(parent,x=0,y=0,z=0){
 const n=new Group()
 n.position.set(x,y,z)
 parent?.add(n)
 return n
}
function actor(i){
 const root=group(),body=group(root),torso=group(body),head=group(torso,0,.58)
 const rig=dressActor({body,torso,head,group,oval:(parent,mat,...v)=>group(parent,...v),coat:0x334455,i})
 return {...rig,i,root,body,torso,head,pos:root.position,hit:0,floor:group()}
}

test('Only the light books, diaries and binders are usable in the hand',()=>{
 for(const label of ['책','다이어리','서류철'])assert.ok(isBook({label}))
 for(const item of [null,{}, {label:'책',bulky:true},{label:'노트북'},{label:'머그컵'},{kind:'monitor'}])assert.ok(!isBook(item))
})
const pt=(n,y=0,z=0)=>n.localToWorld(new V(0,y,z))
const neutral=new Quaternion()
const flex=node=>node.quaternion.angleTo(neutral)
for(const [label,yaw,range] of [['책',0,.82],['다이어리',1.36,.68],['서류철',-1.94,1.015]]){
 test(label+' contacts the face, rebounds and stays in the same hand',()=>{
  const p=actor(0),target=actor(1)
  const state={elapsed:1,air:0,rise:0,look:0,tilt:0,throwTime:0,reachTime:0}
  const pose=createPose({p,state:()=>state,dist:o=>p.pos.distanceTo(o.pos)})
  const heading=new V(Math.sin(yaw),0,Math.cos(yaw))
  p.root.rotation.y=yaw
  target.root.rotation.y=yaw+Math.PI
  target.pos.copy(heading).multiplyScalar(range)
  pose(target,.016)
  const item=state.holding={label,node:group(),start:new V(0,.81,.67),rot:new Quaternion()}
  pose(p,.016)
  const right=p.limbs.find(l=>l.j===-1)
  const joints=[p.body,p.torso,right.arm,right.elbow,right.hand,...p.limbs.flatMap(l=>[l.thigh,l.knee,l.shoe])]
  const prev=joints.map(n=>n.quaternion.clone())
  let cover=p.haul.position.clone(),impact
  const start=cover.clone()
  const s={type:'책치기',book:item,side:-1,target,t:0,contact:.45,duration:.48}
  for(let i=0;i<=240;i++){
   state.elapsed+=.002
   s.t=i/240
   p.swing=null
   pose(p,.002)
   p.swing=s
   bookStrikePose(p)
   const f=p.haul
   assert.equal(f.item,item)
   for(const l of p.limbs){
    assert.ok(pt(l.shoe,-.061,.19).y>-.001&&pt(l.shoe,-.061,-.067).y>-.001)
   }
   const grip=f.grip.clone().applyQuaternion(f.quaternion).add(f.position)
   assert.ok(pt(right.hand,-.056).distanceTo(grip)<.002,'binding slipped at '+i)
   assert.ok(f.position.distanceTo(cover)<.051,'cover moved abruptly at '+i)
   cover.copy(f.position)
   for(const [k,n] of joints.entries()){
    const delta=n.quaternion.angleTo(prev[k])
    assert.ok(delta<.102,'joint '+k+' at '+i+' moved '+delta)
    prev[k].copy(n.quaternion)
   }
   assert.ok(flex(right.elbow)<2.53&&flex(right.hand)<1.09,'fold '+i+' '+flex(right.elbow))
   if(i===43)assert.ok(p.body.rotation.y<-.18&&pt(right.hand).y>1.47)
   if(i===108){
    assert.ok(bookGap(p)<.002,'gap '+bookGap(p))
    assert.ok(p.body.rotation.y>.2&&p.torso.rotation.y>.32)
    impact=bookPoint(p)
    target.pos.addScaledVector(heading,4)
   }
   if(i===132)assert.ok(impact.clone().sub(bookPoint(p)).dot(heading)>.062)
  }
  assert.ok(start.distanceTo(p.haul.position)<.002)
 })
}
