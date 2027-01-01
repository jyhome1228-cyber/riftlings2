import {MathUtils,Quaternion,Vector3} from 'three'
import {bend} from './combat.js'
import {fistLength,heelY,heelZ} from './contact.js'
import {punchStyle} from './punch-style.js'

const {smoothstep:ss}=MathUtils
const {max,min,sin,sqrt}=Math
const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))

// Solve to the striking heel instead of clamping a world-space shoe to
// the shin. Fold the chosen ankle angle into the length and direction
// of the knee-to-heel segment, then undo the offset at the hinge.
const heelAim=new Vector3(),heelPole=new Vector3(),heelAxis=new Vector3(1,0,0)
const heelRotation=new Quaternion()
export function driveHeel(l,body,goal,pole,pitch,weight){
 if(weight<=0)return
 const {thigh,knee,shoe}=l
 const c=Math.cos(pitch),s=sin(pitch)
 const down=.417-heelY*c+heelZ*s,back=-heelY*s-heelZ*c
 heelRotation.copy(body.quaternion).invert()
 heelAim.copy(goal).sub(body.position).applyQuaternion(heelRotation)
 heelPole.copy(pole).applyQuaternion(heelRotation)
 // At full extension the heel sits behind the shin axis. Ease into
 // the limit before the hinge would bend backwards on a long miss.
 const lower=Math.hypot(down,back),reach=.432+lower-.042
 const distance=heelAim.distanceTo(thigh.position)
 if(distance>reach)heelAim.sub(thigh.position)
  .setLength(reach+.036*Math.tanh((distance-reach)/.036)).add(thigh.position)
 bend(thigh,knee,heelAim,heelPole,.432,lower,1,weight)
 knee.rotateX(-Math.atan2(back,down)*weight)
 shoe.quaternion.slerp(heelRotation.setFromAxisAngle(heelAxis,pitch),weight)
}

// The clavicle pivots about the sternum, changing both the height and
// reach of the upper arm. Keep the shoulder socket on an arc, so the arm
// cannot separate from the jacket. Set the socket before solving the elbow.
export function clavicle(l,rise,reach){
 const socket=l.arm.position
 const rest=l.socketRest??=socket.clone()
 const radius=rest.x*rest.x
 socket.set(l.j*sqrt(max(.001,radius-rise*rise-reach*reach)),rest.y+rise,rest.z+reach)
}
export function resetShoulders(o){
 for(const l of o.limbs)if(l.socketRest)l.arm.position.copy(l.socketRest)
}

