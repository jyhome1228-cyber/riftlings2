import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion} from 'three'
import {createPose} from './motion.js'
import {contactGap,strikePoint} from './contact.js'
import {catchImpact,impactPose} from './impact-pose.js'
import {createGolfClub,equipClub,leadSocket,playerGrip,playerSocket} from './golf.js'

import {actor} from './combat-rig.mjs'

function setup(d=.695){
 const p=actor(0),target=actor(1),state={air:0,rise:0,look:0,tilt:0,elapsed:0}
 p.stance=1;p.combatUntil=6
 target.pos.z=d;target.root.rotation.y=Math.PI
 const pose=createPose({p,dist:()=>p.pos.distanceTo(target.pos),state:()=>state})
 function step(dt){
  state.elapsed+=dt
  pose(target,dt);pose(p,dt)
 }
 function start(type,running=false){
  const leg=type==='발차기'||type==='니킥'
  return p.swing={type,side:type==='왼훅'?1:-1,leg,contact:.43,duration:leg?.56:.39,target,t:0,running}
 }
 return {p,target,step,start,state}
}
function monitor(p,limit){
 const joints=[p.body,p.torso,p.head,...p.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.knee,l.shoe])]
 const prev=joints.map(()=>new Quaternion())
 let first=true
 return ()=>{
  joints.forEach((node,i)=>{
   if(!first)assert.ok(prev[i].angleTo(node.quaternion)<limit,'joint '+i+' jumped in '+p.swing.type+' at '+p.swing.t)
   prev[i].copy(node.quaternion)
  })
  first=false
 }
}

for(const type of ['오른훅','왼훅','발차기','니킥'])test(type+' protects the jaw, pivots on the tread and drives through the contact plane',()=>{
 const {p,start,step}=setup(type==='니킥'?.55:type==='발차기'?.995:.695)
 const s=start(type),dt=s.duration/200,check=monitor(p,.134)
 const off=p.limbs.find(l=>l.j!==s.side)
 const pivot=p.limbs.find(l=>l.j===(s.leg?-s.side:s.side)).shoe
 const tread=()=>pivot.localToWorld(new V(0,-.061,.19))
 let anchor,before,after
 for(let i=0;i<=200;i++){
  s.t=i/200;step(dt);check()
  if(i===0)anchor=tread()
  assert.ok(tread().distanceTo(anchor)<.0035,'support slipped at '+s.t)
  if(i===84)before=strikePoint(p)
  if(i===88)after=strikePoint(p)
  if(i===86){
   assert.ok(contactGap(p)<.002)
   assert.ok(pivot.localToWorld(new V(0,-.061,-.067)).y>.021)
  }
  if(i>=60&&i<=102){
   const jaw=p.head.localToWorld(new V(0,.11,.075))
   const guard=off.hand.localToWorld(new V(0,-.09,0)).sub(jaw)
   assert.ok(guard.x*off.j>.1&&guard.z>.11&&guard.length()<.238)
   const gaze=new V(0,0,1).applyQuaternion(p.head.getWorldQuaternion(new Quaternion()))
   assert.ok(gaze.z>.97)
  }
 }
 const speed=after.sub(before).divideScalar(4*dt)
 if(!s.leg)assert.ok(-s.side*speed.x>3)
 if(type==='발차기')assert.ok(speed.z>2.1)
})

test('both hooks hand off at the live combo threshold without snapping, including a raised guard',()=>{
 for(const mode of ['close','guard','seated']){
  const {p,target,start,step}=setup(mode==='close'?.51:.695)
  if(mode==='guard'){target.count=1;target.cd=1.2;target.block=1}
  if(mode==='seated')target.seatBlend=1
  const check=monitor(p,.164)
  for(const type of ['오른훅','왼훅','발차기']){
   const s=start(type)
   if(s.leg)target.pos.z=.995
   for(let i=0;i<=145;i++){
    s.t=i/200;step(s.duration/200);check()
    if(i===86)assert.ok(contactGap(p)<.002)
   }
  }
 }
})

test('a running hook releases the contact in the moving frame without twisting the elbow over',()=>{
 for(const n of [40,50,60,70]){
  const {p,target,start,step}=setup()
  p.sprinting=p.moving=true;p.stride=1;p.stance=0
  for(let i=0;i<n;i++){p.pos.z+=6.65/60;target.pos.z=p.pos.z+.695;step(1/60)}
  const s=start(n%20===0?'오른훅':'왼훅',true),dt=s.duration/200,check=monitor(p,.24)
  for(let i=0;i<=200;i++){
   s.t=i/200;p.pos.z+=(s.t<=.43?5.4:3.46)*dt
   if(i<=86)target.pos.z=p.pos.z+.695
   step(dt);check()
   if(i===86)assert.ok(contactGap(p)<.002)
  }
 }
})

