// The office has one opening per playthrough. The notification stays on
// screen until the player approaches Kim. Only the first banner can be cued independently of the physics clock.
export function opening(){
 let phase='thought',time=0,clock=0,scolded=false,skipped=false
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
  get skipping(){return skipped},
  get skippable(){return !skipped&&(this.waiting||phase==='stung'||phase==='reflection')},
  skip(){
   if(skipped||phase!=='message'&&!this.skippable)return false
   skipped=true
   return true
  },
  step(dt,near){
   clock+=dt;time+=dt
   if(phase==='thought'&&clock>=.72)return notify()
   if(phase==='message'&&near&&time>=1.48){change('confront');return 'complain'}
   // Keep the actual approach, contact and recoil. Skipping never deals
   // damage directly or starts another swing if the hook is in flight.
   if(skipped){
    if(phase==='confront'&&time>=.36){change('strike');return 'hit'}
    if(phase==='stung'&&time>=.35||phase==='reflection'){
     skipped=false;change('counter');return 'tutorial'
    }
   }
   if(phase==='confront'&&!scolded&&time>=2.32){
    scolded=true
    return 'scold'
   }
   if(phase==='confront'&&time>=5.12){change('strike');return 'hit'}
   if(phase==='stung'&&time>=2){change('reflection');return 'think'}
   if(phase==='reflection'&&time>=3.05){change('counter');return 'tutorial'}
  },
  struck(){if(phase==='strike')change('stung')},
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
// A wave is based on defeated opponents, not elapsed wall time. A player
// can leave the office rather than fight everyone. Re-entering restores the
// actual activated staff instead of restarting the scene or duplicating NPCs.
export function officeEscalation(){
 let stage=0,pending=0,announcement='',until=0
 const line=['','야, 김 부장님한테 뭐 하는 거야!','박 대리 미친 거 아니에요?','지금 뭐 하는 거예요!','밖에서 다 들리는데, 무슨 소란이야?']
 const titles=['','직원들이 몰려옵니다!','다른 직원들이 다가옵니다','사무실 동료들이 일어납니다','복도에서 직원들이 들어옵니다']
 function group(o){return o.record?.incidentGroup??o.incidentGroup}
 function mark(o,n){o.incidentGroup=n;if(o.record)o.record.incidentGroup=n}
 const defeated=actors=>actors.every(o=>!o.hp&&!o.flight)
 function activate(staff,n,now){
  let i=0
  for(const o of staff){
   if(group(o)!==n||!o.hp)continue
   if(o.record)o.record.incidentActive=true
   if(o.golf)continue
   o.incidentGroup=n
   if(o.count)continue
   const delay=(n===3?.67:.44)*i
   o.count=1;o.join=true;o.flee=null;o.witness=null;o.lost=false;o.search=null
   if(o.seatBlend)o.riseAt=1.07+delay
   o.msg=i===0?line[n]:n===4?'여기 무슨 일이에요?':n===2?'야, 박 대리! 정신 차려요!':'너 거기 안 서?'
   o.time=2.85+delay;o.waveSpeakUntil=now+2.85+delay
   o.quietUntil=now+(n===3?2.05:1.32)+delay
   o.nextRemark=now+5;o.nextShout=now+5;o.nextThrow=o.quietUntil+(i%2===1&&n!==2?0:3.7)
   o.cd=Math.max(o.cd||0,.48)
   if(n===2&&i===0)o.waveCoffee='seek'
   i++
  }
  announcement=titles[n];until=now+3.1
 }
 function start(staff,now){
  if(stage)return false
  const office=staff.filter(o=>o.golf||o.seat&&(o.record?.z??o.home)>-7.1)
  const responders=office.filter(o=>o.responder)
  for(const o of staff){
   if(o.role||o.security||o.reinforcement)continue
   mark(o,o.golf||responders.indexOf(o)>=0&&responders.indexOf(o)<2?1:
     responders.includes(o)?2:office.includes(o)?3:4)
  }
  stage=1;activate(staff,stage,now)
  return true
 }
 function step(staff,now,player=null){
  if(!stage||stage>3)return false
  // Unengaged staff stay in the office if the player already escaped.
  // A committed pursuer still follows the normal path to the lift.
  if(stage===2&&player?.pos.z< -7.1){pending=0;return false}
  if(!defeated(staff.filter(o=>group(o)===stage))){pending=0;return false}
  if(!pending){pending=now+(stage===2?2.35:.67);return false}
  if(now<pending)return false
  pending=0;stage++;activate(staff,stage,now)
  return true
 }
 function restore(staff,now){
  if(!stage)return
  for(const o of staff){
   if(!o.record?.incidentActive||!o.hp)continue
   o.incidentGroup=group(o);o.count=1;o.join=true;o.quietUntil=now+.32
   if(o.seatBlend)o.riseAt=1.07
   o.nextShout=now+3;o.nextThrow=now+2;o.cd=.64
  }
  pending=0
 }
 return {start,step,restore,group,get stage(){return stage},status:now=>now<until?announcement:''}
}
