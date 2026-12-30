// One user gesture unlocks audio. The story clock starts only after the
// first rendered office frame is ready and the player has read the titles.
export function titles(root,unlock,go){
 const button=root.querySelector('button'),copy=root.querySelector('p')
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 const lines=['나, 박 대리.','오늘도 시안을 고치다 보니\n하루가 다 갔다.','퇴근까지 딱 1분.\n제발 아무도 날 부르지 마라.']
 let step=-1,timer,skipped=false
 function advance(){
  clearTimeout(timer)
  if(step===lines.length)return
  if(step<0){
   unlock()
   root.classList.add('reading')
   button.textContent='건너뛰기'
  }
  step++
  if(step===lines.length){
   button.disabled=true
   root.classList.add('reveal')
   setTimeout(()=>{
    root.remove()
    document.body.classList.remove('prologue')
    window.removeEventListener('keydown',key,true)
    // Skip also bypasses the non-interactive location title.
    if(skipped){go();return}
    const place=document.getElementById('officeArrival')
    place.hidden=false
    setTimeout(()=>{place.hidden=true;go()},2240)
   },reduced?0:460)
   return
  }
  copy.textContent=lines[step]
  if(!reduced)copy.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})
  timer=setTimeout(advance,[1350,2440,2580][step])
 }
 function press(){
  if(button.disabled)return
  if(step>=0){skipped=true;step=lines.length-1}
  advance()
 }
 function key(e){
  e.stopImmediatePropagation()
  if(e.repeat||!['Enter','Space','Escape'].includes(e.code))return
  e.preventDefault()
  if(!button.disabled)press()
 }
 window.addEventListener('keydown',key,true)
 button.onclick=press
 button.textContent='게임 시작'
 button.disabled=false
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
