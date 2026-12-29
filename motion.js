import {Vector3 as V,Quaternion as Q,MathUtils} from 'three'
import {timing,knuckles,support,bend} from './combat.js'
import {kickHeight} from './npc-kick.js'
import {golfFrame,playerGrip} from './golf.js'
import {contactPoint,soleY,soleZ,kneeZ,heelY,heelZ,palmLength} from './contact.js'
const {sin:S,cos:C,PI,abs,min,max,hypot}=Math
const {damp,clamp,smoothstep:ss,lerp}=MathUtils
const right=new V(1,0,0),up=new V(0,1,0),forward=new V(0,0,1)
const local=new V(),pole=new V(),goal=new V(),aim=new V(),a=new V(),b=new V()
const q1=new Q(),q2=new Q()
const bell=(t,start,peak,end)=>ss(t,start,peak)*(1-ss(t,peak,end))
const kneeFlex=2.184
const bentKnee=new V(0,-.432-kneeZ*S(kneeFlex),kneeZ*C(kneeFlex))

export function carryFrame(o,item){
 if(o.haul?.item===item)return o.haul
 return {position:item.node.position.clone(),quaternion:item.node.quaternion.clone()}
}

// A single moving object frame drives both palms. First reach its original
// location, then lift it clear of the desk and load it above / in front.
function load(o,item,reach,t,walk){
 let f=o.haul
 if(!f||f.item!==item||f.origin!==item.start){
  const start=item.start||item.node.position,rot=item.rot||item.node.quaternion
  const bearing=Math.atan2(start.x-o.pos.x,start.z-o.pos.z)
  const reverse=a.copy(right).applyQuaternion(rot).dot(b.set(C(bearing),0,-S(bearing)))<0
  f=o.haul={item,origin:item.start,start:start.clone(),rot:rot.clone(),position:new V(),quaternion:new Q(),grip:new V(),dir:reverse?-1:1}
 }
 const monitor=item.kind==='monitor',chair=item.kind==='chair',s=item.size||1
 const wind=bell(t,.005,.133,.285),drive=ss(t,.132,.361)
 const pick=ss(reach,.21,.522),raise=ss(reach,.374,.73)
 const height=monitor?1.968:chair?1.156:1.148+s*.22
 const depth=monitor?-.025:chair?.631:.354+s*.125
 const lift=monitor?.487:chair?.197:.21
 const arc=bell(t,.135,.236,.357)
 const y=height+.013*abs(walk)-lift*(monitor?ss(t,.188,.348):drive)-(monitor?.048:.07)*wind+(monitor?.039:.084)*arc
 const z=depth+(monitor?.785:chair?.214:.302)*drive-(monitor?.154:.094)*wind
 const pitch=monitor?-1.465-.147*wind+.765*drive:chair?-.035-.22*wind+.33*drive:-.09*wind+.32*drive
 const root=o.root
 const mid=clamp(.561+f.start.y*.5+(item.kind==='pot'?.15:0),.7,1.24)
 a.set(0,lerp(mid,y,raise),lerp(chair?.578:.465,z,raise)+(monitor?.192:0)*S(PI*raise))
 a.x+=walk*.02
 root.localToWorld(a)
 f.position.lerpVectors(f.start,a,pick)
 q1.copy(root.quaternion).multiply(q2.setFromAxisAngle(right,pitch*raise))
 if(f.dir<0)q1.multiply(q2.setFromAxisAngle(up,PI))
 q1.multiply(q2.setFromAxisAngle(forward,.02*walk+.043*wind))
 f.quaternion.slerpQuaternions(f.rot,q1,pick)
 if(monitor)f.grip.set(.395,.049,0)
 else if(chair)f.grip.set(.279,.116,-.079*f.dir)
 else f.grip.set(max(.055,.209*s),-.271*s,0)
 f.amount=ss(reach,.005,.215)
 f.clamp=ss(reach,.171,.291)
 return f
}

const shoulder=new V(),shift=new V(),delta=new V(),handPoint=new V()

