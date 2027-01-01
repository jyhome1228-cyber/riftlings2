import {Vector3,Quaternion,Euler,MathUtils} from 'three'
import {bend} from './combat.js'
import {castTime,slamTime} from './impulse.js'

const {cos,acos,atan2,hypot}=Math
const {smoothstep:ss,clamp,lerp}=MathUtils
const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))
const aim=new Vector3(),pole=new Vector3(),axis=new Vector3()
const inverse=new Quaternion(),q=new Quaternion(),el=new Euler()

// Solve in the vertical plane through each hip. The planted toe and heel
// have different offsets from the ankle. Keep a tripped knee above the floor
// even when the boot is still sliding behind the hips.
function leg(l,h,z,y,shoePitch,spread,w,trip){
 const {thigh,knee,shoe,j}=l,a=.432,b=.417
 const u=clamp(hypot(h-y,z),.225,a+b-.0007)
 let hip=atan2(-z,h-y)-acos(clamp((a*a+u*u-b*b)/(2*a*u),-1,1))
 let flex=acos(clamp((u*u-a*a-b*b)/(2*a*b),-1,1))
 if(h-a*cos(hip)<.091){
  hip=(trip?1:-1)*acos(clamp((h-.091)/a,-1,1))
  flex=acos(clamp((.091-y)/b,-1,1))-hip
 }
 thigh.quaternion.slerp(q.setFromEuler(el.set(hip,j*spread*.5,j*spread,'ZXY')),w)
 knee.rotation.x=lerp(knee.rotation.x,clamp(flex,.025,2.54),w)
 shoe.quaternion.slerp(q.setFromEuler(el.set(shoePitch-hip-flex,j*.119,0)),w)
}

// Keep the catching hand near the ground while the shoulder passes over it.
// All targets are in the actor frame, independent of the direction of travel.
function brace(l,o,t,w,trip,near,fall,up){
 const {arm,elbow,hand,fingers,j}=l
 const reach=ss(t,.084,near?.355:.427)
 const catchHand=near||trip
 const plant=catchHand?reach*(1-ss(t,near?1.065:.87,near?1.395:1.29)):0
 const flail=pulse(t,.02,near?.141:.217,.49)
 const fold=ss(t,.83,1.26)
 const height=(trip?1.04:1.22)+.29*flail
 const y=lerp(height,catchHand?.053:.247,reach)+up*.944+(catchHand?0:.43*fold*(1-up))
 const z=trip?.32+.365*fall-.424*fold:.213-.443*fall+.3*fold
 aim.set(j*(.33+.316*flail+.142*fall-.194*fold),y,z)
 // Close the forearms over the face as the pane gives way. On a hard
 // stop the hands splay at the shoulders before reaching for the floor.
 if((o.tumble==='rush'||o.tumble==='dive')&&o.flight?.rush&&t<.344){
  // The straight peels back one shoulder. A two-foot impact first
  // catches the hands at the ribs before both arms spread for landing.
  const boots=o.tumble==='dive'
  const recoil=pulse(t,.007,near?.126:.162,.344)
  const x=boots?(near?.49:.61):(near?.63:.22)
  const y=boots?(near?.38:.49):(near?.41:.57)
  aim.lerp(axis.set(j*x,o.body.position.y+y,near?.063:.295),recoil)
 }else if(o.tumble==='projectile'&&t<.345){
  // The broad seat forces the arms apart. A screen catches one forearm,
  // while the opposite hand rises toward the cheek before the fall.
  const seat=o.flight?.tool==='chair'
  const check=pulse(t,.014,near?.132:.166,.345)
  const width=seat?(near?.64:.53):(near?.52:.146)
  const lift=seat?(near?.34:.52):(near?.42:.619)
  aim.lerp(axis.set(j*width,o.body.position.y+lift,near?.095:.292),check)
 }else if(o.tumble==='sweep'&&o.flight?.tool){
  // The arm on the struck side is flung wide. The opposite palm trails
  // across the ribs before reaching down into the normal landing brace.
  const whip=pulse(t,.012,near?.128:.165,.356)
  aim.lerp(axis.set(j*(near?.69:.14),o.body.position.y+(near?.47:.39),near?-.04:.34),whip)
 }else if(o.tumble==='cast'||o.tumble==='slam'){
  const tuck=pulse(t,0,.14,.32)
  aim.lerp(axis.set(j*(near?.58:.43),o.body.position.y+(near?.32:.57),near?-.034:.23),tuck)
 }else if(o.tumble==='glass'){
  const guard=pulse(t,0,near?.143:.165,.332)
  aim.lerp(axis.set(j*(near?.127:.102),o.body.position.y+(near?.63:.575),.214),guard)
 }else if(o.tumble==='wall'){
  const brace=pulse(t,0,.102,.255)
  aim.lerp(axis.set(j*.68,o.body.position.y+(near?.568:.403),.037),brace)
 }
 aim.sub(o.body.position).applyQuaternion(inverse)
 // Soften the last few centimetres of reach at full elbow extension.
 aim.sub(arm.position)
 const d=aim.length()
 if(d>.51)aim.setLength(.51+.079*Math.tanh((d-.51)/.079))
 aim.add(arm.position)
 pole.set(j*.89,-.08+.31*plant-(o.tumble==='glass'?.79*flail:0),-.81).applyQuaternion(inverse)
 bend(arm,elbow,aim,pole,.31,.29,-1,w)

 // Extend the palm, leaving the wrist free during the first flinch.
 q.copy(o.body.quaternion).multiply(o.torso.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion)
 axis.set(0,-1,0).applyQuaternion(q)
 if(axis.y<0&&plant>0){
  const angle=Math.asin(clamp(-axis.y,0,1))
  axis.set(-axis.z,0,axis.x).normalize().applyQuaternion(q.invert())
  if(axis.lengthSq()>.5)hand.quaternion.slerp(q.setFromAxisAngle(axis,angle),plant*w)
 }
 fingers.rotation.z=lerp(fingers.rotation.z,-j*(.213+.77*flail),w)
}

