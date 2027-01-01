import {Vector3,MathUtils,Mesh,RingGeometry,MeshBasicMaterial} from 'three'
import {WALK_SPEED,RUN_SPEED,inPickupReach} from './interact.js'

const {sin,cos,atan2,hypot,min,max,PI}=Math
const {clamp,damp}=MathUtils
export const stations={
 coffee:new Vector3(2.9,0,.27),
 bat:new Vector3(1.35,0,4.23),
 monitor:new Vector3(-2.9,0,1.42)
}
export function reachable(who,kind,yaw){
 const at=stations[kind]
 const dx=at.x-who.x,dz=at.z-who.z,d=hypot(dx,dz)
 return kind==='bat'?d<1.42:inPickupReach(d,(dx*sin(yaw)-dz*cos(yaw))/max(.02,d),kind==='monitor')
}

// Apply the same walls, furniture and body clearance to both sparring partners.
export function keepOnMat(o,opponent,state){
 function keepAway(spot,r){
  const x=o.pos.x-spot.x,z=o.pos.z-spot.z,d=hypot(x,z)
  if(d>=r)return
  o.pos.x=spot.x+(d?x/d:1)*r
  o.pos.z=spot.z+(d?z/d:0)*r
 }
 if(opponent)keepAway(opponent.pos,.67)
 keepAway(stations.coffee,.44)
 if(state.onMat)keepAway(stations.monitor,.57)
 o.pos.x=clamp(o.pos.x,-4.1,4.1)
 o.pos.z=clamp(o.pos.z,-1.1,5.6)
}

// Same camera-relative stride, pivot and acceleration as the office.
export function walkMat(p,coach,state){
 function move(o,x,z){
  o.pos.x+=x;o.pos.z+=z
  if(o===p)keepOnMat(p,coach,state)
 }
 function walk(dt,{x,y,sprint,yaw,pitch},drinking){
  const {guarded,holding,reachTime,throwTime}=state
  const power=min(1,hypot(x,y)),moving=power>.12&&!p.swing&&!drinking
  const run=moving&&sprint&&!throwTime&&!reachTime&&!guarded
  const heading=PI-yaw-(run?atan2(x,y):0)
  const target=reachTime&&holding&&(!holding.bulky||reachTime>.21)?
   atan2(holding.start.x-p.pos.x,holding.start.z-p.pos.z):heading
  const delta=atan2(sin(target-p.root.rotation.y),cos(target-p.root.rotation.y))
  state.look=damp(state.look,clamp(delta,-1.18,1.18),18,dt)
  state.tilt=damp(state.tilt,pitch-.15,15,dt)
  if(!p.swing&&!throwTime&&!drinking)p.root.rotation.y+=delta*(1-Math.exp(-dt*(run?18:reachTime?12:9)))
  p.pace=damp(p.pace||0,run?1:0,run?23:25,dt)
  const ox=p.pos.x,oz=p.pos.z
  if(moving){
   const a=yaw+atan2(x,y)
   const factor=reachTime?.12:throwTime?.22:holding?.bulky?.69:guarded?.68:1
   const length=(WALK_SPEED+(RUN_SPEED-WALK_SPEED)*p.pace)*dt*power*factor
   move(p,sin(a)*length,-cos(a)*length)
  }
  const distance=hypot(p.pos.x-ox,p.pos.z-oz)
  p.moving=distance>.0001
  p.sprinting=run&&p.moving
  p.stride=damp(p.stride||0,p.moving?1:0,13,dt)
  p.phase+=dt*(9+4*p.pace)*p.stride
  return distance
 }
 return {move,walk}
}

const names={coffee:'커피',bat:'방망이',monitor:'모니터',coach:'코치'}
const heights={coffee:1.17,bat:1.24,monitor:.87,coach:2.06}
export function goalMarker(scene,tag){
 const ring=new Mesh(new RingGeometry(.44,.485,48),new MeshBasicMaterial({color:0xff991c}))
 ring.rotation.x=-PI*.5
 scene.add(ring)
 const point=new Vector3()
 let prev=''
 function update(kind,pos,camera,p,yaw,ready){
  tag.hidden=!kind
  ring.visible=!!kind
  if(!kind)return
  ring.position.copy(pos).y=.012
  ring.material.color.setHex(ready?0x88f1ff:0xff991c)
  const x=pos.x-p.pos.x,z=pos.z-p.pos.z,d=hypot(x,z)
  const angle=atan2(x,-z)-yaw
  const a=atan2(sin(angle),cos(angle))
  point.copy(pos).setY(heights[kind]).project(camera)
  const edge=Math.abs(a)>1.55||point.z>1||Math.abs(point.x)>.87
  const side=edge?(a>0?'right':'left'):'center'
  const label=names[kind]+'  '+d.toFixed(1)+' m'
  const left=edge?(a>0?100:0):Math.round(50+point.x*50)
  const top=edge?43:Math.round(50-point.y*50)
  const key=[side,left,top,ready,label].join()
  if(key===prev)return
  prev=key
  tag.dataset.side=side;tag.dataset.ready=ready?'1':'0'
  tag.style.setProperty('--focus-x',left+'%')
  tag.style.setProperty('--focus-y',clamp(top,26,62)+'%')
  if(tag.textContent!==label)tag.textContent=label
 }
 return {update,dispose(){ring.geometry.dispose();ring.material.dispose()}}
}
