import {Vector3,MathUtils,Quaternion,Euler} from 'three'
const {abs,atan2,cos,hypot,max,min,sin,PI,sqrt}=Math
const {smoothstep:ss,lerp}=MathUtils
const height=3.84, edge=7.97, radius=.254

// Only the ten upper-floor office bays open onto this drop. In particular,
// a broken sliding door and the lobby's street-level frontage never qualify.
export function openingAt(windows,x,floor){
 if(floor<2||floor>7)return null
 return windows.find(w=>w.exterior&&!w.door&&w.axis==='x'&&w.broken&&
  abs(w.anchor.position.z-edge)<.02&&abs(x-w.anchor.position.x)<w.width*.5-radius)
}

export function throwLane(p,k,windows,floor,yaw,blocks,people){
 if(!k||!k.hp||!p.hp||k.down||k.pos.z<5.44||k.pos.z>7.6)return null
 const dx=k.pos.x-p.pos.x,dz=k.pos.z-p.pos.z,d=hypot(dx,dz)
 if(d<.4||d>.81||dz<d*.69||dx*sin(yaw)-dz*cos(yaw)<d*.81)return null
 const depth=edge-k.pos.z,slope=dx/dz,x=k.pos.x+slope*depth
 const pane=openingAt(windows,x,floor)
 if(!pane)return null
 // Check the shoulders on both sides of the frame and the intervening desks.
 const margin=pane.width*.5-.24
 if(abs(x-pane.anchor.position.x)+abs(slope)*.165>margin)return null
 const steps=Math.ceil(depth/.09)
 for(let i=1;i<=steps;i++){
  const z=k.pos.z+i*depth/steps,a=k.pos.x+slope*(z-k.pos.z)
  if(blocks.some(([cx,cz,w,h])=>abs(cx-a)<w+.204&&abs(cz-z)<h+.19)||
   people.some(o=>o!==k&&o!==p&&o.hp&&!o.down&&hypot(o.pos.x-a,o.pos.z-z)<.44))return null
 }
 return {x,slope,pane}
}

// The pelvis travels over a 70 cm sill before accelerating downwards.
// Pose offsets are in the actor's own body frame, preserving bone lengths.
const rot=new Quaternion(),euler=new Euler()
function pose(node,initial,u,x,y,z){
 node.quaternion.slerpQuaternions(initial,rot.setFromEuler(euler.set(x,y,z)),u)
}
export function startFall(actor,level,slope,thrown){
 const origin=actor.pos.clone(),heading=actor.root.rotation.y
 const {body,torso,head,limbs}=actor
 const start=body.position.clone()
 const joints=[body,torso,head,...limbs.flatMap(l=>[l.arm,l.elbow,l.thigh,l.knee,l.shoe])]
 const rest=joints.map(j=>j.quaternion.clone())
 const travel=thrown?.17+(edge-origin.z)*.138:.355
 const speed=thrown?4.72:2.37
 const ground=-(level-1)*height
 const duration=travel+sqrt((1.46-ground)/4.905)
 const aim=atan2(slope,1)+(thrown?PI:0)
 const angle=atan2(sin(aim-heading),cos(aim-heading))
 let t=0
 function advance(dt){
  t=min(duration,t+dt)
  const u=min(t/travel,1),through=ss(u,0,1),flight=max(0,t-travel)
  const crossed=ss(flight,0,.34)
  const z=lerp(origin.z,edge+.32,u*(1.29-.29*u))+flight*speed
  const x=origin.x+(z-origin.z)*slope
  const y=.774*through-4.905*flight*flight
  actor.pos.set(x,y,z)
  actor.root.rotation.y=heading+angle*through+.47*flight
  const flex=ss(u,0,.84),weight=ss(t,0,.235)
  const roll=thrown?-1:1
  body.position.lerpVectors(start,new Vector3(0,.902-.084*flex,0),weight)
  pose(body,rest[0],weight,roll*(.92*flex+.961*crossed+.48*flight),.18*sin(t*4),-.24*cos(3*t))
  pose(torso,rest[1],weight,.261+.219*sin(t*7),.188*cos(6*t),.14*sin(t*5))
  pose(head,rest[2],weight,-.318+.17*sin(6*t),.255*cos(t*5),.132)
  for(const [i,l] of limbs.entries()){
   const j=l.j,a=3+i*5,beat=sin(7*t+j*1.5)
   pose(l.arm,rest[a],weight,-1.26+.49*beat,0,j*(.414+.785*crossed+.233*beat))
   pose(l.elbow,rest[a+1],weight,-.654+.426*cos(t*9+j),0,0)
   pose(l.thigh,rest[a+2],weight,-.854-.49*beat-.16*flex,0,j*.143)
   pose(l.knee,rest[a+3],weight,1.347+.61*beat,0,0)
   pose(l.shoe,rest[a+4],weight,.17+.18*beat,0,0)
   l.fingers.rotation.z=lerp(l.fingers.rotation.z,-j*.21,weight);l.curl?.()
  }
  return t>=duration
 }
 const eye=new Vector3(),aimPoint=new Vector3(),startView=new Quaternion()
 function frame(camera){
  // Keep the angle of play until the stumble, then glide through the very
  // same opening, looking down from the ledge rather than through a wall.
  const u=ss(t,0,.38),outside=ss(t,.32,.8)
  startView.copy(camera.quaternion)
  eye.set(origin.x,2.07,lerp(6.91,8.87,outside))
  camera.position.lerp(eye,u)
  aimPoint.copy(actor.pos);aimPoint.y+=.79;aimPoint.z+=.37
  camera.lookAt(aimPoint)
  camera.quaternion.slerp(startView,1-u)
  camera.updateMatrixWorld()
 }
 return {advance,frame,get time(){return t},duration}
}

