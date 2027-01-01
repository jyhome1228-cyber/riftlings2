import {MathUtils,Vector3,Quaternion} from 'three'
import {ground} from './agility.js'
import {knuckles,support} from './combat.js'
import {strikePoint} from './contact.js'
import {traceWeapon} from './club-combat.js'

const {sin,cos,hypot,abs,min,max}=Math
const {smoothstep:ss}=MathUtils
const tip=new Vector3(),sample=new Vector3()
const direct=new Set(['오른훅','왼훅','니킥','발차기','날아차기','골프채'])

// Sight is tested against walls and panes in main. Check the actual segment
// between the two bodies against furniture too, leaving space for their coats.
// An intact desk just beyond a prone opponent must not steal the strike.
export function obstructed(pos,x,z,d,blocks){
 for(const [cx,cz,w,h] of blocks){
  const a=cx-pos.x,b=cz-pos.z
  if(abs(a-x*.5)>w+abs(x)*.5||abs(b-z*.5)>h+abs(z)*.5)continue
  let start=.1/d,end=1-.13/d
  if(x){
   const near=(a-w)/x,far=(a+w)/x
   start=max(start,min(near,far));end=min(end,max(near,far))
  }
  if(z){
   const near=(b-h)/z,far=(b+h)/z
   start=max(start,min(near,far));end=min(end,max(near,far))
  }
  if(start<end)return true
 }
 return false
}

function candidate(o,s,actors,clear,blocks,fx,fz,prone){
 const club=s.club,leg=s.leg,knee=s.type==='니킥',overhead=club&&s.style==='overhead'
 const reach=club?1.9+(s.offset||0):knee?.92:leg?1.48:1.16
 let best=null,rank=Infinity
 for(const k of actors){
  if(k===o||!k.hp||k.friendly||k.ally||k.windowFlight||k.settled||k.rest||k.flee)continue
  if(prone&&!k.down||s.dive&&k!==s.target)continue
  // Never magnetise a near miss to a colleague watching from the side.
  if(k!==s.target&&!k.count&&!k.join&&!k.boss&&!k.golf&&k.swing?.target!==o)continue
  const x=k.pos.x-o.pos.x,z=k.pos.z-o.pos.z,d=hypot(x,z)
  const ahead=x*fx+z*fz,side=abs(x*fz-z*fx)
  if(d<.18||d>reach||ahead<d*(club&&!overhead?.58:.68))continue
  if(side>(overhead?.37:club?.89:leg?.54:.43))continue
  if(s.glassAim&&d>=s.glassAim.distance-.04)continue
  if(!clear(o.pos,k.pos)||obstructed(o.pos,x,z,d,blocks))continue
  if(!k.down&&!club){
   // The ordinary contact solver aims at one point. Here a slipped punch
   // can still graze the jacket or jaw as the defender turns or winds up.
   strikePoint(o,s,tip)
   const r=leg?.39:.34
   if(k.head.localToWorld(sample.set(0,.128,0)).distanceToSquared(tip)>r*r&&
      k.torso.localToWorld(sample.set(0,.41,0)).distanceToSquared(tip)>r*r&&
      k.torso.localToWorld(sample.set(0,.18,0)).distanceToSquared(tip)>r*r)continue
  }
  const score=d+.74*side-(k===s.target?.52:0)
  if(score<rank){rank=score;best=k}
 }
 return best
}

// Only used when the normal standing target search came up empty. Aim down
// for ordinary attacks, without redirecting a jump, spin or committed run.
export function groundTarget(o,s,actors,clear,blocks,fx,fz){
 if(!direct.has(s.type)||s.airborne||s.dive||s.sweeping||s.running)return null
 return candidate(o,s,actors,clear,blocks,fx,fz,true)
}