test('An interrupted strike keeps both arm sockets, follows the short yaw arc and releases the pose',()=>{
 const k=actor(1),l=k.limbs[0]
 k.hit=.34;k.body.position.y=.92
 k.root.rotation.y=-3.03
 l.arm.position.z=.123;l.elbow.rotation.x=-1.35
 k.swing={leg:true}
 catchImpact(k,-.64,'왼훅',undefined,5)
 k.swing=null
 function frame(t){
  l.arm.position.z=0;l.elbow.rotation.x=0
  k.torso.rotation.set(0,0,0);k.head.rotation.set(0,0,0)
  impactPose(k,5+t)
  return k.root.rotation.y
 }
 assert.equal(frame(0),-3.03)
 assert.ok(Math.abs(l.elbow.rotation.x+1.35)<1e-6)
 assert.equal(l.arm.position.z,.123)
 const early=frame(.029)
 assert.ok(k.head.rotation.y<-.17&&k.torso.rotation.y<0)
 assert.ok(Math.abs(early+3.03)<.04)
 const mid=frame(.097)
 assert.ok(mid<early&&l.arm.position.z>0&&l.arm.position.z<.123)
 assert.ok(Math.abs(frame(.204)+Math.PI+.64)<1e-6)
 assert.equal(l.arm.position.z,0)
 frame(.22);k.root.rotation.y=1
 assert.equal(frame(.23),1)
})

test('Opposite hooks turn the neck in opposite directions, and a seated hit stays seated',()=>{
 function neck(type,seatBlend){
  const k=actor(1)
  k.hit=.34;k.body.position.y=.92;k.seatBlend=seatBlend
  catchImpact(k,0,type,null,0);impactPose(k,.036)
  return k.head.rotation.y
 }
 assert.ok(neck('왼훅',0)<0&&neck('오른훅',0)>0)
 assert.equal(neck('왼훅',1),0)
})

test('Hooks wrap past the cheek, front kicks rechamber and knee strikes rise through contact',()=>{
 for(const type of ['오른훅','왼훅','발차기','니킥']){
  const {p,start,step}=setup(type==='니킥'?.55:type==='발차기'?.995:.695)
  const s=start(type),leg=p.limbs.find(l=>l.j===s.side)
  let hit
  for(let i=0;i<=200;i++){
   s.t=i/200;step(s.duration/200)
   if(i===86)hit=strikePoint(p)
   if(i===104&&!s.leg){
    const through=strikePoint(p).sub(hit)
    assert.ok(-s.side*through.x>.149&&Math.abs(through.y)<.05)
   }
   if(type==='니킥'&&i===92)assert.ok(strikePoint(p).y>hit.y+.008)
   if(type==='발차기'&&i===130){
    assert.ok(leg.knee.rotation.x>2.2)
    assert.ok(leg.knee.getWorldPosition(new V()).y>p.body.position.y+.18)
    assert.ok(p.body.position.x>.08)
   }
  }
 }
})

test('A clean standing hit alternates recovery feet and protects the struck area without moving the collision root',()=>{
 for(const type of ['오른훅','왼훅','발차기','니킥']){
  const {target:k,step}=setup(),side=type==='왼훅'?-1:1
  const near=k.limbs.find(l=>l.j===side),off=k.limbs.find(l=>l.j!==side)
  const y=n=>n.getWorldPosition(new V()).y,origin=k.pos.clone()
  step(.001)
  catchImpact(k,0,type,null,0)
  k.react=type;k.count=1;k.quietUntil=1.2
  for(let i=0;i<=100;i++){
   const t=.34*i/100
   k.hit=.34-t;step(.0034);impactPose(k,t)
   assert.ok(k.pos.equals(origin))
   if(i===30)assert.ok(y(near.shoe)>y(off.shoe)+.045)
   if(i===50){
    assert.ok(k.body.position.x*side>.022)
    if(type.endsWith('훅'))assert.ok(y(near.hand)>1.28&&y(near.hand)>y(off.hand)+.1)
    else assert.ok(y(near.hand)<1.15&&y(off.hand)<1.15)
   }
   if(i===66)assert.ok(y(off.shoe)>y(near.shoe)+.075)
  }
  assert.ok(k.limbs.every(l=>y(l.shoe)<.07&&l.arm.position.z===0))
 }
})

test('A guarded hook leaves both feet planted through the short block',()=>{
 const {target:k,step}=setup()
 k.react='오른훅';k.guardedHit=true;k.count=1;k.stance=1;k.block=1;k.cd=1
 for(let i=0;i<=12;i++){
  k.hit=.12-i*.01;step(.01)
  for(const l of k.limbs)assert.ok(l.shoe.getWorldPosition(new V()).y<.07)
 }
})

