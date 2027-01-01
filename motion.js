import {runningChain,runningFoot} from './running-punch.js'
import {flyingSidePose} from './flying-side.js'
import {driveHeel,resetShoulders,clavicle,spotStrike,cover,arcHook,kickChain,hookChain,clubChain,carryChain,jumpChain,brakeStride,takeWeight,braceHit} from './kinetics.js'
import {pace,runTorso,runArms,recovery,manner} from './stride.js'
import {bearing,officeArm} from './bearing.js'
import {Vector3 as V,Quaternion as Q,MathUtils} from 'three'
import {timing,knuckles,support,bend} from './combat.js'
import {kickHeight,compression} from './npc-kick.js'
import {golfFrame,clubHand} from './golf.js'
import {clubPhase} from './club-combat.js'
import {contactPoint,soleY,soleZ,kneeZ,palmLength,palmPad} from './contact.js'
const {sin:S,cos:C,PI,abs,min,max,hypot}=Math
const {damp,clamp,smoothstep:ss,lerp}=MathUtils
const right=new V(1,0,0),up=new V(0,1,0),forward=new V(0,0,1)
const local=new V(),pole=new V(),goal=new V(),aim=new V(),a=new V(),b=new V()
const q1=new Q(),q2=new Q(),wrist=new Q(),relative=new Q()
const bell=(t,start,peak,end)=>ss(t,start,peak)*(1-ss(t,peak,end))
const kneeFlex=2.184
const bentKnee=new V(0,-.432-kneeZ*S(kneeFlex),kneeZ*C(kneeFlex))

export function carryFrame(o,item){
 if(o.drinkFrame?.item===item)return o.drinkFrame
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
  const facing=a.copy(right).applyQuaternion(rot).dot(b.set(C(bearing),0,-S(bearing)))
  f=o.haul={item,origin:item.start,start:start.clone(),rot:rot.clone(),position:new V(),quaternion:new Q(),grip:new V(),dir:facing<0?-1:1,sideOn:1-abs(facing)}
 }
 const monitor=item.kind==='monitor',chair=item.kind==='chair',laptop=item.kind==='laptop',s=item.size||1
 const wind=bell(t,.005,.146,.282),drive=ss(t,.139,.355)
 const pick=ss(reach,.21,.522),raise=ss(reach,.374,.73)
 const arc=bell(t,.136,.231,.357)
 const root=o.root
 const mid=clamp(.561+f.start.y*.5+(item.kind==='pot'?.15:0),.7,1.24)
 let pitch
 if(chair||laptop){
  // Lead with the hands in front of the face until the rim clears the
  // forehead. Lay the chair sideways, carrying it by the arm pads. Keep
  // the laptop deck level and its open screen clear of the head.
  const reverse=chair&&f.dir<0
  const high=ss(raise,reverse?.818:laptop?.642:.51,1),send=ss(t,.132,.329)
  const up=chair?2.12:1.955,base=chair?.635:.519
  const y=lerp(mid,up,raise)+.013*abs(walk)-.041*wind+.04*arc
    -(chair?.643:.504)*ss(t,chair?.211:.217,.357)
  const z=lerp(base,chair?.106:.042,high)+.085*S(PI*raise)
    -(chair?.226:.224)*wind+(chair?1.015*ss(t,.156,.361):.744*send)
  a.set(0,y,z)
  pitch=chair?-PI*.5*ss(raise,reverse?.45:.245,reverse?.996:.796)-.134*wind+.986*ss(t,.184,.365):
   -.088*raise-.166*wind+.492*drive
 }else{
  const height=monitor?1.968:1.148+s*.22,depth=monitor?-.025:.354+s*.125
  const y=height+.013*abs(walk)-(monitor?.487*ss(t,.188,.348):.21*drive)-(monitor?.048:.07)*wind+(monitor?.039:.084)*arc
  const z=depth+(monitor?1.079*ss(t,.132,.349):.302*drive)-(monitor?.251:.111)*wind
  pitch=(monitor?-1.465-.147*wind+.765*drive:-.09*wind+.32*drive)*raise
  a.set(0,lerp(mid,y,raise),lerp(.465,z,raise)+(monitor?.192:0)*S(PI*raise))
 }
 // Offset the heavy implement with the support leg. The hands accelerate
 // past the head after the pelvis has already started the forward drive.
 const furniture=chair||monitor
 const haul=furniture?bell(t,.009,chair?.156:.14,.292):0
 const sweep=furniture?ss(t,chair?.174:.145,.336):0
 a.x+=walk*.02-.041*wind+.031*drive-(chair?.083:.104)*haul+.03*sweep
 f.toss=t
 root.localToWorld(a)
 f.position.lerpVectors(f.start,a,pick)
 q1.copy(root.quaternion)
 if(furniture)q1.multiply(q2.setFromAxisAngle(up,-.226*haul+.218*sweep))
 q1.multiply(q2.setFromAxisAngle(right,pitch))
 if(f.dir<0)q1.multiply(q2.setFromAxisAngle(up,PI))
 q1.multiply(q2.setFromAxisAngle(forward,.02*walk+.043*wind))
 f.quaternion.slerpQuaternions(f.rot,q1,furniture?ss(reach,.112,.28):pick)
 if(monitor)f.grip.set(.395,.049,0)
 else if(chair)f.grip.set(.279,.116,-.12*f.dir)
 else if(laptop)f.grip.set(.238,0,.013*f.dir)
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
   start:item.start.clone(),rot:item.rot?.clone()||new Q(),dir:1}
 }
 const mug=item.kind==='coffee'||item.coffee||item.label==='머그컵',book=item.diary||item.label==='책'||item.label==='다이어리'
 f.grip.set(mug?.093:book?-.088:-.14,-.002,mug?0:.063)
 f.toss=t
 if(item.cosmetic)f.grip.set(-.018,0,.012)
 const wind=bell(t,.008,.164,.312),drive=ss(t,.178,.345),sway=walk*.024
 const pick=ss(reach,.221,.5)
 f.amount=ss(reach,.021,.218);f.clamp=ss(reach,.185,.29)
 q1.copy(o.root.quaternion).multiply(q2.setFromAxisAngle(right,(mug?-.05:-.24)-wind*.77+drive*.59))
 if(mug)q1.multiply(q2.setFromAxisAngle(up,PI))
 q1.multiply(q2.setFromAxisAngle(forward,.071+sway-.18*wind))
 f.quaternion.slerpQuaternions(f.rot,q1,pick)
 // Lead with the elbow. The wrist describes an arc over the shoulder
 // rather than cutting through it when the hand starts moving forward.
 const high=bell(t,.118,.226,.36)
 handPoint.set(-.255-.288*wind+.182*drive,
  1.065+.505*wind+.52*drive+.377*high-.025*walk,
  .394-.731*wind+.621*drive)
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
   // Retain elbow travel as a heavy load passes the crown. A hard
   // extension limit straightens an elbow and snaps it back on release.
   if(!f.item.bulky){
    // The light throw straightens rapidly. A hard stop at maximum reach
    // snaps the elbow into extension; ease it into a shallow bend instead.
    if(d>.601){
     const end=.601+.05*Math.tanh((d-.601)/.05)
     f.position.addScaledVector(delta,end/d-1)
    }
   }else if(d>.569){
    const end=.569+.069*Math.tanh((d-.569)/.069)
    f.position.addScaledVector(delta,end/d-1);solved=false
   }
  }
  if(solved)break
 }
 f.position.lerp(shift,1-f.clamp)
}

function palm(o,limb,pt,weight,sideSpread=1,under=-1,lead=0,soft=0){
 const {arm,elbow,j}=limb
 o.torso.worldToLocal(local.copy(pt))
 if(soft){
  const d=local.distanceTo(arm.position)
  if(d>.558)local.lerp(arm.position,soft*(1-(.558+.075*Math.tanh((d-.558)/.075))/d))
 }
 pole.set(j*sideSpread,under+.49*lead,-.41+.89*lead)
 bend(arm,elbow,local,pole,.31,.29+palmLength,-1,weight)
}

// An uneven load shifts over the rear instep before the ribs unwind.
// Keep the head on the target while each shoulder travels on its own arc.
function furnitureChain(o,f,reach,t,dip){
 const chair=f.item.kind==='chair'
 const {body,torso,head}=o
 const hoist=bell(reach,.23,.479,.736)
 const squat=bell(reach,.026,.243,.486)
 const coil=bell(t,0,chair?.145:.128,.265)
 const turn=bell(t,chair?.181:.163,chair?.321:.298,.508)
 const brake=bell(t,.292,.382,.54)
 const settle=bell(reach,.572,.712,.78)
 const hips=-.092*squat+.067*hoist-.088*coil+.073*turn
 const chest=.14*squat-.112*hoist-(chair?.148:.215)*coil+(chair?.161:.241)*turn+.064*brake
 // Make room for the near edge of a sideways display or backrest.
 // Sit back into the knees while the hands bring its far side around.
 if(squat){
  const d=hypot(f.start.x-o.pos.x,f.start.z-o.pos.z)
  const close=chair?1-ss(d,.55,.8):1-ss(d,.692,.989)
  const room=squat*f.sideOn*(.28+.72*close)
  body.position.z-=.079*room
  torso.rotation.x-=(chair?.057:.276)*room
 }
 body.position.x+=-.021*dip+.017*hoist-.031*coil+.014*turn
 body.position.y-=(chair?.019:.012)*settle+.012*brake
 body.rotation.y+=hips
 torso.rotation.y+=chest
 torso.rotation.z+=.052*coil-.055*turn+.026*hoist
 head.rotation.y-=.84*(hips+chest)
 head.rotation.z+=.033*turn-.046*coil
 head.rotation.x+=.129*dip-.063*hoist-.093*brake
 for(const l of o.limbs){
  const forward=l.arm.position.z,up=l.arm.position.y-(l.socketRest||l.arm.position).y
  const lead=l.j>0
  const pull=bell(t,.032,lead?.148:.162,.247)
  const push=bell(t,.177,lead?.268:.299,.436)
  clavicle(l,up+.018*hoist+.012*pull-.011*brake+l.j*(.008*dip-.009*turn),
   forward+.015*dip-.012*hoist-.019*pull+(lead?.019:.037)*push)
 }
}

