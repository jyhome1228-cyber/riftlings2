import * as P from 'cannon-es'
import {Vector3,Quaternion} from 'three'
const world=new P.World({gravity:new P.Vec3(0,-9.81,0),allowSleep:true})
world.solver.iterations=16
world.defaultContactMaterial.friction=.68
const parts=[],joints=[]
function block(x,y,z,w,h,d){
 const body=new P.Body({shape:new P.Box(new P.Vec3(w,h,d)),position:new P.Vec3(x,y,z)})
 world.addBody(body)
 return body
}
const doorBodies=[]
export function prepare(blocks,solids,moving,items=[],windows=[]){
 block(9,-.12,-33,19,.12,41)
 block(0,-.12,-110,10,.12,36)
 for(const [x,z,w,d,height=1.08] of solids)block(x,height*.5,z,w,height*.5,d)
 for(const rect of moving){
  const [x,z,w,d,height]=rect
  const b=new P.Body({type:P.Body.KINEMATIC,shape:new P.Box(new P.Vec3(w,height*.5,d)),position:new P.Vec3(x,height*.5,z)})
  b.pane=rect.pane
  world.addBody(b)
  doorBodies.push({rect,b})
 }
 for(const r of blocks){
  const [x,z,w,d,height=.78]=r
  const b=block(x,height/2,z,w,height/2,d)
  if(r.station){r.station.collider=b;b.station=r.station}
  if(r.item){r.item.mount=b;b.prop=r.item}
 }
 for(const it of items){
  if(it.kind==='laptop'){
   const {x,y,z}=it.node.position
   it.mount=block(x,y+.128,z-.16,.237,.123,.018)
   it.mount.prop=it
   continue
  }
  if(it.kind!=='monitor'&&it.kind!=='pot')continue
  const {x,y,z}=it.node.position
  it.mount=it.kind==='monitor'?block(x,y+.092,z,.404,.238,.035):block(x,y,z,it.halfWidth,it.halfHeight*.86,it.halfDepth)
  it.mount.prop=it
 }
 for(const j of [-1,1])block(j*6.35,1.8,0,.2,1.8,8)
 if(!windows.length){block(0,1.8,8,7,1.8,.05);return}
 // Keep the sill and mullions when a pane shatters. The individual glass
 // bodies use the same per-floor damage state as the breakable doors.
 block(0,.35,7.95,7,.35,.058)
 for(let i=0;i<=10;i++)block(-7+1.4*i,2.14,7.95,.026,1.44,.044)
 for(const pane of windows){
  const {x,y,z}=pane.anchor.position
  const b=block(x,y,z,pane.width/2,pane.height/2,.027)
  b.pane=pane
  doorBodies.push({b,rect:Object.assign([x,z],{pane})})
 }
}
export function collapse(o,a,speed=1){
 o.root.updateMatrixWorld(true)
 const q=new Quaternion(),v=new Vector3()
 function link(node,center,size,mass,parent,angle=1,twist=.45){
 const rot=node.getWorldQuaternion(q),offset=new Vector3(...center)
 const pos=node.getWorldPosition(v).add(offset.clone().applyQuaternion(rot))
 const b=new P.Body({mass,shape:new P.Box(new P.Vec3(...size)),linearDamping:.19,angularDamping:.45,sleepTimeLimit:.6,sleepSpeedLimit:.28})
 b.position.copy(pos);b.quaternion.copy(rot);world.addBody(b)
 b.velocity.set(Math.sin(a)*speed,.17,Math.cos(a)*speed)
 if(parent){
 const joint=new P.Vec3().copy(node.getWorldPosition(v)),axis=new P.Vec3(0,1,0)
 const pivotA=parent.pointToLocalFrame(joint),pivotB=b.pointToLocalFrame(joint)
 const jointLink=new P.ConeTwistConstraint(parent,b,{pivotA,pivotB,axisA:parent.vectorToLocalFrame(axis),axisB:b.vectorToLocalFrame(axis),angle,twistAngle:twist,collideConnected:false})
 joints.push(jointLink)
 world.addConstraint(jointLink)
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
export function clearRagdolls(){
 for(const joint of joints)world.removeConstraint(joint)
 for(const {b} of parts)retrieve(b)
 joints.length=parts.length=0
}
export function restoreBody(b){
 if(b&&!b.world)world.addBody(b)
}
export function syncPanels(){
 for(const {rect,b} of doorBodies){
  if(rect.pane?.broken){
   if(b.world)world.removeBody(b)
   continue
  }
  restoreBody(b)
  if(b.position.x===rect[0]&&b.position.z===rect[1])continue
  b.position.set(rect[0],b.position.y,rect[1])
  b.aabbNeedsUpdate=true
 }
}
export function simulate(dt){
 syncPanels()
 world.step(1/90,dt,7)
 for(const {node,b,offset} of parts){
 const q=new Quaternion().copy(b.quaternion)
 node.position.copy(b.position).sub(offset.clone().applyQuaternion(q))
 node.parent.worldToLocal(node.position)
 node.quaternion.copy(node.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q))
 }
}
// Capture contacts during the solver pass. The caller may safely change
// bodies, unbatch a screen or spawn fragments once the step has finished.
export function toss(node,velocity,it){
 const chair=it.kind==='chair',laptop=it.kind==='laptop',screen=it.kind==='monitor',pot=it.kind==='pot'
 const shape=laptop?new P.Box(new P.Vec3(.238,.014,.155)):it.bulky?new P.Box(new P.Vec3(it.halfWidth,it.halfHeight,it.halfDepth)):
  new P.Sphere(it.title?.094:.085)
 const b=new P.Body({mass:chair?6.4:laptop?1.62:screen?3.2:pot?2.2:.46,shape,
  angularDamping:it.bulky?.3:.57,linearDamping:.033,allowSleep:true,sleepTimeLimit:.52,sleepSpeedLimit:.18})
 if(laptop)b.addShape(new P.Box(new P.Vec3(.238,.136,.009)),new P.Vec3(0,.131,-.169),new P.Quaternion().setFromEuler(-.15,0,0))
 b.prop=it
 b.addEventListener('collide',e=>{
  if(!it.live)return
  const speed=Math.abs(e.contact.getImpactVelocityAlongNormal())
  if(speed<1.62)return
  const offset=e.contact.bi===b?e.contact.ri:e.contact.rj
  const point=new Vector3(b.position.x+offset.x,b.position.y+offset.y,b.position.z+offset.z)
  it.contacts.push({panel:e.body.pane,prop:e.body.prop,station:e.body.station,point,speed})
 })
 b.position.copy(node.position);b.quaternion.copy(node.quaternion)
 b.velocity.copy(velocity)
 const spin=it.dropped?.6:chair?4.2:laptop?6.1:screen?4.15:pot?5.2:10
 b.angularVelocity.set(-velocity.z*spin/9,spin*.34,velocity.x*spin/9+spin*.21)
 world.addBody(b)
 return b
}
export function retrieve(b){if(b?.world)world.removeBody(b)}
