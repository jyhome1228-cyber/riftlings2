import {weaponSwing} from './club-combat.js'

const patterns={bat:['sweep','outward','overhead'],timber:['overhead','sweep']}

// The carrier stays one shaft's length out. Let the teammate already
// swinging finish; don't rush through them to reach the player.
export function swingAtPlayer(o,p,dt,now,d,sight,actors,face,move,navigate,flank){
 const timber=o.staffWeapon==='timber'
 if(!sight||d>2.12){
  const via=sight&&d<6&&flank
  navigate(o,via||p.pos,dt,timber?3.07:3.65,!!via)
  return
 }
 face(o,p)
 if(p.down||p.flight)return
 const turn=o.turn||0
 const busy=actors.some(k=>k!==o&&k.swing?.target===p&&!k.swing.done)
 if(o.cd>0||busy){
  if(d<1.28||busy){
   const side=turn%2?1:-1
   const a=o.root.rotation.y+side*(d<1.28?2.71:1.57)
   const {x,z}=o.pos
   move(o,Math.sin(a)*dt*1.51,Math.cos(a)*dt*1.51)
   o.moving=Math.hypot(o.pos.x-x,o.pos.z-z)>.001
  }
  return
 }
 const pattern=patterns[o.staffWeapon],style=pattern[turn%pattern.length]
 const duration=weaponSwing(o.club,style).duration
 // Share the two-palm pose, swept contact and guard window with other
 // long tools. The damage callback only runs if the moving wood connects.
 o.swing={type:'골프채',club:true,weapon:o.club,style,target:p,t:0,
  offset:0,side:-1,leg:false,duration,power:timber?12:9}
 o.turn=turn+1
 o.cd=duration+(timber?.92:style==='sweep'?.28:.82)
 o.openUntil=now+o.cd-.12
 o.msg=timber?'이건 좀 아플걸!':style==='outward'?'한 번 더!':'홈런 간다!'
 o.time=1.05
}
