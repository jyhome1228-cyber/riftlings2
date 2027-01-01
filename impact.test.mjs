import {test} from 'node:test'
import assert from 'node:assert/strict'
import {strikeFeedback} from './impact.js'
import {thud} from './impulse.js'

function recorder(){
 const sources=[]
 const ctx={state:'running',currentTime:0,sampleRate:48000,
  createBuffer(channels,n,rate){
   const data=Array.from({length:channels},()=>new Float32Array(n))
   return {getChannelData:i=>data[i],duration:n/rate}
  },
  createBufferSource(){
   return {playbackRate:{},start(){sources.push(this)},
    connect(gain){this.out=gain},disconnect(){this.out=null}}
  },
  createGain(){
   return {gain:{},connect(){},disconnect(){this.done=true}}
  }
 }
 return {ctx,sources}
}

test('Contact holds distinguish a deflection, a hook, a clean finisher and a heavy strike without changing any game state',()=>{
 const options=Object.freeze({blocked:true,finisher:true,running:true})
 const guard=strikeFeedback(null,'왼훅',options)
 const punch=strikeFeedback(null,'오른훅')
 const left=strikeFeedback(null,'왼훅')
 const combo=strikeFeedback(null,'왼훅',{finisher:true})
 const slam=strikeFeedback(null,'골프채',{style:'overhead'})
 assert.equal(guard.kind,'guard')
 assert.equal(slam.kind,'slam')
 for(const property of ['weight','stop']){
  const values=[guard,punch,left,combo,slam].map(x=>x[property])
  assert.ok(values.every((x,i)=>x>0&&(!i||x>values[i-1])))
 }
 assert.ok(strikeFeedback(null,'오른훅',{running:true}).weight>punch.weight)
 assert.ok(strikeFeedback(null,'골프채',{style:'overhead',running:true,finisher:true}).stop<=.09)
})

test('A three-target sweep plays one transient. Repeat blows reuse buffers with distinct playback speeds',()=>{
 const {ctx,sources}=recorder()
 for(let n=0;n<3;n++)strikeFeedback(ctx,'골프채',{style:'sweep'})
 assert.equal(sources.length,1)
 ctx.currentTime+=.6
 strikeFeedback(ctx,'골프채',{style:'outward'})
 assert.equal(sources.length,2)
 assert.equal(sources[0].buffer,sources[1].buffer)
 assert.notEqual(sources[0].playbackRate.value,sources[1].playbackRate.value)
 const gain=sources[0].out
 sources[0].onended()
 assert.equal(sources[0].out,null)
 assert.ok(gain.done)
 ctx.state='suspended'
 const {kind}=strikeFeedback(ctx,'발차기')
 assert.equal(kind,'kick')
 assert.equal(sources.length,2)
})

test('Strike transients are stereo, bounded, fade out and leave no constant or clipped signal',()=>{
 const {ctx,sources}=recorder()
 for(const type of ['오른훅','왼훅','구르기','니킥','발차기','날아차기','뒤돌려차기','되돌려차기','골프채','던지기','벽','유리']){
  ctx.currentTime+=1
  strikeFeedback(ctx,type)
 }
 const [right,left]=sources
 assert.notDeepEqual(right.buffer.getChannelData(0),left.buffer.getChannelData(0))
 for(const src of sources){
  assert.ok(src.out.gain.value>0&&src.out.gain.value<1)
  const l=src.buffer.getChannelData(0),r=src.buffer.getChannelData(1)
  assert.notDeepEqual(l,r)
  for(const signal of [l,r]){
   assert.ok(signal.every(s=>Math.abs(s)<.81))
   assert.ok(signal.slice(0,480).some(s=>Math.abs(s)>.28))
   assert.ok(Math.abs(signal[0])===0&&Math.abs(signal.at(-1))===0)
  }
 }
 thud(ctx,'swish',.52)
 const swish=sources.at(-1)
 assert.ok(swish.buffer.duration<.2)
 assert.ok(swish.buffer.getChannelData(0).every(x=>Math.abs(x)<1))
})

test('A diving impact has an independent low resonance, heavier contact pause and a guard override',()=>{
 const {ctx,sources}=recorder()
 const kick=strikeFeedback(ctx,'발차기')
 ctx.currentTime=.5
 const dive=strikeFeedback(ctx,'발차기',{running:true,dive:true})
 assert.notEqual(sources[0].buffer,sources[1].buffer)
 assert.equal(dive.kind,'dive')
 assert.ok(dive.weight>kick.weight&&dive.stop>kick.stop&&dive.stop<.11)
 assert.equal(strikeFeedback(null,'발차기',{blocked:true,dive:true}).kind,'guard')
})

test('Airborne and sprinting dropkicks share one hit stop, separate from one-foot strikes',()=>{
 const air=strikeFeedback(null,'날아차기',{dive:true})
 const sprint=strikeFeedback(null,'발차기',{dive:true,running:true})
 assert.equal(air.kind,'dive')
 assert.deepEqual(air,sprint)
 assert.ok(air.stop>strikeFeedback(null,'날아차기').stop)
 assert.ok(air.stop>strikeFeedback(null,'뒤돌려차기').stop)
})

