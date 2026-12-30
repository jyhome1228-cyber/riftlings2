import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Quaternion,Vector3 as V} from 'three'
import {createPose,carryFrame} from './motion.js'
import {contactGap,strikePoint} from './contact.js'
import {beginDive,diveTravel,divePose,landDive,cancelDive} from './dropkick.js'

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
function fixture(){
 const p=actor(0),state={elapsed:0,air:0,look:0,tilt:0,rise:0}
 const pose=createPose({p,state:()=>state,dist:o=>p.pos.distanceTo(o.pos)})
 return {p,state,tick(o=p){state.elapsed+=1/60;pose(o,1/60)}}
}

test('the hitting knuckles, sole, knee and spinning heel reach the target on the damage frame',()=>{
 const {p,state,tick}=fixture(),target=actor(1)
 target.root.rotation.y=Math.PI
 for(const [type,d,running] of [['오른훅',.695],['왼훅',.695],['니킥',.55],['발차기',.995],
  ['오른훅',.695,true],['발차기',.995,true],['날아차기',.98],['되돌려차기',.985]]){
  target.pos.z=d;tick(target)
  const spin=type==='되돌려차기',contact=spin?.58:.43
  const swing=p.swing={type,leg:!type.endsWith('훅'),target,side:type==='왼훅'?1:-1,running,contact}
  p.stride=running?1:0
  for(let i=0;i<=20;i++){
   swing.t=contact*i/20
   state.air=spin||type==='날아차기'?.72-.66*swing.t:0
   tick()
  }
  assert.ok(contactGap(p)<.002,type)
  if(spin){
   const heel=strikePoint(p)
   assert.ok(Math.abs(Math.abs(p.body.rotation.y)-Math.PI)<.01)
   assert.equal(p.root.rotation.y,0)
   swing.t+=.05;tick()
   assert.ok(strikePoint(p).x>heel.x+.09)
  }
 }
})

test('flying sole reaches seated opponents turned in every direction at the jump apex',()=>{
 const {p,state,tick}=fixture(),target=actor(1)
 target.seatBlend=1;target.pos.z=.98
 p.stride=1;p.moving=p.sprinting=true
 state.air=.36
 for(let i=0;i<64;i++){
  target.root.rotation.y=i*Math.PI/32
  p.swing={type:'날아차기',target,leg:true,side:-1,contact:.43,t:.43,duration:.56,airborne:true}
  tick(target);tick()
  assert.ok(contactGap(p)<.002,'sole misses jacket at '+target.root.rotation.y)
 }
})

test('neither leg snaps straight at take-off or touchdown, including a late jump attack',()=>{
 const {p,state}=fixture(),target=actor(1)
 const pose=createPose({p,state:()=>state,dist:()=>.98})
 const dt=.56/400
 target.pos.z=.98;target.root.rotation.y=Math.PI
 for(const start of [.72,.56]){
  p.swing={type:'날아차기',target,leg:true,side:-1,contact:.43,t:0,duration:.56,airborne:true}
  let last
  for(let i=0;i<=680;i++){
   if(i<=400)p.swing.t=i/400
   else p.swing=null
   state.air=Math.max(0,start-i*dt)
   state.elapsed+=dt
   pose(target,dt);pose(p,dt)
   const knees=p.limbs.map(l=>l.knee.rotation.x)
   if(last)assert.ok(knees.every((k,j)=>Math.abs(k-last[j])<.055),'knee pop at '+i)
   if(i===172){
    assert.ok(contactGap(p)<.002)
    assert.ok(knees[1]>1.9)
   }
   last=knees
  }
  for(const l of p.limbs)assert.ok(Math.abs(l.shoe.getWorldPosition(new V()).y-.061)<.001)
 }
})

