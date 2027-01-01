import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {punchCamera} from './punch-camera.js'
const cue={back:0,up:0,side:0}
for(const aspect of [16/9,896/414,.56])test('Side view follows alternating hands on a single side and holds the desk collision at aspect '+aspect,()=>{
 const shot=punchCamera(),camera=new PerspectiveCamera(58,aspect,.047,90)
 const kim={hp:120,pos:new Vector3(-1.51,0,6.03)}
 const p={hp:180,pos:new Vector3(-.76,0,6.09)}
 const view=t=>shot.apply(camera,p,t,()=>1,cue)
 assert.equal(view(0),false)
 let prev
 for(let i=0;i<4;i++){
  p.swing={type:i%2?'왼훅':'오른훅',side:i%2?1:-1,target:kim}
  assert.ok(view(.3*i))
  assert.ok(camera.position.toArray().every(Number.isFinite))
  if(prev)assert.ok(prev.distanceTo(camera.position)<.03)
  prev=camera.position.clone()
  for(const actor of [p,kim])for(const height of [.06,1.84]){
   const v=actor.pos.clone().setY(height).project(camera)
   assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1)
  }
 }
 p.swing=null
 for(let i=1;i<=17;i++){
  kim.pos.x-=.13
  if(i===10){kim.flight={deskImpact:{}};kim.down=1.65}
  assert.ok(view(.9+.03*i))
  assert.ok(camera.position.z<kim.pos.z)
  assert.ok(camera.position.distanceTo(prev)<.41)
  prev=camera.position.clone()
 }
 kim.flight=null
 assert.ok(view(1.76))
 assert.equal(view(2.12),false)
})
test('Both side camera paths blocked, guard transitions and missed punches have a safe fallback',()=>{
 const shot=punchCamera(),camera=new PerspectiveCamera(58,1.6,.047,90)
 const actor={hp:180,pos:new Vector3(),swing:{type:'왼훅',target:{pos:new Vector3(0,0,1)}}}
 assert.equal(shot.apply(camera,actor,0,()=>.36,cue),false)
 assert.ok(shot.apply(camera,actor,.14,(_,end)=>end.x<0?.5:1,cue))
 assert.ok(camera.position.x>0)
 actor.swing={type:'니킥'}
 assert.equal(shot.apply(camera,actor,.3,()=>1,cue),false)
 actor.swing={type:'오른훅'}
 assert.equal(shot.apply(camera,actor,.33,()=>1,cue),false)
})
