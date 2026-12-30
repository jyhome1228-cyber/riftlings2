import {occupancy} from './occupancy.js'

// Share geometry, facial meshes and DOM labels across visits. The floor's
// own records only keep identity, health, position and settled ragdoll poses.
export function crowd(actor,p,uniform,style=()=>{},plan=occupancy(),defer=false) {
 let current
 const models=new Map(),records=new Map(),npcs=[],guards=[],staff=[],all=[p]
 function transforms(nodes){
  return nodes.map(n=>[n.position.clone(),n.quaternion.clone()])
 }
 function apply(nodes,pose){
  nodes.forEach((node,i)=>{
   node.position.copy(pose[i][0]);node.quaternion.copy(pose[i][1])
  })
 }
 // The cleaner has a separate silhouette and joint scale. Her roster
 // index changes on every floor, but only a single extra rig is needed.
 const slot=(i,r)=>r.role==='clean'?'clean':i
 function model(i,r){
  const key=slot(i,r)
  if(!models.has(key)){
   const base=actor(i+1,r.name,r.x,r.z,r.hp,r.coat,r.line,r.role)
   const nodes=[]
   base.root.traverse(node=>{if(node.isGroup)nodes.push(node)})
   models.set(key,{base,nodes,bind:transforms(nodes)})
  }
  return models.get(key)
 }
 // One unused rig per idle slice. Never change the active roster or
 // create a floor record until the doors actually reach the landing.
 function prepareOne(floor){
  const roster=plan.get(floor)
  for(const [i,r] of roster.entries()){
   if(models.has(slot(i,r)))continue
   const {base}=model(i,r)
   base.root.visible=base.floor.visible=false
   base.tag.hidden=true
   return true
  }
  return false
 }
 function enter(floor) {
  for(const [i,o] of npcs.entries()){
   const r=o.record
   r.hp=o.hp
   if(!r.hp)r.rest=transforms(models.get(slot(i,r)).nodes)
   else if(o.pos.z> -22.45||o.pos.z< -27.1){
    r.last=o.pos.clone();r.facing=o.root.rotation.y
   }else r.last=null
   o.root.visible=o.floor.visible=false;o.tag.hidden=true
   if(o.gun)o.gun.removeFromParent()
  }
  npcs.length=staff.length=guards.length=0;all.length=1
  current=floor
  if(!records.has(floor))records.set(floor,plan.get(floor).map(r=>({...r,maxHP:r.hp})))
  for(const r of records.get(floor))add(r)
 }
 function add(r){return install(r,npcs.length)}
 function replaceOfficer(r,old){
  if(!r.police||!old.police||old.hp||npcs[old.i-1]!==old)throw Error('Invalid patrol slot')
  return install(r,old.i-1)
 }
 function install(r,i){
   const {base,nodes,bind}=model(i,r)
   const o={...base,...r,i:i+1,record:r,home:r.z}
   apply(nodes,r.rest||bind)
   o.seatBlend=r.seat&&!r.stood&&!r.rest?1:0
   if(!r.rest){
    o.pos.copy(r.last||{x:r.x,y:0,z:r.z})
    o.root.rotation.y=o.seatBlend?(o.role==='seat'?Math.PI/2:Math.PI):r.last?r.facing:0
   }else o.fall=1
   o.homePos.set(r.x,0,r.z)
   if(o.police&&!base.policeBadge)base.policeBadge=uniform(o)
   if(base.policeBadge)base.policeBadge.visible=!!o.police
   if(!o.police&&(o.security||o.unarmedGuard)&&!base.badge)base.badge=uniform(o)
   if(base.badge)base.badge.visible=!o.police&&!!(o.security||o.unarmedGuard)
   style(base,o)
   if(o.role&&!r.last&&!r.rest)o.root.rotation.y=o.role==='seat'?Math.PI/2:o.role==='partner'?0:o.role==='date'?Math.PI:0
   o.suit.color.set(r.coat)
   o.tag.hidden=true
   o.tag.firstChild.textContent=''
   o.tag.childNodes[1].nodeValue=o.displayName||o.name
   o.tag.className='tag'+(r.security||r.unarmedGuard?' security':r.client?' client':'')
   o.root.visible=o.floor.visible=true
   o.floor.position.set(o.pos.x,.009,o.pos.z)
   if(!r.role&&!r.police)(r.security?guards:staff).push(o)
   npcs[i]=o;all[i+1]=o
   return o
 }
 if(!defer)enter(3)
 function population(n){
  const list=n===current?npcs:records.get(n)||plan.get(n)
  return list.reduce((sum,o)=>sum+Number(o.hp>0),0)
 }
 return {npcs,guards,staff,all,enter,add,replaceOfficer,population,prepareOne}
}
