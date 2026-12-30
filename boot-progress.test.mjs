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
