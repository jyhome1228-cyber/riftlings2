import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Color} from 'three'
import {createPose} from './motion.js'
import {cleanerPose,fitCleaner,challenge,lunge,bladeContact,sheathe} from './cleaner.js'
import {crowd} from './crowd.js'

const group=(parent,x=0,y=0,z=0)=>{
 const n=new Group()
 n.position.set(x,y,z)
 parent?.add(n)
 return n
}
function rig(i,name,x,z,hp,coat,line,role){
 const root=group(),body=group(root,0,.91),torso=group(body),head=group(torso,0,.58)
 return {i,name,root,body,torso,head,role,hp,hit:0,pos:root.position,homePos:new Vector3(),
  suit:{color:new Color()},floor:group(),tag:{firstChild:{},childNodes:[{},{}]}}
}
test('A single cleaner rig moves between roster slots and retains a separate settled pose per floor',()=>{
 let made=0
 const crew=crowd((...args)=>{
  const o=rig(...args)
  if(o.role==='clean'){made++;o.root.scale.setScalar(.91)}
  return o
 },{},()=>group())
 const worker=()=>crew.npcs.find(o=>o.role==='clean')
 assert.equal(worker(),undefined)
 crew.enter(4)
 const first=worker()
 first.hp=0
 first.torso.rotation.x=1.12
 for(const n of [3,2,6,5,1,4]){
  crew.enter(n)
  if(n===1||n===4){
   const o=worker()
   assert.equal(o.root,first.root)
   assert.equal(o.hp,n===4?0:65)
   assert.ok(Math.abs(o.torso.rotation.x-(n===4?1.12:0))<1e-5)
  }else assert.equal(first.root.visible,false)
  for(const [i,o] of crew.npcs.entries()){
   assert.equal(o.i,i+1)
   assert.equal(o.root.scale.y,o.role==='clean'?.91:1)
  }
 }
 assert.equal(made,1)
})