test('palms stay on the object when lifting, running, turning, drinking and throwing',()=>{
 const {p,state,tick}=fixture()
 for(const [label,kind,y,x] of [['모니터','monitor',1.114,.395],['의자','chair',.558,.279],['노트북','laptop',.788,.238],
  ['화분','pot',.618,.209],['책',null,.81,-.088],['다이어리',null,.81,-.088],['서류철',null,.81,-.14],['머그컵',null,.86,.093]]){
  p.pos.set(0,0,0);p.root.rotation.y=0
  const item=state.holding={kind,label,bulky:!!kind,start:new V(0,y,.82),rot:new Quaternion(),node:group()}
  for(let i=0;i<=155;i++){
   state.reachTime=Math.max(0,.78-i/60)
   state.throwTime=i>=136?.54-(i-136)/60:0
   p.sip=label==='머그컵'&&i>=78?Math.max(0,.94-(i-78)/60):0
   p.moving=i>=48&&i<78;p.stride=+p.moving
   if(p.moving){p.pos.z+=.07;p.root.rotation.y+=.04}
   tick()
   if(i<18)continue
   const f=carryFrame(p,item)
   assert.ok(Math.abs(f.grip.x-x)<.001,label)
   for(const l of p.limbs){
    if(!kind&&l.j===1)continue
    const point=f.grip.clone()
    if(kind)point.x*=l.j
    point.applyQuaternion(f.quaternion).add(f.position)
    const palm=l.hand.localToWorld(new V(0,-.056,0))
    assert.ok(palm.distanceTo(point)<.002,label+' frame '+i)
   }
   if(p.sip>.32&&p.sip<.59){
    const rim=new V(0,.078,.069).applyQuaternion(f.quaternion).add(f.position)
    assert.ok(rim.distanceTo(p.head.localToWorld(new V(0,.08,.117)))<.002)
   }
  }
 }
})

test('running plants shoes on the floor without skating through stance',()=>{
 const {p,tick}=fixture()
 p.moving=true;p.stride=1
 let last,frames=0,slide=0
 for(let i=0;i<180;i++){
  p.pos.z+=4.4/60;tick()
  const ankle=p.limbs[0].shoe.getWorldPosition(new V())
  assert.ok(ankle.y>.059)
  if(i>35&&ankle.y<.08&&last.y<.08){slide+=Math.abs(last.z-ankle.z);frames++}
  last=ankle
 }
 assert.ok(frames>20&&slide/frames<.002)
})

test('full sprint after a fight releases guard, pumps arms and has a flight phase',()=>{
 const {p,state,tick}=fixture()
 p.count=2;p.combatUntil=20
 state.guarded=true
 for(let i=0;i<25;i++)tick()
 assert.ok(p.block>.9)
 p.sprinting=p.moving=true;p.stride=1
 let back=0,front=0,flight=0,clearance=0,slides=0,slide=0,last
 for(let i=0;i<150;i++){
  p.pos.z+=6.65/60;tick()
  if(i<25)continue
  const l=p.limbs[0],ankle=l.shoe.getWorldPosition(new V())
  const hand=l.hand.getWorldPosition(new V()).sub(p.pos)
  back=Math.min(back,hand.z);front=Math.max(front,hand.z)
  assert.ok(p.stance<.01&&p.block<.01)
  assert.ok(p.torso.rotation.x>.24)
  if(ankle.y>.16&&p.limbs[1].shoe.getWorldPosition(new V()).y>.16)flight++
  clearance=Math.max(clearance,ankle.y)
  if(ankle.y<.08&&last?.y<.08){slide+=Math.abs(last.z-ankle.z);slides++}
  last=ankle
 }
 assert.ok(front>.51&&back<-.16&&flight>23&&clearance>.5)
 assert.ok(slides>12&&slide/slides<.002)
})

test('running attacks reach at all phases of a 6.65 m/s sprint',()=>{
 const {p,tick}=fixture(),target=actor(1)
 target.root.rotation.y=Math.PI
 p.sprinting=p.moving=true;p.stride=1
 for(const [type,d] of [['오른훅',.695],['왼훅',.695],['발차기',.995]]){
  for(let i=0;i<48;i++){
   p.pos.z+=6.65/60;target.pos.z=p.pos.z+d
   tick(target)
   p.swing={type,leg:type==='발차기',target,side:type==='왼훅'?1:-1,running:true,t:.43}
   tick()
   assert.ok(contactGap(p)<.002,type)
  }
 }
})

