import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {tumblePose,knockdown} from './tumble.js'
import {launch,propImpulse,rushImpulse} from './impulse.js'
import {catchImpact,impactPose} from './impact-pose.js'
import {createPose} from './motion.js'
import {groundStrike,followPose} from './follow-hit.js'
import {strikePoint} from './contact.js'

function joint(parent,x,y){
 const n=new Group()
 parent.add(n)
 n.position.set(x,y,0)
 return n
}
function dummy(tumble,react='오른훅',angle=0){
 const root=new Group(),body=joint(root,0,.91),torso=joint(body,0,0),head=joint(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const thigh=joint(body,.108*j,0),knee=joint(thigh,0,-.432),shoe=joint(knee,0,-.417)
  const arm=joint(torso,.218*j,.505),elbow=joint(arm,0,-.31),hand=joint(elbow,0,-.29),fingers=joint(hand,0,-.09)
  return {j,thigh,knee,shoe,arm,elbow,hand,fingers}
 })
 root.position.set(1.86,0,-5.17)
 root.rotation.y=angle+Math.PI
 const o={i:2,root,pos:root.position,body,torso,head,limbs,tumble,react,pushAngle:angle,
  hit:0,block:0,stance:0,floor:new Group(),expression(){}}
 const pose=createPose({p:{},dist:()=>3,state:()=>({elapsed:1.65-o.down})})
 o.frame=t=>{
  o.down=1.65-t;pose(o,1/120);tumblePose(o)
  o.root.updateMatrixWorld(true)
 }
 return o
}
const y=(joint,dy=0,z=0)=>new Vector3(0,dy,z).applyMatrix4(joint.matrixWorld).y

test('A grounded follow-up lowers the planted fighter and meets the jacket before the defender rises',()=>{
 for(const type of ['오른훅','왼훅','발차기']){
  const p=dummy(null),target=dummy('hook'),state={air:0,rise:0,look:0,tilt:0,elapsed:0}
  p.root.rotation.y=0;p.pos.set(0,0,0);p.i=0;p.hp=target.hp=90
  target.pos.set(0,0,.78);target.frame(.71)
  const pose=createPose({p,state:()=>state,dist:()=>.78})
  const s=p.swing={target,type,contact:.43,t:0,duration:.42,side:type==='왼훅'?1:-1,leg:type==='발차기'}
  const joints=p.limbs.flatMap(l=>[l.arm,l.elbow,l.thigh,l.knee,l.shoe])
  const previous=joints.map(n=>n.quaternion.clone())
  for(let i=0;i<=100;i++){
   s.t=i/100;state.elapsed=.0042*i
   pose(p,.0042);groundStrike(p)
   p.root.updateMatrixWorld(true)
   for(const [j,n] of joints.entries()){
    if(i)assert.ok(n.quaternion.angleTo(previous[j])<.34)
    previous[j].copy(n.quaternion)
   }
   for(const l of p.limbs)assert.ok(Math.min(y(l.shoe,-.061,.19),y(l.shoe,-.061,-.067))>-.002)
   if(i===43){
    const jacket=target.torso.localToWorld(new Vector3(0,.105,0))
    jacket.y+=.124
    assert.ok(strikePoint(p).distanceTo(jacket)<.05)
    target.followAt=state.elapsed
   }
   if(i>=43){
    const t=.0042*(i-43)
    target.frame(.71+t);followPose(target,state.elapsed)
    assert.ok(Math.abs(target.down-(.94-t))<1e-6)
   }
  }
 }
})

test('A full run-up lifts the defender, carries the pose into a desk or pane and settles without foot clipping',()=>{
 const angle=-1.39
 for(const kind of ['sprintPunch','dropkick'])for(const [surface,index] of [[null,0],['desk',12],['glass',25]])for(const turn of [-.49,.49]){
  const boots=kind==='dropkick',o=dummy(boots?'dive':'rush',boots?'발차기':'오른훅',angle)
  o.root.rotation.y-=turn;o.hit=.34;o.hp=90
  o.frame(0)
  catchImpact(o,angle,o.react,kind,0)
  rushImpulse(launch(o,o.react,angle),kind)
  o.impactSide=1
  const joints=[o.root,o.body,o.torso,o.head,...o.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.knee,l.shoe])]
  const prev=joints.map(n=>n.quaternion.clone())
  for(let i=0;i<=index+84;i++){
   if(surface&&i===index){
    catchImpact(o,angle,surface==='desk'?'책상':'유리','collision',i/120)
    o.tumble=surface;o.root.rotation.y=angle+Math.PI
    if(surface==='desk')o.flight.deskImpact={}
    else o.flight.surface=surface
   }
   const t=(i>=index?i-index:i)/120
   if(t>=(surface==='desk'?.432:surface==='glass'?.325:.407))o.flight=null
   o.frame(t);impactPose(o,i/120);o.root.updateMatrixWorld(true)
   for(const [j,node] of joints.entries()){
    assert.ok(node.quaternion.angleTo(prev[j])<.35)
    prev[j].copy(node.quaternion)
   }
   for(const l of o.limbs)assert.ok(Math.min(y(l.fingers,-.074),y(l.shoe,-.056,.179),y(l.shoe,-.056,-.048))>-.01)
   if(!surface&&i===18)assert.ok(boots?o.body.position.y>1.25:o.body.position.y>1.1&&o.body.position.y<1.22)
  }
  assert.ok(o.body.position.y<.25)
 }
})

