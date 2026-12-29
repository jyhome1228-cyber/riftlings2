import {Vector3 as V,MathUtils} from 'three'
import {strikePoint} from './contact.js'

const {atan2,cos,sin,hypot}=Math
const a=new V(),b=new V(),top=new V(),mid=new V()

// Trace the heel that was actually rendered. Each sample joins the previous
// one so a quick sweep cannot tunnel through a jacket on a slow device.
export function heelSweep(o,s,actors,clear,hit){
 const air=s.airborne
 if(s.t<(air?.345:.39)||s.t>(air?.795:.75))return
 const end=strikePoint(o,s,b)
 if(!s.path){
  s.path={from:end.clone(),hits:new Set(),order:[]}
  return
 }
 const {from,hits,order}=s.path
 const dx=end.x-from.x,dy=end.y-from.y,dz=end.z-from.z
 const len=Math.max(.00001,dx*dx+dz*dz)
 const fx=sin(o.root.rotation.y),fz=cos(o.root.rotation.y)
 order.length=0
 for(const k of actors){
  if(k===s.target||!k.hp||k.down||k.flight||k.seatBlend||k.riseAt||hits.has(k))continue
  const x=k.pos.x-o.pos.x,z=k.pos.z-o.pos.z,d=hypot(x,z)
  if(d>1.52||d<.26||x*fx+z*fz<.06||!clear(o.pos,k.pos))continue
  k.torso.localToWorld(mid.set(0,.184,0))
  k.head.localToWorld(top.set(0,.152,0))
  // Approximate the shoulder line and torso with a tapered upright capsule.
  const height=MathUtils.clamp(((from.y+end.y)*.5-mid.y)/Math.max(.1,top.y-mid.y),0,1)
  a.lerpVectors(mid,top,height)
  const t=MathUtils.clamp(((a.x-from.x)*dx+(a.z-from.z)*dz)/len,0,1)
  const rx=from.x+t*dx-a.x,rz=from.z+t*dz-a.z
  const y=from.y+t*dy,ry=y-MathUtils.clamp(y,mid.y,top.y)
  const radius=.337-.099*MathUtils.smoothstep(height,.64,.98)
  if(rx*rx+ry*ry+rz*rz<=radius*radius)order.push({k,t})
 }
 from.copy(end)
 order.sort((a,b)=>a.t-b.t)
 for(const {k} of order){hits.add(k);hit(k)}
}

// Impulse follows the opponent's radial direction, then picks up a little
// lateral velocity from the heel. Adjacent victims fan out, even in a crowd.
export function kickDirection(o,k,s){
 const angle=o.root.rotation.y,x=k.pos.x-o.pos.x,z=k.pos.z-o.pos.z
 const side=x*cos(angle)-z*sin(angle),forward=x*sin(angle)+z*cos(angle)
 return angle+atan2(side*1.24,Math.max(.15,forward))+(s.airborne?.082:-.067)
}
