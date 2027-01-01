import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {duel} from './bosses.js'
import {bossDefense} from './boss-guard.js'
import {roster} from './tenants.js'

const later=[2,4,5,6,7,1]
const noop=()=>{}
function fight(floor,type='오른훅'){
 const record=roster(floor).find(k=>k.boss)
 const o={...record,count:1,block:0,cd:0,maxHP:record.hp,root:{rotation:{y:0}},pos:new Vector3()}
 const p={hp:180,pos:new Vector3(0,0,1),swing:{type,target:o,t:.1}}
 const tick=(now,visible=true,d=1)=>duel(o,p,1/60,now,d,visible,[o],noop,noop,noop)
 const contact=(time,bypass=false)=>bossDefense(o,p,type,time,bypass)
 return {o,p,tick,contact}
}

test('Only later bosses read a punch or kick, visibly raise guard and commit to one punishable reply',()=>{
 const delays=new Set()
 for(const type of ['오른훅','발차기']){
  const kim=fight(3,type)
  kim.tick(1)
  assert.ok(!kim.o.coverUntil&&!kim.o.swing.counter)
  for(const floor of later){
   const {o,p,tick,contact}=fight(floor,type)
   tick(1)
   assert.ok(o.coverUntil>1.3&&!o.swing,o.name)
   o.block=.94
   assert.ok(contact(1.1))
   const start=o.answerAt
   delays.add(start)
   assert.ok(contact(1.16))
   assert.equal(o.answerAt,start)
   p.swing=null
   tick(start-.03)
   assert.ok(!o.swing)
   tick(start+.01)
   assert.ok(o.swing.counter&&o.swing.target===p)
   assert.equal(o.swing.leg,[6,7].includes(floor))
   if(floor===4)assert.equal(o.swing.side,1)
   assert.ok(!o.answerAt&&o.openUntil>start+o.swing.duration+.5)
  }
 }
 assert.equal(delays.size,6)
})

test('A late guard, a rear attack, a counter, a heavy finisher or an interruption defeats cover',()=>{
 for(const change of ['late','behind','counter','dive','sweeping','open','interrupted']){
  const {o,p,tick,contact}=fight(2)
  tick(1);o.block=.95
  if(change==='late')o.block=.23
  else if(change==='behind')p.pos.z=-1
  else if(change==='open')o.openUntil=2
  else if(change==='interrupted')assert.ok(contact(1.08))
  else p.swing[change]=true
  assert.equal(contact(1.14,change==='interrupted'),false,change)
  assert.ok(!o.answerAt&&!o.coverUntil)
 }
})

test('Evading, breaking sight or letting the guard expire gives no free riposte',()=>{
 for(const change of ['away','out','miss']){
  const {o,p,tick,contact}=fight(5)
  p.swing=null
  tick(1,true,2)
  tick(1.31,true,1.28)
  assert.ok(o.coverUntil>1.31)
  if(change==='miss'){
   tick(o.coverUntil+.002)
   assert.ok(!o.swing?.counter&&!o.answerAt)
   continue
  }
  p.swing={target:o,type:'오른훅'}
  o.block=.8
  assert.ok(contact(1.43))
  tick(o.answerAt+.03,change!=='out',change==='away'?2.1:1)
  assert.ok(!o.swing?.counter&&!o.answerAt)
 }
})