test('A hook lands on the back, a trip lands on hands and knees, then both rise',()=>{
 for(const action of ['hook','roll']){
  const o=dummy(action,'오른훅',1.2),origin=o.pos.clone(),yaw=o.root.rotation.y
  o.frame(.4)
  assert.ok(o.body.position.y<.19)
  const first=o.body.position.y
  o.frame(.48)
  assert.ok(o.body.position.y>first)
  o.frame(.7)
  const head=o.root.worldToLocal(o.head.getWorldPosition(new Vector3()))
  assert.ok(action==='hook'?head.z<-.5:head.z>.5)
  assert.equal(o.limbs.filter(l=>y(l.hand)<.1).length,action==='hook'?1:2)
  if(action==='roll')assert.ok(o.limbs.every(l=>y(l.knee)<.11))
  o.frame(1.25)
  assert.ok(o.body.position.y>.37&&o.torso.rotation.x>0)
  o.frame(1.65)
  assert.ok(o.body.position.y>.88&&Math.abs(o.torso.rotation.x)<.01)
  assert.ok(origin.equals(o.pos)&&yaw===o.root.rotation.y)
 }
})

test('Opposite hooks load opposite shoulders',()=>{
 const a=dummy('hook','오른훅'),b=dummy('hook','왼훅')
 a.frame(.65);b.frame(.65)
 assert.ok(a.body.position.x*b.body.position.x<0)
 assert.ok(a.torso.rotation.y*b.torso.rotation.y<0)
 assert.ok(y(a.limbs[1].hand)<.1&&y(b.limbs[0].hand)<.1)
})

test('Ground clearance and continuous joint rotations throughout the knockdown',()=>{
 for(const action of ['hook','roll','dive','desk','wall','glass','cast','slam'])for(const react of ['왼훅','오른훅']){
  const o=dummy(action,react,-1.47)
  const nodes=[o.body,o.torso,o.head,...o.limbs.flatMap(l=>[l.thigh,l.knee,l.shoe,l.arm,l.elbow,l.hand])]
  const prev=nodes.map(n=>n.quaternion.clone())
  for(let i=0;i<=198;i++){
   const t=i/120
   o.frame(t)
   assert.ok(y(o.head,.162)>.14&&y(o.torso,.405)>.14)
   for(const l of o.limbs){
    assert.ok(y(l.knee)>.082&&y(l.elbow)>.055&&y(l.hand)>.04&&y(l.fingers,-.074)>0)
    assert.ok(y(l.shoe,-.056,.179)>-.01&&y(l.shoe,-.056,-.048)>-.01)
   }
   for(const [k,node] of nodes.entries()){
    if(i)assert.ok(node.quaternion.angleTo(prev[k])<.32,action+' joint '+k+' at '+t)
    prev[k].copy(node.quaternion)
   }
  }
 }
})

test('No changes to unrecognized or expired states',()=>{
 for(const [tumble,down] of [[undefined,1.1],['unknown',1.23],['hook',0],['roll',-1]]){
  const o=dummy(tumble)
  o.down=down
  o.body.rotation.x=.74
  const frozen=o.root.toJSON()
  tumblePose(o)
  assert.deepEqual(o.root.toJSON(),frozen)
 }
})

