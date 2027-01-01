import {Vector3,MathUtils} from 'three'
import {contactPoint} from './contact.js'
import {createGolfClub,equipClub} from './golf.js'
import {weaponSwing} from './club-combat.js'
import {tryFlyingKick} from './npc-kick.js'
import {guardBeat} from './boss-guard.js'

// Separate patterns by range. The last hit in each sequence commits the
// fighter to a recovery in which the player can punish with an open hook.
const styles={
 ridge:{combos:['FK','RLF'],speed:3.14,repeat:1.29,power:8,lines:['북한산 세 바퀴는 더 돌겠다!','하산은 내가 먼저 한다!']},
 gym:{combos:['RLK','LR','RLF'],press:['KLR','FRK'],speed:4.46,repeat:.98,power:12,
  lines:['너 간 뒤에 인사팀 왔어.','다들 네 얘기만 하던데?','대리 불렀더니 진짜 대리가 왔네.']},
 angler:{combos:['B','KB','FB'],press:['KB','BF'],speed:3.97,repeat:1.08,power:10,
  lines:['이력서 공개로 해 두셨더라고요.','희망 연봉, 0 하나 더 쓰셨죠?','추천인에 왜 제 이름을 써요?']},
 boxer:{combos:['LRL','RL','LF'],press:['RLLK','LRF'],speed:4.74,repeat:.89,power:9,
  lines:['회사 계정으로 쓰면 어떡해!','좋아요 누른 건 나야.','조회수 반은 네 어머니시던데?']},
 striker:{combos:['FF','KF','FKF'],press:['KRF','FLF'],speed:4.61,repeat:.99,power:10,
  lines:['병가 낸 날 두 골 넣었더군.','사진에 날짜도 찍혀 있던데?','내가 상대 팀 감독이야.']},
 chair:{combos:['G','GO','H'],press:['OH','GO'],speed:4.03,repeat:1.05,power:14,
  lines:['아직 대리야? 누구한테 찍혔어?','이력서에 쓴 그 열정은?','사직서는 내일 다시 가져와.']},
 captain:{combos:['FR','KL','RLF'],press:['KLF','FRK'],speed:4.53,repeat:.93,power:11,
  lines:['그 카메라, 소리도 녹음돼요.','거기 사각지대 아니에요.','지난번엔 혼자 춤추시던데.']}
}
// A step has a visible setup followed by a cut back into range. Boxers
// take the outside line, longer weapons give ground to keep a full arc.
const footwork={
 gym:    {time:.29,side:2.62,back:.88,drive:2.93},
 angler: {time:.32,side:1.84,back:2.67,drive:1.44},
 boxer:  {time:.22,side:4.02,back:1.89,drive:3.78},
 striker:{time:.27,side:3.18,back:1.41,drive:3.45},
 chair:  {time:.31,side:2.19,back:2.38,drive:1.81},
 captain:{time:.24,side:2.92,back:.96,drive:3.84}
}
const strokes={G:'sweep',O:'outward',H:'overhead'}
const types={R:'오른훅',L:'왼훅',K:'니킥',F:'발차기',B:'낚시가방'}
const {sin,cos}=Math
const {smoothstep:ss,lerp}=MathUtils

function sidestep(o,p,dt,now,d,range,press,move){
 const step=footwork[o.boss]
 if(!step||o.sequence||now<o.openUntil)return false
 const attack=p.swing
 const threatened=attack?.target===o&&!attack.done&&attack.t>.07&&attack.t<(attack.contact??.43)
 if(now>=(o.feintReady||0)&&o.cd<=.25){
  const approach=d>range+.24&&d<2.92
  if(threatened||approach||o.boss==='gym'&&d<1.86){
   o.feintReady=now+(press?1.63:2.41)
   o.feintEnd=now+step.time
   o.cutSide=-(o.cutSide||1)
   o.slip=threatened
  }
 }
 if(!(now<o.feintEnd))return false
 // An attacking player can still catch the step or pin it against a desk.
 // Never discard a hit, jump through solids or snap straight to the flank.
 const load=now<o.feintEnd-step.time*.44
 const across=dt*o.cutSide*step.side*(load?1:.59)
 const forward=dt*(load?(o.slip?-3.82:d>range+.24?1.02:-step.back):step.drive)
 const a=o.root.rotation.y
 move(o,cos(a)*across+sin(a)*forward,-sin(a)*across+cos(a)*forward)
 o.moving=true
 return true
}

