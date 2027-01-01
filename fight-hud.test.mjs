import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fightHUD} from './fight-hud.js'

function match(reduced=false){
 const nodes={},animations=[]
 const $=id=>nodes[id]??={style:{},dataset:{},hidden:true,
  animate(){animations.push(id);return {cancel(){}}}}
 const fighter=(name,maxHP=120)=>({name,hp:maxHP,maxHP,pos:{x:0,y:0,z:0}})
 const p=fighter('박 대리',180),boss={...fighter('김 부장'),golf:true,boss:'golf',displayName:'◆ 김 부장'},other=fighter('직원',90)
 const hud=fightHUD($,p,{matches:reduced})
 const hit=(a=p,b=boss)=>hud.contact(a,b,1)
 const show=(t=1,near=other,busy=false)=>hud.update(t,[boss,other],near,busy)
 return {$,p,boss,other,hit,show,hud,animations}
}
test('A confirmed hit wins over proximity, then returns to the closest threat',()=>{
 const {$,p,boss,other,hit,show}=match()
 show()
 assert.equal($('rivalName').textContent,other.name)
 boss.hp=90
 hit()
 show()
 assert.equal($('rivalName').textContent,boss.name)
 assert.equal($('rivalRole').textContent,'BOSS')
 assert.equal($('battleRival').dataset.role,'BOSS')
 assert.equal($('rivalBar').style.width,'75%')
 assert.equal($('rivalLoss').style.transition,'none')
 boss.hp=60
 show(2)
 assert.equal($('rivalBar').style.width,'50%')
 assert.equal($('rivalLoss').style.transition,'')
 show(5)
 assert.equal($('rivalName').textContent,other.name)
 assert.equal($('rivalBar').style.width,'100%')
 assert.equal($('rivalLoss').style.transition,'none')
 hit(p,null)
 show(6,null)
 assert.equal($('battleRival').hidden,true)
})
test('Player and rival gauges retain real HP without a projected hit overlay',()=>{
 const {$,p,boss,hit,show,animations,hud}=match()
 show()
 p.hp=36
 hit(boss,p)
 show()
 show()
 assert.equal($('bar').style.width,'20%')
 assert.equal($('playerMeter').dataset.life,'low')
 assert.deepEqual(animations,[])
 p.hp=90
 show()
 assert.equal($('playerLoss').style.transition,'none')
 assert.equal($('playerMeter').dataset.life,'ok')
 hud.count(3)
 assert.equal($('streak').dataset.count,3)
})
test('A knockout expires and a floor transition clears focus',()=>{
 const {$,boss,hit,show,animations}=match()
 boss.hp=0
 hit()
 show(1,null)
 assert.equal($('rivalRole').textContent,'K.O.')
 assert.equal($('rivalHp').textContent,'0 HP')
 assert.deepEqual(animations,[])
 show(2.2,null)
 assert.equal($('battleRival').hidden,true)
 hit()
 show(1,null,true)
 show(1.1,null)
 assert.equal($('battleRival').hidden,true)
 assert.deepEqual(animations,[])
})
test('Reduced motion retains the readings and suppresses the combo bounce',()=>{
 const {$,hit,show,animations,hud}=match(true)
 hit()
 hud.count(2)
 show()
 assert.deepEqual(animations,[])
 assert.equal($('rivalHp').textContent,'120 HP')
 assert.equal($('streak').dataset.count,2)
})
