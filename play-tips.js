export const tips=[
 '맞기 직전 우클릭으로 막고 바로 좌클릭하면 카운터펀치가 나갑니다.',
 '호출이 오면 승강기에서 표시된 층을 누르세요.',
 '앉은 직원 뒤에서 책을 들고 좌클릭하면 표지로 후려쳐요.',
 '멱살을 잡히면 ‘뿌리치기’로 빠져나오세요.',
 'Space로 점프한 뒤 좌클릭하면 날아차기, 한 번 더 누르면 착지 후 훅이 나가요.',
 '책상 커피는 E 두 번, 승강기 옆 자판기는 E 한 번으로 마셔요.'
]
const touchTips=[
 '맞기 직전에 가드하고 훅이 반격으로 바뀌면 바로 누르세요.',
 tips[1],
 '앉은 직원 뒤에서 책을 들고 ‘후려치기’를 눌러 보세요.',
 tips[3],
 '점프 후 날아차기를 누르세요. 공중에서 훅을 누르면 착지 후 바로 이어져요.',
 '승강기 옆 자판기에서는 ‘커피 마시기’만 누르면 돼요.'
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
