import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bootProgress} from './boot-progress.js'

test('boot: coalesce tiny tasks and paint graphics stages before enabling start',()=>{
 const meter={value:0},output={},label={},queue=[]
 const root={querySelector:k=>k==='progress'?meter:k==='output'?output:label}
 let ready=false
 function* steps(){
  yield [15,'graphics']
  yield [30,'props',true]
  yield [96,'frame',true]
  yield [100,'ready',true]
  ready=true
 }
 bootProgress(steps(),root,f=>queue.push(f),()=>1)
 for(const mark of [30,96,100]){
  assert.equal(ready,false)
  assert.equal(meter.value,mark)
  assert.equal(output.textContent,mark+'%')
  queue.shift()()
 }
 assert.equal(ready,true)
 assert.equal(queue.length,0)
})

for(const skip of [false,true])test('Arrival card only plays with the full introduction, skip='+skip,async t=>{
 const {titles}=await import('./opening-screen.js')
 const button={},place={hidden:true},classList={add(){},remove(){}}
 let started=0,unlocked=0
 t.mock.timers.enable({apis:['setTimeout']})
 const before={window:globalThis.window,document:globalThis.document}
 t.after(()=>{for(const [key,value] of Object.entries(before)){
  if(value===undefined)delete globalThis[key]
  else globalThis[key]=value
 }})
 globalThis.window={matchMedia:()=>({matches:true}),addEventListener(){},removeEventListener(){}}
 globalThis.document={body:{classList},getElementById:()=>place}
 titles({querySelector:q=>q==='button'?button:{},classList,remove(){}},()=>unlocked++,()=>started++)
 button.onclick()
 if(skip)button.onclick()
 else for(const ms of [1350,2440,2580])t.mock.timers.tick(ms)
 t.mock.timers.tick(0)
 assert.equal(place.hidden,skip)
 assert.equal(started,Number(skip))
 t.mock.timers.tick(2240)
 assert.ok(place.hidden)
 assert.equal(started,1)
 assert.equal(unlocked,1)
})
