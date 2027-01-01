import {MathUtils,Vector3,Quaternion,Euler,BufferGeometry,Float32BufferAttribute,PointsMaterial,Points} from 'three'
import {clavicle} from './kinetics.js'
import {bend,support} from './combat.js'
import {windup,ground} from './agility.js'
import {contactPoint,soleY,soleZ} from './contact.js'
const {smoothstep:ss,lerp,clamp}=MathUtils
const {max,min,sin,cos}=Math
const pulse=(t,a,b,c)=>ss(t,a,b)*(1-ss(t,b,c))
const q=new Quaternion(),inverse=new Quaternion(),e=new Euler()
const goal=new Vector3(),ankle=new Vector3(),palm=new Vector3(),pole=new Vector3()

// One clock drives the shoe contact, hit stop, two landings and recovery.
// The striker rolls off a shoulder and can move before the victim stands.
const duration=1.49,hit=.328,land=.708
// Choose the shoe reaching the ground in the actual sprint cycle. Keep
// the ball of this foot in world space as the root runs over it. If the
// foot is recovering in the air, allow a short step into the plant.
function sprintFoot(o){
 let foot,score=-Infinity
 for(const l of o.limbs){
  const toe=l.shoe.localToWorld(new Vector3(0,-.061,.19))
  o.root.worldToLocal(palm.copy(toe))
  const cost=palm.z-1.36*palm.y
  if(cost<=score)continue
  score=cost
  const stamp=clamp(.023+.161*palm.y,.023,.078)
  const depth=clamp(palm.z,.077,.558)
  const lift=palm.y>.04?.018:.004
  const release=clamp(.042+depth*.093+lift,stamp+.029,.116)
  palm.z=depth
  palm.y=0
  o.root.localToWorld(palm)
  foot={j:l.j,pivot:palm.clone(),stamp,release}
 }
 return foot
}

export function beginDive(o,air=0){
 const s=o.swing
 s.dive=true
 s.duration=duration
 s.contact=hit/duration
 s.windup=windup(o)
 if(air>0){
  // Enter from the actual jump parabola. Never replay a crouched takeoff
  // after a player queues the strike at the apex or during descent.
  s.takeoff={y:s.windup.hip.y,velocity:clamp((air*2-.72)*4.75,-1.72,3.42),
   height:1.133+.185*ss(air,0,.39)}
 }
 if(s.running&&!s.takeoff&&o.body.position.y>.5)s.plant=sprintFoot(o)
 s.heading=o.root.rotation.y
 s.slide=0
}

// Track the target only during the initial push, never after take-off.
// Motion goes through the same short collision sweeps as a sprint. An
// opponent who dodges across the lane can leave the reach of both boots.
export function diveTravel(o,dt,move){
 const s=o.swing,t=s.t*duration
 const k=s.target
 if(t<(s.takeoff?.077:.126)&&k?.hp&&!k.down){
  const delta=Math.atan2(k.pos.x-o.pos.x,k.pos.z-o.pos.z)-s.heading
  s.heading+=clamp(Math.atan2(sin(delta),cos(delta)),-dt*3,dt*3)
 }
 const dx=sin(s.heading),dz=cos(s.heading)
 o.root.rotation.y=s.heading
 let step
 if(!s.done){
  const target=k?.hp&&!k.down?k.pos:s.glassAim?.point
  const slice=min(dt,max(0,hit-t))
  if(target){
   const depth=(target.x-o.pos.x)*dx+(target.z-o.pos.z)*dz
   step=clamp((depth-(s.glassAim?.855:.992))/max(slice,hit-t,.0001),-1.61,7.15)*slice
  }else step=(s.takeoff&&!s.fast?4.66:6.47)*slice
 }else{
  const u=min(1,(t+dt-hit)/.562)
  const ease=1-(1-u)**3
  step=(ease-s.slide)*(s.landed?.52:s.takeoff&&!s.fast?.82:1.16)
  s.slide=ease
  // Stop short of the body if a pillar blocked the opponent's flight.
  if(s.landed)step=min(step,max(0,o.pos.distanceTo(k.pos)-1.04))
 }
 if(step)move(o,dx*step,dz*step)
}

