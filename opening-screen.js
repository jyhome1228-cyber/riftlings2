// Keep the office clock stopped until the user chooses Start and finishes
// the introduction. The manual and sound switch use the same state as pause.
export function titles(root,unlock,go,{guide,closeGuide,mix,enabled,first,train,decline}){
 const find=id=>root.querySelector('#'+id)
 const menu=find('titleMenu'),start=find('startGame'),skip=find('skipTitle')
 const manual=find('titleGuide'),audio=find('titleMix'),copy=root.querySelector('p')
 const lesson=find('titlePractice')
 const prompt=find('tutorialPrompt'),yes=find('tutorialYes'),no=find('tutorialNo')
 const buttons=[start,lesson,manual,audio].filter(Boolean)
 let training=false
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 let selected=start,reading=false,leaving=false,timer

 function select(button){
  selected.classList.remove('selected')
  selected=button
  selected.classList.add('selected')
 }
 function syncMix(){
  audio.setAttribute('aria-pressed',String(enabled()))
  find('titleSound').textContent=enabled()?'켜짐':'꺼짐'
 }
 function launch(practice){
  if(training||reading||guide.open||prompt.open)return
  if(train&&!practice&&first?.()){
   prompt.showModal()
   return
  }
  if(train&&practice){
   unlock()
   training=true
   train(()=>{training=false;begin(true)})
  }else begin()
 }
 function begin(unlocked=false){
  if(reading||guide.open)return
  reading=true
  if(!unlocked)unlock()
  root.classList.add('reading')
  skip.focus({preventScroll:true})
  copy.textContent='퇴근 1분 전.\n제발 아무도 날 부르지 마라.'
  timer=setTimeout(()=>finish(false),1620)
 }
 function finish(skipped){
  if(!reading||leaving)return
  leaving=true
  clearTimeout(timer)
  skip.disabled=true
  root.classList.add('reveal')
  setTimeout(()=>{
   root.remove()
   document.body.classList.remove('prologue')
   window.removeEventListener('keydown',key,true)
   if(skipped){go();return}
   const place=document.getElementById('officeArrival')
   place.hidden=false
   setTimeout(()=>{place.hidden=true;go()},1180)
  },reduced?0:460)
 }
 function key(e){
  if(training||guide.open||e.metaKey||e.ctrlKey||e.altKey)return
  const code=e.code
  const confirm=['Enter','NumpadEnter','Space'].includes(code)
  const step=['ArrowDown','KeyS'].includes(code)?1:['ArrowUp','KeyW'].includes(code)?-1:0
  if(prompt.open){
   if(code==='Tab')return
   e.preventDefault()
   e.stopImmediatePropagation()
   if(e.repeat)return
   if(code==='Escape')prompt.close()
   else if(confirm)(document.activeElement===no?no:yes).click()
   else if(step||['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code))
    (document.activeElement===no?yes:no).focus({preventScroll:true})
   return
  }
  if(!confirm&&!step&&!['KeyI','KeyM','Escape'].includes(code))return
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.repeat||leaving)return
  if(reading){
   if(confirm||code==='Escape')finish(true)
   return
  }
  if(step)buttons[(buttons.indexOf(selected)+step+buttons.length)%buttons.length].focus({preventScroll:true})
  else if(confirm)selected.click()
  else if(code==='KeyI')manual.click()
  else if(code==='KeyM')audio.click()
  else start.focus({preventScroll:true})
 }
 for(const button of buttons){
  button.onfocus=()=>select(button)
  // Closing a modal can fire pointerenter under a stationary mouse.
  button.onpointermove=e=>{if(e.pointerType==='mouse'&&selected!==button)select(button)}
 }
 manual.onclick=()=>{
  if(guide.open||reading)return
  manual.focus({preventScroll:true})
  closeGuide.textContent='메뉴로 돌아가기'
  closeGuide.setAttribute('aria-label','시작 메뉴로 돌아가기')
  guide.showModal()
  guide.scrollTop=0
 }
 audio.onclick=()=>{mix();syncMix()}
 yes.onclick=()=>{
  if(!prompt.open)return
  prompt.close()
  launch(true)
 }
 no.onclick=()=>{
  if(!prompt.open)return
  prompt.close()
  decline?.()
  begin()
 }
 start.onclick=()=>launch(false)
 if(lesson)lesson.onclick=()=>launch(true)
 skip.onclick=()=>finish(true)
 syncMix()
 find('loadingPanel').hidden=true
 menu.hidden=false
 window.addEventListener('keydown',key,true)
}
export function chatPing(ctx){
 if(!ctx||ctx.state!=='running')return
 for(const [offset,hz] of [[0,880],[.105,1175]]){
  const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+offset
  osc.type='sine'
  osc.frequency.setValueAtTime(hz,t)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(.135,t+.009)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.26)
  osc.connect(gain);gain.connect(ctx.destination)
  osc.start(t);osc.stop(t+.28)
 }
}
