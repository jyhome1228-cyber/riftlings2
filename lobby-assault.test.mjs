import test from 'node:test'
import assert from 'node:assert/strict'
import {receptionAlarm,breachSound} from './lobby-assault.js'
test('The APC responds once, in a fight by reception, not on arrival or re-entry',()=>{
 const alarm=receptionAlarm(),at={x:3,z:-31}
 for(let i=0;i<100;i++)assert.ok(!alarm.advance(.031,i*.031,at,false))
 for(const z of [-25,-41,-82])for(let i=0;i<90;i++)assert.ok(!alarm.advance(.033,i*.033,{x:2,z},true))
 alarm.engage(5)
 for(let i=0;i<45;i++)assert.ok(!alarm.advance(.034,5+i*.034,at,false))
 alarm.leave()
 assert.ok(!alarm.advance(.3,7,at,false))
 alarm.engage(8)
 assert.ok(!alarm.advance(1.76,9.76,at,false))
 assert.ok(alarm.advance(.09,9.85,at,false))
 alarm.leave()
 assert.ok(!alarm.advance(6,44,at,true))
})
test('Impact and approach are finite self-ending signals and respect suspended sound',()=>{
 let count=0
 const ctx={state:'suspended',sampleRate:24000,createBuffer:(c,len)=>({getChannelData:()=>new Float32Array(len)}),
  createBufferSource:()=>({connect(){},start(){count++;assert.ok(this.buffer)},disconnect(){}})}
 breachSound(ctx,true);assert.equal(count,0)
 ctx.state='running'
 breachSound(ctx,false);breachSound(ctx,true)
 assert.equal(count,2)
})
