// The two exits lead to different street scenes. Keep the detail separate
// from the lobby roster and never add a second squad on a return crossing.
export function intercept({occupants,p,move,face,dispute,canSee,warn}){
 const team=[]
 let prepared=false,at=0,market=false
 function reset(){team.length=0;prepared=false}
 function update(active,street,now){
  if(!active)return
  if(!prepared||street!==market){
   prepared=true;market=street;at=now+.45;team.length=0
   warn('경찰특공대 투입  ·  붙잡히면 뿌리치세요')
  }
  if(now<at||team.length>=3)return
  const i=team.length
  const [x,z]=market?[[2.7,-77],[-2.25,-97],[2.24,-128]][i]:[[-2,-46],[6.8,-62],[22,-63]][i]
  const hp=i===2?130:104
  const o=occupants.add({swat:true,police:true,security:true,x,z,hp,maxHP:hp,coat:0x1b2531,
   name:['특공대 선봉','특공대 지원','특공대 팀장'][i],nickname:['검거조','차단조','현장 지휘'][i],
   line:['움직이지 마!','길목을 막아!','거기까지다. 손 들어!'][i]})
  face(o,p);o.cd=.68;team.push(o);at=now+.48
 }
 function pursue(o,dt,now,active,ready){
  if(!active||!p.hp)return
  const a=o.pos,b=p.pos,d=a.distanceTo(b)
  if(d>(market?16:21)&&!o.alerted)return
  if(!o.alerted){o.alerted=true;o.msg=o.line;o.time=1.8}
  if(d>30)return
  face(o,p)
  if(d<.8&&ready&&o.cd<=0&&canSee(a,b)){
   if(dispute.seize(o,now))return
   o.swing={type:'오른훅',target:p,t:0,duration:.61,side:-1}
   o.cd=1.52;return
  }
  if(d<.63)return
  // Funnel onto the zebra crossing before turning along the far pavement.
  let x=b.x,z=b.z
  if(!market){
   if(a.z< -59.9&&b.z> -58&&Math.abs(a.x-4)>1.35){x=4;z=-61.4}
   else if(a.z> -46&&b.z< -48&&Math.abs(a.x-4)>1.35){x=4;z=-46.2}
   else if(a.z> -60&&a.z< -46){x=4;z=b.z> -48?-46.2:-61.3}
  }
  const step=Math.min(dt*(d>3?4.95:3.3),Math.hypot(x-a.x,z-a.z))
  const angle=Math.atan2(x-a.x,z-a.z)
  const ox=a.x,oz=a.z
  move(o,Math.sin(angle)*step,Math.cos(angle)*step)
  if(Math.hypot(ox-a.x,oz-a.z)<.001)move(o,Math.cos(angle)*step*(o.i%2?1:-1),0)
  o.moving=Math.hypot(ox-a.x,oz-a.z)>.001
  if(o.moving)o.root.rotation.y=angle
 }
 return {team,update,reset,pursue}
}

export function tacticalGear(base,o,{mesh,group,oval,batch}){
 if(o.swat&&!base.armor){
  const vest=group(o.torso),helmet=group(o.head),dark=0x121922,nylon=0x344350
  oval(helmet,nylon,0,.204,-.009,.155,.134,.164)
  mesh(helmet,dark,0,.18,.124,.264,.056,.108)
  mesh(helmet,0x395362,0,.146,.128,.244,.058,.049)
  oval(helmet,dark,0,.078,.065,.108,.076,.089)
  mesh(vest,dark,0,.328,0,.404,.404,.322)
  mesh(vest,nylon,0,.41,-.166,.29,.153,.018)
  for(const s of [-1,1]){
   mesh(helmet,dark,.137*s,.136,0,.052,.108,.094)
   mesh(vest,nylon,.15*s,.485,0,.069,.192,.341)
   mesh(vest,0xb7c6b0,.15*s,.488,.174,.065,.026,.007)
  }
  for(const x of [-.128,-.043,.043,.128]){
   mesh(vest,nylon,x,.252,.177,.075,.144,.058)
   mesh(vest,dark,x,.279,.21,.07,.022,.01)
  }
  batch(helmet);batch(vest);base.armor=[vest,helmet]
 }
 if(base.armor)for(const part of base.armor)part.visible=!!o.swat
}