// Layer over the ordinary locomotion pose. World displacement, collision,
// damage and ragdolls remain with their respective controllers.
// Leave the first cross-body sweep within reach of a return stroke. A
// strike from above folds at the knees, a kick carries the hips backwards.
export function knockdown(o,type,style,bulk,now){
 if(o.seatBlend)return null
 if(type==='던지기'&&(style==='chair'||style==='monitor'))return 'projectile'
 if(type==='구르기')return 'roll'
 if(type==='왼훅'&&now<o.hookUntil)return 'hook'
 if(type==='골프채'){
  if(style==='overhead')return 'fold'
  if(style==='outward'||o.hp<=o.maxHP*.5)return 'sweep'
 }
 if(type==='날아차기'||type==='되돌려차기'||type==='뒤돌려차기'||bulk)return 'launch'
 return null
}

export function tumblePose(o){
 if(!(o.down>0)||!o.tumble)return
 const struck=o.tumble==='projectile',rush=o.tumble==='rush'
 const fold=o.tumble==='fold',launch=struck||rush||o.tumble==='launch',sweep=o.tumble==='sweep'
 const elapsed=1.65-o.down,trip=fold||o.tumble==='roll',spin=o.tumble==='spin'
 // Sync hips, hands and boots with ground contact. The two casts share
 // the same recovery poses but have distinct airtime and release heights.
 const slam=o.tumble==='slam',thrown=slam||o.tumble==='cast'
 const duration=slam?slamTime:castTime,u=clamp(elapsed/duration,0,1)
 const t=!thrown?elapsed:elapsed<duration?.407*u:.407+(elapsed-duration)*(1.65-.407)/(1.65-duration)
 const desk=o.tumble==='desk',heavy=o.tumble==='dive'
 const wall=o.tumble==='wall',glass=o.tumble==='glass',collision=wall||glass
 if(!trip&&!launch&&!sweep&&!spin&&!heavy&&!desk&&!collision&&!thrown&&o.tumble!=='hook')return
 const kicked=(launch||spin||heavy)&&o.flight?.kick
 const w=(thrown?1:ss(t,0,.126))*(1-ss(t,1.402,1.65))
 if(!w)return
 const {body,torso,head}=o
 // Spin follows each victim's bearing. Club contact follows the blade.
 const projectile=o.flight?.stroke==='projectile'
 const seat=projectile&&o.flight.tool==='chair'
 const side=spin?o.spinSide||1:desk&&o.deskImpactSide?o.deskImpactSide:
  sweep||collision||struck?o.impactSide||1:o.react==='왼훅'?-1:o.react==='오른훅'?1:o.i%2?1:-1
 const arc=pulse(t,.016,.157,.374)
 const wrap=sweep?pulse(t,.014,.215,.622):0
 const compress=fold?pulse(t,.01,.149,.326):0
 // A desk first stops the pelvis at tabletop height. The torso tips
 // over the edge and both feet lift as the panels split under the body.
 const driven=sweep&&o.flight?.tool
 const fall=thrown?ss(u,.07,.94):ss(t,struck?.164:driven?.153:kicked?.179:wall?.09:glass?.128:desk?.135:fold?.012:trip?.026:launch?.115:.079,.407)
 // Delay the feet behind the hips in flight. On rebound the pelvis slides
 // down first, with the upper back still against the wall and knees folding.
 const carry=driven?pulse(t,.004,.156,.402):0
 const toss=struck&&projectile?pulse(t,.013,seat?.167:.147,.4):0
 const check=projectile&&(collision||desk)?pulse(t,0,.136,.312):0
 const sail=kicked?pulse(t,.01,.157,.384):0
 // A sprint straight carries one shoulder ahead of the hips, while a
 // dropkick lifts the hips almost square. Finish before the floor hand-off.
 const runner=o.flight?.rush
 const drive=rush?pulse(t,.017,.158,.403):0
 const boot=heavy&&runner?pulse(t,.008,.171,.403):0
 const checkEdge=runner&&(desk||collision)?pulse(t,.014,.145,.312):0
 const twistOut=drive*.34-boot*.19+checkEdge*(desk?.21:.13)
 const recoil=collision?pulse(t,0,wall?.135:.101,.366):0
 const vault=desk?pulse(t,0,.151,.398)*(o.flight?.tool?1.21:1):0
 const bounce=pulse(t,.404,.478,.615)
 const settle=pulse(t,.267,.574,.905)
 const sit=ss(t,trip?.742:.805,1.238)
 const up=ss(t,1.115,1.594)
 const braceSide=pulse(t,.646,1.018,1.381)
 const twist=twistOut+.33*carry+(seat?-.36:.29)*toss+pulse(t,.021,.192,.426)*(spin?1.46:wall?.5:glass?1.3:1)
 const airborne=spin?pulse(t,0,.147,.403):thrown?(slam?.44:.84)*pulse(t,0,.19,.4):0
 const diveLift=heavy?.161*arc+.032*bounce:0
 const impulseHeight=.121*drive+.079*boot+(desk?.065:.042)*checkEdge
 const h=thrown&&elapsed<duration
  ?.174+(slam?.596*(1-u)*(1+.42*u):(.976+.28*u)*(1-u*u))
  :.901+impulseHeight+(driven||toss?o.flight.lift*(carry+toss):0)+.074*vault+diveLift+.153*airborne-.108*compress+(launch?.112:0)*arc-.727*fall+(trip?-.034:wall?-.057:.059)*pulse(t,0,.149,.292)+(thrown?.084:.044)*bounce+.197*sit+.528*up+.093*sail
 const pitch=trip
  ?.244+.296*compress+1.281*fall-.123*bounce-.997*sit-.528*up
  :-.3-.221*drive-.086*boot-.195*carry-(seat?.333:.223)*toss-.55*vault-1.242*fall+(thrown?.189:.094)*bounce+2.13*sit-.588*up-.214*sail+(wall?.59:.19)*recoil
 body.position.set(lerp(body.position.x,side*(.056*drive+.089*wrap+.064*settle+.083*braceSide),w),
  lerp(body.position.y,h,w),lerp(body.position.z,(trip?.104:-.084)*fall*(1-up)+(wall?.115:.03)*recoil,w))
 body.rotation.set(body.rotation.x*(1-w),lerp(body.rotation.y,side*(.235*wrap+.179*twist+.128*braceSide),w),body.rotation.z*(1-w))
 torso.rotation.set(lerp(torso.rotation.x,pitch,w),
  lerp(torso.rotation.y,side*(.209*wrap+.443*twist+.189*settle-.21*braceSide),w),
  lerp(torso.rotation.z,-side*(.135*wrap+.214*twist+.106*settle+.187*braceSide),w))
 head.rotation.set(lerp(head.rotation.x,(trip?-.27:.34)*fall*(1-up)-.24*twist+.308*recoil,w),
  lerp(head.rotation.y,side*(.425*twist+.289*settle),w),lerp(head.rotation.z,.159*side*twist,w))
 inverse.copy(body.quaternion).multiply(torso.quaternion).invert()
 for(const l of o.limbs){
  const near=l.j===side
  const extend=trip?ss(t,near?0:.043,near?.302:.338):ss(t,near?.019:.093,near?.39:.458)
  const tuck=trip?ss(t,near?1.169:1.214,near?1.469:1.486):ss(t,near?.86:.955,near?1.23:1.337)
  const slide=extend*(1-tuck)
  const lift=(heavy?1.18:1)*pulse(t,near?.064:.104,near?.292:.366,near?.588:.726)
  // Let the feet trail the accelerating trunk, then kick up independently
  // when the shoulders meet a desk or pane. Fade before the rebound ends.
  const trail=(near?.096:.257)*toss+(near?.043:.241)*drive+(near?.136:.049)*boot
  const lag=(near?.221:.135)*drive+(near?.169:.086)*boot+(near?.12:.183)*checkEdge*(desk?.38:1)
  const kickUp=lag+(near?.276:.355)*toss+(near?.137:.074)*check
  const z=(trip?-.795:.726)*slide+(near?-.071:.167)*tuck+(near?.068:.165)*recoil+(near?.076:.207)*sail+(near?.04:.163)*carry+trail
  const y=.069+(thrown?(slam?.24:.39)*(1-ss(t,.109,.31)):0)+vault*(near?.38:.57)+diveLift+airborne*(near?.16:.23)+(launch?.135*arc:0)+(trip?.161:.009)*slide+lift*(trip?.153:near?.216:.374)+.08*pulse(t,.914,1.108,1.278)+(near?.111:.189)*sail+(near?.22:.35)*carry+(near?.234:.116)*recoil+kickUp
  const spread=.036+.094*airborne+.152*slide+.061*braceSide
  // The trailing ankle opens as the knee folds. On a desk impact
  // the shoe tips up before the calf comes to rest on the loose panels.
  const ankle=lag*(near?.72:-.61)-checkEdge*.15
  leg(l,h,z,y,(trip?.851:-1.175)*slide+ankle,spread,w,trip)
  brace(l,o,t,w,trip,near,fall,up)
 }
}
