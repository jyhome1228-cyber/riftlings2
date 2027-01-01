import {lookRate,readStick} from './touch-pad.js'

// The tutorial has a separate input lifetime. Never hold a button, pointer
// lock or direction into the office, even if a finger is still on the screen.
export function practiceInput({hud,stick,on,touch,act,release}){
 const keys=new Set()
 const knob=stick.firstElementChild||stick.firstChild
 let yaw=0,pitch=.16,joyX=0,joyY=0,running=false
 let thumb=null,box,swipe,press,guard=false,disposed=false,lockAt=-Infinity
 const locked=()=>document.pointerLockElement===hud
 const control=e=>e.target===stick||e.target.closest?.('button,#drillStick')
 function look(dx,dy,rate,vertical){
  yaw+=dx*rate
  pitch=Math.max(-.57,Math.min(.6,pitch+dy*vertical))
 }
 function dropGuard(){
  if(guard)release('mouse')
  guard=false
 }
 function resetStick(){
  thumb=null;joyX=joyY=0;running=false
  stick.classList.remove('running')
  if(knob)knob.style.transform=''
 }
 function unlock(){
  if(locked())document.exitPointerLock?.()
 }
 function reset(){
  keys.clear();press=swipe=null
  dropGuard();resetStick();unlock()
 }
 on(window,'keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
  if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code)){
   keys.add(e.code)
   e.preventDefault()
  }
 })
 on(window,'keyup',e=>keys.delete(e.code))
 on(window,'blur',reset)
 if(document.addEventListener){
  on(document,'visibilitychange',()=>{if(document.hidden)reset()})
  on(document,'pointerlockchange',()=>{
   lockAt=performance.now()
   if(!locked()){press=null;dropGuard()}
  })
 }
 // Allow free look immediately. A click also enables continuous rotation
 // past screen edges where supported. A look drag must not throw an item.
 on(hud,'contextmenu',e=>e.preventDefault())
 on(hud,'mousedown',e=>{
  if(control(e)||e.sourceCapabilities?.firesTouchEvents)return
  e.preventDefault()
  if(e.button===0)press={x:e.clientX,y:e.clientY,drag:false}
  if(e.button===2&&!guard){guard=true;act('right','mouse')}
 })
 on(hud,'mousemove',e=>{
  if(e.sourceCapabilities?.firesTouchEvents||(!press&&control(e)))return
  const dx=e.movementX||0,dy=e.movementY||0
  // Some browsers report a large recenter displacement after each lock or
  // click. Match the office filters so it cannot spin the camera mid-combo.
  if(locked()&&(performance.now()-lockAt<110&&Math.hypot(dx,dy)>85||
   Math.abs(dx)>=Math.max(240,innerWidth*.42)||Math.abs(dy)>=Math.max(180,innerHeight*.42)))return
  if(press&&!locked()){
   if(!press.drag&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<7)return
   look(e.clientX-press.x,e.clientY-press.y,.007,.004)
   press={x:e.clientX,y:e.clientY,drag:true}
  }else look(dx,dy,.003,.002)
 })
 on(window,'mouseup',e=>{
  if(e.button===2)dropGuard()
  if(e.button!==0||!press)return
  const click=!press.drag&&!control(e)
  press=null
  if(!click)return
  act('left','mouse')
  if(touch||disposed||locked()||!hud.requestPointerLock)return
  try{
   hud.requestPointerLock()?.then(()=>{if(disposed)unlock()},()=>{})
  }catch{} // Some embedded browsers support only unlocked movement.
 })

 // Track each finger independently. The thumb can keep a run going while
 // a second finger turns, picks up, or throws with the action buttons.
 function steer(e){
  const {left,top,width,height}=box
  const input=readStick(e.clientX-left-width/2,e.clientY-top-height/2,width,running)
  joyX=input.x;joyY=input.y;running=input.run
  stick.classList.toggle('running',running)
  if(knob)knob.style.transform='translate('+joyX*input.travel+'px,'+joyY*input.travel+'px)'
 }
 on(stick,'pointerdown',e=>{
  if(thumb!==null)return
  e.preventDefault()
  thumb=e.pointerId
  box=stick.getBoundingClientRect()
  stick.setPointerCapture(thumb)
  steer(e)
 })
 on(window,'resize',()=>{if(thumb!==null)box=stick.getBoundingClientRect()})
 on(stick,'pointermove',e=>{if(thumb===e.pointerId)steer(e)})
 on(hud,'pointerdown',e=>{
  if(e.pointerType==='mouse'||control(e)||swipe)return
  e.preventDefault()
  hud.setPointerCapture(e.pointerId)
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY,rate:lookRate(innerWidth),moved:false}
 })
 on(hud,'pointermove',e=>{
  if(!swipe||swipe.id!==e.pointerId)return
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
  if(!swipe.moved&&Math.hypot(dx,dy)<7)return
  look(dx,dy,swipe.rate,.004)
  swipe.moved=true;swipe.x=e.clientX;swipe.y=e.clientY
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  on(stick,name,e=>{if(thumb===e.pointerId)resetStick()})
  on(hud,name,e=>{if(swipe?.id===e.pointerId)swipe=null})
 }
 function read(){
  const x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+joyX
  const y=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-joyY
  const sprint=running||keys.has('ShiftLeft')||keys.has('ShiftRight')
  return {x,y,sprint,yaw,pitch}
 }
 return {read,dispose(){disposed=true;reset()}}
}
