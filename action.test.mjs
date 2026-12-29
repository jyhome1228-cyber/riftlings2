import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from 'three'
import {launch,advanceFlight} from './impulse.js'
import {candidates,bodyContact,launchVelocity} from './interact.js'
import {routing} from './pursuit.js'

function strike(dt,type,planeZ=NaN,blocked=false){
 const actor={pos:new V()},counts={impacts:0,landings:0}
 const pane={axis:'x',rect:[0,planeZ,.52,.02]}
 const env={
  move(o,x,z){o.pos.x+=x;o.pos.z+=z},
  glassAt(p,x,z,reach){
   const d=(planeZ-p.z)/z
   if(d>=0&&d<=reach)return {pane}
  },
  crash(){counts.impacts++;return true},
  land(){counts.landings++}
 }
 launch(actor,type,Math.PI,false,blocked)
 for(let t=0;t<2;t+=dt)advanceFlight(actor,dt,env)
 return {...counts,z:actor.pos.z}
}
test('Kick hits the glass once and carries the body across it at different frame rates',()=>{
 for(const dt of [1/30,1/60,1/120]){
  const a=strike(dt,'발차기',-1.7)
  assert.equal(a.impacts,1)
  assert.equal(a.landings,1)
  assert.ok(a.z< -2.38)
  assert.ok(Math.abs(strike(dt,'발차기').z+2.72)<.00001)
 }
})
test('No phantom shatter on a guard, a short hook or an impact facing away',()=>{
 assert.equal(strike(.02,'발차기',-.3,true).impacts,0)
 assert.equal(strike(.02,'오른훅',-1.9).impacts,0)
 assert.equal(strike(.02,'날아차기',1.8).impacts,0)
})
test('Only available items in reach appear and different object types can be cycled',()=>{
 const item=(label,x,options={})=>({label,node:{position:new V(x,1,-.69)},...options})
 const near=item('책',0),screen=item('모니터',.6,{bulky:true})
 const pool=[item('의자',3),item('컵',.4,{owner:{}}),item('화분',.8,{broken:true}),near,screen,item('책',-.2)]
 assert.deepEqual(candidates(pool,new V(),0,()=>true),[near,screen])
 assert.equal(candidates(pool,new V(),0,()=>false).length,0)
})
test('A low frame rate projectile cannot skip a player or hit above their head',()=>{
 const v=new V()
 assert.ok(bodyContact(new V(0,1,2),new V(0,1,-2),v))
 assert.ok(!bodyContact(new V(0,2.4,1),new V(0,2.4,-3),v))
 assert.ok(!bodyContact(new V(.42,1,2),new V(.42,1,-2),v))
 assert.ok(bodyContact(new V(.42,1,2),new V(.42,1,-2),v,true))
})
test('Book and chair arc reach a stationary target under gravity',()=>{
 for(const it of [{title:'TYPE'},{kind:'chair',bulky:true}]){
  const at=new V(0,1.45,0),aim=new V(.16,1.26,-4.3)
  const vel=launchVelocity(it,at,Math.PI,.15,aim)
  const time=aim.z/vel.z
  at.addScaledVector(vel,time);at.y-=4.905*time*time
  assert.ok(at.distanceTo(aim)<1e-6)
 }
})
test('Chase route leaves the office through the opening then reaches the lift',()=>{
 const blocks=[[1.5,-1,.9,.8],[-2,-4,1,.55]]
 const floors={valid:(x,z)=>Math.abs(x)<6.1&&(Math.abs(z+8)>.38||Math.abs(x)<.82)}
 const go=routing(blocks,floors)
 const actor=new V(1.5,0,3),target=new V(0,0,-22.4)
 for(let i=0;i<550&&actor.distanceTo(target)>.19;i++){
  const angle=go(actor,target)
  actor.x+=.06*Math.sin(angle);actor.z+=.06*Math.cos(angle)
  assert.ok(floors.valid(actor.x,actor.z))
  assert.ok(!blocks.some(([x,z,w,d])=>Math.abs(x-actor.x)<w+.17&&Math.abs(z-actor.z)<d+.17))
 }
 assert.ok(actor.distanceTo(target)<.2)
})
