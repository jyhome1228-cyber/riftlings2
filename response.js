import {MathUtils} from 'three'
import {riseFromDesk} from './scene-story.js'
const {sin,cos,atan2,hypot}=Math
const lines=['으악, 잠깐! 나 아니야!','나 여기서 빠질게!','야, 피해!','잠깐만요! 저 갈게요!']

// A few nearby witnesses leave the immediate danger area. Do not replace
// an assigned fighter or send someone running through glass or a desk.
export function scatterWitnesses(staff,player,victim,now,clear){
 let count=0
 for(const o of staff){
  if(o===victim||o.boss||o.responder||o.golf||o.client||o.role||o.security||o.reinforcement||o.join||
    o.count||o.holding||o.swing||o.flight||o.hit||o.down||!o.hp||o.flee||o.riseAt||now<o.safeUntil)continue
  if(!(o.mz||o.i%3===0||o.i%5===1)||o.pos.distanceTo(player.pos)>5.65||
    !clear(player.pos,o.pos)||!clear(victim.pos,o.pos))continue
  const delay=.12+.055*(o.i%4)
  const at=now+delay+(o.seatBlend?1.07:0)
  if(o.seatBlend)o.riseAt=1.07+delay
  o.flee={at,end:at+1.58,side:o.i%2?-1:1,stuck:0}
  // Outer seats stand up between two desks. Use the gap behind the
  // chair backs before turning down the unrestricted side aisle.
  if(o.seatBlend&&Math.abs(o.seat?.x)>3)o.flee.aisle=Math.sign(o.seat.x)
  o.witness=null;o.time=1.86;o.msg=lines[o.i%lines.length]
  o.safeUntil=at+8.5;o.nextWitness=at+3.6;o.nextRemark=at+6.5
  if(++count===2)break
 }
 return count
}
export function withdraw(o,p,now,dt,move){
 const f=o.flee
 if(!f)return false
 if(o.count||o.swing||o.flight||o.down||o.holding||o.join||!p.hp){o.flee=null;return false}
 if(o.riseAt){riseFromDesk(o,dt);return true}
 if(now<f.at)return true
 const {x,z}=o.pos
 if(now>f.end||hypot(x-p.pos.x,z-p.pos.z)>7.75){
  o.home=z;o.homePos.copy(o.pos);o.flee=null;return false
 }
 const t=now-f.at
 // Recoil, turn out of the aisle, then run with a brief look back.
 const away=atan2(x-p.pos.x,z-p.pos.z)
 const run=MathUtils.smoothstep(t,.15,.43)
 const speed=(1.63+2.72*run)*(1-MathUtils.smoothstep(t,1.22,1.58))
 if(f.aisle&&x*f.aisle>=5.59){
  f.aisle=0
  f.along=z>p.pos.z?1:-1
 }
 if(f.stuck>.22)f.aisle=f.along=0
 const heading=f.aisle?f.aisle*Math.PI/2:f.along?(f.along>0?0:Math.PI):away+f.side*(.27+Math.min(1.16,f.stuck*7))
 move(o,sin(heading)*speed*dt,cos(heading)*speed*dt)
 const d=hypot(o.pos.x-x,o.pos.z-z)
 if(d<speed*dt*.25){
  f.stuck+=dt
  if(f.stuck>.36){f.side=-f.side;f.stuck=.18}
 }else f.stuck*=.82
 const a=o.root.rotation.y,goal=heading+Math.PI*(1-run)*f.side
 o.root.rotation.y+=atan2(sin(goal-a),cos(goal-a))*(1-Math.exp(-dt*16))
 o.moving=d>.001
 return true
}
export function frightenedPose(o,now){
 if(!o.flee||o.seatBlend||o.riseAt||o.down||o.hit||o.count)return
 const t=now-o.flee.at,w=MathUtils.smoothstep(t,-.115,.122)*(1-MathUtils.smoothstep(t,.31,.58))
 const glance=MathUtils.smoothstep(t,.71,1.14)*(1-MathUtils.smoothstep(t,1.21,1.57))
 o.torso.rotation.x+=w*.28+glance*.09
 o.head.rotation.y+=glance*o.flee.side*.79
 o.head.rotation.x+=.24*w
 for(const l of o.limbs){
  l.arm.rotation.x-=w*1.32;l.arm.rotation.z+=w*l.j*.36
  l.elbow.rotation.x-=w*.65
 }
}
