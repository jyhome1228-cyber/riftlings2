import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bootProgress} from './boot-progress.js'
import {titles} from './opening-screen.js'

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

function setup(t,reduced=true,lesson={}){
 const classes=()=>{const set=new Set();return {add:s=>set.add(s),remove:s=>set.delete(s),contains:s=>set.has(s)}}
 const control=()=>({classList:classes(),focus(){document.activeElement=this;this.onfocus?.()},click(){if(!this.disabled)this.onclick()},setAttribute(k,v){this[k]=v}})
 const controls=Object.fromEntries(['titleMenu','startGame','skipTitle','titlePractice','titleGuide','titleMix','titleSound','loadingPanel','tutorialYes','tutorialNo'].map(k=>[k,control()]))
 controls.tutorialPrompt={
  open:false,
  showModal(){this.open=true;controls.tutorialYes.focus()},
  close(){this.open=false;controls.startGame.focus()}
 }
 controls.titleMenu.hidden=true
 const guide={open:false,scrollTop:80,showModal(){this.open=true}},closeGuide=control(),place={hidden:true}
 const state={started:0,unlocked:0,sound:true},copy={}
 const root={classList:classes(),querySelector:q=>q==='p'?copy:controls[q.slice(1)],remove(){this.removed=true}}
 let listener
 t.mock.timers.enable({apis:['setTimeout']})
 const before={window:globalThis.window,document:globalThis.document}
 t.after(()=>{for(const [key,value] of Object.entries(before)){
  if(value===undefined)delete globalThis[key]
  else globalThis[key]=value
 }})
 globalThis.window={matchMedia:()=>({matches:reduced}),
  addEventListener(type,fn){if(type==='keydown')listener=fn},
  removeEventListener(type,fn){if(type==='keydown'&&fn===listener)listener=null}}
 globalThis.document={body:{classList:classes()},getElementById:()=>place}
 const key=(code,options={})=>{
  let prevented=false
  listener?.({code,preventDefault(){prevented=true},stopImmediatePropagation(){},...options})
  return prevented
 }
 titles(root,()=>state.unlocked++,()=>state.started++,{
  ...lesson,guide,closeGuide,mix:()=>{state.sound=!state.sound},enabled:()=>state.sound
 })
 return {...controls,key,guide,closeGuide,state,place,root,copy}
}

for(const skip of [false,true])test('Arrival card only plays with the full introduction, skip='+skip,t=>{
 const {startGame,skipTitle,place,state,root,copy}=setup(t)
 startGame.click()
 assert.ok(root.classList.contains('reading'))
 assert.match(copy.textContent,/퇴근 1분 전/)
 if(skip)skipTitle.click()
 else t.mock.timers.tick(1620)
 t.mock.timers.tick(0)
 assert.equal(place.hidden,skip)
 assert.equal(state.started,Number(skip))
 t.mock.timers.tick(1180)
 assert.ok(place.hidden)
 assert.equal(state.started,1)
 assert.equal(state.unlocked,1)
})

test('Title controls wrap around, leave dialog keys alone and share the sound setting',t=>{
 const {loadingPanel,titleMenu,titleGuide,titleMix,titleSound,startGame,guide,closeGuide,key,state}=setup(t)
 assert.ok(loadingPanel.hidden&&!titleMenu.hidden)
 assert.equal(titleMix['aria-pressed'],'true')
 key('ArrowUp')
 assert.ok(titleMix.classList.contains('selected'))
 key('Enter')
 assert.equal(state.sound,false)
 assert.equal(titleMix['aria-pressed'],'false')
 assert.equal(titleSound.textContent,'꺼짐')
 key('KeyM')
 assert.equal(titleSound.textContent,'켜짐')
 key('KeyW')
 assert.ok(titleGuide.classList.contains('selected'))
 key('Space')
 assert.ok(guide.open)
 assert.equal(guide.scrollTop,0)
 assert.equal(closeGuide.textContent,'메뉴로 돌아가기')
 for(const code of ['Enter','Escape','KeyM','ArrowDown'])assert.equal(key(code),false)
 assert.ok(titleGuide.classList.contains('selected'))
 assert.ok(state.sound)
 guide.open=false
 key('KeyS')
 key('ArrowDown')
 assert.ok(startGame.classList.contains('selected'))
 key('Enter',{repeat:true})
 assert.equal(state.unlocked,0)
 assert.equal(state.started,0)
})

test('Repeated start and skip inputs during reveal cannot start the office twice',t=>{
 const {key,startGame,skipTitle,place,state,root}=setup(t,false)
 key('NumpadEnter')
 startGame.click()
 assert.equal(state.unlocked,1)
 key('Escape')
 key('Enter')
 skipTitle.click()
 assert.ok(skipTitle.disabled)
 t.mock.timers.tick(459)
 assert.equal(state.started,0)
 t.mock.timers.tick(1)
 assert.equal(state.started,1)
 assert.ok(root.removed&&place.hidden)
 assert.equal(key('Enter'),false)
 t.mock.timers.tick(4000)
 assert.equal(state.started,1)
})


for(const direct of [true,false])test('Tutorial starts via menu or by accepting the first prompt (direct='+direct+')',t=>{
 let leave,entries=0
 const {key,state,startGame,skipTitle,titlePractice,tutorialPrompt,root}=setup(t,true,{
  first:()=>true,train:done=>{entries++;leave=done}
 })
 if(direct){
  key('ArrowDown')
  assert.ok(titlePractice.classList.contains('selected'))
 }else{
  key('Enter')
  assert.ok(tutorialPrompt.open)
  key('Enter',{repeat:true})
  assert.equal(entries,0)
  assert.equal(state.unlocked,0)
 }
 key('Enter')
 assert.ok(!tutorialPrompt.open)
 assert.equal(entries,1)
 startGame.click()
 assert.equal(entries,1)
 assert.equal(key('ArrowDown'),false)
 assert.equal(key('Enter'),false)
 t.mock.timers.tick(4000)
 assert.equal(state.started,0)
 assert.ok(!root.classList.contains('reading'))
 leave()
 assert.ok(root.classList.contains('reading'))
 assert.equal(state.unlocked,1)
 skipTitle.click()
 t.mock.timers.tick(10)
 assert.equal(state.started,1)
})
test('Decline starts the introduction once. Escape returns without recording a choice.',t=>{
 let declined=0
 const {key,state,root,tutorialPrompt,tutorialNo,tutorialYes,guide}=setup(t,true,{
  first:()=>true,train:()=>assert.fail('unexpected tutorial'),decline:()=>declined++
 })
 key('Enter')
 key('KeyI')
 assert.ok(!guide.open)
 key('Escape')
 assert.ok(!tutorialPrompt.open)
 assert.equal(declined,0)
 assert.equal(state.unlocked,0)
 key('Enter')
 key('ArrowRight')
 assert.equal(document.activeElement,tutorialNo)
 key('Space')
 assert.ok(!tutorialPrompt.open)
 tutorialYes.click()
 tutorialNo.click()
 assert.equal(declined,1)
 assert.equal(state.unlocked,1)
 assert.ok(root.classList.contains('reading'))
})
test('Returning players go straight to the opening from Game Start',t=>{
 let entries=0
 const {key,root}=setup(t,true,{first:()=>false,train:()=>entries++})
 key('Enter')
 assert.equal(entries,0)
 assert.ok(root.classList.contains('reading'))
})
