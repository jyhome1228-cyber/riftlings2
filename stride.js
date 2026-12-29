// Distance drives the cycle so the planted foot travels backward in local
// space at the same speed that the root moves forward in world space.
import {MathUtils} from 'three'
const {cos,sin,PI,min,max,hypot,atan2}=Math
const {damp,smoothstep:ss}=MathUtils

export function pace(o,dt,freeRun=false){
 const w=o.footwork??={x:o.pos.x,z:o.pos.z,phase:0,dx:0,dz:1,run:0,fast:0,lean:0}
 const x=o.pos.x-w.x,z=o.pos.z-w.z,d=hypot(x,z)
 w.x=o.pos.x;w.z=o.pos.z
 const moving=o.moving||o.swing?.running
 const speed=moving&&dt>0?d/dt:0,angle=o.root.rotation.y
 // Measure angular velocity on the short arc, including turns across ±π.
 const yaw=angle-(w.lastAngle??angle)
 w.lastAngle=angle
 const turn=freeRun&&moving?Math.tanh(atan2(sin(yaw),cos(yaw))/max(.001,dt*3.6)):0
 w.bank=damp(w.bank||0,turn,12,dt)
 // A short coast belongs to the skeleton only. Finish the last step even
 // when the player lets go of both keys or reaches a wall.
 if(moving&&freeRun&&w.stop)w.restart=.088
 w.restart=moving&&freeRun?max(0,(w.restart||0)-dt):0
 if(moving||!freeRun)w.stop=null
 else if(!w.stop&&w.run>.41&&w.lastRun){
  w.stop={age:0,run:w.run,fast:w.fast,phase:w.phase,stride:w.lastRun}
 }
 w.lastRun=moving&&freeRun?o.stride:0
 if(w.stop){
  const h=w.stop
  h.age+=dt
  const keep=1-ss(h.age,.018,.255)
  w.run=h.run*keep;w.fast=h.fast*keep
  w.phase=(h.phase+.66*ss(h.age,0,.173))%(2*PI)
  if(!keep)w.stop=null
 }else{
  w.run=damp(w.run,ss(speed,2.84,4.18),20,dt)
  w.fast=damp(w.fast,ss(speed,4.38,6.63),16,dt)
 }
 w.step=.747+.432*w.run+.49*w.fast
 if(o.role==='clean')w.step*=.87
 // Let the chest settle after the hips when the player brakes.
 w.lean=damp(w.lean,w.fast,11,dt)
 if(moving&&d>.0001){
  const dx=(x*cos(angle)-z*sin(angle))/d,dz=(x*sin(angle)+z*cos(angle))/d
  w.dx=damp(w.dx,dx,23,dt)
  w.dz=damp(w.dz,dz,23,dt)
  w.phase=(w.phase+PI*min(d,.24)/w.step)%(2*PI)
 }
 return w
}

// Shift the compression low point into mid-stance. A rising hip before
// the rear heel comes off would force the trailing knee to lock.
export function runTorso(o,w,amount){
 const {body,torso,head}=o
 const a=w.phase,hip=cos(a+.47),shoulder=cos(a+.045)
 const stride=cos(a+.394*w.run),cross=sin(a-.33)
 const oldBob=.5-.5*cos(2*a+.68*w.run-.94*w.fast)
 const rebound=.5-.5*cos(2*a-1.04)
 const spring=w.fast-w.lean
 const brake=w.stop?sin(PI*ss(w.stop.age,0,.193)):0
 body.position.y+=amount*(.009+.074*rebound-.11*oldBob-.027*brake-.012*max(0,spring))
 body.position.x+=amount*(.029*cos(a-.51)-.022*sin(a)+.044*w.bank)
 body.position.z+=amount*(.012*sin(2*a-.81)-.021+.034*spring+.02*brake)
 body.rotation.y+=amount*(.092*stride-.149*hip)
 body.rotation.z+=amount*(-.029*sin(a)-.045*cos(a-.47)-.067*w.bank)
 // Shoulder blades trail the pelvis; the neck counters most of the turn.
 const ribs=.335*shoulder-.15*stride
 torso.rotation.y+=amount*ribs
 torso.rotation.z+=amount*(.064*cos(a-.68)-.032*cross-.108*w.bank)
 const tilt=.032*cos(2*a-.95)+.201*spring-.079*brake
 torso.rotation.x+=amount*tilt
 head.rotation.y+=amount*(.126*hip-.28*shoulder+.081*stride)
 head.rotation.x+=amount*(-tilt*.84+.017*sin(2*a-1.38))
 head.rotation.z+=amount*(.129*w.bank-.032*cos(a-.62))
}

// Recovery eases past both ends of the support line. This term is zero at
// both joins, with derivative -travel at either end. The shoe is already
// moving backward before touching down, instead of skating ahead then
// stopping in a single frame.
export function recovery(u,travel){
 const t=1-u
 return travel*(t*u**6-u*t**6)+.097*ss(u,.48,.79)*(1-ss(u,.79,1))
}

export function runArms(l,w,amount){
 const {arm,elbow,hand,fingers,j}=l
 const a=w.phase,drive=j*cos(a+.165)*w.dz
 const lag=j*cos(a-.154)*w.dz
 const trail=j*sin(a-.31)*w.dz
 const reach=min(1,max(0,.5-drive*.5))
 const previous=j*cos(a+.394*w.run)*(.411+.311*w.run+.431*w.fast)*w.dz
 // The upper arm changes direction first. On the return the elbow opens
 // behind the ribs; the forward hand travels higher, toward the midline.
 const swing=drive*(1.129-.022*j)-.071*sin(2*a-.4)+.016
 arm.rotation.x+=amount*(swing-previous)
 arm.rotation.y+=amount*j*(.048*trail-.083*reach)
 arm.rotation.z+=amount*j*(.069-.088*reach+.032*j*sin(a))
 elbow.rotation.x+=amount*(.402*lag-.309*previous+.21*trail+.031*j-.091*reach)
 hand.rotation.set(amount*.11*trail,-j*amount*(.137+.16*lag),j*amount*(.065+.086*reach))
 fingers.rotation.z+=j*amount*(.072*lag+.048*trail)
}