// A hook starts from the ball of the rear foot. The pelvis uncoils through
// the rib cage, then the shoulder advances as the ear tucks behind it.
// Markers are relative to the same .43 contact as the hand solver.
export function hookChain(o,t,j,goal){
 // A counter starts with the weight already on the rear foot. Skip
 // most of the second wind-up and drive out of the raised guard.
 const counter=o.swing?.counter,coil=counter?.21:1
 const load=pulse(t,0,.152,.318)*coil
 const drive=pulse(t,.097,.321,.501)
 const chest=pulse(t,.156,.394,.623)
 const follow=pulse(t,.41,.55,.751)
 const recoil=pulse(t,.534,.628,.723)
 const release=pulse(t,.435,.565,.709)
 // After the fist passes the target, the hips brake first and the
 // shoulder blade retracts a fraction later. Keep the impact unchanged.
 const catchHip=pulse(t,.452,.557,.711)
 const catchRib=pulse(t,.51,.63,.766)
 const cross=pulse(t,.43,.531,.697)
 const {body,torso,head}=o
 body.position.x+=j*(.027*load-.028*drive-.016*follow+.014*recoil+.014*catchHip-.026*cross)
 body.position.y-=.057*load+.021*drive+.021*follow+.016*catchHip
 body.position.y+=.007*release
 body.position.z+=.032*drive-.026*load+.018*follow
 body.rotation.y+=j*(.065*load-.136*drive+.059*recoil-.069*cross)
 torso.rotation.y+=j*(.078*load-.091*chest-.119*follow+.056*recoil+.088*catchRib)
 torso.rotation.z+=j*(.124*load+.134*chest+.083*follow+.063*recoil)
 torso.rotation.x+=.072*load-.124*chest-.024*follow-.013*recoil+.022*release
 head.rotation.x+=.073*chest-.041*follow-.016*release
 head.rotation.z-=j*(.122*load-.132*chest+.094*recoil)
 head.rotation.y-=j*(.184*load-.117*drive-.112*chest-.09*follow+.135*recoil)
 // Shorten the wind-through against an upraised guard. Leave space for
 // the forearm instead of folding the wrist back into its own shoulder.
 const depth=o.root.worldToLocal(aim.copy(goal)).z
 const crowd=(1-ss(depth,.295,.593))*ss(t,.112,.412)*(1-ss(t,.516,.703))
 // At clinch distance the opposing guard can sit inside the elbow's
 // minimum reach. Sit back and drop the hips before bringing the elbow
 // up, otherwise the fist crosses its own shoulder and flips the joint.
 const clinch=(1-ss(depth,.112,.319))*ss(t,.053,.304)*(1-ss(t,.552,.718))
 body.position.z-=.089*crowd+.116*clinch
 body.position.y-=.03*clinch
 body.rotation.y+=j*.087*crowd
 torso.rotation.x-=.154*crowd+.164*clinch
 torso.rotation.y+=j*.331*crowd
 // A queued strike draws its power from the floor. Flex the knees to
 // wind up the uppercut, tip over the front leg on the overhand, and
 // advance a single shoulder on the straight. Decay before the .72 link.
 const style=counter?'스트레이트':punchStyle(o.swing)
 // Let the stance carry the arm: sit over the driving leg first, then
 // brake over the receiving hip. Keep the chest outside the forearm's
 // folding radius, particularly when the ribs rotate across the jaw.
 const preload=pulse(t,.012,.164,.299)*coil
 const transfer=pulse(t,.214,.445,.647)
 const settle=pulse(t,.488,.584,.727)
 const reachRoom=1-ss(depth,.623,.872)
 const arc=style==='어퍼컷'?.32:style==='스트레이트'?0:1
 body.position.x+=j*(.022*preload-.017*transfer+.021*settle)
 body.position.z-=.018*preload+.027*transfer*reachRoom
 body.position.y-=.018*preload+.021*settle
 body.rotation.y+=j*(.059*preload-.048*drive+.039*settle)
 torso.rotation.x+=.061*preload-.139*transfer*arc*reachRoom+.044*settle
 torso.rotation.y+=j*(.081*preload+.169*transfer*arc-.077*settle)
 torso.rotation.z+=j*(.075*transfer-.053*settle)
 if(style==='어퍼컷'){
  const dip=pulse(t,.012,.219,.431),rise=pulse(t,.308,.484,.693)
  body.position.y+=.019*rise-.091*dip
  body.position.x+=j*.032*dip
  torso.rotation.x+=.066*dip-.092*rise-.108*pulse(t,.19,.295,.43)
  torso.rotation.z+=j*(.131*rise-.209*dip)
 }else if(style==='오버핸드'){
  const high=pulse(t,.022,.212,.43),drop=pulse(t,.332,.525,.718)
  body.position.x-=j*.058*drop
  body.position.y-=.052*drop
  torso.rotation.z+=j*(.179*high+.119*drop)
  torso.rotation.x+=.133*drop-.095*high
 }else if(style==='스트레이트'){
  const reach=pulse(t,.193,.437,.681)
  // Leave room to unfold the elbow at the standard step-in distance.
  // Stay above the lead foot rather than retreating into a close guard.
  const line=reach*ss(depth,.33,.51)*(1-ss(depth,.63,.81))
  body.position.z-=.033*reach+.045*line
  body.rotation.y+=j*.138*line
  torso.rotation.x-=.061*reach+.176*line
  torso.rotation.y+=j*(.187*reach+.163*line)
  if(counter){
   const step=pulse(t,.06,.386,.622)*ss(depth,.62,.925)
   body.position.z+=.059*step
   body.position.y-=.026*step
   torso.rotation.x+=.043*step
  }
 }
 const reach=pulse(t,.212,.441,.692)
 const shrug=pulse(t,.157,style==='오버핸드'?.34:.397,.55)
 const blade=pulse(t,.383,.492,.628)
 const lower=style==='어퍼컷'?.028*preload:0
 for(const l of o.limbs){
  const active=l.j===j
  // Slide the throwing shoulder up under the chin and let the other
  // blade retract around the ribs before the hands return to guard.
  clavicle(l,active?.042*reach+.023*shrug-.012*load-.009*release-.014*catchRib-lower:.019*load-.01*chest+.014*release,
   active?.051*reach-.042*load-.018*recoil-.026*crowd+.011*blade:.034*load-.037*chest+.019*follow)
 }
}

