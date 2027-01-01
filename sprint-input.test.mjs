import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {session} from './tower-session.mjs'
import {punchTravel,runUp} from './run-attack.js'

test('The attack needs a moving stride in the intended direction',()=>{
 const p={root:{rotation:{y:.6}},sprinting:true,moving:true,pace:.92,stride:.92}
 assert.ok(runUp(p,.63))
 assert.ok(!runUp(p,Math.PI+.6))
 for(const key of ['sprinting','moving','pace','stride'])assert.ok(!runUp({...p,[key]:0},.6))
})

test('One sprint step decelerates into striking distance and carries through once',()=>{
 for(const hz of [24,30,60,120]){
  const s={duration:.42,t:0,contact:.43,target:{hp:120,pos:new Vector3(0,0,1.78)}}
  const p={swing:s,pos:new Vector3(),root:{rotation:{y:0}}}
  function advance(to){
   while(to-s.t>1e-7){
    const dt=Math.min(1/hz,(to-s.t)*s.duration)
    punchTravel(p,dt,(_,x,z)=>{
     assert.ok(z>=0&&z<=7.301*dt)
     p.pos.z+=z
    })
    s.t+=dt/s.duration
   }
  }
  advance(.43)
  assert.ok(Math.abs(p.pos.z-.925)<1e-6)
  s.done=s.landed=true;s.target.down=1.65
  advance(1)
  assert.ok(Math.abs(p.pos.z-1.17)<1e-6)
 }
})

for(const mobile of [false,true])for(const dive of [false,true]){
 const label=dive?'dropkick':'sprintPunch',surface=dive?'glass':'desk'
 test((mobile?'Touch':'PC')+' sprint → '+label+' → '+surface+' and recovery',()=>{
  const {state,byId,step,walk,stop,key,up,use,tap,hit,kick}=session(mobile,false,true)
  const {p,kim,tables,windows,story,camera,canvas,items}=state()
  const tick=()=>step(1,1000/24)
  function advance(ms){
   while(ms>190){step(1,180);ms-=180}
   step(1,ms)
  }
  function move(keys,x,y,duration){
   if(mobile)byId('stick').onpointerdown({pointerId:2,clientX:77+x*53,clientY:333+y*53})
   else keys.forEach(key)
   advance(duration)
   if(mobile)stop()
   else keys.forEach(up)
  }
  use();step(9,165);walk(true)
  for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
  stop()
  if(mobile)byId('skipKim').click()
  else tap('Enter')
  for(let i=0;i<7&&story.phase!=='counter';i++)step(1,66)
  assert.equal(story.phase,'counter')
  if(dive)move(['KeyS'],0,.73,2250)
  else{
   move(['KeyA','KeyW'],-.51,-.51,820)
   move(['KeyA'],-.73,0,1184)
  }
  if(mobile){
   const drag=x=>({pointerType:'touch',pointerId:9,clientX:403+x,clientY:157,preventDefault(){}})
   canvas.onpointerdown(drag(0))
   for(let i=1;i<=4;i++)canvas.onpointermove(drag(i*(dive?17:233)/4))
   canvas.onpointerup(drag(dive?17:233))
   byId('view').onpointerdown({timeStamp:100});byId('view').onclick({timeStamp:710})
   byId('stick').onpointerdown({pointerId:2,clientX:77,clientY:282})
  }else{
   key('ArrowRight');advance(dive?58:816);up('ArrowRight')
   tap('KeyB');key('ShiftLeft');walk(true)
  }
  const start=p.pos.clone()
  for(let i=0;i<(dive?13:12);i++)tick()
  assert.ok(p.sprinting&&start.distanceTo(p.pos)>3)
  if(dive)kick()
  else hit()
  let attack=p.swing
  assert.ok(attack?.momentum&&attack.target===kim)
  stop()
  if(!mobile)up('ShiftLeft')
  if(dive){
   assert.ok(attack.flyingSide&&!attack.dive)
   for(let i=0;i<10;i++)tick()
   assert.equal(kim.hp,84)
   assert.ok(!kim.down&&!p.down&&attack.landed)
   hit()
   for(let i=0;i<11;i++)tick()
   assert.equal(kim.hp,68)
   assert.ok(p.swing.linked&&p.swing.done&&!p.swing.leg)
   kick()
   for(let i=0;i<7&&!p.swing?.dive;i++)tick()
   attack=p.swing
   assert.ok(attack?.dive&&attack.momentum&&attack.target===kim)
  }
  let contact=-1,collision=-1,ground=false,recovered=false
  for(let i=0;i<(dive?54:41);i++){
   tick()
   if(kim.hp===(dive?68:120)){
    assert.equal(contact,-1)
    assert.equal(tables.desks.filter(d=>d.collapsed).length,0)
    assert.ok(!windows.some(w=>w.broken))
   }else{
    if(contact<0){
     contact=i
     assert.ok(attack.landed&&kim.flight?.rush===label)
     assert.ok(!kim.flight.surface&&!kim.flight.deskImpact)
    }
    assert.equal(kim.hp,dive?28:100)
    if(collision<0&&kim.tumble===surface)collision=i
    if(p.down&&p.body.position.y<.34)ground=true
    if(!p.swing&&!p.down&&p.body.position.y>.72)recovered=true
   }
   for(const o of [p,kim]){
    const v=o.body.getWorldPosition(new Vector3()).project(camera)
    assert.ok(o.root.visible&&Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1,'clipped at '+i+' '+o.name+' '+v.toArray())
   }
  }
  assert.ok(contact>0&&collision>contact&&recovered)
  assert.equal(ground,dive)
  assert.equal(p.hp,180)
  assert.equal(windows.filter(w=>w.broken).length,dive?1:0)
  assert.equal(tables.desks.filter(d=>d.collapsed).length,dive?0:1)
  if(!dive){
   const desk=tables.desks.find(d=>d.collapsed)
   assert.ok(desk.fragments?.visible&&!desk.top.visible)
   assert.ok(items.some(it=>it.debris||it.broken&&it.absent))
  }else{
   const remaining=kim.down
   assert.ok(remaining>0)
   hit()
   for(let i=0;i<8;i++)tick()
   assert.equal(kim.hp,21)
   assert.ok(kim.down<remaining)
   assert.match(byId('hit').textContent,/다운 추가타/)
  }
 })
}
