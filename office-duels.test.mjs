import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {duel} from './bosses.js'
import {rush} from './sprinter.js'
import {insult,roster} from './tenants.js'

const noop=()=>{}
const move=(o,x,z)=>{o.pos.x+=x;o.pos.z+=z}
const actor=record=>({...record,maxHP:record.hp,cd:0,count:1,pos:new Vector3(),root:{rotation:{y:0}}})
const leader=floor=>actor(roster(floor).find(o=>o.boss))
const later=[2,4,5,6,7,1]

test('Later bosses step off the line of an incoming strike and change sides after recovery',()=>{
 for(const floor of later){
  const o=leader(floor),p=actor({hp:180})
  p.swing={target:o,t:.145}
  const tick=now=>duel(o,p,1/60,now,.92,true,[o],noop,move,noop)
  tick(0)
  assert.ok(o.pos.x<0&&o.pos.z<0&&!o.swing,o.name)
  const first=o.pos.clone()
  o.openUntil=.8;o.cd=.76
  tick(.1)
  assert.deepEqual(o.pos,first)
  o.cd=0;tick(3)
  assert.ok(o.pos.x>first.x&&o.pos.z<first.z&&!o.swing)
 }
})

test('Below half health each later opponent changes combinations, still leaving a counter window',()=>{
 function combo(floor,tired){
  const o=leader(floor),p=actor({hp:180}),hits=[]
  if(tired)o.hp=Math.floor(o.hp/2)
  o.feintReady=Infinity
  let now=0
  do{
   duel(o,p,.02,now,.87,true,[o],noop,move,noop)
   assert.equal(o.swing.target,p)
   hits.push(o.swing.style||o.swing.type)
   if(!o.sequence){
    assert.ok(o.openUntil-now-o.swing.duration>.49)
    return hits
   }
   now+=o.cd;o.swing=null;o.cd=0
  }while(hits.length<5)
  assert.fail('No recovery for '+o.name)
 }
 for(const floor of later)assert.notDeepEqual(combo(floor,false),combo(floor,true))
 assert.deepEqual(combo(3,true),['발차기','니킥'])
})

test('Each hallway runner has a distinct close follow-up and loses it when the player escapes',()=>{
 const finishers=new Set()
 for(const floor of [2,4,5,6]){
  const o=actor(roster(floor).find(k=>k.sprinter)),p=actor({hp:180})
  const tick=t=>rush(o,p,t,1/60,true,move,noop,noop)
  p.pos.z=4.45
  let now=0,peak=0
  while(!o.swing&&now<1.35){
   const a=o.pos.clone()
   tick(now);now+=1/60
   peak=Math.max(peak,60*o.pos.distanceTo(a))
  }
  assert.ok(peak>9&&o.swing?.running)
  const end=o.followKick
  o.cd=0;o.swing=null;p.pos.copy(o.pos);p.pos.z+=.75
  tick(now+.46)
  finishers.add(o.swing.type)
  assert.ok(o.openUntil>now+.46+o.swing.duration)
  o.followKick=end;o.openUntil=0;o.cd=0;o.swing=null
  p.pos.z+=2;tick(now+.46)
  assert.ok(!o.followKick&&!o.swing)
 }
 assert.equal(finishers.size,4)
})

test('Confrontations open on a short personal barb, then use a different first hit reaction',()=>{
 assert.equal(leader(2).line,'너 왜 회식 때 도망갔냐?')
 assert.equal(leader(4).line,'박 대리님, 고졸이라면서요?')
 const lines=new Set()
 for(const floor of later){
  const o=leader(floor)
  for(const line of [o.line,insult(o)]){
   assert.ok(line.length<26&&!lines.has(line))
   lines.add(line)
  }
 }
})