// A stagger or successful retreat interrupts a string. Keep the recovery
// window after its last strike exposed to the player's counterattack.
export function duel(o,p,dt,now,d,visible,actors,face,move,navigate){
 const kind=o.boss,style=styles[kind]
 if(!style)return
 const press=!!style.press&&o.hp<=o.maxHP*.5
 const speed=style.speed+(press?.39:0)
 if(visible&&d<=3.2)face(o,p)
 const busy=visible&&d<=3.2&&actors.some(k=>k!==o&&k.swing?.target===p&&!k.swing.done)
 if(guardBeat(o,p,dt,now,d,visible,busy,navigate))return
 if(!visible||d>3.2){
  o.sequence=null;o.feintEnd=0
  navigate(o,p.pos,dt,speed)
  return
 }
 if(p.down||p.flight){o.sequence=null;o.feintEnd=0;return}
 if(kind==='striker'&&!busy&&!o.sequence&&tryFlyingKick(o,p,now,d,true)){
  o.msg='일요일엔 무릎 아프다며!';o.swing.power=15;o.feintEnd=0
  o.openUntil=now+1.56
  return
 }
 if(o.sequence&&now>o.chainEnd)o.sequence=null
 const round=o.round||0,side=round%2?1:-1
 const options=press?style.press:style.combos
 const combo=o.sequence||options[round%options.length]
 const moveKey=combo[0],bag=moveKey==='B',kick=moveKey==='F',leg=kick||moveKey==='K'
 const stroke=strokes[moveKey]
 const range=stroke?2.07:bag?1.94:kick?1.56:leg?.99:1.16
 if(!busy&&sidestep(o,p,dt,now,d,range,press,move))return
 if(d>range){
  // Don't waste a knee or a short hook following a knockback. Close the
  // gap on foot while the link is still live, then restart if it expires.
  navigate(o,p.pos,dt,d>1.9||o.sequence&&style.press?speed:style.press?3.18:2.42)
  return
 }
 if(o.cd>0||busy){
  if(!o.sequence&&kind!=='ridge'&&d<1.62&&!(now<o.openUntil)){
   const a=o.root.rotation.y,step=dt*side*(kind==='boxer'?1.86:.98)
   move(o,cos(a)*step,-sin(a)*step);o.moving=true
  }
  return
 }
 if(!o.sequence){
  o.msg=style.lines[round%style.lines.length];o.time=1.75
 }
 const last=combo.length===1
 const punch=kind==='boxer'?.366:kind==='gym'?.385:kind==='captain'?.414:.5
 const duration=stroke?weaponSwing(o.club,stroke).duration+(press?0:.065):bag?(press?.81:.89):
  kind==='ridge'?(kick?.69:leg?.57:.5):(kick?.61:leg?.518:punch)*(press?.94:1)
 o.swing=stroke?{
  type:'골프채',style:stroke,side:-1,club:true,weapon:o.club,target:p,offset:0,t:0,
  duration,leg:false,power:stroke==='overhead'?18:style.power
 }:{type:types[moveKey],side:leg?(combo.length%2?1:-1):moveKey==='L'?1:-1,
  t:0,contact:bag?.57:.43,target:p,duration,leg,bag,
  power:style.power+(bag?7:kick?3:leg?2:0)+(last?1:0)}
 if(!leg&&!stroke&&!bag){
  if(kind==='boxer')o.swing.beat=o.sequence?(last?1:2):3
  if(kind==='gym')o.swing.beat=o.sequence?1:2
  if(kind==='captain')o.swing.beat=last?2:3
 }
 const repeat=style.repeat*(press?.89:1)
 o.cd=duration+(last?repeat:.045)
 o.sequence=combo.slice(1)
 o.chainEnd=now+duration+.69
 if(last){
  o.round=round+1
  o.openUntil=now+duration+repeat*.7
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
