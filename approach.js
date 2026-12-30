import {Vector3} from 'three'
const {PI,sin,cos,hypot,atan2,abs}=Math

// Keep a small front line. The other responders cover the sides and
// trade places with a fighter recovering from a swing.
export function approachPlan(){
 let slots=new Map(),at=-Infinity,lastX=Infinity,lastZ=Infinity,signature=''
 const offsets=Array.from({length:12},(_,i)=>i*PI/6)
 function update(player,actors,elapsed,free){
  const active=actors.filter(o=>o.hp&&o.count&&!o.sprinter&&!o.down&&!o.flight&&!o.lost&&!o.seatBlend&&!o.riseAt&&
    !o.holding&&!o.fetchItem&&o.waveCoffee!=='seek'&&!o.onWatch&&!o.security&&o.pos.distanceToSquared(player.pos)<90.25)
  const key=active.map(o=>o.i).join(',')
  const moved=hypot(player.pos.x-lastX,player.pos.z-lastZ)
  if(key===signature&&elapsed-at<.42&&moved<.68)return
  at=elapsed;lastX=player.pos.x;lastZ=player.pos.z;signature=key
  if(active.length<2){slots.clear();return}
  const prior=slots
  slots=new Map()
  const used=new Set()
  const rank=o=>o.pos.distanceTo(player.pos)+(o.cd>.5&&o.turn&&!o.swing?1.65:0)-(o.boss||o.swing?1:0)
  active.sort((a,b)=>rank(a)-rank(b))
  for(const o of active){
   const angle=atan2(o.pos.x-lastX,o.pos.z-lastZ)
   let best=null,score=Infinity
   const radius=slots.size<2?1.01:slots.size<5?1.92:2.56
   for(const [i,a] of offsets.entries()){
    if(used.has(i))continue
    const x=sin(a)*radius,z=cos(a)*radius
    if(!free(lastX+x,lastZ+z))continue
    let cost=abs(atan2(sin(a-angle),cos(a-angle)))+(prior.get(o)?.i===i?-.32:0)
    for(const s of slots.values()){
     const diff=abs(i-s.i)
     if(diff===1||diff===11)cost+=.96
    }
    if(cost<score){score=cost;best={i,x,z,angle:a,radius}}
   }
   if(best){used.add(best.i);slots.set(o,best)}
  }
 }
 function target(o,player,free){
  const s=slots.get(o)
  if(!s)return null
  // Spread earlier in open space. Near a wall, keep the inner slot
  // instead of routing everyone straight toward the player.
  if(o.pos.distanceToSquared(player.pos)>3.1**2){
   const r=s.radius+.82
   const x=player.pos.x+sin(s.angle)*r,z=player.pos.z+cos(s.angle)*r
   if(free(x,z))return new Vector3(x,0,z)
  }
  const x=player.pos.x+s.x,z=player.pos.z+s.z
  return free(x,z)?new Vector3(x,0,z):null
 }
 return {update,target,slots:()=>slots}
}
