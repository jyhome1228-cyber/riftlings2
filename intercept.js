import {fitShield} from './riot-shield.js'

// A quick step between shots changes the shooting angle. Pass every move
// through the same collision sweep used for the rest of the pursuit.
export function sidestep(o,p,move,dt,now){
 if(!o.strafeUntil||now>=o.strafeUntil||o.hit||o.drawTime)return
 const a=o.pos,b=p.pos,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
 if(d<.001)return
 const speed=o.shieldHP?2.56:4.36
 const n=Math.min(1,(o.strafeUntil-now)/.13)*speed*dt/d
 const x=a.x,z=a.z,back=d<2?-.54:.04
 move(o,n*(dz*o.stepSide+dx*back),n*(-dx*o.stepSide+dz*back))
 o.moving=Math.hypot(a.x-x,a.z-z)>.001
 if(!o.moving)o.strafeUntil=0
}
export function coverStep(o,now){
 o.stepSide=o.stepSide?-o.stepSide:o.i%2?1:-1
 o.strafeUntil=now+.39
}

// One deployment per escape. Replace fallen officers in place, keeping the
// scene graph, clothing, labels and the civilian/guard rosters bounded.
const total=50,unit=5
const streetPosts=[[2.68,-74.2],[2.74,-75.2],[2.7,-76.6],[2.56,-77.5],[2.68,-78.25]]
const crossingPosts=[[6.8,-46.35],[7.62,-46.54],[8.44,-46.65],[7.13,-47.23],[8.08,-47.27]]
const orders=['멈춰! 무기 내려놔!','정문 쪽으로 이동한다!','도주로 확인!','지원팀 도착!','손 들고 나와!']
export function intercept({occupants,p,move,face,dispute,canSee,arm,fire,warn}){
 const team=[]
 let at=0,market=null,issued=0,nextShot=0
 function reset(){team.length=0;market=null;issued=at=nextShot=0}
 function remaining(){
  let left=total-issued
  for(const o of team)if(o.hp)left++
  return left
 }
 function post(index){
  const posts=market?streetPosts:crossingPosts
  // Deploy from the curb beside the van. If the player camps there, enter
  // from the other end of this pavement instead of materialising on them.
  for(let i=0;i<posts.length;i++){
   const point=posts[(index+i)%unit],[x,z]=point
   if(Math.hypot(x-p.pos.x,z-p.pos.z)<3.4)continue
   if(!occupants.npcs.some(o=>o.hp&&Math.hypot(o.pos.x-x,o.pos.z-z)<.57))return point
  }
  return market?[-2.27,-84.4-index*.68]:[-2.4+index*.78,-46.7]
 }
 function update(active,street,now){
  if(!active)return
  if(street!==market){
   reset();market=street;at=now+1.08
   warn('경찰특공대 50명 투입  ·  엄폐하거나 돌파하세요')
  }
  if(now<at||issued===total)return
  const slot=issued%unit
  if(slot===0&&issued&&team.some(o=>o.hp))return
  const old=team[slot]
  if(old&&(old.hp||now<old.replaceAt))return
  const [x,z]=post(slot),wave=1+Math.floor(issued/unit)
  const hp=slot===4?110:86
  const record={swat:true,police:true,security:true,x,z,hp,maxHP:hp,coat:0x1b2531,
   name:'특공대 '+(issued+1),nickname:wave+'조 '+(slot===4?'팀장':'대원'),
   line:orders[(slot+wave-1)%orders.length],slot,wave,shieldBearer:slot===0||slot===3}
  const o=old?occupants.replaceOfficer(record,old):occupants.add(record)
  team[slot]=o;issued++
  face(o,p)
  if(!o.gun)arm(o)
  o.cd=1.06+slot*.16;o.drawTime=.44
  if(!slot){
   nextShot=now+1.65
   warn('특공대 '+wave+'조  ·  남은 인원 '+remaining()+'명')
  }
  // Advance in two groups so new rig setup never piles up in one frame.
  at=now+(slot===2?1.24:slot===4?2.45:.52)
 }
 function pursue(o,dt,now,active,ready){
  if(!active||!o.hp||!p.hp||o.down||o.hit>.12||o.flight||o.swing)return
  const a=o.pos,b=p.pos,d=a.distanceTo(b)
  if(!o.alerted&&d<16){o.alerted=true;o.msg=o.line;o.time=1.45}
  face(o,p)
  const sight=d<13&&canSee(a,b)
  if(sight&&d<.8&&ready&&o.cd<=0&&!o.shieldHP){
   if(dispute.seize(o,now))return
   o.swing={type:'오른훅',target:p,t:0,duration:.61,side:-1}
   o.cd=1.52;return
  }
  // Pick one firing lane at a time. A teammate can take over if the
  // previous shooter is hit, drawn into a grapple or loses sight.
  if(sight&&d>1.28&&o.gun&&!o.drawTime&&o.cd<=0&&now>=nextShot&&
     !dispute.actor&&!p.roll&&!p.dodge&&!p.down&&!p.hit){
   fire(o,p);o.fired=true
   nextShot=now+.78
   o.cd=2.08+.12*(o.slot%3);o.time=.9;o.msg='정지!'
   coverStep(o,now)
   return
  }
  // The lead officer fires on approach before closing for a grapple.
  const hold=o.slot===0&&o.fired?(o.shieldHP?1.64:.67):2.6+.71*o.slot
  if(sight&&d<=hold){
   sidestep(o,p,move,dt,now)
   return
  }
  // Separate approach lanes converge through the crossing, then fan back
  // out beyond the planters. The shortest route never cuts across traffic.
  let x=b.x,z=b.z
  const lane=(o.slot%2?1:-1)*Math.ceil(o.slot/2)*.49
  if(market){
   if(Math.abs(b.z-a.z)>4)x=Math.min(2.1,Math.max(-2.1,b.x+lane))
  }else if(!(a.z> -47.5&&b.z> -47.5||a.z< -59.9&&b.z< -59.9)){
   x=4+lane
   if(a.z< -59.9&&Math.abs(a.x-4)>1.35)z=-61.4
   else if(a.z> -47.5&&Math.abs(a.x-4)>1.35)z=-46.2
   else if(b.z> -47.5)z=-46.4
   else if(b.z< -59.9)z=-61.3
  }
  const step=Math.min(dt*(d>7?6.48:4.84),Math.hypot(x-a.x,z-a.z))
  const angle=Math.atan2(x-a.x,z-a.z)
  const ox=a.x,oz=a.z
  move(o,Math.sin(angle)*step,Math.cos(angle)*step)
  if(Math.hypot(ox-a.x,oz-a.z)<.001){
   const side=o.i%2?step:-step
   move(o,Math.cos(angle)*side,-Math.sin(angle)*side)
  }
  o.moving=Math.hypot(ox-a.x,oz-a.z)>.001
  if(o.moving&&!sight)o.root.rotation.y=angle
 }
 return {team,update,reset,pursue,total,get remaining(){return remaining()},get deployed(){return issued},get wave(){return Math.ceil(issued/unit)}}
}

