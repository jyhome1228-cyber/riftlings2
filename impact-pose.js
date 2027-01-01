import {MathUtils,Vector3} from 'three'
import {support} from './combat.js'
import {windup,ground} from './agility.js'

const {smoothstep:ss}=MathUtils
const strikes=new WeakMap()

// Start from the visible pose, including an interrupted attack. Keep the
// trajectory of the centre of mass separate from the direction of the gaze.
export function catchImpact(k,angle,type,style,now){
 const yaw=k.root.rotation.y,delta=angle+Math.PI-yaw
 const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
 const desk=type==='책상'&&style==='collision'
 const surface=style==='collision'&&(type==='벽'||type==='유리')
 const projectile=type==='던지기'&&(style==='chair'||style==='monitor')
 const propCollision=(desk||surface)&&k.flight?.stroke==='projectile'
 const rush=style==='dropkick'||style==='sprintPunch'
 const rushCollision=(desk||surface)&&k.flight?.rush
 const side=desk||surface?strikes.get(k)?.side||(rushCollision&&k.impactSide)||(k.i%2?1:-1):
  style==='dropkick'?(k.i%2?1:-1):type==='골프채'?(style==='outward'?-1:1):
  projectile?(Math.abs(turn)>.04?Math.sign(turn):k.i%2?1:-1):
  type==='왼훅'?-1:type==='오른훅'?1:Math.sign(turn)||1
 const fold=style==='overhead'||type==='니킥'
 const cast=type==='메치기'||type==='내동댕이'
 const time=cast?(type==='메치기'?.127:.091):surface?.118:desk?(rushCollision?.136:k.flight?.tool?.108:k.flight?.cast?.101:.065):k.swing?.leg ? .162 : k.swing?.club ? .154 : .105
 if(surface||propCollision||rushCollision)k.impactSide=k.tumble==='spin'?k.spinSide||side:side
 if(desk)k.deskImpactSide=propCollision||rushCollision?side:0
 strikes.set(k,{now,desk,surface,cast,projectile,propCollision,rush,rushCollision,glass:type==='유리',x:k.pos.x,z:k.pos.z,kick:type==='발차기',turn,yaw,side,fold,time,base:windup(k),club:type==='골프채',head:type.endsWith('훅'),style})
}

const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))

// Stay on the original sole until the first heel takes the load. The second
// knee then comes up to keep the fighter from tipping. Use actual travelled
// distance, so contact with a wall shortens the stride without moving the root.
function regainBalance(k,r,t){
 const w=ss(t,.012,.102)*(1-ss(t,.239,.333))
 if(!w)return
 const {body,torso,head}=k,side=r.side
 const travel=Math.hypot(k.pos.x-r.x,k.pos.z-r.z)
 const distance=Math.min(1,travel/.73)
 const hit=ss(t,.012,.071)*(1-ss(t,.077,.179))
 const load=pulse(t,.069,.172,.292)
 const brace=pulse(t,.14,.23,.332)
 const finish=pulse(t,.195,.265,.34)
 const ribs=r.fold||r.kick
 const lift=ss(k.flight?.range||0,1.18,2.72)*hit
 const air=r.kick&&k.flight?.kick?pulse(t,.025,.145,.315):0
 // Let momentum pull the upper body ahead of the hips. A soft knee
 // absorbs the first step before the opposite shoulder checks the swing.
 body.position.x+=side*(.055*load-.031*finish)
 body.position.y-=.066*load+.039*brace-.026*lift-.19*air
 body.position.z-=.073*hit+.047*load-.034*brace
 body.rotation.z-=side*(.054*load-.047*finish)
 torso.rotation.x+=(ribs||r.style==='오버핸드'?.123:-.104)*hit+(ribs?.075:.218)*brace-.096*finish-.24*air
 torso.rotation.y+=side*(.117*load-.179*brace)
 torso.rotation.z-=side*(-.038*load-.065*finish)
 head.rotation.x+=.125*brace-.084*finish
 head.rotation.y-=side*.104*brace
 for(const l of k.limbs){
  const lead=l.j===side
  const rise=lead?pulse(t,.016,.099,.159):pulse(t,.145,.223,.306)
  const roll=lead?0:pulse(t,.049,.134,.205)
  // Lead heel back, toe off for the other foot. Raise the ankle for
  // tilted soles as well as lifted ones, keeping the toe out of the floor.
  const pitch=.362*roll+rise*(lead?-.242:.263)
  const y=.061+Math.sin(Math.abs(pitch))*(pitch>0?.18:.067)+
   rise*((lead?.144:.129)+.045*distance)+lift*(lead?.078:.014)+air*(lead?.223:.172)
  const x=l.j*(.176+(lead?.094:.049)*load+.036*rise)+side*.033*load
  const reach=lead?ss(t,.015,.137)*(1-ss(t,.149,.317)):1-ss(t,.112,.258)
  const z=lead?-.086-(.17+.079*distance)*reach:
   .068+Math.min(.251,travel)*reach-.131*rise
  support(l.thigh,l.knee,l.shoe,body,x,y,z,l.j*(.137+.205*load),pitch,w)
  if(lead&&!k.club&&!ribs)l.arm.rotation.x-=.26*load
  if(!lead&&!k.club&&!ribs){
   l.arm.rotation.z-=l.j*.134*load
   l.hand.rotation.z+=l.j*(.185*brace-.106*finish)
  }
 }
 body.position.y+=Math.max(0,ground(k))
}

