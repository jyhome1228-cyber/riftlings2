import {MathUtils,Vector3} from 'three'

// Side view starts wide enough to show the backswing. Keep its bearing on
// contact, then move the focal point toward the landing, not the club head.
export function swingCamera(){
 const focus=new Vector3(),goal=new Vector3(),eye=new Vector3()
 let target,stroke,side,x,z,radius,last,until,contact
 function clear(){target=stroke=null}
 function apply(camera,p,time,clip,cue){
  const s=p.swing
  if(!p.hp||p.roll||p.dodge||p.down||!p.club||s&&(!s.club||!s.target?.pos)){
   clear();return false
  }
  const first=s&&(!target||time>until||stroke!==s)
  if(first){
   const a=p.root.rotation.y
   x=Math.sin(a);z=Math.cos(a)
   if(!target||time>until)side=(Math.abs(z)>Math.abs(x)?p.pos.x*z:-p.pos.z*x)>0?-1:1
   stroke=s;target=s.target;contact=null
  }
  if(!target)return false
  if(s&&contact===null){
   const struck=s.trace?.hits.values().next().value
   if(struck){
    target=s.trace.hits.has(target)?target:struck
    contact=time;until=time+1.29
   }else until=time+.06
  }
  const dx=target.pos.x-p.pos.x,dz=target.pos.z-p.pos.z
  const span=Math.hypot(dx,dz)
  if(time>until||target.windowFlight||span>6.5){clear();return false}
  const dt=first?0:MathUtils.clamp(time-last,0,.12)
  last=time
  const high=stroke.style==='overhead',mop=stroke.weapon.userData.kind==='mop'
  const release=contact===null?0:MathUtils.smoothstep(time-contact,0,.23)
  const wind=high?1-MathUtils.smoothstep(stroke.t,.28,.54):0
  const lead=.22+(mop?.13:0)
  const margin=Math.max(0,span-1.76)
  goal.set(p.pos.x+MathUtils.lerp(x*lead,.53*dx,release),
   1.15+.41*wind-.16*release,p.pos.z+MathUtils.lerp(z*lead,.53*dz,release))
  const desired=Math.max(2.71+(mop?.19:0)+.24*wind+.27*margin+.17*release,
    Math.max(2.12+(mop?.24:0),.5*span+1.17)/(camera.aspect*Math.tan(camera.fov*Math.PI/360)))
  if(first){focus.copy(goal);radius=desired}
  else{focus.lerp(goal,1-Math.exp(-19*dt));radius=MathUtils.damp(radius,desired,17,dt)}
  const r=radius+cue.back*.72
  for(let i=0;i<2;i++){
   const sign=i?-side:side
   const retreat=Math.abs(z)>.72?Math.max(.12,-sign*x*Math.sign(z)*.98):.13
   const offset=sign*r*Math.sqrt(1-retreat*retreat),back=-retreat*r+cue.side
   eye.set(focus.x+z*offset+x*back,focus.y+.34+.62*release+.17*margin+cue.up,focus.z-x*offset+z*back)
   const space=clip(focus,eye)
   if(space<.84)continue
   side=sign
   camera.position.lerpVectors(focus,eye,space)
   camera.lookAt(focus);camera.updateMatrixWorld()
   return true
  }
  return false
 }
 return {apply,clear,get target(){return target},get active(){return !!target}}
}
