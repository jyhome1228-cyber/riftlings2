import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'


// Run the real scene graph, physics, inputs, and animation tick. The test
// renderer only propagates world transforms; no frame is sent to a GPU.
const bundles=new Map()
// Existing free-travel scenarios start with the 2F assignment completed.
// The story route below exercises the real gate from a fresh save.
function session(mobile,fullFourth=false,storyRoute=false){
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
 function visibility(hidden){document.hidden=hidden;for(const fn of events.visibilitychange??[])fn()}
 const scope={console,document,Image:class{},devicePixelRatio:1,innerWidth:mobile?820:1280,
  innerHeight:mobile?450:720,performance:{now:()=>0},addEventListener(){},matchMedia:()=>({matches:mobile}),
  setTimeout(){},requestAnimationFrame(fn){scope.raf=fn},onblur:null,onkeydown:null,onkeyup:null,onresize:null,
  Renderer:class{shadowMap={};domElement=element();setSize(){} setPixelRatio(){} render(scene){scene.updateMatrixWorld()}}
 }
 scope.window=scope
 const code=readFileSync('main.js','utf8')
  .replace('let secretCleared=false',storyRoute?'let secretCleared=false':'let secretCleared=true')
  .replace('const occupants=crowd(',fullFourth?"const occupants=((a,b,c,d)=>crowd(a,b,c,d,occupancy(()=>.999),true))(":'const occupants=crowd(')
  .replace('import {crowd}',"import {occupancy} from './occupancy.js'\nimport {crowd}")
  .replace('new T.WebGLRenderer(', 'new Renderer(')
  .replace('const draw=makeLens(renderer,camera,compact)', 'const draw=(scene,camera)=>renderer.render(scene,camera)')
 const probe='\nwindow.testState=()=>({reserve,slung,tables,receptionFight,secretCleared,automatic,patrol,reload,p,canvas,npcs,damage,blocks,board,items,rack,seating,flanks,waves,guards,staff,seated,crouch,story,kim,squad,club,floors,lobby,elapsed,rounds,clubSpot,clubFloor,holding,air,yaw,action:interaction(),nearKit:nearKit(),gunMode,ended,camera,cinema,pitch,drinking,chat,lookDownAisle:(angle=0)=>{yaw=angle},lookOut:()=>{yaw=PI},canWindowThrow,nearbyOpening,playerFell,windows,smashBay:()=>hitPane({pane:windows[5],point:new V(.7,1.42,7.97),dx:0,dz:1},1.4)})'
 const bundle=bundles.get(fullFourth+":"+storyRoute)||buildSync({stdin:{contents:code.replace("// End of game setup",probe),resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})
 bundles.set(fullFourth+":"+storyRoute,bundle)
 const run=Function(...Object.keys(scope),bundle.outputFiles[0].text+';return {onkeydown,onkeyup}')
 Object.assign(scope,run(...Object.values(scope)))
 let t=0
 const step=(n=1)=>{for(let i=0;i<n;i++)scope.raf(t+=33)}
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
 const kick=()=>mobile?byId('special').onpointerdown():click(2)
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
 return {byId,state,step,until,key,up,tap,walk,stop,use,hit,click,kick,jump,counter,ride,headForLift,visibility}
}

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | Sales support hall has no sidearm, marker or leftover obstacle',()=>{
 const {byId,state,step,until,walk,stop,tap,use,hit,ride,headForLift}=session(mobile)
 headForLift()
 const two=byId('landings').children.find(b=>b.dataset.level===2)
 assert.doesNotMatch(two.lastChild.textContent+' '+two.title,/장비|총/)
 ride(2)
 assert.equal(state().staff.length,15)
 const {p}=state()
 p.pos.set(1.24,0,-21.2)
 walk(true)
 until(s=>s.p.pos.z>=-19.82,45);stop()
 assert.ok(Math.abs(p.pos.x-1.24)<.08)
 assert.ok(!state().nearKit&&state().action!=='kit')
 assert.doesNotMatch(byId('tip').textContent,/장비함|권총/)
 use();step(26)
 assert.ok(!p.gun&&!state().lobby.found&&!state().gunMode)
 state().lookDownAisle(Math.PI/2)
 walk(false);until(s=>p.pos.x<.16);stop()
 state().lookDownAisle(Math.PI)
 walk(false);until(s=>s.floors.choosing);stop();ride(1)
 assert.equal(state().guards.length,3)
 walk(true);until(s=>s.staff[0].pos.distanceTo(s.p.pos)<1.12);stop()
 step(24)
 assert.ok(state().staff[0].msg)
 assert.ok(state().guards.every(g=>!g.gun&&!g.swing))
 assert.equal(state().lobby.active,false)
 assert.equal(p.hp,94)
 hit();until(s=>s.lobby.active)
 assert.ok(byId('gunChoice').hidden)
 tap('KeyG');step()
 assert.ok(!p.gun&&!state().gunMode)
 until(s=>s.guards.some(g=>g.swing))
 assert.ok(state().guards.every(g=>!g.gun))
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
 assert.match(byId('words').textContent,/최종/)
 until(()=>byId('words').textContent.includes('로고'),100)
 assert.equal(state().p.hp,100)
 until(s=>s.story.phase==='stung')
 assert.equal(state().p.hp,94)
 assert.equal(byId('innerThought').hidden,true)
 hit();assert.ok(!state().p.swing)
 const struckAt=state().elapsed
 until(s=>s.story.phase==='reflection')
 assert.ok(state().elapsed-struckAt>=1.96)
 assert.equal(byId('innerThought').hidden,false)
 until(s=>s.story.phase==='counter')
 assert.equal(byId('innerThought').hidden,true)
 assert.equal(byId('counterKeys').hidden,false)
 assert.equal(state().kim.club,null)
 assert.equal(state().p.hp,94)
 step(9)
 hit();until(s=>s.staff[0].count===1)
 const boss=state().staff[0]
 assert.equal(state().story.phase,'brawl')
 assert.equal(state().staff.filter(o=>o.riseAt>0).length,2)
 assert.ok(state().floors.waiting)
 assert.ok(boss.msg&&boss.time>1)
 // An active subtitle suppresses the matching overhead bubble.
 assert.ok(state().chat.current?.who===boss)
 assert.equal(boss.tag.firstChild.textContent,'')
 assert.equal(byId('words').textContent,boss.msg)
 assert.equal(byId('notification').hidden,false)
 until(s=>s.elapsed>boss.quietUntil-.1)
 assert.equal(state().p.hp,94)
 assert.equal(!!boss.swing,false)
 until(s=>s.p.hp<94)
 assert.ok(state().elapsed>boss.quietUntil)
})
test('Touch minigun is on the seventh floor, can be stowed and used again in the lobby',()=>{
 const {step,state,until,ride,headForLift,byId,hit,use}=session(true)
 headForLift();ride(7)
 const {p,board}=state()
 p.pos.set(0,0,board.weapon.position.z-.94);step(2)
 use();step(22)
 assert.ok(state().automatic&&p.gun.visible)
 byId('sidearm').click();step()
 assert.ok(!p.gun)
 p.pos.set(0,0,-24.72);until(s=>s.floors.choosing);ride(1)
 assert.ok(byId('gunChoice').hidden)
 assert.ok(!p.gun&&state().rounds===80)
 byId('sidearm').click();step(19)
 assert.ok(p.gun.visible)
 assert.equal(byId('jab').textContent,'사격')
 hit();step(1);assert.equal(state().rounds,79)
 byId('sidearm').click();step()
 assert.ok(!p.gun)
 assert.equal(byId('jab').textContent,'훅')
})
test('Golf: counter Kim, repel first wave, escape the next wave through the corridor and clear the unarmed lift team',()=>{
 const {byId,state,step,until,walk,stop,key,up,tap,hit,ride,use}=session(false)
 use();step(37);walk(true);until(s=>s.story.phase==='confront');stop()
 until(s=>s.story.phase==='counter');step(8)
 tap('KeyE');step(2)
 assert.equal(!!state().p.club,true)
 hit();until(s=>s.story.phase==='brawl')
 assert.equal(state().kim.hp,82)
 const responders=state().staff.filter(o=>o.responder)
 assert.equal(responders.length,4)
 assert.equal(responders.filter(o=>o.riseAt&&o.time>0&&o.msg).length,2)
 step(57)
 assert.equal(responders.filter(o=>!o.seatBlend).length,2)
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
  state().lookDownAisle()
  const x=state().p.pos.x
  if(Math.abs(x)<.24)return
  // Do not steer straight through a desk after a knockback into the
  // outer aisle. Cross the free strip between the two workstation rows.
  if(Math.abs(x)>3.32&&state().p.pos.z>4.28){
   key('ShiftLeft');walk(true);until(s=>s.p.pos.z<4.09,85);stop();up('ShiftLeft')
  }
  const k=state().p.pos.x<0?'KeyD':'KeyA'
  key('ShiftLeft');key(k);until(s=>Math.abs(s.p.pos.x)<.24,100);up(k);up('ShiftLeft')
 }
 fight([...responders.slice(0,2),state().kim])
 // Escaping is a valid route; the independent staged-wave scenario
 // checks the coffee and corridor response if the player stays.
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
 // A passerby caught in the sweep can still be guarding the corridor
 // after the five passengers have been defeated. Roll past that person.
 walk(true)
 until(s=>s.floors.choosing||s.staff.some(o=>o.hp&&!o.down&&o.pos.z<s.p.pos.z&&
   Math.abs(o.pos.x-s.p.pos.x)<.6&&o.pos.distanceTo(s.p.pos)<1.55))
 if(!state().floors.choosing){
  tap('Space');step(3);tap('Space')
  assert.ok(state().p.roll)
  until(s=>s.floors.choosing)
 }
 stop();ride(2)
 assert.equal(state().staff.length,15)
 assert.ok(state().p.club)
 walk(true);until(s=>s.p.pos.z>=-19.85);stop()
 assert.equal(state().action,'putClub')
 assert.ok(!state().nearKit&&!state().lobby.found)
 tap('KeyE');step()
 assert.ok(!state().p.club&&!state().lobby.found)
 assert.equal(state().clubFloor,2)
 assert.ok(state().club.visible)
 assert.ok(state().p.pos.distanceTo(state().clubSpot)<1.1)
 step(24);walk(false);until(s=>s.floors.choosing);stop();ride(1)
 assert.ok(!state().club.visible)
 assert.ok(state().guards.every(o=>!o.gun))
 walk(true);until(s=>s.staff[0].pos.distanceTo(s.p.pos)<1.15);stop()
 hit();until(s=>s.lobby.active)
 assert.ok(byId('gunChoice').hidden)
 tap('KeyG');step(19)
 assert.ok(!state().p.gun)
 assert.ok(state().p.hp>0)

})

test('E handles a floor drop, re-grip, both door directions and ordinary objects',()=>{
 const {state,byId,counter,use,step,walk,stop,until,tap,hit}=session(false)
 counter()
 const {p,club}=state()
 assert.equal(state().action,'club')
 use();step()
 assert.equal(p.club,club)
 assert.match(byId('tip').textContent,/E 골프채 놓기/)
 use();step()
 assert.ok(!p.club&&club.visible&&club.position.y<.1)
 assert.ok(p.pos.distanceTo(state().clubSpot)<1)
 use();step()
 assert.equal(p.club,club)
 state().lookDownAisle()
 walk(true);until(s=>s.floors.near(s.p.pos));stop()
 const door=state().floors.near(p.pos)
 assert.equal(state().action,'door')
 use();step(27);assert.ok(door.open)
 use();step(27);assert.ok(!door.open)
 assert.equal(p.club,club)
 walk(false);until(s=>!s.floors.near(p.pos)&&!s.floors.inCab&&s.p.pos.z> -6.45);stop()
 use();step()
 assert.ok(!p.club)
 // Continue past the first coffee cup. E on hot coffee means drink,
 // so exercise the ordinary pickup/drop path with another nearby prop.
 walk(false);until(s=>s.action==='pick'&&!byId('tip').textContent.includes('커피'));stop()
 tap('KeyR');step()
 if(byId('tip').textContent.includes('커피')){tap('KeyR');step()}
 use();step(26);assert.ok(state().holding)
 const item=state().holding
 assert.equal(state().action,'drop')
 use();step()
 assert.ok(!state().holding&&item.dropped)
 until(s=>s.action==='pick')
 use();step(26);assert.ok(state().holding)
 const thrown=state().holding
 hit();step(11);assert.ok(!state().holding&&!thrown.dropped)
})

test('A right-left combination trips Kim once, then he returns to his feet',()=>{
 const {counter,state,step,until,hit}=session(false)
 counter()
 const {kim}=state()
 hit();step(3);hit()
 until(()=>kim.count===2)
 assert.equal(kim.hp,85)
 assert.equal(kim.tumble,'hook')
 assert.ok(kim.down>1.5)
 step(20)
 assert.ok(kim.body.position.y<.53&&!kim.swing)
 until(()=>!kim.down)
 assert.ok(!kim.tumble&&kim.body.position.y>.7)
})

