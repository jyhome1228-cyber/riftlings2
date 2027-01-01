import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createGolfClub,restClub,equipClub,unequipClub,playerGrip,playerSocket,leadSocket} from './golf.js'
import {createPose} from './motion.js'
import {contactGap} from './contact.js'
import {createTool} from './melee-weapons.js'
import {swings,clubPhase,followThroughEnd,weaponSwing} from './club-combat.js'

// Exercise the actual shoulder, wrist and finger hierarchy without a renderer.
const ctx=new Proxy({createImageData:()=>({data:{set(){}}}),createRadialGradient:()=>ctx},
 {get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {dressActor}=await import('./tailor.js')
delete globalThis.document

function node(parent,x=0,y=0,z=0){
 const n=new T.Group()
 n.position.set(x,y,z)
 parent.add(n)
 return n
}
function actor(i){
 const root=node(scene),body=node(root),torso=node(body),head=node(torso,0,.58)
 const rig=dressActor({body,torso,head,group:node,oval:(parent,mat,...v)=>node(parent,...v),coat:0x334455,i})
 return {...rig,i,root,body,torso,head,pos:root.position,hit:0,block:0,stride:0,floor:node(scene)}
}
const scene=new T.Scene(),p=actor(0),boss=actor(1),club=createGolfClub(),state={rise:0,air:0,elapsed:0,look:0,tilt:0}
const pose=createPose({p,dist:()=>.77,state:()=>state})
const tip=()=>club.localToWorld(new T.Vector3(.065,-.995,0))
const grip=y=>club.localToWorld(new T.Vector3(0,y,0))
function checkBothHands(){
 for(const l of p.limbs){
  const socket=l.j<0?playerSocket:leadSocket
  assert.ok(l.hand.localToWorld(socket.clone()).distanceTo(grip(-l.j*playerGrip))<.0001)
 }
 assert.ok(grip(playerGrip).distanceTo(grip(-playerGrip))>.105)
 assert.ok(new T.Box3().setFromObject(club,true).min.y>0)
}

test('club sole rests above the floor, grip changes hands without duplicating',()=>{
 restClub(club,scene,-1,2)
 const box=new T.Box3().setFromObject(club,true)
 assert.ok(Math.abs(box.min.y-.005)<1e-5)
 assert.ok(box.max.y>1.1)
 equipClub(club,boss)
 equipClub(club,p)
 assert.equal(boss.club,null)
 assert.equal(p.club,club)
 assert.equal(club.parent,p.root)
 unequipClub(club,scene)
 assert.equal(p.club,null)
 assert.equal(p.limbs[0].fingers.rotation.x,0)
 assert.equal(p.limbs[0].fingers.position.x,0)
 assert.equal(club.parent,scene)
})

test('Kim keeps the whole knuckle row on the shaft through practice, live swings and the loop boundary',()=>{
 equipClub(club,boss)
 const original=state.elapsed
 for(const mode of ['practice','sweep','overhead','outward']){
  const practice=mode==='practice'
  const samples=practice?240:120
  const dt=practice?1/60:swings[mode].duration/samples
  const history=new Map()
  boss.practice=practice
  boss.swing=practice?null:{type:'골프채',style:mode,side:-1,club:true,duration:swings[mode].duration}
  for(let i=0;i<=samples;i++){
   if(boss.swing)boss.swing.t=i/samples
   state.elapsed+=dt
   pose(boss,dt)
   assert.ok(tip().y>.065)
   for(const l of boss.limbs){
    const socket=l.j<0?playerSocket:leadSocket
    const palm=l.hand.localToWorld(socket.clone())
    const row=new T.Vector3(0,0,1).applyQuaternion(l.fingers.getWorldQuaternion(new T.Quaternion()))
    for(const edge of [-.031,0,.031]){
     const pad=palm.clone().addScaledVector(row,edge)
     assert.ok(pad.distanceTo(grip(-l.j*playerGrip-edge))<.0001)
    }
    assert.ok(new T.Vector3(0,-1,0).applyQuaternion(l.hand.quaternion).y<-Math.cos(1.06))
    assert.ok(Math.abs(l.elbow.rotation.x)<2.46)
    for(const joint of [l.arm,l.elbow,l.hand]){
     const q=joint.quaternion
     assert.ok(q.toArray().every(Number.isFinite))
     const previous=history.get(joint)
     if(previous)assert.ok(previous.angleTo(q)<dt*(practice?8:30))
     history.set(joint,q.clone())
    }
   }
  }
 }
 boss.practice=false;boss.swing=null
 restClub(club,scene,.88,1.92)
 state.elapsed=original
})

test('Kim releases his grip before the opening right hook and hits with his knuckles',()=>{
 const target=actor(2)
 target.pos.set(0,0,.695)
 target.root.rotation.y=Math.PI
 equipClub(club,boss)
 boss.practice=true
 pose(boss,1/60)
 boss.practice=false
 restClub(club,scene,.88,1.92)
 assert.equal(boss.club,null)
 for(const l of boss.limbs){
  assert.equal(l.hand.rotation.order,'XYZ')
  assert.equal(l.fingers.rotation.x,0)
  assert.equal(l.fingers.position.x,0)
 }
 const resting=tip()
 pose(target,1/60)
 boss.swing={type:'오른훅',target,t:0,duration:.59,leg:false,side:-1,opener:true}
 for(let i=0;i<=43;i++){
  boss.swing.t=i/100
  pose(boss,.0059)
 }
 assert.ok(contactGap(boss,boss.swing)<.065)
 assert.ok(tip().distanceTo(resting)<1e-7)
 boss.swing=null
})

for(const [style,duration,height] of [['sweep',.88,1.21],['outward',.90,1.30],['overhead',.84,1.54]]){
 test(style+' keeps both hands on the grip and the front foot planted through a rear heel pivot',()=>{
  equipClub(club,p)
  p.stance=0
  p.swing={type:'골프채',style,t:0,duration,side:-1,club:true}
  let previous
  assert.equal(swings[style].duration,duration)
  const samples=400
  for(let i=0;i<=samples;i++){
   const phase=p.swing.t=i/samples
   const dt=duration/samples
   state.elapsed+=dt
   pose(p,dt)
   checkBothHands()
   const elbows=p.limbs.map(l=>l.elbow.getWorldPosition(new T.Vector3()))
   const head=tip(),arms=[]
   for(const l of p.limbs){
    const {hand,arm,fingers}=l
    const row=new T.Vector3(0,0,1).applyQuaternion(fingers.getWorldQuaternion(new T.Quaternion()))
    const socket=l.j<0?playerSocket:leadSocket
    for(const edge of [-.031,.031]){
     const pad=hand.localToWorld(socket.clone()).addScaledVector(row,edge)
     assert.ok(pad.distanceTo(grip(-l.j*playerGrip-edge))<.0001)
    }
    const shoulder=arm.quaternion.clone(),knuckles=hand.getWorldQuaternion(new T.Quaternion())
    const wrist=grip(-l.j*playerGrip)
    assert.ok(Math.abs(hand.rotation.x)<1.04)
    assert.ok(new T.Vector3(0,-1,0).applyQuaternion(hand.quaternion).y<-Math.cos(1.04))
    assert.ok(Math.abs(l.elbow.rotation.x)<2.46)
    const ankle=l.shoe.getWorldPosition(new T.Vector3())
    const front=l.j===(style==='outward'?-1:1)
    // The rear heel lifts but the ball of the foot must stay planted.
    if(front)assert.ok(Math.abs(ankle.y-.061)<.002)
    else{
     const sole=l.shoe.localToWorld(new T.Vector3(0,-.061,.196))
     assert.ok(Math.abs(sole.y)<.004)
     if(phase===.57)assert.ok(ankle.y>.082)
    }
    arms.push({wrist,shoulder,knuckles})
   }
   if(previous){
    for(const [j,a] of arms.entries()){
     assert.ok(previous.arms[j].wrist.distanceTo(a.wrist)/dt<12)
     assert.ok(previous.arms[j].shoulder.angleTo(a.shoulder)/dt<26)
     assert.ok(previous.arms[j].knuckles.angleTo(a.knuckles)/dt<(style==='overhead'?46:57))
    }
    for(let j=0;j<2;j++)assert.ok(previous.elbows[j].distanceTo(elbows[j])/dt<12)
    assert.ok(previous.head.distanceTo(head)/dt<50)
   }
   if(phase===.25){
    if(style==='overhead'){
     const crown=p.head.localToWorld(new T.Vector3(0,.298,0))
     assert.ok(Math.min(grip(-.055).y,grip(.055).y)>crown.y+.085)
    }
    if(style==='overhead')assert.ok(head.y>2.44&&head.z<0)
    else assert.ok((style==='outward'?head.x> .30:head.x<-.30)&&head.z<-.95&&head.y>1.75)
   }
   if(phase===.43){
    assert.ok(Math.abs(head.x)<.02)
    assert.ok(Math.abs(head.y-height)<.05)
    assert.ok(head.z>1.48&&head.z<1.65)
    const velocity=head.clone().sub(previous.head).divideScalar(dt)
    if(style==='overhead')assert.ok(velocity.y< -16)
    else assert.ok(style==='outward'?velocity.x< -16:velocity.x>16)
   }
   if(phase===.57){
    if(style==='overhead')assert.ok(head.y<.4&&head.z>1)
    else assert.ok((style==='outward'?head.x<-.55:head.x>.55)&&head.z<.25)
   }
   previous={head,arms,elbows}
  }
 })
}

test('player keeps both hands on the grip while walking, running, guarding, crouching and kicking',()=>{
 equipClub(club,p)
 p.swing=null
 for(let i=0;i<240;i++){
  state.elapsed=i/60
  p.root.rotation.y=i*.031
  p.moving=i<120
  p.stride=p.moving?1:0
  if(p.moving)p.pos.z+=(i<60?.042:.074)
  state.guarded=i>=112&&i<146
  state.crouch=i>=150&&i<174
  if(i>=180)p.swing={type:'발차기',t:(i-180)/60,leg:true,side:-1}
  pose(p,1/60)
  checkBothHands()
 }
})

test('staff work with feet planted and both hands above the desk',()=>{
 boss.practice=false
 boss.seatBlend=1
 pose(boss,.1)
 for(const limb of boss.limbs){
  const shoe=limb.shoe.getWorldPosition(new T.Vector3())
  const hand=limb.hand.getWorldPosition(new T.Vector3())
  assert.ok(Math.abs(shoe.y-.061)<1e-5)
  assert.ok(hand.y>.82&&hand.z>.47)
 }
})

test('grip stays seated on a running jump and through the landing',()=>{
 const runner=actor(0),carry=createGolfClub(),input={rise:0,elapsed:0,look:0,tilt:0,air:0}
 equipClub(carry,runner)
 const tick=createPose({p:runner,dist:()=>1,state:()=>input})
 runner.moving=true
 runner.stride=1
 runner.swing={style:'overhead',type:'골프채',t:0,club:true,side:-1,duration:swings.overhead.duration}
 for(let i=0;i<=240;i++){
  input.elapsed=i/240
  input.air=Math.max(0,.72-input.elapsed)
  runner.pos.z+=2.52/240
  runner.root.rotation.y=.68*Math.sin(input.elapsed*2.7)
  if(input.elapsed>=swings.overhead.duration)runner.swing=null
  else runner.swing.t=input.elapsed/swings.overhead.duration
  tick(runner,1/240)
  for(const l of runner.limbs){
   const contact=l.hand.localToWorld((l.j<0?playerSocket:leadSocket).clone())
   assert.ok(contact.distanceTo(carry.localToWorld(new T.Vector3(0,-l.j*playerGrip,0)))<.0001)
  }
  assert.ok(new T.Box3().setFromObject(carry,true).min.y>0)
 }
 unequipClub(carry,scene)
 assert.equal(runner.limbs[0].fingers.rotation.x,0)
 assert.equal(runner.limbs[0].fingers.position.x,0)
})

test('queued return, overhead and airborne kick inherit the live grip without a carry-pose snap',()=>{
 const styles=['sweep','outward','overhead']
 for(const first of styles)for(const next of [...styles,'날아차기']){
  const fly=next==='날아차기'
  const dt=(fly?.64:swings[next].duration)/200
  equipClub(club,p)
  state.air=0
  p.moving=false;p.stride=0;p.stance=1;p.prevAir=0;p.land=0
  p.swing={type:'골프채',style:first,t:followThroughEnd(club,first),side:-1,club:true}
  pose(p,dt)
  let last=tip()
  p.swing={type:fly?next:'골프채',style:next,t:0,side:-1,leg:fly,club:!fly,contact:fly?.46:.43}
  for(let i=0;i<=50;i++){
   p.swing.t=i/200
   if(fly)state.air=.72-i*dt
   state.elapsed+=dt
   pose(p,dt)
   checkBothHands()
   const head=tip()
   assert.ok(last.distanceTo(head)<(i===0?.003:50*dt),first+' into '+next+' frame '+i)
   last=head
  }
 }
})

test('Full swing draws both hands past the hip line and releases the iron after the hips and ribs',()=>{
 const player=actor(0),iron=createGolfClub()
 const input={rise:0,air:0,elapsed:0,look:0,tilt:0}
 const tick=createPose({p:player,dist:()=>1.735,state:()=>input})
 equipClub(iron,player)
 const s=player.swing={type:'골프채',style:'sweep',side:-1,club:true,duration:swings.sweep.duration}
 const dt=s.duration/400,hips=[],ribs=[],grips=[],heads=[],speeds=[]
 let previous
 for(let i=0;i<=172;i++){
  s.t=i/400;input.elapsed+=dt
  tick(player,dt)
  const grip=iron.getWorldPosition(new T.Vector3())
  const head=iron.localToWorld(new T.Vector3(.065,-.995,0))
  hips.push(player.body.rotation.y)
  ribs.push(player.torso.rotation.y)
  grips.push(grip.z);heads.push(head.z)
  speeds.push(previous?head.distanceTo(previous)/dt:0)
  previous=head
  const face=player.head.localToWorld(new T.Vector3(0,.13,0))
  const shaft=new T.Line3(grip,head)
  assert.ok(shaft.closestPointToPoint(face,true,new T.Vector3()).distanceTo(face)>.2)
 }
 const peak=a=>a.indexOf(Math.min(...a))
 assert.ok(peak(hips)<peak(ribs)&&peak(ribs)<peak(heads))
 assert.ok(peak(grips)+8<peak(heads))
 assert.ok(Math.min(...grips)<-.18&&Math.min(...heads)<-.9)
 assert.ok(speeds[172]>40&&speeds[172]>1.45*speeds[144])
})

test('Both horizontal swings coil beyond the shoulder, release through the same contact, and keep natural wrist angles',()=>{
 for(const style of ['sweep','outward']){
  const player=actor(0),iron=createGolfClub()
  const input={rise:0,air:0,elapsed:0,look:0,tilt:0}
  const tick=createPose({p:player,dist:()=>1.735,state:()=>input})
  equipClub(iron,player)
  const s=player.swing={type:'골프채',style,side:-1,club:true,duration:swings[style].duration}
  const dt=s.duration/400
  let minHead=Infinity,minGrip=Infinity,finishHead=Infinity,finishGrip=Infinity,finishHeight=0,contact,loadedElbows
  for(let i=0;i<=400;i++){
   s.t=i/400;input.elapsed+=dt;tick(player,dt)
   const head=iron.localToWorld(new T.Vector3(.065,-.995,0))
   const grip=iron.position
   if(s.t<.43){minHead=Math.min(minHead,head.z);minGrip=Math.min(minGrip,grip.z)}
   if(s.t>.58&&s.t<.82){
    if(head.z<finishHead){finishHead=head.z;finishHeight=head.y}
    finishGrip=Math.min(finishGrip,grip.z)
   }
   const face=player.head.localToWorld(new T.Vector3(0,.13,0))
   assert.ok(new T.Line3(grip,head).closestPointToPoint(face,true,new T.Vector3()).distanceTo(face)>.20)
   for(const l of player.limbs){
    const palm=l.hand.localToWorld((l.j<0?playerSocket:leadSocket).clone())
    const shaft=iron.localToWorld(new T.Vector3(0,-l.j*playerGrip,0))
    assert.ok(palm.distanceTo(shaft)<.0001,style+' grip')
    assert.ok(new T.Vector3(0,-1,0).applyQuaternion(l.hand.quaternion).y<-Math.cos(1.04))
   }
   if(i===100)loadedElbows=player.limbs.map(l=>Math.abs(l.elbow.rotation.x))
   if(i===172)contact=head
  }
  assert.ok(minHead<-1.05&&minGrip<-.24,style+' rear reach '+minHead+' '+minGrip)
  assert.ok(finishHead<-.74&&finishGrip<-.025&&finishHeight>1.75,style+' full wrap '+finishHead+' '+finishGrip)
  assert.ok(followThroughEnd(iron,style)>.81)
  assert.ok(Math.abs(loadedElbows[0]-loadedElbows[1])>.40,style+' differentiated arm flexion')
  assert.ok(Math.abs(contact.x)<.025&&contact.z>1.48&&contact.z<1.65)
 }
})


test('Horizontal iron release accelerates through the unchanged impact frame, without reversing time',()=>{
 const club=createGolfClub()
 for(const style of ['sweep','outward','overhead']){
  assert.equal(clubPhase(0,club,style),0)
  assert.equal(clubPhase(.43,club,style),.43)
  assert.equal(clubPhase(1,club,style),1)
  for(let i=1;i<=400;i++)assert.ok(clubPhase(i/400,club,style)>clubPhase((i-1)/400,club,style))
  if(style!=='overhead')assert.ok(clubPhase(.432,club,style)>.4324)
 }
})

for(const kind of ['golf','baseball','mop'])test(kind+' keeps both palms, shoulder sockets and supporting feet connected across three swings',()=>{
 const tool=kind==='golf'?createGolfClub():createTool(kind)
 const player=actor(0),state={rise:0,air:0,elapsed:0,look:0,tilt:0}
 player.stance=1;player.combatUntil=4
 const tick=createPose({p:player,dist:()=>1.53,state:()=>state})
 equipClub(tool,player)
 for(const style of ['sweep','outward','overhead']){
  const side=style==='outward'?-1:1,over=style==='overhead'
  const duration=weaponSwing(tool,style).duration,dt=duration/200
  const s=player.swing={type:'골프채',style,side:-1,club:true,duration}
  const last=new Map(),axis=new T.Vector3(),anchor=new T.Vector3(0,.505,0)
  let rear,front,highestHeel=0
  for(let i=0;i<=200;i++){
   s.t=i/200;state.elapsed+=dt;tick(player,dt)
   if(i===40)rear=player.body.position.x*side
   if(i===119)front=player.body.position.x*side
   if(i===86){
    const point=tool.localToWorld(new T.Vector3(kind==='golf'?.065:0,kind==='mop'?-1.19:-.995,0))
    assert.ok(Math.abs(point.x)<.13&&point.z>1.40,style+' strike plane '+point.toArray())
   }
   if(over&&i>=92&&i<=140)assert.ok(new T.Box3().setFromObject(tool,true).min.y>0,kind+' through floor '+s.t)
   for(const l of player.limbs){
    const palm=l.hand.localToWorld((l.j<0?playerSocket:leadSocket).clone())
    const grip=tool.localToWorld(new T.Vector3(0,l.j*(kind==='mop'?.097:.055),0))
    assert.ok(palm.distanceTo(grip)<.0001)
    assert.ok(Math.abs(l.arm.position.distanceTo(anchor)-.218)<.0001)
    assert.ok(axis.set(0,-1,0).applyQuaternion(l.hand.quaternion).y<-Math.cos(.98),style+' wrist at '+s.t)
    const toe=l.shoe.localToWorld(new T.Vector3(0,-.061,.196))
    assert.ok(Math.abs(toe.y)<.004,style+' toe lift '+toe.y)
    const ankle=l.shoe.getWorldPosition(axis)
    if(l.j===side)assert.ok(Math.abs(ankle.y-.061)<.002)
    else highestHeel=Math.max(highestHeel,ankle.y)
    for(const joint of [l.arm,l.elbow,l.hand]){
     const limit=joint===l.arm&&!over&&kind!=='mop'?17:31
     const prior=last.get(joint)
     if(prior)assert.ok(prior.angleTo(joint.quaternion)<dt*limit,style+' joint turn at '+s.t)
     last.set(joint,joint.quaternion.clone())
    }
   }
  }
  assert.ok(highestHeel>.083)
  assert.ok(rear<(over?-.032:-.106)&&front>(over?.022:.117),style+' weight transfer '+rear+' to '+front)
 }
})
