import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nextSwing,swings,swingVictims,traceClub} from './club-combat.js'
test('Forehand into overhead, a direct guarded overhead and an independent backhand',()=>{
 assert.equal(nextSwing(false,false,null),'sweep')
 assert.equal(nextSwing(false,false,'sweep'),'overhead')
 assert.equal(nextSwing(false,false,'overhead'),'sweep')
 assert.equal(nextSwing(false,true,null),'overhead')
 assert.equal(nextSwing(true,true,'sweep'),'outward')
 assert.ok(swings.sweep.deflection*swings.outward.deflection<0)
 assert.ok(swings.overhead.damage>swings.sweep.damage)
})
test('Lateral swings can catch a group. The overhead stops at one central target.',()=>{
 for(const y of [0,Math.PI/2,-1.1]){
  const p={pos:{x:2,z:3},root:{rotation:{y}}}
  function target(x,z){return {pos:{x:2+x*Math.cos(y)+z*Math.sin(y),z:3-x*Math.sin(y)+z*Math.cos(y)},hp:100}}
  const c=target(.04,1.52),l=target(.78,1.1),r=target(-.9,1.05),blocked=target(0,1)
  const people=[l,c,r,blocked,target(0,-.61),target(0,2.34),{...target(0,1.21),down:1}]
  const clear=(a,b)=>b!==blocked.pos
  assert.deepEqual(swingVictims(p,people,'overhead',clear),[c])
  for(const style of ['sweep','outward'])assert.deepEqual(new Set(swingVictims(p,people,style,clear)),new Set([c,l,r]))
 }
})

import {Group,Vector3} from 'three'
test('The iron crosses the near side first, even on a slow frame. No repeated or rear hits.',()=>{
 const p={pos:new Vector3(),root:new Group(),club:new Group()}
 const actor=(x,z)=>({pos:new Vector3(x,0,z),hp:100})
 const left=actor(.89,1.19),right=actor(-.89,1.19),centre=actor(0,1.47)
 const blocked=actor(-.67,1.2),behind=actor(.07,-.68),far=actor(0,1.89)
 const people=[left,blocked,far,centre,right,behind]
 const clear=(_,v)=>v!==blocked.pos
 for(const style of ['sweep','outward','overhead']){
  const direction=style==='outward'?-1:1,hit=[],s={style}
  for(const i of [0,1,2,3,4,5,6,7,8]){
   s.t=.295+.04*i
   const yaw=(i-4)*.29*direction
   p.club.position.set(Math.sin(yaw)*.49,1.26,Math.cos(yaw)*.49)
   p.club.rotation.set(-Math.PI/2,yaw,0,'YXZ')
   traceClub(p,s,people,clear,k=>hit.push(k))
  }
  assert.deepEqual(hit,style==='overhead'?[centre]:direction>0?[right,centre,left]:[left,centre,right])
 }
})

test('Mop contacts follow the moving cotton head, not the entire facing cone',()=>{
 const p={pos:new Vector3(),root:new Group(),club:new Group()}
 p.club.userData.kind='mop'
 p.club.position.set(0,1.15,.57)
 const target=(x,z)=>({pos:new Vector3(x,0,z),hp:100})
 const edge=target(.015,2.13),miss=target(.94,1.68),obstructed=target(.02,1.68)
 const people=[edge,miss,obstructed],clear=(a,b)=>b!==obstructed.pos
 assert.ok(swingVictims(p,people,'sweep',clear).includes(miss))
 const s={style:'sweep'},hits=[]
 for(const yaw of [-.14,0,.06,0]){
  s.t=(s.t||.29)+.04
  p.club.rotation.set(-Math.PI/2,yaw,0,'YXZ')
  traceClub(p,s,people,clear,(k,x,y,z)=>{hits.push(k);assert.ok(z>1.74)})
 }
 assert.deepEqual(hits,[edge])
})
