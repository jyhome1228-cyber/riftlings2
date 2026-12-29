import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {officeReactions} from './office-reactions.js'
import {roster} from './tenants.js'
import {registerDesk} from './desk-items.js'
import {riseFromDesk} from './scene-story.js'

const clear=()=>true,blocked=()=>false
function staffOn(floor){
 return roster(floor).map((r,i)=>({
  ...r,i:i+1,record:r,seatBlend:r.seat?1:0,count:0,
  pos:new Vector3(r.x,0,r.z),homePos:new Vector3(),root:new Group()
 }))
}
function monitor(owner){
 const it={kind:'monitor',node:{position:new Vector3(owner.x,1.114,owner.z-1.15)},broken:true}
 registerDesk(it)
 return it
}
const nextTo=o=>({hp:100,pos:o.pos.clone().add(new Vector3(-1,0,.51))})

test('A moved monitor still provokes its own employee, once per break',()=>{
 const team=staffOn(3),o=team.find(o=>o.name==='이 사원')
 const it=monitor(o),r=officeReactions()
 it.node.position.copy(team[2].pos)
 const hp=o.hp
 assert.equal(r.broken(it,team,10),o)
 assert.equal(o.count,1);assert.equal(o.hp,hp)
 assert.ok(o.msg&&o.time>1&&o.quietUntil>11&&o.nextThrow>o.quietUntil)
 assert.ok(team.every(k=>o===k||!k.count))
 for(let i=0;i<77;i++)riseFromDesk(o,1/60)
 assert.ok(!o.seatBlend&&o.record.stood&&o.quietUntil>10+77/60)
 assert.equal(o.pos.x,o.seat.exitX)
 o.count=0
 assert.equal(r.broken(it,team,13),null)
 it.broken=false
 r.ambient(team,nextTo(o),14,clear)
 it.broken=true
 assert.equal(r.broken(it,team,15),o)
 assert.equal(o.riseAt,0)
})

test('A reserved responder can defend their own desk, while others only complain',()=>{
 const team=staffOn(3),r=officeReactions()
 const a=team.find(o=>o.responder),b=team.find(o=>o.name==='윤 사원')
 r.broken(monitor(a),team,0)
 assert.ok(a.riseAt&&a.count)
 r.broken(monitor(b),team,1)
 assert.ok(b.msg&&b.time&&!b.count&&!b.riseAt)
 const msg=a.msg
 assert.equal(r.broken(monitor(a),team,1),null)
 assert.equal(a.msg,msg)
 assert.ok(!team.find(o=>o.golf).msg)
})

test('Noise is verbal, nearby, screened by walls and rate limited',()=>{
 const team=staffOn(3),r=officeReactions()
 const o=team.find(o=>o.name==='이 사원'),p=nextTo(o)
 assert.equal(r.noise(team,p,1,blocked),null)
 assert.equal(r.noise(team,p,2,clear),o)
 assert.ok(o.msg&&!o.count&&!o.riseAt)
 assert.equal(r.noise(team,p,3,clear),null)
 assert.ok(team.every(k=>!k.count&&!k.riseAt&&(!(k.responder||k.golf)||!k.msg)))
 assert.equal(r.noise(team,{hp:100,pos:new Vector3(100,0,100)},20,clear),null)
})

test('Linger timer restarts on loss of sight and on a floor change',()=>{
 const staff=staffOn(3),r=officeReactions()
 const o=staff.find(o=>o.name==='정 차장'),p=nextTo(o)
 const tick=(start,end,see=clear)=>{
  for(let i=start;i<=end;i++)assert.equal(r.ambient(staff,p,i/10,see),null)
 }
 tick(0,140)
 tick(141,160,blocked)
 tick(161,191)
 tick(240,267)
 staff.splice(0,staff.length,...staffOn(2))
 const b=staff.find(o=>o.name==='공 팀장')
 p.pos.copy(nextTo(b).pos)
 tick(268,418)
 assert.equal(r.ambient(staff,p,42.2,clear),b)
 assert.ok(b.msg&&b.count&&b.riseAt&&b.quietUntil>43.4)
})

test('No incidental attack while other employees are already brawling nearby',()=>{
 const team=staffOn(3),r=officeReactions()
 const o=team.find(o=>o.name==='정 차장'),p=nextTo(o)
 team[0].pos.copy(p.pos);team[0].count=1
 for(let t=0;t<40;t+=.05)assert.equal(r.ambient(team,p,t,clear),null)
 assert.equal(o.count,0)
})
