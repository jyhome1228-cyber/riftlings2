// Only the three regular posts refill. The four vehicle seats have one
// deployment apiece and never consume a street SWAT or security slot.
const uniforms={
 shield:['방패 경찰','방패 지원','방패 뒤로 붙어!',94,0x163659],
 patrol:['경찰','112 신고 출동','경찰입니다! 멈추세요!',94,0x163659],
 gunner:['기관총 사수','기동대','사격 개시!',111,0x304351],
 heavy:['기갑병','중장갑 진압대','엄호해! 내가 들어간다!',198,0x252f3b]
}

export function responseDeck(random=Math.random){
 let regular=[],seats=[]
 function shuffle(deck){
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1))
   const previous=deck[j];deck[j]=deck[i];deck[i]=previous
  }
  return deck
 }
 return {
  next(number){
   // A readable shield opens the encounter. Deal without replacement
   // so a short fight always sees both specialist silhouettes.
   if(number===1){
    regular=shuffle(['heavy','gunner'])
    return 'shield'
   }
   if(!regular.length)regular=shuffle(['patrol','shield','gunner','heavy'])
   return regular.pop()
  },
  seat(index){
   if(index===0)seats=shuffle(['gunner','gunner','heavy','shield'])
   return seats[index]
  }
 }
}

export function responder(unit,x,z,number,vehicleIndex=null){
 const vehicleTeam=vehicleIndex!==null
 const [title,nickname,line,hp,coat]=uniforms[unit]
 const name=vehicleTeam?'특공대 '+title:title+' '+number
 return {unit,vehicleTeam,vehicleIndex,police:true,security:true,entering:!vehicleTeam,
  name,nickname,line,x,z,hp,maxHP:hp,coat,client:false,shieldBearer:unit==='shield'}
}

export function patrolPost(patrol,now){
 let lane=0
 for(let slot=0;slot<patrol.length;slot++){
  const o=patrol[slot]
  if(o.vehicleTeam)continue
  if(!o.hp&&now>=o.replaceAt)return {slot,lane}
  lane++
 }
 if(lane<3)return {slot:patrol.length,lane}
}

const patterns={
 gunner:{shots:7,interval:.095,rest:1.33,damage:3},
 heavy:{shots:5,interval:.135,rest:1.51,damage:5}
}
export const automaticOfficer=o=>o.unit==='gunner'||o.unit==='heavy'
export const policePower=o=>patterns[o.unit]?.damage??(o.swat?4:9)

// Lock the next exchange to a single shooter. Each round rechecks the
// sightline and tracks the previous aim, so moving across a burst works.
// A shot striking the officer, cover, or evasion cancels the rest.
export function suppress(o,p,now,teamReady,ready,fire){
 const spec=patterns[o.unit]
 const burst=o.salvo
 if(!ready||!o.hp||!p.hp||o.hit>.12||o.down||!o.gun){
  o.salvo=null
  return teamReady
 }
 if(!burst){
  if(o.cd>0||now<teamReady||p.hit)return teamReady
  o.salvo={next:now,count:0,x:p.pos.x,z:p.pos.z}
  o.cd=spec.rest+spec.interval*(spec.shots-1)
  o.msg=o.line;o.time=.85
  teamReady=now+spec.interval*(spec.shots-1)+.4
 }
 const s=o.salvo
 if(now<s.next)return teamReady
 // No accumulated shots after a missed frame, hard hit or menu transition.
 if(now-s.next>.21){o.salvo=null;return teamReady}
 const dx=s.x-p.pos.x,dz=s.z-p.pos.z
 const sweep=Math.sin(s.count*1.78)*.125
 const x=s.x+sweep*Math.cos(o.root.rotation.y)
 const z=s.z-sweep*Math.sin(o.root.rotation.y)
 const y=1.29+.17*Math.sin(s.count*2.4)
 fire(o,p,{x,y,z,hit:Math.hypot(x-p.pos.x,z-p.pos.z)<.35})
 s.count++
 s.x=p.pos.x+.21*dx;s.z=p.pos.z+.21*dz
 s.next=Math.max(s.next+spec.interval,now+spec.interval*.6)
 if(s.count===spec.shots)o.salvo=null
 return teamReady
}
