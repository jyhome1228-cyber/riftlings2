import test from 'node:test'
import assert from 'node:assert/strict'
import {streetScore} from './street-score.js'

function fixture(t,failOnce=false){
 const listeners=[],sources=[]
 let loads=0
 const page={hidden:false,addEventListener(name,fn){if(name==='visibilitychange')listeners.push(fn)}}
 const env={location:{href:'https://example.invalid/index.html'},document:page,
  fetch:async url=>{
   assert.equal(url.pathname,'/seoul.mp3')
   return {ok:++loads>1||!failOnce,arrayBuffer:async()=>new ArrayBuffer(1)}
  }}
 for(const [key,val] of Object.entries(env)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  Object.defineProperty(globalThis,key,{value:val,configurable:true})
 }
 const param=()=>({value:1,events:[],cancelScheduledValues(){},setTargetAtTime(v,at,tau){
  this.value=v;this.events.push({v,at,tau})
 }})
 const node=()=>({context:ctx,connect(n){this.next=n}})
 const ctx={currentTime:0,destination:{},
  createBuffer(ch,n){const a=new Float32Array(n);return {getChannelData:()=>a}},
  createBufferSource(){return {...node(),start(){sources.push(this)}}},
  createGain:()=>({...node(),gain:param()}),
  createStereoPanner:()=>({...node(),pan:param()}),
  createBiquadFilter:()=>({...node(),Q:param(),frequency:param()}),
  decodeAudioData:async()=>({})
 }
 const score=streetScore()
 const flush=()=>new Promise(resolve=>setImmediate(resolve))
 return {ctx,score,sources,page,listeners,flush,loads:()=>loads}
}

const bay=(x,z,offsetZ=0)=>({anchor:{position:{x,z},parent:{position:{x:0,z:offsetZ}}},exterior:true,broken:true})

test('Only open exterior panes unseal the room; walking away and entering the lift restore the indoor mix',async t=>{
 const {ctx,score,sources,flush}=fixture(t)
 const panes=[{...bay(-1,7.97),door:true},{...bay(-2,7.97),exterior:false},{...bay(1,7.97),broken:false,damage:.6}]
 const listener={x:0,z:7}
 score.update(panes,listener,0,3)
 score.start(ctx);await flush()
 const filter=sources[0].next,street=filter.next.gain,pan=filter.next.next.pan,music=sources[1].next.gain
 const sealed=music.value,quiet=street.value,closed=filter.frequency.value
 score.update(panes,listener,0,3)
 assert.equal(music.value,sealed)
 panes[2].broken=true
 score.update(panes,listener,0,3)
 const open=music.value
 assert.ok(open>sealed*1.95&&street.value>quiet*10&&filter.frequency.value>closed*8)
 assert.ok(pan.value>.2)
 const count=music.events.length
 for(let i=0;i<180;i++)score.update(panes,listener,0,3)
 assert.equal(music.events.length,count)
 score.update(panes,listener,Math.PI,3)
 assert.ok(pan.value<-.2)
 assert.equal(music.value,open)
 score.update(panes,{x:0,z:2},0,3)
 assert.ok(music.value>sealed&&music.value<open)
 score.update(panes,listener,0,3,true)
 assert.equal(music.value,sealed)
 assert.equal(street.value,quiet)
 assert.equal(filter.frequency.value,closed)
 assert.equal(pan.value,0)
 assert.ok(music.events.every(e=>e.tau>0))
})

test('Hall and translated lobby windows face the player; clustered breaks and outdoor level stay bounded',async t=>{
 const {ctx,score,sources,flush}=fixture(t)
 score.start(ctx)
 const lobby=[bay(0,-31.515,-10)],near={x:0,z:-40.5}
 score.update(lobby,near,0,1)
 await flush()
 const music=sources[1].next.gain,pan=sources[0].next.next.next.pan
 assert.ok(music.value>.51)
 score.update(lobby,near,0,3)
 assert.equal(music.value,.245)
 const hall=[bay(-6.93,-20.5),bay(-6.93,-21.7)]
 score.update(hall,{x:-6,z:-20.5},0,4)
 assert.ok(music.value<=.536&&pan.value<-.2)
 score.update(hall,{x:0,z:-50},0,1,false,true)
 assert.ok(music.value>.53&&music.value<=.536)
 assert.equal(pan.value,0)
 assert.equal(sources.length,2)
})

test('Mute, tab visibility and impact ducking stay independent from movement and retries never double the city loop',async t=>{
 const {ctx,score,sources,listeners,page,loads,flush}=fixture(t,true)
 score.start(ctx);score.start(ctx);await flush()
 assert.equal(loads(),1);assert.equal(sources.length,1)
 score.start(ctx);await flush();score.start(ctx)
 assert.equal(listeners.length,1);assert.equal(loads(),2);assert.equal(sources.length,2)
 assert.ok(sources.every(s=>s.loop))
 const city=sources[0].buffer.getChannelData(0)
 let peak=0,energy=0
 for(const v of city){peak=Math.max(peak,Math.abs(v));energy+=v*v}
 assert.ok(peak<1&&Math.sqrt(energy/city.length)>.045)
 assert.ok(Math.abs(city[0])===0&&Math.abs(city.at(-1))===0)
 const music=sources[1].next,duck=music.next,master=duck.next
 score.dip()
 score.update([bay(0,7.97)],{x:0,z:7.47},0,3)
 assert.deepEqual(duck.gain.events.map(e=>[e.v,e.at]),[[.327,0],[1,.15]])
 score.mute(true)
 assert.equal(master.gain.value,0)
 page.hidden=true;listeners[0]()
 score.mute(false);assert.equal(master.gain.value,0)
 page.hidden=false;listeners[0]()
 assert.equal(master.gain.value,1);assert.ok(music.gain.value>.5)
})

test('Repeated key events do not continually retry a missing score or recreate traffic',async t=>{
 const {ctx,score,sources,flush}=fixture(t)
 let attempts=0
 globalThis.fetch=async()=>({ok:++attempts>=4,arrayBuffer:async()=>new ArrayBuffer(1)})
 for(let i=0;i<25;i++){score.start(ctx);await flush()}
 assert.equal(attempts,2)
 assert.equal(sources.length,1)
 ctx.currentTime=2;score.start(ctx);await flush()
 ctx.currentTime=5;score.start(ctx);await flush()
 assert.equal(attempts,3)
 ctx.currentTime=6;score.start(ctx);await flush()
 assert.equal(sources.length,2)
 assert.equal(attempts,4)
})