// The edge arrests the pelvis first. Shoulder blades continue backwards,
// chin tucks on the rebound and the hands open before the desk gives way.
// The desk tumble owns height, contact with the boards and the full fall.
function catchDesk(k,r,t){
 const stop=pulse(t,0,.043,.111)
 const rebound=pulse(t,.035,.089,.159)
 const side=r.side
 k.body.position.z+=.054*stop
 k.torso.rotation.x+=(k.flight?.tool?-.421:k.flight?.cast?-.36:-.275)*stop+.138*rebound
 k.torso.rotation.z+=side*.13*stop
 k.head.rotation.x+=-.167*stop+.272*rebound
 k.head.rotation.y+=side*.177*rebound
 if(r.rushCollision){
  // The edge stops the pelvis, the shoulder rolls over the board and
  // only then does the neck rebound. Keep the less loaded palm free.
  const boots=r.rushCollision==='dropkick'
  const roll=pulse(t,.026,.107,.16)
  k.body.position.y+=(boots?.091:.058)*stop
  k.body.rotation.y+=side*(boots?.058:.108)*roll
  k.torso.rotation.y+=side*(boots?.135:.211)*roll
  k.torso.rotation.z-=side*.095*rebound
  k.head.rotation.x+=.089*rebound
 }else if(r.propCollision){
  // A tipped seat lifts the pelvis higher than a glancing screen. Let
  // the opposite shoulder roll over as the top panel splits.
  const roll=pulse(t,.025,.104,.16)
  k.body.position.y+=(k.flight.tool==='chair'?.084:.047)*stop
  k.torso.rotation.y+=side*.24*roll
  k.head.rotation.z-=side*.16*rebound
 }
 for(const l of k.limbs){
  const flinch=pulse(t,.008,l.j===side?.052:.076,.156)
  l.arm.rotation.z+=l.j*.35*flinch
  l.elbow.rotation.x-=.35*flinch
  l.hand.rotation.x+=.23*rebound
  l.fingers.rotation.z*=1-.78*flinch
 }
}

