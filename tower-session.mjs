import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'

// Run the real scene graph, physics, inputs, and animation tick. The test
// renderer only propagates world transforms; no frame is sent to a GPU.
const bundles=new Map()
// Isolated interaction scenarios run with floor locks cleared.
// Pass storyRoute=true to start with the actual live campaign.
export function session(mobile,fullFourth=false,storyRoute=false){
 const image=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({
  measureText:t=>({width:t.length*15}),createImageData:image,
  getImageData:(x,y,w,h)=>image(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,
 },{get:(target,key)=>key in target?target[key]:()=>{}})
 const elements={}
 function element(){
  return {style:{},childNodes:[{}, {}, {}],children:[],dataset:{},classList:{toggle(){},remove(){},add(){}},
   firstChild:{style:{}},lastChild:{firstChild:{style:{}}},getContext:()=>ctx,
   append(x){this.children.push(x)},prepend(){},addEventListener(){},removeEventListener(){},
   focus(){document.activeElement=this},click(){this.onclick?.()},
   showModal(){this.open=true},close(){this.open=false;this.onclose?.()},
   setPointerCapture(j){this.pointer=j},hasPointerCapture(j){return this.pointer===j},
   releasePointerCapture(){this.pointer=null;this.onlostpointercapture?.()},
   getBoundingClientRect:()=>({left:24,top:280}),requestPointerLock(){}
  }
 }
 const byId=id=>elements[id]??=element()
 byId('liftPanel').hidden=true
 const events={}
 const document={createElement:element,createElementNS:element,body:element(),getElementById:byId,addEventListener(type,fn){(events[type]??=[]).push(fn)}}
 function dispatch(name,e){for(const fn of events[name]??[])fn(e)}
 function visibility(hidden){document.hidden=hidden;dispatch('visibilitychange')}
 function pointerLock(active){
  document.pointerLockElement=active?state().canvas:null
  dispatch('pointerlockchange')
 }
 document.exitPointerLock=()=>pointerLock(false)
 const scope={console,document,Image:class{},devicePixelRatio:1,innerWidth:mobile?820:1280,
  innerHeight:mobile?450:720,performance:{now:()=>0},addEventListener(){},matchMedia:()=>({matches:mobile}),
  setTimeout(){},requestAnimationFrame(fn){scope.raf=fn},onblur:null,onkeydown:null,onkeyup:null,onresize:null,
  Renderer:class{shadowMap={};domElement=element();setSize(){} setPixelRatio(){} render(scene){scene.updateMatrixWorld()}}
 }
 scope.window=scope
 const code=readFileSync('main.js','utf8')
  .replace('missions=campaign()',storyRoute?'missions=campaign()':`missions=(()=>{
   const route=campaign()
   for(let i=0;i<route.total;i++){
    const {floor,boss,target}=route.current
    if(!route.clear(floor,{boss,name:target,hp:0}))throw Error('Failed to clear floor '+floor)
   }
   return route
  })()`)
  .replace('const occupants=crowd(',fullFourth?"const occupants=((a,b,c,d)=>crowd(a,b,c,d,occupancy(()=>.999),true))(":'const occupants=crowd(')
  .replace('import {crowd}',"import {occupancy} from './occupancy.js'\nimport {crowd}")
  .replace('new T.WebGLRenderer(', 'new Renderer(')
  .replace('const draw=makeLens(renderer,camera,compact)', 'const draw=(scene,camera)=>renderer.render(scene,camera)')
 const probe='\nwindow.testState=()=>({guarded,collar,reserve,missions,current,walkHome,won,tables,p,canvas,npcs,damage,blocks,board,items,rack,seating,flanks,guards,staff,seated,crouch,story,kim,club,floors,lobby,elapsed,clubSpot,clubFloor,holding,air,yaw,action:interaction(),ended,camera,cinema,pitch,drinking,chat,lookDownAisle:(angle=0)=>{yaw=angle},lookOut:()=>{yaw=PI},canWindowThrow,nearbyOpening,playerFell,windows,smashBay:()=>hitPane({pane:windows[5],point:new V(.7,1.42,7.97),dx:0,dz:1},1.4)})'
 const bundle=bundles.get(fullFourth+":"+storyRoute)||buildSync({stdin:{contents:code.replace("// End of game setup",probe),resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})
 bundles.set(fullFourth+":"+storyRoute,bundle)
 const run=Function(...Object.keys(scope),bundle.outputFiles[0].text+';return {onkeydown,onkeyup,onblur}')
 Object.assign(scope,run(...Object.values(scope)))
 let t=0
 const step=(n=1,ms=33)=>{for(let i=0;i<n;i++)scope.raf(t+=ms)}
 const state=scope.testState
 function until(fn,max=340){
  for(let n=0;n<max&&!fn(state());n++)step()
  const {p,floors}=state()
  assert.ok(fn(state()),fn.toString()+' at '+p.pos.toArray()+' '+floors.level+' '+byId('tip').textContent)
 }
 function key(code){scope.onkeydown({code,preventDefault(){}})}
 function up(code){scope.onkeyup({code})}
 function tap(code){key(code);up(code)}
 function walk(forward){
  if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:77,clientY:333+(forward?-44:44)})
  else key(forward?'KeyW':'KeyS')
 }
 function stop(){
  if(mobile)byId('stick').releasePointerCapture()
  else{up('KeyW');up('KeyS')}
 }
 const use=()=>mobile?byId('sit').onpointerdown({preventDefault(){}}):tap(state().seated?'KeyC':'KeyE')
 // Pointer lock is unavailable in this headless renderer. Complete the tap.
 function click(button){
  const e={pointerType:'mouse',button,pointerId:1,clientX:400,clientY:260}
  state().canvas.onpointerdown(e)
  state().canvas.onpointerup(e)
 }
 const hit=()=>mobile?byId('jab').onpointerdown():click(0)
 const kick=()=>{
  if(mobile)return byId('special').onpointerdown()
  const {holding,p,collar}=state()
  if(holding||p.club||collar.target)return click(2)
  tap('KeyK')
 }
 const jump=()=>mobile?byId('jump').onpointerdown():tap('Space')
 function counter(){
  use();step(37);walk(true);until(s=>s.story.phase==='confront');stop()
  until(s=>s.story.phase==='counter');step(8)
 }
 function ride(n){
  assert.ok(state().floors.choosing)
  assert.ok(!byId('liftPanel').hidden)
  for(const button of byId('landings').children){
   const level=Number(button.dataset.level)
   const text=button.lastChild.textContent
   assert.match(text,/^\d+명/)
   if(level===state().floors.floor)assert.equal(parseInt(text),state().npcs.filter(o=>o.hp>0).length)
  }
  if(mobile)byId('landings').children.find(b=>b.dataset.level===n).click()
  else tap('Digit'+n)
  assert.ok(state().floors.riding)
  until(({floors})=>!floors.riding&&floors.floor===n)
  assert.ok(byId('liftPanel').hidden)
 }
 function headForLift(){
  use();step(37);walk(true)
  until(({story})=>story.phase==='counter',360);stop()
  // Turn from the window into the central aisle before walking to the lift.
  key('ArrowRight');step(46);up('ArrowRight');walk(true)
  until(({p,floors})=>floors.near(p.pos));use()
  until(({floors})=>floors.choosing,260);stop()
 }
 step(4)
 return {byId,state,step,until,key,up,tap,walk,stop,use,hit,click,kick,jump,counter,ride,headForLift,visibility,pointerLock,dispatch,blur:scope.onblur}
}
