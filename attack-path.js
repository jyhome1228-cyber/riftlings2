import {MathUtils} from 'three'

// An unalerted sitter faces the desk, even when their head turns to talk.
export function isRearOpener(attacker,target){
 if(!target||target.seatBlend<.86||!target.seatBlend||target.riseAt||target.count||target.down)return false
 const x=attacker.pos.x-target.pos.x,z=attacker.pos.z-target.pos.z,a=target.root.rotation.y
 return x*Math.sin(a)+z*Math.cos(a)<-.28*Math.hypot(x,z)
}
export function flightSpeed(s){
 const weight=MathUtils.smoothstep(s.t,.27,.96)
 return MathUtils.lerp(s.fast?5.6:3.55,.68,weight)
}