const up=new Vector3(0,1,0),across=new Vector3(1,0,0)
const aim=new Vector3(),pole=new Vector3(),armSpace=new Quaternion()
const jaw=new Vector3(),gaze=new Quaternion(),q=new Quaternion()

// Keep the chin tucked, with the eyes following the opponent rather than
// the rotation of the rib cage. All vectors are in the fighter's own frame.
export function spotStrike(o,t,j,kick){
 const brace=ss(t,0,.127)*(1-ss(t,.559,.724))
 armSpace.copy(o.body.quaternion).multiply(o.torso.quaternion)
 if(brace){
  gaze.copy(armSpace).invert().multiply(q.setFromAxisAngle(up,-j*.037))
   .multiply(q.setFromAxisAngle(across,kick?.127:.121))
  o.head.quaternion.slerp(gaze,brace)
 }
 jaw.set(0,.109,.077).applyQuaternion(o.head.quaternion).add(o.head.position)
  .applyQuaternion(armSpace).add(o.body.position)
 armSpace.invert()
}

// Bring the defending hand to the cheek before the attack crosses centre.
// Solving in the fighter frame keeps the elbow down when the shoulder recedes.
export function cover(o,l,t){
 const w=ss(t,0,.245)*(1-ss(t,.593,.758))
 if(!w)return
 const {arm,elbow,j}=l
 aim.copy(jaw)
 const brace=pulse(t,.172,.409,.626)
 aim.x+=j*(.136-.012*brace);aim.y-=.04-.027*brace;aim.z+=.144+.081*pulse(t,.034,.16,.303)
 aim.sub(o.body.position).applyQuaternion(armSpace)
 pole.set(j*(.29-.124*brace),-1,-.235).applyQuaternion(armSpace)
 bend(arm,elbow,aim,pole,.31,.29+fistLength,-1,w)
 l.hand.rotation.y+=j*.284*w
}

