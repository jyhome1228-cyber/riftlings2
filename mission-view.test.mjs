import test from 'node:test'
import assert from 'node:assert/strict'
import {missionView} from './mission-view.js'

function fixture(t,reduced=false){
 const prev=globalThis.matchMedia
 t.after(()=>{if(prev===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=prev})
 globalThis.matchMedia=()=>({matches:reduced})
 const nodes={},$=id=>nodes[id]??={dataset:{}}
 const card=$('floorMission')
 let pulses=0
 card.animate=()=>pulses++
 return {card,$,pulses:()=>pulses,...missionView($)}
}
const kim={index:0,total:7,floor:3,department:'디자인팀',target:'김 부장',here:true}
const sales={index:1,total:7,floor:2,department:'영업지원팀',target:'김 과장',here:false}
test('An incoming mission is persistent and only calls once across elevator and floor updates',t=>{
 const {update,$,card,pulses}=fixture(t)
 update({...kim,hidden:true})
 assert.equal(card.hidden,true)
 update(kim)
 assert.equal($('missionStep').textContent,'1 / 7')
 assert.equal($('missionGoal').textContent,'김 부장 제압')
 assert.equal(pulses(),0)
 update(sales)
 assert.equal($('missionPlace').textContent,'2층 영업지원팀 호출')
 assert.match($('missionGoal').textContent,/승강기/)
 for(let i=0;i<20;i++)update(sales)
 update({...sales,hidden:true})
 update({...sales,here:true})
 assert.equal(card.hidden,false)
 assert.equal(card.dataset.stage,'fight')
 assert.equal($('missionGoal').textContent,'김 과장 제압')
 assert.equal(pulses(),1)
})
test('No animations for reduced motion, player sees the exit goal after the last fight',t=>{
 const {update,$,card,pulses}=fixture(t,true)
 update(kim);update(sales);update({index:7,total:7,done:true})
 assert.equal(card.dataset.stage,'done')
 assert.equal($('missionStep').textContent,'7 / 7')
 assert.match($('missionGoal').textContent,/정문/)
 assert.equal(pulses(),0)
})
test('The finishing shot defers the call, then the objective persists without replaying it',t=>{
 const {update,$,card,pulses}=fixture(t)
 update(kim)
 update({...sales,cinematic:true,elapsed:1})
 assert.equal(card.hidden,true)
 assert.equal(pulses(),0)
 update({...sales,elapsed:12})
 assert.equal($('missionNotice').hidden,false)
 assert.equal($('missionCleared').textContent,'김 부장 제압')
 assert.equal($('missionNext').textContent,'엘리베이터 → 2층 영업지원팀')
 update({...sales,elapsed:16})
 assert.equal($('missionNotice').hidden,false)
 update({...sales,elapsed:16.6})
 assert.equal($('missionNotice').hidden,true)
 assert.equal($('missionGoal').textContent,'승강기로 이동 · 김 과장')
 update({...sales,elapsed:18,hidden:true})
 update({...sales,elapsed:20})
 assert.equal($('missionNotice').hidden,true)
 assert.equal(pulses(),1)
})
test('Arriving early cancels the previous clear; the exit stays on 1F even when revisiting offices',t=>{
 const {update,$,pulses}=fixture(t,true)
 update(kim)
 update({...sales,elapsed:1})
 update({...sales,hidden:true,elapsed:1.5})
 update({...sales,here:true,elapsed:3})
 assert.equal($('missionNotice').hidden,true)
 assert.equal($('missionGoal').textContent,'김 과장 제압')
 const done={index:7,total:7,done:true,current:1}
 update({...done,elapsed:10})
 assert.equal($('missionCleared').textContent,'보안 김 대장 제압')
 assert.equal($('missionNext').textContent,'1층 로비 → 정문으로 퇴근')
 assert.equal($('missionNotice').hidden,false)
 update({...done,current:4,elapsed:12})
 assert.equal($('missionNotice').hidden,true)
 assert.match($('missionGoal').textContent,/승강기.*1층 로비/)
 update({...done,elapsed:14})
 assert.equal($('missionNotice').hidden,true)
 assert.equal($('missionGoal').textContent,'정문으로 퇴근하기')
 assert.equal(pulses(),0)
})
