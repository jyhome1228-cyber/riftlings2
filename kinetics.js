import {MathUtils} from 'three'

const {smoothstep:ss}=MathUtils
const {max,min,sin,sqrt}=Math
const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))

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
export function hookChain(o,t,j){
 const load=pulse(t,0,.129,.298)
 const drive=pulse(t,.097,.321,.501)
 const chest=pulse(t,.156,.394,.623)
 const follow=pulse(t,.41,.545,.751)
 const recoil=pulse(t,.534,.669,.841)
 const {body,torso,head}=o
 body.position.x+=j*(.027*load-.028*drive-.016*follow+.014*recoil)
 body.position.y-=.047*load+.021*drive+.021*follow
 body.position.z+=.032*drive-.026*load+.018*follow
 body.rotation.y+=j*(.098*load-.136*drive+.087*recoil)
 torso.rotation.y+=j*(.105*load-.091*chest-.119*follow+.077*recoil)
 torso.rotation.z+=j*(.156*load-.119*chest+.118*recoil)
 torso.rotation.x+=.092*load+.066*follow-.033*recoil
 head.rotation.x+=.073*chest-.041*follow
 head.rotation.z-=j*(.122*load-.132*chest+.094*recoil)
 head.rotation.y-=j*(.184*load-.117*drive-.112*chest-.09*follow+.135*recoil)
 const reach=pulse(t,.188,.43,.714)
 for(const l of o.limbs){
  const active=l.j===j
  clavicle(l,active?.032*reach-.014*load:.013*load+.004*chest,
   active?.054*reach-.029*load-.012*recoil:.022*load-.024*chest+.023*follow)
 }
}

// The lead shoulder reaches across the chest on the backswing. The other
// shoulder then catches the shaft and brakes after the head has passed.
// Preserve the existing impact plane of each two-handed stroke.
export function clubChain(o,t,style){
 const {body,head}=o
 const top=style==='overhead',side=style==='outward'?-1:1
 const back=pulse(t,.008,top?.224:.206,.43)
 const drive=pulse(t,.226,.403,.573)
 const carry=pulse(t,.43,top?.563:.624,.886)
 const brake=pulse(t,.673,.782,.909)
 const turn=side*(carry-back)
 body.position.y+=top?.016*back-.037*carry:-.053*back-.043*carry
 body.position.z-=.044*back-.056*carry+.027*brake
 body.position.x+=(top?.008:.031)*turn
 body.rotation.z+=(top?.033:.107)*turn
 head.rotation.z-=(top?.027:.083)*turn
 for(const l of o.limbs){
  const across=l.j*turn
  clavicle(l,.009*drive+(top?.033*back:.014*across)-.011*carry,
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
 const {body,torso,head}=o
 body.rotation.y+=j*(.107*coil-.118*drive+.096*retract)
 body.rotation.z+=j*(.081*coil-.054*retract)
 torso.rotation.y+=j*(.137*drive-.111*retract)
 torso.rotation.z+=j*(.067*coil-.071*drive+.124*retract)
 torso.rotation.x+=.109*retract-.06*catchFoot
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
