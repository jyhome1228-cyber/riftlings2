// Each swing has one impact, centred on the head crossing the target.
// +X is the actor's left. The backhand sends the target to the right.
export const swings={
 sweep:{label:'가로 스윙',duration:.63,damage:38,deflection:.24,limit:3},
 overhead:{label:'내려찍기',duration:.74,damage:48,deflection:0,limit:1},
 outward:{label:'바깥 스윙',duration:.65,damage:36,deflection:-.36,limit:3}
}
export function nextSwing(right,guard,previous){
 return right?'outward':guard||previous==='sweep'?'overhead':'sweep'
}
export function swingVictims(p,npcs,style,clear){
 const a=p.root.rotation.y,fx=Math.sin(a),fz=Math.cos(a)
 const contacts=[]
 for(const k of npcs){
  if(!k.hp||k.down)continue
  const x=k.pos.x-p.pos.x,z=k.pos.z-p.pos.z
  const depth=x*fx+z*fz,side=x*fz-z*fx,d=Math.hypot(x,z)
  if(d>1.91||depth<.17*d||!clear(p.pos,k.pos))continue
  if(style==='overhead'&&Math.abs(side)>.365)continue
  // A narrow overhead stroke stops on the first person under the head.
  const priority=style==='overhead'?d:Math.abs(d-1.49)+Math.abs(side)*.15
  contacts.push({k,priority})
 }
 return contacts.sort((a,b)=>a.priority-b.priority).slice(0,swings[style].limit).map(c=>c.k)
}