test('Mouse and keyboard: double kick, sidestep, airborne kick, then multi-target roll',()=>{
 const {counter,state,step,until,tap,walk,stop,jump,kick,byId}=session(false)
 counter()
 const {p,kim,staff,yaw}=state()
 kick();step(4);kick()
 assert.equal(p.swing.type,'뒤돌려차기')
 until(()=>kim.count>0)
 assert.equal(kim.hp,90)
 assert.equal(p.swing.t,.56)
 assert.equal(state().yaw,yaw)
 until(()=>!p.swing)
 tap('KeyD');step(2);tap('KeyD')
 assert.equal(p.dodge.side,1)
 until(()=>!p.dodge)
 jump();step(3);kick()
 assert.equal(p.swing.type,'날아차기')
 until(s=>!p.swing&&!s.air)
 // Place three standing opponents in a clear lane and one outside it.
 // Subsequent movement, collision detection, health and animation are live.
 state().lookDownAisle()
 p.pos.set(0,0,6.9)
 const opponents=staff.filter(o=>!o.seat&&!o.golf)
 assert.equal(opponents.length,3)
 const row=[kim,...opponents]
 const hp=row.map(o=>o.hp)
 row.forEach((o,i)=>{
  o.pos.set(i===3?.91:i%2?.25:-.23,0,6.25-(i%3)*1.15)
  o.swing=o.flight=null;o.count=0;o.down=o.hit=0;o.cd=5
 })
 walk(true);jump();step(3);jump();stop()
 assert.ok(p.roll&&!state().air)
 step(2);assert.match(byId('tip').textContent,/앞구르기/)
 until(()=>!p.roll)
 assert.ok(Math.abs(p.pos.z-3.5)<.32,p.pos.toArray().join(','))
 row.forEach((o,i)=>{
  assert.equal(o.hp,hp[i]-(i<3?10:0),o.name)
  if(i<3)assert.ok(o.down&&o.tumble==='roll',o.name)
  else assert.ok(!o.tumble)
 })
})

test('Touch actions: club drop and pickup, grounded spin, airborne kick, dodge and forward roll',()=>{
 const {counter,state,step,until,use,walk,stop,kick,jump,byId}=session(true)
 counter()
 const {p,kim}=state()
 byId('view').onpointerdown({timeStamp:100})
 byId('view').onclick({timeStamp:620})
 assert.ok(state().cinema)
 use();step();assert.equal(byId('jab').textContent,'스윙')
 use();step();assert.ok(!p.club)
 kick();step(3);kick()
 assert.equal(p.swing.type,'뒤돌려차기')
 until(()=>!p.swing)
 assert.equal(kim.hp,90)
 use();step();assert.ok(p.club)
 assert.equal(byId('special').textContent,'바깥 스윙')
 kick();assert.equal(p.swing.style,'outward')
 until(()=>!p.swing)
 jump();step(3);kick()
 assert.equal(p.swing.type,'날아차기')
 until(s=>!p.swing&&!s.air)
 byId('evade').onpointerdown()
 assert.ok(p.dodge)
 until(()=>!p.dodge)
 step(9)
 walk(true);jump();step(4);jump();stop()
 assert.ok(p.roll)
 until(()=>p.roll.t>=.45)
 const mid=p.body.getWorldPosition(p.pos.clone()).project(state().camera)
 assert.ok(Math.abs(mid.x)<.65&&Math.abs(mid.y)<.65&&mid.z>0&&mid.z<1)
 until(()=>!p.roll)
 assert.ok(p.club)
 byId('view').click()
 assert.ok(!state().cinema)
})



for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | keep aim through Kim’s hit and two hooks, drink and consume a single cup',()=>{
 const {byId,state,step,until,walk,stop,use,hit,tap,key,up}=session(mobile)
 const drink=()=>mobile?byId('drink').onpointerdown({preventDefault(){}}):tap('KeyH')
 assert.equal(state().chat.current,null)
 use();step(39)
 walk(true);until(s=>s.story.phase==='message')
 // Allow a slight off-centre input just before Kim's first swing.
 key('ArrowRight');step(2);up('ArrowRight')
 const start=state().camera.quaternion.clone(),look=state().yaw
 until(s=>s.story.phase==='confront');stop()
 assert.equal(state().chat.current.who,state().kim)
 assert.equal(state().chat.current.text,state().kim.msg)
 until(s=>s.story.phase==='counter')
 assert.equal(state().p.hp,94)
 assert.equal(byId('drink').hidden,false)
 assert.equal(byId('innerThought').hidden,true)
 assert.equal(byId('notification').hidden,true)
 assert.equal(byId('counterKeys').hidden,false)
 assert.equal(byId('counterKeys').dataset.input,mobile?'touch':'keys')
 assert.equal(state().yaw,look)
 const stock=state().items.filter(it=>it.full)
 assert.equal(stock.length,16)
 drink()
 const cup=state().holding
 assert.equal(cup.kind,'coffee')
 step(25)
 assert.equal(state().p.hp,94)
 assert.ok(cup.full)
 until(s=>s.p.hp===100)
 assert.equal(cup.full,false)
 assert.ok(cup.surface.length>=2&&cup.surface.every(part=>!part.visible))
 until(s=>!s.holding)
 assert.equal(cup.owner,null)
 assert.ok(cup.absent&&!cup.node.visible&&!state().drinking)
 drink()
 assert.equal(state().items.filter(it=>it.full).length,15)
 assert.ok(!state().holding)
 // Kim steps away after his attack. Walk toward him before retaliating.
 walk(true);until(s=>s.p.pos.distanceTo(s.kim.pos)<1.04);stop()
 hit();step(4);hit()
 const moves=new Set()
 for(let i=0;i<27;i++){
  step()
  const {camera,p,pitch,yaw}=state()
  assert.equal(pitch,.175);assert.equal(yaw,look)
  assert.ok(camera.quaternion.angleTo(start)<.000001)
  if(p.swing)moves.add(p.swing.type)
 }
 assert.ok(moves.has('오른훅')&&moves.has('왼훅'))
 assert.ok(state().kim.hp<120)
 tap('KeyM');assert.ok(!state().chat.enabled)
 tap('KeyM');assert.ok(state().chat.enabled)
})
test('C stands, E stays contextual, both Shift keys drive forward strikes and stationary jumps spin',()=>{
 const {state,step,until,key,up,tap,walk,stop,hit,click}=session(false)
 tap('KeyE');step(2)
 assert.equal(state().seated,true)
 tap('KeyC');step(38)
 assert.equal(state().seated,false)
 walk(true);until(s=>s.story.phase==='confront');stop()
 until(s=>s.story.phase==='counter');step(6)
 const kick=()=>click(2)
 key('ShiftRight');walk(true);hit()
 assert.ok(state().p.swing.running)
 until(s=>s.kim.hp<120);stop();up('ShiftRight')
 assert.equal(state().kim.hp,100)
 until(s=>!s.p.swing)
 const heading=state().camera.quaternion.clone()
 key('ShiftLeft');walk(true);kick()
 assert.equal(state().p.swing.type,'발차기')
 assert.ok(state().p.swing.running&&state().p.swing.dive)
 until(s=>s.kim.hp<100);stop();up('ShiftLeft')
 assert.equal(state().kim.hp,60)
 assert.equal(state().kim.tumble,'dive')
 assert.ok(state().p.down&&state().p.body.position.y>1.06)
 const launch=state().kim.pos.clone()
 until(s=>s.p.swing.t>.52)
 assert.ok(state().kim.pos.distanceTo(launch)>.76)
 assert.ok(state().kim.body.position.y<.31&&state().p.body.position.y<.31)
 assert.ok(state().camera.quaternion.angleTo(heading)<1e-6)
 until(s=>!s.p.swing)
 assert.ok(!state().p.down&&state().p.body.position.y>.72)
 tap('Space');step(3);hit()
 assert.equal(state().p.swing.type,'되돌려차기')
 until(s=>!s.p.swing);step(6)
 walk(true);tap('Space');step(2);kick()
 assert.equal(state().p.swing.type,'날아차기')
})

test('Full touch sprint still drops to the floor on a miss, recovers without turning and cannot double-hit',()=>{
 const {state,counter,step,byId,kick,jump,stop,until}=session(true)
 counter();state().lookDownAisle()
 const {p,kim,camera}=state()
 kim.pos.set(0,0,3.48);step(8)
 const heading=camera.quaternion.clone(),hp=kim.hp
 // An empty lane behind the player, running towards the rear wall.
 p.pos.set(0,0,5.46)
 byId('stick').onpointerdown({pointerId:2,clientX:77,clientY:389})
 kick();stop()
 const swing=p.swing
 assert.ok(swing.dive&&!swing.target)
 step(6);kick();jump()
 assert.equal(p.swing,swing)
 until(()=>swing.t>.52)
 assert.ok(!swing.landed&&p.down&&p.body.position.y<.31)
 assert.ok(p.pos.z>6.2&&state().floors.valid(p.pos.x,p.pos.z))
 until(()=>!p.swing)
 assert.ok(!p.down&&p.body.position.y>.74&&kim.hp===hp)
 assert.ok(camera.quaternion.angleTo(heading)<1e-6)
 // Reverse the stick and land an actual running kick in the same session.
 byId('stick').onpointerdown({pointerId:3,clientX:77,clientY:277})
 until(()=>p.pos.distanceTo(kim.pos)<2.58)
 assert.equal(byId('special').textContent,'드롭킥')
 kick();stop()
 until(()=>p.swing?.done)
 assert.equal(kim.hp,hp-40)
 assert.ok(p.down&&kim.down&&p.swing.landed)
 assert.ok(camera.quaternion.angleTo(heading)<1e-6)
})

test('E selects named coffee, drinks once and removes the cup',()=>{
 const {counter,state,walk,stop,use,step,until,tap,byId}=session(false)
 counter();state().lookDownAisle()
 walk(true)
 until(s=>s.p.pos.z<-.78);stop()
 assert.equal(state().p.hp,94)
 for(let i=0;i<8&&!byId('tip').textContent.includes('커피');i++){
  tap('KeyR');step()
 }
 assert.match(byId('tip').textContent,/의 커피/)
 use();step(25)
 const cup=state().holding
 assert.ok(cup.coffee)
 assert.equal(state().action,'sip')
 use();step(31)
 assert.equal(state().p.hp,100)
 assert.ok(cup.empty)
 assert.ok(!state().holding&&!cup.owner&&cup.absent&&!cup.node.visible)
})

test('A late second kick follows contact, and a single airborne right click never starts the ground spin',()=>{
 const {state,kick,counter,step,until,jump}=session(false)
 counter()
 kick();step(8)
 const {p,kim}=state()
 assert.ok(p.swing.done)
 const afterFirst=kim.hp
 kick()
 assert.equal(kim.hp,afterFirst)
 until(()=>p.swing?.spin)
 until(()=>!p.swing)
 jump();step(3);kick()
 assert.ok(!p.swing.spin&&p.swing.type==='날아차기')
})

test('A roll stops against a closed glass door without tripping its far-side occupant',()=>{
 const {counter,state,walk,stop,jump,step,until}=session(false)
 counter();state().lookDownAisle()
 walk(true)
 until(s=>s.floors.near(s.p.pos))
 const {p,staff,floors}=state()
 const door=floors.near(p.pos)
 assert.ok(!door.open)
 const npc=staff.find(o=>!o.golf&&!o.seat)
 const hp=npc.hp
 npc.pos.set(p.pos.x,0,-9.5)
 jump();step(3);jump();stop()
 assert.ok(p.roll)
 until(()=>!p.roll)
 assert.ok(!door.open&&p.pos.z>npc.pos.z)
 assert.ok(!floors.clear(p.pos,npc.pos))
 assert.ok(npc.hp===hp&&!npc.down)
})

test('Club input chains, direct overhead and right mouse backhand while on foot',()=>{
 const {counter,state,use,step,hit,kick,key,up,tap,until}=session(false)
 counter();use();step()
 const {p,kim,camera,staff}=state()
 // The window-facing opener is beyond the unassigned witnesses' sight line.
 // Face down the aisle for a visible swing in front of those desks.
 state().lookDownAisle()
 p.pos.set(0,0,2.65);kim.pos.set(0,0,1.89);step(2)
 tap('KeyB')
 hit();assert.equal(p.swing.style,'sweep')
 const outgoing=p.swing
 step(4)
 const watching=staff.filter(o=>o.witness?.style==='shield')
 assert.ok(watching.length&&watching.length<=3)
 assert.ok(watching.every(o=>!o.responder&&!o.count))
 hit();until(()=>p.swing?.style==='overhead')
 assert.ok(outgoing.t>=.825,'retain the entire follow-through before the queued strike')
 assert.equal(kim.hp,82)
 until(()=>p.swing.t>=.23)
 const head=p.club.localToWorld(p.pos.clone().set(.065,-.995,0)).project(camera)
 const hand=p.limbs[0].hand.getWorldPosition(p.pos.clone()).project(camera)
 for(const v of [hand,head])assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z>0&&v.z<1,v.toArray().join())
 assert.ok(state().cinema&&p.root.visible)
 tap('KeyB')
 until(()=>!p.swing)
 assert.equal(kim.hp,34)
 assert.equal(kim.tumble,'fold')
 kick();assert.equal(p.swing.style,'outward')
 until(()=>!p.swing)
 key('KeyQ');hit();up('KeyQ')
 assert.equal(p.swing.style,'overhead')
 assert.ok(p.club)
})

