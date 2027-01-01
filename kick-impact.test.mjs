import assert from 'node:assert/strict'
import test from 'node:test'
import {launch,advanceFlight,allowWallTravel,wallContact,rebound} from './impulse.js'
import {session} from './tower-session.mjs'

test('3F right click sends Kim into one real window and drops him inside the sill',()=>{
 const {counter,walk,step,stop,state,kick,until,byId}=session(false,false,true)
 counter()
 const {kim,windows}=state()
 walk(false);step(5);stop()
 kick()
 until(()=>kim.flight?.kick,15)
 assert.equal(kim.hp,96)
 assert.ok(windows.every(w=>!w.broken))
 until(()=>kim.tumble==='glass',20)
 const contact=kim.pos.z
 assert.ok(contact>7.4&&contact<7.53)
 assert.equal(windows.filter(w=>w.broken).length,1)
 const pane=windows.find(w=>w.broken)
 assert.ok(Math.abs(pane.anchor.position.x+pane.mark.at.x-kim.pos.x)<.15)
 assert.ok(kim.flight.z<0)
 assert.match(byId('hit').textContent,/유리 파손/)
 until(()=>!kim.flight,30)
 assert.ok(kim.pos.z<contact-.48&&kim.down>1)
 step(4)
 assert.ok(kim.body.position.y<.32)
 assert.equal(kim.hp,96)
 assert.equal(windows.filter(w=>w.broken).length,1)
})

test('3F touch turning kick in the clear aisle hits masonry once and returns to navigable floor',()=>{
 const {counter,state,until,byId}=session(true,false,true)
 counter()
 const {p,kim,windows,lookDownAisle,floors}=state()
 // Start beyond the chair. The kick, movement and collisions use live input.
 p.pos.set(-3.12,0,7.14)
 kim.pos.set(-4.17,0,7.14)
 lookDownAisle(-Math.PI/2)
 byId('turn').onpointerdown()
 assert.equal(p.swing.type,'뒤돌려차기')
 const inside=()=>{
  const head=kim.head.localToWorld(kim.pos.clone().set(0,.147,-.012))
  assert.ok(head.x>=-6.791,'clearance at the crown through the rotating knockdown')
 }
 until(()=>{inside();return kim.tumble==='wall'},34)
 const contact=kim.pos.x
 assert.ok(contact< -6.5&&contact> -6.61)
 assert.ok(kim.flight.x>0)
 assert.match(byId('hit').textContent,/벽 충돌/)
 until(()=>{inside();return !kim.flight},30)
 assert.ok(kim.pos.x>contact+.8&&floors.valid(kim.pos.x,kim.pos.z))
 assert.equal(kim.hp,90)
 assert.ok(windows.every(w=>!w.broken))
 until(()=>!kim.down,80)
 assert.ok(kim.body.position.y>.7&&!kim.tumble)
})

test('Ground, flying and turning kicks sweep a wall face once across frame rates',()=>{
 for(const type of ['발차기','날아차기','뒤돌려차기','되돌려차기']){
  for(const dt of [1/24,1/60,1/120]){
   const o={pos:{x:3.35,z:4}}
   const f=launch(o,type,Math.PI/2)
   allowWallTravel(f,o.pos)
   let impacts=0,landings=0
   const rules={
    glassAt(){},
    move(o,dx,dz){
     const face=wallContact(o.pos,dx,dz,[])
     if(face){
      impacts++
      rebound(f,'wall',face.nx,face.nz)
      return true
     }
     o.pos.x+=dx;o.pos.z+=dz
    },
    land(){landings++}
   }
   for(let t=0;t<1.5;t+=dt)advanceFlight(o,dt,rules)
   assert.equal(impacts,1)
   assert.equal(landings,1)
   assert.ok(o.pos.x>5.62&&o.pos.x<5.72)
  }
 }
})

test('The wall sweep ignores low desks, open paths and retreats',()=>{
 const room=[[0,-8,.92,.062,3.58],[3,-8,.92,.062,1.03]]
 assert.deepEqual(wallContact({x:0,z:-7.56},0,-.06,room),{nx:0,nz:1})
 assert.equal(wallContact({x:3,z:-7.56},0,-.06,room),undefined)
 assert.equal(wallContact({x:1.5,z:-7.56},0,-.06,room),undefined)
 assert.equal(wallContact({x:0,z:-7.68},0,.06,room),undefined)
 assert.equal(wallContact({x:0,z:-7.66},-.064,-.002,room),undefined)
})
