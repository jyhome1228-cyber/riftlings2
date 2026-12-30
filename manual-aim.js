import {Matrix4,Vector3} from 'three'
import {shieldWidth,shieldDepth,shieldHeight} from './riot-shield.js'

const {min,max,abs,sqrt,hypot}=Math
const eye=new Vector3(),dir=new Vector3(),line=new Vector3(),offset=new Vector3()
const inv=new Matrix4(),a=new Vector3(),b=new Vector3(),end=new Vector3()
const EPS=1e-7

// Intersect a posed ellipsoid in the node's local frame. Keep the ray's
// world parameter, even for scaled heads and the shorter staff rigs.
function surface(node,x,y,z,rx,ry,rz){
 node.updateWorldMatrix(true,false)
 inv.copy(node.matrixWorld).invert()
 a.copy(eye).applyMatrix4(inv)
 b.copy(eye).add(dir).applyMatrix4(inv).sub(a)
 a.set((a.x-x)/rx,(a.y-y)/ry,(a.z-z)/rz)
 b.set(b.x/rx,b.y/ry,b.z/rz)
 const q=b.lengthSq(),dot=a.dot(b),disc=dot*dot-q*(a.lengthSq()-1)
 if(disc<0||q<EPS)return Infinity
 const d=(-dot-sqrt(disc))/q
 return d>0?d:Infinity
}

// Same [x,z,halfWidth,halfDepth,height] solids as the physics world.
// Test all three slabs so a low desk covers legs but not a standing head.
function slab(from,ray,limit,x,z,w,d,top,bottom=0){
 const ox=x-from.x,oz=z-from.z
 if(abs(ox)>abs(ray.x)*limit+w||abs(oz)>abs(ray.z)*limit+d)return limit
 let lo=0,hi=limit
 if(abs(ray.x)>EPS){
  const mid=ox/ray.x,span=w/abs(ray.x)
  lo=max(lo,mid-span);hi=min(hi,mid+span)
 }else if(abs(ox)>w)return limit
 if(abs(ray.z)>EPS){
  const mid=oz/ray.z,span=d/abs(ray.z)
  lo=max(lo,mid-span);hi=min(hi,mid+span)
 }else if(abs(oz)>d)return limit
 if(lo>hi)return limit
 if(abs(ray.y)>EPS){
  const a=(bottom-from.y)/ray.y,b=(top-from.y)/ray.y
  lo=max(lo,min(a,b));hi=min(hi,max(a,b))
 }else if(from.y<bottom||from.y>top)return limit
 return lo<=hi?lo:limit
}
function coverDistance(rects,from,ray,limit,height){
 if(!rects)return limit
 for(const r of rects){
  if(r.pane||r.station?.collapsed||r.station?.inactive)continue
  limit=slab(from,ray,limit,r[0],r[1],r[2],r[3],r[4]??height)
 }
 return limit
}

function panelDistance(o,from,ray,limit){
 const panel=o.shield
 if(!o.shieldHP||!panel?.visible)return Infinity
 panel.updateWorldMatrix(true,false)
 inv.copy(panel.matrixWorld).invert()
 a.copy(from).applyMatrix4(inv)
 b.copy(from).add(ray).applyMatrix4(inv).sub(a)
 const t=slab(a,b,limit,0,0,shieldWidth*.5,shieldDepth*.5,shieldHeight*.5,-shieldHeight*.5)
 return t===limit?Infinity:t
}

