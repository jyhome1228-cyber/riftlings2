import {Vector3,Quaternion,MathUtils,Matrix4} from 'three'
import {fistLength} from './contact.js'
const {smoothstep:smooth,clamp}=MathUtils
const hinge=new Vector3(1,0,0),up=new Vector3(0,1,0)
const axis=new Vector3(),aim=new Vector3(),side=new Vector3(),normal=new Vector3(),upper=new Vector3()
const basis=new Matrix4(),rot=new Quaternion(),joint=new Quaternion()

export function timing(t){
 // The hit event is at .43. Hold the drive briefly then brake into guard.
 return smooth(t,.135,.43)*(1-smooth(t,.493,.922))
}

// Two fixed-length segments with one flexion axis. The pole specifies which
// way the elbow or knee points. This keeps both wrists on a rigid heavy prop.
export function bend(first,second,target,pole,a,b,sign,weight=1){
 if(weight<=0)return
 aim.copy(target).sub(first.position)
 const length=aim.length()
 if(length<1e-6)return
 const reach=clamp(length,Math.abs(a-b)+.04,a+b-.0008)
 aim.multiplyScalar(1/length)
 side.copy(pole).addScaledVector(aim,-pole.dot(aim))
 if(side.lengthSq()<1e-6){
  const safe=Math.abs(aim.y)>.88?hinge:up
  side.copy(safe).addScaledVector(aim,-safe.dot(aim))
 }
 side.normalize()
 const along=(a*a-b*b+reach*reach)/(2*reach)
 upper.copy(aim).multiplyScalar(along).addScaledVector(side,Math.sqrt(Math.max(0,a*a-along*along))).multiplyScalar(-1/a)
 axis.crossVectors(side,aim).multiplyScalar(sign)
 normal.crossVectors(axis,upper)
 rot.setFromRotationMatrix(basis.makeBasis(axis,upper,normal))
 const flex=Math.acos(clamp((reach*reach-a*a-b*b)/(2*a*b),-1,1))
 joint.setFromAxisAngle(hinge,sign*flex)
 first.quaternion.slerp(rot,weight)
 second.quaternion.slerp(joint,weight)
}

const guard=new Vector3(),tip=new Vector3()
const pole=new Vector3(),contact=new Vector3(),ankle=new Vector3(),heel=new Quaternion(),flat=new Quaternion(),start=new Quaternion()
export function knuckles(torso,arm,elbow,hand,goal,j,t,amount){
 const open=smooth(t,.06,.302)*(1-smooth(t,.539,.734))
 pole.set(j*(.56+.74*open),-.88+.58*open,-.063)
 // Keep the elbow outside the fist in the fighter frame even when the
 // ribs rotate past the target. A chest-local pole would swing it forward.
 const turn=.18*open+.52*smooth(t,.267,.414)*(1-smooth(t,.444,.571))
 joint.copy(torso.parent.quaternion).multiply(torso.quaternion).invert()
 pole.applyQuaternion(rot.identity().slerp(joint,turn))
 torso.worldToLocal(contact.copy(goal))
 // Blend in Cartesian space, then solve once. Slerping the shoulder
 // directly across a half turn can choose opposite arcs on two frames.
 const end=.29+fistLength
 guard.set(0,-1,0).applyQuaternion(arm.quaternion)
 tip.set(0,-end,0).applyQuaternion(elbow.quaternion).applyQuaternion(arm.quaternion)
 tip.addScaledVector(guard,.31).add(arm.position)
 contact.lerp(tip,1-amount)
 pole.lerp(guard.set(j*.264,-1,-.33),1-open)
 bend(arm,elbow,contact,pole,.31,end,-1)
 hand.rotation.y=-j*amount*.46
}

// The sole is placed in the fighter's frame and the hip rotates around
// it, instead of dragging the planted shoe along with the pelvis.
export function support(thigh,shin,shoe,body,x,y,z,yaw,pitch=0,weight=1,kneeUp=0){
 if(weight<=0)return
 // Blend the foot in the root frame. Blending in the already interpolated
 // shin frame makes the ankle rotate twice on a partially extended kick.
 if(weight<1)start.copy(body.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).multiply(shoe.quaternion)
 rot.copy(body.quaternion).invert()
 ankle.set(x,y,z).sub(body.position).applyQuaternion(rot)
 pole.set(Math.sin(yaw)*.65,kneeUp*1.48,1-kneeUp*.87).applyQuaternion(rot)
 bend(thigh,shin,ankle,pole,.432,.417,1,weight)
 heel.copy(body.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
 flat.setFromAxisAngle(up,yaw).multiply(joint.setFromAxisAngle(hinge,pitch))
 shoe.quaternion.copy(heel).multiply(weight<1?start.slerp(flat,weight):flat)
}
