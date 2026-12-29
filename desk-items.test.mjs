import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {registerDesk,itemName,drink} from './desk-items.js'
import {storeys} from './storeys.js'

test('Desk names follow the owner, not the person picking up the item',()=>{
 const file={label:'서류철',node:new Group()},diary={diary:true,node:new Group()}
 file.node.position.set(-2.85,.816,5.62)
 diary.node.position.set(1.304,.814,5.857)
 for(const it of [file,diary]){registerDesk(it);it.node.position.set(0,1,0)}
 assert.equal(itemName(file,[]),'정 대리의 서류철')
 assert.equal(itemName(diary,[]),'이 대리의 다이어리')
 assert.equal(itemName(diary,[{name:'민 과장',seat:{x:2.17,z:6.5}}]),'민 과장의 다이어리')
})
test('Coffee heals once, caps at max HP and survives a trip to a different floor',()=>{
 const p={hp:100,maxHP:100},cup={node:new Group(),coffee:true,liquid:[{visible:true}]}
 const propFX={clear(){}},items=[cup]
 const change=storeys({items,blocks:[],floors:{panes:[],portals:[]},hideSlot(){},shards:propFX,propFX})
 assert.equal(drink(p,cup),0)
 assert.equal(cup.liquid[0].visible,true)
 p.hp=41
 assert.equal(drink(p,cup),25)
 assert.equal(drink(p,cup),0)
 assert.equal(p.hp,66)
 assert.equal(cup.liquid[0].visible,false)
 change(3,2)
 assert.equal(cup.liquid[0].visible,true)
 p.hp=94
 assert.equal(drink(p,cup),6)
 assert.equal(p.hp,100)
 change(2,3)
 assert.equal(cup.liquid[0].visible,false)
 p.hp=80
 assert.equal(drink(p,cup),0)
 assert.equal(p.hp,80)
})
