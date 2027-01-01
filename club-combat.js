// Each target can be hit once as the club crosses the target.
// +X is the actor's left. The backhand sends the target to the right.
export const swings={
 sweep:{label:'가로 스윙',duration:.88,damage:38,deflection:.24,limit:3},
 overhead:{label:'내려찍기',duration:.84,damage:48,deflection:0,limit:1},
 outward:{label:'바깥 스윙',duration:.90,damage:36,deflection:-.36,limit:3}
}
const tools={
 timber:{
  sweep:{label:'각목 휘두르기',duration:.94,damage:37,deflection:.24,limit:2},
  overhead:{label:'각목 내려찍기',duration:.97,damage:49,deflection:0,limit:1},
  outward:{label:'각목 바깥 스윙',duration:.95,damage:35,deflection:-.29,limit:2}
 },
 baseball:{
  sweep:{label:'방망이 풀스윙',duration:.85,damage:34,deflection:.28,limit:3},
  overhead:{label:'방망이 내려찍기',duration:.83,damage:43,deflection:0,limit:1},
  outward:{label:'방망이 바깥 스윙',duration:.84,damage:32,deflection:-.34,limit:3}
 },
 bat:{
  sweep:{label:'몽둥이 풀스윙',duration:.91,damage:36,deflection:.28,limit:3},
  overhead:{label:'몽둥이 내려찍기',duration:.86,damage:46,deflection:0,limit:1},
  outward:{label:'몽둥이 바깥 스윙',duration:.93,damage:34,deflection:-.34,limit:3}
 },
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
 const kind=node?.userData?.profile||node?.userData?.kind
 return (tools[kind]||swings)[style]
}
export const traceWeapon=node=>fullSwingWeapon(node)||node?.userData?.kind==='mop'
export const fullSwingWeapon=node=>['golf','bat'].includes(node?.userData?.kind)
// Extend the wind-up and finish in real time while retaining a fast release.
export function clubPhase(t,node,style){
 if(!fullSwingWeapon(node)||style==='overhead')return t
 const smooth=(a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
 return t+.26*(t-.43)*smooth(.30,.425)*(1-smooth(.435,.56))
}
export function followThroughEnd(node,style){
 return fullSwingWeapon(node)&&style!=='overhead'?.825:.705
}
export function weaponOffset(node){
 return node?.userData?.kind==='mop'?.235:node?.userData?.kind==='umbrella'?-.185:0
}

export function nextSwing(right,guard,previous){
 return right?'outward':guard||previous==='sweep'?'overhead':'sweep'
}
export function swingVictims(p,npcs,style,clear,limit=true){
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
 return contacts.sort((a,b)=>a.priority-b.priority).slice(0,limit?weaponSwing(p.club,style).limit:undefined).map(c=>c.k)
}

// Track the striking part of the shaft and the iron between rendered poses.
// Sample the moving segment in time, including both ends on a slow frame.
export function traceClub(o,s,actors,clear,hit){
 if(!o.club||s.glassAim||s.t<.268||s.t>.63)return
 const limit=weaponSwing(o.club,s.style).limit
 const trace=s.trace??={shaft:o.pos.clone(),iron:o.pos.clone(),prevA:o.pos.clone(),prevB:o.pos.clone(),hits:new Set(),ready:false}
 if(trace.hits.size>=limit)return
 const {shaft,iron,prevA,prevB,hits}=trace
 const kind=o.club.userData.kind,mop=kind==='mop'
 // The mop is longer and only the cotton bundle has the wider radius.
 o.club.localToWorld(shaft.set(0,mop?-.205:-.175,0))
 o.club.localToWorld(iron.set(mop||kind==='bat'?0:.065,mop?-1.217:-.995,0))
 if(trace.ready){
  const steps=Math.max(1,Math.ceil(Math.max(iron.distanceTo(prevB),shaft.distanceTo(prevA))/.102))
  const victims=swingVictims(o,actors,s.style,clear,false)
  for(let i=1;i<=steps&&hits.size<limit;i++){
   const f=i/steps
   const x=prevA.x+(shaft.x-prevA.x)*f,y=prevA.y+(shaft.y-prevA.y)*f,z=prevA.z+(shaft.z-prevA.z)*f
   const dx=prevB.x+(iron.x-prevB.x)*f-x,dy=prevB.y+(iron.y-prevB.y)*f-y,dz=prevB.z+(iron.z-prevB.z)*f-z
   for(const k of victims){
    if(hits.has(k))continue
    const rx=k.pos.x-x,rz=k.pos.z-z
    const t=Math.min(1,Math.max(0,(rx*dx+rz*dz)/Math.max(.00001,dx*dx+dz*dz)))
    const h=y+t*dy,top=1.71-.41*(k.seatBlend||0)
    const radius=(h>top-.2?.178:.273)+(mop?(t>.864?.124:.014):t>.91?.084:.012)
    if(h>top+.085||h<.48||(rx-dx*t)**2+(rz-dz*t)**2>radius*radius)continue
    hits.add(k)
    hit(k,x+dx*t,h,z+dz*t)
    if(hits.size===limit)break
   }
  }
 }
 trace.ready=true;prevA.copy(shaft);prevB.copy(iron)
}
