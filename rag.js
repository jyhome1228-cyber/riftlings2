import * as P from 'cannon-es'
import {Vector3,Quaternion} from 'three'
const world=new P.World({gravity:new P.Vec3(0,-9.81,0),allowSleep:true})
world.solver.iterations=16
world.defaultContactMaterial.friction=.68
const parts=[]
function block(x,y,z,w,h,d){
 world.addBody(new P.Body({shape:new P.Box(new P.Vec3(w,h,d)),position:new P.Vec3(x,y,z)}))
}
export function prepare(blocks,solids){
 block(0,-.12,-12,8,.12,20);for(const [x,z,w,d] of solids)block(x,.54,z,w,.54,d)
 for(const [x,z,w,d] of blocks)block(x,.39,z,w,.39,d)
 for(const j of [-1,1]){block(j*6.35,1,0,.2,1,8);if(j>0)block(0,1,8,7,1,.05);block(j*4.2,1,-8,2.8,1,.05)}
}
export function collapse(o,a){
 o.root.updateMatrixWorld(true)
 const q=new Quaternion(),v=new Vector3()
 function link(node,center,size,mass,parent,angle=1,twist=.45){
 const rot=node.getWorldQuaternion(q),offset=new Vector3(...center)
 const pos=node.getWorldPosition(v).add(offset.clone().applyQuaternion(rot))
 const b=new P.Body({mass,shape:new P.Box(new P.Vec3(...size)),linearDamping:.19,angularDamping:.45,sleepTimeLimit:.6,sleepSpeedLimit:.28})
 b.position.copy(pos);b.quaternion.copy(rot);world.addBody(b)
 b.velocity.set(Math.sin(a)*1.1,.24,Math.cos(a)*1.1)
 if(parent){
 const joint=new P.Vec3().copy(node.getWorldPosition(v)),axis=new P.Vec3(0,1,0)
 const pivotA=parent.pointToLocalFrame(joint),pivotB=b.pointToLocalFrame(joint)
 world.addConstraint(new P.ConeTwistConstraint(parent,b,{pivotA,pivotB,axisA:parent.vectorToLocalFrame(axis),axisB:b.vectorToLocalFrame(axis),angle,twistAngle:twist,collideConnected:false}))
 }
 parts.push({node,b,offset});return b
 }
 const hip=link(o.body,[0,0,0],[.17,.084,.12],9)
 const chest=link(o.torso,[0,.33,0],[.196,.23,.122],23,hip,.46)
 link(o.head,[0,.18,0],[.105,.14,.115],5,chest,.58)
 for(const {arm,elbow,thigh,knee} of o.limbs){
 let upper=link(arm,[0,-.15,0],[.068,.15,.066],3,chest,1.65)
 link(elbow,[0,-.2,0],[.056,.21,.06],2,upper,1.38)
 let leg=link(thigh,[0,-.21,0],[.083,.205,.084],8,hip,1.02)
 link(knee,[0,-.23,0],[.071,.23,.079],5,leg,1.17)
 }
 chest.applyImpulse(new P.Vec3(Math.sin(a)*43,6,Math.cos(a)*43),new P.Vec3(.1,.19,.02))
}
export function simulate(dt){

 world.step(1/90,dt,7)
 for(const {node,b,offset} of parts){
 const q=new Quaternion().copy(b.quaternion)
 node.position.copy(b.position).sub(offset.clone().applyQuaternion(q))
 node.parent.worldToLocal(node.position)
 node.quaternion.copy(node.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q))
 }
}
export function toss(node,velocity){
 const b=new P.Body({mass:.46,shape:new P.Sphere(.094),angularDamping:.57})
 b.position.copy(node.position);b.velocity.copy(velocity);b.angularVelocity.set(10,4,5);world.addBody(b)
 return b
}
export function retrieve(b){world.removeBody(b)}
