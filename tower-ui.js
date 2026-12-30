import {departments,roster} from './tenants.js'
const $=s=>document.getElementById(s)
export function towerUI(floors,{travel,reset,orient,draw,decline,hasKit,chime,restricted=()=>false,population=n=>roster(n).length}) {
 const panel=$('liftPanel'),choice=$('gunChoice'),car=$('rideReadout')
 const buttons=[]
 const heading=()=>restricted()?(floors.floor===2?'문 부장을 처치하세요':'2층 영업지원팀으로 이동'):'목적층 선택'
 // Rows are paired in the same order as the illuminated keys in the car.
 for(const n of [7,5,6,3,4,1,2]){
  const b=document.createElement('button')
  b.type='button';b.dataset.level=n
  b.innerHTML='<strong>'+n+'</strong><span>'+departments[n]+'</span><small></small>'
  b.onclick=()=>press(n)
  b.onpointerenter=b.onfocus=()=>{
   if(floors.choosing&&!b.disabled)$('liftTitle').textContent=n+'층 '+departments[n]
  }
  b.onpointerleave=b.onblur=()=>{
   if(floors.choosing)$('liftTitle').textContent=heading()
  }
  buttons.push(b)
  $('landings').append(b)
 }
 function show() {
  if(!panel.hidden)return
  reset()
  if(document.pointerLockElement)document.exitPointerLock()
  for(const b of buttons){
   const n=Number(b.dataset.level)
   b.disabled=n===floors.floor||restricted()&&n!==2
   b.dataset.locked=restricted()&&n!==2&&n!==floors.floor?'yes':'no'
   b.classList?.remove('selected')
   const count=population(n),kit=!hasKit()
   const detail=n===floors.floor?'현재 층':restricted()?n===2?'필수':'잠김':!count?'완료':n===1?'출구':n===2&&kit?'장비함':''
   b.lastChild.textContent=count+'명'+(detail?' · '+detail:'')
   if(n===7)b.dataset.equipment=restricted()?'':!hasKit(7)?'책상 아래 · 기관총':''
   b.title=b.dataset.equipment||(n===2&&kit?'보안 장비함':departments[n])
  }
  const assignment=$('assignment')
  if(assignment)assignment.hidden=!restricted()
  $('levelReadout').textContent=floors.level
  $('liftTitle').textContent=heading()
  panel.hidden=false
  $('liftTitle').focus?.({preventScroll:true})
 }
 function press(n){
  if(!floors.choosing||n===floors.floor||restricted()&&n!==2)return
  travel(n)
  if(!floors.riding)return
  chime?.('select')
  const key=buttons.find(b=>Number(b.dataset.level)===n)
  key.classList.add('selected')
  $('liftTitle').textContent=n+'층 '+departments[n]
 }
 function close(){
  if(!floors.choosing)return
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
   else if(/^(Digit|Numpad)[1-7]$/.test(e.code))press(Number(e.code.at(-1)))
   else if(e.key==='Tab'||e.code?.startsWith('Arrow')){
    const list=[...buttons.filter(b=>!b.disabled),$('closeLift')]
    const back=e.shiftKey||e.code==='ArrowUp'||e.code==='ArrowLeft'
    const here=list.indexOf(document.activeElement)
    const next=(here<0&&back?list.length-1:(here+(back?-1:1)+list.length)%list.length)
    list[next].focus()
   }else if(e.code==='Enter'||e.code==='Space')document.activeElement?.click()
  }
  e.preventDefault();return true
 }
 let last=''
 function update(offer,canDraw,gunMode) {
  const busy=floors.riding,inLift=busy||floors.choosing
  if(floors.choosing)show()
  else if(!panel.hidden&&(!busy||floors.focus<1))panel.hidden=true
  car.hidden=!busy||!panel.hidden
  if(!car.hidden){
   const n=floors.destination,state=floors.doorState,stamp=floors.level+state+n
   if(last!==stamp){
    last=stamp
    $('rideLevel').textContent=floors.level
    $('rideWhere').textContent=n+'층 '+departments[n]
    $('rideState').textContent=state==='closing'?'문 닫힘':state==='arriving'?'도착':floors.direction>0?'올라가는 중':'내려가는 중'
    car.dataset.state=state
    car.dataset.dir=floors.direction>0?'up':'down'
   }
  }
  choice.hidden=!offer||inLift
  $('sidearm').hidden=!canDraw||!choice.hidden||inLift
  $('sidearm').textContent=gunMode?'총 넣기':'총 꺼내기'
  document.body.classList.toggle('inLift',inLift)
 }
 return {update,key}
}