// Light props rotate about a real binding edge or the handle of the cup.
// Follow the palm from the first grip until release, including the wind-up.
function handheld(o,item,reach,t,walk){
 let f=o.haul
 if(!f||f.item!==item||f.origin!==item.start){
  f=o.haul={item,origin:item.start,position:new V(),quaternion:new Q(),grip:new V(),
   start:item.start.clone(),rot:item.rot.clone(),dir:1}
 }
 const mug=item.label==='머그컵',book=item.diary||item.label==='책'||item.label==='다이어리'
 f.grip.set(mug?.093:book?-.088:-.14,-.002,mug?0:.063)
 if(item.cosmetic)f.grip.set(-.018,0,.012)
 const wind=bell(t,0,.15,.313),drive=ss(t,.143,.348),sway=walk*.024
 const pick=ss(reach,.221,.5)
 f.amount=ss(reach,.021,.218);f.clamp=ss(reach,.185,.29)
 q1.copy(o.root.quaternion).multiply(q2.setFromAxisAngle(right,(mug?-.05:-.24)-wind*.77+drive*.59))
 if(mug)q1.multiply(q2.setFromAxisAngle(up,PI))
 q1.multiply(q2.setFromAxisAngle(forward,.071+sway-.18*wind))
 f.quaternion.slerpQuaternions(f.rot,q1,pick)
 // Lead with the elbow. The wrist describes an arc over the shoulder
 // rather than cutting through it when the hand starts moving forward.
 handPoint.set(-.255-.186*wind+.16*drive,1.065+.703*wind+.342*drive+.172*bell(t,.128,.24,.332)-.025*walk,.394-.486*wind+.466*drive)
 o.root.localToWorld(handPoint)
 a.copy(f.grip).applyQuaternion(f.quaternion)
 f.position.lerpVectors(f.start,handPoint.sub(a),pick)
 f.position.y+=.092*S(PI*pick)
 return f
}

function gripPoint(f,j,out){
 out.copy(f.grip)
 if(f.item.bulky)out.x*=j*f.dir
 return out.applyQuaternion(f.quaternion).add(f.position)
}

// Project the proposed rigid pose onto the intersection of the two arm
// reach spheres. Never stretch one arm or let its palm leave the handle.
function fit(o,f){
 if(!f.clamp)return
 shift.copy(f.position)
 for(let it=0;it<4;it++){
  let solved=true
  for(const l of o.limbs){
   if(!f.item.bulky&&l.j!==-1)continue
   o.torso.localToWorld(shoulder.copy(l.arm.position))
   gripPoint(f,l.j,delta).sub(shoulder)
   const d=delta.length()
   if(d>.649){f.position.addScaledVector(delta,.649/d-1);solved=false}
  }
  if(solved)break
 }
 f.position.lerp(shift,1-f.clamp)
}

function palm(o,limb,pt,weight,sideSpread=1,under=-1){
 const {arm,elbow,j}=limb
 o.torso.worldToLocal(local.copy(pt))
 pole.set(j*sideSpread,under,-.41)
 bend(arm,elbow,local,pole,.31,.29+palmLength,-1,weight)
}

function pace(o,dt){
 if(!o.footwork)o.footwork={x:o.pos.x,z:o.pos.z,phase:0,dx:0,dz:1,run:0,fast:0}
 const w=o.footwork
 const x=o.pos.x-w.x,z=o.pos.z-w.z,d=hypot(x,z)
 w.x=o.pos.x;w.z=o.pos.z
 const moving=o.moving||o.swing?.running
 const speed=moving&&dt>0?d/dt:0,angle=o.root.rotation.y
 w.run=damp(w.run,ss(speed,2.84,4.18),20,dt)
 w.fast=damp(w.fast,ss(speed,4.38,6.63),16,dt)
 w.step=.747+.432*w.run+.49*w.fast
 if(moving&&d>.0001){
  const dx=(x*C(angle)-z*S(angle))/d,dz=(x*S(angle)+z*C(angle))/d
  w.dx=damp(w.dx,dx,23,dt)
  w.dz=damp(w.dz,dz,23,dt)
  w.phase=(w.phase+PI*min(d,.24)/w.step)%(2*PI)
 }
 return w
}

