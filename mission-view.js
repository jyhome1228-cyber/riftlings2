// A change of destination is its own call notification. Never open a modal,
// take focus, queue a caption or replay a call after closing the lift.
export function missionView($){
 const card=$('floorMission'),step=$('missionStep'),place=$('missionPlace'),goal=$('missionGoal')
 let last=-1,finished=false,atDestination
 function update({index,total,floor,department,target,here,done=false,hidden=false}){
  if(card.hidden!==!!hidden)card.hidden=!!hidden
  if(hidden)return
  // An index maps to one fixed floor and opponent for the entire run.
  if(index===last&&finished===done&&here===atDestination)return
  atDestination=here
  const call=index>last&&index>0||done&&!finished
  last=index
  finished=done
  step.textContent=(done?total:index+1)+' / '+total
  place.textContent=done?'전 층 완료':floor+'층 '+department+(here?'':' 호출')
  goal.textContent=done?'정문으로 퇴근하기':here?target+' 제압':'승강기로 이동 · '+target
  card.dataset.stage=done?'done':here?'fight':'call'
  if(call&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   card.animate?.([
    {translate:'0 -6px',backgroundColor:'#765019'},
    {translate:'0 0',backgroundColor:'#493414',offset:.1},
    {translate:'0 0',backgroundColor:'#0b192bf2'}
   ],{duration:1250,easing:'ease-out'})
  }
 }
 return {update}
}
