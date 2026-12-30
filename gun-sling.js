import * as T from 'three'
import {bend} from './combat.js'

const {smoothstep}=T.MathUtils
const rest=new T.Vector3(-.04,.158,-.295)
const raised=new T.Quaternion().setFromEuler(new T.Euler(-1.48,0,.28,'XYZ'))
// Local +Z runs along the barrel. Keep the feed on the outside of the coat.
const axis=new T.Vector3(.51,.86,0).normalize()
const out=new T.Vector3(0,0,1)
const across=new T.Vector3().crossVectors(axis,out)
const carried=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(out,across,axis))
const pivot=new T.Vector3(-.54,.121,-.086)
const a=new T.Vector3(),b=new T.Vector3(),q=new T.Quaternion()
const handTarget=new T.Vector3(),pull=new T.Vector3(-1,-.25,-.75)
const restGrip=new T.Vector3(0,.20,-.123)
const transit=.36

// One continuous webbing strip runs from the rear mount over the right
// shoulder, across the chest, around the ribs and back to the drum.
function webbing(){
 const path=[
  [.143,.343,-.265],[.156,.469,-.158],[.156,.538,-.107],[.154,.561,-.034],
  [.15,.552,.058],[.14,.513,.11],[.092,.432,.141],[-.033,.28,.151],
  [-.152,.153,.107],[-.206,.102,.04],[-.207,.051,-.073],[-.198,.026,-.154],[-.21,-.04,-.266]
 ]
 const positions=[],indices=[]
 for(let i=0;i<path.length;i++){
  const [x,y,z]=path[i],side=i>8?.008:.021,dy=i<5?0:i>8?-.021:.014
  positions.push(x-side,y+dy,z,x+side,y-dy,z)
  const n=2*i
  if(i)indices.push(n-2,n-1,n,n-1,n+1,n)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const strap=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x1b2022,roughness:.93,side:T.DoubleSide}))
 strap.name='미니건 어깨끈'
 return strap
}

// During the swing, pass the receiver around the flank before rotating
// it across the spine. Both endpoints and the path live in torso space.
function path(gun,t,position,rotation){
 const first=t<.54
 const turn=first?smoothstep(t,0,.54):smoothstep(t,.54,1)
 const v=gun.position
 v.lerpVectors(position,rest,t)
 v.addScaledVector(a.copy(pivot).sub(b.lerpVectors(position,rest,.5)),4*t*(1-t))
 gun.quaternion.slerpQuaternions(first?rotation:raised,first?raised:carried,turn)
}

export function createSling(o){
 let strap,gun,amount=0
 const from=new T.Vector3(),rotation=new T.Quaternion()
 function hang(weapon){
  if(!strap){strap=webbing();o.torso.add(strap)}
  gun=weapon
  o.torso.attach(gun)
  gun.visible=true
  from.copy(gun.position);rotation.copy(gun.quaternion)
  amount=0;strap.visible=false
 }
 function draw(){
  o.root.attach(gun)
  return transit*amount
 }
 function pose(dt,slung){
  if(!gun)return
  const data=gun.userData
  if(slung){
   amount=Math.min(1,amount+dt/transit)
   data.rpm=T.MathUtils.damp(data.rpm,0,10,dt)
   data.rotor.rotation.z+=dt*data.rpm
   data.feed.rotation.x*=Math.exp(-dt*12)
   path(gun,smoothstep(amount,0,1),from,rotation)
   // Ease the near hand off the rear handle before reaching for the mug.
   if(amount<.49&&!o.down&&!o.swing&&!o.club){
    const {arm,elbow}=o.limbs[0]
    handTarget.copy(restGrip).applyQuaternion(gun.quaternion).add(gun.position)
    handTarget.y+=.058
    bend(arm,elbow,handTarget,pull,.31,.29,-1,1-smoothstep(amount,.13,.49))
   }
  }else{
   amount=Math.max(0,amount-dt/transit)
   if(!amount||gun!==o.gun||o.down||o.roll||o.dodge||o.swing){
    strap.visible=false;gun=null;return
   }
   // minigunPose has already solved the exact hip endpoint for this frame.
   // Express it in torso coordinates, then return the interpolated result
   // to player space without reparenting the mesh on every frame.
   const {body,torso}=o
   q.copy(body.quaternion).multiply(torso.quaternion).invert()
   from.copy(gun.position).sub(body.position).sub(a.copy(torso.position).applyQuaternion(body.quaternion)).applyQuaternion(q)
   rotation.copy(q).multiply(gun.quaternion)
   path(gun,smoothstep(amount,0,1),from,rotation)
   gun.position.applyQuaternion(torso.quaternion).add(torso.position).applyQuaternion(body.quaternion).add(body.position)
   gun.quaternion.premultiply(q.invert())
   gun.visible=true
  }
  strap.visible=amount>.46&&gun.visible
 }
 return {hang,draw,pose}
}
