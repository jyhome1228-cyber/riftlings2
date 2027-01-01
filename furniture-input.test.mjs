import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

for(const mobile of [false,true])for(const kind of ['chair','monitor']){
 const chair=kind==='chair',surface=chair?'glass':'desk',label=chair?'의자':'모니터'
 test((mobile?'Touch':'PC')+' picks up '+kind+' and drives the boss into '+surface,()=>{
  const {state,byId,step,walk,stop,use,key,up,tap,hit}=session(mobile,false,true)
  const {story,kim,p,canvas,camera,tables,windows}=state()
  function tick(){step(1,1000/24)}
  use();step(9,165);walk(true)
  for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
  stop()
  if(mobile)byId('skipKim').click()
  else tap('Enter')
  for(let i=0;i<7&&story.phase!=='counter';i++)step(1,66)
  assert.equal(story.phase,'counter')
  const code=chair?'KeyS':'KeyA'
  if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:77-(chair?0:39),clientY:333+(chair?39:0)})
  else key(code)
  let time=chair?925:835
  while(time>190){step(1,180);time-=180}
  step(1,time)
  if(mobile){
   stop()
   byId('view').onpointerdown({timeStamp:100})
   byId('view').onclick({timeStamp:710})
  }else{up(code);tap('KeyB')}
  const prompt=()=>byId(mobile?'sit':'primaryLabel').textContent
  for(let i=0;i<6&&!prompt().includes(label);i++){
   assert.equal(byId('next').hidden,false)
   if(mobile)byId('next').onpointerdown()
   else tap('KeyR')
   tick()
  }
  assert.ok(prompt().includes(label))
  use()
  const item=state().holding
  assert.equal(item.kind,kind)
  if(!chair){
   if(mobile){
    const drag=x=>({pointerId:9,pointerType:'touch',clientX:403+x,clientY:157,preventDefault(){}})
    canvas.onpointerdown(drag(0))
    for(let i=1;i<=4;i++)canvas.onpointermove(drag(i*205/4))
    canvas.onpointerup(drag(205))
   }else key('ArrowRight')
  }
  let release=-1,contact=-1,crash=-1
  for(let i=0;i<69;i++){
   if(i===17&&!mobile&&!chair)up('ArrowRight')
   if(i===24)hit()
   tick()
   assert.ok(state().cinema&&p.hp===180)
   if(i===20)assert.ok(item.node.position.y>1.86)
   if(release<0&&!state().holding){
    assert.ok(i>24&&item.live&&item.b)
    release=i
   }
   if(!item.broken){
    const pos=item.node.position.clone().project(camera)
    assert.ok(Math.max(Math.abs(pos.x),Math.abs(pos.y),Math.abs(pos.z))<1,'offscreen '+kind+' '+i)
    assert.equal(kim.hp,120)
   }else{
    if(contact<0){
     contact=i
     assert.equal(kim.flight?.stroke,'projectile')
     assert.equal(kim.flight.tool,kind)
    }
    assert.equal(kim.hp,90)
    assert.ok(item.absent&&!item.b&&!item.live&&!item.node.visible)
    assert.ok(kim.root.visible)
    const pos=kim.body.getWorldPosition(kim.pos.clone()).project(camera)
    assert.ok(Math.max(Math.abs(pos.x),Math.abs(pos.y),Math.abs(pos.z))<1,'offscreen boss '+i)
   }
   if(crash<0&&kim.tumble===surface)crash=i
  }
  assert.ok(release>0&&contact>release&&crash>contact)
  assert.ok(kim.down&&!kim.flight&&!kim.windowFlight)
  assert.equal(tables.desks.filter(d=>d.collapsed).length,chair?0:1)
  assert.equal(windows.filter(w=>w.broken).length,chair?1:0)
 })
}
