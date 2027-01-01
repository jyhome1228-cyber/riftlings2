import {departments,roster} from './tenants.js'
const $=s=>document.getElementById(s)
export function towerUI(floors,{travel,reset,orient,chime,route,population=n=>roster(n).length}) {
 const panel=$('liftPanel'),car=$('rideReadout')
 const buttons=[]
 const heading=()=>{
  const next=route.current
  if(!next)return '목적층 선택'
  return next.floor===floors.floor?next.target+' 제압 후 이동 가능':'다음 목적지 · '+next.floor+'층 '+next.department
 }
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
   b.disabled=n===floors.floor||!route.permits(n)
   b.dataset.locked=!route.permits(n)&&n!==floors.floor?'yes':'no'
   b.classList?.remove('selected')
   const count=population(n)
   const next=!b.disabled&&route.current?.floor===n
   b.dataset.next=next?'yes':'no'
   const detail=n===floors.floor?'현재 층':next?'호출':b.disabled?'잠김':n===1?'출구':''
   b.lastChild.textContent=count+'명'+(detail?' · '+detail:'')
   b.title=departments[n]+(detail?' · '+detail:'')
  }
  const assignment=$('assignment')
  if(assignment){
   assignment.hidden=route.done
   assignment.textContent=route.done?'':route.current.floor===floors.floor?
    '다른 층 잠김 · 「그대로 내리기」를 누르세요':
    route.current.floor+'층 버튼을 누르세요 · '+route.current.target+' 제압'
  }
  $('levelReadout').textContent=floors.level
  $('liftTitle').textContent=heading()
  panel.hidden=false
  $('liftTitle').focus?.({preventScroll:true})
 }
 function press(n){
  if(!floors.choosing||n===floors.floor||!route.permits(n))return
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
 function update() {
  const busy=floors.riding,inLift=busy||floors.choosing
  if(floors.choosing)show()
  else if(!panel.hidden&&(!busy||floors.focus<1))panel.hidden=true
  car.hidden=!busy||!panel.hidden
  if(!car.hidden){
   const n=floors.destination,state=floors.doorState,stamp=floors.level+state+n
   if(last!==stamp){
    last=stamp
    $('rideLevel').textContent=floors.level
    const target=route.current?.floor===n?route.current.target:''
    $('rideWhere').textContent=n+'층 '+departments[n]+(target?' · '+target:'')
    $('rideState').textContent=state==='closing'?'문 닫힘':state==='arriving'?'도착':floors.direction>0?'올라가는 중':'내려가는 중'
    car.dataset.state=state
    car.dataset.dir=floors.direction>0?'up':'down'
   }
  }
  document.body.classList.toggle('inLift',inLift)
 }
 return {update,key}
}
