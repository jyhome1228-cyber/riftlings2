import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lookRate,readStick,fitActionRow} from './touch-pad.js'
test('Thumb drift stays put, full diagonal speed is capped, sprint has hysteresis',()=>{
 for(const size of [86,96,106,112]){
  const r=size/2
  const rest=readStick(-3,4,size)
  assert.equal(rest.x,0);assert.equal(rest.y,0)
  const walk=readStick(0,-.4*r,size)
  assert.ok(walk.y> -1&&walk.y<-.35&&!walk.run)
  assert.equal(readStick(.86*r,0,size).run,false)
  assert.equal(readStick(.91*r,0,size).run,true)
  assert.equal(readStick(.82*r,0,size,true).run,true)
  assert.equal(readStick(.75*r,0,size,true).run,false)
  const diag=readStick(99,99,size)
  assert.ok(Math.abs(Math.hypot(diag.x,diag.y)-1)<.0001)
  assert.ok(diag.travel<=.31*size)
 }
})
test('A turn fits on a phone, without changing weapon aim or tablet sensitivity',()=>{
 for(const width of [320,377,430,568,640])assert.ok(lookRate(width)*width*.71>=Math.PI)
 assert.equal(lookRate(820),.007)
 assert.equal(lookRate(377,true),.007)
})
test('Action buttons follow the active layout without duplicating handlers',()=>{
 let change
 const buttons={},row={ownerDocument:{createComment:id=>({after:el=>{el.place=id}})},append:el=>{el.place='row'}}
 const query={matches:true,addEventListener:(_,fn)=>change=fn}
 fitActionRow(id=>id==='actionRow'?row:buttons[id]={before(){}},query)
 for(const el of Object.values(buttons))assert.equal(el.place,'row')
 query.matches=false;change()
 for(const [id,el] of Object.entries(buttons))assert.equal(el.place,id)
})
