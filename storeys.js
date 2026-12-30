import {setFull} from './coffee.js'
import {retrieve,restoreBody,syncPanels} from './rag.js'
import {restoreGlass} from './glass.js'
import {restoreScreen} from './props.js'

// One set of render meshes and one active physics world. Untouched props
// use the original instance matrices. Only moved or broken props need a save.
export function storeys({items,blocks,floors,hideSlot,shards,propFX}){
 const saved=new Map()
 const stock=items.map(it=>({
  it,slot:it.slot,mount:it.mount,block:it.block,
  position:it.node.position.clone(),rotation:it.node.quaternion.clone()
 }))
 function park(s){
  const {it,slot}=s
  it.node.position.copy(s.position);it.node.quaternion.copy(s.rotation)
  it.node.updateMatrix()
  if(slot&&!it.slot){
   for(const m of slot.pool){
    m.setMatrixAt(slot.index,it.node.matrix)
    m.instanceMatrix.needsUpdate=true
   }
  }
  it.slot=slot
  it.node.visible=!slot
  it.mount=s.mount;it.block=s.block
  it.b=null;it.broken=false
  if(it.coffee){it.absent=false;setFull(it,true)}
 }
 function unload(){
  const altered=new Map()
  for(const s of stock){
   const {it}=s
   if(!it.slot){
    altered.set(it,{
     position:it.node.position.clone(),rotation:it.node.quaternion.clone(),
     absent:it.absent,broken:it.broken,empty:it.empty,hit:it.screenHit,b:it.b,mount:it.mount,block:it.block
    })
    if(it.screenHit)restoreScreen(it)
    // An already thrown object can settle on return, but cannot land a
    // delayed hit attributed to a different employee using the same actor.
    it.owner=it.thrower=null;it.live=false;it.contacts=[]
    retrieve(it.b)
    park(s)
   }
   retrieve(it.mount)
   if(it.block){
    const i=blocks.indexOf(it.block)
    if(i>=0)blocks.splice(i,1)
   }
   it.node.visible=false
   if(it.shadow)it.shadow.visible=false
  }
  items.length=0
  return altered
 }
 function load(altered){
  for(const s of stock){
   const {it}=s,change=altered?.get(it)
   items.push(it)
   if(change){
    hideSlot(it)
    it.node.position.copy(change.position);it.node.quaternion.copy(change.rotation)
    it.node.visible=!(change.broken&&it.kind==='pot')
    it.mount=change.mount;it.b=change.b;it.block=change.block;it.broken=change.broken
    if(it.coffee){
     setFull(it,!change.empty)
     it.absent=!!change.absent
     if(it.absent)it.node.visible=false
    }
    if(change.hit)restoreScreen(it,change.hit)
    restoreBody(it.b)
   }else if(!it.slot)it.node.visible=true
   if(it.shadow){
    const {x,y,z}=it.node.position
    it.shadow.position.set(x,change?.009:.004,z);it.shadow.visible=!it.absent&&y<1.45
   }
   if(it.block)blocks.push(it.block)
   restoreBody(it.mount)
  }
 }
 return function switchFixtures(from,to){
  if(from===to)return
  const panes=new Map()
  for(const p of floors.panes){
   if(!p.damage)continue
   panes.set(p,{mark:p.mark,damage:p.damage})
   restoreGlass(p)
  }
  const doors=floors.portals.map(d=>d.snapshot())
  shards.clear();propFX.clear()
  saved.set(from,{panes,doors,props:from===1||from===7?null:unload()})
  const state=saved.get(to)
  saved.delete(to)
  floors.portals.forEach((d,i)=>d.restore(state?.doors[i]))
  if(state)for(const [p,damage] of state.panes)restoreGlass(p,damage)
  syncPanels()
  if(to!==1&&to!==7)load(state?.props)
 }
}