test('Breaking an assigned monitor with a club draws the owner out of a chair before pursuit',()=>{
 const {counter,state,use,step,kick,until}=session(false)
 counter();use();step()
 const {p,items,staff,canvas,yaw}=state()
 const owner=staff.find(o=>o.name==='이 사원')
 const monitor=items.find(it=>it.kind==='monitor'&&it.desk?.index===1)
 assert.ok(owner&&monitor&&owner.seatBlend)
 p.pos.set(-2.17,0,-6.49)
 canvas.onpointerdown({pointerType:'touch',pointerId:8,clientX:0,clientY:0})
 canvas.onpointermove({pointerId:8,clientX:(Math.PI-yaw)/.007,clientY:0})
 canvas.onpointerup({pointerId:8})
 step(5);kick()
 assert.equal(p.swing.style,'outward')
 assert.equal(p.swing.glassAim?.prop,monitor)
 until(()=>monitor.broken,24)
 assert.equal(owner.count,1)
 assert.ok(owner.riseAt&&owner.msg.includes('모니터'))
 assert.ok(owner.quietUntil>state().elapsed&&!owner.swing)
 until(()=>!owner.riseAt)
 assert.equal(owner.seatBlend,0)
 const from=owner.pos.clone()
 until(()=>owner.pos.distanceTo(from)>.19)
 assert.equal(state().story.phase,'counter')
})

test('A passerby who lingers attracts a provocation and a jump kick can land after a warning',()=>{
 const {counter,state,step,until}=session(false)
 counter()
 const {p,staff}=state()
 const bully=staff.find(o=>o.name==='박 과장')
 p.pos.set(.62,0,-3.68)
 until(()=>bully.count>0,510)
 assert.ok(bully.msg&&bully.riseAt&&!bully.swing)
 assert.equal(p.hp,94)
 until(()=>!bully.riseAt)
 const flyer=staff.find(o=>o.i===9)
 p.pos.set(0,0,5.54)
 flyer.pos.set(0,0,3.69)
 flyer.seatBlend=0;flyer.riseAt=0;flyer.count=1;flyer.cd=0;flyer.quietUntil=state().elapsed-.01
 step()
 assert.equal(flyer.swing?.type,'날아차기')
 assert.ok(flyer.time>0&&flyer.msg)
 assert.equal(p.hp,94)
 until(()=>flyer.swing?.done,21)
 assert.ok(flyer.body.position.y>1.1)
 assert.ok(p.hp<94)
})

test('Running through a counter drops the guard, reaches 6.65 m/s and does not move into a closed door',()=>{
 const {state,step,until,key,up,walk,stop,use}=session(false)
 use();step(37);walk(true);until(s=>s.story.phase==='confront');stop()
 until(s=>s.story.phase==='counter');step(10)
 key('KeyQ');step(8)
 assert.ok(state().p.block>.75)
 state().lookDownAisle()
 key('ShiftLeft');walk(true);step(7)
 const z=state().p.pos.z
 step(6)
 assert.ok(state().p.sprinting)
 assert.ok(state().p.stance<.01&&state().p.block<.01)
 assert.ok(Math.abs((z-state().p.pos.z)/.198-6.65)<.03)
 up('KeyQ')
 until(s=>s.floors.near(s.p.pos));step(10)
 assert.ok(state().p.pos.z> -8)
})
for(const mobile of [false,true])test('Washrooms and witnesses '+(mobile?'touch':'desktop'),()=>{
 const {headForLift,ride,state,use,step,until}=session(mobile,true)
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
 assert.equal(actor('clean').displayName,'최 여사님 · 60세')
 assert.equal(actor('clean').gender,'female')
 assert.ok(actor('clean').root.scale.y<1)
 door(-4.59)
 assert.match(actor('seat').msg,/볼일/)
 assert.ok(actor('seat').routine.root.visible)
 door(2.24)
 p.pos.set(3.32,0,-20.78);step(2)
 assert.ok(actor('lip').routine.root.visible&&actor('powder').routine.root.visible)
 until(()=>actor('lip').holding&&actor('powder').holding)
 assert.equal(actor('lip').holding.label,'립스틱')
 assert.equal(actor('powder').holding.label,'쿠션 팩트')
 until(()=>items.filter(it=>it.cosmetic&&it.thrower&&!it.dropped).length===2)
 door(4.56)
 assert.match(actor('partner').msg,/자기야/)
 assert.match(actor('date').msg,/회의/)
 // The two hallway employees patrol across z = -19. Use their
 // assigned post to find one, then approach the current position.
 const victim=staff.find(o=>o.home< -19&&!o.seat)
 assert.ok(victim?.hp&&victim.pos.z< -17,'missing hallway employee '+JSON.stringify(staff.filter(o=>!o.seat).map(o=>[o.name,o.pos.toArray(),o.home,o.hp])))
 p.pos.copy(victim.pos)
 p.pos.x-=Math.sign(victim.pos.x)*.82
 assert.ok(floors.valid(p.pos.x,p.pos.z))
 damage(p,victim,'오른훅')
 assert.equal(staff.filter(o=>o.join).length,4)
 assert.ok(staff.some(o=>o.msg==='너 뭐 하는 놈이야!'))
 const runner=staff.find(o=>o.join&&!o.seatBlend),start=runner.pos.clone()
 step(30)
 assert.ok(runner.pos.distanceTo(start)>.3)
})

test('Desktop: pick up the open laptop with both palms, then release, fly and crack only its own display',()=>{
 const {state,counter,step,until,tap,use,hit,byId,key,up}=session(false)
 counter()
 state().lookDownAisle()
 const {p,items}=state()
 // The gap between the player's chair and the central aisle.
 p.pos.set(-1.55,0,3.48);step(4)
 for(let i=0;i<10&&!byId('tip').textContent.includes('노트북');i++){tap('KeyR');step()}
 assert.match(byId('tip').textContent,/노트북/)
 use()
 const held=state().holding
 assert.equal(held?.kind,'laptop')
 assert.ok(held.owner===p&&!held.mount&&!held.b)
 const other=items.find(it=>it.kind==='laptop'&&it!==held)
 const intact=held.node.children[1].material
 assert.ok(other.node.children[1].material===intact)
 step(31)
 assert.ok(held.node.position.y>1.84)
 function hands(){
  for(const limb of p.limbs){
   const point=limb.hand.localToWorld(p.pos.clone().set(0,-.056,0))
   held.node.worldToLocal(point)
   assert.ok(Math.abs(Math.abs(point.x)-.238)<.003&&Math.abs(point.y)<.003&&Math.abs(Math.abs(point.z)-.013)<.003)
  }
 }
 hands()
 // At the desk the laptop hits an obstacle on the first physics tick.
 // Sidestep into the aisle to exercise free flight before the next impact.
 key('KeyD');until(()=>p.pos.x>-.25,50);up('KeyD');step(10)
 hands();hit();step(7);hands()
 until(s=>!s.holding,12)
 assert.ok(held.live&&!held.owner&&!held.dropped&&held.thrower===p)
 assert.equal(held.b.shapes.length,2)
 assert.ok(held.b.velocity.z<0)
 const release=held.node.position.clone()
 until(()=>held.broken,65)
 assert.ok(held.node.position.distanceTo(release)>.24)
 assert.ok(held.screenHit&&held.node.children[1].material!==intact)
 assert.ok(!other.broken&&other.node.children[1].material===intact)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+': two separate kicks crack and collapse a desk, spilling its props without pulling down an adjacent laptop',()=>{
 const {state,counter,kick,step,until,byId}=session(mobile)
 counter()
 const {p,items}=state()
 state().lookDownAisle();p.pos.set(-1.55,0,3.48);step(4)
 kick()
 const d=p.swing.glassAim?.desk
 assert.ok(d&&d.level===0)
 const objects=items.filter(it=>Math.abs(it.node.position.x-d.x)<1.03&&Math.abs(it.node.position.z-d.z)<.49&&it.node.position.y>.755)
 const laptop=objects.find(it=>it.kind==='laptop')
 const neighbor=items.find(it=>it.kind==='laptop'&&it!==laptop)
 assert.ok(laptop?.mount&&neighbor?.mount)
 until(()=>d.level===1,18)
 assert.ok(d.lines.visible&&laptop.mount&&!laptop.b)
 assert.equal(byId('hit').textContent,'책상 균열')
 until(()=>!p.swing,30)
 kick()
 assert.ok(p.swing.glassAim?.desk===d)
 until(()=>d.level===2,18)
 assert.ok(laptop.debris&&laptop.b&&!laptop.mount&&!laptop.owner)
 assert.ok(objects.some(it=>it.coffee&&!it.full&&it.b&&it.debris))
 assert.ok(objects.some(it=>it.label==='서류철'&&it.debris&&it.b))
 step(32)
 assert.ok(d.top.position.y<.34&&d.collider.position.y<0)
 assert.ok(d.fragments?.visible&&!d.top.visible&&d.fragments.children.length===2)
 for(const piece of d.fragments.children){
  const attr=piece.geometry.attributes.position,point=p.pos.clone()
  let low=Infinity
  for(let i=0;i<attr.count;i++)low=Math.min(low,piece.localToWorld(point.fromBufferAttribute(attr,i)).y)
  assert.ok(low>=.008&&low<.035,'fragment floor clearance '+low)
 }
 assert.ok(!state().blocks.includes(d.rect)&&d.collapsed)
 assert.ok(laptop.node.position.y<.72)
 assert.ok(!neighbor.b&&neighbor.mount&&!neighbor.broken)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | coffee restores club, chair pickup bypasses door, direct heel kick',()=>{
 const {state,step,counter,use,until,tap,byId,walk,stop}=session(mobile)
 const button=(code,id)=>mobile?byId(id).onpointerdown({preventDefault(){}}):tap(code)
 const quick=()=>button('KeyF','quickItem')
 counter()
 const {p,club,kim,floors,items}=state()
 use();step()
 assert.ok(p.club===club)
 button('KeyH','drink')
 const cup=state().holding
 assert.equal(cup?.kind,'coffee')
 assert.ok(!p.club&&state().drinking.resume)
 until(s=>!s.drinking)
 assert.ok(!state().holding&&cup.empty&&p.hp===p.maxHP)
 assert.ok(p.club===club)
 use();step()
 assert.ok(!p.club)

 // Leave the window diagonally, clearing the first desk before going straight.
 state().lookDownAisle(.48);walk(true);until(()=>p.pos.x>-.43)
 state().lookDownAisle();until(()=>floors.near(p.pos));stop()
 const door=floors.near(p.pos)
 const chairs=items.filter(it=>it.kind==='chair'&&!it.owner&&!it.live)
 const place=()=>{
  const chair=chairs.shift()
  chair.node.position.set(p.pos.x,.558,p.pos.z-.76)
  step()
  assert.equal(state().action,'door')
  assert.equal(byId('quickItem').hidden,false)
 }
 // Keep a non-chair candidate by the door, too. Ordinary E still opens
 // the door, while the explicit furniture action picks the chair first.
 const book=items.find(it=>it.label==='책'&&!it.owner&&!it.live)
 book.node.position.set(p.pos.x,.81,p.pos.z-.41)
 for(const opened of [false,true]){
  place()
  assert.equal(door.open,opened)
  quick()
  const chair=state().holding
  assert.equal(chair?.kind,'chair')
  step(26)
  assert.equal(door.open,opened)
  assert.ok(!door.moving&&chair.node.position.y>1.94)
  quick()
  assert.ok(chair.dropped&&!state().holding)
  assert.equal(door.open,opened)
  use();step(27)
  assert.equal(door.open,!opened)
 }
 place()
 button('KeyR','next');step()
 assert.equal(state().action,'pick')
 use()
 assert.equal(state().holding?.kind,'chair')
 assert.ok(!door.open&&!door.moving)
 quick()
 assert.ok(!state().holding)
 p.pos.copy(kim.pos);p.pos.z+=.985;step()
 const hp=kim.hp
 if(mobile)assert.equal(byId('turn').hidden,false)
 button('KeyT','turn')
 assert.equal(p.swing?.type,'뒤돌려차기')
 assert.ok(p.swing.spin&&!p.swing.airborne&&p.swing.target===kim)
 until(()=>p.swing?.done)
 assert.equal(kim.hp,hp-30)
})

test('A real chair dropped in the track prevents closing until it is carried away',()=>{
 const {counter,state,step,tap,use,byId,until}=session(false)
 counter()
 state().lookDownAisle()
 const {p,floors,items}=state()
 const chair=items.find(it=>it.kind==='chair'&&Math.abs(it.node.position.x+2.17)<.02&&Math.abs(it.node.position.z-3.05)<.02)
 p.pos.copy(chair.node.position);p.pos.y=0;p.pos.z+=.81;step()
 tap('KeyF')
 assert.ok(state().holding===chair)
 step(29)
 p.pos.set(0,0,-7);step()
 const door=floors.near(p.pos)
 use();until(()=>door.open)
 p.pos.set(.43,0,door.z+.54);step(6)
 tap('KeyF')
 assert.ok(chair.b&&chair.dropped&&!state().holding)
 p.pos.z=door.z+1;step(72)
 assert.match(byId('tip').textContent,/문턱/)
 assert.equal(byId('quickItem').hidden,false)
 use();step(29)
 assert.ok(door.open&&!door.moving)
 tap('KeyF')
 assert.ok(state().holding===chair)
 step(28)
 use();step(29)
 assert.ok(!door.open&&!door.moving&&state().holding===chair)
})

for(const mobile of [false,true])test((mobile?'Touch':'Keyboard')+' | uninterrupted commute from desk to apartment via the crosswalk',()=>{
 const {headForLift,ride,byId,state,walk,stop,step,key,up,use,until}=session(mobile)
 headForLift();ride(1)
 const {p,floors}=state()
 function right(x){
  if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:120,clientY:333})
  else key('KeyD')
  until(()=>p.pos.x>=x,350)
  if(mobile)stop();else up('KeyD')
 }
 function forward(z){
  walk(true);until(()=>p.pos.z<z,500);stop()
 }
 forward(-27.12)
 right(.97);forward(-35.97);right(3.94);forward(-45.1)
 assert.equal(byId('where').textContent,'회사 앞')
 assert.equal(state().lobby.active,false)
 forward(-52);assert.equal(byId('where').textContent,'횡단보도')
 forward(-61.84);right(19.97);forward(-63.71)
 assert.equal(state().action,'frontDoor')
 assert.equal(floors.valid(20,-65),false)
 use();step(22)
 assert.equal(floors.valid(20,-65),true)
 walk(true);until(s=>s.ended);stop()
 assert.equal(byId('homecoming').hidden,false)
 assert.equal(byId('homeAddress').textContent,'새봄빌라 101호')
 assert.equal(floors.route.complete,true)
 assert.equal(byId('dayEnd').hidden,true)
 assert.equal(byId('where').textContent,'우리 집')
 assert.equal(p.hp,94)
 assert.equal(floors.valid(20,-71.24),false)
 assert.equal(floors.valid(17,-65),false)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | collar lift holds both lapels, allows release and restores standing AI',()=>{
 const {state,step,until,counter,use,byId,walk,stop}=session(mobile)
 counter()
 const {p,kim,camera,staff}=state()
 assert.equal(state().action,'club')
 // Face the aisle and let the opening golf pickup priority expire.
 state().lookDownAisle();step(24)
 const actor=staff.find(o=>!o.seat&&!o.golf&&!o.role)
 p.pos.set(0,0,5.825)
 actor.pos.set(0,0,5.17)
 actor.home=5.17
 actor.root.rotation.y=Math.PI
 step(2)
 assert.equal(state().action,'grab')
 const hp=actor.hp,heading=camera.quaternion.clone()
 use()
 step(21)
 assert.equal(state().action,'letGo')
 assert.match(byId('tip').textContent,/내려놓기/)
 assert.ok(actor.body.position.y>1.054&&actor.msg.includes('멱살'))
 const pos=p.pos.clone()
 for(const l of p.limbs){
  const grip=l.hand.localToWorld(p.pos.clone().set(0,-.062,0))
  const lapel=actor.torso.localToWorld(p.pos.clone().set(-l.j*.077,.476,.126))
  assert.ok(grip.distanceTo(lapel)<.015,'palm gap '+grip.distanceTo(lapel))
 }
 for(const l of actor.limbs)assert.ok(l.shoe.getWorldPosition(p.pos.clone()).y>.2)
 walk(true);step(4);stop()
 assert.ok(p.pos.distanceTo(pos)>.08&&actor.pos.z<5.09)
 assert.ok(Math.abs(actor.pos.distanceTo(p.pos)-.652)<.008)
 if(!mobile)use()
 until(s=>s.action!=='letGo',83)
 assert.ok(actor.count&&!actor.down&&actor.hp===hp&&actor.body.position.y<.95)
 assert.ok(camera.quaternion.angleTo(heading)<1e-6)
})

