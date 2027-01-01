import {MathUtils,Vector3} from 'three'

// Optional side view follows the stride before take-off, and keeps the
// inside of the room in view through the second collision and get-up.
export function sprintCamera(){
 const focus=new Vector3(),goal=new Vector3(),eye=new Vector3()
 let target,last,until,side,bearing,radius,attack
 function clear(){target=attack=null}
 function apply(camera,p,npcs,time,clip,cue,clearLane){
  const s=p.swing
  if(!p.hp||p.roll||p.dodge||p.club||p.down&&!s?.dive||s&&(!s.target||!s.momentum&&!s.linked&&!(target===s.target&&time<until&&target.down))){
   clear();return false
  }
  let next=s?.target
  if(!s&&p.sprinting&&p.moving&&(!attack||time>until)){
   const a=p.root.rotation.y,x=Math.sin(a),z=Math.cos(a)
   let best=6.6
   for(const k of npcs){
    if(!k.hp||k.down||k.seatBlend||k.riseAt)continue
    const dx=k.pos.x-p.pos.x,dz=k.pos.z-p.pos.z,d=dx*x+dz*z
    if(d<=0||d>=best||Math.abs(dx*z-dz*x)>.65+.105*d||!clearLane(p.pos,k.pos))continue
    best=d;next=k
   }
  }
  const first=next&&(next!==target||time>until)
  if(next){
   target=next
   attack=s||null
   until=time+(s?(s.dive?.68:1.08):.14)
  }
  if(!target||target.windowFlight||time>until){clear();return false}
  const dx=target.pos.x-p.pos.x,dz=target.pos.z-p.pos.z,span=Math.hypot(dx,dz)
  if(span>7.2){clear();return false}
  const dt=first?0:MathUtils.clamp(time-last,0,.1)
  last=time
  const angle=Math.atan2(dx,dz)
  if(first){
   bearing=angle
   side=(Math.abs(dz)>Math.abs(dx)?p.pos.x*dz:-p.pos.z*dx)>0?-1:1
  }else if(!attack?.done){
   const turn=angle-bearing
   bearing+=MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-2.8*dt,2.8*dt)
  }
  const x=Math.sin(bearing),z=Math.cos(bearing),wide=Math.max(0,span-1)
  const land=s?.dive?MathUtils.smoothstep(s.t,.24,.48)*(1-MathUtils.smoothstep(s.t,.61,.96)):0
  const lift=s?.flyingSide?MathUtils.smoothstep(s.t,0,.29)*(1-MathUtils.smoothstep(s.t,.49,.79)):s?.dive?MathUtils.smoothstep(s.t,0,.16)*(1-MathUtils.smoothstep(s.t,.22,.45)):0
  const weight=target.down?.55:.48
  goal.set(p.pos.x+dx*weight,1.02+.14*lift-.39*land-(target.down?.084:0),p.pos.z+dz*weight)
  const half=camera.aspect*Math.tan(camera.fov*Math.PI/360)
  const desired=Math.max((attack?.dive||attack?.flyingSide?2.59:2.29)+.29*wide,(.55*span+1.11)/half)
  if(first){focus.copy(goal);radius=desired}
  else{
   focus.lerp(goal,1-Math.exp(-18*dt))
   radius=MathUtils.damp(radius,desired,16,dt)
  }
  const r=radius+.68*cue.back
  for(let i=0;i<2;i++){
   const sign=i?-side:side
   const back=-.14*r+cue.side,offset=sign*r*.99
   // A little extra elevation clears low partitions, without looking
   // down on the striking knee as it extends.
   eye.set(focus.x+z*offset+x*back,focus.y+.55+Math.min(1.26,.29*wide)+.51*land+cue.up,focus.z-x*offset+z*back)
   const space=clip(focus,eye)
   if(space<.84)continue
   side=sign
   camera.position.lerpVectors(focus,eye,space)
   camera.lookAt(focus);camera.updateMatrixWorld()
   return true
  }
  return false
 }
 return {apply,clear,get active(){return !!target},get target(){return target}}
}