// Carry velocity across contact. A smooth interpolation ending at the target
// would stop the fist at precisely the frame it is meant to be fastest.
export function arcHook(o,l,t,point){
 const {arm,elbow,hand,j,fingers}=l
 const counter=o.swing?.counter
 const engage=ss(t,.006,counter?.128:.189)*(1-ss(t,.487,counter?.681:.735))
 if(!engage)return
 const rotate=pulse(t,.134,.372,.58)
 const load=pulse(t,0,.188,.427)
 const retract=ss(t,.457,.607)
 const foldBack=pulse(t,.474,.595,.72)
 const strike=ss(t,counter?.096:.179,.413)*(1-ss(t,counter?.453:.496,counter?.644:.72))
 const style=counter?'스트레이트':punchStyle(o.swing)
 const up=style==='어퍼컷',over=style==='오버핸드',straight=style==='스트레이트'
 // Lift the fist outside its shoulder and swing inwards. The opponent
 // moves between wind-up and contact, so sample their face every frame.
 aim.copy(jaw)
 aim.x+=j*(.173+.184*load-.006*foldBack)
 aim.y-=.056-.048*load-.058*foldBack
 aim.z+=.235-.125*load-.031*foldBack
 if(style){
  aim.x-=j*(over?.053:.219)*load
  aim.y+=(up?-.209:over?.129:0)*load
  aim.z+=(up?.094:over?.041:.026)*load
  if(counter){
   aim.y+=.048*load
   aim.z+=.072*load
  }
 }
 if(strike){
  o.root.worldToLocal(pole.copy(point))
  // Narrow acceleration around the contact plane. A longer wind-up
  // alone makes the punch stop on the cheek and drag on retraction.
  const snap=pulse(t,.284,.43,.529)
  // Bend around the cheek after impact. The ribcage brakes while the
  // knuckles still travel inward, then the elbow folds under the fist.
  const sweep=(.43-t)*(2.17+.91*snap)*ss(t,.135,.285)*(1-ss(t,.445,.623))
  const wrap=pulse(t,.43,.535,.663)*ss(pole.z,.375,.585)
  // All trajectories cross the same contact point at .43. Redirect
  // velocity in the fighter frame so facing never changes the result.
  if(up){
   pole.x+=j*.27*sweep
   pole.y-=.90*sweep+.055*retract
   pole.z-=.39*sweep*sweep+.095*retract
  }else if(over){
   pole.x+=j*(.72*sweep-.037*wrap)
   pole.y+=.89*sweep-.025*retract
   pole.z-=.68*sweep*sweep+.079*retract
  }else if(straight){
   pole.x+=j*.14*sweep
   pole.y-=.069*sweep+.011*retract
   pole.z-=(.74-.31*ss(t,.39,.49))*sweep+.126*retract
  }else{
   pole.x+=j*(sweep-.048*wrap)
   pole.z-=.72*sweep*sweep+.072*retract+.028*wrap
   pole.y-=.028*retract-.031*wrap
  }
  aim.lerp(pole,strike)
 }
 aim.sub(o.body.position).applyQuaternion(armSpace)
 // The quick reply can follow a long kick. Ease out the last centimetres
 // before the elbow locks, especially just after the fist crosses centre.
 if(counter){
  const length=aim.distanceTo(arm.position)
  if(length>.666)aim.sub(arm.position).setLength(.666+.033*Math.tanh((length-.666)/.033)).add(arm.position)
 }
 // The elbow leads a hook level with the cheek. Bring it under a rising
 // fist and keep it behind a straight. Fade the flare near a tight block
 // so the elbow pole never crosses the shoulder-to-hand axis.
 const flare=rotate*(up?.015:straight?.211:1)
 const level=!strike||up||straight?0:pulse(t,.203,over?.36:.416,.55)*ss(pole.z,.294,.559)
 pole.set(j*(.38+.86*flare),-.999+.984*flare+(over?.734:.526)*level,
  -.191+.099*rotate+.046*pulse(t,.46,.575,.70)-.118*level).applyQuaternion(armSpace)
 bend(arm,elbow,aim,pole,.31,.29+fistLength,-1,engage)
 // Pronation belongs to the forearm. Distribute axial roll through the
 // sleeve and cuff rather than winding the hand around the wrist alone.
 // Local Y is the elbow-to-knuckles axis, leaving reach and flex unchanged.
 const turn=pulse(t,.173,up?.397:.442,.643)
 const twist=-j*((up?-.59:straight?1.08:over?.93:.75)*turn-.11*foldBack)*engage
 elbow.rotateY(.79*twist)
 hand.rotation.y=hand.rotation.y*(1-engage)+.21*twist
 fingers.rotation.z=MathUtils.lerp(fingers.rotation.z,-j*2.25,engage)
}

// Drive the belt line off a bent supporting knee. The upper body opens
// later and counters the kicking hip as the foot chambers a second time.
export function kickChain(o,t,j,knee){
 const {body,torso}=o
 const gather=pulse(t,0,.135,.307)
 const open=pulse(t,.101,.344,.664)
 const thrust=pulse(t,.172,.433,.656)
 const catchFoot=pulse(t,.617,.769,.981)
 const recover=pulse(t,.56,.716,.956)
 const amount=knee?.56:1
 const heelCatch=pulse(t,.753,.901,.999)
 // Stay over the supporting instep while folding the heel under the
 // knee. Settle on the returning foot only once it reaches the floor.
 const recenter=pulse(t,.454,.673,.882)
 body.position.x-=j*amount*(.055*gather+.042*open+.071*recenter-.033*heelCatch)
 body.position.y-=.066*gather+.021*catchFoot+.064*heelCatch
 body.position.z+=amount*(.082*thrust-.041*gather-.027*catchFoot)
 body.rotation.y+=j*amount*(.157*gather-.252*open+.107*catchFoot)
 body.rotation.z-=j*amount*(.127*thrust-.066*catchFoot)
 torso.rotation.y+=j*amount*(.353*pulse(t,.222,.455,.716)-.145*gather-.147*recenter)
 torso.rotation.x+=amount*(.154*gather-.156*thrust+.156*catchFoot-.042*recover+.104*heelCatch)
 for(const l of o.limbs){
  const same=l.j===j
  clavicle(l,.012*gather+(same?-.023:.021)*thrust+(same?.009:-.006)*recover,
   (same?.029:-.012)*gather+(same?-.049:.042)*thrust)
 }
}

