import {cleaningStaff} from './advice.js'
import * as T from 'three'

export function rooms({hall,b,mesh,label,divider,solid,portals,chrome,white,led,batch}){
 const stone=0xd7e1df,ink=0x243a44
 const round=new T.CylinderGeometry(.5,.5,1,20)
 const ring=new T.TorusGeometry(1,.108,8,28)
 // Cool tinted glass, edge glints and the far tile courses share one
 // texture. No reflection pass or extra scene traversal in the corridor.
 const cv=document.createElement('canvas');cv.width=256;cv.height=320
 const g=cv.getContext('2d'),shade=g.createLinearGradient(0,0,225,300)
 for(const [n,c] of [[0,'#d8edee'],[.29,'#889eac'],[.36,'#a9bac2'],[.63,'#718996'],[1,'#c0d4db']])shade.addColorStop(n,c)
 g.fillStyle=shade;g.fillRect(0,0,256,320)
 g.fillStyle='#edf9ff36'
 for(let x=0;x<256;x+=84)g.fillRect(x,0,1,320)
 for(let y=20;y<320;y+=72)g.fillRect(0,y,256,1)
 g.fillStyle='#ffffff76';g.fillRect(8,10,240,2)
 const surface=new T.CanvasTexture(cv);surface.colorSpace=T.SRGBColorSpace
 const lookingGlass=new T.MeshBasicMaterial({map:surface})
 for(const s of [-1,1]){
  const women=s>0,accent=women?0x884953:0x325876
  const box=(m,x,y,z,w,h,d,g)=>b(m,s*x,y,z,w,h,d,g)
  function pocket(x,z,name,stall=false){
   const leaf=new T.Group()
   hall.add(leaf)
   const h=stall?2.15:2.5
   mesh(leaf,stall?ink:accent,0,h/2+.03,0,.082,h,1.32)
   for(const j of [-1,1]){
    mesh(leaf,chrome,j*.05,1.08,-.45,.048,.36,.046)
    mesh(leaf,chrome,j*.045,.18,0,.012,.17,1.29)
   }
   batch(leaf)
   let t=0,goal=0
   const r=[s*x,z,.045,.66,h]
   function draw(){leaf.position.set(s*x,0,r[1]=z+1.36*T.MathUtils.smootherstep(t,0,1))}
   draw()
   const obstructed=p=>Math.abs(p.x-s*x)<.38&&Math.abs(p.z-z)<.89
   portals.push({name,x:s*x,z,cross:true,stiles:[r],rectangles:[r],panes:[],obstructed,
    near:p=>Math.abs(p.x-s*x)<(stall?1.36:s*p.x>x?.96:1.44)&&Math.abs(p.z-z)<.97,
    separates:(a,c)=>(a.x-s*x)*(c.x-s*x)<0,
    get moving(){return t!==goal},get closing(){return !goal&&t>0},get open(){return t===1},
    get label(){return goal?'문 닫기':'문 열기'},
    snapshot:()=>({phase:t,goal}),restore(a){t=a?.phase||0;goal=a?.goal||0;draw()},
    toggle(p,sound){if(goal&&obstructed(p))return false;goal=1-goal;sound?.(goal?'open':'close');return true},
    update(dt,p,sound){if(t===goal)return;if(!goal&&obstructed(p))goal=1
     t=T.MathUtils.clamp(t+(goal?1:-1)*dt*1.6,0,1);draw();if(t===goal)sound?.('stop')}
   })
   for(const [mid,len] of [[-22.22,1.56],[-19.06,2.12]]){
    divider(s*x,mid,.057,len/2)
    box(stall?ink:stone,x,1.78,mid,.115,3.56,len)
   }
   box(ink,x,3.05,z,.15,1.02,1.33)
   label(name,'',s*(x-.082),2.81,z,1.27,.345,-s*Math.PI/2,women?'#884953':'#325876')
  }
  pocket(3,-20.78,women?'여자화장실':'남자화장실')
  pocket(5.36,-20.78,women?'안쪽 칸':'개인 칸',true)
  box(stone,6.77,1.78,-20.5,.11,3.56,5)
  box(stone,4.9,.007,-20.5,3.76,.012,4.93)
  for(let k=0;k<10;k++)box(0x94a3a2,4.9,.015,-22.91+k*.5,3.76,.003,.009)
  for(let k=0;k<8;k++)box(0x94a3a2,3+k*.5,.015,-20.5,.009,.003,4.9)
  box(ink,4.19,.47,-18.42,2.15,.86,.58)
  solid(s*4.19,-18.42,1.075,.29,.93)
  box(white,4.19,.91,-18.42,2.2,.07,.64)
  for(const x of [3.68,4.67]){
   box(chrome,x,1.69,-18.13,.9,1.1,.055)
   box(lookingGlass,x,1.69,-18.17,.84,1.04,.04)
   for(const j of [-1,1]){
    box(led,x+j*.396,1.687,-18.195,.014,.982,.009)
    box(0x34505d,x+j*.136,.425,-18.718,.009,.683,.006)
   }
   box(chrome,x,.777,-18.734,.202,.019,.032)
   box(led,x,.855,-18.729,.75,.009,.017)
   box(led,x,2.28,-18.18,.91,.044,.08)
   box(white,x,.98,-18.49,.65,.09,.39)
   box(0xb4c6ca,x,1.027,-18.49,.55,.008,.3)
   box(chrome,x,1.065,-18.24,.04,.24,.04)
   box(chrome,x,1.18,-18.33,.04,.04,.21)
   box(chrome,x,1.159,-18.427,.038,.041,.038,round)
   box(chrome,x,1.033,-18.493,.081,.006,.081,round)
   box(ink,x,1.037,-18.493,.042,.004,.042,round)
   box(0x388b84,x+.371,1.023,-18.445,.092,.15,.092,round)
   box(white,x+.371,1.031,-18.493,.056,.048,.003)
   box(chrome,x+.371,1.121,-18.445,.032,.065,.032,round)
   box(chrome,x+.348,1.157,-18.445,.087,.014,.025)
  }
  box(white,6.52,.55,-20.78,.26,.87,.53)
  box(chrome,6.51,1,-20.78,.08,.025,.115)
  box(white,6.13,.24,-20.78,.68,.46,.49,new T.SphereGeometry(.5,18,12))
  box(white,6.13,.45,-20.78,.59,.09,.44,new T.CylinderGeometry(.5,.48,1,20))
  box(ink,6.13,.5,-20.78,.42,.01,.31,new T.CylinderGeometry(.5,.48,1,20))
  box(white,6.13,.5,-20.78,.249,.192,.18,ring).rotation.x= Math.PI/2
  box(white,6.16,.116,-20.78,.344,.218,.326,round)
  box(chrome,6.56,.394,-21.103,.034,.678,.034,round)
  box(white,6.53,.69,-20.17,.131,.162,.007)
  box(chrome,6.531,.78,-20.254,.046,.012,.046,round).rotation.x=Math.PI/2
  solid(s*6.42,-20.78,.28,.25,.52)
  box(chrome,6.67,.78,-20.17,.19,.04,.14)
  box(white,6.53,.78,-20.17,.15,.13,.15,new T.CylinderGeometry(.5,.5,1,12)).rotation.x=Math.PI/2
  if(women)for(const x of [3.7,4.72]){
   box(chrome,x,.489,-21.968,.58,.032,.297)
   box(ink,x,.463,-21.968,.52,.019,.246)
   box(0xb89868,x,.778,-21.861,.397,.012,.014)
  }
 }
 label('← 남자화장실     여자화장실 →','',0,2.57,-17.54,2.26,.29,0,'#223441')
 // Mop bucket and folding warning sign by the lift.
 b(0x167e83,-2.44,.24,-21.95,.46,.45,.46,new T.CylinderGeometry(.5,.4,1,14))
 // The detachable mop is owned by the current floor in melee-weapons.js.
 for(const j of [-1,1])b(0xf3bc2f,-1.92,.32,-21.9+j*.094,.38,.64,.03).rotation.x=-j*.29
 label('미끄럼 주의','',-1.92,.31,-21.776,.37,.14,0,'#ffce45','#222222')
 solid(-2.23,-21.95,.49,.22,.58)
}

