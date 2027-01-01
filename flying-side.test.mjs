import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Quaternion,Vector3 as V} from 'three'
import {createPose} from './motion.js'
import {contactGap,strikePoint} from './contact.js'
import {beginFlyingSide} from './flying-side.js'
import {sideTravel} from './run-attack.js'
import {sweptContact} from './strike-sweep.js'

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
const neutral=new Quaternion()
const flex=node=>node.quaternion.angleTo(neutral)
const pt=(node,y=0,z=0)=>node.localToWorld(new V(0,y,z))
const toe=l=>pt(l.shoe,-.061,.19)
const move=(o,x,z)=>{o.pos.x+=x;o.pos.z+=z}
for(const [air,side,bearing,range] of [[0,-1,0,3.1],[0,1,1.37,1.46],[.36,-1,-1.13,2.65],[.095,1,-2.31,.72]]){
 test('One-foot flying kick at air '+air+' and range '+range+' hits high and lands ready to punch',()=>{
  const p=actor(0),target=actor(1)
  const state={elapsed:1,air,look:0,tilt:0,rise:0}
  const pose=createPose({p,state:()=>state,dist:o=>p.pos.distanceTo(o.pos)})
  const heading=new V(Math.sin(bearing),0,Math.cos(bearing))
  p.root.rotation.y=bearing
  p.stride=1;p.moving=p.sprinting=true
  p.combatUntil=3
  for(let i=0;i<15;i++){
   p.pos.addScaledVector(heading,6.65/60)
   state.elapsed+=1/60
   pose(p,1/60)
  }
  target.hp=100
  target.root.rotation.y=bearing+Math.PI
  target.pos.copy(p.pos).addScaledVector(heading,range)
  pose(target,1/60)
  const hip=p.body.position.clone()
  const joints=[p.body,p.torso,p.head,...p.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.knee,l.shoe])]
  const previous=joints.map(n=>n.quaternion.clone())
  const s=p.swing={t:0,type:'날아차기',side,leg:true,running:!air,airborne:!!air,target}
  beginFlyingSide(p,air)
  state.air=0
  p.sprinting=p.moving=false
  const leg=p.limbs.find(l=>l.j===side),trail=p.limbs.find(l=>l!==leg)
  let tread,landing
  for(let ms=0;ms<=744;ms+=2){
   const dt=ms?.002:0
   sideTravel(p,dt,move)
   s.t=ms*.001/s.duration
   state.elapsed+=dt
   p.stride*=.972
   pose(p,dt)
   if(!ms)assert.ok(hip.distanceTo(p.body.position)<.001)
   for(const [k,node] of joints.entries()){
    const delta=node.quaternion.angleTo(previous[k])
    assert.ok(delta<(ms?.082:.001),'joint '+k+' at '+ms+' moved '+delta)
    previous[k].copy(node.quaternion)
   }
   for(const l of p.limbs){
    assert.ok(toe(l).y>-.001&&pt(l.shoe,-.061,-.067).y>-.001)
    assert.ok(flex(l.shoe)<1.16&&flex(l.knee)<2.49&&flex(l.elbow)<2.48)
   }
   if(ms===180)assert.ok(flex(leg.knee)>1.7&&p.body.position.y>1.04)
   if(ms===284){
    assert.ok(Math.abs(s.t-s.contact)<1e-6)
    assert.ok(contactGap(p)<.002,'strike gap '+contactGap(p))
    assert.ok(strikePoint(p).y>1.49&&flex(leg.knee)<.42)
    assert.ok(flex(trail.knee)>2&&pt(trail.shoe).y-pt(trail.knee).y>.18)
    assert.ok(pt(leg.shoe).y-pt(trail.shoe).y>.18)
    assert.ok(pt(leg.hand).sub(pt(trail.hand)).dot(heading)>1.2)
    assert.ok(Math.abs(p.body.rotation.y)>1.1&&pt(p.head).sub(pt(p.body)).dot(heading)<-.18)
    s.done=s.landed=true
    target.pos.addScaledVector(heading,5)
   }
   if(ms===524){
    tread=toe(trail)
    landing=p.body.position.y
    assert.ok(tread.y<.003&&toe(leg).y>.04)
   }
   if(ms===580){
    assert.ok(p.body.position.y<landing-.068&&flex(trail.knee)>1.2)
    assert.ok(toe(trail).distanceTo(tread)<.003&&toe(leg).y<.004)
   }
   if(ms===610){
    assert.ok(Math.abs(s.t-s.linkAt)<1e-6)
    assert.ok(p.limbs.every(l=>flex(l.elbow)>1.74&&pt(l.hand).y>1.11))
   }
  }
  assert.ok(p.body.position.y>.8&&!p.down)
 })
}

// All three opponents begin outside the acquisition distance. The contact
// pass must follow the moving rigs without a target assigned at wind-up.
for(const [type,range,speed,active,late] of [
 ['날아차기',3.16,1.2,false,false],
 ['오른훅',1.36,3.68,false,false],
 ['날아차기',4.3,3.68,true,true]
]){
 test(type+' catches an approaching opponent from '+range+' m once at 30 and 60 Hz',()=>{
  for(const hz of [30,60]){
   const p=actor(0),target=actor(1),fly=type==='날아차기'
   const state={elapsed:1,air:0,look:0,tilt:0,rise:0}
   const pose=createPose({p,state:()=>state,dist:o=>p.pos.distanceTo(o.pos)})
   p.stride=fly?1:0;p.moving=p.sprinting=fly;p.combatUntil=3
   target.hp=120;target.count=active?1:0
   target.root.rotation.y=Math.PI
   target.pos.z=range
   for(let i=0;i<12;i++){pose(p,.016);pose(target,.016)}
   const s=p.swing={type,side:-1,t:0,duration:.39,contact:.43,leg:fly,running:fly,target:null}
   if(fly)beginFlyingSide(p)
   p.sprinting=p.moving=false
   const peak=s.duration*s.contact,end=peak+.11
   let previous=0,hits=0
   for(let time=0;;){
    const dt=time-previous
    if(fly)sideTravel(p,dt,move)
    target.pos.z=range-speed*time
    s.t=time===peak?s.contact:time/s.duration
    s.done=time>=peak
    state.elapsed+=dt
    p.stride*=Math.exp(-14*dt)
    pose(target,dt);pose(p,dt)
    const victim=sweptContact(p,s,[target],()=>true,[])
    if(victim){
     assert.ok(victim===target)
     assert.ok(late?time>peak:time>=peak,'premature contact at '+time)
     hits++
     s.landed=true
    }
    if(time===end)break
    previous=time
    time=Math.min(time+1/hz,time<peak?peak:end)
   }
   assert.equal(hits,1,hz+' Hz')
  }
 })
}