test('Linked punches use distinct baked transients, with guard and rear contact taking precedence',()=>{
 const {ctx,sources}=recorder(),buffers=new Set()
 for(const [type,style,kind] of [['오른훅','','hook'],['왼훅','어퍼컷','upper'],['오른훅','오버핸드','over'],['왼훅','스트레이트','direct']]){
  ctx.currentTime+=.5
  const feel=strikeFeedback(ctx,type,{style})
  assert.equal(feel.kind,kind)
  assert.ok(feel.stop<.09&&feel.weight>=.6)
  assert.equal(strikeFeedback(null,type,{style,blocked:true}).kind,'guard')
  assert.equal(strikeFeedback(null,'뒤통수',{style}).kind,'palm')
  const src=sources.at(-1)
  buffers.add(src.buffer)
  for(let i=0;i<2;i++)assert.ok(src.buffer.getChannelData(i).every(x=>Math.abs(x)<.81))
 }
 assert.equal(buffers.size,4)
})

test('The second impact on a desk has a separate wood transient with a falling debris tail',()=>{
 const {ctx,sources}=recorder()
 const surface=strikeFeedback(ctx,'책상',{finisher:true})
 ctx.currentTime+=.19
 const collision=strikeFeedback(ctx,'책상',{collision:true,finisher:true})
 assert.equal(surface.kind,'desk')
 assert.equal(collision.kind,'crash')
 assert.ok(collision.weight>surface.weight&&collision.stop<=.088)
 assert.equal(sources.length,2)
 const audio=sources.at(-1).buffer
 assert.notEqual(audio,sources[0].buffer)
 for(let n=0;n<2;n++){
  const channel=audio.getChannelData(n)
  assert.ok(channel.every(v=>Math.abs(v)<.81))
  assert.ok(channel.slice(5300,5880).some(v=>Math.abs(v)>.055))
  assert.ok(channel.slice(-24).every(v=>Math.abs(v)<.002))
 }
})

test('A wall stops harder and rings lower than a shattered pane, with headroom for the glass shards',()=>{
 const {ctx,sources}=recorder()
 const hit={collision:true,finisher:true}
 const wall=strikeFeedback(ctx,'벽',hit)
 ctx.currentTime+=.6
 const glass=strikeFeedback(ctx,'유리',hit)
 assert.equal(wall.kind,'wall')
 assert.equal(glass.kind,'glass')
 assert.ok(wall.weight>glass.weight&&wall.stop>glass.stop&&wall.stop<=.088)
 const [hard,pane]=sources
 assert.ok(hard.out.gain.value>pane.out.gain.value)
 // Compare relative high-frequency content after the first 20 ms.
 function brightness(src){
  const d=src.buffer.getChannelData(0)
  let power=0,change=0
  for(let i=480;i<3600;i++){
   power+=d[i]**2
   change+=(d[i]-d[i-1])**2
  }
  return change/power
 }
 assert.ok(brightness(pane)>brightness(hard)*2)
})

test('Chair frame and display casing have different transients, each separate from furniture failure',()=>{
 const {ctx,sources}=recorder()
 const hit=projectile=>{
  ctx.currentTime+=.25
  return strikeFeedback(ctx,'던지기',{bulky:true,projectile})
 }
 const chair=hit('chair'),monitor=hit('monitor'),laptop=hit('laptop')
 assert.equal(laptop.kind,'kick')
 assert.ok(chair.stop>monitor.stop&&monitor.stop>laptop.stop)
 assert.ok(chair.weight>monitor.weight&&monitor.weight>laptop.weight)
 assert.equal(strikeFeedback(null,'던지기',{projectile:'monitor',blocked:true}).kind,'guard')
 ctx.currentTime+=.19
 const desk=strikeFeedback(ctx,'책상',{drive:'monitor',collision:true})
 assert.ok(desk.stop>monitor.stop)
 assert.equal(new Set(sources.map(s=>s.buffer)).size,4)
 for(const src of sources){
  const data=src.buffer.getChannelData(0)
  assert.ok(data.every(v=>Math.abs(v)<.81))
  assert.ok(data.slice(0,400).some(v=>Math.abs(v)>.33))
  assert.ok(Math.abs(data[0])===0&&Math.abs(data.at(-1))===0)
 }
})

test('Running blows and their secondary impacts have distinct transients. Guards keep the light tap',()=>{
 const {ctx,sources}=recorder()
 for(const [type,rush,options] of [
  ['오른훅','sprintPunch',{style:'스트레이트',running:true}],
  ['발차기','dropkick',{dive:true,running:true}],
  ['책상','sprintPunch',{collision:true,drive:'sprintPunch'}],
  ['유리','dropkick',{collision:true,drive:'dropkick'}]
 ]){
  const base=strikeFeedback(null,type,options),heavy=strikeFeedback(ctx,type,{...options,rush})
  assert.equal(heavy.kind,base.kind)
  assert.ok(heavy.stop>base.stop&&heavy.stop<=.11)
  assert.deepEqual(strikeFeedback(null,type,{...options,rush,blocked:true}),strikeFeedback(null,type,{blocked:true}))
  const buffer=sources.at(-1).buffer
  for(const i of [0,1]){
   const channel=buffer.getChannelData(i)
   assert.ok(channel.every(s=>Math.abs(s)<.81))
   assert.ok(channel.some(s=>Math.abs(s)>.3))
   assert.ok(!channel[0]&&!channel.at(-1))
  }
  ctx.currentTime+=.5
 }
 assert.equal(new Set(sources.map(src=>src.buffer)).size,4)
})
