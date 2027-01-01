import {MathUtils,Quaternion,Vector3} from 'three'
import {bend} from './combat.js'
import {clavicle} from './kinetics.js'
import {contactGap,contactPoint,palmLength,palmPad,strikePoint} from './contact.js'

const {sin,cos,hypot,abs,min,max}=Math
const {smoothstep:ss}=MathUtils
const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))

// The occupied chair belongs to this pose. All other furniture, including
// the desk in front of it, still blocks a reach from the wrong side.
function lane(p,k,dx,dz,blocks){
 for(const block of blocks){
  const [x,z,w,h]=block
  if(k.seatBlend&&block.item?.kind==='chair'&&abs(x-k.pos.x)<.09&&abs(z-k.pos.z)<.09)continue
  const a=x-p.pos.x,b=z-p.pos.z
  if(abs(a-dx*.5)>w+abs(dx)*.5||abs(b-dz*.5)>h+abs(dz)*.5)continue
  let lo=0,hi=1
  if(dx){
   const u=(a-w)/dx,v=(a+w)/dx
   lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  }
  if(dz){
   const u=(b-h)/dz,v=(b+h)/dz
   lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  }
  if(lo<hi)return false
 }
 return true
}

function behind(p,k,dx,dz,d,blocks,clear){
 if(k===p||!k.hp||k.down||k.flight||k.windowFlight||k.riseAt||k.friendly||k.ally||
    k.seatBlend&&k.seatBlend<.86)return false
 const a=k.root.rotation.y
 return dx*sin(a)+dz*cos(a)>d*.45&&clear(p.pos,k.pos)&&lane(p,k,dx,dz,blocks)
}

export function rearTarget(p,people,yaw,blocks,clear){
 let best=null,rank=Infinity
 const fx=sin(yaw),fz=-cos(yaw)
 for(const k of people){
  const dx=k.pos.x-p.pos.x,dz=k.pos.z-p.pos.z,d=hypot(dx,dz)
  if(d<.24||d>1.39)continue
  const depth=dx*fx+dz*fz,side=abs(dx*fz-dz*fx)
  if(depth<d*.67||side>.64)continue
  const score=d+side*.76
  if(score>=rank||!behind(p,k,dx,dz,d,blocks,clear))continue
  rank=score;best=k
 }
 return best
}

// Recheck the live pose. Crossing a doorway or turning around during the
// wind-up can still evade the open palm, even with a valid initial lock.
export function rearContact(p,blocks,clear){
 const s=p.swing,k=s?.target
 if(!s?.hardSlap||!k)return false
 const dx=k.pos.x-p.pos.x,dz=k.pos.z-p.pos.z,d=hypot(dx,dz)
 const a=p.root.rotation.y
 return d>.21&&d<1.06&&dx*sin(a)+dz*cos(a)>d*.71&&
  behind(p,k,dx,dz,d,blocks,clear)&&contactGap(p,s)<.092
}

const wrist=new Quaternion(),local=new Quaternion()
const palm=new Vector3(),offset=new Vector3(),pole=new Vector3(),goal=new Vector3()
// Extend the existing diagonal palm arc. The ribs lead the forearm on the
// backswing and brake before the wrist crosses the nape. Retain the open
// palm's world orientation while the two arm segments follow the shoulder.
export function rearPose(p){
 const s=p.swing
 if(!s?.hardSlap||!s.target)return
 const t=s.t,w=ss(t,.036,.241)*(1-ss(t,.712,.963))
 if(!w)return
 const load=pulse(t,.05,.273,.49),hit=pulse(t,.262,.49,.716),carry=pulse(t,.49,.655,.931)
 const l=p.limbs.find(l=>l.j===s.side),{arm,elbow,hand,j}=l
 strikePoint(p,s,palm)
 hand.getWorldQuaternion(wrist)
 if(t===s.contact){
  contactPoint(p,s,palm)
  s.slapWrist=wrist.clone()
  s.slapPalm=palm.clone()
 }
 if(t>s.contact&&s.slapWrist){
  const release=1-ss(t,.71,.935)
  wrist.slerp(s.slapWrist,release)
  const arc=sin(1.57*min(1,(t-s.contact)*4.69))
  goal.set(-j*.221*arc,-.11*arc,-.133*arc*arc).applyQuaternion(p.root.quaternion).add(s.slapPalm)
  palm.lerp(goal,release)
 }
 palm.add(offset.set(j*(.118*load-.136*carry),.084*load-.073*carry,-.062*load-.059*carry).applyQuaternion(p.root.quaternion))
 p.torso.rotation.y+=j*(.275*load-.126*hit-.328*carry)
 p.torso.rotation.x+=-.068*load+(s.target.seatBlend?.077:-.018)*hit+.125*carry
 p.head.rotation.y-=j*(.144*load-.17*carry)
 clavicle(l,.028*load+.019*hit,.067*hit+.037*carry)
 goal.copy(palm).sub(offset.set(-j*palmPad,-palmLength,0).applyQuaternion(wrist))
 p.torso.worldToLocal(goal)
 pole.set(j*.43,-1+.38*load,s.target.seatBlend?.91:-.72)
 const d=goal.distanceTo(arm.position)
 if(d>.51){
  const reach=.51+.076*Math.tanh((d-.51)/.076)
  goal.lerp(arm.position,(1-hit)*(1-reach/d))
 }
 bend(arm,elbow,goal,pole,.31,.29,-1,w)
 elbow.getWorldQuaternion(local).invert().multiply(wrist)
 hand.quaternion.slerp(local,w)
}