export function landDive(o,landed){
 o.swing.landed=landed
 o.down=duration-hit
 o.tumble='landing'
 o.recoil=0
}

export function cancelDive(o){
 if(!o.swing?.dive)return
 o.swing=null
 o.down=0
 o.tumble=null
 o.recoil=0
}

// A small puff of textile dust on contact. Particles expand in the hit
// plane and inherit the forward impulse. One draw call only while visible.
export function contactDust(origin,heading){
 const vertices=[]
 for(let i=0;i<36;i++){
  const angle=i*2.39996,r=.53+.47*sin(i*3.73)**2
  vertices.push(cos(angle)*r,sin(angle)*r,(sin(i*6.712)-1)*.23)
 }
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
 const cloud=new Points(geo,new PointsMaterial({color:0xffead1,size:.014,transparent:true,opacity:.77,depthWrite:false}))
 cloud.rotation.y=heading
 cloud.position.copy(origin)
 cloud.scale.setScalar(.09)
 return {line:cloud,time:.265,update(t){
  const u=1-t/.265
  cloud.material.opacity=.77*(1-u)**2
  cloud.scale.setScalar(.09+.47*(1-(1-u)**3))
  cloud.position.y=origin.y-.28*(.265-t)-3.45*(.265-t)**2
  cloud.position.x=origin.x+sin(heading)*u*.192
  cloud.position.z=origin.z+cos(heading)*u*.192
 }}
}

// Keep each hand in the actor's reference frame while the chest rotates.
// The trailing palm takes weight first; the other arm counterbalances.
function brace(o,l,t,w,roll,rise){
 const {arm,elbow,hand,j}=l
 const lead=j===1,run=o.swing.plant
 const brace=ss(t,lead?.366:.417,lead?.675:.724)
 const gather=ss(t,lead?.928:.91,lead?1.147:1.189)
 const trail=pulse(t,.978,1.159,1.397)
 const sweep=pulse(t,.026,.317,.63)
 const gatherArm=pulse(t,.015,lead?.122:.158,hit-.026)
 // The arm on the landing side opens first. Keep the opposite arm
 // flexed over the ribs instead of extending both arms symmetrically.
 const riseHand=lead?.059+.239*ss(t,.868,.999):.186+.394*roll
 // The lower hand absorbs the first load as the rear shoulder rolls
 // across the mat. Keep the other palm clear to let the elbow tuck.
 if(run)hand.quaternion.slerp(q.identity(),w)
 palm.copy(arm.position).applyQuaternion(q.copy(inverse).invert()).add(o.body.position)
 palm.x=lerp(palm.x+j*(.113+(lead?.315:.155)*sweep+.015*gatherArm),j*(.484-.184*gather),brace)
 palm.y=lerp(palm.y-.304+(lead?.137:.429)*sweep+.061*gatherArm,riseHand+.865*rise,brace)
 palm.z=lerp(palm.z+.263-(lead?.081:-.047)*sweep-(lead?.22:.16)*gatherArm-(lead?.16:.21)*sweep*(1-ss(t,hit,.48)),-.367+(lead?.29:.631)*gather+(lead?.018:-.034)*trail,brace)
 if(run){
  const load=pulse(t,.611,.714,.871)
  palm.z-=lead?.024*load:.097*load
  palm.x+=j*(lead?.026:.037)*load
  if(!lead)palm.y-=.041*load
 }
 palm.sub(o.body.position).applyQuaternion(inverse)
 const radius=palm.distanceTo(arm.position)
 if(radius>.474)palm.sub(arm.position).setLength(.474+.105*Math.tanh((radius-.474)/.105)).add(arm.position)
 pole.set(j*.722,-.388*(1-brace),-.774).applyQuaternion(inverse)
 bend(arm,elbow,palm,pole,.31,.29,-1,w)
 const plant=brace*(1-ss(t,lead?.875:.794,lead?1.008:.97))
 q.copy(o.body.quaternion).multiply(o.torso.quaternion).multiply(arm.quaternion).multiply(elbow.quaternion)
 pole.set(0,-1,0).applyQuaternion(q)
 if(plant&&pole.y<0){
  const bend=Math.asin(clamp(-pole.y,0,1))
  pole.set(-pole.z,0,pole.x).normalize().applyQuaternion(q.invert())
  if(pole.lengthSq()>.5)hand.quaternion.slerp(q.setFromAxisAngle(pole,bend),w*plant)
 }
 l.fingers.rotation.z=lerp(l.fingers.rotation.z,-j*(1.72-1.54*brace),w)
}