function obstruction(from,ray,limit,{floors,blocks,lockers,walkHome,items},result){
 let d=ray.y< -EPS?min(limit,-from.y/ray.y):limit,glass=null
 if(walkHome?.active){
  end.copy(from).addScaledVector(ray,d)
  d*=walkHome.clip(from,end)
  // The street camera ignores the arriving vehicle. The line-of-sight
  // test includes it, so resolve the actual blocked part of that path.
  if(walkHome.clear&&!walkHome.clear(from,end.copy(from).addScaledVector(ray,d))){
   let lo=0
   for(let i=0;i<10;i++){
    const mid=(lo+d)*.5
    if(walkHome.clear(from,end.copy(from).addScaledVector(ray,mid)))lo=mid
    else d=mid
   }
  }
 }else{
  d=coverDistance(blocks,from,ray,d,.78)
  d=coverDistance(lockers?.blocks,from,ray,d,2.05)
  d=coverDistance(floors?.stationary,from,ray,d,3.7)
  d=coverDistance(floors?.moving,from,ray,d,3.1)
  if(floors?.stationary&&from.z> -41.5){
   if(ray.y>EPS)d=min(d,(3.6-from.y)/ray.y)
   d=slab(from,ray,d,-7,0,.05,8,3.6)
   d=slab(from,ray,d,7,0,.05,8,3.6)
   d=slab(from,ray,d,0,7.95,7,.058,.7)
  }
  // Match the mounted screen and planter boxes in the physics world.
  if(items)for(const it of items){
   const body=it.mount,half=body?.shapes?.[0]?.halfExtents
   if(!half||!body.world||it.block||it.absent)continue
   const {x,y,z}=body.position
   d=slab(from,ray,d,x,z,half.x,half.z,y+half.y,y-half.y)
  }
  const flat=hypot(ray.x,ray.z)
  if(floors?.glassAt&&flat>EPS){
   // The lobby frontage has a 5 cm deep collision skin around its glass.
   const pane=floors.glassAt(from,ray.x,ray.z,min(limit,d+.08)*flat,from.y,0,ray.y/flat)
   if(pane){
    const distance=pane.distance/flat
    if(distance<=d+EPS||pane.pane.exterior&&distance<=d+.08){
     glass=pane
     d=distance
    }
   }
  }
 }
 if(d<limit-EPS){
  result.target=result.part=null
  result.glass=glass
  result.point.copy(from).addScaledVector(ray,d)
 }
}

// Only called when a round leaves the barrel. The reticle is the optical
// axis. Never rank candidates by screen distance or turn towards a body.
export function manualAim(camera,muzzle,npcs,world={}){
 camera.getWorldPosition(eye)
 camera.getWorldDirection(dir)
 const player=world.player
 const near=player?max(0,offset.subVectors(player.pos,eye).dot(dir)-.15):0
 let distance=27
 const result={target:null,part:null,glass:null,point:new Vector3()}
 function test(actor,part,t){
  if(t<near||t>=distance)return
  distance=t;result.target=actor;result.part=part
 }
 for(const o of npcs){
  if(o===player||!o.hp||o.down||!o.root.visible)continue
  // Broad phase only. Nothing can hit without a bone intersection below.
  offset.subVectors(o.pos,eye);offset.y+=1
  const along=offset.dot(dir)
  if(along<near-2||along>distance+2||offset.lengthSq()-along*along>4)continue
  test(o,'shield',panelDistance(o,eye,dir,distance))
  test(o,'head',surface(o.head,0,.147,-.004,.099,.143,.116))
  test(o,'neck',surface(o.head,0,.034,-.006,.056,.086,.054))
  test(o,'torso',min(surface(o.torso,0,.38,0,.21,.209,.155),surface(o.torso,0,.168,0,.169,.216,.133)))
  test(o,'hips',surface(o.body,0,-.009,0,.184,.107,.12))
  for(const l of o.limbs){
   test(o,'arm',min(surface(l.arm,0,-.131,0,.063,.198,.069),surface(l.elbow,0,-.123,0,.055,.175,.059)))
   test(o,'hand',surface(l.hand,0,-.06,0,.045,.091,.045))
   test(o,'leg',min(surface(l.thigh,0,-.198,0,.084,.284,.098),surface(l.knee,0,-.197,0,.066,.253,.073)))
   test(o,'foot',surface(l.shoe,0,-.01,.054,.058,.058,.145))
  }
 }
 result.point.copy(eye).addScaledVector(dir,distance)
 obstruction(eye,dir,distance,world,result)
 // In third person the barrel can be behind a corner even when the
 // crosshair is clear. A second trace may stop a shot, never acquire one.
 line.subVectors(result.point,muzzle)
 let length=line.length()
 if(length>EPS){
  line.multiplyScalar(1/length)
  // At close range the barrel's path can cross a shield even though the
  // camera sees past its edge. It can absorb that bullet but never steer it.
  for(const o of npcs){
   if(!o.shieldHP||!o.hp||o.down||!o.root.visible)continue
   const t=panelDistance(o,muzzle,line,length)
   if(t>=length-EPS)continue
   length=t;result.target=o;result.part='shield';result.glass=null
   result.point.copy(muzzle).addScaledVector(line,t)
  }
  obstruction(muzzle,line,length,world,result)
 }
 return result
}
