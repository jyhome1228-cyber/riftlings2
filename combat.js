import {Vector3,Quaternion,MathUtils} from 'three'
const down=new Vector3(0,-1,0)
const smooth=MathUtils.smoothstep
export function timing(t){
 // Load, drive, follow through the target, and release back to guard.
 return smooth(t,.14,.43)*(1-smooth(t,.49,1))
}
export function knuckles(torso,arm,elbow,hand,goal,side,t,amount){
 const a=.31,b=.367
 const direction=torso.worldToLocal(goal).sub(arm.position)
 const reach=MathUtils.clamp(direction.length(),.19,a+b-.003)
 direction.normalize()
 const outward=new Vector3(side*(.39+.65*smooth(t,.1,.42)),-.52,-.15)
 outward.addScaledVector(direction,-outward.dot(direction)).normalize()
 const along=(a*a+reach*reach-b*b)/(2*reach)
 const joint=direction.clone().multiplyScalar(along).addScaledVector(outward,Math.sqrt(Math.max(0,a*a-along*along)))
 const forearm=direction.clone().multiplyScalar(reach).sub(joint).normalize()
 const shoulder=new Quaternion().setFromUnitVectors(down,joint.normalize())
 const local=forearm.applyQuaternion(shoulder.clone().invert())
 const hinge=new Quaternion().setFromUnitVectors(down,local)
 arm.quaternion.slerp(shoulder,amount)
 elbow.quaternion.slerp(hinge,amount)
 hand.rotation.y=-side*amount*.9
}
// Keep the supporting leg under the hips and its shoe flat while the other knee lifts.
export function support(thigh,shin,shoe,body,stance,side,turn){
 const reach=MathUtils.clamp(body.position.y-.064,.52,.847)
 const dz=side*.125*stance-body.position.z
 const hip=Math.atan2(dz,reach)
 const flex=Math.acos(MathUtils.clamp((reach*reach+dz*dz-.432**2-.417**2)/(2*.432*.417),-1,1))
 thigh.rotation.x+=(-hip-flex*.49-thigh.rotation.x)*stance
 shin.rotation.x+=(flex-shin.rotation.x)*stance
 thigh.rotation.z+=.078*side*stance
 shoe.rotation.x=-(shin.rotation.x+thigh.rotation.x)*stance
 shoe.rotation.y=side*(.17*stance+.53*turn)
}
