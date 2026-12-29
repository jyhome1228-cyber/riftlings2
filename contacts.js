import {visitors} from './washroom.js'
import {departments,roster,liftReinforcements} from './tenants.js'
import {myNote,intro} from './nicknames.js'
import {makeBabble} from './babble.js'

// Use the same records as the 3D actors even for floors not yet visited.
export function contacts(){
 const featured=['내 결혼식 때 3만 원 낸','카푸어','월세 사는데 자가라고 우기는','휴가 때 연락 졸라 하는','주말 아침에 등산 가자는','사내연애 4번째 중인','방귀 냄새 오지는','암내 지리는','화장실에서 야동 보는']
 const order=o=>featured.includes(o.nickname)?featured.indexOf(o.nickname):featured.length
 return [{name:'박 대리',nickname:myNote,line:intro,coat:0x243958,self:true,floor:3},
  ...[3,2,4,5,6,7,1].flatMap(floor=>roster(floor).concat(visitors(floor)).map(o=>({...o,floor}))),
  ...liftReinforcements().map(o=>({...o,floor:0}))].sort((a,b)=>order(a)-order(b))
}
const group=n=>n?n+'F '+departments[n]:'승강기'
const where=o=>o.role?o.floor+'F '+(o.role==='clean'?(o.floor===1?'로비 · 청소 담당':'승강기 앞 · 청소 담당'):'화장실'):group(o.floor)
const simple=t=>t.normalize('NFC').replace(/\s/g,'').toLowerCase()
export function matches(o,floor,text){
 return (floor===-1||o.floor===floor)&&simple([o.nickname,o.displayName||o.name,o.age?'청소부 할머니 나이 '+o.age:'',group(o.floor),where(o),o.floor+'층',o.line].join(' ')).includes(simple(text))
}

