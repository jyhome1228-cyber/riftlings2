import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campaign,missions,startingHP} from './missions.js'
import {session} from './tower-session.mjs'
import {roster} from './tenants.js'
import {entrance,apartment} from './commute.js'

test('One unique, ordered boss per floor. Bystanders, duplicate KOs or other floors never count.',()=>{
 const run=campaign()
 assert.deepEqual(missions.map(m=>m.floor),[3,2,4,5,6,7,1])
 for(const floor of [3,2,4,5,6,7,1]){
  const cast=roster(floor)
  const boss=cast.find(o=>o.boss)
  assert.equal(cast.filter(o=>o.boss).length,1)
  assert.equal(run.current.target,boss.name)
  assert.equal(run.clear(floor,boss),false)
  assert.equal(run.clear(floor,{...cast.find(o=>!o.boss),hp:0}),false)
  boss.hp=0
  assert.equal(run.clear(floor%7+1,boss),false)
  assert.equal(run.clear(floor,boss),true)
  assert.equal(run.clear(floor,boss),false)
 }
 assert.ok(run.done&&run.index===7)
})
for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | campaign, all seven calls, cabin locks and home',()=>{
 const {state,step,until,counter,byId,ride,use,hit,tap}=session(mobile,false,true)
 const {p,missions:run}=state()
 counter()
 assert.equal(p.hp,startingHP)
 assert.equal(p.maxHP,180)
 hit();until(s=>s.kim.hp<s.kim.maxHP)
 assert.equal(state().story.phase,'brawl')
 assert.equal(run.index,0)
 until(s=>!s.p.swing)
 // Isolate mission progression from combat balance. Use normal damage and
 // elevator events, placing Park at the start of each individual scenario.
 for(const [i,goal] of missions.entries()){
  const {npcs,current,floors,damage}=state()
  assert.equal(current,goal.floor)
  const boss=npcs.find(o=>o.boss)
  assert.equal(boss.name,goal.target)
  assert.equal(run.index,i)
  assert.ok(!run.done)
  if(current===1){
   assert.ok(!state().walkHome.byExit())
   assert.equal(state().reserve.count,3)
   assert.equal(floors.valid(4,entrance),false)
  }
  p.pos.set(0,0,current===1?-28:-21.2);step(3)
  if(i===0){
   p.pos.set(0,0,-24.7)
   until(s=>s.floors.choosing)
   assert.ok(byId('landings').children.every(b=>b.disabled))
   tap('Digit2');assert.ok(!floors.riding)
   tap('Escape');p.pos.set(0,0,-21);step(3)
  }
  assert.match(byId('missionGoal').textContent,new RegExp(boss.name))
  for(let hits=0;hits<30&&boss.hp>0;hits++)damage(p,boss,'발차기')
  assert.equal(run.index,i+1)
  step(3)
  assert.ok(npcs.some(o=>!o.boss&&o.hp))
  assert.equal(byId('missionNotice').hidden,false)
  assert.ok(byId('missionCleared').textContent.includes(boss.name))
  assert.equal(byId('waypoint').hidden,false)
  if(run.done){
   assert.match(byId('missionNext').textContent,/정문/)
   assert.match(byId('waypoint').textContent,/정문/)
   break
  }
  const {floor,department}=run.current
  assert.ok(byId('missionNext').textContent.includes(floor+'층 '+department))
  assert.ok(byId('waypoint').textContent.includes(floor+'층'))
  assert.equal(byId('missionPlace').textContent,floor+'층 '+department+' 호출')
  if(i===0){
   p.pos.set(0,0,-3);step(3)
   assert.match(byId('waypoint').textContent,/복도 출입문/)
   p.pos.set(0,0,-6.91);step(2)
   assert.equal(state().action,'door')
   assert.match(byId('waypoint').textContent,/문 열기/)
   use()
   until(s=>s.floors.portals[0].open)
   assert.match(byId('waypoint').textContent,/2층행 엘리베이터/)
   p.pos.set(4,0,-12);step(2)
   assert.match(byId('waypoint').textContent,/문 열기|복도 출입문/)
   p.pos.set(0,0,-23.72);step(2)
   assert.equal(byId('waypoint').hidden,false)
   assert.match(byId('waypoint').textContent,/2층.*안으로/)
  }
  p.pos.set(0,0,-24.7)
  until(s=>s.floors.choosing)
  assert.deepEqual(byId('landings').children.filter(b=>!b.disabled).map(b=>+b.dataset.level),[floor])
  assert.equal(byId('landings').children.find(b=>+b.dataset.level===floor).dataset.next,'yes')
  tap('Digit'+(floor%7+1));assert.ok(!floors.riding)
  ride(floor)
 }
 assert.equal(byId('missionPlace').textContent,'전 층 완료')
 p.pos.set(4,0,entrance+1)
 step(21)
 assert.ok(state().floors.valid(4,entrance))
 p.pos.set(4,0,entrance-.8);step(3)
 until(()=>byId('roadLoad').hidden,80)
 p.pos.set(20,0,apartment+1);step(7)
 assert.equal(state().action,'frontDoor')
 use();step(23)
 p.pos.set(20,0,apartment-.5);until(s=>s.won,20)
 assert.ok(state().won&&state().ended)
 assert.match(byId('bossCount').textContent,/7 \/ 7/)
})
