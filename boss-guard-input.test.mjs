import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

test('All six later bosses can absorb a real hook, return one strike and be parried in turn',()=>{
 const {state,step,headForLift,ride,until,hit,byId,key,up}=session(false)
 headForLift()
 for(const n of [2,4,5,6,7,1]){
  if(state().current!==3){
   state().p.pos.set(0,0,-24.7)
   until(s=>s.floors.choosing)
  }
  ride(n)
  // Isolate the two fighters in each floor's centre aisle. Their equipment,
  // contact poses, damage resolution, guard timing and AI are all live.
  const {p,npcs,lookDownAisle,lobby,guards}=state()
  const boss=npcs.find(x=>x.boss)
  const z=n===1?-35:-.4
  p.pos.set(0,0,z-1.1)
  boss.pos.set(0,0,z)
  lookDownAisle(Math.PI)
  if(boss.security)lobby.alert(boss,guards,p,()=>true)
  else boss.count=1
  boss.nextThrow=Infinity
  boss.cd=.16
  assert.ok(!boss.answerAt&&!boss.coverUntil)
  const hp=p.hp
  hit()
  until(()=>boss.hp<boss.maxHP,14)
  assert.equal(boss.hp,boss.maxHP-1,boss.name)
  assert.ok(boss.guardedHit&&boss.guardImpact>0&&boss.answerAt)
  assert.match(byId('hit').textContent,/상대 가드/)
  until(()=>boss.swing?.counter,20)
  const {swing}=boss
  assert.ok(swing.target===p)
  if(n===1)key('KeyQ')
  until(()=>swing.done,15)
  if(n===1){
   assert.equal(p.hp,hp)
   assert.match(byId('hit').textContent,/정확한 가드/)
   hit()
   assert.ok(p.swing?.counter&&p.swing.target===boss)
   up('KeyQ')
   until(()=>p.swing?.done,15)
   assert.equal(boss.hp,boss.maxHP-33)
  }else{
   assert.equal(p.hp,hp-swing.power,boss.name)
   assert.match(byId('hit').textContent,/상대 반격/)
   step(15)
   assert.equal(p.hp,hp-swing.power,boss.name)
  }
 }
})
