import * as T from 'three'
import {bend} from './combat.js'
import {buildStreet,arrival,exitSigns,streetCostume,streetBounds,streetClip} from './street-scene.js'

const {abs,atan2,cos,sin,hypot}=Math
const {smoothstep,clamp}=T.MathUtils
const wrist=new T.Vector3(),pole=new T.Vector3()

// Each encounter has an opening, an answer to E and its own walk cycle.
// Encounters can be passed on either side without stopping to talk or fight.
export function pedestrians(){
 return [
  ['선교인','퇴근길에 전단지 돌리는',-.99,-72,0x47615a,'선생님! 좋은 말씀 잠깐 듣고 가세요.','아, 많이 피곤하시구나. 조심히 들어가세요!','전단지 받기','paper'],
  ['길빵남','바람 부는 쪽으로만 걷는',.78,-84,0x393948,'아, 뒤에 사람 있는 줄 몰랐네.','알았어요, 끌게요. 미안합니다.','담배 꺼 달라기','smoke'],
  ['배달 기사','주소 한 줄 빠진',-1.86,-92.2,0x22575d,'저기요, 솔빛아파트 101동이 어디예요?','아, 건널목 건너서 직진이요? 감사합니다!','길 알려주기','courier'],
  ['취객','막차 두 번 놓친',1.65,-108,0x65433b,'어어, 잠깐… 여기서 택시 잡혀요?','그쪽이 정류장이야? 와, 살았다!','정류장 알려주기','tipsy'],
  ['전단지 알바','오늘이 첫 출근인',-.92,-120,0x465b82,'헬스장 오늘 마감이에요! 딱 한 장 남았어요!','저도 이제 퇴근이네요. 감사합니다!','마지막 장 받기','gym'],
  ['경비 아저씨','매일 먼저 인사하는',1.42,-134,0x243d5c,'박 대리, 오늘은 걸어왔어?','고생했네. 집에 가서 푹 쉬어.','인사하기','caretaker']
 ].map(([name,nickname,x,z,coat,line,answer,label,street],i)=>({
  name,nickname,x,z,coat,line,answer,label,street,hp:70+5*(i%3),maxHP:70+5*(i%3),
  voiceKey:name,security:false,client:false,seat:null,answered:false,met:false
 }))
}