export function tacticalGear(base,o,{mesh,group,oval,batch}){
 fitShield(base,o)
 if(o.swat&&!base.armor){
  const vest=group(o.torso),helmet=group(o.head),dark=0x121922,nylon=0x344350
  oval(helmet,nylon,0,.204,-.009,.302,.254,.319)
  mesh(helmet,dark,0,.18,.124,.264,.056,.108)
  mesh(helmet,0x395362,0,.146,.128,.244,.058,.049)
  oval(helmet,dark,0,.078,.071,.188,.132,.141)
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
 // The muzzle follows the same hand pivot as the pistol aim and recoil
 // animation. Refit the existing prop when a patrol slot is recycled.
 if(o.swat){
  const hand=o.limbs[0].hand
  if(!base.carbine){
   const gun=base.carbine=group(hand,0,-.085,0)
   gun.name='특공대 카빈'
   const dark=0x192027,trim=0x414d5a
   mesh(gun,dark,0,-.07,0,.057,.276,.078)
   mesh(gun,trim,0,.079,-.011,.038,.145,.031)
   mesh(gun,dark,0,.148,-.031,.044,.043,.116)
   mesh(gun,trim,0,-.004,-.064,.047,.062,.116).rotation.x=.19
   mesh(gun,dark,0,-.123,-.097,.043,.058,.167).rotation.x=-.156
   mesh(gun,trim,0,-.243,0,.048,.158,.064)
   for(let i=0;i<6;i++)mesh(gun,dark,0,-.176-i*.023,0,.052,.013,.07)
   mesh(gun,dark,0,-.359,0,.025,.086,.025)
   mesh(gun,trim,0,-.401,0,.037,.047,.037)
   mesh(gun,trim,0,-.051,.048,.033,.186,.019)
   mesh(gun,dark,0,-.041,.078,.047,.069,.043)
   mesh(gun,0x647e84,0,-.077,.078,.033,.005,.03)
   batch(gun)
   gun.userData.muzzle=group(gun,0,-.43,0)
  }else hand.add(base.carbine)
  o.gun=base.carbine;o.muzzle=o.gun.userData.muzzle
 }else base.carbine?.removeFromParent()
 if(base.armor)for(const part of base.armor)part.visible=!!o.swat
}
