import {departments, roster} from './tenants.js'

// The roster defines each floor's opponent and fighting style. Only the
// route is scripted. Live NPC instances are recycled between landings.
const order = [3, 2, 4, 5, 6, 7, 1]
export const missions = order.map(floor => {
 const {name:target,boss}=roster(floor).find(o=>o.boss)
 return {floor,department:departments[floor],target,boss}
})
export const startingHP = 180
export function campaign(){
 let index=0
 const next=()=>missions[index]
 return {
  get index(){return index},
  get current(){return next()},
  get done(){return index===missions.length},
  get total(){return missions.length},
  // Both lift buttons and keyboard shortcuts consult the same gate.
  permits(floor){return !next()||next().floor===floor},
  clear(floor,actor){
   const mission=next()
   if(!mission||mission.floor!==floor||actor.hp!==0||
      actor.boss!==mission.boss||actor.name!==mission.target)return false
   index++
   return true
  }
 }
}