// Solve from shoulder to palm, including the flexed wrist. The forearm
// and palm form two segments. Undo their offset at the elbow so the
// two grips remain fixed to the same rigid object even during wrist roll.
function furnitureHand(o,l,f,weight,reach,t,follow){
 const {arm,elbow,hand,fingers,j}=l
 const chair=f.item.kind==='chair'
 const grasp=ss(reach,.103,.26)
 const lift=bell(reach,.202,.475,.731)
 const brace=bell(t,.012,chair?.174:.146,.284)
 const snap=bell(t,.224,chair?.346:.327,.474)
 const open=ss(t,.291,.381)
 const flex=weight*(-.081*grasp-.179*lift-(chair?.211:.284)*brace+(chair?.318:.39)*snap)
 const down=.29+palmLength*C(flex),inset=palmLength*S(flex)
 const spread=(chair?.77:.91)+.19*lift+.17*brace-.21*snap+.16*open
 const close=ss(reach,.347,.695)
 pole.set(j*spread,-.87+.62*close-.47*snap,.026-.44*lift+.31*brace-.49*snap)
 pole.applyQuaternion(q1.identity().slerp(q2.copy(o.body.quaternion).multiply(o.torso.quaternion).invert(),ss(reach,.385,.698)))
 o.torso.worldToLocal(local.copy(goal))
 const d=local.distanceTo(arm.position)
 const soften=max(1-f.clamp,follow)
 if(d>.558&&soften)local.lerp(arm.position,soften*(1-(.558+.075*Math.tanh((d-.558)/.075))/d))
 bend(arm,elbow,local,pole,.31,hypot(down,inset),-1,weight)
 elbow.rotation.x-=Math.atan2(inset,down)*weight
 hand.rotation.x=flex
 a.set(f.dir,0,0).applyQuaternion(f.quaternion).applyQuaternion(elbow.getWorldQuaternion(q1).invert())
 const align=Math.atan2(-a.z,max(.49,a.x))
 hand.rotation.y=weight*(.69*align+j*(.179*grasp+.124*lift+.117*brace-.144*snap-.175*open))
 fingers.rotation.z=-j*(.17+(chair?1.61:1.28)*grasp*(1-open))
}

// The ceramic rim pivots around the moving lips. In the working frame the
// handle points to the actor's right (-X); the model itself faces +X.
function holdCup(o,item,limb,amount,raise,sip){
 const {head,torso}=o,{arm,elbow,hand,fingers}=limb
 const f=o.drinkFrame??={position:new V(),quaternion:new Q()}
 f.item=item
 torso.getWorldQuaternion(f.quaternion)
 head.getWorldQuaternion(q1)
 f.quaternion.slerp(q1,raise)
 f.quaternion.multiply(q2.setFromAxisAngle(right,-.095*raise-.38*sip))
 torso.localToWorld(f.position.set(-.154,.212,.402))
 head.localToWorld(goal.set(0,.08,.115))
 goal.sub(a.set(0,.079,-.065).applyQuaternion(f.quaternion))
 f.position.lerp(goal,raise)
 // Arc away from the chest, then close the last few centimetres to the lips.
 f.position.add(b.set(-.028,0,.092).applyQuaternion(f.quaternion).multiplyScalar(S(PI*raise)))
 // Raise the knuckles with the forearm. Pivot about the gripping fingers
 // so the wrist does not fold sideways as the elbow moves below the chin.
 wrist.copy(f.quaternion).multiply(q1.setFromAxisAngle(right,-PI*.5-.736*raise))
 goal.set(-.129,.008,0).applyQuaternion(f.quaternion).add(f.position)
 goal.add(a.set(0,.076,0).applyQuaternion(wrist))
 torso.worldToLocal(goal)
 pole.set(-.34-.36*raise,-1,-.18)
 bend(arm,elbow,goal,pole,.31,.29,-1,amount)
 elbow.getWorldQuaternion(relative).invert()
 hand.quaternion.slerp(relative.multiply(wrist),amount)
 fingers.rotation.z=lerp(fingers.rotation.z,1.62,amount)
 f.quaternion.multiply(q2.setFromAxisAngle(up,PI))
 if(amount<1){
  f.position.lerp(o.haul.position,1-amount)
  f.quaternion.slerp(o.haul.quaternion,1-amount)
  // The palm and mug use distinct drinking and throwing pivots. During
  // their hand-off keep the ceramic handle pinned to the finger joints.
  if(o.haul.toss>0){
   limb.hand.localToWorld(f.position.set(0,-.076,0))
   f.position.sub(a.set(.129,.008,0).applyQuaternion(f.quaternion))
  }
 }
}

// Open the palm as the elbow rises, sweep diagonally across the crown
// and pull the hand away before returning to guard. Offset the wrist by
// the actual palm thickness so contact is measured on the skin.
function rearStrike(o,l,t){
 const {arm,elbow,hand,fingers,j}=l
 const reach=ss(t,.008,.224)*(1-ss(t,.591,.895))
 const load=bell(t,0,.192,.43),follow=bell(t,.43,.627,.925)
 const arc=S(1.57*clamp((t-.43)*5.6,-1,1))
 const across=-j*(.227*arc-.198*load+.041*follow)
 const back=.16*arc*arc+.138*load+.055*follow
 goal.set(across,-.109*arc+.24*load-.04*follow,-back)
 goal.applyQuaternion(o.root.quaternion).add(aim)
 wrist.copy(o.root.quaternion)
  .multiply(q1.setFromAxisAngle(right,-.907-.175*load+.188*follow))
  .multiply(q1.setFromAxisAngle(up,-j*(.296+.432*load+.392*follow)))
  .multiply(q1.setFromAxisAngle(forward,j*1.267))
  .multiply(q1.setFromAxisAngle(right,-PI/2))
 goal.sub(a.set(-j*palmPad,-palmLength,0).applyQuaternion(wrist))
 o.torso.worldToLocal(goal)
 // Leave a small bend even at maximum backswing. A hard reach limit
 // otherwise locks the elbow and then releases it on the next frame.
 const distance=goal.distanceTo(arm.position)
 if(distance>.47){
  const room=.47+.112*Math.tanh((distance-.47)/.112)
  const exact=ss(t,.307,.43)*(1-ss(t,.43,.571))
  goal.lerp(arm.position,(1-exact)*(1-room/distance))
 }
 pole.set(j*.937,-.689+.744*load,-.517)
 bend(arm,elbow,goal,pole,.31,.29,-1,reach)
 elbow.getWorldQuaternion(relative).invert()
 hand.quaternion.slerp(relative.multiply(wrist),reach)
 fingers.rotation.z=lerp(fingers.rotation.z,-j*(.123+.22*follow),reach)
}

