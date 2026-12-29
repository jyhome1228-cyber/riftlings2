import {test} from 'node:test'
import assert from 'node:assert/strict'
import {roster,liftReinforcements} from './tenants.js'
import {sip,setFull} from './coffee.js'
import {frameShoulder} from './shoulder.js'
import {PerspectiveCamera,Vector3} from 'three'
test('Player notes are distinct, including all three colleagues named Kim',()=>{
 const employees=[1,2,3,4,5,6,7].flatMap(roster).concat(liftReinforcements())
 assert.equal(employees.length,89)
 assert.equal(new Set(employees.filter(r=>r.name==='김 대리').map(r=>r.voiceKey)).size,3)
 assert.ok(employees.every(o=>o.nickname?.length))
 assert.equal(new Set(employees.map(r=>r.nickname)).size,employees.length)
 for(const [n,name,title] of [[3,'최 과장','내 결혼식 때 3만 원 낸'],[3,'김 과장','휴가 때 연락 졸라 하는'],
 [3,'박 과장','주말 아침에 등산 가자는'],[3,'최 대리','방귀 냄새 오지는'],[3,'김 대리','암내 지리는'],
 [2,'김 대리','화장실에서 야동 보는'],[3,'임 주임','사내연애 4번째 중인'],[4,'김 대리','카푸어'],[6,'임 부장','월세 사는데 자가라고 우기는']])
  assert.equal(roster(n).find(r=>r.name===name).nickname,title)
})
test('A full cup cannot be consumed twice, revive a player, overflow or be used at full health',()=>{
 const p={hp:50,maxHP:100},it={kind:'coffee',owner:p,surface:[{}]}
 setFull(it,true)
 assert.equal(sip(it,p),25)
 assert.equal(sip(it,p),0)
 assert.equal(p.hp,75)
 setFull(it,true);p.hp=0
 assert.equal(sip(it,p),0)
 p.hp=100;assert.equal(sip(it,p),0)
 assert.equal(it.full,true)
 p.hp=92;assert.equal(sip(it,p),8)
 assert.equal(p.hp,100)
})
test('Manual look survives wall clipping, shoulders, other screen aspects and close view',()=>{
 for(const a of [.46,1.7,2.3])for(const yaw of [-3.13,-.8,0,1.05,3.14])for(const pitch of [-.5,.2,.59]){
  const camera=new PerspectiveCamera(60,a,.045,100)
  const expected=new Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
  for(const block of [1,.45,.09])for(const near of [0,1]){
   frameShoulder(camera,new Vector3(),yaw,pitch,0,near,0,false,false,()=>block,()=>1)
   assert.ok(camera.getWorldDirection(new Vector3()).distanceTo(expected)<1e-6)
  }
 }
})

import {contacts,matches} from './contacts.js'
test('Contacts include the player, every floor and the lift with searchable voice identities',()=>{
 const directory=contacts()
 assert.equal(directory.length,117)
 assert.equal(new Set(directory.map(o=>o.nickname)).size,117)
 assert.equal(new Set(directory.map(o=>o.voiceKey||o.name)).size,117)
 assert.ok(directory.every(o=>o.line&&o.name&&o.nickname))
 assert.deepEqual(directory.filter(o=>matches(o,-1,'김대리')).map(o=>o.floor).sort(),[2,3,4])
 assert.equal(directory.find(o=>matches(o,6,'월세')).name,'임 부장')
 assert.equal(directory.filter(o=>matches(o,0,'')).length,5)
 assert.equal(directory.find(o=>matches(o,4,'카푸어')).name,'김 대리')
})
test('Orbit remains below the office pendants and room headers at all headings',()=>{
 const camera=new PerspectiveCamera(72,.48,.047,90),player=new Vector3()
 for(const z of [5.55,2.1,-1.35,-4.8,-10,-20.76,-24.4,-36,-64.9,-69]){
  player.set(3.21,0,z)
  for(let i=0;i<32;i++)for(const pitch of [.58,.6,-.57]){
   const yaw=2*Math.PI*i/32
   frameShoulder(camera,player,yaw,pitch,0,0,z+10,false,false,()=>1,()=>1)
   assert.ok(camera.position.y<=(z< -7.4&&z> -23?2.32:2.74))
   assert.ok(camera.position.y>=.23)
   assert.ok(Math.abs(camera.getWorldDirection(new Vector3()).y+Math.sin(pitch))<1e-6)
   const aim=player.clone().setY(1.31).project(camera)
   assert.ok(Math.abs(aim.x)<.6&&Math.abs(aim.y)<.08&&Math.abs(aim.z)<1)
  }
 }
})