test('Broken exterior bay | carry, throw on click and walk through the same opening',()=>{
 const {state,counter,step,stop,use,walk,until,hit,byId}=session(false)
 counter()
 const {p,staff,windows,camera,lookOut,canWindowThrow,playerFell,smashBay,nearbyOpening}=state()
 const actor=staff.find(o=>!o.seat&&!o.golf&&!o.role)
 lookOut()
 p.pos.set(.7,0,7.35)
 walk(true);step(6);stop()
 assert.ok(!playerFell()&&p.pos.z<7.53)
 assert.equal(nearbyOpening(),null)
 p.pos.set(.7,0,5.11)
 actor.pos.set(.7,0,5.765)
 actor.home=5.765
 actor.root.rotation.y=Math.PI
 step(2)
 assert.equal(state().action,'grab')
 use();step(20)
 assert.equal(state().action,'letGo')
 assert.equal(canWindowThrow(),false)
 assert.ok(smashBay()&&windows[5].broken)
 assert.ok(Math.abs(nearbyOpening().x-.7)<.001)
 walk(true);step(15);stop()
 assert.ok(canWindowThrow())
 const facing=camera.quaternion.clone()
 hit();step(5)
 assert.ok(actor.windowFlight&&actor.hp===0&&actor.record.windowGone)
 assert.equal(canWindowThrow(),false)
 assert.ok(p.hp&&camera.quaternion.angleTo(facing)<.00001)
 until(()=>!actor.windowFlight)
 assert.ok(!actor.root.visible&&!actor.floor.visible&&actor.pos.z>8&&actor.pos.y< -6)
 walk(true)
 until(()=>playerFell())
 assert.ok(!state().ended&&!p.hp)
 until(s=>s.ended)
 assert.ok(playerFell()&&p.pos.z>8&&p.pos.y< -6&&p.fall===1)
 assert.equal(byId('hp').textContent,'0 HP')
})
for(const mobile of [false,true])test((mobile?'Touch':'Keyboard')+': lobby exit, street encounters and homecoming',()=>{
 const {byId,state,step,until,key,up,walk,stop,ride,use,headForLift}=session(mobile)
 headForLift()
 ride(1)
 const {guards,p,damage}=state()
 assert.equal(guards.length,3)
 // Follow the aisle past the clients, then go around reception.
 function rightTo(x){
  if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:121,clientY:333})
  else key('KeyD')
  until(()=>p.pos.x>=x,60)
  if(mobile)stop()
  else up('KeyD')
 }
 walk(true);until(()=>p.pos.z< -27.2);stop()
 rightTo(.96)
 walk(true);until(()=>p.pos.z< -35.8);stop()
 rightTo(3.59)
 walk(true);until(()=>p.pos.z< -39.8);stop()
 assert.notEqual(state().action,'street')
 // Stage the final blows through the normal damage and ragdoll handlers.
 for(const guard of guards){
  guard.hp=1
  damage(p,guard,'사격')
 }
 step(12)
 const hp=p.hp
 assert.equal(state().action,'street')
 const prompt=()=>byId(mobile?'sit':'primaryLabel').textContent
 assert.equal(prompt(),'건물 밖으로')
 use();assert.equal(byId('roadLoad').hidden,false);until(()=>byId('roadLoad').hidden)
 assert.equal(p.pos.z,-64)
 assert.equal(state().guards.length,0)
 assert.equal(state().staff.length,11)
 assert.equal(state().lobby.active,false)
 assert.equal(p.hp,hp)
 assert.match(byId('where').textContent,/가온로/)
 assert.match(byId('tip').textContent,/101동/)
 function run(){
  if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:77,clientY:272})
  else{key('ShiftLeft');walk(true)}
 }
 function pause(){stop();if(!mobile)up('ShiftLeft');step(2)}
 run()
 const visited=new Set()
 for(let n=0;n<8;n++){
  until(s=>s.action==='talk',150)
  pause()
  const person=state().staff.find(o=>o.label===prompt()&&!visited.has(o))
  assert.ok(person,prompt())
  visited.add(person)
  assert.equal(person.msg,person.line)
  assert.equal(prompt(),person.label)
  use();step(3)
  assert.equal(person.msg,person.answer)
  assert.ok(person.answered)
  assert.equal(state().chat.current?.text,person.answer)
  run()
 }
 until(s=>s.action==='home')
 pause()
 assert.equal(prompt(),'공동현관 열기')
 assert.equal(state().ended,false)
 use();step(3)
 assert.equal(state().ended,true)
 assert.equal(byId('homecoming').hidden,false)
 assert.match(byId('journey').textContent,/12명/)
 assert.equal(p.hp,hp)
})

for(const mobile of [false,true])test('7F '+(mobile?'touch':'PC')+' challenge and collect automatic',()=>{
 const {byId,state,step,until,walk,stop,use,ride,headForLift,key,jump}=session(mobile)
 headForLift()
 const panel=n=>byId('landings').children.find(b=>b.dataset.level===n).lastChild.textContent
 assert.equal(panel(7),'11명')
 ride(7)
 assert.equal(state().staff.length,11)
 assert.ok(state().board.root.visible)
 assert.equal(state().items.length,0)
 assert.ok(!state().blocks.some(b=>b.station||b.item))
 walk(true);until(s=>s.floors.near(s.p.pos));use()
 until(s=>s.staff[0].count>0)
 assert.match(state().staff[0].msg,/소식 들었다/)
 assert.ok(state().staff.every(o=>o.count))
 // Sprint into the opening and roll through the director blocking the aisle.
 stop()
 if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:77,clientY:275})
 else {key('ShiftLeft');walk(true)}
 until(s=>s.p.pos.z> -3.69)
 jump();step(2);jump()
 assert.ok(state().p.roll)
 until(s=>s.nearKit);stop()
 until(s=>!s.p.roll);assert.equal(state().action,'kit')
 use();step(26)
 assert.ok(state().lobby.found&&state().gunMode&&!state().board.weapon.visible)
 assert.ok(state().automatic&&state().rounds===80)
 assert.ok(state().board.weapon.position.y<.7)
 const canvas=state().canvas,e={pointerId:3,pointerType:mobile?'touch':'mouse',clientX:90,clientY:212}
 canvas.onpointerdown(e)
 canvas.onpointermove({...e,clientX:90+Math.PI/.007})
 canvas.onpointerup(e)
 if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:77,clientY:275})
 else {key('ShiftLeft');walk(true)}
 jump();step(2);jump();step(24)
 until(s=>s.floors.choosing||!s.p.hp,180);stop()
 assert.ok(state().p.hp,'health '+state().p.pos.toArray())
 ride(2)
 assert.equal(state().staff.length,15)
 assert.ok(state().items.length>20)
 assert.ok(state().blocks.some(b=>b.station))
 walk(true);until(s=>s.p.pos.z> -21.95);stop()
 walk(false);until(s=>s.floors.choosing);stop()
 ride(1);assert.ok(state().lobby.found)
})

for(const input of ['Space + LMB','W + Space + T','Touch jump + turn'])test(input+' traces three distinct forward contacts and misses a distant and rear opponent',()=>{
 const touch=input.startsWith('Touch'),moving=input.startsWith('W')
 const {state,counter,walk,stop,tap,hit,jump,step,byId}=session(touch)
 counter();state().lookDownAisle()
 const {p,staff,yaw}=state()
 p.pos.set(0,0,5.75)
 const row=[...staff.filter(o=>!o.seat&&!o.golf),staff.find(o=>o.golf),staff.find(o=>o.seat)]
 const hp=row.map(o=>o.hp)
 const arc=[[-.71,1.01],[0,1.01],[.71,1.01],[0,1.91],[Math.PI,1.01]]
 row.forEach((o,i)=>{
  const [a,d]=arc[i]
  o.pos.set(d*Math.sin(a),0,5.75-d*Math.cos(a))
  o.seat=null;o.seatBlend=o.riseAt=0;o.count=1;o.quietUntil=state().elapsed+4;o.cd=5
 })
 step(2)
 if(moving)walk(true)
 jump();step()
 assert.equal(p.stationaryJump,!moving)
 if(touch){
  assert.equal(byId('turn').hidden,false)
  assert.equal(byId('turn').textContent,'점프 회전킥')
  byId('turn').onpointerdown()
 }else if(moving){tap('KeyT');stop()}
 else hit()
 const attack=p.swing
 assert.ok(attack?.airborne&&attack.sweeping&&attack.type==='되돌려차기')
 const contacts=[],start=state().elapsed
 for(let i=0;i<42&&p.swing;i++){
  step()
  for(let j=0;j<row.length;j++){
   const o=row[j]
   if(o.hp!==hp[j]&&!contacts.some(c=>c.i===j))contacts.push({i:j,t:attack.t,elapsed:state().elapsed-start,d:o.pos.distanceTo(p.pos),tumble:o.tumble})
  }
 }
 assert.equal(attack.struck,3)
 assert.deepEqual(row.map((o,i)=>hp[i]-o.hp),[34,34,34,0,0])
 assert.deepEqual(contacts.map(c=>c.i),[2,1,0])
 assert.ok(contacts.every(c=>c.d>.86&&c.d<1.13&&c.elapsed>.22&&c.elapsed<.56))
 assert.ok(contacts[0].t<contacts[1].t&&contacts[1].t<contacts[2].t)
 assert.ok(contacts.every(c=>c.t>=.345&&c.t<=.795&&c.tumble==='spin'))
 assert.ok(row[0].pos.x<-.71&&row[2].pos.x>.71)
 assert.match(byId('hit').textContent,/점프 회전킥 · 3명 적중/)
 assert.equal(state().yaw,yaw)
})