test('PC and captain catch the strike in the arms before the pelvis yields, then recover over planted feet',()=>{
 for(const boss of [false,true])for(const side of [-1,1]){
  const depths=[]
  for(const heavy of [false,true]){
   const {p,target,state,step}=setup()
   const o=boss?target:p
   if(boss)Object.assign(o,{boss:'captain',security:true,coverUntil:1})
   else state.guarded=true
   for(let i=0;i<30;i++)step(1/60)
   assert.ok(o.block>.99)
   const l=o.limbs.find(l=>l.j===side)
   const local=part=>o.root.worldToLocal(part.getWorldPosition(new V()))
   const hand=local(l.hand),elbow=local(l.elbow),body=o.body.position.clone()
   const shoes=o.limbs.map(l=>local(l.shoe))
   Object.assign(o,{guardSide:side,guardHeavy:heavy,guardedHit:true,react:heavy?'발차기':'오른훅'})
   for(let i=0;i<=18;i++){
    o.guardImpact=1-i/18
    o.hit=Math.max(0,.12-i/60)
    step(1/60)
    if(i===3){
     assert.ok(hand.z-local(l.hand).z>.065)
     assert.ok(body.z-o.body.position.z<.016)
    }
    if(i===7){
     assert.ok(elbow.z-local(l.elbow).z>.05)
     assert.ok(body.y-o.body.position.y>.019)
     depths.push(body.z-o.body.position.z)
    }
    o.limbs.forEach((limb,j)=>assert.ok(local(limb.shoe).distanceTo(shoes[j])<.002))
   }
   assert.ok(Math.abs(hand.z-local(l.hand).z)<.032)
   assert.ok(Math.abs(body.z-o.body.position.z)<.001)
  }
  assert.ok(depths[0]>.04&&depths[1]>1.3*depths[0])
 }
})

test('A timed counter leaves the high guard on a straight line and drives through the cheek at the earlier contact',()=>{
 for(const d of [.47,.70,.94,1])for(const type of ['왼훅','오른훅']){
  const {p,state,start,step}=setup(d)
  state.guarded=true
  for(let i=0;i<20;i++)step(1/60)
  p.guardImpact=.78;p.guardHeavy=true;p.guardSide=-1
  step(1/60)
  const s=start(type)
  Object.assign(s,{counter:true,duration:.31,contact:.40})
  const check=monitor(p,.17)
  const off=p.limbs.find(l=>l.j!==s.side)
  let before
  for(let i=0;i<=200;i++){
   p.guardImpact=Math.max(0,.78-i*.31/60)
   s.t=i/200;step(.31/200);check()
   if(i===78)before=strikePoint(p)
   if(i===80){
    assert.ok(contactGap(p)<.002)
    assert.ok(off.hand.getWorldPosition(new V()).y>1.27)
   }
   if(i===82)assert.ok(strikePoint(p).sub(before).z>.025)
  }
 }
})

test('The chairman absorbs a hit and counters with a kick without letting go of either end of his grip',()=>{
 const {p,target:o,step}=setup(.93)
 o.boss='chair';o.coverUntil=.9
 const club=createGolfClub()
 equipClub(club,o)
 for(let i=0;i<30;i++)step(1/60)
 assert.ok(o.block>.99)
 for(let i=0;i<=60;i++){
  o.guardImpact=Math.max(0,1-i/18)
  if(i===18)o.swing={type:'발차기',side:1,target:p,leg:true,counter:true,contact:.43,duration:.55}
  if(o.swing)o.swing.t=(i-18)/42
  step(1/60)
  for(const l of o.limbs){
   const grip=club.localToWorld(new V(0,-l.j*playerGrip,0))
   const socket=l.hand.localToWorld((l.j<0?playerSocket:leadSocket).clone())
   assert.ok(socket.distanceTo(grip)<.0001)
  }
  if(i===36)assert.ok(o.limbs[1].shoe.getWorldPosition(new V()).y>.82)
 }
})

test('A point-blank block clears the attacking shoulder without flipping the elbow',()=>{
 for(const type of ['왼훅','오른훅'])for(const d of [.41,.46,.50,.56]){
  const {p,target,start,step}=setup(d)
  target.count=1;target.cd=1.3;target.stance=1;target.block=1
  const s=start(type),check=monitor(p,.19)
  for(let i=0;i<=200;i++){
   s.t=i/200;step(s.duration/200);check()
   if(i===86)assert.ok(contactGap(p)<.002)
  }
 }
})

