import {missions} from './missions.js'

// The clear and the next assignment take turns in the same HUD slot. The
// game clock freezes on pause and a finishing camera can defer the reveal.
export function missionView($){
 const card=$('floorMission'),step=$('missionStep'),place=$('missionPlace'),goal=$('missionGoal')
 const notice=$('missionNotice'),cleared=$('missionCleared'),next=$('missionNext')
 let last=-1,stage,pending=false,until=0
 function update({index,total,floor,department,target,here,current=1,done=false,hidden=false,cinematic=false,elapsed=0}){
  const mode=done?(current===1?'done':'return'):here?'fight':'call'
  if(card.hidden!==!!(hidden||cinematic))card.hidden=!!(hidden||cinematic)
  if(index!==last||mode!==stage){
   pending=index>last&&index>0&&(mode==='call'||mode==='done')
   last=index
   stage=mode
   until=0
   notice.hidden=true
   step.textContent=(done?total:index+1)+' / '+total
   place.textContent=done?'전 층 완료':floor+'층 '+department+(here?'':' 호출')
   goal.textContent=done?(current===1?'정문으로 퇴근하기':'승강기로 1층 로비 이동'):here?target+' 제압':'승강기로 이동 · '+target
   card.dataset.stage=stage
  }
  if(card.hidden)return
  if(pending){
   pending=false
   cleared.textContent=missions[index-1].target+' 제압'
   next.textContent=done?'1층 로비 → 정문으로 퇴근':'엘리베이터 → '+floor+'층 '+department
   notice.hidden=false
   until=elapsed+4.5
   if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
    card.animate?.([{translate:'0 -8px',opacity:.45},{translate:'0 0',opacity:1}],{duration:240,easing:'ease-out'})
   }
  }else if(until&&elapsed>=until){
   until=0
   notice.hidden=true
  }
 }
 return {update}
}
