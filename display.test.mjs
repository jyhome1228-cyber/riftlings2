import test from 'node:test'
import assert from 'node:assert/strict'
import {display} from './display.js'

test('GPU backlog is bounded, resizes merge and the same canvas survives context loss',t=>{
 const events={},sizes=[],cleared=[]
 let ready=false,resets=0
 const gl={TIMEOUT_EXPIRED:3,clientWaitSync:()=>ready?4:3,fenceSync:()=>({}),deleteSync:s=>cleared.push(s)}
 const canvas={style:{},addEventListener:(k,f)=>{events[k]=f}}
 const renderer={domElement:canvas,shadowMap:{},getContext:()=>gl,setDrawingBufferSize:(...a)=>sizes.push(a)}
 const camera={updateProjectionMatrix(){}},notice={hidden:true},retry={}
 t.mock.timers.enable({apis:['setTimeout']})
 Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,
   document:{hidden:false,addEventListener:canvas.addEventListener,body:{classList:{add(){},remove(){}}}}})
 const view=display(renderer,camera,{reset(){resets++},notice,retry})
 assert.deepEqual(sizes,[[1280,720,1]])
 assert.equal(view.resetTime(),true)
 assert.equal(view.resetTime(),false)
 for(let i=0;i<2;i++){assert.ok(view.begin());view.end()}
 assert.equal(view.begin(),false)
 globalThis.innerWidth=1240
 view.resize();view.resize();ready=true
 assert.ok(view.begin());assert.equal(sizes.length,2);assert.equal(cleared.length,2)
 events.webglcontextlost({preventDefault(){}})
 assert.equal(notice.hidden,false);assert.equal(view.begin(),false)
 events.webglcontextrestored()
 assert.ok(view.begin());assert.ok(view.resetTime());assert.ok(notice.hidden)
 globalThis.document.hidden=true;events.visibilitychange();assert.equal(view.begin(),false)
 globalThis.document.hidden=false;events.visibilitychange()
 assert.ok(view.begin());assert.ok(view.resetTime());assert.equal(resets,2)
})
