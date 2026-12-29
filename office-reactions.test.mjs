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
 const a=team.find(o=>o.responder),b=team.find(o=>o.name==='임 주임')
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
 const o=staff.find(o=>o.name==='박 과장'),p=nextTo(o)
 const tick=(start,end,see=clear)=>{
  for(let i=start;i<=end;i++)assert.equal(r.ambient(staff,p,i/10,see),null)
 }
 tick(0,60)
 tick(61,80,blocked)
 tick(81,100)
 tick(110,129)
 staff.splice(0,staff.length,...staffOn(2))
 const b=staff.find(o=>o.name==='공 팀장')
 p.pos.copy(nextTo(b).pos)
 tick(130,191)
 assert.equal(r.ambient(staff,p,19.3,clear),b)
 assert.ok(!b.count&&b.msg&&!b.riseAt)
 tick(194,213)
 assert.equal(r.ambient(staff,p,21.5,clear),b)
 assert.ok(b.msg&&b.count&&b.riseAt&&b.quietUntil>22.9)
})

test('No incidental attack while other employees are already brawling nearby',()=>{
 const team=staffOn(3),r=officeReactions()
 const o=team.find(o=>o.name==='박 과장'),p=nextTo(o)
 team[0].pos.copy(p.pos);team[0].count=1
 for(let t=0;t<40;t+=.05)assert.equal(r.ambient(team,p,t,clear),null)
 assert.equal(o.count,0)
})

test('A swing triggers silent shielding. One spoken warning follows the actual hit',()=>{
 const r=officeReactions(),staff=staffOn(3)
 const o=staff.find(o=>o.name==='이 사원'),p=nextTo(o)
 const target=staff.find(o=>o.responder)
 target.pos.copy(p.pos)
 assert.equal(r.noise(staff,p,1,clear,'스윙'),null)
 assert.equal(o.witness.style,'shield')
 assert.ok(staff.filter(k=>k.witness).length<=3)
 assert.ok(staff.every(k=>!k.msg&&!k.count&&!((k.responder||k.golf)&&k.witness)))
 const speaker=r.noise(staff,p,1.16,clear,'골프채',target)
 assert.equal(speaker,o)
 assert.match(o.msg,/채|스윙/)
 assert.equal(r.noise(staff,p,1.33,clear,'오른훅',target),null)
 assert.equal(staff.filter(k=>k.msg).length,1)
 const original=o.pos.clone()
 assert.equal(r.react(o,1.4,.05,()=>assert.fail('moved a seated witness')),true)
 assert.ok(o.pos.equals(original))
 // A provoked employee must rise, not finish a spectator animation.
 o.count=1;o.riseAt=1.07;o.quietUntil=2.87
 assert.equal(r.react(o,1.5,.05,()=>{}),false)
 assert.equal(o.witness,null)
 assert.equal(o.riseAt,1.07)
})

test('The manager incident delays gossip, does not overwrite the four warnings and cannot cross floors',()=>{
 const staff=staffOn(3),kim=staff[0],p=nextTo(kim),r=officeReactions()
 for(const o of staff)if(o.responder){o.msg='김 부장님!';o.quietUntil=4.2}
 assert.equal(r.noise(staff,p,2,clear,'오른훅',kim),null)
 assert.equal(r.noise(staff,p,2.3,clear,'왼훅',kim),null)
 assert.equal(r.ambient(staff,p,5.4,clear),null)
 const speaker=r.ambient(staff,p,5.6,clear)
 assert.match(speaker.msg,/부장/)
 assert.equal(speaker.witness.style,'whisper')
 assert.ok(!speaker.responder&&!speaker.golf)
 assert.ok(staff.filter(o=>o.responder).every(o=>o.msg==='김 부장님!'&&!o.witness))
 assert.equal(r.ambient(staff,p,11.6,clear),null)
 const fresh=officeReactions()
 fresh.noise(staff,p,12,clear,'오른훅',kim)
 staff.splice(0,staff.length,...staffOn(2))
 assert.equal(fresh.ambient(staff,p,16,clear),null)
 assert.ok(staff.every(o=>!o.msg))
})

test('A standing bystander turns and steps back through the collision callback, without starting a fight',()=>{
 const r=officeReactions(),o=staffOn(3).find(k=>k.name==='유 인턴')
 const p=nextTo(o),team=[o]
 const start=o.pos.clone()
 assert.equal(r.noise(team,p,0,clear,'던지기',null,{label:'의자'}),o)
 assert.match(o.msg,/의자/)
 assert.equal(o.witness.style,'backstep')
 const move=(actor,x,z)=>{actor.pos.x+=x;actor.pos.z+=z}
 for(let i=1;i<=100;i++)r.react(o,i/60,1/60,move)
 assert.ok(o.pos.distanceTo(p.pos)>start.distanceTo(p.pos)+.41)
 assert.ok(!o.count&&!o.riseAt&&!o.witness)
 assert.equal(o.root.rotation.y,0)
 r.noise(team,p,6,clear,'구르기')
 for(let i=1;i<=24;i++)r.react(o,6+i/60,1/60,()=>{})
 assert.equal(o.moving,false)
})

test('A hidden victim, exhausted actor, or active quiet time cannot trigger a witness line',()=>{
 const r=officeReactions(),team=staffOn(3),o=team[1],p=nextTo(o)
 const victim=team[2]
 assert.equal(r.noise(team,p,1,(_,b)=>b!==victim.pos,'낙하',victim),null)
 assert.ok(team.every(k=>!k.witness))
 for(const k of team)k.quietUntil=3
 assert.equal(r.noise(team,p,2,clear,'유리'),null)
 for(const k of team)k.hp=0
 assert.equal(r.noise(team,p,4,clear,'구르기'),null)
})
test('Any visible employee can call out first, back off and later initiate a fight without being struck',()=>{
 const r=officeReactions(),staff=staffOn(3)
 const o=staff.find(k=>k.name==='유 인턴'),p=nextTo(o)
 const step=(a,b)=>{for(let i=a;i<=b;i++)r.ambient(staff,p,i/10,clear)}
 step(0,65)
 assert.ok(o.msg&&o.time>0&&!o.count)
 p.moving=true;step(66,115)
 assert.ok(staff.every(k=>!k.count))
 p.moving=false;step(116,162)
 assert.equal(o.count,1)
 assert.ok(o.quietUntil>17.4)
 assert.equal(p.hp,100)
 assert.equal(staff.filter(k=>k.count).length,1)
})
