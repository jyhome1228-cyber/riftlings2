// The same meshes are used on several floors. Identify a desk by its
// original position, even after someone has moved its chair or monitor.
import {serving,setFull} from './coffee.js'
const xs=[-4.25,-2.17,2.17,4.25], zs=[-4.8,-1.35,2.1,5.55]
const owners=['송 대리','이 사원','정 차장','민 주임',
              '류 과장','최 과장','한 대리','윤 사원',
              '신 실장','박 대리','오 팀장','서 과장',
              '배 사원','정 대리','이 대리','임 주임']
export function registerDesk(it){
 const {x,z}=it.node.position
 const ix=xs.findIndex(k=>Math.abs(k-x)<1.02)
 const iz=zs.findIndex(k=>Math.abs(k-z)<1.02)
 if(ix!==-1&&iz!==-1)it.desk={x:xs[ix],z:zs[iz]+.95,index:iz*4+ix}
}
export function itemName(it,staff){
 const d=it.desk
 const owner=d&&(staff.find(o=>o.seat&&Math.abs(d.x-o.seat.x)<.05&&Math.abs(d.z-o.seat.z)<.05)?.name||owners[d.index])
 const kind=it.coffee?(it.empty?'빈 머그컵':'커피'):it.diary?'다이어리':it.label
 return owner?owner+'의 '+kind:kind
}
export const refill=serving
export function drink(player,it){
 if(!it?.coffee||it.empty||player.hp<=0)return 0
 const gain=Math.min(refill,player.maxHP-player.hp)
 if(gain<=0)return 0
 player.hp+=gain
 setFull(it,false)
 return gain
}
