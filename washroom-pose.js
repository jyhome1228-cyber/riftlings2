import * as T from 'three'
import {bend} from './combat.js'

const {sin,cos,PI}=Math,{smoothstep:ss}=T.MathUtils
const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(.5,.5,1,24)
const gold=0xc29b60,dark=0x202a34,pink=0x9c2444
const finishes=new Map()
function part(parent,color,x,y,z,w,h,d,geo=cube,glow=false){
 const key=glow?-color:color
 if(!finishes.has(key))finishes.set(key,glow?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}))
 const m=new T.Mesh(geo,finishes.get(key))
 parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d)
 return m
}
function prop(parent){
 const g=new T.Group()
 parent.add(g)
 return g
}
// No duplicate throwables. These are attached accessories during an idle
// routine; the existing pickup and throwing system owns the startled pose.
function equipment(role,batch){
 const root=new T.Group(),tool=prop(root),left=prop(root)
 let progress
 if(role==='seat'){
  part(tool,dark,0,0,0,.084,.163,.011)
  part(tool,0x546b81,0,0,.005,.08,.157,.003)
  part(tool,0x162232,0,.001,-.006,.078,.152,.002)
  part(tool,0x9edde9,0,.004,-.007,.074,.134,.002,cube,true)
  part(tool,0x194062,0,.051,-.009,.071,.029,.001,cube,true)
  for(let i=0;i<4;i++)part(tool,i===1?0xf59a59:0x347797,.003*(i%2),.019-i*.019,-.009,.058-i*.004,.011,.001,cube,true)
  progress=part(tool,0xffb755,-.033,0,-.01,.005,.026,.002,cube,true)
  for(let i=0;i<2;i++)part(tool,0x0c1017,.024,.061-i*.023,.009,.02,.005,.02,disc).rotation.x=PI/2
  part(tool,0xb6e2ef,.004,.061,.009,.008,.004,.008,disc,true).rotation.x=PI/2
  // Leave only the moving scrollbar out of the static batch.
  tool.remove(progress)
  batch(tool);tool.add(progress)
 }else{
  // Hinged compact with a thin brass rim and a cool silver reflecting face.
  part(left,pink,0,0,0,.105,.025,.105,disc)
  part(left,gold,0,.012,0,.103,.006,.103,disc)
  part(left,0xeab791,0,.016,0,.088,.006,.088,disc)
  part(left,gold,0,.062,.058,.101,.011,.101,disc).rotation.x=1.35
  part(left,0xbdd4df,0,.064,.052,.091,.008,.091,disc,true).rotation.x=1.35
  part(left,0xf2fcff,0,.066,.046,.054,.006,.002,cube,true).rotation.z=.39
  if(role==='lip'){
   part(tool,dark,0,-.023,0,.029,.07,.029,disc)
   part(tool,gold,0,.021,0,.026,.037,.026,disc)
   part(tool,0xbf3152,0,.051,0,.019,.027,.019,disc)
  }else{
   part(tool,0xffddd0,0,0,0,.073,.022,.073,disc)
   part(tool,0xcb8d89,0,-.013,0,.068,.009,.024)
  }
  batch(left);batch(tool)
 }
 root.visible=false
 return {root,tool,left,progress}
}

// Rebind on every floor, including when a former visitor now has an
// ordinary desk role. Only one mesh set for each role is required.
export function washroomProps(batch){
 const kits=new Map()
 return (base,o)=>{
  for(const kit of kits.values())if(kit.root.parent===base.torso)kit.root.visible=false
  if(!['seat','powder','lip'].includes(o.role))return
  if(!kits.has(o.role))kits.set(o.role,equipment(o.role,batch))
  const kit=o.routine=kits.get(o.role)
  kit.root.visible=false
  o.torso.add(kit.root)
 }
}

const target=new T.Vector3(),pole=new T.Vector3(),rest=new T.Vector3()
const q=new T.Quaternion(),wrist=new T.Quaternion(),euler=new T.Euler()
function hold(l,point,x,y,z,pitch,yaw,roll,curl){
 const j=l.j
 wrist.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
 target.copy(point).add(rest.set(x,y,z))
 // The contact point is near the palm centre, not at the wrist joint.
 target.sub(rest.set(0,-.068,0).applyQuaternion(wrist))
 bend(l.arm,l.elbow,target,pole.set(.63*j,-1,-.3),.31,.29,-1)
 l.hand.quaternion.copy(q.copy(l.arm.quaternion).multiply(l.elbow.quaternion).invert().multiply(wrist))
 l.fingers.rotation.z=-j*curl
 l.curl?.()
}
export function washroomPose(o,t){
 const {root,tool,left,progress}=o.routine
 const seated=o.role==='seat'
 root.visible=!!(o.hp&&!o.hit&&!o.down&&!o.count&&!o.flight&&!o.swing&&!o.holding&&!o.throwTime&&!o.moving&&
  !(o.startled>t)&&!o.riseAt&&(!seated||o.seatBlend>.95))
 if(!root.visible)return
 const a=t+o.i*.64
 const breath=sin(a*2.17)
 if(seated){
  const f=(a%1.74)/1.74
  const slide=ss(f,.13,.31)*(1-ss(f,.34,.62))
  o.torso.rotation.x=.245+.016*breath
  o.head.rotation.set(.859+.034*breath-.06*slide,.027*sin(2*a),.04)
  tool.position.set(-.005,.285+.009*breath,.353+.005*sin(a))
  tool.rotation.x=.66+.023*breath
  progress.position.y=.019-.043*((Math.floor(a/1.74)+ss(f,.13,.35))%4)/3
  for(const l of o.limbs){
   const j=l.j
   hold(l,tool.position,j*.057,-.013,.004,-1.64,.09*j,.14*j,.91)
   if(j===-1&&l.thumb){
    l.thumb.rotation.x+=.32*slide
    l.thumb.rotation.z+=.51*slide
   }
  }
  return
 }
 const lip=o.role==='lip',cycle=(a%4.8)/4.8
 const apply=ss(cycle,.12,.32)*(1-ss(cycle,.76,.95))
 const tap=.5+.5*sin(a*13)
 o.torso.rotation.x=.073+.009*breath
 o.head.rotation.set(.27-.306*apply+.017*breath,.087-.198*apply+.033*sin(a*3),.092*apply)
 left.position.set(.087,.322+.084*apply,.324+.012*breath)
 left.rotation.x=-.16
 // Work from the animated mouth/cheek in the head frame. The wrist then
 // follows the lipstick tip or powder pad as it sweeps or pats the skin.
 const tip=lip?.065:.011
 const contact=target.set(lip?.016*sin(a*4):-.054,lip?.081:.108+.014*sin(a*4),lip?.111:.092+.028*tap)
 contact.applyQuaternion(o.head.quaternion).add(o.head.position)
 tool.rotation.set(-apply*(lip?.85:1.24),0,apply*(lip?-.55:-.31))
 contact.sub(rest.set(0,tip,0).applyQuaternion(tool.quaternion))
 tool.position.set(lip?-.138:.075,lip?.293:.037+left.position.y+.012*tap,.318)
 tool.position.lerp(contact,apply)
 tool.position.z+=.09*sin(PI*apply)
 for(const l of o.limbs){
  if(l.j>0)hold(l,left.position,.024,-.031,0,-1.94,-.24,.12,1.17)
  else hold(l,tool.position,-.036,-.018,.023,-1.93-.42*apply,.35,.18,1.24)
 }
}
