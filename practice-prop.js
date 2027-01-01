import {Group,Vector3} from 'three'
import {carryFrame} from './motion.js'
import {bodyContact,launchVelocity} from './interact.js'
import {createPropFX} from './props.js'
import {chipShadows} from './debris.js'
import {thud} from './impulse.js'

// Keep the office's monitor, physics bodies and desk slots untouched. The
// two hands follow the ordinary carry pose up to the same release frame.
export function practiceProp({p,coach,state,scene,audio,monitorModel,hit}){
 const node=monitorModel?.clone()||new Group()
 const item={kind:'monitor',label:'모니터',node,bulky:true,halfHeight:.332}
 const debris=new Group(),from=new Vector3(),size=new Vector3(.55,.664,.25)
 let fx,shadow,queued=false
 function place(){
  node.position.set(p.pos.x+.49,item.halfHeight,p.pos.z-.63)
  node.rotation.set(0,-.32,0)
  node.visible=true
 }
 function show(){
  scene.add(node,debris)
  fx=createPropFX(debris,()=>{})
  shadow=chipShadows(debris,1,'Practice monitor contact')
  place()
 }
 function pick(){
  if(!fx||item.broken||item.live||state.holding)return
  item.start=node.position.clone()
  item.rot=node.quaternion.clone()
  item.owner=p
  state.holding=item
  state.reachTime=.78
  thud(audio,'swish',.33)
 }
 function toss(){
  if(state.holding!==item||state.throwTime)return
  if(state.reachTime>0)queued=true
  else state.throwTime=.54
 }
 function release(){
  item.owner=state.holding=null
  item.thrower=p
  item.live=true
  const target=coach.pos.clone().setY(1.25)
  const v=item.velocity=launchVelocity(item,node.position,p.root.rotation.y,0,target)
  const spin=new Vector3(-v.z/9,.34,v.x/9+.21).multiplyScalar(4.15)
  item.b={position:node.position,quaternion:node.quaternion,angularVelocity:spin}
  thud(audio,'swish',.95)
 }
 function step(dt){
  if(!fx)return
  if(state.holding===item){
   const frame=carryFrame(p,item)
   node.position.copy(frame.position)
   node.quaternion.copy(frame.quaternion)
   state.reachTime=Math.max(0,state.reachTime-dt)
   if(!state.reachTime&&queued){queued=false;toss()}
   if(state.throwTime>0&&state.throwTime<=.23)release()
  }
  state.throwTime=Math.max(0,state.throwTime-dt)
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
   }else if(pos.y<item.halfHeight){
    // If the target moved away, restore the prop for another throw.
    item.live=false
    place()
    pick()
   }
  }
  if(node.visible)shadow.add(node.position,node.quaternion,size,0,1)
  shadow.flush()
  if(item.broken)fx.update(dt)
 }
 function dispose(){
  // Only the debris owns GPU resources. The intact display shares its
  // geometry, atlas and materials with the office.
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
