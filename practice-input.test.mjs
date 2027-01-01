import test from 'node:test'
import assert from 'node:assert/strict'
import {practiceInput} from './practice-input.js'

function setup(t,touch=false){
 const win=new EventTarget(),doc=new EventTarget(),hud=new EventTarget()
 const controller=new AbortController(),events=[]
 const classes=new Set()
 const stick=Object.assign(new EventTarget(),{
  firstElementChild:{style:{}},
  getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
  classList:{toggle(k,v){if(v)classes.add(k);else classes.delete(k)},remove:k=>classes.delete(k)}
 })
 hud.setPointerCapture=stick.setPointerCapture=()=>{}
 hud.requestPointerLock=()=>{doc.pointerLockElement=hud;doc.dispatchEvent(new Event('pointerlockchange'))}
 doc.exitPointerLock=()=>{doc.pointerLockElement=null}
 for(const [k,value] of Object.entries({document:doc,window:win,innerWidth:390,innerHeight:844})){
  const original=globalThis[k]
  globalThis[k]=value
  t.after(()=>{if(original===undefined)delete globalThis[k];else globalThis[k]=original})
 }
 const on=(el,key,f)=>el.addEventListener(key,f,{signal:controller.signal})
 const send=(el,key,info)=>el.dispatchEvent(Object.assign(new Event(key),info))
 const input=practiceInput({hud,stick,on,touch,act:k=>events.push(k),release:k=>events.push('release '+k)})
 const end=()=>{controller.abort();input.dispose()}
 return {win,doc,hud,stick,classes,read:input.read,events,send,end}
}
test('Directional keys, either shift, look and blur are independent of office controls',t=>{
 const {send,win,hud,read,end}=setup(t)
 for(const code of ['KeyW','KeyD','ShiftRight','ShiftLeft'])send(win,'keydown',{code})
 send(win,'keyup',{code:'ShiftLeft'})
 assert.deepEqual(read(),{x:1,y:1,sprint:true,yaw:0,pitch:.16})
 send(win,'keydown',{code:'KeyA'})
 send(win,'keydown',{code:'KeyS'})
 assert.equal(read().x,0)
 assert.equal(read().y,0)
 send(hud,'mousemove',{movementX:100,movementY:340})
 assert.equal(read().yaw,.3)
 assert.equal(read().pitch,.6)
 send(win,'blur')
 assert.deepEqual(read(),{x:0,y:0,sprint:false,yaw:.3,pitch:.6})
 end()
 send(win,'keydown',{code:'KeyW'})
 assert.equal(read().y,0)
})
test('A drag cannot launch a throw. Mouse taps, guard release and lock cleanup stay separate',t=>{
 const {send,win,doc,hud,events,read,end}=setup(t)
 send(hud,'mousedown',{button:0,clientX:20,clientY:70})
 send(hud,'mousemove',{clientX:50,clientY:60})
 send(win,'mouseup',{button:0})
 assert.equal(read().yaw,30*.007)
 assert.deepEqual(events,[])
 send(hud,'mousedown',{button:0})
 send(win,'mouseup',{button:0})
 assert.equal(doc.pointerLockElement,hud)
 const before=read()
 send(hud,'mousemove',{movementX:-390,movementY:-422})
 assert.deepEqual(read(),before)
 send(hud,'mousemove',{movementX:20,movementY:0})
 assert.equal(read().yaw,before.yaw+20*.003)
 send(hud,'mousedown',{button:2})
 send(win,'mouseup',{button:2})
 assert.deepEqual(events,['left','right','release mouse'])
 end()
 assert.equal(doc.pointerLockElement,null)
})
test('A second finger looks while the stick sprints, and cancelling one does not cancel the other',t=>{
 const {send,hud,stick,read,classes,events,end}=setup(t,true)
 const finger=(target,type,pointerId,clientX,clientY)=>send(target,type,{pointerType:'touch',pointerId,clientX,clientY})
 finger(stick,'pointerdown',1,50,24)
 assert.ok(read().y>0&&!read().sprint)
 finger(stick,'pointermove',1,50,2)
 finger(hud,'pointerdown',2,150,100)
 finger(hud,'pointermove',2,200,130)
 assert.ok(classes.has('running')&&read().sprint&&read().y===1)
 assert.ok(read().yaw>.3&&read().pitch>.2)
 finger(hud,'pointercancel',2)
 assert.ok(read().sprint)
 finger(stick,'lostpointercapture',1)
 assert.ok(!classes.has('running')&&!read().sprint&&!read().y)
 assert.equal(stick.firstElementChild.style.transform,'')
 assert.deepEqual(events,[])
 end()
})
