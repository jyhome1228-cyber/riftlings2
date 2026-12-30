import {buildStreet} from './street.js'
import {lobbyBreach} from './lobby-breach.js'
import {commute,entrance,apartment} from './commute.js'
import {pane,castGlass} from './glass.js'
import {glazing} from './surfaces.js'
import * as T from 'three'
import {buildCorridor} from './corridor.js'
import {fitDesk} from './workstation.js'
import {dressLift,elevator} from './lift.js'
import {departments} from './tenants.js'

// Keep the car and ground floor in one local frame. The extension from
// the office threshold to the lift changes their world offset only.
export const liftZ=-10
export function buildFloors(scene,mesh,batch,city,steel,white,oak,oval,groupAt,texture){
 const group=()=>{let g=new T.Group;scene.add(g);return g}
 const route=commute(function*(){
  const street=yield* buildStreet({scene,mesh,batch,city,oak,oval,group:groupAt})
  yield
  breach.prepare()
  return street
 })
 const hall=group(),lobby=group(),cab=group(),doors=[],solids=[]
 lobby.visible=false
 const l=(...a)=>mesh(lobby,...a),c=(...a)=>mesh(cab,...a)
 const light=new T.MeshBasicMaterial({color:0xfff4d6})
 function sign(parent,text,x,y,z,w,h,bg='#132537'){
 const cv=document.createElement('canvas');cv.width=768;cv.height=148
 const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,148);ctx.font='bold 78px Arial';ctx.textAlign='center';ctx.fillStyle='#ffedbf';ctx.fillText(text,384,102,720)
 let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
 return mesh(parent,new T.MeshBasicMaterial({map:tex}),x,y,z,w,h,.025)
 }
 for(const j of [-1,1]){
 c(0x667581,j*1.56,1.6,-14.7,.08,3.2,3.4)
 c(0xd3c7ae,j*1.48,1,-14.7,.055,.065,3.3)
 for(const z of [-15.6,-14.6,-13.6])c(steel,j*1.515,1.62,z,.016,3.2,.03)
 for(const z of [-13,-16.4]){
 const door=mesh(scene,0x81919d,j*.74,1.56,z,1.48,3.13,.08)
 doors.push({door,j,front:z===-13})
 }
 l(0xb0b7b9,j*4.48,1.8,-16.4,5.9,3.6,.2)
 l(0x526173,j*7.4,1.9,-24,.16,3.8,15.3)
 for(let z of [-19,-24,-29]){
 l(0xb5aa99,j*5,1.85,z,1,3.7,1)
 solids.push([j*5,z,.5,.5])
 l(0x292f39,j*5,.18,z,1.05,.36,1.05)
 }
 l(oak,j*3.8,.51,-22,3,1.02,1.05)
 l(steel,j*3.8,1.06,-22,3.15,.095,1.18)
 solids.push([j*3.8,-22,1.56,.58,1.108])
 for(let k=-3;k<=3;k++)l(steel,j*3.8+k*.4,.52,-21.46,.019,1,.02)
 }
 c(steel,0,-.035,-14.7,3.2,.07,3.4);c(steel,0,3.15,-14.7,3.2,.1,3.4)
 c(light,0,3.08,-14.7,1.7,.025,1.4)
 l(0x9e9990,0,-.05,-24,15,.1,15.2)
 l(0x66737b,0,3.79,-24,15,.1,15.2)
 for(let i=-7;i<=7;i++){
  l(steel,i,.002,-24,.012,.004,15.2)
  l(steel,0,.002,-24+i,15,.004,.012)
 }
 const frames=new T.Group()
 lobby.add(frames)
 for(let i=-7;i<=7;i++)if(i!==4)mesh(i===1||i===2?frames:lobby,0x192634,i,.36,-31.5,.057,6.8,.1)
 batch(frames)
 for(let x=-6;x<=6;x+=2)l(light,x,3.72,-24,.064,.05,14)
 sign(lobby,'SECURITY   DESK',0,2.86,-30,4.6,.78)
 l(steel,0,.68,-29,4.1,1.36,.8);solids.push([0,-29,2.05,.4,1.43])
 l(oak,0,1.39,-29,4.25,.08,1)
 for(let x of [-1,1])l(0x131825,x,1.66,-29,.68,.43,.075)
 const updateLift=dressLift({cab,hall,lobby,mesh,doors,steel,white,oak,departments})
 const {walls,fixtures,portals,panes,interiors}=buildCorridor({hall,mesh,oval,group:groupAt,texture,steel,white,oak,batch,city})
 const frontage=glazing()
 for(let i=-7;i<7;i++)if(i!==3&&i!==4)panes.push(pane({parent:lobby,material:frontage,x:i+.5,y:1.87,z:-31.515,width:.95,height:3.7,exterior:true}))
 const panels=[...panes.filter(p=>p.rect).map(p=>p.rect),...portals.flatMap(d=>d.stiles)]
 for(const r of solids){
  const [x,z,w,d]=r
  r[1]+=liftZ
  if(w<=1)continue
  // dressLift adds the countertop terminals, plants and card readers.
  const pieces=lobby.children.filter(m=>m.isMesh&&m.position.y>.01&&m.position.y<2.35&&
   Math.abs(m.position.x-x)<w+.1&&Math.abs(m.position.z-z)<d+.1)
  fitDesk(r,lobby,pieces,batch,'lobby',z)
 }
 lobby.position.z=cab.position.z=liftZ
 for(const item of doors)item.door.position.z+=liftZ
 for(const g of [hall,lobby,cab]){
  batch(g)
  g.traverse(m=>{if(m.isMesh)m.receiveShadow=!m.material.transparent})
 }
 const shell=[
  [-6.99,-15.5,.06,7.5,3.55],[6.99,-15.5,.06,7.5,3.55],
  ...[-1,1].flatMap(i=>[
   [i*4.2,liftZ-13,2.8,.1,3.55],[i*1.56,liftZ-14.7,.05,1.7,3.16],
   [i*4.4,liftZ-16.4,2.94,.1,3.57],[i*7.4,liftZ-24,.1,7.6,3.68]
  ]),[-2.25,entrance,5.25,.05,3.75],[6.25,entrance,1.25,.05,3.75]
 ]
 const cabinDoors=doors.map(({door})=>[door.position.x,door.position.z,.74,.06,3.11])
 const breach=lobbyBreach({lobby,mesh,batch,panes,frames})
 const moving=[...panels,...cabinDoors,breach.hull]
 const stationary=[...solids,...fixtures,...walls,...shell]
 const barriers=[...walls,...shell,...moving]
 const lobbyBarriers=[...solids,...shell,...cabinDoors,breach.hull]
 const blockers=[...barriers,...fixtures,...solids]
 // Pathfinding can plan through an openable door regardless of its current
 // position. Runtime movement always obeys the animated collision boxes.
 const leaves=new Set([...cabinDoors,...portals.flatMap(d=>[...d.rectangles,...d.stiles])])
 const planned=blockers.filter(b=>!leaves.has(b))
 const inside=(r,x,z,pad)=>!r.pane?.broken&&!r.station?.collapsed&&Math.abs(x-r[0])<r[2]+pad&&Math.abs(z-r[1])<r[3]+pad
 // Keep exactly the same sample points for thin doors and camera stops.
 // Reject distant walls once per segment, rather than at every 7–8 cm step.
 const inPath=[],tall=[],pillars=[],rayEnd={x:0,z:0}
 const car=elevator()
 function animate(dt,p,sound,crowd=[],grounded=true,blocked){
  for(const door of portals){
   // Use the same safety reversal as for someone standing on the track.
   if(door.closing&&blocked?.(door)){door.update(dt,door,sound);continue}
   const actor=crowd.find(o=>o.hp&&door.obstructed(o.pos))
   door.update(dt,door.obstructed(p)?p:actor?.pos||p,sound)
  }
  car.step(dt,p.x,p.z-liftZ,sound,grounded)
  for(const [idx,{door,j,front}] of doors.entries()){
   door.position.x=j*(.74+1.51*car.gap(front))
   cabinDoors[idx][0]=door.position.x
  }
  updateLift(car.level,car.direction,car.waiting?1:car.destination,car.choosing||car.boarding)
  route.animate(car.arrived,dt,p,sound,crowd.some(o=>o.police&&o.hp&&o.entering))
  const sealed=car.riding&&car.gap(true)===0&&car.gap(false)===0
  lobby.visible=!sealed&&car.arrived
  breach.sync(lobby.visible)
  hall.visible=!sealed&&!car.arrived
 }
 function valid(x,z,planning=false){
  if(!planning&&car.riding)return false
  if(z> -7.62)return (planning||!car.arrived)&&z<7.53&&Math.abs(x)<5.94
  const local=z-liftZ
  if(local< -31.16)return !planning&&car.arrived&&route.valid(x,z)
  if(!planning&&(car.arrived?local> -13.28:local< -16.1))return false
  if(Math.abs(x)>(local< -16.55?7.08:6.66))return false
  return !(planning?planned:blockers).some(r=>inside(r,x,z,.23))
 }
 function clear(a,b){
  if(a.z<entrance||b.z<entrance)return false
  const lobbyShot=car.arrived&&a.z<liftZ-12&&b.z<liftZ-12
  if(!lobbyShot&&a.z> -7.7&&b.z> -7.7)return true
  const tests=nearSegment(lobbyShot?lobbyBarriers:barriers,inPath,a,b,.015)
  if(!tests.length)return true
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.082)
  for(let i=1;i<n;i++){
   const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
   if(tests.some(r=>inside(r,x,z,.015)))return false
  }
  return true
 }
 // Cast a short swept camera ray against the architecture, not the loose
 // furniture. Sampling along the ray avoids skipping the narrow glass leaves.
 function clip(from,to){
  const low=Math.min(from.z,to.z)
  if(low>=-7.65&&Math.max(from.z,to.z)<=7.78&&Math.max(Math.abs(from.x),Math.abs(to.x))<=6.78)return 1
  if(low< -7.65)nearSegment(barriers,inPath,from,to,.117)
  if(low< -8)nearSegment(fixtures,tall,from,to,.16)
  if(low<liftZ-16.6)nearSegment(solids,pillars,from,to,.16)
  const n=Math.ceil(Math.hypot(from.x-to.x,from.z-to.z)/.074)
  for(let i=1;i<=n;i++){
   const u=i/n,x=from.x+(to.x-from.x)*u,z=from.z+(to.z-from.z)*u
   if(car.arrived&&z<entrance+.34){
    if((from.z<apartment-.35&&z>apartment-.32)||!route.valid(x,z,.14,true))return Math.max(0,(i-1)/n)
    continue
   }
   if(z>7.78||z<liftZ-31.29||Math.abs(x)>(z<liftZ-16.6?7.21:6.78)||
     z< -7.65&&inPath.some(r=>inside(r,x,z,.117))||
     z< -8&&tall.some(r=>r[4]>1.3&&inside(r,x,z,.16))||
     z<liftZ-16.6&&pillars.some(r=>r[2]===.5&&inside(r,x,z,.16))){
    return Math.max(0,(i-1)/n)
   }
  }
  return 1
 }
 // Reject shots and strikes through masonry, signage, and furniture. The
 // last few centimetres belong to the window reveal or a moving door seal.
 function glassAt(start,dx,dz,reach,y,margin=.07,vertical=0){
  const hit=castGlass(panes,start,dx,dz,reach,y,margin,vertical)
  if(!hit||hit.pane.door&&hit.pane.axis==='x'&&Math.abs(hit.point.x)>1.22)return null
  rayEnd.x=start.x+hit.dx*hit.distance;rayEnd.z=start.z+hit.dz*hit.distance
  const checks=nearSegment(car.arrived?lobbyBarriers:stationary,inPath,start,rayEnd,.005)
  if(!checks.length)return hit
  for(let t=.04;t<hit.distance-.165;t+=.065){
   const x=start.x+t*hit.dx,z=start.z+t*hit.dz
   if(checks.some(r=>inside(r,x,z,.005)&&y+vertical*t<(r[4]??(r[2]===.5?3.7:1.08))))return null
  }
  return hit
 }
 function zone(p){
  if(p.z<entrance)return route.region(p)
  if(p.z> -8)return departments[car.floor]
  if(p.z<liftZ-16.4)return departments[1]
  if(p.z<liftZ-13)return '엘리베이터'
  if(p.z<= -18)return p.x>3?'여자화장실':p.x< -3?'남자화장실':'승강기 홀'
  if(p.x>2.06)return '회의실'
  if(p.x< -2.06)return '탕비실'
  return '복도'
 }
 return Object.assign(car,{interiors,route,breach,animate,valid,clear,clip,zone,stationary,moving,portals,panes,glassAt,near:p=>portals.find(d=>d.near(p))})
}

// Read the current bounds on every query. Sliding panels and displaced
// desks can change without a floor change or a new spatial index.
export function nearSegment(rects,out,a,b,pad){
 const x0=Math.min(a.x,b.x)-pad,x1=Math.max(a.x,b.x)+pad
 const z0=Math.min(a.z,b.z)-pad,z1=Math.max(a.z,b.z)+pad
 let k=0
 for(const r of rects){
  if(r[0]+r[2]<x0||r[0]-r[2]>x1||r[1]+r[3]<z0||r[1]-r[3]>z1)continue
  out[k++]=r
 }
 out.length=k
 return out
}
