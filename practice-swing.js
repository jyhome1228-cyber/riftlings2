import {Vector3,MathUtils} from 'three'
import {windup} from './agility.js'
import {weaponSwing,nextSwing,traceClub,followThroughEnd} from './club-combat.js'
import {followHit} from './follow-hit.js'
import {thud} from './impulse.js'

const {sin,cos,atan2,hypot,min,max}=Math
const clear=()=>true

// Distinct presses can be buffered. Only a swept contact (or the same
// glancing blow as in the office) earns a point, never a button press.
export function practiceSwing({p,coach,state,move,pose,audio,hit,done}){
 const actors=[coach],point=new Vector3()
 let hits=0,queued=0,overheadUntil=0
 function ready(yaw){
  const x=coach.pos.x-p.pos.x,z=coach.pos.z-p.pos.z,d=hypot(x,z)
  return !!(p.club?.userData.kind==='bat'&&coach.hp&&!coach.down&&d<=2.1&&x*sin(yaw)-z*cos(yaw)>.15*d)
 }
 function start(previous){
  const beat=previous?(previous.beat+1)%4:0
  const style=previous?['sweep','outward','sweep','overhead'][beat]:nextSwing(false,false,state.elapsed<overheadUntil?'sweep':null)
  const duration=weaponSwing(p.club,style).duration*[1,.84,.94,1.12][beat]
  p.root.rotation.y=atan2(coach.pos.x-p.pos.x,coach.pos.z-p.pos.z)
  p.swing={type:'골프채',style,club:true,weapon:p.club,target:coach,t:0,contact:.43,duration,side:-1,
   leg:false,beat,link:previous?windup(p):null}
 }
 function press(yaw){
  if(hits>=3||!ready(yaw))return false
  const s=p.swing
  if(!s)start()
  else if(s.club&&!s.batThrow&&hits+queued+Number(!s.landed)<3)queued++
  else return false
  return true
 }
 function land(k,x,y,z){
  const s=p.swing
  s.landed=true
  s.recoil=.16
  hit(++hits,x===undefined?null:point.set(x,y,z))
 }
 function step(dt,yaw){
  const s=p.swing
  p.stride=0
  if(s.t<s.contact){
   const dx=coach.pos.x-p.pos.x,dz=coach.pos.z-p.pos.z,d=hypot(dx,dz)
   if(d>.01&&d<2.2){
    // Plant at the same barrel-to-jacket distance as the office swing.
    const delta=MathUtils.clamp((d-1.735)*dt/max(dt,(s.contact-s.t)*s.duration),-3.65*dt,5*dt)
    const ox=p.pos.x,oz=p.pos.z
    move(p,dx*delta/d,dz*delta/d)
    // The stick can slide along a wall. A planted back foot cannot.
    // Sliding here would rotate the next stroke away from the throw lane.
    if(delta<0&&Math.abs((p.pos.x-ox)*dz-(p.pos.z-oz)*dx)>.0001){
     p.pos.x=ox;p.pos.z=oz
    }
   }
  }
  s.t=min(1,s.t+dt/s.duration)
  if(!s.done&&s.t>=s.contact){s.done=true;s.t=s.contact}
  if(!s.whoosh&&s.t>(s.style==='overhead'?.235:.315)){
   s.whoosh=true
   thud(audio,'swish',1.14)
  }
  pose(p,dt)
  if(!s.landed){
   traceClub(p,s,actors,clear,land)
   if(s.t>=.63&&followHit(p,s,actors,clear,[]))land(coach)
  }
  if(s.recoil>0){
   const before=s.recoil
   s.recoil=max(0,before-dt)
   const kick=(hits===3?.31:.18)*((before/.16)**2-(s.recoil/.16)**2)
   const angle=p.root.rotation.y+weaponSwing(p.club,s.style).deflection
   move(coach,sin(angle)*kick,cos(angle)*kick)
  }
  if(s.t<1&&(!queued||s.t<followThroughEnd(p.club,s.style)))return
  p.swing=null
  overheadUntil=s.style==='sweep'?state.elapsed+.49:0
  if(hits===3)done()
  else if(queued&&ready(yaw)){queued--;start(s)}
  else queued=0
 }
 return {ready,press,step,get hits(){return hits},get finishing(){
  return !!p.swing?.club&&hits+queued+Number(!p.swing.landed)===3
 }}
}