for(const [mobile,moving] of [[false,false],[true,false],[true,true]])test((mobile?'Touch':'PC')+(moving?' advance':'')+' | jump into a two-foot dropkick, one contact, shoulder landing and buffered roll',()=>{
 const {state,counter,step,jump,kick,hit,until,walk,stop,byId}=session(mobile)
 counter();state().lookDownAisle();step(8)
 const {p,kim,camera}=state(),heading=camera.quaternion.clone()
 p.pos.set(0,0,5.38);kim.pos.set(0,0,3.48)
 kim.root.rotation.y=.43;kim.cd=5
 if(moving)walk(true)
 jump();step(7)
 const at=p.body.position.y
 assert.ok(at>1.27)
 assert.equal(byId('special').textContent,'드롭킥')
 if(moving){hit();stop()}else kick()
 const s=p.swing
 assert.ok(s.dive&&s.airborne&&s.target===kim)
 assert.equal(s.type,'날아차기')
 assert.equal(state().air,0)
 step()
 assert.ok(Math.abs(p.body.position.y-at)<.13,'transition continues the jump')
 until(()=>s.done)
 assert.ok(s.landed&&kim.down&&p.down)
 assert.equal(kim.hp,80)
 assert.equal(kim.tumble,'dive')
 const soles=p.limbs.map(l=>l.shoe.localToWorld(p.pos.clone().set(0,-.037,.16)))
 assert.ok(soles.every(f=>f.y>1.09&&f.distanceTo(kim.pos.clone().setY(f.y))<.36),'both shoes reach the jacket')
 assert.ok(soles[0].distanceTo(soles[1])>.115)
 assert.ok(Math.abs(kim.root.rotation.y-.43)<.01,'the first contact does not snap the victim around')
 kick();hit();step(3)
 assert.equal(p.swing,s);assert.equal(kim.hp,80)
 walk(true);jump();step(2);jump();stop()
 assert.ok(s.rollOut&&!p.roll)
 until(()=>p.roll)
 assert.ok(!p.swing&&!p.down&&p.roll.windup)
 assert.ok(p.body.position.y<.44,'roll starts from the floor')
 until(()=>!p.roll)
 assert.ok(p.body.position.y>.71)
 assert.ok(camera.quaternion.angleTo(heading)<1e-6)
})

for(const mobile of [false,true])for(const style of ['sweep','outward'])test((mobile?'Touch':'PC')+' | side view keeps the full iron and both grips in frame through the '+style+' backswing',()=>{
 const {state,step,counter,use,tap,byId,hit,kick}=session(mobile)
 counter();step(8);use();state().lookDownAisle();step(3)
 const {p,kim,camera,club}=state()
 p.pos.set(0,0,5.42);kim.pos.set(0,0,3.68)
 p.root.rotation.y=Math.PI;kim.root.rotation.y=.04;kim.cd=6
 step(5)
 if(mobile){
  byId('view').onpointerdown({timeStamp:100})
  byId('view').onclick({timeStamp:710})
 }else tap('KeyB')
 if(style==='sweep')hit();else kick()
 assert.ok(state().cinema&&p.swing.style===style)
 let frames=0
 while(p.swing&&frames<35){
  step()
  if(!p.swing)break
  frames++
  const head=club.localToWorld(p.pos.clone().set(.065,-.995,0))
  const hands=p.limbs.map(l=>l.hand.getWorldPosition(p.pos.clone()))
  for(const v of [head,...hands]){
   v.project(camera)
   assert.ok(Math.abs(v.x)<.96&&Math.abs(v.y)<.96&&v.z>0&&v.z<1,v.toArray().join())
  }
 }
 assert.ok(frames>=20&&!p.swing)
 assert.equal(kim.hp,style==='sweep'?82:84)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | collar fast travel keeps both hands attached and decelerates when released',()=>{
 const {state,step,counter,use,byId,key,up,walk,stop}=session(mobile)
 counter()
 // Face the aisle and let the opening golf pickup priority expire.
 state().lookDownAisle();step(24)
 const {p,staff,camera}=state()
 const actor=staff.find(o=>!o.seat&&!o.golf&&!o.role)
 p.pos.set(0,0,5.825);actor.pos.set(0,0,5.17);actor.home=5.17;actor.root.rotation.y=Math.PI
 step(2)
 assert.equal(state().action,'grab')
 const view=camera.quaternion.clone()
 use();step(21)
 assert.equal(state().action,'letGo')
 const base=p.pos.z
 walk(true);step(5);stop()
 const walkSpeed=(base-p.pos.z)/(.033*5)
 assert.ok(walkSpeed>1.25&&walkSpeed<1.60)
 if(mobile)byId('stick').onpointerdown({pointerId:3,clientX:77,clientY:273})
 else{key('ShiftRight');walk(true)}
 let previous=p.pos.z,maxSpeed=0,maxGap=0
 for(let i=0;i<16;i++){
  step()
  maxSpeed=Math.max(maxSpeed,(previous-p.pos.z)/.033)
  previous=p.pos.z
  assert.equal(state().action,'letGo')
  assert.ok(Math.abs(actor.pos.distanceTo(p.pos)-.652)<.008)
  for(const l of p.limbs){
   const grip=l.hand.localToWorld(p.pos.clone().set(0,-.062,0))
   const lapel=actor.torso.localToWorld(p.pos.clone().set(-l.j*.077,.476,.126))
   maxGap=Math.max(maxGap,grip.distanceTo(lapel))
  }
 }
 assert.ok(maxSpeed>2.48&&maxSpeed<3.17,'carry speed '+maxSpeed)
 assert.ok(maxGap<.024,'lapel gap '+maxGap)
 stop();if(!mobile)up('ShiftRight')
 const stopped=p.pos.z
 step(4);assert.ok(Math.abs(p.pos.z-stopped)<.001)
 assert.ok(camera.quaternion.angleTo(view)<1e-6)
 assert.equal(state().action,'letGo')
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | dedicated chair action seats and stands without using the door key',()=>{
 const {state,counter,step,tap,byId,until}=session(mobile)
 counter()
 const {p,items}=state()
 const chair=items.find(it=>it.kind==='chair'&&Math.abs(it.node.position.x+2.17)<.02&&Math.abs(it.node.position.z-3.05)<.02)
 p.pos.set(chair.node.position.x+.87,0,chair.node.position.z)
 step(2)
 if(mobile){assert.equal(byId('crouch').textContent,'의자 앉기');byId('crouch').onpointerdown()}
 else{assert.equal(byId('seatAction').hidden,false);tap('KeyC')}
 assert.ok(state().seated&&state().seating>0)
 assert.ok(p.pos.distanceTo(chair.node.position)>.6)
 until(s=>s.seating===0,24)
 assert.ok(Math.hypot(p.pos.x-chair.node.position.x,p.pos.z-chair.node.position.z)<.001)
 if(mobile)byId('sit').onpointerdown({preventDefault(){}})
 else tap('KeyC')
 until(s=>!s.seated,10);step(39)
 assert.ok(p.pos.x>chair.node.position.x+.7)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | three wooden clubs on the floor, pickup and full motion contact',()=>{
 const {state,counter,step,use,hit,byId,until}=session(mobile)
 counter()
 const {p,kim,rack}=state()
 for(const [x,z] of [[-.82,5.95],[.82,-5.35],[-5.65,.2]]){
  const q=p.pos.clone().set(x,0,z)
  assert.equal(rack.closest(q,()=>true)?.node.userData.kind,'bat')
 }
 p.pos.set(.82,0,-5.35);step(2)
 assert.ok(state().action==='club'||state().action==='grab')
 use();step()
 assert.equal(p.club?.userData.kind,'bat')
 state().lookDownAisle()
 p.pos.set(0,0,5.42);kim.pos.set(0,0,3.68);kim.cd=6
 step(2);hit()
 assert.equal(p.swing?.weapon?.userData.kind,'bat')
 until(()=>kim.hp<120,35)
 assert.equal(kim.hp,84)
 assert.ok(!byId('actionProgress').hidden)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | A group receives different approach slots and closes from both sides of the office',()=>{
 const {state,counter,step}=session(mobile)
 counter()
 const {p,staff,flanks}=state()
 p.pos.set(0,0,-6.45)
 const foes=staff.filter(o=>!o.golf&&!o.role).slice(0,4)
 const points=[[-2.38,-6.5],[2.4,-6.7],[-.22,-3.6],[.45,-7.2]]
 foes.forEach((o,i)=>{
  o.pos.set(points[i][0],0,points[i][1])
  o.seatBlend=o.riseAt=0;o.count=1;o.quietUntil=0;o.nextThrow=1000;o.cd=8;o.lost=false;o.responder=false
 })
 step(18)
 const slots=foes.map(o=>flanks.slots().get(o)).filter(Boolean)
 assert.ok(slots.length>=3)
 assert.equal(new Set(slots.map(s=>s.i)).size,slots.length)
 assert.ok(foes.some(o=>o.pos.x<-.65)&&foes.some(o=>o.pos.x>.65))
 assert.ok(foes.filter(o=>o.pos.distanceTo(p.pos)<2.3).length>=2)
 // Advance the real enemy AI through attack start and contact, not
 // just target assignment. Record attackers' actual relative positions.
 for(const o of foes){o.cd=0;o.join=false;o.nextThrow=10000}
 const bearings=new Map(),health=p.hp
 for(let i=0;i<160&&p.hp>0;i++){
  step()
  for(const o of foes)if(o.swing?.target===p&&!bearings.has(o)){
   bearings.set(o,Math.atan2(o.pos.x-p.pos.x,o.pos.z-p.pos.z))
  }
  if(p.hp<health&&bearings.size>=3)break
 }
 assert.ok(p.hp<health,'attack reaches the player')
 const angles=[...bearings.values()]
 assert.ok(angles.some(a=>angles.some(b=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))>1.1)), 'separate actual attack bearings '+angles)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | delayed reflection, two staff first, coffee wave and corridor response',()=>{
 const {state,step,until,counter,hit,byId}=session(mobile)
 counter()
 const {p,kim,staff,waves,items}=state()
 assert.equal(byId('objective').dataset.mode,'counter')
 assert.match(byId('objectiveText').textContent,/한 대 쳐보세요/)
 assert.equal(byId('counterKeys').hidden,false)
 hit();until(()=>waves.stage===1)
 step(1);assert.equal(byId('objective').dataset.mode,'danger')
 assert.match(byId('objectiveText').textContent,/몰려옵니다/)
 const first=staff.filter(o=>waves.group(o)===1)
 const second=staff.filter(o=>waves.group(o)===2)
 const third=staff.filter(o=>waves.group(o)===3)
 const outside=staff.filter(o=>waves.group(o)===4)
 assert.equal(first.length,3)
 assert.equal(second.length,2)
 assert.equal(first.filter(o=>o.count>0).length,3)
 assert.ok([...second,...third,...outside].every(o=>!o.count))
 // Stage defeat state for deterministic coverage. Subsequent pickup,
 // throw, chair exit, nav & combat are the actual scene update loop.
 for(const o of first){o.hp=0;o.down=o.flight=0;o.swing=null}
 step(8);assert.equal(waves.stage,1)
 until(()=>waves.stage===2,60)
 assert.equal(second.filter(o=>o.join&&o.count).length,2)
 assert.ok(third.every(o=>!o.count)&&outside.every(o=>!o.count))
 const thrower=second.find(o=>o.waveCoffee)
 assert.ok(thrower?.waveCoffee==='seek')
 // Player waits in the aisle; the actor must get a real coffee cup and launch it.
 p.pos.set(0,0,4.72)
 until(()=>items.some(it=>it.kind==='coffee'&&it.thrower===thrower&&!it.dropped&&it.b),280)
 assert.ok(items.some(it=>it.kind==='coffee'&&it.thrower===thrower&&!it.full))
 for(const o of second){o.hp=0;o.down=o.flight=0;o.swing=null}
 until(()=>waves.stage===3,120)
 assert.ok(third.every(o=>o.join&&o.count)&&outside.every(o=>!o.count))
 for(const o of third){o.hp=0;o.down=o.flight=0;o.swing=null}
 until(()=>waves.stage===4,60)
 assert.ok(outside.every(o=>o.join&&o.count))
 const z=outside[0].pos.z
 step(85)
 assert.ok(outside.some(o=>o.pos.z>z+.4))
})

for(const mobile of [false,true])test((mobile?'Mobile':'PC')+' opening hook to collar slam',()=>{
 const {state,until,counter,hit,step,use}=session(mobile)
 counter()
 const {kim}=state()
 hit()
 until(s=>s.story.phase==='brawl')
 const hp=kim.hp
 until(s=>s.action==='grab'&&!s.p.swing,40)
 use()
 until(s=>s.action==='letGo',10)
 step(24)
 hit()
 until(()=>kim.down>0,25)
 assert.equal(kim.hp,hp-28)
 assert.equal(kim.react,'내동댕이')
 assert.notEqual(state().action,'letGo')
 until(s=>s.items.some(it=>it.kind==='coffee'&&it.thrower?.incidentGroup===1&&!it.dropped&&it.b),210)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | staff grab can be broken with the context action',()=>{
 const {counter,state,hit,until,step,use,byId}=session(mobile)
 counter();hit();until(()=>state().story.phase==='brawl');step(22)
 const {p,staff,kim}=state(),o=staff.find(a=>a!==kim&&a.count&&a.hp&&!a.golf)
 p.pos.set(0,0,5.42);o.pos.set(0,0,4.79)
 Object.assign(o,{wantsGrip:true,gripTried:false,cd:0,quietUntil:0,riseAt:0,seatBlend:0,hit:0,swing:null,nextThrow:1e5})
 until(()=>o.grabbing,18);step(10)
 assert.equal(byId('sit').textContent,'뿌리치기')
 use();step()
 assert.ok(!o.grabbing&&o.cd>.5)
})

