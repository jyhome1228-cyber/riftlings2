import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from './tower-session.mjs'

// Use the campaign spawn, actual pickups and camera controls. A traced hit
// must precede the environmental impact, including on a 24 Hz touch frame.
const routes=[
 ['golf','glass',82],
 ['baseball','desk',86],
 ['mop','glass',89]
]
for(const [tool,surface,hp] of routes)test(tool+' sweep carries Kim into '+surface+' in side view',()=>{
 const mobile=tool==='mop'
 const {step,state,walk,stop,key,up,tap,use,hit,byId}=session(mobile,false,true)
 const {p,kim,tables,windows,story,camera}=state()
 const tick=()=>step(1,1000/24)
 function advance(ms){
  while(ms>190){step(1,180);ms-=180}
  step(1,ms)
 }
 function stick(x,y,ms){
  byId('stick').onpointerdown({pointerId:2,clientX:77+x*53,clientY:333+y*53})
  advance(ms);stop()
 }
 use();step(9,165);walk(true)
 for(let i=0;i<15&&story.phase==='message';i++)step(1,66)
 stop()
 assert.equal(story.phase,'confront')
 if(mobile)byId('skipKim').click()
 else tap('Enter')
 for(let i=0;i<7&&story.phase!=='counter';i++)step(1,66)
 assert.equal(story.phase,'counter')
 if(tool==='baseball'){
  key('KeyA');walk(true);advance(580);stop();up('KeyA')
  key('ArrowRight');advance(917);up('ArrowRight');step(1,42)
 }else if(mobile){
  stick(.73,0,581);stick(0,-.73,318)
  assert.equal(byId('sit').textContent,'대걸레 집기')
 }
 if(mobile){
  use();stick(0,.73,546);stick(-.73,0,290)
  byId('view').onpointerdown({timeStamp:100})
  byId('view').onclick({timeStamp:710})
  advance(180)
 }else{
  tap('KeyU')
  if(tool==='golf'){tick();walk(false);advance(270);stop()}
  tap('KeyB')
  if(tool==='baseball')advance(365)
 }
 assert.equal(p.club?.userData.profile||p.club?.userData.kind,tool)
 assert.ok(state().cinema)
 hit()
 const swing=p.swing
 let contact=-1,impact=-1
 for(let frame=0;frame<44;frame++){
  tick()
  if(impact<0||kim.flight){
   assert.ok(kim.root.visible,'Kim hidden at frame '+frame)
   const q=kim.body.getWorldPosition(kim.pos.clone()).project(camera)
   assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<1,'Kim off screen at '+frame+' '+q.toArray())
  }
  if(kim.hp!==120){
   assert.equal(kim.hp,hp)
   if(contact<0){
    contact=frame
    assert.ok(swing.trace?.hits.has(kim))
    assert.equal(kim.flight?.tool,p.club.userData.kind)
    assert.ok(!kim.flight.surface&&!kim.flight.deskImpact)
   }
  }
  if(impact<0&&kim.tumble===surface){
   impact=frame
   assert.ok(kim.root.visible)
   if(surface==='glass')assert.ok(kim.flight.z<0)
   else assert.ok(kim.flight.deskImpact)
  }
 }
 assert.ok(contact>0&&impact>contact)
 assert.equal(tables.desks.filter(d=>d.collapsed).length,surface==='desk'?1:0)
 assert.equal(windows.filter(w=>w.broken).length,surface==='glass'?1:0)
 assert.ok(!kim.flight&&!kim.windowFlight&&kim.down>0)
})