// On a standing hit the first shoulder yields, then the belt moves onto
// the catching foot. Work in skeleton space so walls and knockback distance
// stay under the collision controller. Keep the two arm sockets on the coat.
export function takeWeight(o,t,side,ribs){
 const give=pulse(t,0,.248,.67),plant=pulse(t,.158,.513,.808)
 const settle=pulse(t,.586,.79,1)
 o.body.position.x+=side*(.061*plant-.019*settle)
 o.body.position.y-=.042*plant+.019*settle
 o.body.rotation.y+=side*(.156*plant-.061*settle)
 o.torso.rotation.z-=side*(.116*plant-.058*settle)
 o.head.rotation.z+=side*.059*settle
 for(const l of o.limbs){
  const near=l.j===side
  clavicle(l,(near?.038:-.014)*give+.012*plant,
    (ribs?.028:near?-.039:.026)*give+(near?.026:-.022)*plant)
 }
}

// A hook draws the near hand towards the cheek and opens the other arm
// for balance. A body blow folds the elbows around the ribs instead.
export function braceHit(l,t,side,ribs){
 const {arm,elbow,hand,fingers,j}=l,near=j===side
 const catchHand=ribs||near
 const w=pulse(t,.043,near?.424:.517,.988)
 if(!w)return
 if(catchHand){
  aim.set(j*(ribs?(near?.121:.17):.14),ribs?(near?.179:.278):.556,ribs?.216:.232)
  pole.set(.72*j,-1,-.39)
 }else{
  aim.set(j*.582,.323,.296)
  pole.set(.88*j,-.47,-.48)
 }
 bend(arm,elbow,aim,pole,.31,.346,-1,w)
 hand.rotation.y+=j*(catchHand?-.282:.423)*w
 fingers.rotation.z=MathUtils.lerp(fingers.rotation.z,-j*(catchHand?1.32:.18),w)
}

// The lead shoulder reaches across the chest on the backswing. The other
// shoulder then catches the shaft and brakes after the head has passed.
// Preserve the existing impact plane of each two-handed stroke.
export function clubChain(o,t,style){
 const {body,head}=o
 const top=style==='overhead',side=style==='outward'?-1:1
 const back=pulse(t,.008,top?.224:.206,.43)
 const drive=pulse(t,.226,.403,.573)
 const full=!top&&['golf','bat'].includes(o.club?.userData?.kind)
 const carry=pulse(t,.43,top?.563:full?.684:.624,full?.963:.886)
 const brake=pulse(t,full?.793:.673,full?.87:.782,full?.982:.909)
 const turn=side*(carry-back)
 const unwind=full?pulse(t,.58,.754,.972):0
 // Transfer the pelvis over each supporting leg, rather than just
 // turning the torso around its original centre. Reach the neutral
 // strike plane at contact; the lead hip absorbs the follow-through.
 const rear=full?pulse(t,.015,.191,.43):0
 const catchWeight=full?pulse(t,.43,.649,.979):0
 const flex=full?pulse(t,.055,.211,.429):0
 body.position.x+=side*(-.044*rear+.052*catchWeight)
 body.position.y-=.032*flex+.023*catchWeight
 body.rotation.z+=side*(-.043*rear+.039*catchWeight)
 head.rotation.z-=side*(-.033*rear+.031*catchWeight)
 body.position.y+=top?.016*back-.037*carry:-.053*back-.043*carry
 body.position.z-=.044*back-.056*carry+.027*brake
 body.position.x+=(top?.008:.031)*turn
 body.rotation.z+=(top?.033:.107)*turn
 head.rotation.z-=(top?.027:.083)*turn
 head.rotation.y+=side*.043*unwind
 for(const l of o.limbs){
  const across=l.j*turn
  // Scapula motion leads the shoulder socket on the loading side and
  // follows on the finish; keep the contact frame unchanged.
  const blade=full?l.j*side*(.005*rear-.005*catchWeight):0
  clavicle(l,.009*drive+(top?.033*back:.014*across)-.011*carry+blade,
   .017*drive+(top?.021*back:side<0&&l.j===1?.008*across:.031*across)-.015*brake)
 }
}

