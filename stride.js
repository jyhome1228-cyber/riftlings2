// Distance drives the cycle so the planted foot travels backward in local
// space at the same speed that the root moves forward in world space.
import {MathUtils} from 'three'
const {cos,sin,PI,min,max,hypot}=Math
const {damp,smoothstep:ss}=MathUtils

export function pace(o,dt){
 const w=o.footwork??={x:o.pos.x,z:o.pos.z,phase:0,dx:0,dz:1,run:0,fast:0,lean:0}
 const x=o.pos.x-w.x,z=o.pos.z-w.z,d=hypot(x,z)
 w.x=o.pos.x;w.z=o.pos.z
 const moving=o.moving||o.swing?.running
 const speed=moving&&dt>0?d/dt:0,angle=o.root.rotation.y
 w.run=damp(w.run,ss(speed,2.84,4.18),20,dt)
 w.fast=damp(w.fast,ss(speed,4.38,6.63),16,dt)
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
 body.position.y+=amount*(.009+.074*rebound-.11*oldBob)
 body.position.x+=amount*(.023*cos(a-.51)-.022*sin(a))
 body.position.z+=amount*(.009*sin(2*a-.81)-.021)
 body.rotation.y+=amount*(.092*stride-.132*hip)
 body.rotation.z+=amount*(-.029*sin(a)-.033*cos(a-.47))
 // Shoulder blades trail the pelvis; the neck counters most of the turn.
 const ribs=.30*shoulder-.15*stride
 torso.rotation.y+=amount*ribs
 torso.rotation.z+=amount*(.047*cos(a-.68)-.026*cross)
 const tilt=.024*cos(2*a-.95)+.044*(w.fast-w.lean)
 torso.rotation.x+=amount*tilt
 head.rotation.y+=amount*(.109*hip-.245*shoulder+.081*stride)
 head.rotation.x+=amount*(-tilt*.84+.017*sin(2*a-1.38))
 head.rotation.z-=amount*.021*cos(a-.62)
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
 const swing=drive*(1.049-.027*j)-.059*sin(2*a-.4)+.044
 arm.rotation.x+=amount*(swing-previous)
 arm.rotation.y+=amount*j*(.036*trail-.095*reach)
 arm.rotation.z+=amount*j*(.051-.094*reach+.024*j*sin(a))
 elbow.rotation.x+=amount*(.37*lag-.309*previous+.151*trail+.044*j)
 hand.rotation.set(amount*.11*trail,-j*amount*(.137+.16*lag),j*amount*(.065+.086*reach))
 fingers.rotation.z+=j*amount*(.072*lag+.048*trail)
}
