import {Vector3,MathUtils} from 'three'
import {contactPoint} from './contact.js'
import {createGolfClub,equipClub} from './golf.js'
import {weaponSwing} from './club-combat.js'
import {tryFlyingKick} from './npc-kick.js'

// Separate patterns by range. The last hit in each sequence commits the
// fighter to a recovery in which the player can punish with an open hook.
const styles={
 captain:{combos:['FR','KL','RLF'],speed:3.66,repeat:1.16,power:10,lines:['퇴근 전에 한 판 더!','출입증부터 반납하세요!']},
 gym:{combos:['RLK','LR','RLF'],speed:3.98,repeat:1.05,power:12,lines:['마지막 한 세트다!','속았지? 이쪽이야!']},
 ridge:{combos:['FK','RLF'],speed:3.14,repeat:1.29,power:8,lines:['북한산 세 바퀴는 더 돌겠다!','하산은 내가 먼저 한다!']},
 angler:{combos:['B','KB'],speed:3.24,repeat:1.18,power:9,lines:['입질 왔다!','월척이다!']},
 boxer:{combos:['LRL','LR'],speed:3.63,repeat:1.04,power:8,lines:['아직 1라운드야!','가드 올려!']},
 striker:{combos:['FF','KF','FKF'],speed:3.9,repeat:1.14,power:9,lines:['왼발도 쓴다!','후반전 시작이다!']},
 chair:{combos:['G','GO','H'],speed:3.42,repeat:1.26,power:14,lines:['내 스윙 한번 볼 텐가?','이번엔 백스윙이다!']}
}
const strokes={G:'sweep',O:'outward',H:'overhead'}
const types={R:'오른훅',L:'왼훅',K:'니킥',F:'발차기',B:'낚시가방'}
const {sin,cos}=Math
const {smoothstep:ss,lerp}=MathUtils

// Shared challenge logic. A knockdown or a successful retreat breaks the
// chain. One duel at a time in a group; active colleagues keep their lane.
export function duel(o,p,dt,now,d,visible,actors,face,move,navigate){
 const kind=o.boss,style=styles[kind]
 if(!style)return
 if(!visible||d>3.2){
  o.sequence=null
  navigate(o,p.pos,dt,style.speed)
  return
 }
 face(o,p)
 if(p.down)return
 const busy=actors.some(k=>k!==o&&k.swing?.target===p&&!k.swing.done)
 if(kind==='striker'&&!busy&&tryFlyingKick(o,p,now,d,true)){
  o.msg='발리 슛!';o.swing.power=15;o.sequence=null
  return
 }
 const side=(o.round||0)%2?1:-1
 const a=o.root.rotation.y
 if(kind==='gym'&&!o.sequence&&d<1.86&&now>=(o.feintReady||0)&&o.cd<=.25){
  o.feintReady=now+3.35
  o.feintEnd=now+.32
  o.msg='여기 봐!';o.time=.84
 }
 if(now<o.feintEnd){
  const slide=dt*side*1.92,back=dt*(now<o.feintEnd-.14?.72:-1.52)
  move(o,cos(a)*slide-sin(a)*back,-sin(a)*slide-cos(a)*back)
  o.moving=true
  return
 }
 if(o.sequence&&now>o.chainEnd)o.sequence=null
 const round=o.round||0
 const combo=o.sequence||style.combos[round%style.combos.length]
 const moveKey=combo[0],bag=moveKey==='B',kick=moveKey==='F',leg=kick||moveKey==='K'
 const stroke=strokes[moveKey]
 const range=stroke?2.07:bag?1.94:kick?1.56:leg?.99:1.16
 if(d>range){
  navigate(o,p.pos,dt,d>1.9?style.speed:2.42)
  return
 }
 if(o.cd>0||busy){
  if(!o.sequence&&kind!=='ridge'&&d<1.62){
   const step=dt*side*(kind==='boxer'?1.13:.61)
   move(o,cos(a)*step,-sin(a)*step);o.moving=true
  }
  return
 }
 if(!o.sequence){
  o.msg=style.lines[round%2];o.time=1.45
 }
 const last=combo.length===1
 const duration=stroke?weaponSwing(o.club,stroke).duration+.125:bag?.97:kick?.69:leg?.57:kind==='gym'||kind==='boxer'?.405:.5
 o.swing=stroke?{
  type:'골프채',style:stroke,side:-1,club:true,weapon:o.club,target:p,offset:0,t:0,
  duration,leg:false,power:stroke==='overhead'?18:style.power
 }:{type:types[moveKey],side:leg?(combo.length%2?1:-1):moveKey==='L'?1:-1,
  t:0,contact:bag?.57:.43,target:p,duration,leg,bag,
  power:style.power+(bag?7:kick?3:leg?2:0)+(last?1:0)}
 // Boxers mix straight punches with overhands and a rising finish.
 if(!leg&&!stroke&&!bag){
  if(kind==='boxer')o.swing.beat=o.sequence?(last?1:2):3
  if(kind==='gym')o.swing.beat=o.sequence?1:2
 }
 o.cd=duration+(last?style.repeat:.045)
 o.sequence=combo.slice(1)
 o.chainEnd=now+duration+.69
 if(last){
  o.round=round+1
  o.openUntil=now+duration+style.repeat*.7
 }
}