// Small portraits complement the game's speech cards. No remote images.
function portrait(o,i){
 const bg=['#e9c3a5','#b9d0e0','#fbde8a','#b8d7cb','#ebc8c9','#c9c8de'][i%6]
 const skin=['#efbc99','#eeb18d','#dca682','#ffcfaa'][i%4]
 const elder=o.role==='clean'
 const tint=elder?'#949697':['#302524','#49362e','#403b3d','#252633','#554036'][i%5]
 const hair=['M11 21Q7 9 15 7Q24 0 34 8Q41 9 36 22L33 16Q25 15 21 10Q20 15 13 16Z','M11 22Q4 9 17 7Q18 3 29 4Q41 6 37 21L33 13Q24 20 13 18Z','M10 21L9 15Q9 4 24 5Q39 4 38 17L36 22L33 14Q26 8 14 13Z','M11 23Q4 8 17 6Q25 2 33 6Q41 8 37 23L33 15L30 16L26 13L24 17L15 16Z']
 const suit='#'+o.coat.toString(16).padStart(6,'0')
 return `<svg viewBox="0 0 48 48" class="face" aria-hidden="true">
 <rect width="48" height="48" fill="${bg}"/>
 <path fill="${suit}" d="M1 51Q5 35 24 35Q43 35 47 51Z"/>
 ${elder?'<path fill="#c5e9d9" d="M16 36L24 41L32 36L33 38L24 44L15 38Z"/><path fill="#d8f4eb" d="M6 44H42V46H6Z"/>':'<path fill="#fff" d="M16 36L24 49 32 36Z"/><path fill="#9b4641" d="M21 37H27L25 41 27 46 24 51 21 46 23 41Z"/>'}
 <path fill="#d29270" d="M19 28H29V36Q24 39 19 36Z"/>
 ${elder?'<circle cx="31" cy="7" r="6" fill="#84847f"/><circle cx="32" cy="6" r="4" fill="#a5a6a3"/>':''}
 <path fill="${skin}" d="M11 18Q7 17 10 24L13 26Q15 34 24 34Q33 34 35 26L38 23Q40 17 36 18L35 11Q21 0 12 13Z"/>
 <path fill="${tint}" d="${elder?'M10 22Q5 12 13 8Q15 1 23 4C33 1 42 12 37 23L33 15Q26 15 21 10Q19 15 14 15Z':hair[i%4]}"/>
 <g fill="#302524"><ellipse cx="18.5" cy="21" rx="1.3" ry="1.65"/><ellipse cx="29.5" cy="21" rx="1.3" ry="1.65"/></g>
 <path fill="none" stroke="#984f46" stroke-width="1.5" stroke-linecap="round" d="M21 28Q24 ${[31,28,26][i%3]} 27 28"/>
 ${elder||o.golf||i%3===0?'<g stroke="#373335" stroke-width="1.4" fill="none"><circle cx="18" cy="21" r="5"/><circle cx="30" cy="21" r="5"/><path d="M23 20h2M11 19h2M35 19h2"/></g>':''}</svg>`
}
const styles=`
:host{display:block;color:#172539;background:#fff;height:100%;font:500 14px Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.035em;touch-action:auto}
*{box-sizing:border-box;touch-action:auto}
[hidden]{display:none!important}
button{font:inherit}button,input{letter-spacing:inherit;color:inherit;border:0;background:none;padding:0}
button{-webkit-tap-highlight-color:transparent;cursor:pointer;text-align:left}
button:focus-visible,input:focus-visible{outline:2px solid #2965c1;outline-offset:-2px}
header{background:#14253a;color:white;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 26px}
header div{display:flex;align-items:center;gap:14px}
mark{background:none;color:#ffcf63;font:italic 950 18px Arial;letter-spacing:-.065em}
h1{font-size:19px;letter-spacing:-.045em;margin:0;font-weight:750}
h1 small{font-size:12px;margin-left:9px;color:#b7c6d7;font-weight:550}
#close{width:36px;height:36px;display:grid;place-items:center}
main{display:flex;flex-direction:column;height:100%}
.controls{padding:18px 26px 0;display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap}
.controls p{margin:0;font-size:13px;color:#425369}
label{display:flex;align-items:center;gap:8px;padding:0 11px;background:#f2f5f8;color:#46576b;width:285px}
input{font-size:15px;width:100%;min-width:0;height:40px;color:#14253a;user-select:text}
nav{display:flex;gap:22px;padding:8px 26px 0;overflow-x:auto;flex:none;scrollbar-width:thin;white-space:nowrap;border-bottom:1px solid #dce3ea}
nav button{flex:none;font-size:13px;font-weight:600;padding:9px 0 11px;color:#58667b;border-bottom:3px solid transparent}
nav button[aria-pressed=true]{color:#13273f;font-weight:800;border-color:#152b45}
section{overflow-y:auto;overscroll-behavior:contain;flex:1;min-height:0}
#list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:#e4eaf0;gap:1px;border-bottom:1px solid #e4eaf0}
.person{display:flex;flex-direction:column;gap:15px;padding:21px 20px 18px;background:white;word-break:keep-all;overflow-wrap:anywhere}
.person:hover{background:#f7f9fb}
.person[aria-pressed=true]{background:#fff7cd}
.identity{display:flex;gap:11px;align-items:center;width:100%}
.face{flex:none;width:51px;height:51px;border-radius:15px}
.fields{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:3px}
strong{font-size:16px;font-weight:760}
.note{color:#465a70;font-size:13px;font-weight:550;line-height:1.36}
.detail{font-size:11px;font-weight:600;color:#62748b}
.play{flex:none;width:28px;height:32px;display:grid;place-items:center;color:#324966}
.play svg{width:22px;height:22px}
[aria-pressed=true] .sound,[aria-pressed=false] .stop{display:none}
.quote{display:block;background:#eef2f6;color:#1c3047;font-size:13px;line-height:1.45;padding:9px 12px;position:relative;border-radius:0 12px 12px 12px}
.quote:before{content:'';position:absolute;left:0;bottom:99%;border-right:8px solid transparent;border-bottom:7px solid #eef2f6}
[aria-pressed=true] .quote{background:#ffdf56}
[aria-pressed=true] .quote:before{border-bottom-color:#ffdf56}
#empty{text-align:center;margin:52px 0;color:#4a5d73}
@media(max-width:1000px){#list{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:710px){header{padding:12px 16px;gap:6px}header div{gap:9px}mark{font-size:15px}h1{font-size:16px}h1 small{margin-left:6px}.controls{padding:13px 16px 0;gap:10px}label{width:100%}input{font-size:16px}nav{padding:4px 16px 0;gap:17px}.controls p{font-size:12px}.person{padding:15px 17px;gap:12px}}
@media(max-width:665px){#list{grid-template-columns:1fr}}
@media(max-width:345px){mark{display:none}}
@media(max-height:490px){header{padding:4px 15px}.controls{padding:7px 15px 0}.controls p{display:none}label{width:100%}input{height:32px}nav{padding-top:0}nav button{padding:7px 0}.person{padding:14px}}
`
const waves='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path class="sound" d="M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4"/><rect class="stop" fill="currentColor" width="10" height="10" x="7" y="7"/></svg>'

