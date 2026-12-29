import {departments,roster} from './tenants.js'
const $=s=>document.getElementById(s)
export function towerUI(floors,{travel,reset,orient,draw,decline,hasKit,remaining=n=>roster(n).length}) {
 const panel=$('liftPanel'),choice=$('gunChoice')
 const buttons=[]
 for(const n of [7,6,5,4,3,2,1]){
  const b=document.createElement('button')
  b.type='button';b.dataset.level=n
  b.innerHTML='<strong>'+n+'F</strong><span>'+departments[n]+'</span><small></small>'
  b.onclick=()=>travel(n)
  buttons.push(b)
  $('landings').append(b)
 }
 function show() {
  if(!panel.hidden)return
  reset()
  if(document.pointerLockElement)document.exitPointerLock()
  for(const b of buttons){
   const n=Number(b.dataset.level)
   b.disabled=n===floors.floor
   const count=remaining(n)
   b.lastChild.textContent=(b.disabled?'현재 · ':'')+count+'명'+(!count?' 완료':'')
   b.title=!hasKit()&&n===7?'대표이사 책상 · 권총':!hasKit()&&n===2?'보안 장비함':departments[n]
  }
  $('levelReadout').textContent=floors.floor+'F'
  panel.hidden=false
  $('closeLift').focus({preventScroll:true})
 }
 function close(){
  floors.dismiss();panel.hidden=true;reset();orient()
 }
 $('closeLift').onclick=close
 $('draw').onclick=draw
 $('unarmed').onclick=decline
 $('sidearm').onclick=draw
 function key(e){
  if(!floors.choosing)return false
  if(!e.repeat){
   if(e.code==='Escape'||e.code==='KeyE')close()
   else if(/^(Digit|Numpad)[1-7]$/.test(e.code))travel(Number(e.code.at(-1)))
   else if(e.key==='Tab'){
    const list=[...buttons.filter(b=>!b.disabled),$('closeLift')]
    const next=(list.indexOf(document.activeElement)+(e.shiftKey?-1:1)+list.length)%list.length
    list[next].focus()
   }else if(e.code==='Enter'||e.code==='Space')document.activeElement?.click()
  }
  e.preventDefault();return true
 }
 function update(offer,canDraw,gunMode) {
  if(floors.choosing)show()
  else if(!panel.hidden)panel.hidden=true
  choice.hidden=!offer||floors.choosing||floors.riding
  $('sidearm').hidden=!canDraw||!choice.hidden||floors.choosing||floors.riding
  $('sidearm').textContent=gunMode?'총 넣기':'총 꺼내기'
  document.body.classList.toggle('inLift',floors.choosing)
 }
 return {update,key}
}