for(const mobile of [false,true])test((mobile?'Touch':'Keyboard')+' | pause during a full swing freezes contact, resumes once and survives tab changes',()=>{
 const {byId,state,step,counter,use,hit,tap,walk,visibility}=session(mobile)
 counter();use();step(4)
 const {p,kim}=state()
 assert.ok(p.club)
 hit();step(4)
 assert.ok(p.swing?.club)
 const at=state().elapsed,phase=p.swing.t,hp=kim.hp,where=p.pos.clone()
 walk(true)
 if(mobile)byId('pauseGame').click();else tap('KeyP')
 assert.equal(byId('pauseMenu').open,true)
 assert.equal(byId('pauseHp').textContent,p.hp+' HP')
 tap('KeyE');tap('Space');tap('KeyW');hit();step(200)
 assert.equal(state().elapsed,at)
 assert.equal(p.swing.t,phase)
 assert.ok(p.pos.equals(where))
 assert.equal(kim.hp,hp)
 assert.ok(p.club)
 if(mobile)assert.equal(byId('stick').pointer,null)
 byId('pauseMix').click();assert.equal(state().chat.enabled,false)
 byId('pauseGuide').click();step(15)
 assert.ok(byId('guide').open)
 byId('closeGuide').click()
 assert.equal(state().elapsed,at)
 assert.equal(byId('pauseMenu').open,true)
 if(mobile)byId('resumeGame').click();else tap('KeyP')
 assert.ok(!byId('pauseMenu').open)
 step();assert.equal(p.swing.t,phase)
 step(27)
 assert.ok(state().elapsed>at&&kim.hp<hp)
 assert.equal(state().chat.enabled,false)
 visibility(true);step(90);const time=state().elapsed
 visibility(false);step(75)
 assert.ok(byId('pauseMenu').open)
 assert.equal(state().elapsed,time)
 tap('Escape');step(3)
 assert.ok(!byId('pauseMenu').open&&state().elapsed>time)
})

test('Touch | pointer cancellation stops movement without cancelling a separate camera drag',()=>{
 const {counter,state,step,byId}=session(true)
 counter()
 const {canvas,p}=state(),stick=byId('stick')
 const input={pointerId:5,clientX:121,clientY:333}
 stick.onpointerdown(input)
 stick.onpointerdown({...input,pointerId:6,clientX:30})
 assert.equal(stick.pointer,5)
 stick.onpointercancel({pointerId:6})
 const before=p.pos.clone()
 step(4)
 assert.ok(p.pos.distanceTo(before)>.03)
 stick.onpointercancel(input)
 const last=p.pos.clone()
 step(6)
 assert.ok(p.pos.distanceTo(last)<.01)
 const first={pointerType:'touch',pointerId:9,clientX:310,clientY:202}
 const yaw=state().yaw
 canvas.onpointerdown(first)
 canvas.onpointercancel({pointerId:10})
 canvas.onpointermove({...first,clientX:352})
 canvas.onpointerup(first)
 assert.ok(state().yaw>yaw+.24)
 assert.ok(!p.swing)
 state().lookDownAisle()
 p.pos.set(0,0,0);step(2)
 assert.match(byId('waypoint').textContent,/복도 출입문/)
 assert.equal(byId('waypoint').hidden,false)
 p.pos.set(0,0,-10);step(2)
 assert.match(byId('waypoint').textContent,/엘리베이터/)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | worker comeback once, protected recovery and final defeat',()=>{
 const {state,counter,until,step,byId}=session(mobile)
 counter()
 const {p,kim,damage}=state()
 const card=byId('secondWind')
 p.hp=1
 damage(kim,p,'오른훅')
 assert.equal(card.dataset.stage,'out')
 step(30)
 assert.ok(!p.hp&&!state().ended&&p.down>0)
 until(()=>card.dataset.stage==='rise')
 until(()=>p.hp>0)
 assert.equal(p.hp,50)
 assert.equal(card.dataset.stage,'safe')
 damage(kim,p,'발차기')
 assert.equal(p.hp,50)
 until(()=>card.hidden)
 p.hp=1
 damage(kim,p,'발차기')
 until(s=>s.ended)
 assert.equal(p.hp,0)
 assert.ok(card.hidden)
})

for(const mobile of [false,true])for(const released of [false,true])
test((mobile?'Touch':'PC')+' | comeback honors '+(released?'released':'held')+' movement through the fall',()=>{
 const {state,counter,until,step,walk,stop}=session(mobile)
 counter()
 const {p,kim,damage,lookDownAisle}=state()
 p.pos.set(0,0,-3)
 lookDownAisle()
 p.hp=1
 walk(true)
 damage(kim,p,'오른훅')
 step(30)
 assert.equal(p.hp,0)
 assert.equal(p.pos.z,-3)
 if(released)stop()
 until(()=>p.hp>0)
 step(10)
 if(released)assert.equal(p.pos.z,-3)
 else assert.ok(p.pos.z< -3.5)
 stop()
 const z=p.pos.z
 step(6)
 assert.equal(p.pos.z,z)
})

test('Reception recovery, pedestrian hit and courier bag throw',()=>{
 const {headForLift,ride,state,tap,use,hit,step,until,byId}=session(false)
 headForLift();ride(1)
 const {p,guards,damage,lobby,items}=state()
 const cups=items.filter(o=>o.coffee)
 assert.equal(cups.length,2)
 p.pos.set(3.48,0,-30.81);p.hp=42
 step(3);tap('KeyH');until(()=>p.hp===67,90)
 assert.ok(cups[1].absent)
 for(const g of guards){g.hp=1;damage(p,g,'사격')}
 p.pos.set(4,0,-40);step(8)
 use();until(()=>byId('roadLoad').hidden)
 lobby.find()
 const crowd=state().staff
 assert.equal(crowd.filter(o=>o.street==='student').length,5)
 const first=crowd[0]
 p.pos.set(first.pos.x,0,first.pos.z+4)
 tap('KeyG');step(28)
 assert.ok(state().gunMode)
 // Align the offset shoulder camera with the pedestrian as in live play.
 // Standing on the same X no longer aims a shot after the manual sight update.
 state().lookDownAisle();step(3)
 const dx=first.pos.x-p.pos.x,dz=p.pos.z-first.pos.z
 const offset=state().camera.position.x-p.pos.x
 state().lookDownAisle(Math.atan2(dx,dz)-Math.asin(offset/Math.hypot(dx,dz)));step(4)
 const hp=first.hp
 hit();step(2)
 assert.equal(first.hp,hp-26)
 const rider=crowd.find(o=>o.street==='courier')
 p.pos.set(-1,0,-88)
 damage(p,rider,'오른훅')
 until(()=>rider.holding?.kind==='meal',150)
 until(()=>items.some(o=>o.kind==='meal'&&o.thrower===rider&&o.b&&!o.dropped),120)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | automatic hold, reload, stop after refill',()=>{
 const {state,step,headForLift,ride,use,until,tap,byId}=session(mobile)
 headForLift();ride(7)
 const {p,board}=state()
 state().lobby.find()
 p.pos.set(0,0,board.weapon.position.z-.94)
 step(2);use();step(25)
 assert.ok(state().automatic)
 assert.equal(state().gunMode,true);state().lookDownAisle();step(2)
 const button=mobile?byId('jab'):state().canvas
 const e={pointerId:3,button:0,pointerType:mobile?'touch':'mouse',currentTarget:button}
 button.onpointerdown(e)
 until(s=>s.reload>0,550)
 assert.equal(state().rounds,0)
 assert.ok(state().reload>2.96&&state().reload<=3)
 assert.equal(byId('refill').hidden,false)
 assert.match(byId('refillText').textContent,/재충전/)
 step(85)
 assert.equal(state().rounds,0)
 until(s=>s.rounds>0,120)
 assert.equal(byId('refill').hidden,true)
 button.onpointerup(e)
 const r=state().rounds
 assert.equal(r,79)
 step(12);assert.equal(state().rounds,r)
})

test('Police enter through the front and replace fallen officers without adding more rigs',()=>{
 const {state,step,until,headForLift,ride}=session(false)
 headForLift();ride(1)
 const {guards,patrol,p,damage,npcs}=state()
 const n=npcs.length
 for(const g of guards){g.hp=1;damage(p,g,'사격')}
 until(()=>patrol.length===1)
 assert.ok(patrol[0].pos.z< -41.5)
 until(()=>patrol.length===3&&patrol.every(o=>!o.entering),300)
 assert.ok(patrol.every(o=>o.pos.z> -41.5))
 for(let i=0;i<3;i++){
  const first=patrol[i]
  first.hp=1;damage(p,first,'사격')
  until(()=>patrol[i]!==first,180)
  assert.equal(npcs.length,n+3)
  assert.equal(patrol[i].root,first.root)
 }
 assert.equal(guards.length,3)
})

for(const market of [false,true])test('Armed exit deploys a single pursuit team '+(market?'market':'crosswalk'),()=>{
 const {state,step,headForLift,ride,use,until,tap,byId,hit}=session(false)
 headForLift();ride(7)
 const {p,board}=state()
 p.pos.set(0,0,board.weapon.position.z-.94);step(2)
 use();step(24);assert.ok(state().automatic)
 p.pos.set(0,0,-24.72);until(s=>s.floors.choosing)
 ride(1)
 const {guards,damage}=state()
 assert.ok(state().gunMode&&p.gun,'equipped minigun stays out on arrival')
 step(19);hit();step(4)
 assert.equal(state().rounds,79)
 for(const g of guards){g.hp=1;damage(p,g,'사격')}
 p.pos.set(4,0,-40);step(18)
 if(market)use()
 else p.pos.set(4,0,-42)
 until(()=>byId('roadLoad').hidden===false)
 until(()=>byId('roadLoad').hidden)
 assert.ok(p.gun&&state().gunMode)
 assert.equal(state().rounds,79)
 const swat=()=>state().npcs.filter(o=>o.swat)
 until(()=>swat().length===3)
 assert.equal(state().guards.length,market?0:3)
 const before=p.hp
 until(()=>swat().some(o=>o.kickback>0),65)
 assert.equal(p.hp,before-4)
 assert.equal(swat().length,3)
 assert.ok(swat().every(o=>o.gun?.name==='특공대 카빈'&&o.muzzle))
 assert.match(byId('score').textContent,/특공대 50 \/ 50/)
 hit();assert.equal(state().rounds,78)
 if(market){
  p.pos.set(0,0,-141);use();step()
  assert.equal(state().ended,true)
  assert.equal(byId('homeAddress').textContent,'솔빛아파트 101동')
  assert.ok(byId('bossCount').textContent.includes('1 / 7'))
 }
})

for(const mobile of [false,true])test('Story mission gates lift, CEO club and immediate automatic '+mobile,()=>{
 const {state,step,headForLift,ride,use,until,tap,byId,hit,walk,stop}=session(mobile,false,true)
 headForLift()
 assert.equal(byId('assignment').hidden,false)
 tap('Digit7')
 assert.ok(state().floors.choosing)
 ride(2)
 const {p,staff,damage}=state()
 const moon=staff.find(o=>o.secret)
 assert.ok(moon&&moon.name==='문 부장'&&!moon.seat)
 walk(true);until(()=>p.pos.distanceTo(moon.pos)<1.1);stop()
 for(let i=0;moon.hp&&i<18;i++){hit();step(13)}
 assert.ok(!moon.hp&&state().secretCleared)
 walk(false);until(s=>s.floors.choosing);stop()
 assert.ok(byId('assignment').hidden)
 ride(7)
 const {board}=state()
 assert.equal(staff[0].club.userData.kind,'golf')
 p.pos.set(0,0,board.weapon.position.z-.94);step(2);use()
 assert.ok(state().gunMode&&state().rounds===80)
 assert.ok(staff.every(o=>o.ceo?o.club&&!o.gun:o.gun))
 hit()
 assert.equal(state().rounds,79)
 assert.match(byId('bossProgress').textContent,/전 직원/)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | golf prompt and pickup require the visible, grounded shaft within reach',()=>{
 const {counter,state,step,use,byId,tap}=session(mobile)
 counter()
 const {p,club,kim,blocks}=state()
 const pickup=()=>mobile?byId('weaponAction').onpointerdown():tap('KeyU')
 // Misleading old registration point after moving the real model.
 kim.pos.set(-3.1,0,6)
 p.pos.set(.78,0,5.5)
 club.position.set(.84,club.position.y,6.88)
 state().clubSpot.copy(p.pos)
 step(2)
 function absent(){
  assert.notEqual(state().action,'club')
  assert.doesNotMatch(byId('sit').textContent,/골프채 집기/)
  assert.ok(byId('clubMarker').hidden)
  pickup()
  assert.ok(!p.club)
 }
 absent()
 club.position.z=6.08
 club.visible=false;step();absent()
 club.visible=true;club.position.y+=1;step();absent()
 club.position.y-=1
 const chair=[.78,5.81,.3,.05]
 blocks.push(chair);step();absent()
 blocks.splice(blocks.indexOf(chair),1);step()
 assert.equal(state().action,'club')
 assert.equal(byId('sit').textContent,'골프채 집기')
 use();step()
 assert.equal(p.club,club)
 assert.equal(byId('sit').textContent,'골프채 놓기')
 assert.ok(byId('clubMarker').hidden)
 use();step()
 assert.equal(state().action,'club')
 use();step()
 assert.equal(p.club,club)
})

