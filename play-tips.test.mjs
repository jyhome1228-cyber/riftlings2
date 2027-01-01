import test from 'node:test'
import assert from 'node:assert/strict'
import {tips,tipRotation} from './play-tips.js'
test('Six tips cycle only while readable',()=>{
 assert.equal(new Set(tips).size,6)
 assert.match(tips[0],/우클릭.*좌클릭.*카운터펀치/)
 const node={hidden:true},tick=tipRotation(node)
 for(let i=0;i<80;i++)tick(i/10,false)
 assert.equal(node.textContent,tips[0])
 for(let i=80;i<230;i++)tick(i/10,true)
 assert.equal(node.hidden,true)
 tick(23,false)
 assert.equal(node.textContent,tips[0])
 for(let i=231;i<250;i++)tick(i/10,false)
 assert.equal(node.textContent,tips[1])
 for(let i=250;i<710;i++)tick(i/10,false)
 assert.equal(node.textContent,tips[0])
})

test('Changing input devices switches the current hint without restarting the timer',()=>{
 const node={},tick=tipRotation(node)
 tick(0,false,true)
 assert.match(node.textContent,/가드/)
 assert.doesNotMatch(node.textContent,/클릭|K/)
 tick(.1,false,false)
 assert.equal(node.textContent,tips[0])
 for(let i=2;i<=185;i++)tick(i/10,false,true)
 assert.match(node.textContent,/앉은 직원.*책.*후려치기/)
 tick(18.6,false,false)
 assert.match(node.textContent,/앉은 직원.*책.*좌클릭/)
})
