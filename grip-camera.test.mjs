import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {gripCamera} from './grip-camera.js'

const still={back:0,side:0,up:0}
for(const aspect of [16/9,896/414])for(const throwing of [true,false]){
 test('Grip camera frames both actors through '+(throwing?'a cast':'a slam')+' at aspect '+aspect,()=>{
  const shot=gripCamera(),camera=new PerspectiveCamera(56,aspect,.05,80)
  const p={pos:new Vector3(-1,0,6),hp:180},k={pos:new Vector3(-1.65,0,6)}
  const hold={target:k,phase:'hold'}
  let x0
  for(let i=0;i<=44;i++){
   if(i===10)Object.assign(hold,{slamming:true,throwing,phase:throwing?'throw':'slam'})
   hold.progress=Math.max(0,(i-10)/10)
   if(i>=20){
    hold.target=null
    k.pos.x=-1.65-(throwing?3.28:.91)*Math.min(1,(i-20)/(throwing?10:6))
   }
   if(!throwing&&i>40)break
   assert.ok(shot.apply(camera,p,hold,i/24,()=>1,still))
   for(const actor of [p,k]){
    for(const y of [0,actor===k&&i>=20?.95:1.92]){
     const q=actor.pos.clone().setY(y).project(camera)
     assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1&&Math.abs(q.z)<1,[i,q.x,q.y,q.z].join(' '))
    }
   }
   if(i===0)x0=Math.sign(p.pos.clone().project(camera).x)
   assert.equal(Math.sign(p.pos.clone().project(camera).x),x0)
  }
  assert.ok(!shot.apply(camera,p,hold,2.4,()=>1,still))
  assert.ok(!shot.active)
 })
}
test('Grip side view respects blocked paths, a new attack and an exterior fall',()=>{
 const shot=gripCamera(),cam=new PerspectiveCamera(60,1.7,.1,80)
 const p={pos:new Vector3(0,0,0),hp:180},target={pos:new Vector3(0,0,.68)}
 assert.ok(!shot.apply(cam,p,{target},0,()=>.4,still))
 let attempts=0
 assert.ok(shot.apply(cam,p,{target},.1,()=>++attempts===1?.5:1,still))
 assert.equal(attempts,2)
 target.windowFlight={}
 assert.ok(!shot.apply(cam,p,{},.15,()=>1,still))
 p.swing={}
 assert.ok(!shot.apply(cam,p,{target},.19,()=>1,still))
})