function rotate(node,x,y,z,w){
 node.quaternion.slerp(q.setFromEuler(e.set(x,y,z)),w)
}

export function divePose(o){
 const {swing:s,body,torso,head}=o
 const t=s.t*duration,foot=s.plant
 const w=1-ss(t,1.242,duration)
 const push=s.takeoff?0:pulse(t,0,.064,.179)
 const reach=ss(t,s.takeoff?.012:.057,hit)
 const smack=ss(t,hit,land),bounce=pulse(t,land,.773,.875)
 const roll=pulse(t,.746,1.035,1.348)
 const braceSide=pulse(t,.39,.682,.892)
 const curl=ss(t,.817,1.171),rise=ss(t,1.045,1.42)
 const chamber=pulse(t,.05,.18,hit)
 const cart=pulse(t,.02,.138,hit-.022)
 const landingLoad=pulse(t,.63,.756,.941)
 const riseTurn=pulse(t,.94,1.167,1.405)
 const settle=pulse(t,1.055,1.224,1.465)
 // Wind the belt ahead of the chest. On the way down the impact
 // side yields first, letting the other knee recover underneath it.
 const coil=pulse(t,.028,.157,hit),give=pulse(t,hit,.496,.694)
 const drive=ss(t,.152,hit)*(1-ss(t,hit+.014,.558))
 // Cache the shoe's destination in the actor frame before the victim
 // launches. Never stretch the thigh or chase a receding body.
 if(t<=hit+.0001||!s.sole){
  contactPoint(o,s,goal)
  o.root.worldToLocal(goal)
  goal.x=clamp(goal.x,-.274,.115)
  goal.y=clamp(goal.y,.862,1.575)
  // Account for the remaining approach before extending the knees.
  if(s.target&&t<hit)goal.z-=clamp(goal.z-.851,-1.61*(hit-t),7.15*(hit-t))
  goal.z=clamp(goal.z,.604,.93)
  if(t>=hit-.0001)s.sole=goal.clone()
 }else goal.copy(s.sole)
 const extend=ss(t,.118,hit)
 const u=min(1,t/hit),peak=s.takeoff?.height??1.154
 const y0=s.takeoff?
  lerp(s.takeoff.y,peak,ss(u,0,1))+s.takeoff.velocity*hit*u*(1-u)**2:
  .828-.105*push+.326*(1-(1-u)**2)
 let y=y0-(peak-.18)*clamp((t-hit)/(land-hit),0,1)**2+.052*bounce+.178*curl+.534*rise
 // Give on the supporting knee before driving the hips up. Decelerate
 // through the final few centimetres instead of stopping on a single tick.
 const sink=foot?pulse(t,0,foot.release*.78,.173):0
 const thrust=foot?pulse(t,.118,.243,hit):0
 const snap=foot?pulse(t,.201,.275,hit):0
 const absorb=foot?pulse(t,.557,.726,.914):0
 const shift=foot?pulse(t,.965,1.118,1.364):0
 if(foot){
  y-=.15*sink+.033*thrust+.017*absorb+.026*shift
  if(t>land-.036&&t<land+.036)y+=.036*(1-Math.abs(t-land)/.036)**2
 }
 // The chest trails the accelerating pelvis, then moves forward
 // over the support palm and planted foot on the way back upright.
 const recoilWeight=s.landed?pulse(t,hit+.012,.476,.691):0
 const plantWeight=pulse(t,.93,1.19,1.415)
 const z=.065*reach-.131*smack+.108*rise-.024*recoilWeight+.022*plantWeight
 body.position.lerp(palm.set(.088*roll+.039*cart+.041*settle+.021*plantWeight+.035*give,y+.012*settle-.013*recoilWeight-.008*landingLoad,z-.032*cart),w)
 rotate(body,-.11*cart+.082*give,.252*chamber-.237*roll+.116*riseTurn-.108*give,.057*roll-.127*braceSide+.077*cart-.069*settle-.026*landingLoad,w)
 rotate(torso,.194+.225*push-1.503*reach-.181*smack+.139*bounce+2.029*curl-.539*rise,
  .106*chamber-.259*roll+.151*braceSide-.131*cart-.119*riseTurn,.113*reach-.191*roll-.099*braceSide+.058*cart+.028*settle-.021*plantWeight,w)
 rotate(head,-.074+.763*reach-.369*smack+.112*bounce-.45*curl,.292*roll,-.077*reach,w)
 // Tighten the hip/thigh alignment for unusually tall or low targets.
 ankle.set(0,soleY,soleZ).applyQuaternion(q.setFromEuler(e.set(-1.405,-.053,0,'YXZ')))
 goal.sub(ankle)
 ankle.copy(goal).sub(body.position).sub(palm.set(-.108,0,0).applyQuaternion(body.quaternion))
 const distance=ankle.length()
 if(distance>.001)body.position.addScaledVector(ankle,drive*clamp(distance-.836,-.118,.137)/distance)
 if(foot){
  // Drive the pelvis before the chest. The shoulders counter-rotate,
  // unload at the hit, and turn the leading shoulder toward the floor.
  const side=foot.j
  const turn=pulse(t,.034,.147,hit),ribs=pulse(t,.087,.199,hit)
  body.position.x+=w*(side*(.071*sink-.037*thrust)-.065*shift+.024*absorb)
  body.position.z+=w*(.043*sink+.039*thrust-.019*absorb+.033*shift)
  body.rotation.y+=w*(side*(.191*turn-.086*snap)-.118*absorb+.089*shift)
  body.rotation.z+=w*(side*(.093*sink-.065*thrust)-.099*absorb-.061*shift)
  torso.rotation.y+=w*(side*(-.262*ribs+.095*snap)+.216*absorb-.142*shift)
  torso.rotation.z+=w*(side*(.086*thrust-.098*sink)-.085*absorb+.077*shift)
  torso.rotation.x+=w*(.193*sink-.072*thrust-.116*absorb+.199*shift)
  head.rotation.x+=w*(-.117*sink+.054*thrust+.162*absorb-.107*shift)
  head.rotation.y+=w*(side*.071*ribs-.107*absorb+.088*shift)
 }
 inverse.copy(body.quaternion).multiply(torso.quaternion).invert()
 for(const l of o.limbs){
  const {j,thigh,knee,shoe}=l,lead=j<0
  const kick=ss(t,lead?.127:.147,hit)
  const gather=ss(t,lead?.859:.96,lead?1.148:1.269)
  const up=ss(t,s.takeoff?0:lead?.038:.054,lead?.185:.208)
  const low=ss(t,lead?.456:.421,lead?.871:.765)
  const lift=pulse(t,.02,.145,hit)
  const spread=(lead?0:.157)*drive
  const x=lerp(j*(.134+.073*smack-.064*gather),goal.x+spread,drive)
  // Draw both heels underneath the hips, then lead with the knees.
  // Extension and recoil are offset slightly between the two boots.
  const recoil=ss(t,hit+.014,lead?.546:.518)
  const reachZ=goal.z-(lead?0:.016)
  const z0=lerp(j*.132,lead?.042:-.074,up)
  const check=s.landed?pulse(t,hit+.015,.501,.736):0
  const z=lerp(lerp(z0,reachZ,kick),.727,recoil)-check*(lead?.095:.144)
  const depth=lerp(z,lead?.209:-.068,gather)
  const heelBack=s.takeoff?body.position.y-(lead?.641:.724):.078
  const tuck=lerp(heelBack,body.position.y-(lead?.373:.451),up)+(lead?.038:-.019)*cart
  const h=.078+(1-low)*(.895+(lead?.077:0))+.032*bounce+.133*pulse(t,.948,1.093,1.241)
  const height=lerp(lerp(tuck,goal.y-(lead?0:.074),kick),h,recoil)+check*(lead?.042:.093)
  const anklePitch=.431*lift+.103*coil-(1.405-.226*check)*extend*(1-gather)
  const pitch=lerp(anklePitch,.04*gather,rise)+.129*pulse(t,lead?1.09:1.13,lead?1.17:1.192,1.27)
  const yaw=j*(.053+.133*smack)
  if(foot&&t>.518){
   // Set the nearer heel first, then replant the lead sole under the
   // hips. The other leg travels around the first before pushing upright.
   const fold=pulse(t,.533,lead?.711:.663,lead?.973:.903)
   const plant=ss(t,lead?.863:.968,lead?1.101:1.239)
   const roll=pulse(t,lead?.816:.734,lead?.949:.92,lead?1.096:1.198)
   support(thigh,knee,shoe,body,
    x+j*(.055*fold+.026*roll),
    lerp(height-(lead?.032:.014)*fold+.042*roll-(lead?0:.068)*pulse(t,1.021,1.107,1.205),.062,plant),
    lerp(depth-(lead?.072:.052)*fold+(lead?0:.055)*pulse(t,1.002,1.113,1.227),lead?.197:-.061,plant),
    yaw+j*(.081*fold-.054*plant),lerp(pitch+.256*fold-.142*roll+(lead?0:.437)*pulse(t,1.032,1.138,1.239),0,plant),w,kick*(1-gather))
  }else support(thigh,knee,shoe,body,x,height,depth,j*(.053+.133*smack),pitch,w,kick*(1-gather))
  // The right shoulder opens on takeoff. The opposite shoulder takes
  // the landing before the hips start rolling into the recovery.
  clavicle(l,w*(j*.014*braceSide+.017*chamber),w*(.023*roll-.026*drive+j*.027*braceSide))
  brace(o,l,t,w,roll,rise)
 }
 if(s.windup){
  const from=1-ss(t,0,.157)
  if(s.takeoff){
   body.position.x=lerp(body.position.x,s.windup.hip.x,from)
   body.position.z=lerp(body.position.z,s.windup.hip.z,from)
  }else body.position.lerp(s.windup.hip,foot?1-ss(t,0,.074):from)
  for(const [socket,rest] of s.windup.shoulders)socket.lerp(rest,from)
  for(const [node,rotation,previous] of s.windup.rotations){
   const a=node.quaternion,sign=a.dot(previous)<0?-1:1
   previous.set(sign*a.x,sign*a.y,sign*a.z,sign*a.w)
   const k=(1-from)*sign
   a.set(a.x*k+rotation.x*from,a.y*k+rotation.y*from,a.z*k+rotation.z*from,a.w*k+rotation.w*from).normalize()
  }
  if(!from)s.windup=null
 }
 if(foot&&t<.206){
  const {thigh,knee,shoe}=o.limbs.find(l=>l.j===foot.j)
  const drive=ss(t,foot.stamp,foot.release+.031)
  const tilt=.602*drive
  const pivot=.19*cos(tilt)-.061*sin(tilt)
  o.root.worldToLocal(ankle.copy(foot.pivot))
  const turn=foot.j*(.062+.087*drive)
  const grip=ss(t,0,foot.stamp)*(1-ss(t,foot.release-.007,.206))
  ankle.set(ankle.x-pivot*sin(turn),.061*cos(tilt)+.19*sin(tilt),ankle.z-pivot*cos(turn))
  palm.copy(thigh.position).applyQuaternion(body.quaternion).add(body.position)
  const d=ankle.distanceTo(palm)
  if(d>.762)ankle.lerp(palm,1-(.762+.054*Math.tanh((d-.762)/.054))/d)
  support(thigh,knee,shoe,body,ankle.x,ankle.y,ankle.z,turn,tilt,grip)
 }
 let correction=ground(o)
 if(foot)for(const l of o.limbs){
  const toe=l.shoe.localToWorld(ankle.set(0,-.061,.19)).y
  const heel=l.shoe.localToWorld(ankle.set(0,-.061,-.067)).y
  correction=max(correction,-toe,-heel)
 }
 body.position.y+=max(0,correction)
 for(const l of o.limbs)l.curl?.()
}