export function mountBook(container,getAudio,close){
 const root=container.attachShadow({mode:'open'})
 const all=contacts()
 root.innerHTML=`<style>${styles}</style><main>
 <header><div><mark>RIFTLINGS</mark><h1>박 대리의 연락처<small id="total" aria-live="polite"></small></h1></div>
 ${close?'<button id="close" type="button" aria-label="게임으로 돌아가기"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M5 5L19 19M5 19L19 5"/></svg></button>':''}</header>
 <div class="controls"><p id="guide" role="status">인물을 누르면 첫마디에 맞춰 웅얼거려요.</p>
 <label><svg viewBox="0 0 22 22" width="19" height="19" stroke="currentColor" stroke-width="1.9" fill="none"><circle cx="9" cy="9" r="6.5"/><path d="M14 14L20 20"/></svg><input aria-label="연락처 검색" type="search" placeholder="이름, 별명, 부서 검색"></label></div>
 <nav aria-label="층별 목록"></nav><section><div id="list"></div><p id="empty" hidden>일치하는 사람이 없습니다.</p></section></main>`
 const find=s=>root.querySelector(s)
 let floor=-1,babble,active,timer
 function stop(){
  clearTimeout(timer)
  babble?.stop()
  active?.setAttribute('aria-pressed','false')
  active=null
 }
 function speak(o,button){
  const wasPlaying=active===button
  stop()
  if(wasPlaying)return
  try{
   const audio=getAudio()
   if(!audio)throw Error()
   if(audio.state==='suspended')audio.resume().catch(()=>{})
   babble??=makeBabble(audio)
   const duration=babble.say(o.voiceKey||o.name,o.line,.91)
   active=button;active.setAttribute('aria-pressed','true')
   timer=setTimeout(stop,duration*1000+90)
  }catch{find('#guide').textContent='이 브라우저에서는 소리를 재생할 수 없습니다.'}
 }
 const cards=all.map((o,i)=>{
  const button=document.createElement('button')
  button.className='person';button.setAttribute('aria-pressed','false')
  button.innerHTML= `<span class="identity">${portrait(o,i)}<span class="fields"><span class="detail">${where(o)}${o.self?' · 나':''}</span><span class="note">${o.nickname}</span><strong>${o.displayName||o.name}</strong></span><span class="play">${waves}</span></span><span class="quote">${o.line}</span>`
  button.onclick=()=>speak(o,button)
  find('#list').append(button)
  return button
 })
 const filters=[-1,3,2,4,5,6,7,1,0].map(n=>{
  const button=document.createElement('button')
  button.textContent=n===-1?'전체':group(n)
  button.onclick=()=>{floor=n;filter()}
  find('nav').append(button)
  return {n,button}
 })
 function filter(){
  stop()
  const query=find('input').value
  let count=0
  all.forEach((o,i)=>{
   cards[i].hidden=!matches(o,floor,query)
   if(!cards[i].hidden)count++
  })
  filters.forEach(({n,button})=>button.setAttribute('aria-pressed',String(n===floor)))
  find('#total').textContent=count+'명'
  find('#empty').hidden=!!count
  find('section').scrollTop=0
 }
 if(close)find('#close').onclick=close
 find('input').oninput=filter
 filter()
 return {stop}
}
