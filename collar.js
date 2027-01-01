import {MathUtils,Vector3,Quaternion} from 'three'
import {bend,support} from './combat.js'
import {clavicle} from './kinetics.js'
import {windup} from './agility.js'

const {smoothstep:ss,lerp}=MathUtils
const {abs,sin,cos,atan2,max,min}=Math
const goal=new Vector3(),pole=new Vector3()

// A candidate must be standing in a clear strip directly in front of the
// player's chest. The camera may turn independently during a hold.
export function collarTarget(p,people,yaw,blocks,clear,priority=false,follow=false){
 let best=null,limit=follow?1.48:priority?.634:.812
 const dx=sin(yaw),dz=-cos(yaw)
 for(const o of people){
  if(!o.hp||o.role||o.seatBlend||o.riseAt||o.down||o.flight||o.holding||o.throwTime||
    o.club||o.pocket||o.swing?.airborne||o.recoil>0||o.practice)continue
  const x=o.pos.x-p.pos.x,z=o.pos.z-p.pos.z,d=Math.hypot(x,z)
  if(d<.436||d>limit||x*dx+z*dz<d*(follow?.72:priority?.95:.86)||!clear(p.pos,o.pos))continue
  // Chairs and desks are not part of the opaque-wall visibility test.
  if(blocks.some(([a,b,w,h])=>{
   const t=MathUtils.clamp(((a-p.pos.x)*x+(b-p.pos.z)*z)/(d*d),0,1)
   return abs(p.pos.x+t*x-a)<w+.122&&abs(p.pos.z+t*z-b)<h+.122
  }))continue
  best=o;limit=d
 }
 return best
}

function turn(o,a,w){
 const delta=a-o.root.rotation.y
 o.root.rotation.y+=atan2(sin(delta),cos(delta))*w
}

const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))
const latchAt=.21,raisedAt=.58,lowerTime=.357,followTime=.36
const castTime=mode=>mode==='throw'?.396:.366

// The contact point is the finger crease, 62 mm below the wrist. Solve
// to it with a flexed hand, then undo that angle at the elbow so the
// palm stays attached to the jacket throughout pronation and release.
function hold(o,l,point,weight,grip,rise=0,blade=0,pitch=0,twist=.084,flare=0){
 if(!weight)return
 const {arm,elbow,hand,fingers,j}=l
 o.torso.worldToLocal(goal.copy(point))
 const rest=l.socketRest||arm.position
 const extra=MathUtils.clamp((goal.distanceTo(rest)-.592)*.87,0,.078)
 clavicle(l,weight*rise,weight*(blade+extra))
 pole.set(j*((grip?.51:.76)+flare),-1+.32*flare,-.21-.53*flare)
 const down=.29+.062*cos(pitch),back=.062*sin(pitch)
 bend(arm,elbow,goal,pole,.31,Math.hypot(down,back),-1,weight)
 elbow.rotateX(-atan2(back,down)*weight)
 hand.rotation.set(lerp(hand.rotation.x,pitch,weight),lerp(hand.rotation.y,-j*twist,weight),hand.rotation.z*(1-weight),'XYZ')
 fingers.rotation.z=lerp(fingers.rotation.z,-j*(grip?1.976:1.21),weight)
 l.curl?.()
}

// A leg blended with a deep squat briefly extends through the carpet.
// Restore the visible sole plane without lifting the pelvis or sliding
// the planted foot. Keep the ankle's world orientation across this solve.
const sole=new Quaternion(),unwind=new Quaternion()
function plant(l,body,x,y,z,yaw,pitch,weight){
 const {thigh,knee,shoe}=l
 support(thigh,knee,shoe,body,x,y,z,yaw,pitch,weight)
 if(weight<=0||weight>=1)return
 sole.copy(body.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion).multiply(shoe.quaternion)
 const toe=pole.set(0,-.061,.19).applyQuaternion(sole).y
 const heel=pole.set(0,-.061,-.06).applyQuaternion(sole).y
 goal.copy(shoe.position).applyQuaternion(knee.quaternion).add(knee.position)
  .applyQuaternion(thigh.quaternion).add(thigh.position).applyQuaternion(body.quaternion).add(body.position)
 if(goal.y>=-min(toe,heel))return
 goal.y=-min(toe,heel)
 unwind.copy(body.quaternion).invert()
 goal.sub(body.position).applyQuaternion(unwind)
 pole.set(.65*sin(yaw),0,1).applyQuaternion(unwind)
 bend(thigh,knee,goal,pole,.432,.417,1)
 shoe.quaternion.copy(body.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion).invert().multiply(sole)
}