test('Cleaner balances on two planted shoes while scolding and releases the gesture in combat',async()=>{
 const ctx={createImageData:()=>({data:new Uint8ClampedArray(256*256*4)}),putImageData(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const {dressActor}=await import('./tailor.js')
 delete globalThis.document
 const o=rig(13,'청소부 할머니',0,0,65,0x247e78,'','clean')
 Object.assign(o,dressActor({...o,group,oval:(parent,m,...v)=>group(parent,...v),coat:0x247e78}))
 assert.equal(o.root.scale.y,.91)
 const state={elapsed:0,air:0,rise:0,look:0,tilt:0}
 const pose=createPose({p:{},state:()=>state,dist:()=>1.8})
 o.msg='거기! 젖은 바닥에 발자국 좀 봐!'
 let low=Infinity,high=0
 for(let n=0;n<160;n++){
  state.elapsed=n/60
  o.time=2.7-state.elapsed
  pose(o,1/60);cleanerPose(o,state.elapsed,1/60)
  assert.ok(o.torso.rotation.x>.4)
  assert.ok(o.head.getWorldPosition(new Vector3()).z-o.body.getWorldPosition(new Vector3()).z>.17)
  const y=o.limbs[0].hand.getWorldPosition(new Vector3()).y
  low=Math.min(low,y);high=Math.max(high,y)
  for(const l of o.limbs){
   const foot=l.shoe.getWorldPosition(new Vector3()).divideScalar(.91)
   assert.ok(foot.distanceTo(new Vector3(.125*l.j,.061,.047*l.j))<.002)
   assert.ok(Math.abs(l.elbow.rotation.x)<2.68)
  }
 }
 assert.ok(high-low>.18)
 o.hit=.22
 const q=o.head.quaternion.clone()
 cleanerPose(o,state.elapsed+.05,1/60)
 assert.ok(o.head.quaternion.angleTo(q)<.00001)
 o.root.traverse(m=>{
  if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
 })
})

test('Real cleaner geometry, clothing and both portrait levels are retained on 1F and 4F',async()=>{
 const ctx={createImageData:()=>({data:new Uint8ClampedArray(256*256*4)}),putImageData(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const {dressActor}=await import('./tailor.js')
 delete globalThis.document
 const {Mesh,MeshLambertMaterial,SphereGeometry}=await import('three')
 const {createBatcher}=await import('./gpu.js')
 const batch=createBatcher(new MeshLambertMaterial({vertexColors:true}))
 const orb=new SphereGeometry(.5,10,8)
 function oval(p,m,x,y,z,w,h,d){
  const n=new Mesh(orb,m)
  n.position.set(x,y,z);n.scale.set(w,h,d);p.add(n)
  return n
 }
 const crew=crowd((...args)=>{
  const o=rig(...args)
  if(o.role==='clean'){
   Object.assign(o,dressActor({...o,oval,group,coat:args[5]}))
   o.root.traverse(n=>{if(n.isGroup)batch(n)})
  }
  return o
 },{},()=>group())
 let first
 for(const floor of [1,4,1,4]){
  crew.enter(floor)
  const o=crew.npcs.find(n=>n.role==='clean')
  first??=o.root
  assert.equal(o.root,first)
  assert.equal(o.gender,'female')
  assert.ok(o.floor.isObject3D)
  const lod=o.head.children.find(m=>m.isLOD)
  const [near,far]=lod.levels.map(l=>l.object)
  const inks=new Set()
  near.traverse(n=>{if(n.isMesh)inks.add(n.material.color.getHex())})
  assert.ok(inks.has(0xdeab8e)&&inks.has(0x682b42)&&inks.has(0x7d4152),'dedicated complexion, frames and silver chignon band')
  assert.ok(o.limbs.every(l=>l.hand.children.some(n=>n.material?.color.getHex()===0xe06e86)))
  assert.ok(o.limbs.every(l=>l.shoe.children.some(n=>n.material?.color.getHex()===0xd3cec0)))
  const pos=far.geometry.attributes.position
  const ink=far.geometry.attributes.color
  let bun=0
  for(let j=0;j<pos.count;j++)if(pos.getZ(j)<-.146&&pos.getY(j)>.185&&ink.getX(j)>.19)bun++
  assert.ok(bun>70,'silver bun survives distant simplification')
 }
})

test('Hidden glove tool, pocket reach, committed attack and dodge follow the real hand at different ranges',async()=>{
 const {dressActor}=await import('./tailor.js')
 const o=rig(13,'최 여사님',0,0,65,0x247e78,'','clean')
 Object.assign(o,dressActor({...o,group,oval:(parent,m,...v)=>group(parent,...v),coat:0x247e78}))
 const p=rig(0,'박 대리',0,0,100)
 const state={elapsed:0,air:0,rise:0,look:0,tilt:0}
 const pose=createPose({p,state:()=>state,dist:()=>o.pos.distanceTo(p.pos)})
 const move=(n,x,z)=>{n.pos.x+=x;n.pos.z+=z}
 const face=(n,v)=>{n.root.rotation.y=Math.atan2(v.pos.x-n.pos.x,v.pos.z-n.pos.z)}
 const walk=()=>assert.fail('already in range')
 const base={limbs:o.limbs}
 for(const [dist,angle] of [[.61,0],[.87,.5],[1.61,-1.7]]){
  o.pos.set(0,0,0)
  p.pos.set(Math.sin(angle)*dist,0,Math.cos(angle)*dist)
  o.count=o.cd=0
  fitCleaner(base,o)
  assert.equal(o.knife.visible,false)
  assert.equal(o.knife.parent,o.limbs[0].hand)
  assert.equal(challenge(o,p,0,.016,true,move,face,walk),'warn')
  let chimes=0
  for(let i=0;i<=70;i++){
   state.elapsed=i/60
   if(challenge(o,p,state.elapsed,1/60,true,move,face,walk)==='draw')chimes++
   pose(o,1/60)
   cleanerPose(o,state.elapsed,1/60)
   assert.equal(o.knife.visible,i>=22)
   if(i===20){
    const wrist=o.torso.worldToLocal(o.limbs[0].hand.getWorldPosition(new Vector3()))
    assert.ok(wrist.z<.23&&Math.abs(wrist.x)<.1)
   }
   if(i<63)assert.ok(!o.swing)
  }
  assert.equal(chimes,1)
  const s=o.swing
  assert.ok(s.knife&&s.power>0&&s.duration*s.contact>.35)
  while(s.t<s.contact){
   lunge(o,s,1/60,move)
   s.t=Math.min(s.contact,s.t+1/60/s.duration)
   pose(o,1/60)
   cleanerPose(o,state.elapsed+s.t*s.duration,1/60)
   assert.ok(Number.isFinite(o.knife.getWorldPosition(new Vector3()).x))
  }
  assert.ok(bladeContact(o,p),'failed contact at range '+dist)
  p.pos.x+=.68*Math.cos(angle);p.pos.z-=.68*Math.sin(angle)
  assert.equal(bladeContact(o,p),false)
  challenge(o,p,2,1/60,false,move,face,walk)
  assert.equal(o.count,0)
  assert.equal(o.swing,null)
  assert.equal(o.knife.visible,false)
 }
 assert.equal(o.limbs[0].hand.children.filter(n=>n.name===o.knife.name).length,1)
 o.revealAt=0;o.count=1;o.knife.visible=true
 o.onWatch=true;o.gun=group(o.limbs[0].hand)
 cleanerPose(o,1.5,1/60)
 assert.equal(o.knife.visible,false)
 sheathe(o)
 assert.equal(o.revealAt,null)
})
