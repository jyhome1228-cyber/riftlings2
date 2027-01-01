import * as T from 'three'
const {hypot,sin,cos,abs,max,min}=Math
const V=T.Vector3
export const WALK_SPEED=2.52,RUN_SPEED=6.65
export function inPickupReach(d,along,bulky){
 return d<=(bulky?1.84:1.57)&&(along>=-.53||d<=.92)
}
export function selectable(it){
 return !it.absent&&!it.broken&&!it.owner&&(!it.b||(!it.live&&it.b.velocity.lengthSquared()<.36))
}

// Test the whole chair, including a tipped backrest. The sliding panels
// may retract away from a chair, but must never sweep through it to close.
export function chairInTrack(door,chairs){
 if(!door||!door.open&&!door.moving)return null
 const along=door.cross?'z':'x',across=door.cross?'x':'z'
 const half=door.rectangles[0][door.cross?3:2]*door.rectangles.length
 for(const it of chairs){
  const b=it.b
  if(!b||it.owner||abs(b.position[across]-door[across])>1||abs(b.position[along]-door[along])>half+1)continue
  if(b.aabbNeedsUpdate)b.updateAABB()
  const {lowerBound:lo,upperBound:hi}=b.aabb
  if(lo[along]<door[along]+half&&hi[along]>door[along]-half&&lo[across]<door[across]+.077&&
     hi[across]>door[across]-.077&&hi.y>0&&lo.y<door.rectangles[0][4])return it
 }
 return null
}

// Aim bias favours the item in front but keeps a nearby book reachable
// without precision aiming. R or the touch cycle key chooses stacked items.
export function candidates(items,who,yaw,clear,available){
 const list=[],fx=sin(yaw),fz=-cos(yaw)
 for(const it of items){
  if(!selectable(it))continue
  const pos=it.node.position,x=pos.x-who.x,z=pos.z-who.z
  if(abs(x)>1.88||abs(z)>1.88||available&&!available(it))continue
  const d=hypot(x,z),along=(x*fx+z*fz)/max(.02,d)
  if(!inPickupReach(d,along,it.bulky)||!clear(who,pos))continue
  const score=d+.67*(1-along)-(it.bulky?.31:0)+.1*abs(pos.y-.92)
  list.push({it,score})
 }
 list.sort((a,b)=>a.score-b.score)
 const kinds=new Set()
 return list.filter(({it})=>{
  if(kinds.has(it.label))return false
  kinds.add(it.label);return true
 }).map(e=>e.it)
}

export function breakableAhead(items,who,fx,fz,range,clear,margin=.08){
 let best=null
 for(const it of items){
  if(!selectable(it)||!['monitor','pot','laptop'].includes(it.kind))continue
  const v=it.node.position,x=v.x-who.x,z=v.z-who.z
  const d=x*fx+z*fz,lateral=abs(x*fz-z*fx)
  const radius=abs(fz)*it.halfWidth+abs(fx)*it.halfDepth
  if(d<.09||d>range+radius*.36||lateral>radius+margin||
    (best&&best.distance<=d)||!clear(who,v))continue
  const point=v.clone();point.y+=it.kind==='monitor'?.095:it.kind==='laptop'?.132:0
  if(it.kind==='laptop')point.z-=.166
  best={prop:it,distance:d,point}
 }
 return best
}

// Projectile launch solves a ballistic arc. The angle is corrected only
// towards a nearby target inside a narrow cone. Empty space remains free aim.
export function launchVelocity(it,origin,angle,pitch,target,enemy=false){
 const fx=sin(angle),fz=cos(angle),speed=it.kind==='chair'?9.1:it.kind==='laptop'?10.7:it.bulky?8.8:11.1
 if(target){
  const x=target.x-origin.x,z=target.z-origin.z,d=hypot(x,z)
  if(d>.17){
   const t=max(.12,d/speed)
   return new V(x/t,T.MathUtils.clamp((target.y-origin.y)/t+4.905*t,-5.85,5.3),z/t)
  }
 }
 const up=enemy?.1:.18-pitch*.82
 return new V(fx,up,fz).normalize().multiplyScalar(speed)
}

// Capsule vs swept centre line prevents tunnelling when frame times vary.
export function bodyContact(from,to,person,bulk=false){
 const dx=to.x-from.x,dz=to.z-from.z
 const u=T.MathUtils.clamp(((person.x-from.x)*dx+(person.z-from.z)*dz)/max(.000001,dx*dx+dz*dz),0,1)
 const h=from.y+u*(to.y-from.y)
 return h>(bulk?.17:.10)&&h<(bulk?2.02:1.84)&&
  hypot(person.x-from.x-u*dx,person.z-from.z-u*dz)<(bulk?.495:.341)
}
