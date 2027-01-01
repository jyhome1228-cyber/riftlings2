import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {sweptContact} from './strike-sweep.js'

function node(parent,x,y,z){
 const n=new Group()
 parent?.add(n)
 n.position.set(x,y,z)
 return n
}
function actor(x=0,z=0){
 const root=node(null,x,0,z)
 return {root,pos:root.position,hp:90,count:0,
  head:node(root,0,1.44,0),torso:node(root,0,.86,0),
  limbs:[-1,1].map(j=>({j,hand:node(root,0,1.68,.71),shoe:node(root,.16*j,1.26,.86)}))}
}
const clear=()=>true
const punch=()=>({type:'오른훅',side:-1,t:.43,duration:.39})

test('A moving head crosses the fist between two frames without either endpoint touching',()=>{
 const p=actor(),k=actor(-.29,.71),s=punch()
 assert.equal(sweptContact(p,s,[k],clear,[]),null)
 k.pos.x=.29;s.t+=.06
 assert.equal(sweptContact(p,s,[k],clear,[]),k)
 s.landed=true;k.pos.x=0
 assert.equal(sweptContact(p,s,[k],clear,[]),null)
})

test('A locked shoulder can be hit, but never across a barrier, behind the player or during recovery',()=>{
 const p=actor(),k=actor(.33,.71)
 p.limbs[0].hand.position.y=1.38
 const sample=(s,see=clear,blocks=[])=>sweptContact(p,s,[k],see,blocks)
 assert.equal(sample(punch()),k)
 assert.equal(sample(punch(),()=>false),null)
 assert.equal(sample(punch(),clear,[[.1,.4,.28,.18]]),null)
 for(const extra of [{t:.15},{t:.74},{rear:true},{sweeping:true},{club:true},{landed:true}])
  assert.equal(sample({...punch(),...extra}),null)
 k.pos.x=.65
 assert.equal(sample(punch()),null)
 k.pos.z=-.71;k.pos.x=0
 assert.equal(sample(punch()),null)
})

test('A new contact cannot interpolate through an intervening wall or reach a fallen ally',()=>{
 const p=actor(),k=actor(-.33,.71),s=punch()
 const sample=(see=clear)=>sweptContact(p,s,[k],see,[])
 assert.equal(sample(),null)
 k.pos.x=0;s.t+=.04
 assert.equal(sample(()=>false),null)
 k.pos.x=.33;s.t+=.04
 assert.equal(sample(),null)
 k.pos.x=0;k.down=1;k.ally=true
 assert.equal(sample(),null)
})

test('Both soles of a two-foot finisher count, but only against the combo opponent',()=>{
 const p=actor(),k=actor(.38,1.02)
 const s={...punch(),type:'발차기',leg:true,dive:true,target:actor(0,1.11)}
 assert.equal(sweptContact(p,s,[k],clear,[]),null)
 s.target=k
 assert.equal(sweptContact(p,s,[k],clear,[]),k)
})

test('An incoming head can contact the cover once, even if no target was locked when the book was raised',()=>{
 const p=actor(),k=actor(0,1),book={label:'책'}
 p.haul={item:book,quaternion:p.root.quaternion,position:p.pos.clone().set(0,1.57,.87)}
 const s={...punch(),book,type:'책치기'}
 assert.equal(sweptContact(p,s,[k],clear,[]),k)
 s.landed=true
 assert.equal(sweptContact(p,s,[k],clear,[]),null)
})

test('Cover contact follows a seated or rising head past its own chair, but no other furniture',()=>{
 const p=actor(),k=actor(.13,1),book={label:'서류철'}
 p.haul={item:book,quaternion:p.root.quaternion,position:p.pos.clone().set(0,1.17,.87)}
 k.seat={x:0,z:1}
 k.seatBlend=.78
 k.head.position.y=1.08
 const chair=[0,1,.25,.24]
 chair.item={kind:'chair'}
 const other=[0,.43,.25,.24]
 other.item={kind:'chair'}
 const sample=(blocks,see=clear)=>sweptContact(p,{...punch(),book,type:'책치기'},[k],see,blocks)
 assert.equal(sample([chair]),k)
 assert.equal(sample([chair,other]),null)
 assert.equal(sample([chair,[0,.56,1,.16]]),null)
 assert.equal(sample([chair],()=>false),null)
 k.seatBlend=0
 assert.equal(sample([chair]),null)
})
