import test from 'node:test'
import assert from 'node:assert/strict'
import {contacts,matches} from './contacts.js'
import {scold} from './advice.js'

const crew=contacts().filter(o=>o.role==='clean')
test('The two attendants on 1F and 4F have separate names, stated ages, notes and voice identities',()=>{
 assert.equal(crew.length,2)
 assert.equal(new Set(crew.map(o=>o.name)).size,2)
 assert.equal(new Set(crew.map(o=>o.line)).size,2)
 assert.equal(new Set(crew.map(o=>o.voiceKey)).size,2)
 for(const o of crew){
  assert.ok(o.age>=60&&o.gender==='female')
  assert.match(o.displayName,/여사님 · \d+세$/)
  assert.ok(matches(o,-1,'청소')&&matches(o,-1,'할머니'))
 }
 const choi=crew.find(o=>o.floor===4)
 assert.ok(matches(choi,4,'최여사님')&&matches(choi,-1,'60세'))
 assert.equal(choi.displayName,'최 여사님 · 60세')
})
test('No talking over the last line, brief bursts of sprinting and kicking get different advice',()=>{
 const o={...crew[0]},p={hp:100}
 assert.ok(scold(o,p,0))
 assert.equal(o.msg,o.line)
 p.sprinting=true
 assert.ok(!scold(o,p,1.92))
 p.sprinting=false
 assert.ok(scold(o,p,2.42))
 const run=o.msg
 assert.match(run,/뛰|빨|스케이트|빠른/)
 p.swing={leg:true}
 assert.ok(scold(o,p,5));assert.notEqual(o.msg,run)
 p.swing=null;p.club=true
 assert.ok(scold(o,p,8));assert.match(o.msg,/골프|천장/)
 p.club=false
 assert.ok(scold(o,p,11,true));assert.match(o.msg,/들|내려/)
 const lines=new Set()
 for(let i=0;i<8;i++){
  assert.ok(scold(o,p,15+i*3.6))
  lines.add(o.msg)
 }
 assert.equal(lines.size,8)
})
