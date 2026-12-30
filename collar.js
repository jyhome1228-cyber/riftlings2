import {MathUtils,Vector3} from 'three'
import {bend,support} from './combat.js'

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
    o.gun||o.club||o.pocket||o.swing?.airborne||o.recoil>0||o.practice)continue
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

// Match the finger crease rather than the wrist to each lapel. Reach in
// torso space, using the skeleton's 31 cm upper arm and 29 cm forearm.
function hold(o,l,point,weight,grip){
 const {arm,elbow,hand,fingers,j}=l
 goal.copy(point)
 o.torso.worldToLocal(goal)
 pole.set(j*(grip?.51:.76),-1,-.21)
 bend(arm,elbow,goal,pole,.31,.29+.062,-1,weight)
 hand.rotation.set(hand.rotation.x*(1-weight),lerp(hand.rotation.y,-j*.084,weight),0)
 fingers.rotation.z=lerp(fingers.rotation.z,-j*(grip?1.976:1.21),weight)
 l.curl?.()
}

export function collarHold(p){
 let target=null,t=0,fall=0,releaseAt=null,latched=false,until=1.73,travel=0,stride=0,pace=0,run=0
 let queued=false,cast=0,closing=false
 function release(){if(target&&releaseAt===null){releaseAt=t;queued=false;cast=0}}
 function slam(){if(target&&releaseAt===null)queued=true}
 function reset(){
  if(target){
   target.moving=false
   target.cd=max(target.cd||0,.47)
  }
  target=null;queued=closing=false;cast=0;t=fall=0;releaseAt=null;latched=false;until=1.73;travel=stride=pace=run=0
 }
 function start(o){
  if(!o||target)return
  target=o
  closing=p.pos.distanceTo(o.pos)>.812
  o.swing=o.witness=null
  o.moving=p.moving=false
  p.sprinting=false
 }
 function step(dt,move,clear,latch,drive,impact){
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
  if(queued&&latched&&t>=.54&&clear(p.pos,k.pos)){
   cast+=dt
   if(cast>=.36){
    reset()
    impact?.(k)
   }
   return
  }
  if(t>=until||!clear(p.pos,k.pos)||p.pos.distanceTo(k.pos)>.86)release()
  if(releaseAt===null){
   t+=dt
   const x=k.pos.x-p.pos.x,z=k.pos.z-p.pos.z,d=Math.hypot(x,z)
   let a=atan2(x,z)
   // Turn the two bodies around the same grip. Never slide just one
   // partner past a corner, bystander or a desk when carrying the other.
   let walking=false
   const accelerating=!!(latched&&drive?.moving&&drive.fast)
   pace=MathUtils.damp(pace,accelerating?1:0,accelerating?7.4:11,dt)
   if(latched&&drive?.moving&&t<7){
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
   if(!latched&&t>=.21){
    if(p.pos.distanceTo(k.pos)>.718){release();return}
    latched=true;latch(k)
   }
  }else{
   fall+=dt
   if(fall>=.357)reset()
  }
 }
 function pose(time){
  if(!target||closing)return
  const k=target
  const reach=ss(t,.009,.218)*(1-ss(fall,.174,.357))
  const bendKnees=ss(t,.024,.205)*(1-ss(t,.205,.552))*(1-ss(fall,0,.312))
  const up=ss(t,.217,.579)*(1-ss(fall,0,.232))
  const pull=ss(cast,0,.14)*(1-ss(cast,.14,.32)),drive=ss(cast,.14,.36)
  const struggle=sin(t*16)*up
  const running=run*(1-ss(fall,0,.25))
  const gait=stride*(1-ss(fall,0,.213)),cycle=travel
  const bob=(1-cos(cycle*2))*.012*gait
  const settle=ss(fall,.11,.237)*(1-ss(fall,.237,.357))
  // Both roots stay on the navigation plane. Only the skeleton leaves
  // the floor, so a lifted actor never teleports across a door or a desk.
  p.body.position.lerp(goal.set(.011*struggle,.851-.121*bendKnees+.039*up-.052*settle+bob-.058*running,.039+.023*running),reach)
  p.body.rotation.y*=1-reach
  p.torso.rotation.set(lerp(p.torso.rotation.x,.191-.157*up+.054*bendKnees+.156*running,reach),.014*struggle+.033*sin(cycle)*running,p.torso.rotation.z*(1-reach)+.022*sin(cycle)*running)
  p.head.rotation.x=lerp(p.head.rotation.x,-.2-.091*up,reach)
  p.head.rotation.y*=1-reach
  k.body.position.lerp(goal.set(-.009*struggle,.896+.204*up-.081*settle+bob*.8-.024*running,.015-.014*running),reach)
  k.body.rotation.y*=1-reach
  k.torso.rotation.set(lerp(k.torso.rotation.x,.076-.134*up-.057*running,reach),.039*struggle+.032*sin(cycle)*running,k.torso.rotation.z*(1-reach))
  k.head.rotation.x=lerp(k.head.rotation.x,-.177+.378*up+.051*struggle,reach)
  k.head.rotation.y=lerp(k.head.rotation.y,.125*struggle,reach)
  if(cast){
   p.body.position.y+=.046*pull-.138*drive
   p.torso.rotation.x+=.61*drive-.15*pull
   p.torso.rotation.y+=.32*pull-.48*drive
   k.body.position.y+=.046*pull-.192*drive
   k.torso.rotation.x-=.26*drive
   k.torso.rotation.z+=.18*drive
  }
  for(const l of p.limbs){
   const j=l.j
   const lift=max(0,j*sin(cycle))*gait
   const reachZ=.182+.086*running
   support(l.thigh,l.knee,l.shoe,p.body,j*(.173-.026*running),
    .064+(.092+.058*running)*lift,j*lerp(.137,reachZ*cos(cycle),gait),
    j*(.162-.055*running),(.107+.138*running)*lift,reach)
   hold(p,l,k.torso.localToWorld(goal.set(-j*.077,.476,.126)),reach,true)
  }
  for(const l of k.limbs){
   const j=l.j
   support(l.thigh,l.knee,l.shoe,k.body,j*.13,.062+up*(.297+j*struggle*.044+.028*running*sin(cycle+j*.7)),j*.094-.112*up+.07*j*struggle-.052*running,j*.087,.38*up,reach)
   const arm=p.limbs.find(a=>a.j===-j)
   hold(k,l,arm.elbow.localToWorld(goal.set(-j*.033,-.218,.017)),ss(t,.182,.437)*(1-ss(fall,.045,.259)),false)
  }
  p.expression(time,.68*reach)
  k.expression(time,0,.44*up,k.msg||false,k.speechLevel)
 }
 return {get running(){return run>.45},get latched(){return latched},get target(){return target},get releasing(){return releaseAt!==null},get slamming(){return queued},start,step,pose,release,slam,reset}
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
