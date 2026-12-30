import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Raycaster} from 'three'
import {portrait,skinMat,fabric} from './human.js'
import {hairHeight,hairStyle} from './hairline.js'
import {contours} from './expression.js'
import {fittedShell} from './apparel.js'
const make=(parent,x=0,y=0,z=0)=>{const n=new Group();n.position.set(x,y,z);parent.add(n);return n}
test('The player has a dense low hairline, and the actual cap covers all skull sectors above it',()=>{
 const anchor=new Group()
 portrait(anchor,0,skinMat(0xdab19a),0x211d20)
 anchor.updateMatrixWorld(true)
 const head=anchor.children[0],cap=head.children.find(m=>m.geometry?.userData.scalpCap)
 assert.ok(cap)
 const s=hairStyle(0),profile=contours(0,1,false)
 assert.ok(s.level<.21&&s.temple<.015&&hairHeight(.85,0)<.185)
 // Shoot inward from several millimetres beyond each measured scalp
 // surface. Any bare or clipping patch must be behind that surface.
 let samples=0
 for(let a=-Math.PI+.03;a<Math.PI;a+=.155){
  const edge=hairHeight(a,0),dir=new Vector3(Math.sin(a),0,Math.cos(a))
  for(const y of [edge+.016,edge+.034,.228,.25,.264]){
   if(y<=edge+.008||y>.265)continue
   const p=new Vector3(...profile.scalp(y,a)),origin=p.clone().addScaledVector(dir,.075)
   const ray=new Raycaster(origin,dir.clone().negate(),0,.075)
   const h=ray.intersectObject(cap,false)[0]
   assert.ok(h,'uncovered scalp '+a.toFixed(2)+', '+y.toFixed(3))
   assert.ok(h.distance<.075,'cap within scalp')
   samples++
  }
 }
 assert.ok(samples>140)
 const top=cap.geometry.attributes.position
 let max=-1
 for(let k=0;k<top.count;k++)max=Math.max(max,top.getY(k))
 assert.ok(max>.292&&max<.32)
})
test('Bent elbow drives cloth folds on the compression side; flattening the limb removes them',()=>{
 const actor=new Group(),arm=make(actor,0,1,0),joint=make(arm,0,-.31)
 const upper=[[-.3,.055,.061],[-.25,.06,.065],[-.15,.061,.067],[0,.063,.069],[.05,.012,.014]]
 const lower=[[-.27,.042,.045],[-.20,.05,.056],[-.1,.055,.062],[-.045,.059,.064],[-.017,.059,.064]]
 const garment=fittedShell(arm,joint,fabric(0x243958),upper,lower,-1,1,'arm')
 actor.updateMatrixWorld(true)
 assert.ok(garment.morphTargetInfluences.every(v=>v<.001))
 joint.rotation.x=-1.5;actor.updateMatrixWorld(true)
 let values=garment.morphTargetInfluences.slice()
 assert.ok(Math.max(...values)>.8&&Math.min(...values)<.1)
 let n=0
 for(const a of garment.geometry.morphAttributes.position){
  for(let k=0;k<a.count;k++)if(Math.abs(a.getZ(k))>.001)n++
 }
 assert.ok(n>20)
 joint.rotation.x=1.5;actor.updateMatrixWorld(true)
 assert.ok(garment.morphTargetInfluences[0]<.1||garment.morphTargetInfluences[1]<.1)
 assert.ok(Math.abs(garment.morphTargetInfluences[0]-values[0])>.7)
 joint.rotation.x=0;actor.updateMatrixWorld(true)
 assert.ok(garment.morphTargetInfluences.every(v=>v<.001))
})