test('A thrown book breaks its target workstation, but the adjoining desk stays intact',()=>{
 const {state,counter,step,tap,use,hit,until,byId}=session(false)
 counter()
 const {p,blocks,items}=state()
 state().lookDownAisle()
 p.pos.set(-1.55,0,3.48);step(4)
 for(let i=0;i<12&&!byId('tip').textContent.includes('다이어리');i++){tap('KeyR');step()}
 use()
 const held=state().holding
 assert.equal(held?.label,'다이어리')
 const desk=blocks.find(r=>r[0]===-2.17&&r[1]===2.1).station
 const neighbor=blocks.find(r=>r[0]===-4.25&&r[1]===2.1).station
 p.pos.set(-2.23,0,4.66)
 step(29);hit()
 until(()=>!state().holding,24)
 assert.equal(held.thrower,p)
 until(()=>desk.collapsed,70)
 assert.ok(!desk.collider.world&&!blocks.includes(desk.rect))
 assert.equal(neighbor.level,0)
 assert.ok(items.some(it=>it.coffee&&it.debris))
})

test('A body launched into a desk collapses it and opens a path',()=>{
 const {state,counter,step}=session(false)
 counter()
 const {p,staff,damage,blocks}=state()
 const d=blocks.find(r=>r.station&&r[0]===2.17&&r[1]===-1.35).station
 const victim=staff.find(k=>!k.seatBlend&&!k.golf&&k.hp)
 victim.pos.set(2.17,0,-2.5)
 p.root.rotation.y=0
 damage(p,victim,'내동댕이')
 step(28)
 assert.ok(d.collapsed&&!blocks.includes(d.rect))
 assert.ok(!d.collider.world&&d.fragments.visible)
 const side=blocks.find(r=>r[0]===-2.18&&r[1]===4.21).station
 const second=staff.find(k=>k!==victim&&!k.seatBlend&&!k.golf&&k.hp)
 second.pos.set(-.92,0,4.21)
 p.root.rotation.y=-Math.PI/2
 damage(p,second,'내동댕이')
 step(28)
 assert.ok(side.collapsed&&!blocks.includes(side.rect))
})

test('A collapsed executive desk drops its pickup at the front and still permits collection',()=>{
 const {state,headForLift,ride,step,use,until}=session(true)
 headForLift();ride(7)
 const {p,staff,damage,blocks,board}=state()
 const desk=blocks.find(r=>r[1]===4.91)
 assert.ok(desk)
 const actor=staff[0]
 actor.pos.set(0,0,3.68)
 p.root.rotation.y=0
 damage(p,actor,'내동댕이')
 step(26)
 assert.ok(!blocks.includes(desk))
 assert.ok(board.weapon.visible&&board.weapon.position.z<4&&board.weapon.position.y<.38)
 p.pos.set(0,0,2.94);step(3)
 assert.equal(state().action,'kit')
 use()
 until(s=>s.automatic,40)
 assert.ok(!board.weapon.visible)
})

test('Meeting and lobby tables use their own footprints, spill drinks and reopen the walkway',()=>{
 const {state,headForLift,ride,step,use}=session(false)
 headForLift();ride(2)
 const {p,staff,floors,damage}=state()
 const fixtures=floors.stationary.filter(r=>r.station).map(r=>r.station)
 const hall=fixtures.filter(d=>d.scope==='hall'),lobby=fixtures.filter(d=>d.scope==='lobby')
 assert.equal(hall.length,4)
 assert.equal(lobby.length,3)
 assert.ok(lobby.every(d=>d.inactive&&!d.collider.world))
 const meeting=hall.find(d=>!d.round)
 const victim=staff.find(o=>o.hp&&!o.golf&&!o.seatBlend)
 victim.pos.set(meeting.x,0,meeting.z+meeting.rect[3]+.65)
 p.root.rotation.y=Math.PI
 damage(p,victim,'내동댕이');step(28)
 assert.ok(meeting.collapsed&&!meeting.collider.world)
 assert.ok(floors.valid(meeting.x,meeting.z,true))
 const cafe=hall.find(d=>d.round)
 const second=staff.find(o=>o.hp&&o!==victim&&!o.golf&&!o.seatBlend)
 second.pos.set(cafe.x+.96,0,cafe.z)
 p.root.rotation.y=-Math.PI/2
 damage(p,second,'내동댕이');step(28)
 assert.ok(cafe.collapsed&&!cafe.collider.world&&cafe.fragments.visible)
 use();step();ride(1)
 const {guards,items}=state()
 assert.ok(hall.every(d=>d.inactive&&!d.collider.world))
 const counter=lobby.find(d=>d.x>0)
 assert.equal(counter.top.getWorldPosition(p.pos.clone()).z,counter.z)
 assert.ok(!floors.valid(counter.x,counter.z,true))
 const guard=guards.find(o=>o.hp)
 guard.pos.set(counter.x,0,counter.z+1.17)
 p.root.rotation.y=Math.PI
 damage(p,guard,'내동댕이');step(28)
 assert.ok(counter.collapsed&&!counter.collider.world&&floors.valid(counter.x,counter.z,true))
 assert.ok(items.some(it=>it.coffee&&!it.full&&it.debris&&it.b))
 assert.ok(items.some(it=>it.coffee&&it.full&&!it.b))
 // The same meshes serve every floor. Damage belongs to the visited floor.
 use();step();ride(3)
 assert.ok(!meeting.collapsed&&meeting.collider.world&&!cafe.collapsed)
 use();step();ride(2)
 assert.ok(meeting.collapsed&&cafe.collapsed&&!meeting.collider.world)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | responders split, fetch separate desk objects and launch in turn',()=>{
 const {state,counter,step,hit,until}=session(mobile)
 counter()
 const {kim,staff,waves,items}=state()
 hit();until(()=>waves.stage===1)
 const first=staff.filter(o=>o!==kim&&waves.group(o)===1)
 const trips=new Map(),throws=new Map()
 let close=false,walked=false
 for(let n=0;n<395;n++){
  step()
  for(const o of first){
   if(o.fetchItem&&!trips.has(o))trips.set(o,o.pos.clone())
   if(o.holding&&trips.get(o)?.distanceTo(o.pos)>.7)walked=true
   if(o.swing&&first.some(k=>k!==o&&(k.fetchItem||k.holding||k.throwTime)))close=true
  }
  for(const it of items)if(first.includes(it.thrower)&&!it.dropped&&it.b&&!throws.has(it.thrower))
   throws.set(it.thrower,{at:state().elapsed,it})
  if(throws.size===2)break
 }
 assert.ok(walked&&close,'a thrower leaves melee to seek a prop')
 assert.equal(throws.size,2)
 const [a,b]=throws.values()
 assert.notEqual(a.it,b.it)
 assert.ok(b.at-a.at>.7)
})

test('A single track intern rushes in, hits, disengages and switches hands in the 3F corridor',()=>{
 const {state,counter,step,hit,until}=session(false)
 counter();hit();until(()=>state().story.phase==='brawl')
 const {staff,p}=state(),runners=staff.filter(o=>o.sprinter)
 assert.equal(runners.length,1)
 const runner=runners[0]
 assert.equal(runner.name,'유 인턴')
 p.pos.set(.22,0,-13.52)
 const before=p.hp
 let speed=0,retreat=0
 const hands=new Set()
 for(let i=0;i<145;i++){
  const start=runner.pos.clone()
  step()
  if(!runner.swing)speed=Math.max(speed,runner.pos.distanceTo(start)/.033)
  if(runner.swing)hands.add(runner.swing.side)
  if(runner.passes===1&&!runner.swing)retreat=Math.max(retreat,runner.pos.distanceTo(p.pos))
  if(hands.size===2&&p.hp<before)break
 }
 assert.ok(speed>6.6,'peak speed '+speed)
 assert.ok(p.hp<before,'the actual strike should land')
 assert.ok(retreat>1.45,'must leave close range '+retreat)
 assert.equal(hands.size,2)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | equipped minigun, HUD, magazine and holster survive elevator trips',()=>{
 const {state,step,headForLift,ride,use,until,byId,tap}=session(mobile)
 headForLift();ride(7)
 const {p,board}=state()
 p.pos.set(0,0,board.weapon.position.z-.94);step(2)
 use();step(10);state().lookDownAisle();step(2)
 const model=p.gun
 assert.ok(model&&p.muzzle)
 const button=mobile?byId('jab'):state().canvas
 const e={pointerId:3,button:0,pointerType:mobile?'touch':'mouse',currentTarget:button}
 button.onpointerdown(e)
 step(20)
 const left=state().rounds
 assert.ok(left>=66&&left<=70,'rounds after .66s '+left)
 button.onpointerup(e)
 p.pos.set(0,0,-24.72);until(s=>s.floors.choosing)
 ride(5);step(6)
 const team=state().staff.filter(o=>o.staffWeapon||o.sprinter==='mz')
 assert.equal(team.length,3)
 assert.ok(team.every(o=>o.onWatch&&o.gun&&!o.club))
 assert.equal(state().rounds,left)
 assert.ok(state().gunMode&&p.gun===model&&p.gun.parent)
 assert.equal(byId('aim').hidden,false)
 button.onpointerdown(e);button.onpointerup(e);step(5)
 assert.equal(state().rounds,left-1)
 const toggle=()=>mobile?byId('sidearm').click():tap('KeyG')
 toggle();step(4)
 assert.ok(!state().gunMode&&!p.gun)
 p.pos.set(0,0,-21.46);step(5)
 p.pos.set(0,0,-24.72);until(s=>s.floors.choosing)
 ride(1);step(5)
 assert.ok(state().automatic&&!state().gunMode&&!p.gun)
 toggle();step(16)
 assert.ok(state().gunMode&&p.gun&&state().rounds===left-1)
})

