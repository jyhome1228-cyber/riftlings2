import {Group,MathUtils,Quaternion,Vector3} from 'three'
import {unequipClub} from './golf.js'
import {deskAhead} from './workstation.js'

const {sin,cos,hypot,max,min,abs,PI}=Math
const {clamp,smoothstep}=MathUtils
const speed=12.8,gravity=9.81
const axis=new Vector3(),tip=new Vector3(),grip=new Vector3(),nearest=new Vector3()
const spin=new Quaternion()
export const canThrowBat=node=>node?.userData.kind==='bat'

// Aim once at release. Ducking, leaving the lane or closing a door can
// still defeat the throw. Looking down deliberately selects a desktop.
function aim(origin,heading,pitch,npcs,tables,clear){
 const dx=sin(heading),dz=cos(heading)
 let point,distance=8.6
 for(const k of npcs){
  if(!k.hp||k.down||k.flight)continue
  const x=k.pos.x-origin.x,z=k.pos.z-origin.z,d=x*dx+z*dz
  if(d<.36||d>distance||abs(x*dz-z*dx)>.32+d*.07||!clear(origin,k.pos))continue
  distance=d;point=k.pos.clone().setY(k.seatBlend>.5?.99:1.27)
 }
 if(pitch>.24||!point&&pitch>.08){
  const table=deskAhead(tables.desks,origin,dx,dz,min(distance,6.7),clear)
  if(table&&table.distance>.55){
   table.point.x+=dx*.29;table.point.z+=dz*.29
   return table.point
  }
 }
 return pitch<.55&&pitch>-.29?point:null
}