export function createPose({p,dist,state}){
 return function pose(o,dt){
 const {seated,seating=0,rise,crouch,air,guarded,elapsed,look,tilt,seatX,holding,reachTime,throwTime}=state()
 const {root,body,head,torso,limbs}=o,me=o===p
 resetShoulders(o)
 const swing=o.swing?.book||o.swing?.dive||o.swing?.flyingSide?null:o.swing
 const item=me?holding:o.holding,reach=.78-((me?reachTime:o.reachTime)||0)
 const tail=(me?throwTime:o.throwTime)||0,throwing=tail>0,toss=throwing?.54-tail:0
 const heavy=!!item?.bulky
 const cup=(item?.kind==='coffee'||item?.coffee===true)&&!heavy&&!o.down&&!swing&&o.hp>0
 const drink=cup&&!throwing&&Number.isFinite(o.drinkPhase)?clamp(o.drinkPhase,0,1):0
 const raise=ss(drink,.035,.403)*(1-ss(drink,.684,.987))
 const sipTilt=ss(drink,.405,.581)*(1-ss(drink,.603,.688))
 if(!cup)o.drinkFrame=null
 if(!throwing&&!item)o.haul=null
 const finish=throwing&&!item?o.haul:null
 const windThrow=bell(toss,0,.16,.29),launch=bell(toss,.145,.33,.54)
 const seat=me?(seated?ss(1-seating,.07,.95):ss(rise,.52,.92)):clamp(o.seatBlend||0,0,1),standing=me&&rise
 o.squat=damp(o.squat||0,me&&crouch?1:0,16,dt)
 const squat=o.squat<.001?0:o.squat,down=o.down||0
 const loaded=item||throwing
 const club=!loaded&&o.club,driving=club&&swing?.type==='골프채'
 const spin=swing?.type==='되돌려차기',raw=driving?0:swing?.t||0,hitAt=swing?.contact||(spin?.58:.43)
 const t=raw<hitAt?.43*raw/hitAt:.43+.57*(raw-hitAt)/(1-hitAt),knee=swing?.type==='니킥',leg=swing?.leg,side=swing?.side??-1,fly=swing?.type==='날아차기'
 const hook=swing&&!leg&&!driving&&!swing.rear&&!club
 const counter=swing?.counter
 const rush=hook&&me&&swing.running&&swing.type?.endsWith('훅')
 const grounded=hook||leg&&!club&&(knee||swing.type==='발차기')
 const leap=!me&&fly&&swing.airborne
 const height=leap?kickHeight(raw):0
 // Extending an existing jump for an air attack must not pop the hips
 // back to takeoff height. Blend the offset out before the strike.
 let lift=me?max(0,air*(.72-air)*4.75):max(0,height)
 let landing=0
 if(me){
  if(air>0)o.kickLanding=fly||spin?side:(o.prevAir?o.kickLanding:0)
  if(air>0&&o.prevAir>0&&air>o.prevAir)o.offset=(o.lastLift||0)-lift
  if(o.prevAir>0&&!air)o.land=o.roll?0:.214+min(dt,o.prevAir)
  // Arrive with soft knees. Waiting until contact to bend an almost
  // straight leg would produce an abrupt angular change on touchdown.
  const brace=.02/.094
  if(air){o.land=0;landing=brace*(1-ss(air,0,.102))}
  if(o.land){
   o.land=max(0,o.land-dt)
   const age=.214-o.land
   landing=lerp(brace,1,compression(age/.064,3.42*.064/.074))*(1-ss(age,.064,.214))
  }
  o.prevAir=air
  if(air>0)lift+=(o.offset||0)*(1-ss(t,0,.384))
  else o.offset=0
  o.lastLift=lift
 }
 const freeRun=(me||o.sprinter)&&!loaded&&!club&&!seat&&!standing&&!squat&&!down&&!o.roll&&!o.dodge
 // Only the free office rig gets the individual gait. Scripted jobs,
 // startled witnesses and combat retain their authored contacts.
 const civilian=!me&&o.hp>0&&!o.role&&!o.street&&!o.golf&&!o.count&&!o.swing&&(!o.hit||seat)&&
  !(elapsed<o.coverUntil)&&!o.guardImpact&&!(o.block>.01)&&!down&&!o.flight&&!loaded&&!club&&!o.witness&&!o.flee&&!o.riseAt&&!o.grabbing&&!o.caseRig
 const personal=civilian?manner(o):null
 const style=personal&&!seat?personal:null
 const w=pace(o,dt,freeRun&&!swing&&!air&&!(o.hit>0)&&!guarded,style)
 const coast=w.stop?w.stop.stride*(1-ss(w.stop.age,.018,.252)):0
 const gait=max(o.stride||0,coast)*(1-ss(down,0,.12))*(1-ss(lift,0,.29))
 const walk=gait*C(w.phase+.394*w.run)
 const bob=gait*(.5-.5*C(2*w.phase+.68*w.run-.94*w.fast))
 const running=me&&(o.sprinting||o.moving&&w.run>.58)
 // Feet initiate the turn, hips lead shoulders, fist arrives at t=.43.
 // Retract before the combo handoff at .72 so the next hook starts in guard.
 const effort=timing(t)*(1-ss(t,.518,leg?.818:.734))
 const wind=bell(t,0,leg?.164:.144,.332)*(counter&&hook?.26:1),follow=bell(t,.407,.521,.716)
 const hip=ss(t,leg?.117:.089,.361)*(1-ss(t,.46,leg?.86:hook?.72:.758))
 const turn=bell(t,.067,.372,.723),chamber=leg?bell(t,.014,.229,.438):0
 const transfer=down?1-ss(1.65-down,0,.167):0
 // Absorb a clean blow in stages. The cheek turns first, the ribs follow,
 // then the knees flex to catch the weight. A block instead gives way at
 // the forearms. All motion is local to the skeleton, including recovery.
 const blocked=!!o.guardedHit&&o.hit>0
 // A caught strike first compresses the forearms, then the ribs and
 // finally the legs. The longer recovery survives the short hit pause.
 // A counter drives out of that compression instead of resetting to idle.
 const braceTime=1-clamp(o.guardImpact||0,0,1)
 const yieldWeight=braceTime<1&&!loaded&&!seat&&!down&&!lift&&!o.roll&&!o.dodge?
  (counter?1-ss(t,0,.31):o.swing?0:1):0
 const force=yieldWeight*(o.guardHeavy?1.38:1)
 const hands=force*(bell(braceTime,0,.135,.586)-.132*bell(braceTime,.49,.684,.908))
 const ribs=force*bell(braceTime,.043,.243,.793)
 const hips=force*bell(braceTime,.092,.384,1)
 const response=down||!(o.hit>0)||blocked&&braceTime<1?1:clamp(1-o.hit/(blocked?.12:.34),0,1)
 const recoil=o.react==='왼훅'?-1:1
 const receiving=o.guardSide||recoil
 const bodyBlow=o.react==='발차기'||o.react==='니킥'
 const catching=o.hit>0&&!blocked&&!seat&&!swing&&!o.swing&&!club&&!loaded&&!down&&o.hp>0&&
  !o.roll&&!o.dodge&&!squat&&!standing&&!air&&(bodyBlow||o.react==='오른훅'||o.react==='왼훅')
 const flinch=o.react==='뒤통수'&&o.hit>0&&seat>0
 const absorb=blocked?bell(response,0,.29,.97):0
 const r=down?(o.launchReaction||0)*transfer:bell(response,0,.305,1)*(blocked?.31:1)
 const snap=blocked?.095*absorb:down?r:bell(response,0,.182,.819)-.106*bell(response,.63,.817,1)
 const sink=down?r:bell(response,.065,.435,1)*(blocked?.39:bodyBlow?1.38:1)
 const twist=flinch?.19:(bodyBlow?.31:1)*recoil
 const frame=heavy?load(o,item,reach,toss,walk):item?handheld(o,item,reach,toss,walk):null
 const dip=(item||throwing)?bell(reach,0,.237,.61):0
 const depth=item?clamp((1.23-(item.start?.y??1)+(item.kind==='pot'?.33*(item.size||1):0))*.95,.12,1):0
 const fling=o.flight,stagger=down?(o.launchStagger||0)*transfer:fling?ss(fling.range,.68,2.3)*bell(fling.t/fling.duration,0,.284,1):0
 if(!down){o.launchStagger=stagger;o.launchReaction=r}
 // A colleague addressing the player leans in, one hand gesturing.
 // Keep the gesture separate from attack poses and their contact timing.
 const duelist=!me&&o.boss&&o.boss!=='ridge'
 const defending=duelist&&elapsed<o.coverUntil&&!o.swing
 const waiting=!defending&&!o.director&&!seat&&!club&&!me&&!o.security&&!o.count&&!o.hit&&!swing&&!down&&!loaded&&!o.moving
 o.atEase=damp(o.atEase??(waiting?1:0),waiting?1:0,13,dt)
 // Ease the civilian lean out during a strike's wind-up. The contact
 // solver then sees its usual neutral target at impact.
 // Finish the action on the planted feet, then recover the habitual
 // stance. A newly visible civilian can start in their normal posture.
 w.settle=style?min(.42,(w.settle??.42)+dt):0
 const ready=ss(w.settle,.025,.42)
 const idleWeight=personal&&p.swing?.target===o?1-ss(p.swing.t,0,.26):1
 const ease=style?ready*idleWeight:0
 const strolling=ease*gait*(1-w.run)
 const resting=ease*(1-gait)
 const talk=style?(w.talk=damp(w.talk||0,o.time>0?1:0,10,dt)):0
 const relax=style?resting*talk:o.atEase*(1-gait),chat=relax*(o.time>0?1:0)
 const breathe=S(1.87*elapsed+.8*o.i),beat=S(3.05*elapsed+1.3*o.i)
 const sign=style?style.lead:o.i%2===0?1:-1
 const engaged=!running&&!seat&&!standing&&(!lift||fly&&t>.765)&&!loaded&&!down&&(swing||defending||o.director&&!style||me&&guarded||o.count&&dist(o)<2.3&&!(elapsed<o.quietUntil)||me&&elapsed<(p.combatUntil||0))
 const guard=!running&&(me?guarded&&!p.swing:duelist?defending:o.count>0&&!(elapsed<o.quietUntil||elapsed<o.openUntil)&&!swing&&!o.security&&o.cd>.42)&&!loaded&&!seat&&!down
 o.block=damp(o.block||0,guard?1:0,running?28:duelist?26:18,dt)
 o.stance=damp(o.stance||0,engaged?(lift?ss(t,.765,.975):1):0,running?28:13,dt)
 const sprint=swing?.running?bell(t,0,.43,hook?.759:.925):0
 const strikeGuard=leg?ss(t,0,.28)*(1-ss(t,.49,.89)):ss(t,0,.293)*(1-ss(t,.41,.73))
 const stance=max(o.stance,running?strikeGuard:effort,wind*.66,club&&o.practice?.82:0),base=stance*(1-gait*.83)
 const weight=spin?0:leg?-side*(.95*hip+.21*effort+.49*chamber):side*(wind*.76-hip*.65)
 const wave=base*S(elapsed*4.6+o.i)
 const contact=ss(t,.12,.43)*(1-ss(t,.51,.8))
 if(swing&&!driving){
  // Follow a moving target only up to impact. The hand must not follow
  // the other fighter's head as they recoil or fall through a window.
  // Once the sole has connected the leg retracts in the moving hip frame.
  // A locked world-space point would yank the foot behind a running jump.
  if(grounded&&raw>hitAt&&swing.follow)root.localToWorld(aim.copy(swing.follow))
  else if(fly&&raw>hitAt&&swing.sole)root.localToWorld(aim.copy(swing.sole))
  else if(raw>hitAt&&swing.impact)aim.copy(swing.impact)
  else{
   contactPoint(o,swing,aim)
   if(raw===hitAt){
    swing.impact=aim.clone()
    if(fly)swing.sole=root.worldToLocal(aim.clone())
    else if(grounded)swing.follow=root.worldToLocal(aim.clone())
   }
  }
 }
 const dash=w.fast*gait*(1-effort)*(1-ss(lift,0,.39))
 // Fade the stride overlay before a strike, when the contact solvers take over.
 const free=swing?1-ss(swing.t,0,.245)*(1-ss(swing.t,.77,1)):1
 const flow=freeRun?
  gait*(w.run*.34+w.fast*.66)*free*(1-ss(lift,0,.15)):0
 const brace=heavy||finish?.item.bulky
 const pitch=throwing&&!brace
 const gather=pitch?bell(toss,0,.112,.241):0
 const strideOut=pitch?ss(toss,.098,.23)*(1-ss(toss,.403,.54)):0
 const leadElbow=pitch?bell(toss,.053,.197,.372):0
 const pushOff=pitch?bell(toss,.119,.272,.54):0
 const loadThrow=brace?bell(toss,0,.129,.288):0
 const carried=brace&&(frame||finish)?.item.kind
 const furniture=carried==='chair'||carried==='monitor'
 const loadMass=carried==='chair'?1:carried==='monitor'?.86:carried==='pot'?.74:.65
 const heave=brace?bell(toss,.086,.254,.488):0
 const cast=brace?bell(toss,.152,.316,.51):0
 const catchLoad=brace?bell(toss,.28,.379,.537):0
 body.position.set(.022*gait*S(w.phase)+.081*weight+.015*wave+.039*windThrow-.053*launch,
  .903-.284*squat-.355*seat-(.056+.056*w.run)*gait+(.041+.069*w.run)*bob+.004*S(elapsed*3+o.i)+lift
   -base*(.055+.023*wind+.008*wave)-.055*sink-.244*dip*depth+.112*stagger-.074*loadThrow-.034*launch-.094*landing,
  (knee?.033:leap?.107:leg?-.007:.065)*hip-.039*wind-.054*sink+.101*dip+.071*launch-.059*windThrow+.053*dash)
 if(leap)body.position.y+=min(0,height)
 body.position.x-=.026*sink*twist
 body.rotation.set(0,-walk*.092-side*(leg?.18:.28)*hip+side*.154*wind,.029*gait*S(w.phase)-.059*weight,'XYZ')
 torso.rotation.set(.35*squat+(me?.153:.064)*seat+(bodyBlow?.51:-.21)*r+(leg?(knee?-.07:-.32):.124)*effort+(.052+.145*w.run)*gait,
  -side*((leg?.21:.481)*effort-.31*wind+.075*follow)+walk*.15,-.102*side*effort,'XYZ')
 torso.rotation.y+=.11*base+.326*r*twist
 torso.rotation.z+=.157*r*twist
 torso.rotation.x+=.116*base+.024*wave+(.546+.572*depth)*dip-.124*windThrow+.359*launch-.397*stagger+.119*dash+.139*landing
 head.rotation.set((bodyBlow?.127:-.284)*snap+.095*absorb+.07*effort+.082*base-.17*dip,
  .697*snap*twist-torso.rotation.y*.54-body.rotation.y*.49*turn,.221*snap*twist,'XYZ')
 head.rotation.x-=.205*dash+.082*landing
 // Raise the forearms above the idle boxing pose and tuck the chin.
 // Back off the lead shoulder and yield through the knees under a block.
 const highGuard=(me||duelist)&&!loaded&&!down&&!seat&&!lift&&!running?
  max(o.block*(counter?1-ss(t,0,.25):swing?0:1),yieldWeight*(1-ss(braceTime,.17,.78))):0
 if(highGuard){
  body.position.y-=highGuard*(.046+.027*absorb)
  body.position.z-=highGuard*(.018+.048*absorb)
  torso.rotation.x+=highGuard*(.126-.08*absorb)
  torso.rotation.y+=highGuard*.139
  head.rotation.x+=highGuard*.082
  head.rotation.y-=highGuard*.126
 }
 if(force){
  body.position.z-=.051*hips
  body.position.y-=.033*hips
  body.position.x-=.012*receiving*hips
  body.rotation.y+=receiving*.044*hips
  torso.rotation.x-=.091*ribs
  torso.rotation.y+=receiving*.075*ribs
  torso.rotation.z+=receiving*.039*ribs
  head.rotation.x+=.081*ribs
  head.rotation.y-=receiving*(.053*ribs+.033*hips)
  for(const l of limbs){
   const give=l.j===receiving?1:.52
   clavicle(l,.014*hands*give,-.034*ribs*give)
  }
 }
 if(landing&&o.kickLanding&&!o.swing?.dive){
  // Catch on the non-striking side. The chest keeps travelling while
  // the hips sink back, then both settle over the planted feet.
  body.position.x-=o.kickLanding*.061*landing
  body.position.z-=.054*landing
  body.position.y-=.054*landing
  body.rotation.z+=o.kickLanding*.092*landing
  torso.rotation.x+=.173*landing
  head.rotation.x-=.081*landing
 }
 if(flinch){
  // The head dips first, followed by the upper body. The seat supports
  // the hips while the forearms remain braced against the desk.
  body.position.y+=.055*sink
  body.position.z+=.054*sink
  torso.rotation.x+=.636*r
  head.rotation.x+=.688*snap
  head.rotation.y+=.247*bell(response,.225,.604,1)
 }
 if(swing?.rear){
  const load=bell(t,0,.169,.423),sweep=bell(t,.246,.492,.833)
  torso.rotation.y+=side*(.21*load+.177*sweep)
  torso.rotation.x+=.106*sweep-.053*load
  head.rotation.x+=.158*sweep
 }
 if(style)bearing(o,w,style,elapsed,resting,strolling,talk)
 if(flow>0)runTorso(o,w,flow)
 if(catching)takeWeight(o,response,recoil,bodyBlow)
 if(driving)clubChain(o,clubPhase(swing.t,o.club,swing.style),swing.style)
 else if(hook&&!rush)hookChain(o,t,side,aim)
 else if(grounded&&leg)kickChain(o,t,side,knee)
 else if(fly&&me&&!club)jumpChain(o,t,side)
 else if((frame||finish)&&!cup&&!seat&&!down)carryChain(o,frame||finish,reach,toss,walk,dip,depth,pitch?1-ss(toss,0,.11):1)
 else if(me&&!swing&&!o.swing&&!club&&!loaded&&!lift&&!down&&!o.roll&&!o.dodge&&!seat&&(flow||w.lean>.001))brakeStride(o,w,flow)
 body.rotation.y-=.158*windThrow-.193*launch
 if(relax>.001){
  body.position.x+=sign*relax*(.028+.009*breathe)
  torso.rotation.z-=sign*.053*relax
  torso.rotation.y+=relax*(.083*sign+.018*breathe)
  torso.rotation.x+=chat*(.052+.016*breathe)
  head.rotation.y+=relax*(.19*S(.86*elapsed+o.i)-sign*.064)
  head.rotation.x+=chat*(.076+.049*beat)+relax*.026*S(.62*elapsed+o.i)
  head.rotation.z+=sign*.036*breathe*relax
 }
 if(me){
  const weight=(1-effort)*(1-raise)
  torso.rotation.y+=look*.245*weight
  if(rise){torso.rotation.x+=.4*S(PI*min(1,(1-rise)/.53));torso.rotation.y+=Math.sign(seatX)*.47*S(PI*rise);body.position.y+=.023*abs(S(4*PI*rise))}
  head.rotation.y+=look*.65*weight
  head.rotation.x+=tilt*.8*weight-.047*seat
 }
 if(raise>0){
  torso.rotation.x+=.033*raise-.068*sipTilt
  torso.rotation.y+=.069*raise
  head.rotation.y-=.112*raise
  head.rotation.x+=.061*raise-.208*sipTilt
  head.rotation.z+=.032*raise
 }
 if(brace&&throwing){
  // Load over the back foot, then drive up through the pelvis. Let the
  // ribs catch up just before release and the front knee brake the cast.
  const rear=bell(toss,.004,.119,.271)
  const press=ss(toss,.163,.317)*(1-ss(toss,.403,.54))
  body.position.x+=loadMass*(-.083*rear+.066*heave+.072*press)
  body.position.y+=loadMass*(.023*heave-.036*catchLoad)
  body.position.z+=loadMass*(.056*heave+.05*catchLoad)
  body.rotation.y+=loadMass*(-.076*rear+.124*heave-.072*catchLoad)
  torso.rotation.y+=loadMass*(-.125*loadThrow+.093*cast-.073*heave)
  torso.rotation.x+=loadMass*(-.069*loadThrow+.118*catchLoad)
  torso.rotation.z+=loadMass*(.06*loadThrow-.091*cast)
  head.rotation.y+=loadMass*(.154*loadThrow-.223*cast)
  head.rotation.x-=loadMass*(.146*cast+.082*catchLoad)
 }
 if(pitch){
  // Balance over the rear leg, then land on the opposite foot. The hips
  // unwind before the chest while the eyes stay on the release line.
  body.position.x+=-.133*windThrow+.138*launch
  body.position.y-=.025*gather+.051*strideOut
  body.position.z+=.068*pushOff
  body.rotation.y+=-.235*gather+.229*pushOff
  torso.rotation.y+=-.466*windThrow+.55*launch
  torso.rotation.x+=.174*bell(toss,.244,.388,.54)
  torso.rotation.z+=.119*windThrow-.211*launch
  head.rotation.y+=.593*windThrow-.686*launch
  head.rotation.x-=.27*launch
 }
 if(knee&&swing.target&&contact){
  // A flexed knee can only travel a fixed radius. Shift the pelvis towards
  // or away from the contact while the standing foot stays planted.
  root.worldToLocal(goal.copy(aim))
  a.set(side*.108,0,0).applyQuaternion(body.quaternion).add(body.position)
  goal.sub(a)
  const distance=goal.length()
  if(distance>.01)body.position.addScaledVector(goal,contact*clamp(distance-bentKnee.length(),-.07,.07)/distance)
 }
 // Drive the arm opposite the leading knee during a jump, even before
 // the attack button is pressed. Ease that pose out through the chamber.
 const jumping=me&&!loaded&&!club&&!down&&air>0&&(!swing||fly||spin)?
  ss(lift,0,.394)*(1-ss(t,0,.23)):0
 if(jumping){
  torso.rotation.x+=.116*jumping
  torso.rotation.y-=.163*jumping
  head.rotation.x-=.083*jumping
  head.rotation.y+=.147*jumping
 }
 const rotate=spin?ss(raw,0,.29)*(1-ss(raw,.694,1)):0
 if(spin){
  // The head spots the target before the shoulders; the pelvis trails
  // through take-off, the heel whips round, then the leg folds to land.
  const pivot=raw<hitAt?.5*(raw/hitAt)**1.44:.5+.5*(1-((1-raw)/(1-hitAt))**1.17)
  const lean=bell(raw,.235,hitAt,.875)
  const gather=bell(raw,0,.141,.324),catchHip=bell(raw,.638,.827,1)
  const yaw=-side*(2*PI*pivot-.357*gather+.124*catchHip)
  body.rotation.set(.965*lean,yaw,.085*side*rotate,'YXZ')
  body.position.x+=side*(.075*lean-.059*catchHip)
  body.position.z+=.036*lean-.034*gather
  body.rotation.z+=side*(.095*gather-.138*catchHip)
  torso.rotation.set(-.291*lean,-side*(.39*rotate+.22*lean),side*.224*lean,'YXZ')
  head.rotation.set(-.285*lean,-side*(.668*rotate+.338*lean),side*.185*lean,'YXZ')
 }
 if(rush)runningChain(o,t,side,aim)
 else if(sprint){
  // Drive off the rear foot; hips travel before the upper body unwinds.
  body.position.z+=sprint*(leg?.031:.044)
  body.position.y+=sprint*(leg?.039:-.016)
  torso.rotation.x+=sprint*(leg?.093:.024-.182*gait)
  torso.rotation.z-=side*(leg?.115:.04)*sprint
  torso.rotation.y-=side*(leg?.176:.074)*sprint
  head.rotation.x-=sprint*.108
 }
 if(leap){
  // The employee's approach includes a floor push and a shorter
  // airborne phase. Follow that clock through the one-foot landing.
  const push=bell(raw,0,.095,.27),open=bell(raw,.161,.353,.614)
  const brake=bell(raw,.539,.701,.927),sink=bell(raw,.758,.836,1)
  body.position.x-=side*(.041*push+.054*brake+.031*sink)
  body.position.z+=.029*open-.043*sink
  body.rotation.y+=side*(.13*push-.201*open+.11*brake)
  body.rotation.z+=side*(.08*open-.079*sink)
  torso.rotation.y+=side*(.174*bell(raw,.215,.438,.673)-.112*brake)
  torso.rotation.x+=.117*push-.09*open+.159*sink
  head.rotation.x-=.098*sink
 }
 if(fly&&me){
  // Load through the knee, whip the hip forward and counter-rotate the
  // shoulders as the leg opens. Keep the eyes level until the feet return.
  const coil=bell(t,.014,.198,.389),drive=bell(t,.15,.449,.789)
  const recoil=bell(t,.471,.702,.95)
  const catchStep=bell(t,.678,.863,1)
  body.position.x+=side*(.061*coil+.068*drive)
  body.position.z+=.058*coil+.027*drive-.042*recoil+.021*catchStep
  body.rotation.y+=side*(.195*coil-.206*drive+.082*recoil)
  body.rotation.z+=side*(.105*coil+.088*drive)
  torso.rotation.x+=.161*coil-.248*drive+.176*recoil+.139*catchStep
  torso.rotation.y+=side*(.431*drive-.148*coil)
  torso.rotation.z+=side*(.079*drive-.057*recoil)
  head.rotation.x+=.276*drive-.109*recoil-.092*catchStep
  head.rotation.y-=side*(.107*drive+.068*coil)
 }
 if(fly&&contact){
  // Drive the hip just far enough for the ball of the shoe to meet a
  // lower chest, including a seated person turned away from the player.
  // A rigid leg cannot compensate for a high jump by stretching.
  root.worldToLocal(goal.copy(aim))
  q1.setFromAxisAngle(up,side*.122).multiply(q2.setFromAxisAngle(right,-1.41))
  goal.sub(a.set(0,soleY,soleZ).applyQuaternion(q1))
  goal.sub(a.set(side*.108,0,0).applyQuaternion(body.quaternion).add(body.position))
  const d=goal.length()
  if(d>.835)body.position.addScaledVector(goal,contact*min(d-.835,.218)/d)
 }
 const sip=me&&!cup&&item?.label==='머그컵'&&o.sip>0?.94-o.sip:0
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
 if(dip&&item?.kind==='chair'){
  // When the backrest is closest, squat rather than putting the face
  // through the back of the chair to reach the near ends of the pads.
  const squat=dip*(frame.dir<0?1:.28)
  torso.rotation.x-=.576*squat
  body.position.z-=.103*squat
  body.position.y-=.108*squat
 }
 if(furniture&&!down&&!seat)furnitureChain(o,frame||finish,reach,toss,dip)
 if(frame)fit(o,frame)
 if(!me&&seat){
  torso.rotation.x+=.122*seat+.34*S(PI*seat)
  if(personal&&idleWeight){
   // A seated target can also turn away. Fade the individual lean and
   // glance before contact so the palm never has to snap around the neck.
   const idle=seat*idleWeight
   const glance=ss(S(elapsed*.93+personal.phase),.65,1)
   torso.rotation.x+=idle*(personal.lean+.014*S(personal.breath*elapsed+personal.phase))
   torso.rotation.y+=idle*personal.tilt*.61
   head.rotation.y+=idle*personal.lead*.19*glance
   head.rotation.x+=idle*(.042*glance-personal.lean*.73)
  }
  head.rotation.x+=seat*(.043+.067*S(elapsed*1.2+o.i))
  head.rotation.y+=seat*.115*S(elapsed+o.i)
 }
 const alarm=o.role&&!o.count&&o.startled>elapsed?ss(o.startled-elapsed,0,.42)*ss(3.1-o.startled+elapsed,0,.17):0
 torso.rotation.x-=alarm*.22
 head.rotation.x-=alarm*.11
 if(grounded)spotStrike(o,t,side,leg)
 if(club)golfFrame(o,swing?.t||0,elapsed,walk,leg,seat,stagger,me)
 o.expression(elapsed,driving?timing(swing.t):effort,max(r,snap,ss(down,0,.27)),o.time>0&&o.hp>0&&o.msg?o.msg:false,o.speechLevel)
 for(const l of limbs){
  const {shoe,j,arm,elbow,hand,fingers,thigh,knee:shin}=l
  const active=j===side,strike=active&&!leg&&!swing?.rear?ss(t,.131,.43)*(1-ss(t,.432,.751)):active?effort:0
  thigh.rotation.set(-seat*1.53,0,j*.022);shin.rotation.set(seat*1.53,0,0)
  shoe.rotation.set(0,0,0)
  const phase=((w.phase+(j>0?0:PI))%(2*PI))/(2*PI)
  const plant=.504-.209*w.run-.087*w.fast,swinging=phase>plant
  const u=swinging?(phase-plant)/(1-plant):phase/plant
  const strideLength=w.step*2*plant
  let stride=(swinging?ss(u,0,.972)-.5:.5-u)*strideLength*gait
  if(swinging&&flow>0)stride+=flow*(recovery(u,2*w.step*(1-plant))+
   (ss(u,0,1)-ss(u,0,.972))*strideLength)
  const liftOff=swinging?S(u*PI)*gait:0
  // Push off the inside edge before the hips unwind. Drop the heel
  // progressively while the hand is still on its way back to guard.
  const pushTurn=hook?(.61*bell(t,.043,.326,.719)+.075*bell(t,.26,.465,.638)):turn*.51
  const heelTurn=knee?turn:ss(t,.055,.342)*(1-ss(t,.489,.829))
  const pivot=(leg?(!active?heelTurn:0):active?pushTurn:0)*(1-gait)*(fly||spin?0:1)
  const returning=resting&&w.settle<.42
  const reset=returning?(j>0?ss(w.settle,.025,.21):ss(w.settle,.22,.42)):1
  const planted=returning?(1-gait)*reset:resting
  const angle=j*(.061+.133*base+(style?(style.angle-.061)*(planted+.52*strolling):0))
  const clubTurn=driving&&swing.style!=='overhead'?(swing.style==='outward'?-1:1)*
   bell(swing.t,.157,.531,.901)*(1-gait):0
  let toe=angle+(leg?j:-j)*(knee?.29:leg?.797:.52)*pivot+clubTurn*(clubTurn*j<0?.237:.062)
  // Pivot about the planted forefoot as the rear hip comes around.
  let x=j*(.116+.072*base+.04*squat+.035*dip)+w.dx*stride+.152*(S(angle)-S(toe))
  let z=j*(.145*base+.057*squat)+w.dz*stride+.152*(C(angle)-C(toe))
  if(style){
   // Fixed rest offsets are independent of the breathing cycle. During
   // a pivot, each foot takes its own short step to the next heading.
   x+=j*((style.width-.116)*planted-.018*strolling)
   z+=j*style.stagger*planted
  }
  // Sprint with the feet below the centre of mass. On the way back the
  // ankle swings out past its opposite calf before the next touchdown.
  if(flow>0)x+=j*flow*((swinging?.044*bell(u,0,.316,.913):0)-.036)
  if(swinging)z+=w.dz*dash*(1-flow)*(.114*bell(u,.38,.79,1)-.081*bell(u,0,.21,.4))
  let footPitch=(swinging?.235*(1-ss(u,0,.24))+.54*bell(u,0,.26,.769)-.12*ss(u,.67,.95):.235*ss(u,.659,1)-.12*(1-ss(u,0,.174)))*gait
  footPitch+=swinging?(.415*w.run+.176*w.fast)*bell(u,0,.275,.745)*gait:0
  // Roll off the ball of the foot before the knee folds into recovery.
  const push=swinging?1-ss(u,0,.27):ss(u,.538,1)
  if(strolling)footPitch*=1-.39*strolling*(1-w.length)
  footPitch+=.187*flow*push
  footPitch+=(leg?.071:.224)*pivot
  const heelLift=footPitch>0?(.203-.019*flow)*S(footPitch):-.076*S(footPitch)
  const plantStrike=sprint*(leg&&!active?1:leg?0:.78)
  let y=lerp(.061+liftOff*(.074+.193*w.run+.116*w.fast-.063*flow)+heelLift,.063,plantStrike)
  if(returning)y+=.032*(1-gait)*S(PI*reset)
  if(strolling)y-=.039*strolling*liftOff*(1-w.length)
  if(resting&&abs(w.pivot)>.03){
   // Four footfalls per half turn. Counter the root yaw exactly while
   // planted, then arc the foot around to its next heading in the air.
   const step=(w.turnPhase+(j<0?0:PI))%(2*PI)
   const amount=resting*ss(abs(w.pivot),.03,.72)
   const swivel=(.5*PI-step+2*PI*ss(step,PI,2*PI))*.25*amount*Math.sign(w.pivot)
   const across=x*C(swivel)+z*S(swivel)
   z=z*C(swivel)-x*S(swivel)
   x=across
   toe+=swivel
   y+=.056*amount*max(0,-S(step))
  }
  if(swinging&&flow>0)y+=flow*(.047*bell(u,0,.269,.636)-.008*bell(u,.635,.838,1))
  // Solve the base stance in the same moving frame as the pelvis. A
  // ground-level target would force both knees straight as soon as the
  // feet leave the floor, just before the chamber pose folds them again.
  y+=lift
  // Briefly take weight off the back heel as the hips drive the throw.
  // Keep the toe planted about 20 cm in front of the ankle.
  if(pitch&&j>0){
   x+=.037*strideOut-.081*gather
   y+=.259*gather+.066*bell(toss,.403,.473,.54)
   z+=.147*gather+.337*strideOut
   footPitch+=.381*gather
  }
  if(throwing&&brace&&j>0){
   // Step only while the lead foot is airborne. Keep the tread planted
   // through release, then take a small recovery step under the hips.
   const step=ss(toss,.044,.205)*(1-ss(toss,.402,.536))
   const raise=bell(toss,.03,.12,.214)+.82*bell(toss,.393,.458,.54)
   x+=.033*step*loadMass
   z+=.179*step*loadMass
   y+=.083*raise*loadMass
   footPitch+=.12*raise*loadMass
  }
  if(throwing&&j<0){
   // Pivot around the ball of the rear foot, including tread thickness.
   // Rotating around the ankle alone slides the sole during the push.
   const roll=brace?.295*heave+.112*cast:.507*pushOff
   const swivel=brace?.245*heave:.315*pushOff
   const radius=.19*C(roll)-.061*S(roll)
   x+=.19*S(toe)-radius*S(toe+swivel)
   z+=.19*C(toe)-radius*C(toe+swivel)
   y+=.061*(C(roll)-1)+.19*S(roll)
   footPitch+=roll
   toe+=swivel
  }
  z=lerp(z,active?(hook?-.137:-.262):hook?.093:.041,plantStrike)
  footPitch*=1-plantStrike
  if(active&&hook&&plantStrike){
   const drive=.266*plantStrike
   footPitch+=drive
   y+=.196*S(drive)
   z+=.196*(1-C(drive))
  }
  if(!pitch&&!swinging&&gait>.63&&!hook&&!leg&&!seat&&!squat&&!standing&&!down&&o.moving){
   if(!l.plant){
    l.plant=new V(x,0,z)
    root.localToWorld(l.plant)
   }
   root.worldToLocal(a.copy(l.plant))
   if(hypot(a.x-x,a.z-z)<.167){x=a.x;z=a.z}
   else {l.plant.set(x,0,z);root.localToWorld(l.plant)}
  }else l.plant=null
  if(style&&o.moving){
   const last=l.officeStep??={}
   last.x=x;last.z=z;last.y=y;last.pitch=footPitch;last.toe=toe;last.support=!swinging
  }else if(style&&w.brake<.32&&l.officeStep){
   // Keep the supporting foot in place until the other has landed.
   // An unweighted shoe can now take a short step into its resting offset.
   const last=l.officeStep,age=w.brake
   const u=last.support?ss(age,.144,.31):ss(age,0,.147)
   x=lerp(last.x,j*style.width,u)
   z=lerp(last.z,j*style.stagger,u)
   y=lerp(last.y,.061,u)+.031*S(PI*u)
   toe=lerp(last.toe,j*style.angle,u)
   footPitch=lerp(last.pitch,0,u)
  }
  if(push>0&&flow>0){
   const roll=max(0,footPitch)
   z+=flow*(.184*(1-C(roll))+.054*S(roll))*ss(roll,0,.16)*(swinging?1-ss(u,.002,.192):1)
  }
  // Hold the weight-bearing sole, then roll it inward with a short
  // settling step. The airborne foot comes down first to take the load.
  if(w.stop&&l.lastStep){
   const last=l.lastStep,age=w.stop.age
   const lift=last.planted?.036*bell(age,.128,.173,.248):0
   const settle=last.planted?ss(age,.128,.248):ss(age,0,last.leading?.122:.161)
   x=lerp(last.x,j*.116,settle)
   z=lerp(last.z,0,settle)
   y=lerp(last.y,.061,settle)+lift
   footPitch=last.pitch*(1-settle)
   const rest=l.stopStep??={}
   rest.x=x;rest.y=y;rest.z=z;rest.pitch=footPitch
  }else if(w.lastRun){
   if(w.restart&&l.stopStep){
    const q=ss(w.restart,0,.088),rest=l.stopStep
    x=lerp(x,rest.x,q);z=lerp(z,rest.z,q)
    y=lerp(y,rest.y,q);footPitch=lerp(footPitch,rest.pitch,q)
    l.plant=null
   }
   const last=l.lastStep??={}
   last.x=x;last.z=z;last.y=y;last.pitch=footPitch
   last.planted=!swinging&&y<.133;last.leading=phase>.68
  }
  if(grounded&&!seat&&!down&&!squat&&(leg?!active:active)){
   // Roll over the ball, including the offset down to the tread. The
   // heel turns about that point as the hips unwind, then settles back.
   const roll=pivot*(leg?(knee?.117:.224):.374),hold=1-gait
   const radius=.19*C(roll)-.061*S(roll)
   x+=hold*(.038*S(angle)- (radius-.152)*S(toe))
   z+=hold*(.038*C(angle)- (radius-.152)*C(toe))
   footPitch=lerp(footPitch,roll,hold)
   y=lerp(y,.061*C(roll)+.19*S(roll),hold)
  }
  if((me||o.ceo||o.staffWeapon)&&club&&!leg&&!seat&&!down&&!o.roll&&!o.dodge){
   // Keep the lead sole fixed, using the forefoot as the trailing pivot.
   const ready=(1-gait)*(1-ss(lift,0,.1))
   const reverse=swing?.style==='outward',over=swing?.style==='overhead'
   const lead=j===(reverse?-1:1)
   const full=driving&&!over&&['golf','bat'].includes(o.club?.userData?.kind)
   const phase=driving?clubPhase(swing.t,o.club,swing.style):0
   const turn=driving?ss(phase,.242,.514)*(1-ss(phase,full?.78:.687,full?.992:.977)):0
   const press=ready*turn*(lead?0:over?.51:1)
   const load=full&&driving?ss(phase,.008,.181)*(1-ss(phase,.225,.432)):0
   // Trail foot opens before the hip crosses; keep the ball of each
   // foot on its original footprint during both turns.
   const twist=press*(reverse?-1:1)*(full?.67:.43)+ready*(reverse?-1:1)*(lead?0:-.114*load)
   const pivot=.196,initial=j*.205,angle=initial+twist
   toe=lerp(toe,angle,ready)
   x=lerp(x,j*.186+pivot*(S(initial)-S(angle)),ready)
   z=lerp(z,j*.092+pivot*(C(initial)-C(angle)),ready)
   const roll=(full?.337:.294)*press
   footPitch+=roll
   y+=pivot*S(roll)
   z+=pivot*(1-C(roll))
  }
  if(catching&&!me){
   // Split the retreat into two steps. The back foot catches the body
   // as the other toe trails, then the trailing knee bends to recover.
   const catchSide=j===recoil
   const reach=bell(response,0,.429,.975)
   const step=catchSide?bell(response,.018,.259,.464):bell(response,.362,.648,.982)
   const toeOff=catchSide?0:bell(response,.094,.349,.596)
   x+=j*(catchSide?.054:.026)*step
   z+=(catchSide?-.136:.189)*reach
   footPitch+=.272*toeOff-.143*step
   y+=(catchSide?.142:.106)*step+.052*toeOff
  }
  if(rush)runningFoot(o,l,t,active,x,y,z,toe,footPitch)
  else if(seat&&!me){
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
   const load=ss(t,0,.232)*(1-(fly?ss(t,.546,leap?.864:.921):ss(t,grounded&&!knee?.656:.62,.976)))
   const flying=fly&&me
   const fire=grounded&&!knee?ss(t,.127,.37)*(1-ss(t,.478,.745)):
    spin?ss(raw,.24,.515)*(1-ss(raw,.646,.873)):
    flying?ss(t,.219,.43)*(1-ss(t,.466,.724)):ss(t,.172,.43)*(1-ss(t,.46,.742))
   // Chamber first. Apply the extension once in the foot solver; doing
   // it in both spaces bends and straightens the same knee twice.
   // Load just outside the kicking hip and open the ankle on recovery.
   // Stagger the knee, heel and foot peaks to avoid a rigid fold.
   const chamberLift=leap?.844*bell(raw,.086,.246,.433)+.61*bell(raw,.46,.634,.845):flying?bell(t,.03,.223,.47)+.67*bell(t,.464,.676,.909):
    grounded&&!knee?.83*bell(t,.015,.219,.445)+.94*bell(t,.469,.65,.901):0
   const retract=flying?bell(t,.506,.731,.924):grounded&&!knee?bell(t,.471,.655,.904):0
   q1.setFromAxisAngle(right,spin?-.854-.418*bell(raw,.026,.22,.462):knee?-1.59:-1.462-.651*chamberLift)
    .multiply(q2.setFromAxisAngle(forward,j*(spin?.33:.17+.118*chamberLift)))
   thigh.quaternion.slerp(q1,load)
   shin.quaternion.slerp(q1.setFromAxisAngle(right,knee?2.42:1.945+.224*chamberLift+(grounded?.228:.105)*retract),load)
   shoe.quaternion.slerp(q1.setFromAxisAngle(right,spin?-.391+.329*bell(raw,.629,.804,.952):.137+.197*chamberLift-.483*retract),load)
   if(fire>0){
    root.worldToLocal(goal.copy(aim))
    if(knee){
     // Rise through the target. A held knee otherwise parks just below
     // the chest before contact, then returns down the same path.
     goal.y+=(t-.43)*1.27*bell(t,.174,.43,.612)
     local.copy(goal).sub(body.position).applyQuaternion(q1.copy(body.quaternion).invert()).sub(thigh.position)
     q1.setFromUnitVectors(a.copy(bentKnee).normalize(),local.normalize())
     thigh.quaternion.slerp(q1,fire);shin.rotation.x=lerp(shin.rotation.x,kneeFlex,fire)
    }else{
     if(grounded){
      // Do not hold the foot on a moving target. Drive the sole through
      // the jacket, then pull the heel back under the knee before landing.
      const past=t-.43
      const reach=past<0?1.52*past:1.52*past*(1-ss(t,.447,.521))-.416*ss(t,.483,.692)
      goal.z+=reach
      goal.y+=.41*reach-.17*ss(abs(past),.046,.257)
      goal.x+=j*.112*ss(abs(past),0,.226)
     }else if(spin){
      // Continue the arc across the target instead of parking the heel.
      const sweep=j*clamp((hitAt-raw)*8.62,-1.41,1.41)
      const radius=clamp(goal.z,.61,.89)
      goal.x+=radius*S(sweep);goal.z+=radius*(C(sweep)-1)
     }
     // Lead with a relaxed ankle, dorsiflex into contact and release
     // again while the knee is already folding back.
     const flex=.251*bell(t,.154,.294,.43)+.29*bell(t,.45,.606,.739)
     if(spin){
      const yaw=PI+j*(.166+clamp((hitAt-raw)*6.3,-1.13,1.13))
      pole.set(.65*S(yaw),-1.347,1.792)
      driveHeel(l,body,goal,pole,-.332+flex,fire)
     }else{
      const pitch=(fly?-1.41:-1.286)+flex,yaw=j*.122
      q1.setFromAxisAngle(up,yaw).multiply(q2.setFromAxisAngle(right,pitch))
      goal.sub(a.set(0,soleY,soleZ).applyQuaternion(q1))
      support(thigh,shin,shoe,body,goal.x,goal.y,goal.z,yaw,pitch,fire,1)
     }
    }
   }
  }else if(fly){
   // The rear leg folds under the pelvis after take-off, then extends to
   // meet the floor before the trailing knee takes the landing load.
   const fold=leap?ss(raw,.154,.354)*(1-ss(raw,.564,.758)):
    ss(t,.08,.342)*(1-ss(t,.558,.89))
   const counter=leap?0:bell(t,.071,.411,.794)
   thigh.rotation.x=lerp(thigh.rotation.x,-.83+.425*counter,fold)
   thigh.rotation.z+=j*(.269*counter-(leap?0:.085*bell(t,.549,.73,.904)))
   shin.rotation.x=lerp(shin.rotation.x,1.97+.209*counter,fold)
   shoe.rotation.x=lerp(shoe.rotation.x,.418-.264*counter+(leap?0:.168*bell(t,.411,.632,.812)),fold)
  }
  if(spin&&!active){
   thigh.quaternion.slerp(q1.setFromAxisAngle(right,-1.352).multiply(q2.setFromAxisAngle(forward,j*.13)),rotate)
   shin.rotation.x=lerp(shin.rotation.x,1.842+.524*bell(raw,.143,.493,.795),rotate)
   shoe.quaternion.slerp(q1.setFromAxisAngle(right,.414),rotate)
  }
  if(leg&&(fly||spin)&&me&&raw>.76){
   // Reach for the floor with the ball of the rear foot first. The
   // kicking heel stays tucked clear until the last part of descent.
   // A short kick can finish well before the jump. Keep the existing
   // airborne pose in that case so the legs never straighten midair.
   const extraAir=air-(swing.duration??.66)*(1-raw)
   const reach=ss(raw,active?.851:.76,active?.994:.953)*(1-ss(extraAir,.012,.067))
   const roll=(active?.169:.293)*(1-ss(raw,.931,1))
   // Limit the extra reach to keep the knee slightly bent while the
   // descending hips close the final gap to the ground.
   const height=.061*C(roll)+.19*S(roll)+lift-(active?0:.052*lift/(lift+.12))
   support(thigh,shin,shoe,body,x,height,z,toe,roll,reach)
  }
  // Recover the hand up beside the ribs while the opposite knee drives
  // forward. Open the elbow gently on the backswing.
  const pump=j*walk*(.411+.311*w.run+.431*w.fast)*w.dz
  const crossing=j*w.dx*gait
  arm.rotation.set(-.397*seat+pump-.145+gait*(.127+.115*w.run)+.015*dash,
   -j*dash*(.16-.128*pump),j*(.106+.397*lift+.052*dash)+.308*crossing*walk,'YXZ')
  elbow.rotation.set(-.197-seat*1.238-gait*(.217+.849*w.run)-dash*(.22-.309*pump),0,0)
  hand.rotation.set(0,0,0);fingers.rotation.z=-j*(.188+.745*dash)
  if(flow>0)runArms(l,w,flow)
  if(style)officeArm(l,w,style,elapsed,ease*(1-w.armFlow),ease*w.armFlow*(1-w.run),pump,talk)
  if(relax>.001){
   if(j===sign){
    const wave=ss(.21+.32*breathe+.47*chat,0,1)
    const gesturing=chat>.01
    const tuck=o.i%3===0?.79:.19
    const emphasis=gesturing?.68+.32*wave:tuck
    goal.set(j*(.236+.074*beat*emphasis),.038+(.28+.052*beat)*emphasis,.123+(.21+.039*breathe)*emphasis)
    pole.set(j*.48,-1,-.37)
    bend(arm,elbow,goal,pole,.31,.341,-1,relax*emphasis)
    hand.rotation.y-=j*relax*emphasis*.85
    fingers.rotation.z-=j*relax*(.32+.09*breathe)
   }else{
    elbow.rotation.x-=relax*(.147+.08*breathe)
    arm.rotation.x+=relax*.12
    fingers.rotation.z-=j*relax*.39
   }
  }
  if(me&&seat>0&&!loaded&&!down){
   // Reach across the desktop in seat space. Keep wrists level as the
   // torso breathes, then release them before the pelvis leaves the chair.
   const armWeight=ss(seat,.42,1)
   const mouse=j<0
   const tap=S(elapsed*7.6)*S(elapsed*3.1)*.003
   goal.set(seatX+(mouse?.343:-.109),mouse?.863:.852+tap,o.pos.z-(mouse?.600:.615))
   torso.worldToLocal(goal)
   pole.set(.36*j,-1,-.18)
   bend(arm,elbow,goal,pole,.31,.29,-1,armWeight)
   elbow.getWorldQuaternion(relative).invert()
   wrist.copy(root.quaternion).multiply(q1.setFromAxisAngle(right,-PI*.5))
    .multiply(q2.setFromAxisAngle(up,-j*PI*.5))
   hand.quaternion.slerp(relative.multiply(wrist),armWeight)
   fingers.rotation.z=-j*(mouse?.24:.29+tap*24)*seat
  }
  if((o.block>.01||stance>.01||highGuard)&&!loaded){
   const v=max(o.block,stance*.94,highGuard)
   goal.set(j*(.145+.027*wind),.514+.124*max(highGuard,o.block)+.04*j,.28+.043*j)
   if(highGuard){
    goal.y+=(.079-.022*j)*highGuard
    goal.x-=j*.028*highGuard
    goal.z-=(.044-.009*j)*highGuard
   }
   if(absorb){
    const give=absorb*(j===recoil?1:.56)
    goal.z-=.072*give
    goal.y+=.032*give
    goal.x-=j*.023*give
   }
   if(hands){
    const give=hands*(j===receiving?1:.51)
    goal.z-=.053*give
    goal.y+=(o.guardHeavy?-.014:.021)*give
    goal.x+=j*.012*give
    hand.rotation.y-=j*.109*give
   }
   if(!leg&&active){goal.z-=.078*wind;goal.x+=j*.104*wind}
   if(hook){
    // Catch the returning arm high and close to the jaw; relax into the
    // usual stance after a single punch, stay ready through a combo link.
    const catchHand=bell(t,.491,.605,.724)
    goal.y+=(active?.146:.095)*catchHand
    goal.z+=.052*catchHand
   }
   if(!active){goal.y+=.074*effort;goal.z-=.07*effort;goal.x-=j*.028*effort}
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
  if(grounded&&leg&&!knee&&!club&&!loaded){
   // The hip opens against a wide, asymmetric arm counter-swing.
   // Relax the fists on the return instead of holding the same guard pose.
   const draw=bell(t,.005,.204,.405)
   const release=ss(t,.20,.445)*(1-ss(t,.56,.85))
   const balance=ss(t,.018,.21)*(1-ss(t,.65,.96))
   if(active){
    q1.setFromAxisAngle(up,-j*(.26+.11*draw))
     .multiply(q2.setFromAxisAngle(right,.19+.90*draw+.97*release))
     .multiply(q2.setFromAxisAngle(forward,j*(.22+.20*draw+.34*release)))
    arm.quaternion.slerp(q1,balance)
    elbow.quaternion.slerp(q2.setFromAxisAngle(right,-.94+.36*release),balance)
   }else{
    goal.set(j*(.29+.09*draw-.09*release),.41+.12*release,.25-.19*draw+.12*release)
    pole.set(j*.81,-.82,-.26)
    bend(arm,elbow,goal,pole,.31,.29,-1,balance)
   }
   fingers.rotation.z=lerp(fingers.rotation.z,-j*(1.12+.4*release),balance)
  }
  if(jumping){
   q1.setFromAxisAngle(right,j===1?-.942:.437).multiply(q2.setFromAxisAngle(forward,j*.324))
   arm.quaternion.slerp(q1,jumping)
   elbow.quaternion.slerp(q2.setFromAxisAngle(right,j===1?-1.451:-1.176),jumping)
   fingers.rotation.z=lerp(fingers.rotation.z,-j*.951,jumping)
  }
  if(fly&&me&&!club){
   // The opposite forearm guards the chest. The kicking-side elbow swings
   // through a longer arc, first leading the knee then braking the twist.
   const pump=bell(t,.012,.166,.397)
   const open=ss(t,.153,.459)*(1-ss(t,.52,.878))
   const amount=ss(t,.017,.217)*(1-ss(t,.608,.94))
   if(active){
    q1.setFromAxisAngle(up,-j*(.17+.087*open)).multiply(q2.setFromAxisAngle(right,-.56-.41*pump+2.25*open))
    q1.multiply(q2.setFromAxisAngle(forward,j*(.22+.40*open)))
    arm.quaternion.slerp(q1,amount)
    elbow.quaternion.slerp(q2.setFromAxisAngle(right,-1.64+.986*open),amount)
    hand.rotation.z-=j*.135*open
   }else{
    goal.set(j*(.30-.166*open),.416+.185*open,.38-.108*open)
    pole.set(j*(.438+.371*open),-1,-.199)
    bend(arm,elbow,goal,pole,.31,.346,-1,amount)
   }
   fingers.rotation.z=lerp(fingers.rotation.z,-j*(1.695-.432*open),amount)
  }
  if(spin){
   const windArms=bell(raw,.04,.207,hitAt)
   const wrapArms=bell(raw,hitAt-.12,hitAt+.04,.859)
   const spread=j===side?.68+.21*wrapArms:.49+.16*windArms
   q1.setFromAxisAngle(forward,j*spread).multiply(q2.setFromAxisAngle(right,j===side?.35+.38*windArms+.25*wrapArms:-1.03+.32*windArms))
   arm.quaternion.slerp(q1,rotate)
   elbow.rotation.x=lerp(elbow.rotation.x,j===side?-.624:-1.236,rotate)
  }
  if(stagger){
   arm.rotation.z+=j*.719*stagger
   elbow.rotation.x=lerp(elbow.rotation.x,-.49,stagger)
  }
  if(!me&&!swing&&!o.down&&elapsed<o.quietUntil&&j===1){
   const flinch=ss(o.quietUntil-elapsed,0,.32)*ss(1.32-(o.quietUntil-elapsed),0,.39)
   elbow.rotation.x=lerp(elbow.rotation.x,-1.93,flinch)
   arm.rotation.x=lerp(arm.rotation.x,-.31,flinch)
   arm.rotation.z=lerp(arm.rotation.z,-.24,flinch)
  }
  if(catching)braceHit(l,response,recoil,bodyBlow)
  if(grounded&&!active)cover(o,l,t)
  else if(hook&&active)arcHook(o,l,t,aim)
  else if(swing?.rear&&active)rearStrike(o,l,t)
  else if(strike&&!leg){
   goal.copy(aim)
   const lateral=j*(.197*bell(t,.085,.269,.432)-.094*ss(t,.43,.59))
   const delay=.176*bell(t,.112,.299,.43)+.116*bell(t,.43,.598,.744)
   goal.x+=C(root.rotation.y)*lateral-S(root.rotation.y)*delay
   goal.z-=S(root.rotation.y)*lateral+C(root.rotation.y)*delay
   goal.y+=.033*bell(t,.18,.304,.429)-.032*bell(t,.43,.535,.71)
   knuckles(torso,arm,elbow,hand,goal,j,t,strike)
   fingers.rotation.z=lerp(fingers.rotation.z,-j*2.236,strike)
  }
  if(club&&club.visible){
   clubHand(o,l)
  }else if(o.role&&!o.count&&((alarm&&(!loaded||j===1))||seat)){
   goal.set(j*(.15+.08*alarm),(.68+.64*alarm)+(seat?0:.22),.29)
   root.localToWorld(goal)
   palm(o,l,goal,seat||alarm,.65,-1)
   fingers.rotation.z=-j*.24
  }else if(seat&&!me){
   const tap=elapsed*(personal?8+personal.brisk*6:11)+o.i*1.7+j*2.1
   goal.set(j*(.149+.027*S(tap*.15)),.862+.012*S(tap),.586+.02*C(tap*.23))
   root.localToWorld(goal)
   palm(o,l,goal,seat,.45,-1)
   fingers.rotation.z=-j*(.27+.14*S(tap))
  }else if(frame&&furniture){
   gripPoint(frame,j,goal)
   furnitureHand(o,l,frame,frame.amount,reach,toss,0)
  }else if(frame&&(item.bulky||j===-1)){
   gripPoint(frame,j,goal)
   palm(o,l,goal,frame.amount,heavy?.93:.74,-.62,leadElbow,1-frame.clamp)
   // Roll the wrist around its long axis so fingers curl into the prop.
   const dir=heavy?frame.dir:(cup||item.label==='머그컵')?-1:1
   a.set(dir,0,0).applyQuaternion(frame.quaternion).applyQuaternion(elbow.getWorldQuaternion(q1).invert())
   hand.rotation.y=clamp(Math.atan2(-a.z,max(.34,a.x)),-1.08,1.08)*frame.amount
   fingers.rotation.z=-j*(.17+1.53*frame.amount)
   if(cup)holdCup(o,item,l,ss(reach,.31,.64)*(1-ss(toss,0,.134)),raise,sipTilt)
   if(throwing)l.releaseRoll=hand.rotation.y
  }else if(finish&&(finish.item.bulky||j===-1)){
   // Follow the actual release pose before the elbows drop back to rest.
   const releaseAt=clamp(finish.toss??.31,.31,.344)
   const back=ss(tail,0,pitch?.177:.191),drive=ss(toss,releaseAt,.459)
   gripPoint(finish,j,goal)
   if(pitch){
    // The arm sweeps past the opposite hip as the trunk pitches forward.
    // Use the last real contact point, including any reach correction.
    const across=ss(toss,.31,.465)
    goal.lerp(root.localToWorld(a.set(.228,.953,.479)),across)
    goal.addScaledVector(b.copy(forward).applyQuaternion(root.quaternion),.077*S(PI*across))
   }else{
    // The heavy prop departs while the palms are still descending.
    // Continue the arc and let the elbows fan out to dissipate the load.
    const past=max(0,toss-releaseAt)
    const follow=past*Math.exp(-past*10)
    goal.y-=drive*.17+(carried==='pot'?1.15:4.35)*follow
    goal.addScaledVector(a.copy(forward).applyQuaternion(root.quaternion),.126*drive+1.65*follow)
    goal.addScaledVector(a.copy(right).applyQuaternion(root.quaternion),j*.085*drive)
   }
   if(furniture)furnitureHand(o,l,finish,back,reach,toss,drive)
   else{
    palm(o,l,goal,back,finish.item.bulky?.93:.74,-.62,leadElbow,drive)
    hand.rotation.y=((l.releaseRoll||0)-(pitch?.497*drive:j*.275*drive))*back
    fingers.rotation.z=-j*(.17+1.53*ss(tail,pitch?.18:.133,.231))
   }
  }
  if(pitch&&j>0){
   // Point the free hand forward, then pull the elbow into the ribs.
   const extend=bell(toss,0,.159,.312)
   goal.set(.215+.188*extend,.223+.319*extend,.256+.331*extend)
   pole.set(.69,-1,-.33)
   bend(arm,elbow,goal,pole,.31,.346,-1,ss(toss,0,.138)*ss(tail,0,.163))
  }
  l.curl?.()
 }
 if(o.swing?.flyingSide)flyingSidePose(o)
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
