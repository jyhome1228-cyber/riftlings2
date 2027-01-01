// All times are in game seconds. The two gloved fighters can show their
// guard on approach. Everyone else has to read an actual incoming strike.
const profiles={
 gym:    {hold:.67,delay:.24,reload:2.85,hand:-1,duration:.395,power:13,probe:true},
 angler: {hold:.57,delay:.29,reload:3.05,hand: 1,duration:.446,power:11},
 boxer:  {hold:.54,delay:.18,reload:2.18,hand: 1,duration:.358,power:10,probe:true},
 striker:{hold:.59,delay:.21,reload:2.57,hand:-1,duration:.503,power:13,kick:true},
 chair:  {hold:.61,delay:.28,reload:2.93,hand: 1,duration:.555,power:15,kick:true},
 captain:{hold:.62,delay:.214,reload:2.36,hand:-1,duration:.382,power:12}
}
function defendable(type,s){
 return s&&!s.counter&&!s.rear&&!s.dive&&!s.sweeping&&
  (type==='오른훅'||type==='왼훅'||type==='발차기'||type==='니킥'||type==='날아차기')
}
function reset(o){
 o.coverUntil=o.answerAt=o.probeUntil=0
}
function facing(o,p){
 const dx=p.pos.x-o.pos.x,dz=p.pos.z-o.pos.z,a=o.root.rotation.y
 return dx*Math.sin(a)+dz*Math.cos(a)>.39*Math.hypot(dx,dz)
}

// A high guard must physically get in place before contact. A rear strike,
// a stagger, a weapon or a punish interrupts any reply already in progress.
export function bossDefense(o,p,type,now,bypass){
 const profile=profiles[o.boss]
 if(!profile||bypass||!(now<o.coverUntil&&o.block>.68)||o.swing||o.holding||o.down||
    o.flight||o.seatBlend||now<o.openUntil||!defendable(type,p.swing)||!facing(o,p)){
  reset(o)
  return false
 }
 // Even a flurry gets just one reply. A second block cannot postpone it.
 if(!o.answerAt)o.coverUntil=o.answerAt=now+profile.delay
 return true
}

// Called from the ordinary duel. The reply is a real attack with the same
// wind-up, reach, evasion, collision and player parry rules as a normal hit.
export function guardBeat(o,p,dt,now,d,visible,busy,navigate){
 const profile=profiles[o.boss]
 if(!profile)return false
 if(!visible||d>3.2||p.down||p.flight||o.down||o.flight||o.holding||now<o.openUntil){
  reset(o)
  return false
 }
 if(o.answerAt){
  if(now<o.answerAt)return true
  if(now>o.answerAt+.38||busy||d>1.86){
   reset(o)
   return false
  }
  if(d>(profile.kick?1.54:1.21)){
   navigate(o,p.pos,dt,3.2)
   return true
  }
  reset(o)
  const {duration,power,hand:side}=profile,leg=!!profile.kick
  o.swing={type:leg?'발차기':side===1?'왼훅':'오른훅',side,t:0,contact:.43,
   target:p,duration,leg,power,counter:true}
  o.cd=duration+.94
  o.openUntil=now+duration+.64
  return true
 }
 if(now<o.coverUntil)return true
 if(o.sequence||now<o.coverReady||o.cd>.34||busy||o.hit>.04||now<o.quietUntil)return false
 const s=p.swing
 const read=s?.target===o&&!s.done&&s.t<(s.contact??.43)&&d<1.96&&defendable(s.type,s)
 if(profile.probe&&d>1.72)o.probeUntil=now+.83
 if(!read&&!(now<o.probeUntil&&d<1.42))return false
 o.probeUntil=o.feintEnd=0
 o.coverUntil=now+profile.hold
 o.coverReady=now+profile.reload
 return true
}
