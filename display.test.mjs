import test from 'node:test'
import assert from 'node:assert/strict'
import {display,shadowClock} from './display.js'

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

test('Sustained GPU backlog lowers resolution only after the queue drains',()=>{
 const sizes=[]
 let ready=false
 const gl={TIMEOUT_EXPIRED:3,clientWaitSync:()=>ready?4:3,fenceSync:()=>({}),deleteSync(){}}
 const canvas={style:{},addEventListener(){}}
 const renderer={domElement:canvas,getContext:()=>gl,setDrawingBufferSize:(...a)=>sizes.push(a)}
 Object.assign(globalThis,{innerWidth:1536,innerHeight:864,devicePixelRatio:2,document:{hidden:false,addEventListener(){}}})
 const view=display(renderer,{updateProjectionMatrix(){}},{reset(){},notice:{},retry:{},mobile:true})
 for(let i=0;i<2;i++){assert.ok(view.begin());view.end()}
 for(let i=0;i<8;i++)assert.equal(view.begin(),false)
 assert.equal(view.limited,false)
 assert.equal(view.begin(),false)
 assert.ok(view.limited)
 assert.equal(sizes.length,1)
 ready=true
 assert.ok(view.begin())
 assert.ok(sizes[1][2]<sizes[0][2])
 assert.ok(view.begin())
 assert.equal(sizes.length,2)
 view.resize()
 assert.ok(view.begin())
 assert.equal(view.limited,false)
 assert.deepEqual(sizes[2],sizes[0])
})

test('Reusing a sun map never crosses a storey, light translation or time reset',()=>{
 const r={shadowMap:{}},p={x:0,z:0}
 const clock=shadowClock(r,true,false)
 const frames=[]
 for(let i=0;i<6;i++){
  clock(i/60,3,p,false)
  frames.push(r.shadowMap.needsUpdate)
  r.shadowMap.needsUpdate=false
 }
 assert.deepEqual(frames,[true,false,false,true,false,false])
 assert.equal(r.shadowMap.autoUpdate,false)
 clock(.085,2,p,true);assert.equal(r.shadowMap.needsUpdate,true)
 r.shadowMap.needsUpdate=false;p.z=-.35
 clock(.086,2,p,true);assert.equal(r.shadowMap.needsUpdate,true)
 r.shadowMap.needsUpdate=false
 clock(0,2,p,true);assert.equal(r.shadowMap.needsUpdate,true)
})

test('Higher pixel budget and stable-GPU recovery maintain the safety cap',()=>{
 for(const mobile of [false,true]){
  const sizes=[]
  let ready=false
  const gl={TIMEOUT_EXPIRED:3,clientWaitSync:()=>ready?4:3,fenceSync:()=>({}),deleteSync(){}}
  const canvas={style:{},addEventListener(){}}
  const renderer={domElement:canvas,getContext:()=>gl,setDrawingBufferSize:(...a)=>sizes.push(a)}
  Object.assign(globalThis,{innerWidth:mobile?844:1920,innerHeight:mobile?390:1080,devicePixelRatio:2,document:{hidden:false,addEventListener(){}}})
  const view=display(renderer,{updateProjectionMatrix(){}},{reset(){},notice:{},retry:{},mobile})
  const [w,h,ratio]=sizes[0]
  assert.ok(w*h*ratio**2 <= (mobile?1220:1648)**2+1)
  assert.ok(ratio>(mobile?1.28:1320/Math.sqrt(w*h)))
  for(let i=0;i<2;i++){assert.ok(view.begin());view.end()}
  for(let i=0;i<9;i++)assert.equal(view.begin(),false)
  ready=true
  assert.ok(view.begin());assert.ok(view.limited)
  for(let i=0;i<540;i++){assert.ok(view.begin());view.end()}
  assert.equal(view.limited,false)
  assert.deepEqual(sizes.at(-1),sizes[0])
 }
})

test('Slow frames trigger a smaller target even without GPU fences, then recover',()=>{
 const sizes=[],canvas={style:{},addEventListener(){}}
 Object.assign(globalThis,{innerWidth:1440,innerHeight:900,devicePixelRatio:2,document:{hidden:false,addEventListener(){}}})
 const view=display({domElement:canvas,setDrawingBufferSize:(...a)=>sizes.push(a)},{updateProjectionMatrix(){}},{reset(){},notice:{},retry:{}})
 view.begin(0);view.resetTime()
 for(let i=1;i<=12;i++)view.begin(i*42)
 assert.ok(view.limited&&sizes.at(-1)[2]<sizes[0][2])
 for(let i=1;i<=550;i++)view.begin(504+i*16)
 assert.equal(view.limited,false)
 assert.deepEqual(sizes.at(-1),sizes[0])
})

test('Pixel budget changes request one redraw even when the lift screen stays still',()=>{
 const sizes=[],canvas={style:{},addEventListener(){}}
 Object.assign(globalThis,{innerWidth:1440,innerHeight:900,devicePixelRatio:2,document:{hidden:false,addEventListener(){}}})
 const view=display({domElement:canvas,setDrawingBufferSize:(...a)=>sizes.push(a)},{updateProjectionMatrix(){}},{reset(){},notice:{},retry:{}})
 view.begin(0);view.resetTime();view.end()
 for(let i=1;i<=7;i++)view.begin(i*42)
 assert.ok(view.limited&&view.repaint)
 view.end()
 assert.equal(view.repaint,false)
 for(let i=1;i<=550;i++)view.begin(294+i*16)
 assert.equal(view.limited,false)
 assert.deepEqual(sizes.at(-1),sizes[0])
 assert.equal(view.repaint,true)
 view.end()
 assert.equal(view.repaint,false)
})

test('A second context loss gets a full recovery interval before offering a restart',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const events={},notice={},retry={},canvas={style:{},addEventListener:(name,f)=>{events[name]=f}}
 Object.assign(globalThis,{innerWidth:900,innerHeight:540,devicePixelRatio:1,
  document:{hidden:false,addEventListener(){},body:{classList:{add(){},remove(){}}}}})
 display({domElement:canvas,shadowMap:{},setDrawingBufferSize(){}},{updateProjectionMatrix(){}},{reset(){},notice,retry})
 events.webglcontextlost({preventDefault(){}})
 t.mock.timers.tick(4900)
 events.webglcontextrestored()
 events.webglcontextlost({preventDefault(){}})
 t.mock.timers.tick(3000)
 assert.equal(retry.hidden,true)
 t.mock.timers.tick(4000)
 assert.equal(retry.hidden,false)
})
