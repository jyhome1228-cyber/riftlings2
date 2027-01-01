// A first, uninterrupted spoken reaction. More hits can stagger the victim,
// but cannot restart the speech timer or erase the line mid-sentence.
export function provoke(o, now, line) {
 if (o.count===1 || now>=(o.quietUntil??0)) {
  o.msg=line(o)
  o.time=1.83
 }
 if(o.count===1) {
  o.quietUntil=now+1.32+(o.i%3)*.09
  o.nextShout=now+3.4
  o.nextThrow=o.quietUntil+.3
  o.cd=Math.max(o.cd||0,.55)
 }
}
export function lobbyEncounter(){
 let active=false
 const alert=(target,guards,player,clear)=>{
  if(active||!guards.some(g=>g.hp>0&&(g===target||clear(g.pos,target.pos)||clear(g.pos,player.pos))))return false
  active=true
  return true
 }
 return {
  get active(){return active},
  alert,
  leave(){active=false}
 }
}
