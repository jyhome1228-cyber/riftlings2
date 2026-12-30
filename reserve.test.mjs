import test from 'node:test'
import assert from 'node:assert/strict'
import {coffeeReserve} from './coffee.js'

test('Carried coffee is issued once, restores to 80% and never hurts or revives',()=>{
 const bag=coffeeReserve(),p={hp:36,maxHP:100}
 assert.equal(bag.drink(p),0)
 assert.equal(bag.issue(),true)
 assert.equal(bag.count,3)
 for(const hp of [0,80,94,100]){
  p.hp=hp
  assert.equal(bag.drink(p),0)
  assert.equal(p.hp,hp)
  assert.equal(bag.count,3)
 }
 for(const hp of [1,35,79]){
  p.hp=hp
  assert.equal(bag.drink(p),80-hp)
  assert.equal(p.hp,80)
  assert.equal(bag.issue(),false)
 }
 p.hp=23
 assert.equal(bag.drink(p),0)
 assert.equal(bag.count,0)
 const next=coffeeReserve()
 next.issue();p.maxHP=125
 assert.equal(next.drink(p),77)
 assert.equal(p.hp,100)
})