export function createPose({p,dist,state}){
 return function pose(o,dt){
 const {seated,rise,crouch,air,gunMode,guarded,elapsed,look,tilt,seatX,holding,reachTime,throwTime}=state()
 const {root,body,head,torso,limbs,swing}=o,me=o===p
 const item=me?holding:o.holding,reach=.78-((me?reachTime:o.reachTime)||0)
 const tail=(me?throwTime:o.throwTime)||0,throwing=tail>0,toss=throwing?.54-tail:0
 const heavy=!!item?.bulky
 if(!throwing&&!item)o.haul=null
 const finish=throwing&&!item?o.haul:null
 const windThrow=bell(toss,0,.16,.29),launch=bell(toss,.145,.33,.54)
 const seat=me?(seated?1:ss(rise,.52,.92)):clamp(o.seatBlend||0,0,1),standing=me&&rise
 o.squat=damp(o.squat||0,me&&crouch?1:0,16,dt)
 const squat=o.squat<.001?0:o.squat,down=o.down||0
 const loaded=item||throwing
 const club=!loaded&&!o.gun&&o.club,driving=club&&swing?.type==='골프채'
 const spin=swing?.type==='되돌려차기',raw=driving?0:swing?.t||0,hitAt=swing?.contact||(spin?.58:.43)
 const t=raw<hitAt?.43*raw/hitAt:.43+.57*(raw-hitAt)/(1-hitAt),knee=swing?.type==='니킥',leg=swing?.leg,side=swing?.side??-1,fly=swing?.type==='날아차기'
 const leap=!me&&fly&&swing.airborne
 const height=leap?kickHeight(raw):0
 // Extending an existing jump for an air attack must not pop the hips
 // back to takeoff height. Blend the offset out before the strike.
 let lift=me?max(0,air*(.72-air)*4.75):max(0,height)
 let landing=0
 if(me){
  if(air>0&&o.prevAir>0&&air>o.prevAir)o.offset=(o.lastLift||0)-lift
  if(o.prevAir>0&&!air)o.land=.214
  if(air)o.land=0
  if(o.land){o.land=max(0,o.land-dt);landing=bell(.214-o.land,0,.064,.214)}
  o.prevAir=air
  if(air>0)lift+=(o.offset||0)*(1-ss(t,0,.384))
  else o.offset=0
  o.lastLift=lift
 }
 const w=pace(o,dt),gait=(o.stride||0)*(1-ss(down,0,.12))
 const walk=gait*C(w.phase+.394*w.run)
 const bob=gait*(.5-.5*C(2*w.phase+.68*w.run-.94*w.fast))
 const running=me&&(o.sprinting||o.moving&&w.run>.58)
 const effort=timing(t),wind=bell(t,0,.153,.337),follow=bell(t,.41,.533,.72)
 const hip=ss(t,.087,.342)*(1-ss(t,.465,.863))
 const transfer=down?1-ss(1.65-down,0,.167):0
 const r=down?(o.launchReaction||0)*transfer:S(PI*Math.pow(clamp(1-o.hit/.34,0,1),.55))*(o.hit<=.121&&o.block>.66?.41:1)
 const recoil=o.react==='왼훅'?-1:1,bodyBlow=['발차기','니킥'].includes(o.react)
 const frame=heavy?load(o,item,reach,toss,walk):item?handheld(o,item,reach,toss,walk):null
 const dip=(item||throwing)?bell(reach,0,.237,.61):0
 const depth=item?clamp((1.23-(item.start?.y??1)+(item.kind==='pot'?.33*(item.size||1):0))*.95,.12,1):0
 const fling=o.flight,stagger=down?(o.launchStagger||0)*transfer:fling?ss(fling.range,.68,2.3)*bell(fling.t/fling.duration,0,.284,1):0
 if(!down){o.launchStagger=stagger;o.launchReaction=r}
 const engaged=!running&&!seat&&!standing&&!lift&&!o.gun&&!loaded&&!down&&(swing||me&&guarded||o.count&&dist(o)<2.3&&!(elapsed<o.quietUntil)||me&&elapsed<(p.combatUntil||0))
 const guard=!running&&(me?guarded&&!p.swing&&!gunMode:o.count>0&&!(elapsed<o.quietUntil)&&!swing&&!o.security&&o.cd>.42)&&!loaded&&!seat&&!down
 o.block=damp(o.block||0,guard?1:0,running?28:18,dt)
 o.stance=damp(o.stance||0,engaged?1:0,running?28:13,dt)
 const sprint=swing?.running?bell(t,0,.43,.925):0
 const strikeGuard=leg?ss(t,0,.28)*(1-ss(t,.49,.89)):ss(t,0,.21)*(1-ss(t,.41,.73))
 const stance=max(o.stance,running?strikeGuard:effort,wind*.66,club&&o.practice?.82:0),base=stance*(1-gait*.83)
 const weight=spin?0:leg?-side*(.96*hip+.26*effort):side*(wind*.71-hip*.57)
 const wave=base*S(elapsed*4.6+o.i)
 const contact=ss(t,.12,.43)*(1-ss(t,.51,.8))
 if(swing&&!driving){
  // Follow a moving target only up to impact. The hand must not follow
  // the other fighter's head as they recoil or fall through a window.
  if(raw>hitAt&&swing.impact)aim.copy(swing.impact)
  else{
   contactPoint(o,swing,aim)
   if(raw===hitAt)swing.impact=aim.clone()
  }
 }
 const dash=w.fast*gait*(1-effort)*(1-ss(lift,0,.39))
 const brace=heavy||finish?.item.bulky
 const loadThrow=brace?bell(toss,0,.129,.288):0
 body.position.set(.022*gait*S(w.phase)+.081*weight+.015*wave+.039*windThrow-.053*launch,
  .903-.284*squat-.355*seat-(.056+.056*w.run)*gait+(.041+.069*w.run)*bob+.004*S(elapsed*3+o.i)+lift
   -base*(.055+.023*wind+.008*wave)-.037*r-.244*dip*depth+.112*stagger-.074*loadThrow-.034*launch-.094*landing,
  (knee?.033:leap?.107:leg?-.007:.065)*hip-.039*wind-.044*r+.101*dip+.071*launch-.059*windThrow+.053*dash)
 if(leap)body.position.y+=min(0,height)
 body.rotation.set(0,-walk*.092-side*(leg?.18:.28)*hip+side*.154*wind,.029*gait*S(w.phase)-.059*weight,'XYZ')
 torso.rotation.set(.35*squat+.064*seat+(bodyBlow?.51:-.21)*r+(leg?(knee?-.07:-.32):.124)*effort+(.052+.145*w.run)*gait,
  -side*((leg?.21:.481)*effort-.31*wind+.075*follow)+walk*.15,-.102*side*effort,'XYZ')
 torso.rotation.y+=.11*base+.253*r*recoil
 torso.rotation.z+=.147*r*recoil
 torso.rotation.x+=.116*base+.024*wave+(.546+.572*depth)*dip-.124*windThrow+.359*launch-.397*stagger+.119*dash+.139*landing
 head.rotation.set(-.267*r+.07*effort+.082*base-.17*dip,.634*r*recoil-torso.rotation.y*.54,.246*r*recoil,'XYZ')
 head.rotation.x-=.205*dash+.082*landing
 body.rotation.y-=.158*windThrow-.193*launch
 if(me){
  const weight=1-effort
  torso.rotation.y+=look*.245*weight
  if(rise){torso.rotation.x+=.4*S(PI*min(1,(1-rise)/.53));torso.rotation.y+=Math.sign(seatX)*.47*S(PI*rise);body.position.y+=.023*abs(S(4*PI*rise))}
  head.rotation.y+=look*.65*weight
  head.rotation.x+=tilt*.8*weight
 }
 if(throwing&&!heavy&&!finish?.item.bulky)torso.rotation.y+=-.42*windThrow+.5*launch
 if(knee&&swing.target&&contact){
  // A flexed knee can only travel a fixed radius. Shift the pelvis towards
  // or away from the contact while the standing foot stays planted.
  root.worldToLocal(goal.copy(aim))
  a.set(side*.108,0,0).applyQuaternion(body.quaternion).add(body.position)
  goal.sub(a)
  const distance=goal.length()
  if(distance>.01)body.position.addScaledVector(goal,contact*clamp(distance-bentKnee.length(),-.07,.07)/distance)
 }
 const rotate=spin?ss(raw,0,.29)*(1-ss(raw,.694,1)):0
 if(spin){
  // The head spots the target before the shoulders; the pelvis trails
  // through take-off, the heel whips round, then the leg folds to land.
  const pivot=raw<hitAt?.5*(raw/hitAt)**1.44:.5+.5*(1-((1-raw)/(1-hitAt))**1.17)
  const lean=bell(raw,.235,hitAt,.875)
  const yaw=-side*(2*PI*pivot-.21*bell(raw,0,.14,.29))
  body.rotation.set(.965*lean,yaw,.085*side*rotate,'YXZ')
  body.position.x+=side*.052*lean
  torso.rotation.set(-.291*lean,-side*(.39*rotate+.22*lean),side*.224*lean,'YXZ')
  head.rotation.set(-.285*lean,-side*(.668*rotate+.338*lean),side*.185*lean,'YXZ')
 }
 if(sprint){
  // Drive off the rear foot; hips travel before the upper body unwinds.
  body.position.z+=sprint*(leg?.031:.077)
  body.position.y+=sprint*(leg?.039:-.047)
  torso.rotation.x+=sprint*(leg?.093:.178)
  torso.rotation.z-=side*.115*sprint
  torso.rotation.y-=side*.176*sprint
  head.rotation.x-=sprint*.108
 }
 const sip=me&&item?.label==='머그컵'&&o.sip>0?.94-o.sip:0
 if(sip){
  const weight=ss(sip,0,.336)*(1-ss(sip,.628,.94))
  const tilt=bell(sip,.315,.527,.735)
  head.rotation.x=lerp(head.rotation.x,-.064-.132*tilt,weight)
  head.rotation.y*=1-weight
  torso.rotation.x+=.071*weight
  // Pivot the rim about the lips instead of rotating the cup in midair.
  q1.copy(root.quaternion).multiply(q2.setFromAxisAngle(right,-.158-.355*tilt))
  q1.multiply(q2.setFromAxisAngle(up,PI))
  o.head.localToWorld(goal.set(0,.08,.117))
  goal.sub(a.set(0,.078,.069).applyQuaternion(q1))
  frame.position.lerp(goal,weight)
  frame.position.z+=.045*C(root.rotation.y)*S(PI*weight)
  frame.position.x+=.045*S(root.rotation.y)*S(PI*weight)
  frame.quaternion.slerp(q1,weight)
 }
 if(frame)fit(o,frame)
 const draw=ss(.5-(o.drawTime||0),.11,.5)
 if(o.gun)o.gun.visible=!swing&&!down&&draw>.17
 const pocket=me&&o.pocket?bell(.68-o.pocket,0,.335,.68):0
 torso.rotation.x+=.36*pocket
 torso.rotation.y+=.31*pocket
 if(o.drawTime)torso.rotation.y+=.22*(1-draw)
 o.kickback=max(0,(o.kickback||0)-dt)
 if(!me&&seat){
  torso.rotation.x+=.122*seat+.34*S(PI*seat)
  head.rotation.x+=seat*(.043+.067*S(elapsed*1.2+o.i))
  head.rotation.y+=seat*.115*S(elapsed+o.i)
 }
 const alarm=o.role&&!o.count&&o.startled>elapsed?ss(o.startled-elapsed,0,.42)*ss(3.1-o.startled+elapsed,0,.17):0
 torso.rotation.x-=alarm*.22
 head.rotation.x-=alarm*.11
 if(club)golfFrame(o,swing?.t||0,elapsed,walk,leg,seat,stagger,me)
 o.expression(elapsed,driving?timing(swing.t):effort,max(r,ss(down,0,.27)),o.time>0)
 for(const l of limbs){
  const {shoe,j,arm,elbow,hand,fingers,thigh,knee:shin}=l
  const active=j===side,strike=active?effort:0
  thigh.rotation.set(-seat*1.53,0,j*.022);shin.rotation.set(seat*1.53,0,0)
  shoe.rotation.set(0,0,0)
  const phase=((w.phase+(j>0?0:PI))%(2*PI))/(2*PI)
  const plant=.504-.209*w.run-.087*w.fast,swinging=phase>plant
  const u=swinging?(phase-plant)/(1-plant):phase/plant
  const strideLength=w.step*2*plant
  const stride=(swinging?ss(u,0,.972)-.5:.5-u)*strideLength*gait
  const liftOff=swinging?S(u*PI)*gait:0
  const drive=leg&&!active?effort:active?hip*.37:0
  let x=j*(.116+.072*base+.04*squat+.035*dip)+w.dx*stride
  let z=j*(.145*base+.057*squat)+w.dz*stride+.033*weight
  if(swinging)z+=w.dz*dash*(.114*bell(u,.38,.79,1)-.081*bell(u,0,.21,.4))
  const toe=j*(.061+.133*base+.58*drive)
  let footPitch=(swinging?.235*(1-ss(u,0,.24))+.54*bell(u,0,.26,.769)-.12*ss(u,.67,.95):.235*ss(u,.659,1)-.12*(1-ss(u,0,.174)))*gait
  footPitch+=swinging?(.415*w.run+.176*w.fast)*bell(u,0,.275,.745)*gait:0
  const heelLift=footPitch>0?.203*S(footPitch):-.076*S(footPitch)
  const plantStrike=sprint*(leg&&!active?1:leg?0:.78)
  let y=lerp(.061+liftOff*(.074+.193*w.run+.116*w.fast)+heelLift,.063,plantStrike)
  // Briefly take weight off the back heel as the hips drive the throw.
  // Keep the toe planted about 20 cm in front of the ankle.
  if(throwing&&j<0){
   const pivot=(brace?.25:.34)*launch
   footPitch+=pivot
   y+=.203*S(pivot)
   z+=.203*(1-C(pivot))
  }
  z=lerp(z,j*side<0?.041:-.262,plantStrike)
  footPitch*=1-plantStrike
  if(!swinging&&gait>.63&&!leg&&!seat&&!squat&&!standing&&!down&&o.moving){
   if(!l.plant){
    l.plant=new V(x,0,z)
    root.localToWorld(l.plant)
   }
   root.worldToLocal(a.copy(l.plant))
   if(hypot(a.x-x,a.z-z)<.167){x=a.x;z=a.z}
   else {l.plant.set(x,0,z);root.localToWorld(l.plant)}
  }else l.plant=null
  if(seat&&!me){
   support(thigh,shin,shoe,body,lerp(x,j*.14,seat),lerp(y,.061,seat),
    lerp(z,.407+j*.038,seat),toe,footPitch)
  }else support(thigh,shin,shoe,body,x,y,z,toe,footPitch,1-seat)
  if(standing&&rise<.6){
   const step=S(PI*rise/.6),swingLeg=S(4*PI*rise)*j
   thigh.rotation.z+=.26*step*swingLeg;shin.rotation.x+=max(0,swingLeg)*step*.71
   thigh.rotation.x-=max(0,swingLeg)*step*.36
  }
  // Keep the airborne base pose on both legs throughout a kick. Each
  // leg returns to the current phase of the jump before landing.
  if(lift||stagger){
   const tuck=max(ss(lift,0,.47),stagger*.72)
   thigh.quaternion.slerp(q1.setFromAxisAngle(right,-.98+j*.42),tuck)
   shin.quaternion.slerp(q1.setFromAxisAngle(right,1.425),tuck)
   shoe.quaternion.slerp(q1.setFromAxisAngle(right,.42),tuck)
  }
  if(leg&&active){
   const load=ss(t,0,.232)*(1-ss(t,.62,.976))
   const fire=spin?ss(raw,.28,hitAt)*(1-ss(raw,hitAt,.842)):ss(t,.172,.43)*(1-ss(t,.46,.742))
   // Chamber first. Apply the extension once in the foot solver; doing
   // it in both spaces bends and straightens the same knee twice.
   q1.setFromAxisAngle(right,spin?-.854:knee?-1.59:-1.462)
    .multiply(q2.setFromAxisAngle(forward,j*(spin?.33:.17)))
   thigh.quaternion.slerp(q1,load)
   shin.quaternion.slerp(q1.setFromAxisAngle(right,knee?2.42:1.945),load)
   shoe.quaternion.slerp(q1.setFromAxisAngle(right,spin?-.391:.137),load)
   if(fire>0){
    root.worldToLocal(goal.copy(aim))
    if(knee){
     // The strike lands on the front of the flexed knee.
     local.copy(goal).sub(body.position).applyQuaternion(q1.copy(body.quaternion).invert()).sub(thigh.position)
     q1.setFromUnitVectors(a.copy(bentKnee).normalize(),local.normalize())
     thigh.quaternion.slerp(q1,fire);shin.rotation.x=lerp(shin.rotation.x,kneeFlex,fire)
    }else{
     if(spin){
      // Continue the arc across the target instead of parking the heel.
      const sweep=j*.449*S(clamp((hitAt-raw)*8.33,-1.57,1.57))
      goal.x+=sweep;goal.z-=sweep*sweep*.68
     }
     const pitch=spin?1.26:fly?-1.41:-1.286,yaw=spin?PI+j*.166:j*.122
     q1.setFromAxisAngle(up,yaw).multiply(q2.setFromAxisAngle(right,pitch))
     a.set(0,spin?heelY:soleY,spin?heelZ:soleZ).applyQuaternion(q1)
     goal.sub(a)
     support(thigh,shin,shoe,body,goal.x,goal.y,goal.z,yaw,pitch,fire,spin?-.91:1)
    }
   }
  }else if(leap){
   // The rear leg folds under the pelvis after take-off, then extends to
   // meet the floor before the trailing knee takes the landing load.
   const fold=ss(raw,.154,.354)*(1-ss(raw,.564,.758))
   thigh.rotation.x=lerp(thigh.rotation.x,-.83,fold)
   shin.rotation.x=lerp(shin.rotation.x,1.97,fold)
   shoe.rotation.x=lerp(shoe.rotation.x,.418,fold)
  }
  if(spin&&!active){
   thigh.quaternion.slerp(q1.setFromAxisAngle(right,-1.352).multiply(q2.setFromAxisAngle(forward,j*.13)),rotate)
   shin.rotation.x=lerp(shin.rotation.x,2.127,rotate)
   shoe.quaternion.slerp(q1.setFromAxisAngle(right,.414),rotate)
  }
  // Recover the hand up beside the ribs while the opposite knee drives
  // forward. Open the elbow gently on the backswing.
  const pump=j*walk*(.411+.311*w.run+.431*w.fast)*w.dz
  const crossing=j*w.dx*gait
  arm.rotation.set(-.397*seat+pump-.145+gait*(.127+.115*w.run)+.015*dash,
   -j*dash*(.16-.128*pump),j*(.106+.397*lift+.052*dash)+.308*crossing*walk,'YXZ')
  elbow.rotation.set(-.197-seat*1.238-gait*(.217+.849*w.run)-dash*(.22-.309*pump),0,0)
  hand.rotation.set(0,0,0);fingers.rotation.z=-j*(.188+.745*dash)
  if((o.block>.01||stance>.01)&&!o.gun&&!loaded){
   const v=max(o.block,stance*.94)
   goal.set(j*(.145+.027*wind),.514+.124*o.block+.04*j,.28+.043*j)
   if(!leg&&active){goal.z-=.094*wind;goal.x+=j*.102*wind}
   pole.set(j*.264,-1,-.33)
   bend(arm,elbow,goal,pole,.31,.346,-1,v)
   if(leg&&active){
    // Throw the striking-side arm back as the hip comes through.
    const angle=fly?.73:knee?.25:.44
    q1.setFromAxisAngle(up,-j*.16).multiply(q2.setFromAxisAngle(right,angle))
    q1.multiply(q2.setFromAxisAngle(forward,j*(fly?.89:.56)))
    arm.quaternion.slerp(q1,contact)
    elbow.quaternion.slerp(q2.setFromAxisAngle(right,knee?-.82:-.566),contact)
   }
   fingers.rotation.z=-j*(.188+1.962*v)
  }
  if(spin){
   const spread=j===side?.738:.491
   q1.setFromAxisAngle(forward,j*spread).multiply(q2.setFromAxisAngle(right,j===side?.349:-1.03))
   arm.quaternion.slerp(q1,rotate)
   elbow.rotation.x=lerp(elbow.rotation.x,j===side?-.624:-1.236,rotate)
  }
  if(stagger){
   arm.rotation.z+=j*.719*stagger
   elbow.rotation.x=lerp(elbow.rotation.x,-.49,stagger)
  }
  if(o.gun&&!swing){
   const reach=j<0?draw:ss(draw,.25,1)
   arm.rotation.x=lerp(-.28,-1.31-o.kickback*.84,reach);arm.rotation.z=-j*lerp(.08,.31,reach)
   arm.rotation.y=-j*.37*(1-reach)
   elbow.rotation.x=lerp(j<0?-2.31:-.64,-.34,reach)
   hand.rotation.x=lerp(-.25,.07,reach);fingers.rotation.z=-j*1.76
  }
  if(pocket&&j<0){
   arm.rotation.x=lerp(arm.rotation.x,-.9,pocket)
   arm.rotation.z=lerp(arm.rotation.z,.16,pocket)
   elbow.rotation.x=lerp(elbow.rotation.x,-.44,pocket)
   fingers.rotation.z=1.22*pocket
  }else if(!me&&!swing&&!o.down&&elapsed<o.quietUntil&&j===1){
   const flinch=ss(o.quietUntil-elapsed,0,.32)*ss(1.32-(o.quietUntil-elapsed),0,.39)
   elbow.rotation.x=lerp(elbow.rotation.x,-1.93,flinch)
   arm.rotation.x=lerp(arm.rotation.x,-.31,flinch)
   arm.rotation.z=lerp(arm.rotation.z,-.24,flinch)
  }
  if(strike&&!leg){
   goal.copy(aim)
   const lateral=j*(.139*bell(t,.085,.269,.432)-.081*ss(t,.43,.59))
   goal.x+=C(root.rotation.y)*lateral;goal.z-=S(root.rotation.y)*lateral
   knuckles(torso,arm,elbow,hand,goal,j,t,strike)
   fingers.rotation.z=-j*2.236
  }
  if(club&&club.visible&&(!me||j===-1)){
   // Only the practising employee uses both hands on the grip.
   goal.set(0,me?playerGrip:j*.052,0).applyQuaternion(club.quaternion).add(club.position)
   root.localToWorld(goal)
   const high=driving&&swing.style==='overhead'?bell(swing.t,0,.26,.505):0
   palm(o,l,goal,1,me?.84+.52*high:.57,me?-.69+.4*high:-.86)
   // Roll the wrist into the grip as the club crosses the body. Bound the
   // roll when the shaft is parallel to the forearm to avoid a 180° flip.
   a.copy(up).applyQuaternion(club.quaternion).applyQuaternion(root.quaternion)
    .applyQuaternion(elbow.getWorldQuaternion(q1).invert())
   const twist=Math.atan2(a.x,max(.45,a.z))
   hand.rotation.y=me?(l.clubRoll=damp(l.clubRoll??twist,twist,36,dt)):twist
   fingers.rotation.z=-j*2.06
  }else if(driving&&me&&j===1){
   // The empty hand measures the distance, then pulls clear of the arc.
   const phase=swing.t,reach=ss(phase,0,.166)*(1-ss(phase,.64,.913))
   const sweep=ss(phase,.169,.602)
   if(swing.style==='overhead')goal.set(.28+.11*sweep,.412-.265*sweep,.402-.546*sweep)
   else if(swing.style==='outward')goal.set(.371-.134*sweep,.324+.124*sweep,-.24+.611*sweep)
   else goal.set(.22+.147*sweep,.481-.214*sweep,.392-.638*sweep)
   goal.x+=.134*S(PI*sweep)
   pole.set(.69,-.85,-1.21)
   bend(arm,elbow,goal,pole,.31,.345,-1,reach)
   fingers.rotation.z=lerp(fingers.rotation.z,-.35-.62*sweep,reach)
   hand.rotation.y=reach*.33
  }else if(o.role&&!o.count&&((alarm&&(!loaded||j===1))||seat)){
   goal.set(j*(.15+.08*alarm),(.68+.64*alarm)+(seat?0:.22),.29)
   root.localToWorld(goal)
   palm(o,l,goal,seat||alarm,.65,-1)
   fingers.rotation.z=-j*.24
  }else if(seat&&!me){
   const tap=elapsed*11+o.i*1.7+j*2.1
   goal.set(j*(.149+.027*S(tap*.15)),.862+.012*S(tap),.586+.02*C(tap*.23))
   root.localToWorld(goal)
   palm(o,l,goal,seat,.45,-1)
   fingers.rotation.z=-j*(.27+.14*S(tap))
  }else if(frame&&(item.bulky||j===-1)){
   gripPoint(frame,j,goal)
   palm(o,l,goal,frame.amount,heavy?.93:.74,-.62)
   // Roll the wrist around its long axis so fingers curl into the prop.
   const dir=heavy?frame.dir:item.label==='머그컵'?-1:1
   a.set(dir,0,0).applyQuaternion(frame.quaternion).applyQuaternion(elbow.getWorldQuaternion(q1).invert())
   hand.rotation.y=clamp(Math.atan2(-a.z,max(.34,a.x)),-1.08,1.08)*frame.amount
   fingers.rotation.z=-j*(.17+1.53*frame.amount)
   if(throwing)l.releaseRoll=hand.rotation.y
  }else if(finish&&(finish.item.bulky||j===-1)){
   // Follow the actual release pose before the elbows drop back to rest.
   const back=ss(tail,0,.177),drive=ss(toss,.31,.459)
   gripPoint(finish,j,goal)
   goal.y-=drive*.154
   goal.addScaledVector(a.copy(forward).applyQuaternion(root.quaternion),.129*drive)
   palm(o,l,goal,back,finish.item.bulky?.93:.74,-.62)
   hand.rotation.y=(l.releaseRoll||0)*back
   fingers.rotation.z=-j*(.17+1.53*ss(tail,.133,.231))
  }
  l.curl?.()
 }
 if(down&&!o.tumble)knockdown(o,1.65-down)
 o.floor.position.set(o.pos.x,.009,o.pos.z)
 }
}

