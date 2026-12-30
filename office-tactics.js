import {Vector3} from 'three'
import {selectable} from './interact.js'

const {hypot,sin,cos,atan2,abs}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const busy=o=>o.swing||o.grabbing||o.closingGrip||o.holding||o.throwTime||o.flight||o.down||o.hit>.13||o.held
const fetchable=(it,unoccupied)=>!it.cosmetic&&!it.debris&&!it.live&&it.kind!=='meal'&&
  selectable(it)&&unoccupied(it)&&it.node.position.y<1.6

// A prop on a tabletop is not a walkable destination. Approach a clear
// spot within arm's reach on the near side, then let the pickup rig take over.
function approach(o,point,p,free,clear){
 const a=atan2(o.pos.x-point.x,o.pos.z-point.z)
 for(const offset of [0,.55,-.55,1.13,-1.13,1.75,-1.75,2.45,-2.45,Math.PI]){
  const spot=new Vector3(point.x+.90*sin(a+offset),0,point.z+.90*cos(a+offset))
  if(!free(spot.x,spot.z)||distance(p.pos,spot)<1.85||!clear(spot,point)||!clear(spot,p.pos))continue
  return spot
 }
}

// Reconsider roles a few times per second, never scan the whole office for
// every attacker on each physics substep. Each claim belongs to one actor.
export function officeTactics(){
 let review=0,volley=0,lastKind=null
 function cancel(o,now,delay=.65){
  o.fetchItem=null;o.fetchSpot=null
  o.nextThrow=Math.max(o.nextThrow||0,now+delay)
 }
 function update(staff,items,p,now,free,clear,unoccupied,restrained){
  if(now<review)return
  review=now+.24
  const team=[],reserved=new Set(),kinds=new Set()
  let ranged=0
  for(const o of staff){
   const active=o.hp&&o.count&&!o.lost&&!o.role&&!o.client&&!o.onWatch&&!o.security&&
    !o.reinforcement&&!o.gun&&o!==restrained&&distance(o.pos,p.pos)<11
   if(o.fetchItem&&(!active||busy(o)||o.waveCoffee==='seek'||now>o.fetchUntil||
      distance(o.pos,p.pos)<1.24||!fetchable(o.fetchItem,unoccupied)))cancel(o,now)
   if(!active)continue
   team.push(o)
   if(o.fetchItem)reserved.add(o.fetchItem)
   const prop=o.fetchItem||o.holding
   if(prop)kinds.add(prop.kind||prop.label)
   if(o.waveCup)reserved.add(o.waveCup)
   if(o.waveCoffee==='seek')kinds.add('coffee')
   if(o.fetchItem||o.holding||o.throwTime||o.waveCoffee==='seek')ranged++
  }
  const limit=team.length===1?1:Math.min(2,Math.floor(team.length/2))
  if(ranged>=limit)return
  // Let the closest fighter engage while a colleague breaks away.
  team.sort((a,b)=>distance(b.pos,p.pos)-distance(a.pos,p.pos))
  for(const o of team){
   if(busy(o)||o.club||o.sprinter||o.boss||o.secret||o.golf||o.seatBlend||o.riseAt||o.fetchItem||
      o.waveCoffee==='seek'||now<o.quietUntil||now<o.nextThrow||o.cd>.53||distance(o.pos,p.pos)<1.34)continue
   const choices=[]
   for(const it of items){
    const v=it.node.position
    if(abs(v.x-o.pos.x)>5.1||abs(v.z-o.pos.z)>5.1||reserved.has(it)||!fetchable(it,unoccupied))continue
    const d=distance(v,o.pos),range=distance(v,p.pos)
    if(d>5.1||range<1.68||range>8.45||!clear(o.pos,v)||!clear(v,p.pos))continue
    // Favour a short dash to a different desk, and vary the object on return.
    const type=it.kind||it.label
    const score=abs(d-2.22)+abs(range-4.4)*.33+(type===o.lastThrown||type===lastKind||kinds.has(type)?1.45:0)+
     (it.kind==='chair'?.62:it.bulky?.22:0)+(o.i%3===0&&it.kind==='coffee'?-.37:0)
    choices.push({it,score})
   }
   choices.sort((a,b)=>a.score-b.score)
   for(const {it} of choices.slice(0,12)){
    const spot=approach(o,it.node.position,p,free,clear)
    if(!spot)continue
    o.fetchItem=it;o.fetchSpot=spot;o.fetchUntil=now+3.4
    reserved.add(it);kinds.add(it.kind||it.label);ranged++
    break
   }
   if(ranged>=limit)break
  }
 }
 function fetch(o,p,now,dt,clear,unoccupied,navigate,pick){
  const it=o.fetchItem
  if(!it)return false
  if(now>o.fetchUntil||distance(o.pos,p.pos)<1.24||!fetchable(it,unoccupied)||
     distance(it.node.position,o.fetchSpot)>1.16){
   cancel(o,now);return false
  }
  if(distance(o.pos,it.node.position)<=1.13&&clear(o.pos,it.node.position)){
   cancel(o,now,3.8)
   if(!pick(o,it))return false
   o.msg=it.label+' 받아라!';o.time=1.22
  }else navigate(o,o.fetchSpot,dt,3.32,true)
  return true
 }
 function windup(o,now){
  if(now<volley)return false
  volley=now+.79
  lastKind=o.lastThrown=o.holding.kind||o.holding.label
  return true
 }
 return {update,fetch,windup}
}
