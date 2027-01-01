export const tips=[
 '책이나 화분을 집어 직원에게 던질 수 있어요.',
 '호출이 오면 승강기에서 표시된 층을 누르세요.',
 '골프채로 연속 공격하면 두 번째는 내려찍기예요.',
 '멱살을 잡히면 ‘뿌리치기’로 빠져나오세요.',
 '날아차기 중 훅을 누르고, 훅이 맞으면 발차기로 마무리하세요.',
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