// A short two-hand shove continues after the grip opens. The opponent has
// their own trajectory; the player's yaw and the camera are left untouched.
export function shovePose(p,t){
 const w=ss(t,0,.079)*(1-ss(t,.095,.39))
 if(!w||p.hit>0||p.down||p.swing)return
 p.torso.rotation.x+=.27*w
 for(const l of p.limbs){
  pose(l.arm,l.arm.quaternion,w,-1.82,0,-.108*l.j)
  pose(l.elbow,l.elbow.quaternion,w,-.119,0,0)
  l.fingers.rotation.z=-l.j*.19;l.curl?.()
 }
}

// The same street strip, parked cars and lower storeys are viewed from
// different heights. Batch once and only expose them after a real break.
export function dropView(room,mesh,batch,group){
 const deck=group(room),cladding=group(room)
 function road(...a){mesh(deck,...a)}
 function facade(...a){mesh(cladding,...a)}
 road(0x666d72,0,-.14,20,54,.18,25)
 road(0xa39e94,0,-.04,9.81,54,.096,3.61)
 road(0xb8b7b2,0,-.017,11.54,54,.08,.16)
 for(let i=-12;i<=12;i++){
  road(0x878883,i*1.65,.012,9.79,.015,.006,3.52)
  road(0xe5d5a8,i*3.5,-.032,16.23,1.96,.019,.142)
  road(0xe8e8df,i*3.5,-.033,12.04,2.8,.02,.087)
 }
 for(const [x,z,color] of [[-8,13.91,0x223748],[-1.6,14.11,0xdddeda],[5.77,13.68,0x39464c],[1.84,18.33,0x6a3432]]){
  road(0x484c50,x,.024,z,4.35,.21,1.77)
  road(color,x,.548,z,4.21,.811,1.75)
  road(0x354354,x-.085,1.08,z,2.742,.479,1.616)
  road(color,x-.095,1.337,z,2.117,.08,1.552)
  for(const s of [-1,1])road(0xfdf1cd,x+2.11,.72,z+s*.57,.037,.204,.42)
 }
 for(let n=1;n<7;n++){
  const y=-height*n
  facade(0x455459,0,y+1.85,7.94,14,3.84,.11)
  facade(0x81959c,0,y+1.98,8,14,2.74,.025)
  for(let i=0;i<=10;i++)facade(0x36434a,-7+i*1.4,y+1.95,8.03,.071,3.76,.058)
  facade(0x818582,0,y+3.732,8.015,14,.208,.224)
 }
 batch(deck);batch(cladding)
 deck.visible=cladding.visible=false
 return (floor,visible)=>{
  deck.visible=cladding.visible=visible&&floor>1
  deck.position.y=-(floor-1)*height
 }
}
