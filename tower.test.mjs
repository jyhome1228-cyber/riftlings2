import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'


// Run the real scene graph, physics, inputs, and animation tick. The test
// renderer only propagates world transforms; no frame is sent to a GPU.
function session(mobile){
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
   setPointerCapture(j){this.pointer=j},hasPointerCapture(j){return this.pointer===j},
   releasePointerCapture(){this.pointer=null;this.onlostpointercapture?.()},
   getBoundingClientRect:()=>({left:24,top:280}),requestPointerLock(){}
  }
 }
 const byId=id=>elements[id]??=element()
 byId('liftPanel').hidden=true
 const document={createElement:element,createElementNS:element,body:element(),getElementById:byId,addEventListener(){}}
 const scope={console,document,Image:class{},devicePixelRatio:1,innerWidth:mobile?820:1280,
  innerHeight:mobile?450:720,performance:{now:()=>0},addEventListener(){},matchMedia:()=>({matches:mobile}),
  setTimeout(){},requestAnimationFrame(fn){scope.raf=fn},onblur:null,onkeydown:null,onkeyup:null,onresize:null,
  Renderer:class{shadowMap={};domElement=element();setSize(){} setPixelRatio(){} render(scene){scene.updateMatrixWorld()}}
 }
 scope.window=scope
 const code=readFileSync('main.js','utf8').replace('new T.WebGLRenderer(', 'new Renderer(')
 const probe='\nwindow.testState=()=>({p,canvas,guards,staff,npcs,items,damage,seated,crouch,story,kim,squad,club,floors,lobby,elapsed,rounds,nearKit:nearKit(),gunMode,ended})'
 const bundle=buildSync({stdin:{contents:code+probe,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})
 const run=Function(...Object.keys(scope),bundle.outputFiles[0].text+';return {onkeydown,onkeyup}')
 Object.assign(scope,run(...Object.values(scope)))
 let t=0
 const step=(n=1)=>{for(let i=0;i<n;i++)scope.raf(t+=33)}
 const state=scope.testState
 function until(fn,max=220){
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
 const hit=()=>mobile?byId('jab').onpointerdown():state().canvas.onpointerdown({pointerType:'mouse',button:0})
 function ride(n){
  assert.ok(state().floors.choosing)
  assert.ok(!byId('liftPanel').hidden)
  if(mobile)byId('landings').children.find(b=>b.dataset.level===n).click()
  else tap('Digit'+n)
  assert.ok(state().floors.riding)
  until(({floors})=>!floors.riding&&floors.floor===n)
  assert.ok(byId('liftPanel').hidden)
 }
 function headForLift(){
  use();step(37);walk(true)
  until(({story})=>story.phase==='counter');until(({p,floors})=>floors.near(p.pos));use()
  until(({floors})=>floors.choosing);stop()
 }
 step(4)
 return {byId,state,step,until,key,up,tap,walk,stop,use,hit,ride,headForLift}
}

test('Keyboard: 3F door → 2F equipment → lobby visitor → weapon decision and security response',()=>{
 const {byId,state,step,until,walk,stop,tap,hit,ride,headForLift}=session(false)
 headForLift()
 ride(2)
 assert.equal(state().staff.length,15)
 walk(true);until(s=>s.nearKit);stop()
 tap('KeyF');step(26)
 assert.equal(state().lobby.found,true)
 assert.equal(state().gunMode,false)
 walk(false);until(s=>s.floors.choosing);stop();ride(1)
 assert.equal(state().guards.length,3)
 walk(true);until(s=>s.staff[0].pos.distanceTo(s.p.pos)<1.12);stop()
 step(24)
 assert.ok(state().staff[0].msg)
 assert.ok(state().guards.every(g=>!g.gun&&!g.swing))
 assert.equal(state().lobby.active,false)
 assert.equal(state().p.hp,94)
 hit();until(s=>s.lobby.active)
 assert.ok(!byId('gunChoice').hidden)
 const now=state().elapsed
 until(s=>s.elapsed>now+1)
 assert.equal(state().p.hp,94)
 assert.ok(!state().staff[0].swing)
 assert.ok(state().guards.every(g=>!g.gun&&g.pos.z>g.home))
 tap('KeyX');step()
 assert.ok(byId('gunChoice').hidden)
 assert.ok(!state().gunMode)
 until(s=>s.guards.some(g=>g.swing))
 assert.ok(state().guards.every(g=>!g.gun))
 tap('KeyG')
 assert.equal(state().gunMode,true)
 step(21);hit()
 assert.equal(state().rounds,11)
 until(s=>s.guards.some(g=>g.gun))
 assert.ok(state().guards.every(g=>g.gun||g.hit>.1))
})
test('Touch controls: all 6 floors, retake the lift, skip weapon and stay in melee',()=>{
 const {byId,state,step,until,walk,stop,hit,ride,use,headForLift}=session(true)
 headForLift()
 for(const n of [6,4,5,2,3]){
  ride(n)
  walk(true);until(s=>s.p.pos.z> -21.95);stop()
  walk(false);until(s=>s.floors.choosing);stop()
 }
 ride(1);walk(true);until(s=>s.staff[0].pos.distanceTo(s.p.pos)<1.13);stop()
 hit();until(s=>s.lobby.active)
 assert.ok(byId('gunChoice').hidden)
 until(s=>s.p.hp<94)
 assert.ok(state().guards.every(g=>!g.gun))
 walk(false);until(s=>s.floors.choosing);stop()
 ride(3);use();step(2);ride(6)
 assert.equal(state().staff.length,11)
 assert.equal(state().lobby.active,false)
})
test('First hook: staff speaks before following and retaliating',()=>{
 const {step,state,byId,walk,stop,use,until,hit}=session(false)
 assert.equal(state().story.phase,'thought')
 assert.ok(state().kim.practice&&state().kim.club)
 assert.equal(state().staff.filter(o=>o.seatBlend).length,8)
 until(s=>s.story.phase==='message')
 assert.ok(!byId('notification').hidden)
 use();step(40);walk(true)
 until(s=>s.story.phase==='confront');stop()
 until(s=>s.story.phase==='counter')
 assert.equal(state().kim.club,null)
 assert.equal(state().p.hp,94)
 step(9)
 hit();until(s=>s.staff[0].count===1)
 const boss=state().staff[0]
 assert.equal(state().story.phase,'brawl')
 assert.equal(state().staff.filter(o=>o.riseAt>0).length,4)
 assert.ok(state().floors.waiting)
 assert.ok(boss.msg&&boss.time>1)
 assert.equal(boss.tag.firstChild.textContent,boss.msg)
 until(s=>s.elapsed>boss.quietUntil-.1)
 assert.equal(state().p.hp,94)
 assert.equal(!!boss.swing,false)
 until(s=>s.p.hp<94)
 assert.ok(state().elapsed>boss.quietUntil)
})
test('Mobile draw choice arms the player before guards and allows a return to fists',()=>{
 const {step,state,walk,stop,until,ride,headForLift,byId,hit}=session(true)
 headForLift();ride(2)
 walk(true);until(s=>s.nearKit);stop();byId('grab').onpointerdown()
 step(23);walk(false);until(s=>s.floors.choosing);stop();ride(1)
 walk(true);until(s=>s.staff[0].pos.distanceTo(s.p.pos)<1.1);stop();hit()
 until(s=>s.lobby.active)
 byId('draw').click();step(19)
 assert.ok(state().p.gun.visible)
 assert.ok(state().guards.every(g=>!g.gun))
 assert.equal(byId('jab').textContent,'사격')
 hit();step(1);assert.equal(state().rounds,11)
 until(s=>s.guards.some(g=>g.gun?.visible))
 byId('sidearm').click();step()
 assert.ok(!state().p.gun)
 assert.equal(byId('jab').textContent,'훅')
})
test('Golf: counter Kim, repel staff, walk through corridor and clear the unarmed lift team',()=>{
 const {byId,state,step,until,walk,stop,key,up,tap,hit,ride,use}=session(false)
 use();step(37);walk(true);until(s=>s.story.phase==='confront');stop()
 until(s=>s.story.phase==='counter');step(8)
 tap('KeyF');step(2)
 assert.equal(!!state().p.club,true)
 hit();until(s=>s.story.phase==='brawl')
 assert.equal(state().kim.hp,82)
 const responders=state().staff.filter(o=>o.responder)
 assert.equal(responders.length,4)
 assert.ok(responders.every(o=>o.riseAt&&o.time>0&&o.msg))
 step(57)
 assert.ok(responders.every(o=>!o.seatBlend))
 function fight(team){
  for(let i=0;i<140&&team.some(o=>o.hp>0);i++){
   if(!state().p.hp)break
   if(team.some(o=>o.hp>0&&o.pos.distanceTo(state().p.pos)<1.96))hit()
   step(6)
  }
  const at=o=>[o.name,o.hp,o.pos.x.toFixed(2),o.pos.z.toFixed(2)]
  assert.ok(!team.some(o=>o.hp>0),JSON.stringify([at(state().p),...team.map(at)]))
 }
 function centre(){
  const x=state().p.pos.x
  if(Math.abs(x)<.24)return
  const k=x<0?'KeyD':'KeyA';key(k);until(s=>Math.abs(s.p.pos.x)<.24,80);up(k)
 }
 fight([...responders,state().kim])
 until(s=>!s.p.swing);step(6);centre()
 key('ShiftLeft');walk(true)
 until(s=>s.floors.near(s.p.pos),185);use()
 until(s=>s.floors.ascending);stop();up('ShiftLeft')
 assert.equal(state().squad.length,5)
 assert.equal(state().squad.filter(o=>o.unarmedGuard).length,2)
 assert.ok(state().squad.every(o=>!o.gun&&o.pos.z< -23))
 until(s=>!s.floors.ascending)
 assert.equal(state().floors.locked,true)
 fight(state().squad);until(s=>!s.floors.locked);until(s=>!s.p.swing);centre()
 assert.ok(state().p.hp>0)
 walk(true);until(s=>s.floors.choosing);stop();ride(2)
 assert.equal(state().staff.length,15)
 assert.ok(state().p.club)
 walk(true);until(s=>s.nearKit);stop();tap('KeyF')
 assert.ok(!state().p.club&&state().lobby.found)
 step(24);walk(false);until(s=>s.floors.choosing);stop();ride(1)
 assert.ok(state().guards.every(o=>!o.gun))
 walk(true);until(s=>s.staff[0].pos.distanceTo(s.p.pos)<1.15);stop()
 hit();until(s=>s.lobby.active)
 assert.ok(!byId('gunChoice').hidden)
 tap('KeyG');step(19);hit()
 assert.equal(state().rounds,11)
 assert.ok(state().p.hp>0)

})
test('C stands, E stays contextual, both Shift keys drive forward strikes and stationary jumps spin',()=>{
 const {state,step,until,key,up,tap,walk,stop,hit}=session(false)
 tap('KeyE');step(2)
 assert.equal(state().seated,true)
 tap('KeyC');step(38)
 assert.equal(state().seated,false)
 walk(true);until(s=>s.story.phase==='confront');stop()
 until(s=>s.story.phase==='counter');step(6)
 const kick=()=>state().canvas.onpointerdown({pointerType:'mouse',button:2})
 key('ShiftRight');walk(true);hit()
 assert.ok(state().p.swing.running)
 until(s=>s.kim.hp<120);stop();up('ShiftRight')
 assert.equal(state().kim.hp,100)
 until(s=>!s.p.swing)
 key('ShiftLeft');walk(true);kick()
 assert.equal(state().p.swing.type,'발차기')
 assert.ok(state().p.swing.running)
 until(s=>s.kim.hp<100);stop();up('ShiftLeft')
 until(s=>!s.p.swing)
 tap('Space');step(3);kick()
 assert.equal(state().p.swing.type,'되돌려차기')
 until(s=>!s.p.swing);step(6)
 walk(true);tap('Space');step(2);kick()
 assert.equal(state().p.swing.type,'날아차기')
})
for(const mobile of [false,true])test('Washrooms and witnesses '+(mobile?'touch':'desktop'),()=>{
 const {headForLift,ride,state,use,step,until}=session(mobile)
 headForLift();ride(4)
 const {p,npcs,staff,floors,items,damage}=state(),actor=r=>npcs.find(o=>o.role===r)
 function door(x){
  p.pos.set(x,0,-20.78);step(2)
  const leaf=floors.near(p.pos)
  assert.ok(leaf&&!leaf.open)
  use();until(()=>leaf.open)
  assert.ok(floors.valid(leaf.x,leaf.z))
 }
 door(-2.28)
 assert.ok(actor('clean').time>0)
 door(-4.59)
 assert.match(actor('seat').msg,/볼일/)
 door(2.24)
 p.pos.set(3.32,0,-20.78);step(2)
 assert.equal(actor('lip').holding.label,'립스틱')
 assert.equal(actor('powder').holding.label,'쿠션 팩트')
 until(()=>items.filter(it=>it.cosmetic&&it.thrower&&!it.dropped).length===2)
 door(4.56)
 assert.match(actor('partner').msg,/자기야/)
 assert.match(actor('date').msg,/회의/)
 p.pos.set(0,0,-20.78)
 const victim=staff.find(o=>o.pos.z< -19)
 damage(p,victim,'오른훅')
 assert.equal(staff.filter(o=>o.join).length,4)
 assert.ok(staff.some(o=>o.msg==='너 뭐 하는 놈이야!'))
 const runner=staff.find(o=>o.join&&!o.seatBlend),start=runner.pos.clone()
 step(30)
 assert.ok(runner.pos.distanceTo(start)>.3)
})