// Called only when the precise hit failed. Let the rendered sweep complete
// before considering a glancing shaft hit, then consume this fallback once.
export function followHit(o,s,actors,clear,blocks){
 if(!direct.has(s.type)||s.sweeping||s.bag||s.glassAim||s.contactHandled||s.trace?.hits.size)return null
 if(s.dive&&!s.target||s.club&&traceWeapon(s.weapon)&&s.t<.63)return null
 s.contactHandled=true
 const a=o.root.rotation.y
 const target=candidate(o,s,actors,clear,blocks,sin(a),cos(a),false)
 if(!target)return null
 s.trace?.hits.add(target)
 return {target,grounded:!!target.down}
}

export function followDamage(amount,grounded){
 return Math.round(amount*(grounded?.45:.65))
}

const ankle=new Vector3(),flat=new Quaternion(),goal=new Vector3()
// Follow a low target by folding at the hips and knees. The ankle stays at
// its previous point, including the original roll onto the ball of the foot.
// Freeze the aim on contact so a rising defender cannot pull the arm back up.
export function groundStrike(o){
 const s=o.swing
 if(!s?.target||s.running||s.airborne||s.dive||s.flyingSide||s.sweeping||s.club||s.rear||
    !(s.type==='발차기'||s.type==='왼훅'||s.type==='오른훅'))return
 const {body,torso,root}=o,t=s.t
 if(!s.lowAim){
  if(!s.target.down||t>.43)return
  s.lowAim=new Vector3()
 }
 if(t<=.43){
  s.target.torso.localToWorld(s.lowAim.set(0,.105,0))
  root.worldToLocal(s.lowAim)
 }
 const depth=1-ss(s.lowAim.y,.34,.87)
 const load=depth*ss(t,.032,.41)*(1-ss(t,.48,.926))
 if(!load)return
 const drive=depth*ss(t,.208,.427)*(1-ss(t,.467,.705))
 const leg=s.leg,lower=load*(leg?.098:.265),forward=load*(leg?.06:.095)
 body.position.y-=lower
 body.position.z+=forward
 torso.rotation.x+=load*(leg?.27:.86)
 o.head.rotation.x+=load*(leg?.24:.19)
 goal.copy(s.lowAim)
 goal.y=max(.274,goal.y+.124)+.085*(1-drive)
 goal.z=MathUtils.clamp(goal.z,.4,leg?.99:.94)
 for(const l of o.limbs){
  const {thigh,knee,shoe,j}=l
  if(leg&&j===s.side){
   support(thigh,knee,shoe,body,goal.x,goal.y+.051,goal.z-.155,j*.11,.077,drive,.74)
   continue
  }
  root.worldToLocal(shoe.getWorldPosition(ankle))
  flat.copy(body.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion).multiply(shoe.quaternion)
  support(thigh,knee,shoe,body,ankle.x,ankle.y+lower,ankle.z-forward,j*.23)
  shoe.quaternion.copy(body.quaternion).multiply(thigh.quaternion).multiply(knee.quaternion).invert().multiply(flat)
  if(!leg&&j===s.side){
   const punch=depth*ss(t,.104,.253)*(1-ss(t,.552,.747))
   goal.y+=.424*(1-drive)
   goal.z-=.215*(1-drive)
   root.localToWorld(goal)
   knuckles(torso,l.arm,l.elbow,l.hand,goal,j,t,punch)
  }
 }
}

// Layer the flinch over the current attack or fall. The original clock,
// trajectory and planted legs continue to belong to the underlying pose.
export function followPose(o,now){
 if(o.followAt==null||!o.hp)return
 const t=now-o.followAt
 if(t>=.225){o.followAt=null;return}
 if(t<=0)return
 const side=o.impactSide||(o.i%2?1:-1)
 const check=ss(t,0,.05)*(1-ss(t,.05,.19))
 const settle=ss(t,.033,.094)*(1-ss(t,.094,.225))
 o.torso.rotation.x+=(o.down?.064:-.11)*check
 o.torso.rotation.y+=side*.093*check
 o.head.rotation.x+=.084*settle-.068*check
 o.head.rotation.y-=side*.125*settle
 if(o.down)o.body.position.y+=max(0,ground(o))
}
