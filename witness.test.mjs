import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {incident,witnessLine,startWitness,witnessPose,witnessStep} from './witness.js'
import {createPose} from './motion.js'

const profiles=[{i:2,mz:true},{i:4,name:'조 팀장'},{i:3,name:'이 주임'},{i:6,name:'강 사원'}]

test('Comments distinguish the action, personality, thrown object, and subsequent incidents',()=>{
 const events=new Set(['manager','noise','fight','roll','fall','club','glass','thrown','flying'])
 const replies=new Set()
 for(const e of events){
  for(const o of profiles){
   const line=witnessLine(e,o,null,0)
   assert.ok(!replies.has(line)&&line.length<=26)
   replies.add(line)
   assert.notEqual(witnessLine(e,o,null,1),line)
  }
 }
 for(const label of ['의자','모니터','책','화분','서류철','다이어리']){
  assert.ok(witnessLine('thrown',profiles[0],{label},0).includes(label))
 }
 assert.equal(incident('왼훅',{down:1.65,hp:10}),'fall')
 assert.equal(incident('구르기',{down:1.65}),'roll')
 assert.equal(incident('날아차기'),'flying')
 assert.equal(incident('뒤돌려차기'),'flying')
 assert.equal(incident('골프채'),'club')
 assert.equal(incident('유리'),'glass')
})

function joint(parent,x=0,y=0){
 const n=new Group()
 parent.add(n);n.position.set(x,y,0)
 return n
}
function rig(){
 const root=new Group(),body=joint(root),torso=joint(body),head=joint(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=joint(torso,j*.218,.505),elbow=joint(arm,0,-.31)
  const hand=joint(elbow,0,-.29),fingers=joint(hand,0,-.09)
  const thigh=joint(body,j*.108),knee=joint(thigh,0,-.432),shoe=joint(knee,0,-.417)
  return {j,arm,elbow,hand,fingers,thigh,knee,shoe}
 })
 return {pos:root.position,root,limbs,body,torso,head,floor:new Group(),hit:0,expression(){}}
}
test('Witness actions blend on the ordinary rig, feet on the floor and desk positions fixed',()=>{
 const state={elapsed:0}
 const base=createPose({p:{},state:()=>state,dist:()=>1})
 const seen=new Set()
 for(const event of ['club','manager','fall','roll','noise'])for(const seated of [false,true])for(const role of profiles){
  const o={...rig(),...role,seatBlend:+seated}
  o.root.rotation.y=seated?Math.PI:.22
  const point=new Vector3(-1,0,1)
  startWitness(o,event,point,0)
  const {style,duration}=o.witness
  seen.add(style)
  const nodes=[o.head,o.torso,...o.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.shoe])]
  const last=nodes.map(n=>n.quaternion.clone())
  for(let i=0;i<=Math.floor(duration*120);i++){
   const t=state.elapsed=i/120
   witnessStep(o,t,1/120,()=>{})
   base(o,1/120);witnessPose(o,t)
   for(const [k,n] of nodes.entries()){
    assert.ok(Number.isFinite(n.quaternion.length()))
    if(i)assert.ok(n.quaternion.angleTo(last[k])<.39,style+' at '+t+' joint '+k)
    last[k].copy(n.quaternion)
   }
   for(const l of o.limbs)assert.ok(l.shoe.getWorldPosition(new Vector3()).y>.05)
   if(seated)assert.ok(o.pos.length()===0&&o.root.rotation.y===Math.PI)
   if(style==='shield'&&i===40){
    if(!seated)assert.ok(o.body.position.y<.71)
    for(const l of o.limbs)assert.ok(l.hand.getWorldPosition(new Vector3()).y>o.body.position.y+.36)
   }
  }
  assert.equal(witnessStep(o,duration+.01,.01,()=>{}),false)
  assert.equal(o.witness,null)
 }
 assert.equal(seen.size,7)
})
