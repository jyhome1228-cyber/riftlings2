import test from 'node:test'
import assert from 'node:assert/strict'
import {opening,exchange} from './scene-story.js'
import {conversation} from './dialogue.js'

test('Three lines at the window use the right speaker and never damage Park',t=>{
 const doc=globalThis.document,win=globalThis.window,nodes={}
 t.after(()=>{globalThis.document=doc;globalThis.window=win})
 globalThis.document={getElementById:id=>nodes[id]??={style:{},dataset:{}}}
 globalThis.window={}
 const a=opening(),p={i:0,name:'박 대리',hp:180},kim={i:1,name:'김 부장'},chat=conversation()
 assert.equal(a.step(.73,false),'notify')
 assert.equal(a.step(8,false),undefined)
 assert.equal(a.step(.01,true),'approach')
 let now=0
 const lines=[]
 while(a.waiting){
  chat.update(now,a,p,kim,[kim],()=>1,()=>true,false,3)
  lines.push([nodes.speaker.textContent,nodes.words.textContent])
  now+=a.line.duration
  a.step(a.line.duration,true)
 }
 assert.deepEqual(lines,[['김 부장','박 대리, 맨 처음 걸로 다시 해.'],['박 대리','아… 처음 거로요…? 언제까지요?'],['김 부장','월요일…']])
 assert.equal(a.phase,'counter')
 assert.equal(p.hp,180)
 assert.ok(!a.locked&&a.fight()&&!a.fight())
})
for(const skipAt of [-1,0,1,2])test('Skip at line '+skipAt+' preserves the walk and unlocks one fight',()=>{
 const a=opening()
 assert.ok(!a.skip())
 a.notify()
 if(skipAt===-1)assert.ok(a.skip())
 assert.equal(a.step(3,false),undefined)
 assert.equal(a.step(.01,true),'approach')
 if(skipAt>=0){
  for(let i=0;i<skipAt;i++)a.step(exchange[i].duration,true)
  assert.ok(a.skip())
 }
 assert.equal(a.line,null)
 assert.ok(!a.skip())
 assert.equal(a.step(.01,true),'ready')
 assert.equal(a.phase,'counter')
 assert.ok(a.fight()&&!a.skip())
})

test('Skipping the phone waits for Kim to move into reach, with a bounded fallback',()=>{
 for(const inReach of [true,false]){
  const a=opening()
  a.notify();a.skip()
  assert.equal(a.step(.1,true,false),'approach')
  assert.equal(a.step(.1,true,false),undefined)
  assert.equal(a.step(inReach?.1:.39,true,inReach),'ready')
  assert.equal(a.phase,'counter')
 }
})