test('spinning heel folds back into the jump and knees absorb the landing',()=>{
 const {p,state,tick}=fixture(),target=actor(1)
 target.root.rotation.y=Math.PI;target.pos.z=.985;tick(target)
 let last,maxStep=0,low=1
 const kick={target,type:'되돌려차기',leg:true,side:-1,contact:.58}
 for(let i=0;i<=60;i++){
  state.air=Math.max(0,.67-i/60)
  kick.t=i/40
  p.swing=i<40?kick:null
  tick()
  const ankle=p.limbs[0].shoe.getWorldPosition(new V())
  if(last)maxStep=Math.max(maxStep,last.distanceTo(ankle))
  if(i>41&&i<50)low=Math.min(low,p.body.position.y)
  last=ankle
 }
 assert.ok(maxStep<.27)
 assert.ok(low<.83&&p.body.position.y>.89)
 assert.ok(last.y>.059&&last.y<.073)
})

test('chair clears the crown either way round and laptop rises on both palms before release',()=>{
 // Measure the skull centre in the moving prop's local space against
 // the actual chair seat, back and casters, or the laptop deck and lid.
 const chair=[[0,-.083,0,.5,.09,.49],[0,.26,.232,.49,.586,.067],[0,-.50,0,.656,.10,.65],[0,-.31,0,.08,.42,.08]]
 const laptop=[[0,0,0,.476,.02,.31],[0,.137,-.184,.476,.27,.038]]
 for(const kind of ['chair','laptop'])for(const yaw of [0,1.64,Math.PI]){
  const {p,state,tick}=fixture()
  const item=state.holding={kind,bulky:true,node:group(),start:new V(0,kind==='chair'?.558:.788,.77),
   rot:new Quaternion().setFromAxisAngle(new V(0,1,0),yaw)}
  for(let i=0;i<91;i++){
   state.reachTime=Math.max(0,.78-i/60)
   state.throwTime=i>=71?.54-(i-71)/60:0
   tick()
   const f=carryFrame(p,item)
   const crown=p.head.localToWorld(new V(0,.096,0))
   const c=crown.clone().sub(f.position).applyQuaternion(f.quaternion.clone().invert())
   for(const [x,y,z,w,h,d] of kind==='chair'?chair:laptop){
    const gap=Math.hypot(Math.max(0,Math.abs(c.x-x)-w/2),Math.max(0,Math.abs(c.y-y)-h/2),Math.max(0,Math.abs(c.z-z)-d/2))
    assert.ok(gap>.147,kind+' head clearance '+gap+' at frame '+i)
   }
   if(i<18)continue
   for(const l of p.limbs){
    const hand=l.hand.localToWorld(new V(0,-.056,0))
    const point=f.grip.clone()
    point.x*=l.j*f.dir
    assert.ok(hand.distanceTo(point.applyQuaternion(f.quaternion).add(f.position))<.002)
    if(i>=47&&i<=71)assert.ok(hand.y>crown.y+.31,kind+' did not reach overhead')
   }
   if(i===90)assert.ok(f.position.z>.63&&f.position.y>1.35,kind+' must travel forward on release')
  }
 }
})