test('A kick carries both heels into contact, then hands brace against a wall or shield the face from glass',()=>{
 for(const mode of ['launch','spin','dive'])for(const surface of ['wall','glass']){
  const o=dummy(mode,'날아차기',1.2)
  o.flight={kick:true,range:3,t:0,duration:.52}
  for(let i=0;i<=20;i++)o.frame(i/120)
  assert.ok(o.limbs.every(l=>y(l.shoe)>.31))
  assert.ok(o.body.position.y>1.14&&o.torso.rotation.x<-.45)
  const original=o.pos.clone(),yaw=o.root.rotation.y,hip=o.body.position.clone()
  const nodes=[o.body,o.torso,o.head,...o.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.knee,l.shoe])]
  const before=nodes.map(n=>n.quaternion.clone())
  catchImpact(o,1.2,surface==='wall'?'벽':'유리','collision',1)
  o.flight.surface=o.tumble=surface
  for(let i=0;i<=54;i++){
   const t=i/120
   o.frame(t)
   impactPose(o,1+t)
   o.root.updateMatrixWorld(true)
   if(i===0)assert.ok(o.body.position.distanceTo(hip)<.001)
   for(const [k,n] of nodes.entries()){
    assert.ok(n.quaternion.angleTo(before[k])<.34,mode+' into '+surface+' at '+t+' joint '+k)
    before[k].copy(n.quaternion)
   }
   if(i===18){
    const head=o.head.getWorldPosition(new Vector3())
    for(const {hand} of o.limbs){
     const distance=hand.getWorldPosition(new Vector3()).distanceTo(head)
     assert.ok(surface==='wall'?distance>.58:distance<.43)
    }
    assert.ok(surface==='wall'?o.torso.rotation.x>.15:o.torso.rotation.x<-.1)
   }
   if(i===48)assert.ok(o.body.position.y<.19)
  }
  assert.ok(original.equals(o.pos)&&yaw===o.root.rotation.y)
 }
})

test('A descending blow folds the knees, a running kick lifts both shoes, a sweep twists to the struck side',async()=>{
 const fresh={hp:82,maxHP:120}
 assert.equal(knockdown(fresh,'골프채','sweep'),null)
 assert.equal(knockdown({...fresh,hp:36},'골프채','sweep'),'sweep')
 assert.equal(knockdown(fresh,'골프채','overhead'),'fold')
 assert.equal(knockdown(fresh,'날아차기'),'launch')
 const fold=dummy('fold'),kick=dummy('launch'),sweep=dummy('sweep'),other=dummy('sweep')
 sweep.impactSide=-1;other.impactSide=1
 for(const o of [fold,kick,sweep,other])o.frame(.175)
 assert.ok(kick.body.position.y-fold.body.position.y>.29)
 assert.ok(kick.limbs.every(l=>y(l.shoe)>.13))
 assert.ok(sweep.torso.rotation.y<-.45&&other.torso.rotation.y>.45)
 for(const o of [fold,kick,sweep,other]){
  o.frame(.408);assert.ok(o.body.position.y<.19)
  o.frame(1.65);assert.ok(o.body.position.y>.88)
 }
})

test('A forward throw rises after release while a slam drops immediately, then both brace and recover',()=>{
 for(const [mode,air] of [['cast',.42],['slam',.23]]){
  const o=dummy(mode,'메치기',-.98)
  o.frame(0)
  const start=o.body.position.y
  o.frame(air*.14)
  assert.equal(o.body.position.y>start,mode==='cast')
  o.frame(air*.53)
  assert.ok(o.limbs.every(l=>y(l.shoe)>.29))
  assert.ok(o.torso.rotation.x<-.85)
  o.frame(air)
  assert.ok(o.body.position.y<.18&&o.torso.rotation.x< -1.5)
  assert.ok(o.limbs.some(l=>y(l.hand)<.1))
  o.frame(air+.072)
  assert.ok(o.body.position.y>.24)
  o.frame(1.65)
  assert.ok(o.body.position.y>.88&&Math.abs(o.torso.rotation.x)<.01)
 }
})

test('Thrown shoulders lead the contact with furniture and the face is guarded against glass',()=>{
 for(const target of ['desk','glass']){
  const o=dummy('cast','메치기',-.66)
  o.flight={cast:true}
  o.frame(.183)
  const hip=o.body.position.clone()
  const nodes=[o.body,o.torso,o.head,...o.limbs.flatMap(l=>[l.thigh,l.knee,l.shoe,l.arm,l.elbow,l.hand])]
  const before=nodes.map(n=>n.quaternion.clone())
  catchImpact(o,-.66,target==='desk'?'책상':'유리','collision',1)
  o.tumble=target
  for(let i=0;i<=50;i++){
   o.frame(i/120)
   impactPose(o,1+i/120)
   o.root.updateMatrixWorld(true)
   if(i===0)assert.ok(o.body.position.distanceTo(hip)<.001)
   if(i===18){
    if(target==='desk')assert.ok(o.torso.rotation.x<-.77)
    else{
     const head=o.head.getWorldPosition(new Vector3())
     assert.ok(o.limbs.every(({hand})=>hand.getWorldPosition(new Vector3()).distanceTo(head)<.43))
    }
   }
   for(const [k,n] of nodes.entries()){
    const angle=n.quaternion.angleTo(before[k])
    assert.ok(angle<.35,target+' at '+i+' joint '+k+' '+angle)
    before[k].copy(n.quaternion)
   }
  }
  assert.ok(o.body.position.y<.2)
 }
})