// A loaded squat leads the hands. The hips return under the object while
// the shoulders are still rising. At release the back heel comes up and
// the arms follow through as weight transfers onto the opposite leg.
export function carryChain(o,frame,reach,toss,walk,dip,depth,blend=1){
 if(blend<=0)return
 const {body,torso,head}=o
 const {kind,bulky}=frame.item
 const mass=blend*(kind==='chair'?1:kind==='monitor'?.82:kind==='pot'?.76:bulky?.55:.31)
 const overhead=kind==='chair'||kind==='monitor'||kind==='laptop'
 const settle=ss(reach,.408,.728)*(1-ss(toss,.225,.461))
 const lower=pulse(reach,.016,.183,.462)
 const heave=pulse(reach,.231,.456,.692)
 const load=pulse(toss,.007,.124,.271),drive=pulse(toss,.093,.251,.419)
 const release=pulse(toss,.274,.387,.534)
 const weight=mass*(lower+.47*heave)
 body.position.y-=mass*(lower*(.046+.036*depth)+.051*load+.038*release+.028*settle)
 body.position.z+=mass*(-.038*lower-.029*settle-.044*load+.054*drive+.014*release)
 body.position.x+=mass*(-.022*lower+.016*walk*settle-.031*load+.034*drive)
 body.rotation.y+=mass*(-.089*load+.114*drive-.048*release)
 torso.rotation.x+=mass*(.085*dip-.081*heave-.054*settle+.102*release)
 torso.rotation.y+=mass*(.066*load-.061*drive+.079*release)
 torso.rotation.z+=.034*weight+.037*walk*settle*mass
 head.rotation.x+=mass*(.103*dip-.107*heave+.071*settle-.062*release)
 head.rotation.z-=.032*weight+.026*walk*settle*mass
 for(const l of o.limbs){
  const engaged=bulky||l.j===-1
  const lift=(overhead?.034:.009)*settle
  clavicle(l,blend*(engaged?lift+.011*heave-.021*lower+.016*drive-.01*release:.007*dip),
   blend*(engaged?.039*dip+.024*drive+.028*release-.017*load+.01*heave:-.026*dip-.019*drive))
 }
}

// The raised knee shortens the kicking side of the waist. Once the foot
// retracts, the opposite shoulder opens to control the landing.
export function jumpChain(o,t,j){
 const coil=pulse(t,.027,.197,.403),drive=pulse(t,.21,.431,.698)
 const retract=pulse(t,.526,.705,.934),catchFoot=pulse(t,.716,.84,.992)
 const softLanding=pulse(t,.777,.887,.998)
 const {body,torso,head}=o
 // Pull the non-striking hip underneath the torso on descent.
 body.position.x+=j*(.035*coil-.047*catchFoot)
 body.position.z+=-.007*drive-.036*retract+.022*softLanding
 body.rotation.y+=j*(.173*coil-.216*pulse(t,.149,.365,.651)+.147*retract)
 body.rotation.z+=j*(.141*coil-.087*retract+.062*softLanding)
 torso.rotation.y+=j*(.223*drive-.169*retract)
 torso.rotation.z+=j*(.067*coil-.071*drive+.124*retract)
 torso.rotation.x+=.151*retract-.087*catchFoot+.087*softLanding
 head.rotation.x+=.061*drive-.081*retract
 head.rotation.z-=j*(.094*coil-.062*drive+.048*retract)
 for(const l of o.limbs){
  const lead=l.j===j
  clavicle(l,lead?.022*coil-.021*drive+.016*retract:.017*drive+.005*catchFoot,
   lead?.031*coil-.044*drive+.021*retract:.042*drive-.024*retract)
 }
}

// Short braking impulse after a full run. Displacement of the pelvis
// trails the legs, and the shoulder girdle settles after the pelvis.
export function brakeStride(o,w,flow){
 const brake=max(0,w.lean-w.fast)
 const compression=min(.041,brake*.134)
 o.body.position.y-=compression
 o.body.position.z+=compression*.93
 o.torso.rotation.x+=compression*3.06
 o.head.rotation.x-=compression*2.38
 for(const l of o.limbs){
  const swing=l.j*sin(w.phase-1.44)*flow
  clavicle(l,.013*swing+.57*compression,.032*swing+.85*compression)
 }
}
