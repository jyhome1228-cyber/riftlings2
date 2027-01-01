import {MathUtils,Vector3} from 'three'

// Optional side view. Keep a single line of action across left and right
// hands. Follow both centres of mass, never a fist or a flying prop.
export function punchCamera(){
 const focus=new Vector3(),eye=new Vector3(),goal=new Vector3()
 let target,side=-1,last=0,until=0,angle=0,radius=0
 function clear(){target=null}
 function apply(camera,actor,time,clip,cue){
  const s=actor.swing
  if(actor.roll||actor.dodge||actor.down||!actor.hp||s&&!s.type?.endsWith('훅')){
   clear()
   return false
  }
  const lock=s?.target?.pos&&s.target
  const first=lock&&(time>until||target!==lock)
  if(lock){
   target=lock
   until=time+.44
   if(first)side=-1
  }
  if(!target)return false
  if(target.flight?.deskImpact)until=Math.max(until,time+.56)
  if(time>until||actor.pos.distanceToSquared(target.pos)>20){clear();return false}
  const dt=MathUtils.clamp(time-last,0,.12)
  last=time
  const dx=target.pos.x-actor.pos.x,dz=target.pos.z-actor.pos.z
  const span=Math.hypot(dx,dz)
  const bearing=Math.atan2(dx,dz)
  const delta=Math.atan2(Math.sin(bearing-angle),Math.cos(bearing-angle))
  if(first)angle=bearing
  else if(span>.35)angle+=MathUtils.clamp(delta,-2.7*dt,2.7*dt)
  const x=Math.sin(angle),z=Math.cos(angle)
  const falling=!!target.down||!target.hp
  goal.set(actor.pos.x+.5*dx,falling?.92:1.07,actor.pos.z+.5*dz)
  if(first)focus.copy(goal)
  else focus.lerp(goal,1-Math.exp(-16*dt))
  const wide=Math.max(0,span-1)
  const desired=Math.max(2.15+wide*.38,(span*.5+.86)/(camera.aspect*Math.tan(camera.fov*Math.PI/360)))
  radius=first?desired:MathUtils.damp(radius,desired,14,dt)
  const r=radius+cue.back*.68
  for(let i=0;i<2;i++){
   const sign=i?-side:side
   const offset=sign*r*.983
   const back=-.18*r+cue.side
   eye.set(focus.x+z*offset+x*back,focus.y+.38+wide*.23+cue.up,focus.z-x*offset+z*back)
   const space=clip(focus,eye)
   if(space<.82)continue
   side=sign
   camera.position.lerpVectors(focus,eye,space)
   camera.lookAt(focus)
   camera.updateMatrixWorld()
   return true
  }
  return false
 }
 return {clear,apply}
}