test('A two-foot dropkick connects at multiple distances, lands and recovers with continuous joints',()=>{
 for(const [distance,steps] of [[.62,0],[1.66,12],[3.13,25]]){
  const {p,tick}=fixture(),target=actor(1)
  target.hp=100;target.pos.z=distance;target.root.rotation.y=Math.PI
  p.sprinting=p.moving=true;p.stride=1
  for(let i=0;i<steps;i++){p.pos.z+=6.65/60;target.pos.z+=6.65/60;tick()}
  tick(target)
  const s=p.swing={target,type:'발차기',running:true,leg:true,side:-1,t:0}
  beginDive(p)
  p.sprinting=p.moving=false
  const joints=[p.body,p.torso,p.head,...p.limbs.flatMap(l=>[l.thigh,l.knee,l.shoe,l.arm,l.elbow,l.hand])]
  const prev=joints.map(n=>n.quaternion.clone())
  const y=(node,h,z=0)=>node.localToWorld(new V(0,h,z)).y
  let low=2
  for(let i=0;i<186;i++){
   diveTravel(p,1/120,(o,x,z)=>{o.pos.x+=x;o.pos.z+=z})
   s.t=Math.min(1,s.t+1/120/s.duration)
   if(s.t>=s.contact&&!s.done){s.t=s.contact;s.done=true}
   tick();divePose(p)
   if(s.t===s.contact){
    assert.ok(contactGap(p)<.002)
    assert.ok(p.torso.rotation.x< -1&&p.limbs.every(l=>y(l.shoe,0)>.95))
    landDive(p,true)
    target.pos.z+=2
   }
   low=Math.min(low,p.body.position.y)
   for(const l of p.limbs){
    assert.ok(y(l.knee,0)>.085&&y(l.hand,0)>.04&&y(l.elbow,0)>.05)
    assert.ok(y(l.shoe,-.056,.18)>-.006&&y(l.shoe,-.056,-.058)>-.006)
    assert.ok(y(l.fingers,-.073)>-.004)
   }
   for(const [j,node] of joints.entries()){
    if(i)assert.ok(node.quaternion.angleTo(prev[j])<.312,'jump in joint '+j+' at '+s.t)
    prev[j].copy(node.quaternion)
   }
   if(s.t===1)break
  }
  assert.ok(s.done&&low<.216&&p.body.position.y>.81)
  cancelDive(p)
  assert.ok(!p.swing&&!p.down&&!p.tumble)
 }
})
test('a light pitch steps with the opposite leg, leads with the elbow and finishes across the body',()=>{
 const {p,state}=fixture()
 const item=state.holding={label:'책',start:new V(0,.81,.63),rot:new Quaternion(),node:group()}
 const pose=createPose({p,state:()=>state,dist:()=>1})
 const [arm,lead]=p.limbs
 let previous
 for(let i=0;i<=270;i++){
  state.throwTime=.54-i*.002
  state.elapsed+=.002
  if(i===156)state.holding=null
  pose(p,.002)
  const hand=arm.hand.localToWorld(new V(0,-.056,0))
  if(i<=155){
   const f=carryFrame(p,item)
   assert.ok(hand.distanceTo(f.grip.clone().applyQuaternion(f.quaternion).add(f.position))<.002)
  }
  if(i===56)assert.ok(lead.shoe.getWorldPosition(new V()).y>.3&&p.body.position.x<-.06)
  if(i===90)assert.ok(hand.z<-.28&&arm.elbow.getWorldPosition(new V()).z>hand.z+.04)
  if(i===112)assert.ok(hand.y>1.8&&lead.shoe.getWorldPosition(new V()).z>.32)
  if(i===155){
   assert.ok(hand.z>.89&&hand.y>1.52&&Math.abs(arm.elbow.rotation.x)<.53)
   assert.ok(lead.shoe.getWorldPosition(new V()).y<.066)
  }
  if(i===206)assert.ok(hand.x>.061&&hand.y<1.17&&arm.fingers.rotation.z<.22)
  if(previous)assert.ok(hand.distanceTo(previous)<.031,'pitch frame '+i)
  previous=hand
 }
})