test('Touch | resting the look thumb cannot punch, a lost look pointer frees the next drag',()=>{
 const {counter,state,step}=session(true)
 counter()
 const {canvas,p,yaw}=state()
 const e={pointerType:'touch',pointerId:8,clientX:208,clientY:125}
 canvas.onpointerdown(e)
 canvas.onpointermove({...e,clientX:210})
 canvas.onpointerup(e);step(3)
 assert.ok(!p.swing)
 assert.equal(state().yaw,yaw)
 canvas.onpointerdown(e)
 canvas.onlostpointercapture(e)
 const next={...e,pointerId:4}
 canvas.onpointerdown(next)
 for(let d=1;d<=29;d++)canvas.onpointermove({...next,clientX:208+d})
 canvas.onpointerup(next)
 assert.ok(state().yaw>yaw+.18)
 assert.ok(!p.swing)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | minigun aim and desk coffee without a manual holster',()=>{
 const {state,step,headForLift,ride,use,until,byId,tap}=session(mobile)
 headForLift();ride(7)
 const {p,board,canvas}=state()
 p.pos.set(0,0,board.weapon.position.z-.94);step(2)
 use();step(24);state().lookDownAisle();step(2)
 assert.ok(state().automatic&&state().gunMode&&p.gun?.userData.rotor)
 const button=mobile?byId('jab'):canvas
 const fire={pointerId:3,button:0,pointerType:mobile?'touch':'mouse',currentTarget:button,clientX:640,clientY:335,preventDefault(){}}
 const move={...fire,clientX:708,clientY:303}
 if(!mobile){
  const pre=state()
  canvas.onpointermove({...fire,buttons:0})
  canvas.onpointermove({...move,buttons:0})
  assert.ok(state().yaw>pre.yaw+.1&&state().pitch<pre.pitch-.07)
  assert.equal(state().rounds,pre.rounds)
  canvas.onpointerleave()
  canvas.onpointermove({...fire,buttons:0})
  assert.equal(state().yaw,pre.yaw+.34)
 }
 const start=state()
 // No pointer lock in this renderer. The same pointer aims and fires.
 button.onpointerdown(fire)
 button.onpointermove(move);step(6)
 assert.ok(state().yaw>start.yaw+.05&&state().pitch<start.pitch-.03)
 assert.ok(state().rounds<start.rounds-1)
 button.onpointerup(move)
 const released=state()
 button.onpointermove({...move,clientX:758});step(6)
 assert.equal(state().rounds,released.rounds)
 assert.equal(state().yaw,released.yaw)
 if(mobile){
  const look={...fire,currentTarget:canvas,pointerId:9,clientX:270,clientY:120}
  canvas.onpointerdown(look)
  button.onpointerdown(fire)
  canvas.onpointermove({...look,clientX:200});step(4)
  assert.ok(state().yaw<released.yaw-.05)
  canvas.onpointerup(look)
  const before=state().rounds
  step(6);assert.ok(state().rounds<before,'lifting look thumb must not release fire')
  button.onpointerup(fire);step(4)
 }
 p.pos.set(0,0,-24.72);until(s=>s.floors.choosing)
 ride(5)
 // Isolate healing from enemy damage while leaving the real desk and cup in place.
 for(const o of state().staff)o.cd=99
 p.pos.set(-.81,0,-1.12);p.hp=44;state().lookDownAisle();step(5)
 assert.equal(byId('drink').hidden,false)
 button.onpointerdown(fire);step(4)
 const left=state().rounds,weapon=p.gun
 if(mobile)byId('drink').onpointerdown({pointerId:7,preventDefault(){}})
 else tap('KeyH')
 const cup=state().holding
 assert.ok(state().drinking&&cup?.kind==='coffee')
 step(16)
 assert.ok(state().drinking)
 assert.ok(!state().gunMode&&!p.gun&&!p.muzzle)
 assert.ok(weapon.visible&&weapon.parent===p.torso)
 assert.ok(weapon.position.z<-.20)
 assert.ok(p.torso.getObjectByName('미니건 어깨끈')?.visible)
 assert.equal(state().rounds,left)
 until(s=>!s.drinking&&s.gunMode&&p.gun,110)
 assert.ok(state().automatic&&p.gun.userData.rotor&&cup.empty&&!state().holding)
 assert.equal(p.hp,69)
 // The original trigger is still physically down and must remain disarmed.
 step(20);assert.equal(state().rounds,left)
 assert.ok(weapon===p.gun&&p.gun.parent===p.root&&p.muzzle===p.gun.userData.muzzle)
 assert.ok(!p.torso.getObjectByName('미니건 어깨끈')?.visible)
 button.onpointerup(fire)
 button.onpointerdown(fire);button.onpointerup(fire);step(5)
 assert.equal(state().rounds,left-1)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | manual sight misses a nearby silhouette and hits only after turning',()=>{
 const {state,step,headForLift,ride,use,hit,byId}=session(mobile)
 headForLift();ride(7)
 const {p,board,camera}=state()
 p.pos.set(0,0,board.weapon.position.z-.94);step(2);use();step(24)
 const target=state().npcs.find(o=>o.hp&&!o.seatBlend)
 for(const o of state().npcs)o.cd=99
 p.pos.set(0,0,-12.9)
 state().lookDownAisle();step(4)
 // While the target is well inside the former assist radius, the
 // horizontal gap between its shoulder and the reticle is clear.
 const x=camera.position.x+.71,z=p.pos.z-3.25
 target.pos.set(x,0,z);step(2)
 const hp=target.hp,angle=p.root.rotation.y
 assert.equal(byId('aim').style.left,undefined)
 assert.equal(byId('aim').style.top,undefined)
 hit()
 assert.equal(state().rounds,79)
 assert.equal(target.hp,hp)
 assert.equal(state().yaw,0)
 assert.equal(p.root.rotation.y,angle)
 const dx=target.pos.x-p.pos.x,dz=p.pos.z-target.pos.z,offset=camera.position.x-p.pos.x
 const yaw=Math.atan2(dx,dz)-Math.asin(offset/Math.hypot(dx,dz))
 state().lookDownAisle(yaw);step(4)
 hit()
 assert.equal(state().yaw,yaw)
 assert.equal(state().rounds,78)
 assert.equal(target.hp,hp-26)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | patrol shield absorbs ten minigun rounds before health is exposed',()=>{
 const {state,step,headForLift,ride,use,hit,until,byId}=session(mobile)
 headForLift();ride(7)
 const {p,board,camera}=state()
 p.pos.set(0,0,board.weapon.position.z-.94);step(2);use();step(24)
 p.pos.set(0,0,-24.72);until(s=>s.floors.choosing)
 ride(1)
 const {guards,patrol,damage}=state()
 for(const g of guards){g.hp=1;damage(p,g,'사격')}
 until(()=>patrol.length&& !patrol[0].entering)
 const officer=patrol[0],hp=officer.hp
 assert.ok(officer.gun&&officer.shield.visible&&officer.shieldHP===10)
 // Isolate incoming fire while retaining patrol movement and hand animation.
 officer.cd=3
 p.pos.set(4,0,-34)
 officer.pos.set(4,0,-38)
 state().lookDownAisle();step(4)
 for(let i=1;i<=11;i++){
  camera.position.set(4,1.22,-32)
  camera.lookAt(4,1.22,-38)
  hit()
  assert.equal(state().rounds,80-i)
  assert.equal(officer.shieldHP,Math.max(0,10-i))
  assert.equal(officer.hp,i<=10?hp:hp-26)
  if(i===10)assert.match(byId('hit').textContent,/방패 파손/)
  step(3)
 }
 step(14)
 assert.equal(officer.shield.visible,false)
})
for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | scold, reach, reveal, lunge, dodge and reset',()=>{
 const {state,step,until,ride,headForLift}=session(mobile,true)
 headForLift();ride(mobile?1:4)
 const {p,npcs}=state()
 const worker=npcs.find(a=>a.role==='clean')
 p.pos.copy(worker.pos);p.pos.x+=1.55
 step(15)
 assert.ok(!worker.count&&worker.time>0&&!worker.knife.visible)
 p.combatUntil=state().elapsed+.4
 step(2)
 assert.ok(worker.count&&!worker.knife.visible)
 until(()=>worker.knife.visible,20);assert.ok(!worker.swing)
 until(()=>worker.swing?.knife,40);const before=p.hp
 until(()=>worker.swing?.done,18)
 assert.equal(p.hp,before-11)
 assert.ok(worker.openUntil>state().elapsed)
 until(()=>!worker.swing)
 until(()=>worker.swing?.knife,70)
 p.pos.z-=.75
 until(()=>worker.swing?.done)
 assert.equal(p.hp,before-11)
 p.pos.set(0,0,-24.7);until(s=>s.floors.choosing)
 ride(mobile?4:1)
 const second=state().npcs.find(a=>a.role==='clean')
 assert.equal(second.knife,worker.knife)
 assert.ok(!second.count&&!second.knife.visible)
})
for(const kind of ['bat','timber','rush'])test('Melee staff choreography and floor recovery '+kind,()=>{
 const {state,headForLift,ride,step,until,tap}=session(false)
 headForLift();ride(4)
 const {staff,p,damage,elapsed,rack}=state()
 const o=staff.find(o=>kind==='rush'?o.sprinter==='mz':o.staffWeapon===kind)
 assert.ok(o)
 if(kind!=='rush')assert.ok(o.club?.parent===o.root)
 p.pos.set(0,0,-13.55)
 o.pos.set(0,0,kind==='rush'?-9.1:-11.82)
 o.count=1;o.join=true;o.cd=0;o.quietUntil=elapsed;o.nextThrow=0
 let peak=0;const styles=new Set()
 for(let i=0;i<126;i++){
  const t=o.pos.clone()
  step()
  if(o.swing)styles.add(o.swing.style||o.swing.type)
  else peak=Math.max(peak,t.distanceTo(o.pos)/.033)
 }
 assert.ok(p.hp<94)
 if(kind==='rush'){assert.ok(peak>8.7);assert.ok(styles.has('발차기'));return}
 const node=o.club
 o.hp=1
 damage(p,o,'오른훅')
 step()
 assert.equal(o.club,null)
 assert.equal(node.visible,true)
 const entry=rack.closest(o.pos,()=>true)
 assert.equal(entry.node,node)
 p.pos.copy(o.pos)
 step(2)
 tap('KeyU')
 assert.equal(p.club,node)
 p.pos.set(0,0,-24.74);until(s=>s.floors.choosing)
 ride(5)
 assert.equal(p.club,node)
 assert.ok(!staff.some(o=>o.club===node))
 p.pos.set(0,0,-19.7);step(18)
 p.pos.set(0,0,-24.74);until(s=>s.floors.choosing)
 ride(4)
 assert.ok(p.club===node)
 assert.equal(staff.find(o=>o.staffWeapon===kind).hp,0)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | Sales rush also starts if the player left before countering Kim',()=>{
 const {state,step,headForLift,ride,until}=session(mobile,false,true)
 headForLift();ride(2)
 const {p,staff,story}=state()
 const moon=staff.find(o=>o.secret),runner=staff.find(o=>o.sprinter==='mz')
 assert.equal(story.phase,'counter')
 p.pos.set(0,0,-18.91);step(6)
 assert.ok(!runner.count)
 moon.hp=1;state().damage(p,moon,'오른훅')
 assert.ok(state().secretCleared)
 step(18);assert.ok(!runner.count)
 until(()=>runner.count,32)
 until(()=>runner.swing?.target===p,90)
 assert.equal(story.phase,'counter')
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | Skip Kim dialogue retains one hit and opens counter without attacking',()=>{
 const {step,state,byId,walk,stop,use,until,tap,hit}=session(mobile)
 const skip=()=>mobile?byId('skipKim').click():tap('Enter')
 use();step(37);walk(true);until(s=>s.story.phase==='confront');stop()
 if(mobile)until(s=>s.story.phase==='reflection')
 assert.equal(byId('skipKim').hidden,false)
 skip();skip();step()
 assert.ok(!state().chat.current)
 assert.ok(byId('skipKim').hidden)
 until(s=>s.story.phase==='counter',36)
 const {p,kim}=state()
 assert.ok(!p.swing&&!kim.club&&!kim.practice)
 assert.equal(p.hp,94)
 assert.ok(byId('innerThought').hidden&&!byId('counterKeys').hidden)
 skip();step(2)
 assert.ok(!p.swing)
 hit();until(s=>s.story.phase==='brawl')
 assert.equal(p.hp,94)
 assert.equal(kim.count,1)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | Three reserve coffees, sling, cancellation, cap, and no elevator refill',()=>{
 const {state,step,headForLift,ride,use,until,byId,tap,hit}=session(mobile)
 const take=()=>mobile?byId('reserveCoffee').onpointerdown({preventDefault(){}}):tap('KeyT')
 const {reserve,p,board}=state()
 assert.ok(!reserve.issued)
 headForLift();ride(7)
 p.pos.set(0,0,board.weapon.position.z-.94);step(2);use();step(22)
 const gun=p.gun
 assert.ok(gun)
 p.pos.set(0,0,-24.72);until(s=>s.floors.choosing)
 ride(1);step(3)
 assert.equal(reserve.count,3)
 assert.equal(byId('reserveCount').textContent,'×3')
 assert.ok(!byId('reserveCoffee').hidden)
 assert.match(byId('lobbyDetail').textContent,/80%/)
 assert.match(byId('lobbyDetail').textContent,mobile?/버튼/:/T/)
 p.hp=89;take();step(3)
 assert.ok(!state().drinking)
 assert.equal(reserve.count,3)
 p.hp=9
 take();step(10)
 assert.ok(state().drinking?.reserve&&state().slung===gun&&gun.parent===p.torso)
 const node=state().holding.node
 assert.ok(node.visible)
 // Canceling the sip by attacking does not spend the charge.
 hit()
 step(15)
 assert.equal(p.hp,9)
 assert.ok(!node.visible&&!state().holding&&p.gun===gun)
 assert.equal(reserve.count,3)
 for(let n=2;n>=0;n--){
  p.hp=28+n;take();step(11);take();step(35)
  assert.equal(reserve.count,n)
  assert.equal(p.hp,80)
  assert.ok(p.gun===gun&&!state().holding&&!node.visible&&!state().drinking)
  assert.equal(state().rounds,80)
 }
 p.hp=14;take();step(7)
 assert.equal(p.hp,14)
 assert.ok(!state().drinking)
 p.pos.set(0,0,-27.45);step(4);p.pos.set(0,0,-24.72)
 until(s=>s.floors.choosing);ride(5)
 p.pos.set(0,0,-21.41);step(4);p.pos.set(0,0,-24.72)
 until(s=>s.floors.choosing);ride(1)
 assert.equal(reserve.count,0)
 assert.ok(p.gun===gun)
})

for(const mobile of [false,true])test((mobile?'Touch':'PC')+' | Reception fight opens one breach, deploys four officers and leaves egress',()=>{
 const {state,step,headForLift,ride,until,byId}=session(mobile)
 headForLift();ride(1)
 const {p,floors,guards,damage,patrol,tables}=state()
 const {breach}=floors
 p.pos.set(3.46,0,-30.73)
 step(78)
 assert.ok(!breach.active)
 damage(p,guards[0],'오른훅')
 until(()=>breach.active,72)
 assert.ok(!breach.broken)
 assert.match(byId('lobbyCall').textContent,/전차/)
 until(()=>breach.broken,25)
 assert.equal(tables.desks.find(d=>!d.inactive&&d.x===0&&d.z===-39).level,2)
 assert.ok(state().staff.some(o=>o.client&&o.flee))
 until(()=>patrol.filter(o=>o.vehicleTeam).length===4,92)
 const squad=patrol.filter(o=>o.vehicleTeam)
 assert.deepEqual(squad.map(o=>o.unit).sort(),['gunner','gunner','heavy','shield'])
 assert.ok(squad.every(o=>o.hp&&o.gun&&o.police&&!o.entering&&o.pos.z> -41.5))
 assert.equal(new Set(squad.map(o=>o.root)).size,4)
 assert.equal(guards.length,3)
 assert.ok(floors.valid(4,-38))
 step(40)
 assert.equal(patrol.filter(o=>o.vehicleTeam).length,4)
})