// Unload the hands first. The shoulders keep travelling, then the knees
// catch the weight and the pelvis rises back into the locomotion pose.
function recover(p,after){
 const {base,mode,t}=after
 const press=mode==='slam',s=t/followTime
 const through=pulse(s,0,.235,.715),brace=pulse(s,.08,.37,.91)
 p.body.position.lerp(base.hip,1-ss(s,.08,1))
 for(const [socket,rest] of base.shoulders)socket.lerp(rest,1-ss(s,.1,.91))
 for(const [node,start] of base.rotations)node.quaternion.slerp(start,1-ss(s,.045,1))
 p.body.position.z+=.037*through
 p.body.position.y-=.048*brace
 p.torso.rotation.x+=(press?.16:.105)*through
 p.torso.rotation.y-=.109*through
 p.head.rotation.x-=.083*brace
 for(const l of p.limbs){
  const j=l.j
  l.elbow.rotation.x+=min(-l.elbow.rotation.x-.17,press?.49:.29)*through
  l.arm.rotateX((press?-.33:-.11)*through)
  l.hand.rotation.x+=(press?.246:.13)*through
  l.fingers.rotation.z+=j*1.14*pulse(s,0,.217,.764)
  const roll=j<0?.145*(1-ss(s,0,.62)):0
  plant(l,p.body,j*.184,.061*cos(roll)+.19*sin(roll),j*.16,j*.15,roll,1-ss(s,.13,.91))
  l.curl?.()
 }
}

