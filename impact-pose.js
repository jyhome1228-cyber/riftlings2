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
 strikes.set(k,{now,turn,yaw,side,fold,time,base:windup(k),club:type==='골프채',head:type.endsWith('훅')})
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
 const neck=ss(t,.012,.049)*(1-ss(t,.054,.144))-.13*ss(t,.108,.154)*(1-ss(t,.154,.205))
 const twist=shoulder*r.side*(r.fold?.016:r.club?.206:r.head?.138:.086)
 k.torso.rotation.y+=twist
 k.torso.rotation.x+=shoulder*(r.fold?.123:r.head?-.025:-.071)
 k.torso.rotation.z-=twist*.38
 k.head.rotation.y+=neck*r.side*(r.head?.253:r.fold?.02:.069)
 k.head.rotation.x+=neck*(r.fold?.094:-.043)
 if(from>0)k.body.position.y+=Math.max(0,ground(k))
}
