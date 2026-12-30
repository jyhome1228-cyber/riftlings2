// The simulator owns game time. Pausing suspends the same audio clock used
// by music, the outdoor mix, voices and impacts, keeping their offsets intact.
export function pauseMenu({$,canvas,available,clearControls,resetClock,audio,mix,enabled,guide}){
 const menu=$('pauseMenu'),resumeButton=$('resumeGame'),audioButton=$('pauseMix')
 const trigger=$('pauseGame'),liftTrigger=$('pauseLift')
 let active=false,relock=false
 function updateMix(){
  audioButton.setAttribute?.('aria-pressed',String(enabled()))
  $('pauseSound').textContent=enabled()?'켜짐':'꺼짐'
 }
 function show(){
  if(active||!available())return
  active=true
  relock=document.pointerLockElement===canvas
  clearControls()
  if(relock)document.exitPointerLock()
  const ctx=audio()
  if(ctx&&ctx.state!=='closed')ctx.suspend()?.catch(()=>{})
  globalThis.navigator?.vibrate?.(0)
  document.body.classList.add('gamePaused')
  $('pauseWhere').textContent=$('where').textContent
  $('pauseHp').textContent=$('hp').textContent
  updateMix()
  menu.showModal()
  resumeButton.focus({preventScroll:true})
 }
 function resume(){
  if(!active||document.hidden||guide.open)return
  active=false
  if(menu.open)menu.close()
  document.body.classList.remove('gamePaused')
  clearControls()
  resetClock()
  trigger.blur?.()
  liftTrigger.blur?.()
  const ctx=audio()
  if(ctx&&ctx.state!=='closed')ctx.resume()?.catch(()=>{})
  if(relock&&!document.pointerLockElement){
   try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
  relock=false
 }
 function key(e){
  if(guide.open)return false
  const shortcut=(e.code==='KeyP'||e.code==='Pause')&&!e.metaKey&&!e.ctrlKey&&!e.altKey
  // Esc still frees the cursor during gameplay and closes a nested guide.
  if((shortcut&&(active||available()))||(active&&e.code==='Escape')){
   e.preventDefault()
   if(!e.repeat){if(active)resume();else show()}
   return true
  }
  return active
 }
 trigger.onclick=liftTrigger.onclick=show
 resumeButton.onclick=resume
 audioButton.onclick=()=>{mix();updateMix()}
 $('pauseGuide').onclick=()=>{
  $('closeGuide').textContent='일시정지로 돌아가기'
  $('closeGuide').setAttribute?.('aria-label','일시정지로 돌아가기')
  guide.showModal()
 }
 menu.oncancel=e=>{e.preventDefault();resume()}
 return {get active(){return active},show,key}
}
