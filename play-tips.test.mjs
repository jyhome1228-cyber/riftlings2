import test from 'node:test'
import assert from 'node:assert/strict'
import {tips,tipRotation} from './play-tips.js'
test('Six tips cycle only while readable',()=>{
 assert.equal(new Set(tips).size,6)
 assert.match(tips[0],/빈 컵/)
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
