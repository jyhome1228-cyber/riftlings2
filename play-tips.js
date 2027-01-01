export const tips=[
 '맨손일 때 우클릭을 유지해 막고, 손을 떼고 K로 반격하세요.',
 '호출이 오면 승강기에서 표시된 층을 누르세요.',
 '앉은 직원 뒤에서 책을 들고 좌클릭하면 표지로 후려쳐요.',
 '멱살을 잡히면 ‘뿌리치기’로 빠져나오세요.',
 '점프 후 좌클릭으로 날아차기, 한 번 더 클릭하면 착지 후 훅이 나가요.',
 '대걸레를 가로로 휘두르면 최대 네 명까지 맞아요.'
]
const touchTips=[
 '맞기 직전에 ‘가드’를 누르면 피해 없이 반격할 수 있어요.',
 tips[1],
 '앉은 직원 뒤에서 책을 들고 ‘후려치기’를 눌러 보세요.',
 tips[3],
 '날아차기 중 훅을 누르고, 훅이 맞으면 발차기로 마무리하세요.',
 tips[5]
]
export function tipRotation(node){
 let last,shown=0,previous,visible=false
 return (now,blocked,touch=false)=>{
  const dt=previous==null?0:Math.min(.2,Math.max(0,now-previous))
  previous=now
  if(!blocked&&visible)shown+=dt
  visible=!blocked
  const list=touch?touchTips:tips
  const text=list[Math.floor(shown/9)%list.length]
  if(text!==last&&!blocked){node.textContent=text;last=text}
  if(node.hidden!==blocked)node.hidden=blocked
 }
}
