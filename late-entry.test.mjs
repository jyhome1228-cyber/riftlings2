import {test} from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

for(const mobile of [false,true])for(const fly of [false,true]){
 test((mobile?'Touch':'PC')+' | runner enters a '+(fly?'flying kick':'hook')+' after peak, takes full damage once',()=>{
  const {state,step,counter,hit,kick,key,up,byId,walk,stop}=session(mobile,false,true)
  counter()
  const {kim,p,lookDownAisle}=state()
  lookDownAisle()
  p.pos.set(0,0,6.36)
  kim.cd=6
  const range=fly?4.3:1.62
  kim.pos.set(0,0,6.36-range)
  kim.root.rotation.y=0
  step(2,15)
  if(fly){
   if(mobile)byId('stick').onpointerdown({pointerId:3,clientX:77,clientY:277})
   else{key('ShiftLeft');walk(true)}
   kick();stop()
   if(!mobile)up('ShiftLeft')
  }else hit()
  const s=p.swing
  assert.ok(!s.target&&!s.glassAim)
  let last=kim.hp,hits=0
  for(let i=1;i<=44&&p.swing===s;i++){
   // Reproduce the defender's approach independently of the boss AI.
   if(!hits)kim.pos.z=6.36-range+3.68*i/60
   step(1,1000/60)
   if(kim.hp===last)continue
   assert.ok(s.t>s.contact&&s.landed)
   assert.equal(s.target,kim)
   hits++;last=kim.hp
  }
  assert.equal(hits,1)
  assert.equal(last,fly?84:104)
 })
}
