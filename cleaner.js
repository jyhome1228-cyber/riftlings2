import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,MathUtils,Mesh,MeshLambertMaterial,Quaternion,Vector3} from 'three'
import {bend,support} from './combat.js'
const {sin,cos}=Math
const {smoothstep:ss,lerp,damp}=MathUtils
const hand=new Vector3(),pole=new Vector3()
const reveal=.36,readyAt=1.06

// One vertex-coloured tool stays on the pooled glove. The encounter state
// belongs to the floor's actor and never transfers to the other cleaner.
function knifeModel(){
 const xyz=[],paint=[],ink=new Color()
 let previous
 function ring(z,x,h,y,color,edge=color){
  const next=[[-x,y+h,z],[x,y+h,z],[x,y-h*.52,z],[0,y-h,z],[-x,y-h*.52,z]]
  if(previous)for(let i=0;i<5;i++){
   const k=(i+1)%5
   ink.set(i===2||i===3?edge:color)
   xyz.push(...previous[i],...next[i],...next[k],...previous[i],...next[k],...previous[k])
   for(let j=0;j<6;j++)paint.push(ink.r,ink.g,ink.b)
  }
  previous=next
 }
 ring(-.083,0,0,0,0)
 ring(-.079,.016,.019,0,0xb99965)
 ring(-.066,.016,.019,0,0x271e17)
 ring(.052,.014,.018,0,0x562c20)
 ring(.056,.022,.029,0,0xb69764)
 ring(.069,.022,.029,0,0xd0ab70)
 ring(.07,.005,.027,0,0x8795a2)
 ring(.216,.004,.023,.004,0xb4c7d9,0xffffff)
 ring(.261,.003,.017,.01,0xdbeeff,0xffffff)
 ring(.302,0,0,.022,0xebf5ff,0xffffff)
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new Float32BufferAttribute(paint,3))
 g.computeVertexNormals()
 const blade=new Mesh(g,new MeshLambertMaterial({vertexColors:true,side:DoubleSide}))
 blade.name='청소 여사님 과도'
 blade.position.set(.029,-.071,0)
 return blade
}
export function fitCleaner(base,o){
 if(!base.knife){
  base.knife=knifeModel()
  base.limbs[0].hand.add(base.knife)
 }
 o.knife=base.knife
 o.knife.visible=false
}
export function sheathe(o){
 if(o.knife)o.knife.visible=false
 if(o.swing?.knife)o.swing=null
 o.revealAt=null
}

export function challenge(o,p,now,dt,sight,move,face,navigate){
 if(!sight){
  // A shut door or an escape ends the pursuit. Don't chase into the lift.
  sheathe(o);o.count=o.time=0
  return
 }
 if(o.down||o.flight||o.hit>0||o.swing||o.gun||o.onWatch||!p.hp||p.down)return
 const d=o.pos.distanceTo(p.pos)
 face(o,p)
 if(o.revealAt==null){
  o.revealAt=now;o.count=Math.max(1,o.count);o.pending=null
  o.msg=o.workFloor===1?'거기 서! 내 말 안 끝났어!':'내가 방금 닦았다고 했지!'
  o.time=1.38;o.quietUntil=now+readyAt
  return 'warn'
 }
 const age=now-o.revealAt
 if(age>=reveal&&age-dt<reveal)return 'draw'
 if(age<readyAt)return
 if(o.cd>0){
  if(d<1.34&&o.cd<.8)move(o,-sin(o.root.rotation.y)*dt*1.36,-cos(o.root.rotation.y)*dt*1.36)
  return
 }
 if(d>1.69){navigate(o,p.pos,dt,3.98,true);return}
 o.swing={knife:true,type:'찌르기',target:p,t:0,side:-1,duration:.78,contact:.54,
  travel:Math.max(0,d-.875),depth:MathUtils.clamp(d-.246,.3,.63),power:11}
 o.cd=1.78
}

// Commit to one direction before the lunge. A sidestep can move completely
// out of the attack, and the ordinary world sweep still stops the feet.
export function lunge(o,s,dt,move){
 const distance=s.travel*(ss(s.t+dt/s.duration,.18,s.contact)-ss(s.t,.18,s.contact))
 if(distance>0){
  move(o,distance*sin(o.root.rotation.y),distance*cos(o.root.rotation.y))
  o.moving=true
 }
}
const edge=new Vector3(),chest=new Vector3(),along=new Vector3()
export function bladeContact(o,p){
 if(!o.knife?.visible)return false
 // Test the real blade segment against the moving jacket, not a radius
 // around the attacker. The two endpoints match the visible cutting edge.
 o.knife.localToWorld(edge.set(0,0,.07))
 o.knife.localToWorld(along.set(0,.022,.302)).sub(edge)
 p.torso.localToWorld(chest.set(0,.26,0)).sub(edge)
 const fraction=MathUtils.clamp(chest.dot(along)/along.lengthSq(),0,1)
 chest.addScaledVector(along,-fraction)
 return Math.abs(chest.y)<.27&&Math.hypot(chest.x,chest.z)<.222
}