function makeCase(mesh,group,oval,root){
 const g=group(root),navy=0x193458,gold=0xf39732,zip=0xced8d9
 // Rod carrier with padded ends, brass pulls, outer reel pocket and grip.
 mesh(g,navy,0,-.114,.227,.135,.144,1.11)
 for(const z of [-.325,.777]){
  oval(g,0x142330,0,-.114,z,.149,.153,.125)
  mesh(g,gold,0,-.114,z,.141,.149,.034)
 }
 mesh(g,zip,0,-.04,.227,.012,.008,1.089)
 mesh(g,0x101824,-.079,-.114,.285,.048,.104,.46)
 mesh(g,gold,-.105,-.097,.286,.008,.014,.447)
 for(const z of [-.146,.146]){
  mesh(g,0x101824,0,-.08,z,.142,.216,.034)
  mesh(g,zip,0,.021,z,.032,.018,.035)
 }
 mesh(g,0x222326,0,0,0,.036,.032,.279)
 mesh(g,gold,0,-.112,.852,.025,.03,.171)
 mesh(g,0x111820,0,-.112,.93,.027,.032,.083)
 return g
}

// The floor actors share skeletons. Build gear once per slot and hide it
// when another tenant occupies that slot, including the pedestrians outside.
export function dressBoss(base,o,mesh,group,oval,batch){
 if(base.ceoIron)base.ceoIron.visible=false
 if(base.kit)for(const parts of Object.values(base.kit))for(const g of parts)g.visible=false
 if(!o.boss)return
 const {boss}=o
 // Keep Kim's practice club and the player's rack independent of the
 // executive's iron. Only the CEO uses this item on this shared rig.
 if(boss==='chair'&&o.hp) equipClub(base.ceoIron??=createGolfClub(),o)
 const kit=base.kit??={}
 if(!kit[boss]){
  const parts=kit[boss]=[]
  if(boss==='angler')parts.push(makeCase(mesh,group,oval,base.root))
  else if(boss==='gym'||boss==='boxer'){
   for(const l of base.limbs){
    const g=group(l.hand);parts.push(g)
    oval(g,boss==='gym'?0x131921:0xbb3123,0,-.05,0,.124,.135,.131)
    oval(g,boss==='gym'?0xe29335:0xeacaac,0,.007,0,.128,.042,.128)
   }
  }else if(boss==='striker'){
   const g=group(base.limbs.find(l=>l.j===1).arm);parts.push(g)
   for(const y of [-.14,-.16,-.18])oval(g,y===-.16?0x182039:0xffc832,0,y,0,.164,.062,.165)
  }else{
   const g=group(base.torso);parts.push(g)
   if(boss==='ridge'){
    for(const j of [-1,1])oval(g,0xc35020,.081*j,.533,.102,.174,.082,.084).rotation.z=j*.46
    mesh(g,0xeb7025,0,.49,.146,.069,.062,.064)
    mesh(g,0xb03516,.034,.43,.16,.048,.12,.024).rotation.z=.32
   }else{
    for(const x of [.095,.129,.163])mesh(g,0xe9bb53,x,.43,.14,.026,.051,.015)
    oval(g,0xfdc75a,.129,.394,.151,.062,.062,.023)
   }
  }
  for(const g of parts)batch(g)
 }
 for(const g of kit[boss])g.visible=true
 if(boss==='angler')o.caseRig=kit.angler[0]
}

const hand=new Vector3(),target=new Vector3(),point=new Vector3(),axis=new Vector3()
export function casePose(o){
 const bag=o.caseRig,s=o.swing,limb=o.limbs.find(l=>l.j===-1)
 bag.visible=!o.holding
 if(!bag.visible)return
 limb.curl?.()
 limb.hand.localToWorld(hand.set(0,-.055,0))
 o.root.worldToLocal(hand)
 bag.position.copy(hand)
 // Follow the fist on its natural hook arc. Only align the case to the
 // target during the drive; the follow-through swings past the shoulder.
 const t=s?.bag?s.t:0
 const wind=ss(t,0,.31),drive=ss(t,.31,.57),sweep=ss(t,.57,.79),rest=ss(t,.79,1)
 let yaw=-.26-1.47*wind,pitch=-1.04+.66*wind
 if(t>0){
  if(!s.done||!s.angle){
   o.root.worldToLocal(contactPoint(o,s,target)).sub(hand)
   s.angle={yaw:Math.atan2(target.x,target.z),pitch:-Math.atan2(target.y+.114,Math.hypot(target.x,target.z))}
  }
  yaw=lerp(lerp(yaw,s.angle.yaw,drive)+1.16*sweep,-.26,rest)
  pitch=lerp(lerp(pitch,s.angle.pitch,drive)+.4*sweep,-1.04,rest)
 }
 bag.rotation.set(pitch,yaw,0,'YXZ')
}

// Distance to the padded section of the actual swung case, never to the
// owner's origin. The normal line-of-sight and evade checks still apply.
export function caseGap(o,s){
 const bag=o.caseRig
 bag.localToWorld(point.set(0,-.114,-.32))
 bag.localToWorld(axis.set(0,-.114,.79)).sub(point)
 contactPoint(o,s,target)
 const f=MathUtils.clamp(hand.subVectors(target,point).dot(axis)/axis.lengthSq(),0,1)
 return Math.max(0,point.addScaledVector(axis,f).distanceTo(target)-.084)
}