export function collarHold(p){
 let target=null,t=0,fall=0,releaseAt=null,latched=false,until=1.73,travel=0,stride=0,pace=0,run=0
 let queued=false,cast=0,closing=false,after=null
 function release(){if(target&&releaseAt===null){releaseAt=t;queued=false;cast=0}}
 function prepare(mode){
  if(target&&releaseAt===null&&!queued)queued=mode
 }
 function phase(){
  if(after)return 'recover'
  if(!target)return 'idle'
  if(releaseAt!==null)return 'release'
  if(closing)return 'approach'
  if(t<latchAt)return 'reach'
  if(t<raisedAt)return 'lift'
  return queued||'hold'
 }
 function progress(){
  switch(phase()){
   case 'recover':return after.t/followTime
   case 'release':return fall/lowerTime
   case 'approach':return min(1,t/.42)
   case 'reach':return t/latchAt
   case 'lift':return (t-latchAt)/(raisedAt-latchAt)
   case 'hold':return MathUtils.clamp((t-raisedAt)/(until-raisedAt),0,1)
   case 'throw':case 'slam':return cast/castTime(queued)
   default:return 0
  }
 }
 function reset(){
  if(target){
   target.moving=false
   target.cd=max(target.cd||0,.47)
  }
  after=null;target=null;queued=closing=false;cast=0;t=fall=0;releaseAt=null;latched=false;until=1.73;travel=stride=pace=run=0
 }
 function start(o){
  if(!o||target)return
  after=null;target=o
  closing=p.pos.distanceTo(o.pos)>.812
  o.swing=o.witness=null
  o.moving=p.moving=false
  p.sprinting=false
 }
 function step(dt,move,clear,latch,drive,impact){
  if(after){
   after.t+=dt
   if(after.t>=followTime||p.swing||p.roll||p.dodge||p.hit||p.down||!p.hp||p.club)after=null
  }
  const k=target
  if(!k)return
  if(!p.hp||!k.hp||k.flight||k.down){reset();return}
  if(closing&&releaseAt===null){
   const d=p.pos.distanceTo(k.pos)
   if(!clear(p.pos,k.pos)||d>1.5||t>.42){reset();return}
   if(d>.8){
    const a=atan2(k.pos.x-p.pos.x,k.pos.z-p.pos.z)
    turn(p,a,min(1,dt*24))
    const ds=min(3.5*dt,d-.74)
    move(p,sin(a)*ds,cos(a)*ds)
    p.moving=true;t+=dt;return
   }
   closing=false;t=0;p.moving=false
  }
  if(queued&&latched&&t>=raisedAt&&clear(p.pos,k.pos)){
   cast+=dt
   // Stop the stride before committing to either throw.
   stride=MathUtils.damp(stride,0,17,dt)
   run=MathUtils.damp(run,0,14,dt)
   if(cast>=castTime(queued)){
    const mode=queued
    reset()
    if(p.body)after={mode,t:0,base:windup(p)}
    impact?.(k,mode)
   }
   return
  }
  // Leave the tutorial hold open while a first-time player reads the
  // throw prompt. Contact and obstacle checks still apply on the mat.
  if((!drive?.practice&&t>=until)||!clear(p.pos,k.pos)||p.pos.distanceTo(k.pos)>.86)release()
  if(releaseAt===null){
   t+=dt
   const x=k.pos.x-p.pos.x,z=k.pos.z-p.pos.z,d=Math.hypot(x,z)
   let a=atan2(x,z)
   // Turn the two bodies around the same grip. Never slide just one
   // partner past a corner, bystander or a desk when carrying the other.
   let walking=false
   const accelerating=!!(latched&&drive?.moving&&drive.fast)
   pace=MathUtils.damp(pace,accelerating?1:0,accelerating?7.4:11,dt)
   if(latched&&drive?.moving&&(t<7||drive.practice)){
    const heading=Math.PI-drive.yaw-a
    const bearing=drive.yaw+atan2(drive.x,drive.y)
    const direction=atan2(sin(heading),cos(heading))
    // Accelerate through the weight of the held actor. Sweep both
    // collision footprints in short increments, including while turning.
    const ds=(1.43+1.66*pace)*dt*min(1,Math.hypot(drive.x,drive.y))
    const steps=max(1,Math.ceil(ds/.065))
    const distance=min(.652,d)
    const turnRate=MathUtils.clamp(direction,-dt*(3.24-.51*pace),dt*(3.24-.51*pace))/steps
    for(let i=0;i<steps;i++){
     const aim=a+turnRate
     const x=p.pos.x+sin(bearing)*ds/steps,z=p.pos.z-cos(bearing)*ds/steps
     const handX=x+sin(aim)*distance,handZ=z+cos(aim)*distance
     if(!drive.valid(x,z)||!drive.valid(handX,handZ)||!clear(goal.set(x,0,z),pole.set(handX,0,handZ)))break
     p.pos.set(x,0,z);k.pos.set(handX,0,handZ)
     a=aim;travel+=ds/steps*(6.8-2.75*pace);walking=true
    }
    if(walking)until=min(7,t+2)
   }
   run=MathUtils.damp(run,walking?pace:0,14,dt)
   stride=MathUtils.damp(stride,walking?1:0,17,dt)
   turn(p,a,min(1,dt*22));turn(k,a+Math.PI,min(1,dt*25))
   const step=min(1.23*dt,max(0,d-.652))
   if(step&&!walking)move(p,sin(a)*step,cos(a)*step)
   if(!latched&&t>=latchAt){
    if(p.pos.distanceTo(k.pos)>.718){release();return}
    latched=true;latch(k)
   }
  }else{
   fall+=dt
   if(fall>=lowerTime)reset()
  }
 }
 function pose(time){
  if(after){recover(p,after);return}
  if(!target||closing)return
  const k=target
  const reach=ss(t,.009,latchAt)*(1-ss(fall,.162,lowerTime))
  const load=pulse(t,.024,.246,.553)*(1-ss(fall,0,.312))
  const up=ss(t,.217,raisedAt)*(1-ss(fall,0,.232))
  const lift=pulse(t,.235,.426,.612)*(1-ss(fall,0,.2))
  const u=cast/castTime(queued),press=queued==='slam'
  const pull=pulse(u,0,.38,.812),push=ss(u,.335,1)
  const rotate=ss(u,.274,.911),brace=ss(u,.481,1)
  const struggle=sin((t+cast)*16)*up*(1-ss(u,0,.58))
  const running=run*(1-ss(fall,0,.25))
  const gait=stride*(1-ss(fall,0,.213)),cycle=travel
  const bob=(1-cos(cycle*2))*.012*gait
  const settle=pulse(fall,.11,.237,lowerTime)
  // The back leg takes the initial load. Transfer the pelvis across
  // to the lead foot before the rib cage and shoulders finish the drive.
  const shift=-.054*load+.036*lift+.011*struggle-.067*pull+.066*rotate
  const crowd=max(0,.61-p.pos.distanceTo(k.pos))
  p.body.position.lerp(goal.set(shift,
   .848-.141*load+.027*up-.052*settle+bob-.058*running-.072*pull-(press?.167:.035)*brace,
   .024+.023*running-.045*load+.03*lift-.061*pull+(press?.063:.086)*rotate-.88*crowd),reach)
  p.body.rotation.set(p.body.rotation.x*(1-reach),lerp(p.body.rotation.y,
   .085*load-.062*lift+.204*pull-.201*rotate,reach),lerp(p.body.rotation.z,-.31*shift,reach))
  p.torso.rotation.set(lerp(p.torso.rotation.x,.175-.142*up+.127*load+.156*running+.044*pull+(press?.683:.227)*push,reach),
   lerp(p.torso.rotation.y,.014*struggle+.033*sin(cycle)*running+.122*pull-.114*push,reach),
   lerp(p.torso.rotation.z,.024*sin(cycle)*running-.052*pull+.064*push,reach))
  p.head.rotation.x=lerp(p.head.rotation.x,-.19-.083*up+(press?.393:.088)*push,reach)
  p.head.rotation.y=lerp(p.head.rotation.y,-.16*pull+.143*rotate,reach)
  // Let the knees trail the lift, then tip the shoulders back and
  // carry the feet ahead of the hip as the thrower directs the fall.
  k.body.position.lerp(goal.set(-.009*struggle+.041*pull-.037*rotate,
   .896+.208*up-.081*settle+bob*.8-.024*running+.026*lift+.017*pull+(press?-.342:.059)*push,
   .015-.014*running+.056*pull-.046*push),reach)
  k.body.rotation.y=lerp(k.body.rotation.y,-.137*pull+.136*rotate,reach)
  k.torso.rotation.set(lerp(k.torso.rotation.x,.076-.134*up-.057*running+.115*pull-(press?.397:.135)*push,reach),
   lerp(k.torso.rotation.y,.039*struggle+.032*sin(cycle)*running,reach),
   lerp(k.torso.rotation.z,.056*pull-.105*push,reach))
  k.head.rotation.x=lerp(k.head.rotation.x,-.177+.378*up+.051*struggle+.124*pull-.192*push,reach)
  k.head.rotation.y=lerp(k.head.rotation.y,.125*struggle+.135*push,reach)
  for(const l of p.limbs){
   const j=l.j,foot=max(0,j*sin(cycle))*gait
   const roll=(.107+.138*running)*foot+(j<0?.145*rotate+.064*lift:0)
   plant(l,p.body,j*(.184-.026*running),
    .061*cos(roll)+.19*sin(roll)+(.067+.047*running)*foot,
    j*lerp(.16,(.182+.086*running)*cos(cycle),gait),j*(.15-.055*running),roll,reach)
   const shrug=.024*load+.042*lift+.022*up+.011*struggle+.018*pull-(press?.069:.014)*push
   const blade=.019+.026*load+.029*lift-.032*pull+.057*push
   hold(p,l,k.torso.localToWorld(goal.set(-j*.077,.476,.126)),reach,true,
    shrug+j*.007*rotate,blade,.113*load-.23*up+.149*pull+(press?.42:.237)*push,
    .188+.237*up+.118*pull-.208*brace,.217*load+.148*lift+.315*pull-.088*push)
  }
  for(const l of k.limbs){
   const j=l.j
   support(l.thigh,l.knee,l.shoe,k.body,j*.13,
    .062+up*(.297+j*struggle*.044+.028*running*sin(cycle+j*.7))+(press?.11:.027)*push,
    j*.094-.112*up+.07*j*struggle-.052*running-.109*pull+.324*push,j*.087,.38*up-.242*push,reach)
   const arm=p.limbs.find(a=>a.j===-j)
   hold(k,l,arm.elbow.localToWorld(goal.set(-j*.033,-.218,.017)),ss(t,.182,.437)*(1-ss(fall,.045,.259))*(1-ss(u,.578,1)),false,
    .026*up,.022,-.182*up,.223,.173*up)
  }
  p.expression(time,.68*reach)
  k.expression(time,0,.44*up,k.msg||false,k.speechLevel)
 }
 return {
  get running(){return run>.45},get latched(){return latched},get target(){return target},
  get releasing(){return releaseAt!==null},get slamming(){return !!queued},get throwing(){return queued==='throw'},
  get phase(){return phase()},get progress(){return progress()},
  start,step,pose,release,slam:()=>prepare('slam'),throw:()=>prepare('throw'),reset
 }
}

// Short, interruptible staff hold. Reuse the two lapel contact points
// without borrowing the player's carry or throw state.
export function staffGrip(o,p,t){
 const w=ss(t,0,.24)*(1-ss(t,.65,.94))
 if(!w)return
 const tug=ss(t,.18,.39)*(1-ss(t,.48,.77))
 p.torso.rotation.x+=.16*tug
 p.head.rotation.x-=.13*tug
 o.torso.rotation.x+=.14*w-.16*tug
 for(const l of o.limbs){
  hold(o,l,p.torso.localToWorld(goal.set(-l.j*.076,.468,.123)),w,true)
 }
}
