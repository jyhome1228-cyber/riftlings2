import {MathUtils,Vector3} from 'three'

// Keep the take-off axis while the hips rotate. Frame the second impact
// independently of the attack clock, including the striker's own landing.
export function kickCamera(){
 const focus=new Vector3(),goal=new Vector3(),eye=new Vector3()
 let target,until,last,x,z,side,radius,dive
 function clear(){target=null}
 function apply(camera,actor,time,clip,cue){
  const s=actor.swing
  if(!actor.hp||actor.roll||actor.dodge||actor.down&&!s?.dive||
     s&&(!s.leg||!s.target?.pos)){
   clear()
   return false
  }
  const first=s&&(target!==s.target||time>until)
  if(s){
   target=s.target
   dive=!!s.dive
   until=time+(dive?.24:.84)
  }
  if(!target||time>until||actor.pos.distanceToSquared(target.pos)>36){clear();return false}
  const dx=target.pos.x-actor.pos.x,dz=target.pos.z-actor.pos.z
  const span=Math.hypot(dx,dz),wide=Math.max(0,span-1)
  const dt=first?0:MathUtils.clamp(time-last,0,.125)
  last=time
  if(first){
   const angle=Math.atan2(dx,dz)
   x=Math.sin(angle);z=Math.cos(angle)
   // Start on the aisle side where possible, away from the exterior wall.
   const across=Math.abs(z)>Math.abs(x)
   side=(across?actor.pos.x*z:-actor.pos.z*x)>0?-1:1
  }
  const low=dive&&s&&MathUtils.smoothstep(s.t,.24,.49)*(1-MathUtils.smoothstep(s.t,.63,.94))
  goal.set(actor.pos.x+.5*dx,(s?.airborne?1.16:1.01)-(low||0)*.43-(target.down?.1:0),actor.pos.z+.5*dz)
  if(first)focus.copy(goal)
  else focus.lerp(goal,1-Math.exp(-15*dt))
  const desired=Math.max(2.62+wide*.32+(s?.airborne?.28:0),(span*.5+1.14)/(camera.aspect*Math.tan(camera.fov*Math.PI/360)))
  radius=first?desired:MathUtils.damp(radius,desired,14,dt)
  const r=radius+cue.back*.65
  for(let i=0;i<2;i++){
   const sign=i?-side:side
   // Keep the lens on the approach side of the sill during an oblique
   // launch. A wider arc here would cross the window on the rebound.
   const retreat=Math.abs(z)>.71?Math.max(.235,-sign*x*Math.sign(z)*.91):.235
   const offset=sign*r*Math.sqrt(1-retreat*retreat),back=-retreat*r+cue.side
   eye.set(focus.x+z*offset+x*back,focus.y+.71+wide*.29+(low||0)*.57+cue.up,focus.z-x*offset+z*back)
   const space=clip(focus,eye)
   if(space<.84)continue
   side=sign
   camera.position.lerpVectors(focus,eye,space)
   camera.lookAt(focus)
   camera.updateMatrixWorld()
   return true
  }
  return false
 }
 return {apply,clear,get active(){return !!target}}
}