export function impactPose(k,now){
 const r=strikes.get(k)
 if(!r)return
 const t=now-r.now
 const step=!r.desk&&!k.down&&k.hp>0&&!k.guardedHit&&k.hit>0&&(r.head||r.kick||r.fold||r.club)
 if(t<0||t>=(r.desk?.16:step?.34:.21)||(!k.hit&&!k.down&&!k.flight)||k.seatBlend){
  strikes.delete(k)
  return
 }
 // Keep facing the incoming strike during the first hit frame. Carry
 // the turn through the pelvis once the torso has started recoiling.
 if(t<.21&&(r.rushCollision||r.propCollision||!r.desk&&!r.surface))k.root.rotation.y=r.yaw+r.turn*ss(t,.009,.203)
 if(r.rush||r.projectile)k.impactSide=r.side
 const from=1-ss(t,0,r.time)
 if(from>0){
  const {hip,shoulders,rotations}=r.base
  k.body.position.lerp(hip,from)
  for(const [socket,rest] of shoulders)socket.lerp(rest,from)
  for(const [node,start,previous] of rotations){
   const q=node.quaternion,sign=q.dot(previous)<0?-1:1,w=(1-from)*sign
   previous.set(sign*q.x,sign*q.y,sign*q.z,sign*q.w)
   q.set(w*q.x+from*start.x,w*q.y+from*start.y,w*q.z+from*start.z,w*q.w+from*start.w).normalize()
  }
 }
 if(r.cast){
  if(from>0)k.body.position.y+=Math.max(0,ground(k))
  return
 }
 if(r.desk){catchDesk(k,r,t);return}
 if(r.surface){
  // The shoulder blades stop first. The neck follows and the chin tucks
  // on the rebound. A glancing pane hit turns the face away from the glass.
  const slam=pulse(t,0,.047,.115),chin=pulse(t,.027,.093,.206)
  const side=k.impactSide
  if(k.flight?.tool){
   // A checked shoulder recoils from the frame as the pane gives way.
   k.body.position.x-=side*.057*chin
   k.torso.rotation.y+=side*.266*slam
   k.head.rotation.z-=side*.168*chin
  }
  k.body.position.z+=(r.glass?(k.flight?.tool?.109:k.flight?.cast?.089:.028):.116)*slam
  k.torso.rotation.x+=(r.glass?-.17:.257)*slam
  k.torso.rotation.z+=side*(r.glass?.21:.079)*slam
  k.head.rotation.x+=-.194*slam+(r.glass?.339:.209)*chin
  k.head.rotation.y+=side*(r.glass?.441:.12)*slam
  if(r.rushCollision){
   const boots=r.rushCollision==='dropkick'
   k.body.position.y+=(boots?.075:.042)*slam
   k.body.rotation.y-=side*.074*chin
   k.head.rotation.x+=.105*chin
   if(r.glass)k.torso.rotation.z+=side*.091*slam
  }
  for(const l of k.limbs){
   l.hand.rotation.x+=.26*chin
   l.fingers.rotation.z*=1-.85*slam
  }
  if(from>0)k.body.position.y+=Math.max(0,ground(k))
  return
 }
 // The struck shoulder yields first, the neck follows with a shorter
 // rotation. A downward stroke compresses the chest instead of turning it.
 const shoulder=(.23+.77*ss(t,0,.049))*(1-ss(t,.049,.171))
 // Neck trails the shoulder; a small return follows the primary recoil.
 const neck=ss(t,.007,.039)*(1-ss(t,.054,.144))-.13*ss(t,.108,.154)*(1-ss(t,.154,.205))
 // Local +X tips the face down. A rising fist lifts the chin, a falling
 // fist folds the chest, a straight sends both shoulders back together.
 // Yield in the direction of contact before the ordinary stagger takes over.
 const upper=r.style==='어퍼컷',over=r.style==='오버핸드',straight=r.style==='스트레이트'||r.style==='sprintPunch'
 const twist=shoulder*r.side*(r.fold?.016:r.club?.264:straight?.025:upper?.074:r.head?.216:.118)
 k.torso.rotation.y+=twist
 k.torso.rotation.x+=shoulder*(r.fold?.123:over?.196:upper?-.143:straight?-.184:r.head?-.036:-.071)
 k.torso.rotation.z-=twist*.38
 k.head.rotation.y+=neck*r.side*(straight?.035:upper?.065:r.head?.302:r.fold?.02:.098)
 k.head.rotation.x+=neck*(r.fold?.094:upper?-.337:over?.292:straight?-.125:-.043)
 if(r.club&&k.flight?.tool){
  const force=k.flight.tool==='bat'?1:k.flight.tool==='mop'?.67:.84
  k.body.position.z-=force*.047*shoulder
  k.head.rotation.x+=force*(r.fold?.11:-.164)*neck
  k.torso.rotation.y+=force*r.side*(r.fold?.055:.123)*shoulder
  k.head.rotation.y+=force*r.side*.157*neck
 }
 if(r.rush){
  const boots=r.style==='dropkick'
  // Delay the hip check behind the leading shoulder and allow the
  // opposite arm to trail rather than rotating everything as one unit.
  const push=pulse(t,.012,.076,.188)
  const lag=pulse(t,.022,.108,.207)
  k.body.position.z-=(boots?.113:.076)*push
  k.torso.rotation.x-=(boots?.18:.055)*push
  k.torso.rotation.y+=r.side*(boots?.043:.15)*push
  k.body.rotation.y-=r.side*(boots?.049:.091)*lag
  k.head.rotation.y+=r.side*(boots?.058:.164)*neck
  k.head.rotation.x-=(boots?.145:.092)*neck
  for(const l of k.limbs){
   const release=l.j===r.side?push:lag
   l.socketRest??=l.arm.position.clone()
   l.arm.position.z-=(boots?.037:.027)*release
   l.arm.rotation.z+=l.j*(boots?.136:.096)*release
   l.fingers.rotation.z*=1-.74*release
  }
 }
 if(r.projectile){
  // A seat catches the ribs squarely. The corner of a monitor peels
  // one shoulder away first, then pulls the head around with it.
  const seat=r.style==='chair'
  const pull=pulse(t,.019,.084,.193)
  k.body.position.z-=(seat?.088:.058)*shoulder
  k.torso.rotation.x-=(seat?.209:.108)*shoulder
  k.torso.rotation.y+=r.side*(seat?.074:.196)*pull
  k.head.rotation.x-=(seat?.213:.152)*neck
  k.head.rotation.y+=r.side*(seat?.081:.201)*pull
  for(const l of k.limbs){
   const check=l.j===r.side?shoulder:pull
   l.socketRest??=l.arm.position.clone()
   l.arm.position.z-=(seat?.041:.032)*check
   l.arm.rotation.z+=l.j*(seat?.19:.11)*check
   l.hand.rotation.x+=.19*check
   l.fingers.rotation.z*=1-.7*pull
  }
 }
 if(r.head){
  const catchUp=ss(t,.038,.083)*(1-ss(t,.091,.192))
  k.head.rotation.z+=r.side*(over?.178:upper?-.065:straight?0:.08)*neck
  k.torso.rotation.z-=r.side*(over?.147:straight?.016:.07)*catchUp
  if(k.down&&upper)k.body.position.y+=.074*catchUp
 }
 if(step)regainBalance(k,r,t)
 if(from>0)k.body.position.y+=Math.max(0,ground(k))
}

// A late spinning kick can put the head well ahead of the pelvis. Limit
// the visible pose against the office wall even on a frozen contact frame.
// Keep the navigation origin and rebound impulse unchanged.
const crown=new Vector3()
export function fitWallPose(o){
 if(!o.flight?.wallTravel||Math.abs(o.pos.x)<5.7)return
 o.head.localToWorld(crown.set(0,.147,-.012))
 const inset=Math.abs(crown.x)-6.79
 if(inset<=0)return
 const shift=-Math.sign(crown.x)*inset
 const yaw=o.root.rotation.y
 o.body.position.x+=Math.cos(yaw)*shift
 o.body.position.z+=Math.sin(yaw)*shift
}
