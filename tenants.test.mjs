import {test} from 'node:test'
import assert from 'node:assert/strict'
import {departments,roster,insult,remark,officeBarbs,staffBanter,liftReinforcements} from './tenants.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
test('Independent floor rosters, with the busiest sales floor at 2F',()=>{
 assert.deepEqual(departments.slice(1),['로비','영업지원팀','디자인팀','개발팀','마케팅팀','경영지원팀','대표이사실'])
 for(let floor=2;floor<=7;floor++){
  const team=roster(floor)
  assert.ok(team.length>=11&&team.length<=15)
  if(floor>2)assert.ok(roster(2).length>team.length)
  assert.ok(team.every(o=>!o.client&&!o.security&&o.hp>0&&o.line&&Number.isInteger(o.coat)))
  assert.equal(new Set(team.map(o=>o.name)).size,team.length)
  team[0].hp=0
  assert.ok(roster(floor)[0].hp>0)
 }
})

test('Spawn clearance around desks, chairs, cabinets, lobby counters and elevator',()=>{
 const solids=[[-3.89,-7.32,.43,.375],[3.89,-7.32,.43,.375],[2.94,-22.39,.43,.375],[0,-39,2.05,.4]]
 for(const x of [-4.25,-2.17,2.17,4.25])for(const z of [-4.8,-1.35,2.1,5.55]){
  if(x===-2.17&&z===5.55)continue
  solids.push([x,z,1.03,.49],[x,z+.95,.25,.24])
 }
 for(const s of [-1,1]){
  solids.push([s*5.16,-21.99,1.16,.37],[s*3.8,-32,1.56,.58])
  for(const z of [-29,-34,-39])solids.push([s*5,z,.5,.5])
 }
 for(let i=1;i<=6;i++){
  const team=roster(i)
  for(const o of team){
   const id=i+'F '+o.name
   assert.ok(team.every(k=>k===o||distance(o,k)>1.2),id)
   const empty=(pos,skipChair=false)=>solids.every(([x,z,w,h])=>
    skipChair&&w===.25&&h===.24&&x===o.x&&z===o.z ||
    Math.abs(pos.x-x)>w+.24||Math.abs(pos.z-z)>h+.24)
   assert.ok(empty(o,!!o.seat),id)
   if(o.seat){
    const {x,z,exitX,exitZ}=o.seat
    assert.ok(x===o.x&&z===o.z&&solids.some(([a,b,w,h])=>a===x&&b===z&&w===.25&&h===.24),id)
    assert.ok(x!==-2.17||Math.abs(z-3.05)>.01,'Reserve the player chair')
    const walk=(k,t)=>k.seat?{x:k.x+t*(k.seat.exitX-k.x),z:k.z+t*t*(k.seat.exitZ-k.z)}:k
    assert.ok(empty({x:exitX,z:exitZ})&&exitZ<7.53,id)
    for(let j=0;j<=20;j++){
     const t=j/20,pos=walk(o,t)
     assert.ok(empty(pos,true),id)
     assert.ok(team.every(k=>k===o||distance(pos,k)>.68&&distance(pos,walk(k,t))>.68),id)
    }
   }
   assert.ok(o.z> -22||o.z< -28,id)
   if(o.z< -8&&o.z> -18)assert.ok(Math.abs(o.x)<1.6&&Math.abs(o.x)>.95,id)
   if(i===2)assert.ok(distance(o,{x:0,z:-19.4})>2,id)
   if(i===3)assert.ok(distance(o,{x:-.63,z:3.36})>1.5,id)
  }
 }
})

test('A complaining visitor greets the player before three distant guards',()=>{
 const people=roster(1),guards=people.filter(o=>o.security),clients=people.filter(o=>o.client)
 assert.equal(guards.length,3)
 assert.equal(clients.length,5)
 assert.deepEqual([clients[0].x,clients[0].z],[0,-30.4])
 assert.ok(guards.every(o=>o.z< -37&&!o.client&&distance(o,clients[0])>6))
 assert.ok(clients.every(c=>remark(c)===c.line&&!c.mz))
})

test('First ambient line, requested vocabulary, speech roles and non-repetition',()=>{
 for(let i=1;i<=6;i++){
  const people=roster(i)
  if(i>1)assert.ok(people.some(o=>o.mz))
  for(const o of people){
   assert.equal(remark(o),o.line)
   const n=o.security?4:o.client?5:8
   const first=Array.from({length:n},()=>insult(o))
   assert.equal(new Set(first).size,n,o.name)
   if(i>1)for(const s of ['ㅅㅂ롬이','개 ㅅㄲ가','이 ㅅㄲ뭐야','시 ㅂㄹ놈이','뒤질라고'])assert.ok(first.includes(s))
   const greetings=[o.line],reactions=first.slice()
   for(let j=0;j<30;j++){
    greetings.push(remark(o))
    reactions.push(insult(o))
   }
   for(const s of ['아~ 줴줴이야~','예? 아뇨아뇨아뇨'])assert.equal(greetings.includes(s),o.mz)
   for(const lines of [greetings,reactions])assert.ok(lines.every((s,j)=>s&&s!==lines[j-1]))
  }
 }
})

test('Reassigning a pooled actor resets both speech channels',()=>{
 const actor=roster(3)[7]
 remark(actor)
 insult(actor)
 Object.assign(actor,roster(1)[0])
 assert.equal(remark(actor),actor.line)
 assert.ok(['이게 고객한테 할 짓이야?','대표 불러! 당장!','계약이고 뭐고 끝이야!','보안팀! 여기요!','당신 이름이 뭐야!'].includes(insult(actor)))
})

test('Populated workstations, a standing golfer and four nearby responders',()=>{
 for(let i=2;i<=6;i++){
  const team=roster(i)
  assert.ok(team.filter(o=>o.seat).length>=8)
  assert.equal(team.filter(o=>o.golf).length,i===3?1:0)
  assert.equal(team.filter(o=>o.responder).length,i===3?4:0)
 }
 const team=roster(3),kim=team.find(o=>o.golf)
 assert.deepEqual([kim.name,kim.x,kim.z,kim.seat],['김 부장',-1.94,6.5,null])
 for(const [i,o] of team.filter(o=>o.responder).entries())assert.ok(o.seat&&distance(o,kim)<(i<2?5:6))
})

test('Independent 3F elevator incident with three sales staff and two unarmed guards',()=>{
 const riders=liftReinforcements(),names=new Set([1,2,3,4,5,6].flatMap(roster).map(o=>o.name))
 assert.equal(new Set(riders.map(o=>o.name)).size,5)
 assert.equal(riders.filter(o=>o.unarmedGuard).length,2)
 assert.equal(riders.filter(o=>!o.unarmedGuard&&o.sourceFloor===2).length,3)
 for(const o of riders){
  assert.ok(!names.has(o.name)&&o.reinforcement&&!o.security&&!o.client&&!o.seat)
  assert.ok(o.hp>=45&&o.hp<=60&&o.hp===o.maxHP)
  assert.ok(Math.abs(o.x)<=1.18&&o.z>=-25.7&&o.z<=-23.6)
  assert.ok(riders.every(k=>k===o||distance(o,k)>.8))
 }
})

test('Office staff share forty distinct barbs without a repeat at round boundaries',()=>{
 const draw=staffBanter()
 assert.equal(new Set(officeBarbs).size,40)
 let last
 for(let i=0;i<5;i++){
  const round=Array.from({length:40},draw)
  assert.notEqual(round[0],last)
  assert.deepEqual(new Set(round),new Set(officeBarbs))
  last=round.at(-1)
 }
})
