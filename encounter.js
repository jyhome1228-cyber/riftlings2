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
 let active=false,found=false,drawn=false,armedAt=Infinity,promptUntil=0
 const alert=(target,guards,player,clear,now)=>{
  if(active||!guards.some(g=>g.hp>0&&(g===target||clear(g.pos,target.pos)||clear(g.pos,player.pos))))return false
  active=true
  promptUntil=now+3.3
  return true
 }
 return {
  get active(){return active},get found(){return found},get drawn(){return drawn},
  find(){found=true},
  alert,
  offer(now){return found&&active&&!drawn&&now<promptUntil},
  decline(){promptUntil=0},
  toggle(now){
   if(!active||!found)return false
   drawn=!drawn;promptUntil=0
   if(drawn)armedAt=Math.min(armedAt,now+.95)
   return true
  },
  armed(now){return now>=armedAt},
  leave(){active=drawn=false;armedAt=Infinity;promptUntil=0}
 }
}
