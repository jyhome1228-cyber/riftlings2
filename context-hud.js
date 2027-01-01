// Keep the game scene visible. Only surface actions that can actually fire.
export function contextHUD($,body,again){
 const tag=$('edgeHint'),bar=$('grip'),end=$('endCard'),button=$('restart')
 const toggle=(id,on)=>body.classList.toggle(id,!!on)
 button.onclick=again
 function label(id,text){const n=$(id);if(n.textContent!==text)n.textContent=text}
 function show({player,level,camera,touch,held,releasing,slamming,throwing,phase,opening,ready,falling,ended,fell,busy}){
  toggle('hurt',player.hp<=Math.round((player.maxHP||100)*.32))
  toggle('falling',falling)
  toggle('finished',ended)
  toggle('gripping',held&&!busy)
  toggle('throwReady',ready)
  end.hidden=!ended
  bar.hidden=!held||busy
  tag.hidden=true
  if(ended){
   label('resultFloor',level+'F   ·   박 대리')
   label('resultTitle',fell?'창밖으로 추락했습니다':'체력이 다했습니다')
   label('resultDetail',fell?'깨진 창문 앞에서는 한 걸음 물러나세요.':'커피가 있는 책상에서 체력을 회복할 수 있어요.')
   return
  }
  if(busy)return
  const locked=!!(held&&(releasing||slamming))
  $('jab').disabled=$('special').disabled=locked
  if(held){
   label('gripName',held.name)
   const action=releasing?'내려놓는 중':throwing?'던지는 중':slamming?'내리꽂는 중':
     ready?'창밖으로 던지기':!touch?'내리꽂기':phase==='hold'?'멱살 잡음':phase==='lift'?'들어 올리는 중':'잡는 중'
   label('gripMove',action)
   label('gripKey','좌클릭')
   $('gripKey').hidden=touch||locked
   $('gripThrow').hidden=touch||locked||ready
   $('gripDrop').hidden=touch||locked
   label('jab',ready?'던지기':'내리꽂기')
   label('special','던지기')
  }
  if(!opening)return
  const x=opening.x-player.pos.x,z=opening.z-player.pos.z
  const metres=Math.hypot(x,z)
  if(metres>2.45&&!held)return
  const q=opening.clone().project(camera)
  const onScreen=q.z>=-1&&q.z<=1&&Math.abs(q.x)<.8
  const right=q.x*(q.z>1?-1:1)>0
  const screenX=onScreen?50+q.x*50:right?84:16
  tag.hidden=false
  tag.style.left=Math.max(16,Math.min(84,screenX))+'%'
  tag.style.top=(onScreen?Math.max(touch?31:23,Math.min(55,44-q.y*50)):37)+'%'
  tag.dataset.side=onScreen?'center':right?'right':'left'
  label('edgeText',ready?'던지기 가능':held?'깨진 창':'추락 주의')
  label('edgeRange',metres.toFixed(1)+' m')
 }
 return show
}
