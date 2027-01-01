import {MathUtils} from 'three'

const {min,max,sin,cos,atan2}=Math

// A sprint key pressed on the same tick as a strike still gives the old
// close-range combination. A launch requires a stride in the attack lane.
export function runUp(p,heading){
 return !!(p.sprinting&&p.moving&&p.pace>.45&&p.stride>.55&&cos(p.root.rotation.y-heading)>.72)
}

// Integrate the stride once. Locomotion and target tracking used to both
// advance the hips, even while the knuckles were already at the face.
export function punchTravel(p,dt,move){
 const s=p.swing
 const elapsed=s.t*s.duration,hit=s.contact*s.duration
 const target=s.target?.hp&&!s.target.down?s.target.pos:s.glassAim?.point
 let step
 if(!s.done){
  const left=max(0,hit-elapsed),slice=min(dt,left)
  if(!slice)return
  if(target){
   const dx=target.x-p.pos.x,dz=target.z-p.pos.z
   if(s.t<.29){
    const delta=atan2(dx,dz)-p.root.rotation.y
    p.root.rotation.y+=MathUtils.clamp(atan2(sin(delta),cos(delta)),-3*slice,3*slice)
   }
   const depth=dx*sin(p.root.rotation.y)+dz*cos(p.root.rotation.y)
   const reach=s.glassAim?.615:.855
   // Load the leading foot ahead of the fist. Slow into the last part
   // of the plant without snapping backwards against a close opponent.
   const f=slice/left,share=f*(1+.42*(1-f)*left/hit)
   step=MathUtils.clamp((depth-reach)*share,-.66*slice,7.3*slice)
  }else step=slice*(6.42-2.15*(elapsed+slice*.5)/hit)
 }else{
  const duration=s.duration-hit
  const stop=t=>1-(1-min(1,max(0,(t-hit)/duration)))**3
  step=(stop(elapsed+dt)-stop(elapsed))*(s.landed?.245:s.glassAim?.055:.36)
  if(target)step=min(step,max(0,p.pos.distanceTo(target)-.64))
 }
 if(step)move(p,sin(p.root.rotation.y)*step,cos(p.root.rotation.y)*step)
}

// The torso follows the hips into the kick. Adjust the bearing only during
// push-off and land within arm's reach, even when the stick has been released.
export function sideTravel(p,dt,move){
 const s=p.swing,t=s.t*s.duration,hit=s.contact*s.duration
 const target=s.target?.hp&&!s.target.down?s.target.pos:s.glassAim?.point
 let a=p.root.rotation.y,step
 if(!s.done){
  const left=max(0,hit-t),slice=min(dt,left)
  if(!slice)return
  if(target){
   const dx=target.x-p.pos.x,dz=target.z-p.pos.z
   if(t<.103){
    const delta=atan2(dx,dz)-a
    a+=MathUtils.clamp(atan2(sin(delta),cos(delta)),-2.6*slice,2.6*slice)
    p.root.rotation.y=a
   }
   const depth=dx*sin(a)+dz*cos(a)
   step=MathUtils.clamp((depth-(s.glassAim?.952:1.075))/left,-1.53,7.45)*slice
  }else step=(s.running||s.fast?6.49:4.28)*slice
 }else{
  const glide=u=>1-(1-MathUtils.clamp((u-hit)/.294,0,1))**2
  step=(glide(t+dt)-glide(t))*(s.landed?.587:s.glassAim?.085:.86)
  if(target)step=min(step,max(0,p.pos.distanceTo(target)-.715))
 }
 if(step)move(p,sin(a)*step,cos(a)*step)
}
