import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeBabble} from './babble.js'

function recorder(){
 const sources=[]
 const ctx={state:'running',currentTime:1,
  createBuffer(channels,length,hz){
   const data=Array.from({length:channels},()=>new Float32Array(length))
   return {duration:length/hz,getChannelData:i=>data[i]}
  },
  createBufferSource(){
   const src={start(){sources.push(this)},stop(t){this.stopped=t},
    connect(dest){this.output=dest},disconnect(){this.output=null}}
   return src
  },
  createGain(){return {connect(){},disconnect(){},gain:{
   setValueAtTime(){},linearRampToValueAtTime(target,t){this.fade=[target,t]}
  }}}
 }
 return {ctx,sources,...makeBabble(ctx)}
}

test('Speech is bounded, stereo and specific to the speaker and punctuation',()=>{
 const {say,sources}=recorder()
 const text='박 대리, 오늘 야근 가능하지'
 const a=say('김 부장',text+'?')
 const b=say('윤 사원',text+'?')
 assert.ok(a>b&&b>0)
 say('김 부장',text+'.')
 const [boss,clerk,statement]=sources.map(s=>s.buffer.getChannelData(0))
 assert.notDeepEqual(boss.subarray(0,500),clerk.subarray(0,500))
 assert.notDeepEqual(boss,statement)
 assert.notDeepEqual(boss,sources[0].buffer.getChannelData(1))
 assert.ok(say('보안 3팀','아'.repeat(1000))<2.8)
 for(const {buffer} of sources)for(let c=0;c<2;c++){
  const data=buffer.getChannelData(c)
  assert.ok(data.every(v=>Math.abs(v)<.64)&&data.some(v=>Math.abs(v)>.07))
  assert.equal(data.at(-1),0)
 }
})

test('Speech can be interrupted, reused and disabled without an active browser',()=>{
 const {ctx,say,stop,sources}=recorder()
 assert.equal(makeBabble(null).say('한 대리','안녕'),0)
 assert.equal(say('한 대리','…'),0)
 say('한 대리','점심값 보내셨죠?',.4)
 say('한 대리','점심값 보내셨죠?')
 assert.equal(sources[0].buffer,sources[1].buffer)
 assert.equal(sources[0].output.gain.value,.4)
 assert.deepEqual(sources[0].output.gain.fade,[0,1.014])
 sources[0].onended()
 stop();stop()
 assert.equal(sources[1].stopped,1.016)
 ctx.state='closed'
 assert.equal(say('한 대리','안녕'),0)
})

import {contacts} from './contacts.js'
test('Every contact renders a non-silent, finite voice. Three Kims differ even with identical text',()=>{
 const {say,sources}=recorder()
 for(const o of contacts()){
  assert.ok(say(o.voiceKey||o.name,o.line)>0)
  const samples=sources.at(-1).buffer.getChannelData(0)
  assert.ok(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<1))
  assert.ok(samples.some(x=>Math.abs(x)>.04))
 }
 const same=contacts().filter(o=>o.name==='김 대리').map(o=>{
  say(o.voiceKey,'박 대리님?')
  return sources.at(-1).buffer.getChannelData(0).slice(200,500)
 })
 assert.equal(same.length,3)
 assert.notDeepEqual(same[0],same[1])
 assert.notDeepEqual(same[1],same[2])
 assert.notDeepEqual(same[0],same[2])
})