test('Linked punches drive up, down and forward, retaining knuckle contact and a planted foot',()=>{
 for(const mode of ['open','guard','seat','close']){
  const {p,target,start,step}=setup(mode==='close'?.41:.695)
  if(mode==='guard'||mode==='close'){target.count=1;target.cd=1.3;target.stance=1;target.block=1}
  if(mode==='seat')target.seatBlend=1
  for(let beat=1;beat<=3;beat++){
   const s=start(beat%2?'왼훅':'오른훅')
   s.beat=beat
   const check=monitor(p,.20)
   const foot=p.limbs.find(l=>l.j===s.side).shoe
   const pivot=()=>foot.localToWorld(new V(0,-.061,.19))
   let before,anchor
   for(let i=0;i<=200;i++){
    s.t=i/200;step(s.duration/200);check()
    if(!i)anchor=pivot()
    assert.ok(pivot().distanceTo(anchor)<.004,'foot slid for '+mode+' at '+s.t)
    if(i===84)before=strikePoint(p)
    if(i===86)assert.ok(contactGap(p)<.002,'missed '+mode+' on beat '+beat)
    if(i===88){
     const through=strikePoint(p).sub(before)
     if(beat===1)assert.ok(through.y>.04)
     if(beat===2)assert.ok(through.y<-.03)
     if(beat===3)assert.ok(through.z>.028)
    }
   }
  }
 }
})

test('Uppercuts lift the chin, overhands tip it down and straights drive the shoulders straight back',()=>{
 function response(style){
  const k=actor(1)
  k.hit=.34;k.body.position.y=.92
  catchImpact(k,0,'왼훅',style,1)
  impactPose(k,1.053)
  assert.equal(k.pos.lengthSq(),0)
  return [k.head.rotation.x,k.torso.rotation.x,k.torso.rotation.y]
 }
 const upper=response('어퍼컷'),over=response('오버핸드'),straight=response('스트레이트')
 assert.ok(upper[0]<-.29&&upper[1]<-.12)
 assert.ok(over[0]>.25&&over[1]>.17)
 assert.ok(straight[1]<-.16&&Math.abs(straight[2])<.05)
})

test('A longer recoil opens the stride, loads the bent leg and keeps collisions authoritative',()=>{
 function stride(distance){
  const {target:k,step}=setup()
  step(.005)
  catchImpact(k,0,'오른훅','스트레이트',0)
  k.react='오른훅';k.count=1;k.hit=.34
  const lead=k.limbs.find(l=>l.j===1),trail=k.limbs.find(l=>l.j===-1)
  const foot=l=>k.root.worldToLocal(l.shoe.getWorldPosition(new V()))
  const observed={}
  for(let i=0;i<=34;i++){
   const t=i*.01
   k.pos.z=.7+distance*(1-(1-t/.34)**2)
   const original=k.pos.clone()
   k.hit=.34-t
   step(.01);impactPose(k,t)
   assert.ok(k.pos.equals(original))
   for(const l of k.limbs){
    assert.ok(l.knee.rotation.x>=0&&l.knee.rotation.x<2.6)
    assert.ok(foot(l).y>.045)
   }
   if(i===10)observed.lift=foot(lead).y
   if(i===16){
    observed.separation=foot(trail).z-foot(lead).z
    assert.ok(k.body.position.y<.78)
   }
   if(i===22)assert.ok(foot(trail).y>foot(lead).y+.12)
  }
  return observed
 }
 const near=stride(.04),far=stride(1.35)
 assert.ok(far.lift>near.lift+.03)
 assert.ok(far.separation>near.separation+.17)
})

test('A desk arrests the hips before the chin rebounds and releases the tumble on time',()=>{
 const k=actor(3)
 k.body.position.y=.84
 k.down=1.65;k.tumble='desk';k.root.rotation.y=.72
 catchImpact(k,0,'책상','collision',0)
 function pose(t){
  k.head.rotation.set(0,0,0);k.torso.rotation.set(0,0,0)
  k.body.position.set(0,.84,0)
  for(const l of k.limbs)l.fingers.rotation.z=-l.j*1.3
  impactPose(k,t)
  assert.equal(k.root.rotation.y,.72)
 }
 pose(.043)
 assert.ok(k.torso.rotation.x<-.21&&k.head.rotation.x<-.1)
 assert.ok(k.body.position.z>.04)
 pose(.089)
 assert.ok(k.head.rotation.x>.2)
 assert.ok(k.limbs.some(l=>Math.abs(l.fingers.rotation.z)<.6))
 pose(.16)
 assert.ok(k.body.position.z===0&&k.head.rotation.x===0&&k.torso.rotation.x===0)
})
