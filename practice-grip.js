import {MathUtils} from 'three'
import {collarHold,collarTarget} from './collar.js'
import {advanceFlight,launch,thud} from './impulse.js'
import {tumblePose} from './tumble.js'
import {stations} from './practice-walk.js'

const {abs,atan2,hypot,max}=Math
const {clamp,smoothstep}=MathUtils
const clear=()=>true
const props=Object.values(stations)
const blocks=props.map(({x,z})=>[x,z,.24,.24])
function valid(x,z,pad=0){
 return abs(x)<=4.1+pad&&z>=-1.1-pad&&z<=5.6+pad&&
  props.every(pos=>hypot(x-pos.x,z-pos.z)>.84)
}

// The training mat has no glass or breakable desks. Keep the office's
// flight clock, shortening only the distance when the ropes are close.
const mat={
 glassAt:()=>null,
 move(o,dx,dz){o.pos.x+=dx;o.pos.z+=dz},
 land(){}
}
export function practiceGrip({p,coach,move,audio,onLift,onDrop,onCast,onLand,onDone}){
 const hold=collarHold(p),partners=[coach],actors=[p,coach]
 const drive={practice:true,valid}
 const landing=coach.pos.clone(),stand=landing.clone()
 let active=false,raised=false,thrown=false
 function canGrab(yaw){
  return !active&&!p.club&&!p.swing&&!p.down&&p.hp>0&&
   collarTarget(p,partners,yaw,blocks,clear,false,true)===coach
 }
 function grab(yaw){
  if(!canGrab(yaw))return false
  hold.start(coach)
  active=true;raised=thrown=false
  p.stride=p.pace=coach.stride=0
  return true
 }
 function fling(){
  if(!hold.target||hold.releasing||hold.throwing)return false
  // The office buffers an early throw until both hands are secure.
  hold.throw()
  return true
 }
 function cast(){
  const {pos}=coach
  thrown=true
  coach.down=1.65;coach.tumble='cast'
  const f=launch(coach,'메치기',atan2(pos.x-p.pos.x,pos.z-p.pos.z))
  for(let d=.04;d<=f.range+.001;d+=.04){
   if(valid(pos.x+d*f.x,pos.z+d*f.z,.55))continue
   f.range=max(0,d-.04)
   break
  }
  thud(audio,'swish',.82)
  onCast?.()
 }
 function recover(dt){
  coach.down=max(0,coach.down-dt)
  if(coach.flight){
   advanceFlight(coach,dt,mat)
   if(!coach.flight){
    landing.copy(coach.pos)
    stand.set(clamp(landing.x,-4.1,4.1),0,clamp(landing.z,-1.1,5.6))
    onLand?.()
   }
  }
  // The torso can fall onto the padded border. Draw the hips back
  // towards the planted boots as the coach rises inside the walking area.
  if(!coach.flight)coach.pos.lerpVectors(landing,stand,smoothstep(1.65-coach.down,1.03,1.53))
  if(!coach.down)coach.tumble=null
 }
 function step(dt,{x=0,y=0,sprint=false,yaw=0},pose,now){
  if(!active)return
  drive.x=x;drive.y=y;drive.yaw=yaw
  drive.fast=sprint;drive.moving=hypot(x,y)>.12
  if(thrown)recover(dt)
  hold.step(dt,move,clear,()=>thud(audio,'tap',.28),drive,cast)
  if(!raised&&(hold.phase==='hold'||hold.phase==='throw')){
   raised=true
   onLift?.()
  }
  for(const o of actors){
   o.hit=max(0,o.hit-dt)
   pose(o,dt)
  }
  if(coach.down){
   tumblePose(coach)
   for(const limb of coach.limbs)limb.curl?.()
  }
  hold.pose(now)
  if(!hold.target&&!coach.down){
   active=false
   if(thrown)onDone?.()
   else if(raised)onDrop?.()
  }
 }
 return {canGrab,grab,fling,step,get active(){return active},
  get phase(){return coach.flight?'flight':coach.down?'rise':hold.phase}}
}
