// Each swing has one impact, centred on the head crossing the target.
// +X is the actor's left. The backhand sends the target to the right.
export const swings={
 sweep:{label:'가로 스윙',duration:.63,damage:38,deflection:.24,limit:3},
 overhead:{label:'내려찍기',duration:.74,damage:48,deflection:0,limit:1},
 outward:{label:'바깥 스윙',duration:.65,damage:36,deflection:-.36,limit:3}
}
const tools={
 umbrella:{
  sweep:{label:'장우산 휘두르기',duration:.48,damage:26,deflection:.18,limit:2},
  overhead:{label:'장우산 내려찍기',duration:.59,damage:35,deflection:0,limit:1},
  outward:{label:'장우산 바깥 스윙',duration:.51,damage:25,deflection:-.28,limit:2}
 },
 mop:{
  sweep:{label:'대걸레 휘두르기',duration:.71,damage:31,deflection:.32,limit:4},
  overhead:{label:'대걸레 내려찍기',duration:.83,damage:43,deflection:0,limit:1},
  outward:{label:'대걸레 바깥 스윙',duration:.75,damage:29,deflection:-.42,limit:4}
 }
}
export function weaponSwing(node,style){
 const kind=node?.userData?.kind
 return (tools[kind]||swings)[style]
}
export function weaponOffset(node){
 return node?.userData?.kind==='mop'?.235:node?.userData?.kind==='umbrella'?-.185:0
}

export function nextSwing(right,guard,previous){
 return right?'outward':guard||previous==='sweep'?'overhead':'sweep'
}
export function swingVictims(p,npcs,style,clear){
 const a=p.root.rotation.y,fx=Math.sin(a),fz=Math.cos(a)
 const reach=weaponOffset(p.club),contacts=[]
 for(const k of npcs){
  if(!k.hp||k.down)continue
  const x=k.pos.x-p.pos.x,z=k.pos.z-p.pos.z
  const depth=x*fx+z*fz,side=x*fz-z*fx,d=Math.hypot(x,z)
  if(d>1.91+reach||depth<.17*d||!clear(p.pos,k.pos))continue
  if(style==='overhead'&&Math.abs(side)>.365)continue
  // A narrow overhead stroke stops on the first person under the head.
  const priority=style==='overhead'?d:Math.abs(d-1.49-reach)+Math.abs(side)*.15
  contacts.push({k,priority})
 }
 return contacts.sort((a,b)=>a.priority-b.priority).slice(0,weaponSwing(p.club,style).limit).map(c=>c.k)
}