test('Tool sweeps lift both heels and keep joint motion continuous through the second impact',()=>{
 for(const [tool,lift] of [['bat',.285],['golf',.237],['mop',.168]])for(const target of ['desk','glass']){
  const o=dummy('sweep','골프채',.33)
  o.flight={tool,lift}
  o.frame(.154)
  assert.ok(o.limbs.every(l=>y(l.shoe)>.15))
  const hip=o.body.position.clone()
  const nodes=[o.body,o.torso,o.head,...o.limbs.flatMap(l=>[l.thigh,l.knee,l.shoe,l.arm,l.elbow,l.hand])]
  const prev=nodes.map(n=>n.quaternion.clone())
  catchImpact(o,.33,target==='desk'?'책상':'유리','collision',1)
  o.tumble=target
  for(let i=0;i<=50;i++){
   o.frame(i/120)
   impactPose(o,1+i/120)
   o.root.updateMatrixWorld(true)
   if(i===0)assert.ok(o.body.position.distanceTo(hip)<.001)
   for(const [k,n] of nodes.entries()){
    assert.ok(n.quaternion.angleTo(prev[k])<.35,tool+' into '+target+' at '+i+' joint '+k)
    prev[k].copy(n.quaternion)
   }
  }
  assert.ok(o.body.position.y<.2)
 }
})

test('A broad seat lifts both heels, while a monitor turns the shoulder further',()=>{
 const samples=[]
 for(const kind of ['chair','monitor']){
  const o=dummy(knockdown({},'던지기',kind,true),'던지기')
  assert.equal(o.tumble,'projectile')
  o.frame(0)
  catchImpact(o,0,'던지기',kind,0)
  propImpulse(launch(o,'던지기',0,true),kind)
  for(let i=0;i<=18;i++){o.frame(i/120);impactPose(o,i/120)}
  o.root.updateMatrixWorld(true)
  assert.ok(o.limbs.every(l=>y(l.shoe)>.36))
  samples.push([o.body.position.y,Math.abs(o.torso.rotation.y)])
 }
 assert.ok(samples[0][0]>samples[1][0]+.05)
 assert.ok(samples[1][1]>samples[0][1]+.2)
 assert.equal(knockdown({},'던지기','laptop',true),'launch')
 assert.equal(knockdown({seatBlend:1},'던지기','chair',true),null)
})

test('Thrown prop recoil blends into glass, desk or floor without swapping the bracing arm',()=>{
 for(const kind of ['chair','monitor'])for(const target of ['desk','glass',null])for(const turn of [-.45,.48]){
  const a=-1.39,o=dummy('projectile','던지기',a)
  o.root.rotation.y-=turn
  o.frame(0)
  catchImpact(o,a,'던지기',kind,0)
  propImpulse(launch(o,'던지기',a,true),kind)
  const nodes=[o.root,o.body,o.torso,o.head,...o.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.knee,l.shoe])]
  const prev=nodes.map(n=>n.quaternion.clone())
  for(let i=0;i<103;i++){
   const collision=target&&i>=14
   if(target&&i===14){
    catchImpact(o,a,target==='desk'?'책상':'유리','collision',i/120)
    o.tumble=target
    o.root.rotation.y=a+Math.PI
    if(target==='desk')o.flight.deskImpact={}
    else o.flight.surface='glass'
   }
   const t=(collision?i-14:i)/120
   if(t>=(target==='desk'?.432:target==='glass'?.325:.407))o.flight=null
   o.frame(t)
   impactPose(o,i/120)
   o.root.updateMatrixWorld(true)
   for(const [k,n] of nodes.entries()){
    assert.ok(n.quaternion.angleTo(prev[k])<.35,kind+' into '+target+' at '+i+' joint '+k)
    prev[k].copy(n.quaternion)
   }
   for(const l of o.limbs){
    assert.ok(y(l.elbow)>.052&&y(l.hand)>.04&&y(l.fingers,-.074)>0)
    assert.ok(y(l.shoe,-.056,.179)>-.01&&y(l.shoe,-.056,-.048)>-.01)
   }
   if(collision&&i===32){
    if(target==='desk')assert.ok(o.torso.rotation.x<-.87)
    else{
     const head=o.head.getWorldPosition(new Vector3())
     assert.ok(o.limbs.every(l=>l.hand.getWorldPosition(new Vector3()).distanceTo(head)<.44))
    }
   }
  }
  assert.ok(o.body.position.y<.22)
 }
})
