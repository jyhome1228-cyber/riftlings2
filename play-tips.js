import {serving} from './coffee.js'

export const tips=[
 '커피 한 잔으로 체력을 최대 '+serving+' 회복해요.',
 '나무 몽둥이는 주먹보다 강해요.',
 '골프채로 연속 공격하면 두 번째는 내려찍기예요.',
 '멱살을 잡히면 ‘뿌리치기’로 빠져나오세요.',
 '맨손으로 점프한 뒤 발차기를 누르면 드롭킥이 나가요.',
 '대걸레를 가로로 휘두르면 최대 네 명까지 맞아요.'
]
export function tipRotation(node){
 let last=-1,shown=0,previous,visible=false
 return (now,blocked)=>{
  const dt=previous==null?0:Math.min(.2,Math.max(0,now-previous))
  previous=now
  if(!blocked&&visible)shown+=dt
  visible=!blocked
  const index=Math.floor(shown/9)%tips.length
  if(index!==last&&!blocked){node.textContent=tips[index];last=index}
  if(node.hidden!==blocked)node.hidden=blocked
 }
}
