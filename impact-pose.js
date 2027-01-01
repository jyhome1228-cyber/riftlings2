import {MathUtils} from 'three'
import {windup,ground} from './agility.js'

const {smoothstep:ss}=MathUtils
const strikes=new WeakMap()

// Start from the visible pose, including an interrupted attack. Keep the
// trajectory of the centre of mass separate from the direction of the gaze.
export function catchImpact(k,angle,type,style,now){
 const yaw=k.root.rotation.y,delta=angle+Math.PI-yaw
 const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
 const side=type==='골프채'?(style==='outward'?-1:1):
  type==='왼훅'?-1:type==='오른훅'?1:Math.sign(turn)||1
 const fold=style==='overhead'||type==='니킥'
 const time=k.swing?.leg ? .162 : k.swing?.club ? .154 : .105
 strikes.set(k,{now,turn,yaw,side,fold,time,base:windup(k),club:type==='골프채',head:type.endsWith('훅'),style})
}

export function impactPose(k,now){
 const r=strikes.get(k)
 if(!r)return
 const t=now-r.now
 if(t<0||t>=.21||(!k.hit&&!k.down&&!k.flight)||k.seatBlend){
  strikes.delete(k)
  return
 }
 // Keep facing the incoming strike during the first hit frame. Carry
 // the turn through the pelvis once the torso has started recoiling.
 k.root.rotation.y=r.yaw+r.turn*ss(t,.009,.203)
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
 // The struck shoulder yields first, the neck follows with a shorter
 // rotation. A downward stroke compresses the chest instead of turning it.
 const shoulder=(.23+.77*ss(t,0,.049))*(1-ss(t,.049,.171))
 // Neck trails the shoulder; a small return follows the primary recoil.
 const neck=ss(t,.007,.039)*(1-ss(t,.054,.144))-.13*ss(t,.108,.154)*(1-ss(t,.154,.205))
 // Local +X tips the face down. A rising fist lifts the chin, a falling
 // fist folds the chest, a straight sends both shoulders back together.
 // Yield in the direction of contact before the ordinary stagger takes over.
 const upper=r.style==='어퍼컷',over=r.style==='오버핸드',straight=r.style==='스트레이트'
 const twist=shoulder*r.side*(r.fold?.016:r.club?.206:straight?.025:upper?.064:r.head?.161:.086)
 k.torso.rotation.y+=twist
 k.torso.rotation.x+=shoulder*(r.fold?.123:over?.196:upper?-.143:straight?-.184:r.head?-.036:-.071)
 k.torso.rotation.z-=twist*.38
 k.head.rotation.y+=neck*r.side*(straight?.035:upper?.065:r.head?.265:r.fold?.02:.069)
 k.head.rotation.x+=neck*(r.fold?.094:upper?-.337:over?.292:straight?-.125:-.043)
 if(r.head){
  const catchUp=ss(t,.038,.083)*(1-ss(t,.091,.192))
  k.head.rotation.z+=r.side*(over?.178:upper?-.065:straight?0:.08)*neck
  k.torso.rotation.z-=r.side*(over?.147:straight?.016:.07)*catchUp
  if(k.down&&upper)k.body.position.y+=.074*catchUp
 }
 if(from>0)k.body.position.y+=Math.max(0,ground(k))
}
