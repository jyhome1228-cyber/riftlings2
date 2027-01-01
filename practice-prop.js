import {Group,Vector3} from 'three'
import {carryFrame} from './motion.js'
import {bodyContact,launchVelocity} from './interact.js'
import {createPropFX} from './props.js'
import {chipShadows} from './debris.js'
import {thud} from './impulse.js'

// Keep the office's monitor, physics bodies and desk slots untouched. The
// two hands follow the ordinary carry pose up to the same release frame.
export function practiceProp({p,coach,state,scene,audio,monitorModel,inside,hit,miss}){
 const node=monitorModel?.clone()||new Group()
 const item={kind:'monitor',label:'모니터',node,bulky:true,halfHeight:.332}
 const debris=new Group(),from=new Vector3(),size=new Vector3(.55,.664,.25)
 let fx,shadow,aim,throwing=false
 function show(spot){
  if(!fx){
   scene.add(node,debris)
   fx=createPropFX(debris,()=>{})
   shadow=chipShadows(debris,1,'Practice monitor contact')
  }
  node.position.set(spot.x,item.halfHeight,spot.z)
  node.rotation.set(0,-.32,0)
  node.visible=true
 }
 function pick(){
  if(!fx||!node.visible||item.broken||item.live||state.holding)return false
  item.start=node.position.clone()
  item.rot=node.quaternion.clone()
  item.owner=p
  state.holding=item
  state.reachTime=.78
  thud(audio,'swish',.33)
  return true
 }
 function toss(heading,pitch,assist){
  if(state.holding!==item||state.throwTime||aim)return false
  aim={heading,pitch,assist}
  if(!state.reachTime)beginThrow()
  return true
 }
 function beginThrow(){
  p.root.rotation.y=aim.heading
  throwing=true
  state.throwTime=.54
 }
 function release(){
  item.owner=state.holding=null
  item.thrower=p
  item.live=true
  const target=aim.assist?coach.pos.clone().setY(1.25):null
  const v=item.velocity=launchVelocity(item,node.position,aim.heading,aim.pitch,target)
  aim=null
  const spin=new Vector3(-v.z/9,.34,v.x/9+.21).multiplyScalar(4.15)
  // At point-blank range release can occur during contact. Even a slow
  // impact must use the detached monitor, never the mounted LCD effect.
  item.b={dislodged:true,position:node.position,quaternion:node.quaternion,angularVelocity:spin}
  thud(audio,'swish',.95)
 }
 function step(dt){
  if(!fx)return
  if(state.holding===item){
   const frame=carryFrame(p,item)
   node.position.copy(frame.position)
   node.quaternion.copy(frame.quaternion)
   state.reachTime=Math.max(0,state.reachTime-dt)
   if(!state.reachTime&&aim&&!state.throwTime)beginThrow()
   if(state.throwTime>0&&state.throwTime<=.23)release()
  }
  if(throwing){
   state.throwTime=Math.max(0,state.throwTime-dt)
   if(!state.throwTime)throwing=false
  }
  if(item.live){
   const pos=node.position,v=item.velocity,spin=item.b.angularVelocity
   from.copy(pos)
   pos.addScaledVector(v,dt)
   pos.y-=4.905*dt*dt
   v.y-=9.81*dt
   node.rotateX(spin.x*dt).rotateY(spin.y*dt).rotateZ(spin.z*dt)
   if(bodyContact(from,pos,coach.pos,true)){
    item.live=false
    fx.breakProp(item,pos,v,audio)
    hit(item)
   }else if(pos.y<item.halfHeight||!inside(pos)){
    item.live=node.visible=false
    item.b=null
    thud(audio,'land',.62)
    miss()
   }
  }
  if(node.visible)shadow.add(node.position,node.quaternion,size,0,1)
  shadow.flush()
  if(item.broken)fx.update(dt)
 }
 function dispose(){
  // Only the debris owns GPU resources. The intact display shares its
  // geometry, atlas and materials with the office.
  if(state.holding===item){
   state.holding=item.owner=null
   state.reachTime=0
  }
  if(throwing)state.throwTime=0
  if(p.haul?.item===item)p.haul=null
  scene.remove(node,debris)
  const materials=new Set()
  debris.traverse(m=>{
   if(!m.isMesh)return
   m.dispose?.()
   m.geometry.dispose()
   materials.add(m.material)
  })
  for(const material of materials)material.dispose()
  fx=null
 }
 return {show,pick,toss,step,dispose}
}
