// The office has one opening per playthrough. The notification stays on
// screen until the player approaches Kim. Only the first banner can be cued independently of the physics clock.
export function opening(){
 let phase='thought',time=0,clock=0
 const change=to=>{phase=to;time=0}
 function notify(){
  if(phase!=='thought')return
  change('message')
  return 'notify'
 }
 return {
  notify,
  get phase(){return phase},
  get time(){return time},
  get locked(){return !['counter','brawl'].includes(phase)},
  get waiting(){return phase==='confront'||phase==='strike'},
  step(dt,near){
   clock+=dt;time+=dt
   if(phase==='thought'&&clock>=2.25)return notify()
   if(phase==='message'&&near&&time>=1.48){change('confront');return 'complain'}
   if(phase==='confront'&&time>=1.31){change('strike');return 'hit'}
  },
  struck(){if(phase==='strike')change('counter')},
  fight(){
   if(phase!=='counter')return false
   change('brawl');return true
  }
 }
}
export function riseFromDesk(o,dt){
 if(!o.riseAt)return
 o.riseAt=Math.max(.001,o.riseAt-dt)
 if(o.riseAt>1.07)return
 const t=1-o.riseAt/1.07,soft=t*t*(3-2*t)
 const {x,z,exitX,exitZ}=o.seat
 o.seatBlend=1-Math.min(1,soft*1.64)
 o.pos.x=x+(exitX-x)*soft
 o.pos.z=z+(exitZ-z)*soft*soft
 o.root.rotation.y=Math.PI-Math.sign(exitX-x)*1.67*soft
 if(o.riseAt<=.001){
  o.pos.set(exitX,0,exitZ);o.seatBlend=0;o.riseAt=0
  o.home=exitZ;o.homePos.copy(o.pos)
  o.record.stood=true
 }
}
export function callColleagues(staff,now){
 let i=0
 for(const o of staff){
  if(!o.responder||!o.hp||o.count)continue
  const delay=i*.18
  o.count=1;o.join=true
  if(o.seatBlend)o.riseAt=1.07+delay
  o.msg=['너 뭐 하는 거야!','야, 김 부장님을 쳐?','박 대리, 미쳤어?','너 거기 안 서?'][i]
  o.time=2.48+delay
  o.quietUntil=now+1.51+delay
  o.nextShout=now+4.1+delay
  o.nextThrow=now+6+i*.64
  i++
 }
 return i
}