const wrist=new Quaternion(),aim=new Vector3()
function knifePose(o,elapsed){
 const age=elapsed-o.revealAt
 const reach=ss(age,0,.32),draw=ss(age,.34,.83)
 const s=o.swing,t=s?.t||0
 const load=ss(t,0,.24)*(1-ss(t,.24,.46))
 const thrust=ss(t,.23,.54)*(1-ss(t,.57,.88))
 const retreat=ss(t,.58,.73)*(1-ss(t,.73,1))
 o.torso.rotation.x+=.29*reach-.22*draw+.14*thrust-.107*load
 o.torso.rotation.y+=-.29*load+.38*thrust-.19*retreat
 o.head.rotation.x-=.13*reach
 o.head.rotation.y-=.32*thrust
 for(const l of o.limbs){
  const lead=l.j<0
  if(lead){
   hand.set(-.076-.201*draw,.267+.125*draw-.214*load,.195+.13*draw-.17*load)
   if(thrust){
    o.root.localToWorld(aim.set(-.054,1.29,s.depth))
    hand.lerp(o.torso.worldToLocal(aim),thrust)
   }
  }else hand.set(.09+.106*draw+.11*thrust,.429+.027*draw-.188*thrust,.165+.161*draw-.155*thrust)
  pole.set(l.j*.8,-1,-.5)
  bend(l.arm,l.elbow,hand,pole,.31,.29,-1,reach)
  if(lead){
   // Draw upward from the zip, roll the blade from a low guard, and
   // straighten the wrist along the already committed line at contact.
   wrist.copy(o.body.quaternion).multiply(o.torso.quaternion).multiply(l.arm.quaternion).multiply(l.elbow.quaternion).invert()
   l.hand.quaternion.slerp(wrist,reach)
   l.hand.rotateX((1.53*(1-draw)-.48*draw+.48*thrust)*reach)
   l.hand.rotateY(.22*(draw-thrust))
  }
  l.fingers.rotation.z=lerp(l.fingers.rotation.z,lead?1.87:-.69,reach)
  l.curl?.()
 }
}

export function cleanerPose(o,elapsed,dt){
 const ready=!!(o.count&&o.revealAt!=null&&o.hp&&!o.onWatch&&!o.gun&&!o.down&&!o.flight)
 if(o.knife)o.knife.visible=ready&&elapsed-o.revealAt>=reveal
 if(ready&&!o.hit){
  // Keep the stoop through the start of the reach instead of popping upright.
  if(elapsed-o.revealAt<reveal)workPose(o,elapsed,dt)
  else o.working=0
  knifePose(o,elapsed)
  return
 }
 if(o.gun||o.onWatch)return
 workPose(o,elapsed,dt)
}
function workPose(o,elapsed,dt){
 if(!o.hp||o.hit>0||o.swing||o.down||o.flight||o.holding||o.throwTime){
  o.working=0
  return
 }
 const weight=o.working=damp(o.working??1,o.count?0:1,13,dt)
 if(weight<.001)return
 const still=weight*(1-ss(o.stride||0,.01,.72))
 const duration=o.scoldLength||2.7,age=duration-(o.time||0)
 const speech=still*ss(age,0,.29)*ss(o.time||0,0,.58)
 const beat=sin(6.5*age+.4),breath=sin(2.15*elapsed)
 const foot=sin(1.24*elapsed)
 const glance=ss(age,.8,1.23)*(1-ss(age,1.45,1.87))
 const point=speech*(.84+.15*beat)
 const step=sin(o.footwork?.phase||0)
 const lean=.475*weight+.034*still*breath+.021*step*(weight-still)+.036*point
 // The hips counterbalance the forward tilt. Solve each leg again from
 // the shifted pelvis so neither shoe slides when she changes support.
 if(still>.001){
  o.body.position.y-=still*(.052+.009*breath)
  o.body.position.z-=.109*still
  o.body.position.x=lerp(o.body.position.x,(.017+.025*foot),still)
  for(const l of o.limbs){
   support(l.thigh,l.knee,l.shoe,o.body,.125*l.j,.061,.047*l.j,.129*l.j,0,still)
  }
 }
 o.torso.rotation.x+=lean
 o.torso.rotation.z+=.041*weight+.038*step*(weight-still)
 o.torso.rotation.y-=.107*point
 o.head.rotation.x-=.27*weight
 o.head.rotation.x=lerp(o.head.rotation.x,-.18+.047*breath+(.31*glance-.275+.058*beat)*speech,still)
 o.head.rotation.y*=1-.78*speech
 o.head.rotation.z+=.055*point
 if(still<.001)return
 // One glove braces the small of her back. The other opens towards the wet
 // floor, then comes up in a small warning gesture with the next word.
 for(const l of o.limbs){
  const j=l.j,lead=j===-1
  if(lead)hand.set(j*(.246-.089*point),.064+.015*breath+point*(.454-.22*glance),.287+.208*point)
  else hand.set(.202,.133+.012*foot,-.112)
  pole.set((lead?.61:1.04)*j,-.79,lead?-.63:-1.23)
  bend(l.arm,l.elbow,hand,pole,.31,.29,-1,still)
  l.hand.rotation.y=lerp(l.hand.rotation.y,lead?.36+.59*point:-1.02,still)
  l.hand.rotation.x-=lead?point*(.42+.23*cos(6.5*age)):0
  l.fingers.rotation.z=lerp(l.fingers.rotation.z,-j*(.5-(lead?.42*point:0)),still)
  l.curl?.()
 }
}
