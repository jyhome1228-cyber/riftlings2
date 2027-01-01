import test from 'node:test'
import assert from 'node:assert/strict'
import {launch,swingImpulse,advanceFlight,rebound} from './impulse.js'
import {weaponSwing} from './club-combat.js'
import {strikeFeedback} from './impact.js'
import {session} from './tower-session.mjs'

test('Swing travel depends on tool, direction and stroke at every display rate',()=>{
 for(const [kind,range] of [['golf',3.44],['bat',3.72],['mop',3.08]]){
  const node={userData:{kind,profile:kind==='bat'?'baseball':undefined}}
  for(const style of ['sweep','outward','overhead'])for(const hz of [24,60,120]){
   const a=weaponSwing(node,style).deflection
   const o={pos:{x:0,z:0}}
   const f=swingImpulse(launch(o,'골프채',a),kind,style)
   let landed=0
   const rules={glassAt(){},move(o,x,z){o.pos.x+=x;o.pos.z+=z},land(){landed++}}
   for(let i=0;i<hz;i++)advanceFlight(o,1/hz,rules)
   assert.equal(landed,1)
   assert.ok(Math.abs(Math.hypot(o.pos.x,o.pos.z)-f.range)<1e-6)
   assert.equal(Math.sign(o.pos.x),style==='outward'?-1:style==='overhead'?0:1)
   if(style==='overhead')assert.ok(!f.lift&&f.range<1.6)
   else assert.ok(f.lift>.14&&Math.abs(f.range-range*(style==='outward'?.95:1))<1e-6)
  }
 }
})

test('A weapon launch strikes one pane and rebounds before the next bay, even on a long tick',()=>{
 for(const hz of [12,24,60,120])for(const tool of ['golf','bat','mop']){
  const o={pos:{x:0,z:6}}
  swingImpulse(launch(o,'골프채',.28),tool,'sweep')
  let hits=0,landed=0
  const rules={
   atSill:pos=>pos.z>6.8,
   glassAt(p,x,z,d){if(p.z+d*z>=7.97)return {pane:{exterior:true}}},
   crash(o,hit,f){hits++;rebound(f,'glass',0,-1);return true},
   move(o,x,z){o.pos.x+=x;o.pos.z+=z},
   land(){landed++}
  }
  for(let i=0;i<hz;i++)advanceFlight(o,1/hz,rules)
  assert.equal(hits,1)
  assert.equal(landed,1)
  assert.ok(o.pos.z>6.52&&o.pos.z<6.8)
 }
})

test('Iron, wooden bat and mop have distinct attacks and a secondary material stop',()=>{
 const cues=['golf','bat','mop'].map(tool=>strikeFeedback(null,'골프채',{tool,drive:true,style:'sweep'}))
 assert.deepEqual(cues.map(c=>c.kind),['club','bat','mop'])
 assert.equal(new Set(cues.map(c=>c.stop)).size,3)
 const options={collision:true,drive:'bat'}
 assert.ok(strikeFeedback(null,'책상',options).stop>strikeFeedback(null,'유리',options).stop)
 assert.equal(strikeFeedback(null,'골프채',{drive:true,blocked:true,tool:'bat'}).kind,'guard')
})

test('A finishing swing reaches the desk before physics takes over the fallen body',()=>{
 const {state,counter,until,step,use}=session(false,false,true)
 counter();use();step()
 const {kim,p,damage,tables,blocks,windows}=state()
 const desk=tables.desks.find(d=>d.x===-4.25&&d.z===5.55)
 assert.equal(p.club?.userData.kind,'golf')
 p.swing={club:true,type:'골프채',style:'sweep',weapon:p.club}
 p.root.rotation.y=Math.atan2(desk.x-kim.pos.x,desk.z-kim.pos.z)-weaponSwing(p.club,'sweep').deflection
 kim.hp=38
 damage(p,kim,'골프채')
 p.swing=null
 assert.ok(!kim.hp&&kim.flight.tool==='golf'&&kim.tumble==='sweep')
 until(()=>kim.tumble==='desk',16)
 assert.ok(kim.flight.deskImpact===desk&&desk.wound.tool==='golf')
 until(()=>desk.collapsed&&!kim.flight,36)
 assert.ok(desk.fragments.visible&&!blocks.includes(desk.rect))
 assert.equal(tables.desks.filter(d=>d.level===2).length,1)
 assert.ok(windows.every(w=>!w.broken))
 for(let i=0;i<12;i++){step();assert.ok(kim.body.position.y<.58)}
})
