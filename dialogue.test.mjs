import {test} from 'node:test'
import assert from 'node:assert/strict'
import {conversation} from './dialogue.js'
import {pedestrians} from './home-walk.js'

function captions(t){
 const doc=globalThis.document,win=globalThis.window,nodes={}
 t.after(()=>{globalThis.document=doc;globalThis.window=win})
 const byId=id=>nodes[id]??={style:{},dataset:{}}
 globalThis.document={getElementById:byId}
 globalThis.window={}
 const chat=conversation()
 function tick(now,people,floor=1,phase='brawl'){
  chat.update(now,{phase},{hp:100},null,people,()=>1,()=>true,false,floor)
 }
 return {chat,nodes,tick}
}

test('Skipping the counter at the window keeps only the 3F tutorial quiet',t=>{
 const {chat,nodes,tick}=captions(t)
 const visitor={i:1,name:'고객',hp:80,msg:'잠시만요.',time:2}
 tick(1,[visitor],3,'counter')
 assert.equal(chat.current,null)
 tick(2,[visitor],1,'counter')
 assert.equal(nodes.words.textContent,visitor.msg)
 assert.equal(nodes.speaker.textContent,visitor.name)
})

test('Responding immediately replaces the greeting on all six street encounters',t=>{
 const {chat,nodes,tick}=captions(t)
 for(const [i,person] of pedestrians().entries()){
  const now=10*i
  Object.assign(person,{i:i+1,msg:person.line,time:2.95})
  tick(now,[person])
  assert.equal(nodes.words.textContent,person.line)
  Object.assign(person,{answered:true,msg:person.answer,time:2.42})
  tick(now+.12,[person])
  assert.equal(chat.current.who,person)
  assert.equal(nodes.words.textContent,person.answer)
  const end=chat.current.end
  tick(now+.2,[person])
  assert.equal(chat.current.end,end)
 }
})

test('A pedestrian reply cannot replace a fresh grab warning',t=>{
 const {chat,tick}=captions(t)
 const attacker={i:1,name:'직원',hp:80,grabbing:true,msg:'이리 와!',time:2}
 const [person]=pedestrians()
 tick(0,[attacker])
 Object.assign(person,{i:2,msg:person.answer,answered:true,time:2.42})
 tick(.1,[attacker,person])
 assert.equal(chat.current.who,attacker)
})
