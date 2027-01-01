import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {kickCamera} from './kick-camera.js'
const cue={back:0,up:0,side:0}
for(const aspect of [16/9,896/414,9/16])test('Side camera holds both landings and the rebound at aspect '+aspect,()=>{
 const shot=kickCamera(),camera=new PerspectiveCamera(56,aspect,.047,90)
 const target={hp:60,pos:new Vector3(-1,0,6)}
 const actor={hp:180,pos:new Vector3(-1,0,4),swing:{leg:true,dive:true,airborne:true,target}}
 const view=t=>shot.apply(camera,actor,t,()=>1,cue)
 for(let i=0;i<100;i++){
  const t=i/60
  if(t<1.49)actor.swing.t=t/1.49
  else actor.swing=null
  actor.pos.z=Math.min(5.5,4+t*3.2)
  actor.down=t>.33&&t<1.49
  target.pos.z=6+Math.min(1.46,Math.max(0,t-.33)*7)-Math.min(.52,Math.max(0,t-.54)*2.3)
  target.down=t>.33
  assert.ok(view(t))
  assert.ok(camera.position.x>actor.pos.x)
  for(const person of [actor,target]){
   const heights=[0,person.down&&t>.7?.58:1.83]
   if(person===actor&&t<.3)heights.push(2.32)
   for(const y of heights){
    const v=person.pos.clone().setY(y).project(camera)
    assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z>0&&v.z<1)
   }
  }
 }
 assert.equal(view(1.8),false)
})
test('The camera changes sides for an obstruction, holds after a ground kick and releases on a roll',()=>{
 const shot=kickCamera(),camera=new PerspectiveCamera(56,1.77,.047,90)
 const target={pos:new Vector3(-4,0,7)}
 const actor={hp:180,pos:new Vector3(-3,0,7),swing:{leg:true,target}}
 const view=(t,clip=()=>1)=>shot.apply(camera,actor,t,clip,cue)
 assert.equal(view(0,()=>.4),false)
 assert.ok(view(.18,(_,eye)=>eye.z<7?.63:1))
 assert.ok(camera.position.z>7)
 actor.swing=null
 target.pos.x=-6.5
 assert.ok(view(.68))
 assert.ok(camera.position.z>7)
 actor.roll={}
 assert.equal(view(.74),false)
 assert.equal(shot.active,false)
 delete actor.roll
 actor.swing={leg:true}
 assert.equal(view(.85),false)
 actor.swing={type:'왼훅',target}
 assert.equal(view(.9),false)
})

test('An oblique dive toward the window keeps the camera out of the desk row while the striker gets up',()=>{
 const shot=kickCamera(),camera=new PerspectiveCamera(56,896/414,.047,90)
 const target={pos:new Vector3(-1.55,0,6.07)}
 const actor={hp:180,pos:new Vector3(-.83,0,4.36),swing:{leg:true,dive:true,airborne:true,target}}
 for(let n=0;n<=36;n++){
  actor.swing.t=n/36
  if(n===9){
   actor.down=target.down=true
   actor.pos.set(-1.37,0,5.63)
   target.pos.set(-2.16,0,7.49)
  }
  if(n===16)target.pos.set(-2.26,0,6.93)
  assert.ok(shot.apply(camera,actor,n/24,()=>1,cue))
  assert.ok(Math.abs(camera.position.x)<2.9&&camera.position.z<7.5)
 }
})
