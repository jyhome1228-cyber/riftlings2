import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {swingCamera} from './swing-camera.js'

const still={back:0,side:0,up:0}
function rig(kind){
 const target={pos:new Vector3(0,0,1.73)},weapon={userData:{kind}}
 return {hp:180,pos:new Vector3(),root:{rotation:{y:0}},club:weapon,
  swing:{target,weapon,style:'sweep',club:true,t:0,trace:{hits:new Set()}}}
}
for(const aspect of [16/9,896/414])test('A clean swing keeps the target through the rebound at aspect '+aspect,()=>{
 const camera=new PerspectiveCamera(56,aspect,.05,70),shot=swingCamera(),p=rig('mop')
 const {target}=p.swing
 let firstSide
 for(let i=0;i<38;i++){
  if(i===9)p.swing.trace.hits.add(target)
  if(i===21)p.swing=null
  if(p.swing)p.swing.t=i/21
  if(i>=9)target.pos.z=1.73+Math.min((i-9)*.37,3.15)
  assert.ok(shot.apply(camera,p,i/24,()=>1,still))
  assert.equal(shot.target,target)
  const side=Math.sign(camera.position.x)
  if(i===0)firstSide=side
  assert.equal(side,firstSide)
  for(const o of [target,p]){
   const q=o.pos.clone().setY(.95).project(camera)
   assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1&&Math.abs(q.z)<1)
  }
 }
 assert.equal(shot.apply(camera,p,1.9,()=>1,still),false)
 assert.ok(!shot.active)
})
test('The lens follows first contact and respects an obstructed aisle, a miss and a weapon drop',()=>{
 const camera=new PerspectiveCamera(56,1.8,.05,70),shot=swingCamera(),p=rig('golf')
 const other={pos:new Vector3(.18,0,1.45)}
 let checks=0
 assert.ok(!shot.apply(camera,p,0,()=>.3,still))
 p.swing.trace.hits.add(other)
 assert.ok(shot.apply(camera,p,.1,()=>++checks===1?.3:1,still))
 assert.equal(checks,2)
 assert.equal(shot.target,other)
 p.club=null
 assert.ok(!shot.apply(camera,p,.2,()=>1,still))
 const miss=rig('bat')
 assert.ok(shot.apply(camera,miss,.25,()=>1,still))
 miss.swing=null
 assert.ok(!shot.apply(camera,miss,.37,()=>1,still))
})