// Rotation is about the weighted barrel, not the handle. Keep the same
// mesh and the same two-hand sockets through the entire loading motion.
export function batThrow({scene,rack,p,npcs,floors,tables,free,clear,hit,desk,glass,release,land}){
 const airborne=new Group(),flights=[]
 scene.add(airborne)
 let recovery
 function start(floor,heading,pitch=.145){
  if(!canThrowBat(p.club)||p.swing||p.down||p.flight||!p.hp)return false
  recovery=null
  p.root.rotation.y=heading
  p.swing={type:'골프채',style:'overhead',club:true,weapon:p.club,leg:false,side:-1,
   batThrow:true,t:0,duration:.72,contact:.43,floor,heading,pitch}
  return true
 }
 function wind(dt,pose){
  const s=p.swing
  if(!s?.batThrow)return
  if(p.club!==s.weapon||p.down||p.flight||!p.hp){p.swing=null;pose(p,dt);return}
  s.t=min(s.contact,s.t+dt/s.duration)
  pose(p,dt)
  if(s.t<s.contact)return
  // While flying, the mesh cannot match the rack's scene-parent pickup
  // test. A floor transfer settles it before the rack changes occupants.
  const node=s.weapon
  unequipClub(node,airborne)
  p.swing=null
  const joints=[p.body,p.torso,p.head,...p.limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.knee,l.shoe])]
  recovery={t:0,hip:p.body.position.clone(),joints:joints.map(n=>[n,n.quaternion.clone()])}
  const origin=p.pos.clone(),center=node.localToWorld(new Vector3(0,-.5,0))
  const target=aim(origin,s.heading,s.pitch,npcs,tables,clear)
  const dir=target?Math.atan2(target.x-origin.x,target.z-origin.z):s.heading
  const dx=sin(dir),dz=cos(dir)
  const travel=target?max(.15,((target.x-center.x)*dx+(target.z-center.z)*dz)/speed):0
  const vertical=target?clamp((target.y-center.y)/travel+gravity*travel*.5,-5.6,3.5):
   clamp(1.24+(.15-s.pitch)*speed,-6.4,4.1)
  const velocity=new Vector3(dx*speed,vertical,dz*speed)
  const item={node,owner:p,label:node.name,kind:node.userData.profile||node.userData.kind,velocity,bulky:true}
  const f={origin,center,node,dx,dz,velocity,item,floor:s.floor,age:0,
   spinAxis:new Vector3(dz,.105,-dx).normalize(),rate:15.4,safe:origin.clone(),spent:false}
  flights.push(f)
  release?.(item)
 }
 function recover(o){
  if(!recovery||o!==p)return
  if(o.swing||o.club||o.roll||o.dodge||o.down||o.flight||o.hit>0||o.holding){recovery=null;return}
  const t=recovery.t/.285,w=1-smoothstep(t,.024,1)
  for(const [joint,q] of recovery.joints)joint.quaternion.slerp(q,w)
  o.body.position.lerp(recovery.hip,w)
  const brake=sin(PI*min(1,t*1.64))*w
  o.body.position.y-=.038*brake
  o.torso.rotation.x+=.155*brake
  for(const l of o.limbs){
   l.arm.rotation.x+=.24*brake
   l.arm.rotation.z+=l.j*.17*brake
   l.hand.rotation.x+=.31*brake
   l.curl?.()
  }
 }
 function settle(f,silent=false){
  const {node,safe,dx,dz}=f
  // rack.drop takes an actor position just behind the grip. Offset that
  // position so the centre of the collectible stays at the landing point.
  const angle=Math.atan2(dx,dz)
  const pos=safe.clone().setY(0)
  pos.x-=dx*.59;pos.z-=dz*.59
  rack.drop({pos,club:node},f.floor,PI-angle,free)
  if(!silent)land?.(f.item)
 }
 function bounce(f){
  f.spent=true
  f.velocity.multiplyScalar(-.14)
  f.velocity.y=.77
  f.rate*=-.43
 }
 function sample(f,h){
  const {center,node,velocity:v,origin,dx,dz}=f
  f.age+=h
  center.addScaledVector(v,h);center.y-=gravity*h*h*.5;v.y-=gravity*h
  node.quaternion.premultiply(spin.setFromAxisAngle(f.spinAxis,f.rate*h))
  axis.set(0,-1,0).applyQuaternion(node.quaternion)
  node.position.copy(center).addScaledVector(axis,-.5)
  tip.copy(center).addScaledVector(axis,.516)
  grip.copy(center).addScaledVector(axis,-.65)
  if(free(center.x,center.z))f.safe.copy(center)
  if(!f.spent){
   const edge=axis.x*dx+axis.z*dz>0?tip:grip
   const range=(edge.x-origin.x)*dx+(edge.z-origin.z)*dz
   const pane=floors.glassAt(origin,dx,dz,range+.065,edge.y,.08)
   if(pane){
    glass(pane);bounce(f)
   }else if(!clear(origin,center)||floors.clip(origin,center)<.995){
    bounce(f)
   }else{
    // Test the length of the rotating shaft, including the knob. The
    // maximum relative travel per substep is less than a forearm width.
    let victim,near=Infinity
    for(const k of npcs){
     if(!k.hp||k.down||k.flight||abs(k.pos.x-center.x)>1.01||abs(k.pos.z-center.z)>1.01)continue
     const x=k.pos.x-center.x,z=k.pos.z-center.z
     const q=clamp((x*axis.x+z*axis.z)/max(.001,axis.x**2+axis.z**2),-.65,.516)
     nearest.copy(center).addScaledVector(axis,q)
     const top=k.seatBlend>.5?1.34:1.79
     if(nearest.y<.32||nearest.y>top||hypot(nearest.x-k.pos.x,nearest.z-k.pos.z)>.325)continue
     const d=k.pos.distanceToSquared(origin)
     if(d<near&&clear(origin,k.pos)){near=d;victim=k}
    }
    if(victim){
     hit(victim,f.item);bounce(f)
    }else for(const d of tables.desks){
     if(d.inactive||d.level===2||abs(d.x-center.x)>d.rect[2]+.7||abs(d.z-center.z)>d.rect[3]+.7)continue
     const top=d.topY??.755
     if(min(tip.y,grip.y)>top+.065)continue
     const u=clamp((top-center.y)/(axis.y||.00001),-.65,.516)
     nearest.copy(center).addScaledVector(axis,u)
     if(abs(nearest.y-top)>.076||abs(nearest.x-d.x)>d.rect[2]+.04||abs(nearest.z-d.z)>d.rect[3]+.04)continue
     desk({desk:d,point:nearest.clone(),dx,dz,tool:'bat'})
     bounce(f);break
    }
   }
  }
  if(min(tip.y,grip.y)<.049){
   if(f.bounced)return true
   f.spent=f.bounced=true
   center.y+=.05-min(tip.y,grip.y)
   v.multiplyScalar(.18);v.y=.87
   f.rate*=-.25
  }
  return f.age>1.48
 }
 function step(dt){
  if(recovery&&(recovery.t+=dt)>=.285)recovery=null
  const steps=max(1,Math.ceil(dt*180))
  for(let i=flights.length-1;i>=0;i--){
   const f=flights[i]
   for(let j=0;j<steps;j++)if(sample(f,dt/steps)){
    settle(f);flights.splice(i,1);break
   }
  }
 }
 function reset(){
  if(p.swing?.batThrow)p.swing=null
  for(const f of flights)settle(f,true)
  flights.length=0;recovery=null
 }
 return {start,wind,recover,step,reset,get active(){return !!(flights.length||p.swing?.batThrow)}}
}
