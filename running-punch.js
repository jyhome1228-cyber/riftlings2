import {MathUtils,Vector3} from 'three'
import {clavicle} from './kinetics.js'
import {support} from './combat.js'

const {smoothstep:ss,lerp,clamp}=MathUtils
const {sin,cos,max,hypot}=Math
const bell=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))
const temp=new Vector3()

// The sprint already supplies the approach. Let the pelvis turn over the
// opposite leg before the ribs and then the striking shoulder catch up.
// All phases use normalized punch time, including shortened combo links.
export function runningChain(o,t,j,aim){
 const {swing:s,body,torso,head,root}=o
 const load=bell(t,0,.154,.337)
 const unwind=bell(t,.117,.349,.725)
 const ribs=bell(t,.185,.414,.758)
 const fist=bell(t,.218,.463,.702)
 const brake=bell(t,.412,.574,.836)
 const catchStep=bell(t,.548,.724,.913)
 const blend=ss(t,0,.204)*(1-ss(t,.694,.987))
 const depth=root.worldToLocal(temp.copy(aim)).z
 const tight=1-ss(depth,.19,.55)
 const drive=clamp(.56*(depth-.79),-.108,.101)
 const transfer=ss(t,.134,.426)*(1-ss(t,.509,.77))
 const lead=-j*transfer
 body.position.x=lerp(body.position.x,j*(.055*load+.032*catchStep)+.053*lead-.029*j*brake,blend)
 body.position.y=lerp(body.position.y,.821-.064*load-.047*brake-.031*catchStep+.01*unwind-.031*tight*transfer,blend)
 body.position.z=lerp(body.position.z,.037-.035*load+(.026+drive)*transfer+.043*brake-.016*catchStep,blend)
 body.rotation.y=lerp(body.rotation.y,j*(.174*load-.339*unwind-.082*brake+.064*catchStep),blend)
 body.rotation.z=lerp(body.rotation.z,j*(-.049*load+.066*unwind+.083*brake-.064*catchStep),blend)
 torso.rotation.x=lerp(torso.rotation.x,.247+.10*load-(.236+.158*tight)*ribs+.088*brake-.063*catchStep,blend)
 torso.rotation.y=lerp(torso.rotation.y,j*(.24*load-.322*ribs-.12*brake+.134*catchStep+.328*tight*transfer),blend)
 torso.rotation.z=lerp(torso.rotation.z,j*(.093*load-.136*ribs-.091*brake+.055*catchStep),blend)
 head.rotation.x-=.078*load+.066*brake
 for(const l of o.limbs){
  const striking=l.j===j
  clavicle(l,striking?.058*fist-.024*load-.013*brake:.021*load-.014*ribs,
   striking?.04*fist-.043*load-.022*catchStep-.035*tight*transfer:.036*load-.048*ribs+.033*brake)
 }
 // Preserve the root sample before the foot solve. A slow frame can
 // straddle touchdown, so place the tread at the interpolated contact.
 const w=s.plants??={pos:o.pos.clone(),t,x:0,z:0}
 w.x=o.pos.x-w.pos.x;w.z=o.pos.z-w.pos.z
 w.dt=t-w.t;w.t=t
 w.pos.copy(o.pos)
}

// Keep the contact in world space even if the player turns toward a moving
// target. At toe-off, progressively release the lock into the next stride.
function plant(o,t,name,at,x,z,yaw){
 const w=o.swing.plants
 if(t<at)return null
 if(!w[name]){
  const point=o.root.localToWorld(new Vector3(x,0,z))
  const back=w.dt>0?clamp((t-at)/w.dt,0,1):0
  point.x-=w.x*back;point.z-=w.z*back
  w[name]={point,yaw:o.root.rotation.y+yaw}
 }
 return w[name]
}

export function runningFoot(o,l,t,active,x,y,z,yaw,pitch){
 const {j,thigh,knee,shoe}=l
 const lead=!active
 const blend=ss(t,.001,lead?.286:.136)*(1-ss(t,lead?.657:.754,.988))
 if(!blend)return support(thigh,knee,shoe,o.body,x,y,z,yaw,pitch)
 const at=lead?.337:.693
 const toe=j*(lead?.116:.133)
 const width=j*(lead?.145:.128)
 const ahead=lead?.274:.191
 const launch=!lead&&t<.33
 const placement=launch?plant(o,t,'push',.136,width,-.095,toe):plant(o,t,lead?'front':'catch',at,width,ahead,toe)
 const stride=lead?bell(t,.017,.195,at):bell(t,.205,.412,at)
 const push=lead?ss(t,.516,.704):bell(t,.053,.274,.598)
 let tx=width+j*.019*stride
 let tz=lead?ahead+.072*stride:lerp(t<.136?-.095:-.207,ahead,ss(t,.337,at))-.103*stride
 let pivot=toe
 let turn=toe-j*(lead?.098:.262)*push
 let roll=lead?.356*push-.129*bell(t,.073,.253,at):.781*push-.11*bell(t,.519,.608,at)
 let height=(lead?.119:.157)*stride
 if(placement){
  o.root.worldToLocal(temp.copy(placement.point))
  const departure=lead?ss(t,.555,.748):ss(t,.788,.96)
  const d=hypot(temp.x-width,temp.z-ahead)
  // A missed attack can still be travelling at full sprint speed.
  const release=launch?ss(t,.205,.33):max(departure,ss(d,.426,.624))
  tx=lerp(temp.x,tx,release)
  tz=lerp(temp.z,launch?tz:lead?-.23:-.073,release)
  const a=placement.yaw-o.root.rotation.y,local=Math.atan2(sin(a),cos(a))
  pivot=lerp(local,toe,release)
  turn+=pivot-toe
  if(!launch)height+=release*(lead?.114:.078)
 }
 // Correct for rotation about the ball of the foot, including the offset
 // down to the sole. The ankle rises while the toe stays on the carpet.
 const radius=.19*cos(roll)-.061*sin(roll)
 tx+=.19*sin(pivot)-radius*sin(turn)
 tz+=.19*cos(pivot)-radius*cos(turn)
 const ty=.061*cos(roll)+(roll>0?.19:-.067)*sin(roll)+height
 support(thigh,knee,shoe,o.body,lerp(x,tx,blend),lerp(y,ty,blend),lerp(z,tz,blend),
  lerp(yaw,turn,blend),lerp(pitch,roll,blend))
}
