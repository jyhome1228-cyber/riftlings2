import {Vector3} from 'three'
const {PI,sin,cos,hypot,atan2,abs}=Math
// Reserve distinct approach bearings rather than giving the whole group one
// point. Preserve assignments briefly as the player strafes so actors don't
// swap flanks each frame. Constricted hallways fall back to the shared route.
export function approachPlan(){
 let slots=new Map(),at=-Infinity,lastX=Infinity,lastZ=Infinity,signature=''
 const offsets=Array.from({length:10},(_,i)=>i*PI/5)
 function update(player,actors,elapsed,free){
  const active=actors.filter(o=>o.hp&&o.count&&!o.down&&!o.flight&&!o.lost&&!o.seatBlend&&!o.riseAt&&!o.holding&&!o.security&&o.pos.distanceTo(player.pos)<9.5)
  const key=active.map(o=>o.i).join(',')
  const moved=hypot(player.pos.x-lastX,player.pos.z-lastZ)
  if(key===signature&&elapsed-at<.42&&moved<.68)return
  at=elapsed;lastX=player.pos.x;lastZ=player.pos.z;signature=key
  if(active.length<2){slots.clear();return}
  const prior=slots
  slots=new Map()
  const used=new Set()
  active.sort((a,b)=>a.pos.distanceToSquared(player.pos)-b.pos.distanceToSquared(player.pos))
  for(const o of active){
   const angle=atan2(o.pos.x-lastX,o.pos.z-lastZ)
   let best=null,rank=Infinity
   for(const [i,a] of offsets.entries()){
    if(used.has(i))continue
    const distance=active.length>5&&slots.size>=5?1.48:1.035
    const x=sin(a)*distance,z=cos(a)*distance
    if(!free(lastX+x,lastZ+z))continue
    // Pick the closer side, but avoid changing an already useful route.
    const cost=abs(atan2(sin(a-angle),cos(a-angle)))+(prior.get(o)?.i===i?-.24:0)
    if(cost<rank){rank=cost;best={i,x,z,angle:a,radius:distance}}
   }
   if(best){used.add(best.i);slots.set(o,best)}
  }
 }
 function target(o,player,free){
  const s=slots.get(o)
  if(!s)return null
  const d=o.pos.distanceTo(player.pos)
  // Approach from wider lanes at a distance, then close in toward the
  // assigned sector. Do not invent a flank through an intact desk/wall.
  const r=d>2.35?Math.min(1.82,s.radius+.52):s.radius
  const x=player.pos.x+sin(s.angle)*r,z=player.pos.z+cos(s.angle)*r
  if(!free(x,z))return null
  return new Vector3(x,0,z)
 }
 return {update,target,slots:()=>slots}
}