import {dressBoss,duel,casePose,caseGap} from './bosses.js'
import {roster} from './tenants.js'
test('Rod case contact follows the swept bag and hides on a reassigned skeleton',()=>{
 const {p,tick}=fixture(),base=actor(1)
 const o={...base,boss:'angler',count:1,hp:100}
 const part=(parent,mat,...v)=>group(parent,...v)
 const dress=k=>dressBoss(base,k,part,group,part,()=>{})
 dress(o)
 p.root.rotation.y=Math.PI;p.pos.z=1.4;p.hp=100
 tick()
 duel(o,p,.01,1,1.4,true,[],()=>{},()=>{},()=>{})
 const s=o.swing
 assert.equal(s.type,'낚시가방')
 for(let i=0;i<=30;i++){
  s.t=i===30?s.contact:s.contact*i/30
  tick(o);casePose(o)
  if(i===0)assert.ok(caseGap(o,s)>.1)
 }
 assert.ok(contactGap(o,s)>.25)
 assert.ok(caseGap(o,s)<=.065,'missed by '+caseGap(o,s))
 p.pos.z=2.5
 assert.ok(caseGap(o,s)>.6)
 dress({});assert.equal(o.caseRig.visible,false)
 dress(o);assert.equal(o.caseRig.visible,true)
})
test('One boss per floor, alternating footwork, feint, bag range, recoveries, striker jump',()=>{
 const p={hp:100}
 const list=[1,2,3,4,5,6,7].map(floor=>{
  const leaders=roster(floor).filter(o=>o.boss)
  assert.equal(leaders.length,1)
  return {...leaders[0],root:{rotation:{y:0}},count:1,cd:0}
 })
 const [,gym,ridge,angler,boxer,striker,chair]=list
 assert.equal(new Set(list.map(o=>o.boss)).size,7)
 assert.ok(gym.hp>ridge.hp)
 let moves=0
 function step(o,now,d=.85){
  o.cd=0;o.swing=null
  duel(o,p,.03,now,d,true,[],()=>{},()=>moves++,()=>{})
  return o.swing
 }
 assert.equal(step(gym,1),null)
 assert.equal(moves,1)
 assert.equal(step(gym,1.4).type,'오른훅')
 assert.equal(step(gym,2).type,'왼훅')
 assert.equal(step(gym,2.6).type,'니킥')
 assert.ok(gym.openUntil>3.6)
 assert.equal(step(ridge,1).type,'발차기')
 assert.equal(step(angler,1,1.8).type,'낚시가방')
 assert.equal(step(boxer,1).type,'왼훅')
 assert.equal(step(striker,1,2.1).type,'날아차기')
 assert.ok(step(striker,3).leg)
 assert.equal(step(chair,1).type,'골프채')
})

import {playerGrip,playerSocket,leadSocket} from './golf.js'
import {traceClub} from './club-combat.js'
test('7F executive keeps both palms on a separate iron during real sweeps, backhands and overheads',()=>{
 const {p,tick}=fixture(),base=actor(1)
 const o={...base,...roster(7)[0],count:1,cd:0}
 const part=(parent,mat,...v)=>group(parent,...v)
 const dress=k=>dressBoss(base,k,part,group,part,()=>{})
 dress(o)
 p.root.rotation.y=Math.PI;p.pos.z=1.735;p.hp=100
 tick()
 assert.equal(o.club.parent,o.root)
 let now=1
 for(const style of ['sweep','sweep','outward','overhead']){
  duel(o,p,.016,now,1.735,true,[],()=>{},()=>{},()=>{})
  const s=o.swing
  assert.equal(s.style,style)
  assert.equal(s.weapon,o.club)
  let hits=0
  for(let i=0;i<=50;i++){
   s.t=i/50;tick(o)
   for(const l of o.limbs){
    const palm=l.hand.localToWorld((l.j<0?playerSocket:leadSocket).clone())
    const grip=o.club.localToWorld(new V(0,-l.j*playerGrip,0))
    assert.ok(palm.distanceTo(grip)<.001)
   }
   traceClub(o,s,[p],()=>true,()=>hits++)
  }
  assert.equal(hits,1,style)
  o.swing=null;now+=o.cd;o.cd=0
 }
 dress({});assert.equal(o.club.visible,false)
 dress(o);assert.equal(o.club.visible,true)
})