function knockdown(o,t){
 const {body,torso,head,limbs}=o
 const roll=o.i%2?1:-1
 const drop=ss(t,0,.417),curl=ss(t,.858,1.287),rise=ss(t,1.134,1.65)
 const thump=bell(t,.404,.478,.6),brace=bell(t,.861,1.123,1.492)
 const blend=ss(t,0,.166)*(1-ss(t,1.34,1.65))
 body.position.y=lerp(body.position.y,.887+.097*bell(t,0,.164,.299)-.731*drop+.041*thump+.745*rise,blend)
 body.position.x=lerp(body.position.x,.086*roll*brace,blend)
 body.position.z=lerp(body.position.z,.072*brace,blend)
 body.rotation.set(0,lerp(body.rotation.y,roll*.189*brace,blend),lerp(body.rotation.z,.091*roll*brace,blend))
 torso.rotation.x=lerp(torso.rotation.x,-.508-1.034*ss(t,.065,.39)+.12*thump+2.124*curl-.59*rise,blend)
 torso.rotation.y=lerp(torso.rotation.y,roll*(.282*brace+.079*drop),blend)
 torso.rotation.z=lerp(torso.rotation.z,.097*roll*brace,blend)
 head.rotation.set(lerp(head.rotation.x,.227+.18*thump,blend),lerp(head.rotation.y,.133*roll,blend),lerp(head.rotation.z,.118*roll,blend))
 for(const l of limbs){
  const {j,thigh,knee,shoe}=l
  const trail=j===roll
  const kick=bell(t,.074,trail?.302:.392,trail?.568:.716)
  const gather=ss(t,trail?.894:1.003,trail?1.286:1.412)
  const z=lerp((trail?.745:.795)*ss(t,.009,.44),trail?-.064:.215,gather)
  const y=.063+kick*(trail?.241:.391)+.103*bell(t,1.025,1.197,1.36)
  support(thigh,knee,shoe,body,lerp(j*.116,j*(.187+.071*drop),blend),y,z*blend,j*.222,-1.187*drop*(1-gather),1,drop*(1-gather))
  const fold=ss(t,.811,1.34)
  goal.set(j*(.428+.228*bell(t,.01,.292,.558)-.15*fold),
   lerp(1.408,.094,ss(t,.181,.519))+.842*rise+(trail?0:.648*fold*(1-rise)),
   lerp(.183,-.181,drop)+.264*fold+(trail?0:.339*fold*(1-rise)))
  o.root.localToWorld(goal)
  palm(o,l,goal,blend,.75,-.1)
  l.fingers.rotation.z=-j*.18
  l.curl?.()
 }
}