const rattle=['잠깐만요!','뭐야, 왜 그래요?','다들 좀 진정해요!']
function extras(){
 const base={hp:75,maxHP:75,security:false,client:false,seat:null,answered:false,met:false}
 const teens=[[-1.68,-79],[1.91,-78.6],[-1.01,-77.6],[1.36,-80.2],[-2.44,-80.48]]
 const lines=['아저씨, 만 원만 빌려줘 봐요.','지갑 좀 봅시다.','현금 없으면 송금하면 되잖아요.','형, 그냥 보내 주자.','야, 저기 경찰차 아니냐?']
 return teens.map(([x,z],i)=>({...base,x,z,street:'student',name:['고등학생 민수','고등학생 재호','고등학생 현우','고등학생 준혁','고등학생 동환'][i],leader:i===0,
  nickname:'삥 뜯는 무리',coat:i%2?0x303947:0x20293e,line:lines[i],answer:'아, 신고는 하지 마요! 얘들아, 가자.',label:'신고한다고 경고하기'}))
}
export function homeWalk({scene,p,occupants,sun,mesh,group,batch,oval}){
 const {npcs,staff,guards,all}=occupants
 let active=false,done=false,clock=0,district,heardUntil=0,exit,neighbor=null
 const env={scene,mesh,group,batch,oval}
 function byExit(){return !active&&abs(p.pos.x)<=4.75&&p.pos.z<=-39.6}
 function nearDoor(){return active&&!done&&p.hp>0&&abs(p.pos.x)<1.88&&p.pos.z<=arrival+1.86}
 function nearPerson(){
  if(!active||done||!p.hp||nearDoor())return null
  let d=Infinity,best=null
  for(const o of staff){
   if(o.street==='student'&&!o.leader)continue
   if(!o.street||o.count||o.answered||!o.hp||o.down||o.flight)continue
   const r=p.pos.distanceTo(o.pos)
   // A moving passerby shouldn't switch off the button between releasing
   // the joystick and tapping the prompt.
   if(r>=d||r>(neighbor===o?3.14:2.62))continue
   d=r;best=o
  }
  neighbor=best
  return neighbor
 }
 function* prepare(){
  if(active)return false
  // Keep the same player, weapon, health, joint instances, and facial rigs.
  // The walk is one-way. Indoors is behind the entrance wall so it can be
  // culled without disposing of any geometry shared with the pedestrians.
  district=yield* buildStreet(env)
  active=true
  if(exit)exit.visible=false
  for(const o of npcs){
   o.root.visible=o.floor.visible=false
   o.tag.hidden=true
   if(o.gun)o.gun.removeFromParent()
  }
  npcs.length=guards.length=staff.length=0
  all.length=1
  for(const record of [...pedestrians(),...extras()]){
   const o=occupants.add(record)
   o.costume=streetCostume(env,o)
   if(record.street==='student'){
    o.head.rotation.y=(o.i%3-1)*.19
    o.tag.childNodes[1].nodeValue=o.name
   }
   if(o.i%3===0)yield "보행자"
  }
  p.pos.set(0,0,-64)
  p.root.rotation.y=Math.PI
  p.footwork=null
  scene.background.setHex(0xdda282)
  scene.fog=new T.FogExp2(0xe6a98c,.026)
  for(const light of scene.children){
   if(light.isSpotLight)light.visible=false
   if(light.isHemisphereLight){
    light.color.set(0xd5e4ff)
    light.groundColor.set(0xc0a393)
    light.intensity=1.73
   }
  }
  sun.intensity=2.75;sun.color.set(0xffc488)
  Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-8,top:8,near:.12,far:45})
  sun.shadow.camera.updateProjectionMatrix()
  update(0)
  return true
 }
 function start(){
  const steps=prepare()
  let next
  do next=steps.next();while(!next.done)
  return next.value
 }
 let driver=null
 function update(dt){
  if(!active){
   const open=guards.length>0&&!guards.some(g=>g.hp>0)
   if(open&&!exit)exit=exitSigns(env)
   if(exit)exit.visible=open
   return
  }
  if(done)return
  clock+=dt
  sun.target.position.set(0,.28,p.pos.z-2)
  sun.position.set(6,10,p.pos.z+11)
  sun.target.updateMatrixWorld()
  district.update(clock,p.pos)
  if(!driver&&district.exited(clock)){
   driver=occupants.add({name:'인도 위 운전자',nickname:'비상등 켜면 다 되는 줄 아는',street:'driver',x:1.08,z:-114.8,
    hp:95,maxHP:95,coat:0x815039,line:'야! 차 들어오는 거 안 보여?!',answer:'아, 여기가 인도라고요? 잠깐 세운 건데!',label:'인도라고 따지기'})
   driver.costume=streetCostume(env,driver)
   driver.msg=driver.line;driver.time=3;driver.met=true;driver.exitTime=clock
   driver.root.rotation.y=-Math.PI/2
  }
 }
 function idle(o,dt,move){
  if(!active||!o.street||done||!p.hp||o.hit>0||o.down||o.flight||o.swing)return
  const r=p.pos.distanceTo(o.pos)
  if(o.street==='student'&&!o.answered){
   if(!o.met&&r<5.2){
    o.met=true
    if(o.leader){o.msg=o.line;o.time=3.4;heardUntil=clock+2.75}
    else o.bark=clock+1.3+(o.i-7)*.98
   }
   if(o.bark&&clock>=o.bark&&clock>heardUntil&&r<5){
    o.bark=0;o.msg=o.line;o.time=2;heardUntil=clock+2.2
   }
  }
  if(!o.met&&(r<=3.24||r<=4.75&&clock>heardUntil)){
   o.met=true
   o.msg=o.line;o.time=2.95
   heardUntil=clock+1.25
  }
  const s=o.street,prevX=o.pos.x,prevZ=o.pos.z
  // The missionary and promoter step towards a passerby once, then yield.
  // The smoker walks ahead and moves away from the path if asked to stop.
  const ahead=o.pos.z<p.pos.z
  let tx=o.homePos.x,tz=o.home
  if(s==='driver'){tx=.76;tz=-111.25}
  else if(s==='student'&&o.met){
   tx=Math.sign(tx)*(o.answered?2.51:.83+Math.abs(tx)*.26)
   if(!o.answered&&r<5)tz+=clamp(p.pos.z-tz,-.8,.8)
  }
  else if(o.answered)tx=2.34*Math.sign(tx)
  else if(s==='smoke'){
   tz+=2.24*cos(clock*.54)
   tx+=.21*sin(clock*1.09)
  }else if(s==='tipsy'){
   tx+=.75*sin(clock*.87);tz+=.35*sin(clock*1.19)
  }else if((s==='paper'||s==='gym')&&o.met&&r<4.8&&ahead){
   tx=clamp(p.pos.x-.65,-2.28,1.45);tz+=.44
  }else if(s==='courier')tx+=.3*cos(clock*1.65)
  const dx=tx-o.pos.x,dz=tz-o.pos.z,d=hypot(dx,dz)
  if(d>.043&&(r>1.08||o.answered)){
   const step=Math.min(1,dt*(s==='tipsy'?.63:s==='smoke'?1.36:1.12)/d)
   move(o,dx*step,dz*step)
  }
  o.moving=hypot(prevX-o.pos.x,prevZ-o.pos.z)>.001
  const heading=r<4.65&&(!o.answered||o.time>0)?atan2(p.pos.x-o.pos.x,p.pos.z-o.pos.z):
   o.moving?atan2(dx,dz):s==='courier'?.42:s==='caretaker'?-.53:.03
  const diff=heading-o.root.rotation.y
  o.root.rotation.y+=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*6))
  // Only one brief witness comment. No automatic attack on a passerby.
  if(r<4.3&&o.time<=0&&clock>heardUntil&&staff.some(other=>other!==o&&other.hit>.1&&other.pos.distanceTo(o.pos)<4.5)){
   o.time=1.56;o.msg=rattle[o.i%rattle.length];heardUntil=clock+3.65
  }
 }
 function pose(o){
  if(!active||!o.costume)return
  const clear=o.hp>0&&!o.count&&!o.down&&!o.flight&&!o.swing&&!o.hit
  const s=o.street
  if(s==='driver'&&clear){
   const age=clock-o.exitTime
   o.torso.rotation.x+=.38*(1-smoothstep(age,0,.68))
   o.head.rotation.z+=.12*cos(age*6)*smoothstep(o.time,0,1)
  }
  const offer=s==='paper'||s==='gym'
  const smoke=s==='smoke'
  const show=clear&&!o.answered
  const {prop,puff}=o.costume
  if(prop)prop.visible=show
  if(puff)puff.visible=show
  if(!clear)return
  const talking=smoothstep(o.time,0,.34),cycle=(.5+.5*sin(clock*1.85))
  if(s==='tipsy'){
   o.torso.rotation.z+=.161*sin(clock*2.4)
   o.head.rotation.y+=.21*cos(clock*2.9)
  }
  if(s==='caretaker')o.head.rotation.x+=talking*.203*sin(5*clock)
  const l=o.limbs[0]
  const raise=show&&smoke?smoothstep(cycle,.11,.79):talking
  const amount=show&&(offer||smoke||s==='courier')?1:talking
  if(!amount)return
  if(offer&&show)wrist.set(-.144,.279+.075*raise,.314+.185*raise)
  else if(smoke&&show)wrist.set(-.173+.124*raise,.235+.346*raise,.222-.034*raise)
  else if(s==='courier'&&show)wrist.set(-.09,.354,.245)
  else if(s==='driver')wrist.set(-.25,.52+.17*sin(clock*10),.59)
  else wrist.set(-.315,.57+.028*sin(clock*7),.31)
  bend(l.arm,l.elbow,wrist,pole.set(-.73,-.9,-.45),.31,.29,-1,amount)
  l.fingers.rotation.z=show&&prop?1.46:.23
  l.curl?.()
  if(show&&prop){
   // Let the hand carry the prop. Keep the flat leaflet perpendicular to
   // the torso as the elbow extends, without snapping the hand onto it.
   prop.quaternion.copy(l.arm.quaternion).multiply(l.elbow.quaternion)
    .multiply(l.hand.quaternion).invert()
   if(smoke){
    puff.position.y=.15+.044*cycle
    puff.position.x=.06*cos(clock*2)
    puff.scale.setScalar(.52+.48*cycle)
   }
  }
 }
 function interact(){
  const other=nearPerson()
  if(!other)return false
  if(other.street==='student')for(const o of staff)if(o.street==='student'){
   o.answered=o.met=true;o.time=0;o.bark=0
  }
  other.answered=other.met=true
  other.time=2.42
  other.msg=other.answer
  heardUntil=clock+1.57
  return true
 }
 function finish(){
  if(!nearDoor()||!p.hp)return false
  done=true
  district.arrive()
  return true
 }
 return {start,prepare,finish,update,interact,nearPerson,nearDoor,byExit,idle,pose,valid:(x,z)=>streetBounds(x,z)&&!district?.blocked(x,z,.23),clip:streetClip,
  clear(a,b){
   if(streetClip(a,b)<1)return false
   const n=Math.ceil(a.distanceTo(b)/.24)
   for(let i=1;i<n;i++)if(district.blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
   return true
  },
  get active(){return active},get done(){return done},get total(){return active?staff.length:12},
  get met(){return active?staff.filter(o=>o.met).length:0},
  get label(){return nearPerson()?.label||''},
  get area(){
   if(done)return '우리 집'
   const z=p.pos.z
   return z> -93?'가온로 상점가':z> -102?'은행나무 사거리':z> -126?'한빛시장 입구':'솔빛아파트 101동'
  },
  get tip(){
   if(done)return '오늘도 고생했습니다.'
   if(nearDoor())return '101동 공동현관'
   if(p.pos.z<arrival+2.2)return '가운데 공동현관으로 이동'
   const d=Math.ceil(Math.max(0,p.pos.z-arrival))
   return '솔빛아파트 101동까지 '+d+'m  ·  '+(p.pos.z> -92?'보도 따라 직진':p.pos.z> -102?'횡단보도 건너기':'불 켜진 현관으로')
  }
 }
}
