import {Vector3,MathUtils} from 'three'

export function furniture(it){
 return it?.kind==='chair'||it?.kind==='monitor'
}

// Optional side view. Anchor the pickup to the item, then turn with the
// player and hold the bearing at release. Transfer focus to a struck body
// instead of following the broken casing as it falls to the ground.
export function furnitureCamera(){
 const focus=new Vector3(),goal=new Vector3(),eye=new Vector3()
 let item,target,bearing,side,radius,until,previous,released,aligned
 function clear(){item=target=null}
 function release(it,time){
  if(it!==item)return
  if(it.dropped){clear();return}
  released=time;until=time+1.24
  bearing=Math.atan2(it.velocity.x,it.velocity.z)
 }
 function contact(it,actor,time){
  if(item!==it)return
  target=actor;until=time+(actor?1.28:.58)
 }
 function apply(camera,p,holding,reach,wind,yaw,time,clip,cue){
  if(!p.hp||p.roll||p.dodge||p.down||p.swing||p.club||holding&&!furniture(holding)){
   clear();return false
  }
  const first=holding&&holding!==item
  if(first){
   item=holding;target=null;released=null;until=Infinity
   const dx=item.start.x-p.pos.x,dz=item.start.z-p.pos.z
   // Choose a view across the pickup with room to pivot towards the aim.
   bearing=Math.atan2(dx,dz)
   // Chairs sit in front of high desk partitions. Look across the
   // aisle from the open side so the seat stays visible below the hands.
   side=Math.abs(dx)>Math.abs(dz)?Math.sign(dx)*(item.kind==='chair'?-1:1):p.pos.x*dz>0?-1:1
   previous=time;aligned=false
  }
  if(!item)return false
  if(time>until||(!holding&&released===null)||target?.windowFlight){clear();return false}
  const dt=MathUtils.clamp(time-previous,0,.12)
  previous=time
  const launch=released!==null
  const chair=item.kind==='chair'
  const lift=MathUtils.smoothstep(.78-reach,.32,.81)
  if(!launch){
   const turn=Math.PI-yaw-bearing
   const delta=Math.atan2(Math.sin(turn),Math.cos(turn))
   // Minimise the orbit for a turn back across the pickup point.
   if(lift>.08&&!aligned){
    aligned=true
    if(Math.abs(delta)>Math.PI*.57){bearing+=Math.PI;side=-side}
   }else if(aligned)bearing+=delta*(1-Math.exp(-9*dt*lift))
  }
  const x=Math.sin(bearing),z=Math.cos(bearing)
  const h=chair?1.24:1.13
  let span=0
  if(launch){
   const end=target?.pos||item.node.position
   span=Math.hypot(end.x-p.pos.x,end.z-p.pos.z)
   if(span>8.75){clear();return false}
   goal.lerpVectors(p.pos,end,.55)
   goal.y=MathUtils.lerp(h,1,MathUtils.smoothstep(time-released,0,.33))
  }else{
   goal.lerpVectors(p.pos,item.node.position,.38*(1-lift))
   goal.addScaledVector(eye.set(x,0,z),lift*(wind?.52:.13))
   goal.y=MathUtils.lerp(.97,h,lift)
  }
  const half=camera.aspect*Math.tan(camera.fov*Math.PI/360)
  const desired=Math.max((chair?2.91:2.64)+.15*span, (1.27+.55*span)/half)
  if(first){focus.copy(goal);radius=desired}
  else{
   focus.lerp(goal,1-Math.exp(-dt*(launch?21:13)))
   radius=MathUtils.damp(radius,desired,18,dt)
  }
  const r=radius+.67*cue.back
  for(let i=0;i<2;i++){
   const sign=i?-side:side
   const back=-r*(.17*lift+.15*(1-lift)*Math.sign(x||1)*(chair?-1:1))+cue.side,offset=sign*r*.985
   eye.set(focus.x+z*offset+x*back,
    focus.y+.51+.82*(1-lift)+Math.min(.91,span*.22)+cue.up,focus.z-x*offset+z*back)
   const space=clip(focus,eye)
   if(space<.82)continue
   side=sign
   camera.position.lerpVectors(focus,eye,space)
   camera.lookAt(focus);camera.updateMatrixWorld()
   return true
  }
  return false
 }
 return {apply,clear,release,contact,get target(){return target},get active(){return !!item}}
}