// Each role has its own identity on each floor. Keep the
// names and incident notes with the roster even when the actor is reused.
const visitorNotes={
 2:[[null,'내 신발 자국만 알아보는'],['이 차장','외근 찍고 여기 있는'],['남 대리','회의실 잡고 데이트하는'],['강 사원','둘이 먹고 영수증은 한 장인'],['진 주임','거래처 전화만 오면 사라지는'],['신 대리','립스틱 빌려 가고 퇴사각 재는']],
 3:[[null,''],['윤 대리','화장실에서 두 판 더 하는'],['정 대리','사내연애를 협업이라 부르는'],['한 주임','단톡방에 자기야 올린'],['유 주임','쿠션 팩트로 출근 도장 찍는'],['최 사원','화장실에 보조 배터리 둔']],
 4:[[null,'막 닦은 데 밟은 나를 기억하는'],['신 선임','배포 직후 화장실에 숨는'],['문 선임','데이트를 페어 코딩이라 적는'],['리 주임','애인 버그만 바로 고쳐 주는'],['한 사원','회의 중 카메라 끄고 화장하는'],['성 대리','점심 먹고 양치만 40분 하는']],
 5:[[null,'내 책상만 분리수거장이라 부르는'],['노 대리','화장실 와이파이 비번 외우는'],['권 실장','커플 사진을 레퍼런스로 보낸'],['지 대리','커플티를 단체복이라고 우기는'],['곽 주임','협찬 샘플로 풀메 하는'],['백 사원','화장실 조명 좋다고 라방 켠']],
 6:[[null,'임원보다 인사 소식 빠른'],['장 차장','결재 올리면 늘 자리에 없는'],['오 과장','비밀연애 하면서 커플 연차 쓰는'],['심 사원','비상 연락망에 남친 이름 쓴'],['임 대리','쉬는 시간도 엑셀에 적는'],['문 주임','회식 빠질 핑계 연습하는']]
}
export function visitors(floor){
 if(floor===7)return []
 const worker=cleaningStaff(floor)
 if(floor===1)return worker?[{role:'clean',x:-2.26,z:-28.55,coat:0x247e78,hp:65,
   nickname:'방문증 반납까지 챙기는',voiceKey:'1층 clean '+worker.name,...worker}]:[]
 return [
 ['clean',-1.32,-21.84,0x247e78,''],
 ['seat',-6.08,-20.78,0x59718b,'아직 볼일 보는 중이라고요! 문 좀 닫아요!'],
 ['date',6.08,-20.42,0x474055,'우린 그냥… 회의 중이었어요!'],
 ['partner',6.11,-21.2,0xab7774,'자기야… 아니, 정 대리님!'],
 ['powder',3.68,-19.17,0xb88379,'꺄악! 여기 여자화장실이에요!'],
 ['lip',4.67,-19.17,0x586982,'나가요! 당장!']
 ].map(([role,x,z,coat,line],i)=>{
  const [base,nickname]=visitorNotes[floor][i]
  const cleaner=role==='clean'?worker:null
  const name=cleaner?.name||base
  if(role==='partner')line='자기야… 아니, '+visitorNotes[floor][2][0]+'님!'
  return {role,name,nickname,voiceKey:floor+'층 '+role+' '+name,x,z,coat,line,hp:65,...cleaner,
 seat:role==='seat'?{x,z,exitX:-5.87,exitZ:-20.25}:null}}).filter(o=>o.role!=='clean'||worker)
}

export function rally(staff,victim,now,props,clear){
 const candidates=staff.filter(o=>o!==victim&&o.hp&&!o.count&&!o.down&&!o.role&&!o.reinforcement)
 candidates.sort((a,b)=>a.pos.distanceToSquared(victim.pos)-b.pos.distanceToSquared(victim.pos))
 const team=candidates.slice(0,4)
 const options=team.flatMap(o=>props.filter(it=>clear(o.pos,it.node.position)).map(it=>({o,it,d:o.pos.distanceTo(it.node.position)})))
 const best=options.sort((a,b)=>a.d-b.d)[0]
 if(best&&best.d<4.5){
  best.o.fetchItem=best.it
  best.o.fetchUntil=now+3.5
 }
 team.forEach((o,i)=>{
  o.count=1;o.join=true;o.time=2.6;o.quietUntil=now+.32+i*.13;o.nextShout=now+4
  o.msg=['너 뭐 하는 놈이야!','야! 저 사람 잡아!','우리 팀을 왜 때려?','다들 비켜 봐!'][i]
  if(o.seatBlend)o.riseAt=1.07+i*.12
  o.nextThrow=now+(i<2?4:.65)
 })
}
