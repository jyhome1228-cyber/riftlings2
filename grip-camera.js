import {MathUtils,Vector3} from 'three'

// Only for the optional side view. Track the line through the two bodies,
// not the hands, so the wind-up doesn't swing the camera through the pair.
export function gripCamera(){
 const focus=new Vector3(),goal=new Vector3(),eye=new Vector3()
 let target,angle,side,until,last,radius,action
 function clear(){target=null}
 function apply(camera,p,hold,time,clip,cue){
  const k=hold.target
  if(!p.hp||p.roll||p.dodge||p.down||p.swing||!k&&(!target||time>until||target.windowFlight)){
   clear();return false
  }
  const first=k&&(k!==target||time>until)
  if(k){
   target=k
   action=hold.throwing?'throw':hold.slamming?'slam':null
   until=time+(action==='throw'?1.13:action==='slam'?.96:.16)
  }
  const dx=target.pos.x-p.pos.x,dz=target.pos.z-p.pos.z
  const span=Math.hypot(dx,dz)
  if(span>5.45){clear();return false}
  const dt=first?0:MathUtils.clamp(time-last,0,.12)
  last=time
  const a=Math.atan2(dx,dz)
  if(first){
   angle=a
   side=(Math.abs(dz)>Math.abs(dx)?p.pos.x*dz:-p.pos.z*dx)>0?-1:1
   radius=2.18
  }else if(k){
   const d=a-angle
   angle+=MathUtils.clamp(Math.atan2(Math.sin(d),Math.cos(d)),-3.7*dt,3.7*dt)
  }
  const x=Math.sin(angle),z=Math.cos(angle)
  const wide=Math.max(0,span-.75)
  const cast=action&&k&&hold.phase===action?MathUtils.smoothstep(hold.progress,.17,.98):0
  const low=k?0:1
  // Begin pulling back before release. Keep the target inside the frame
  // at the far end of a fast arc, including the desk debris below it.
  const lead=action==='throw'?(k?.16*cast:.09):0
  goal.set(p.pos.x+.5*dx+x*lead,1.08-.17*low-(action==='slam'?.16*cast:0),p.pos.z+.5*dz+z*lead)
  if(first)focus.copy(goal)
  else focus.lerp(goal,1-Math.exp(-20*dt))
  const framing=Math.max(2.16+(k?.06:0)+.46*cast+.38*wide+low*.19,
   (span*.5+.87+.35*cast)/(camera.aspect*Math.tan(camera.fov*Math.PI/360)))
  radius=first?framing:MathUtils.damp(radius,framing,17,dt)
  const r=radius+cue.back*.76
  for(let i=0;i<2;i++){
   const sign=i?-side:side
   const retreat=Math.abs(z)>.7?Math.max(.206,-sign*x*Math.sign(z)*.94):.215
   const offset=sign*r*Math.sqrt(1-retreat*retreat),back=-retreat*r+cue.side
   eye.set(focus.x+z*offset+x*back,focus.y+.44+.29*wide+.35*(k?cast:1)+cue.up,focus.z-x*offset+z*back)
   const space=clip(focus,eye)
   if(space<.85)continue
   side=sign
   camera.position.lerpVectors(focus,eye,space)
   camera.lookAt(focus)
   camera.updateMatrixWorld()
   return true
  }
  return false
 }
 return {apply,clear,get target(){return target},get active(){return !!target}}
}
