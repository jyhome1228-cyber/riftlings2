import {cleaningStaff} from './advice.js'
import * as T from 'three'
import {restroomFinishes} from './restroom-finish.js'

export function rooms({hall,b,mesh,label,divider,solid,portals,chrome,white,led,batch}){
 const interiors=new T.Group()
 hall.add(interiors)
 const {tile,mirror,porcelain,quartz}=restroomFinishes()
 const ink=0x243a44,shadow=0x17252c,trim=0x517073
 const plane=new T.PlaneGeometry(),rod=new T.CylinderGeometry(.5,.5,1,12)
 const ring=new T.TorusGeometry(.5,.055,6,22),pi=Math.PI
 const turned=profile=>new T.LatheGeometry(profile.map(pair=>new T.Vector2(...pair)),28)
 // The profiles include the inside walls and the return under the rim.
 const bowl=turned([[.33,.001],[.466,.47],[.495,.84],[.5,.95],[.49,1],[.462,1],[.448,.948],[.427,.68],[.35,.3],[.155,.119],[.047,.113]])
 const pedestal=turned([[.34,.005],[.346,.07],[.302,.49],[.406,.571],[.482,.717],[.496,.918],[.47,.985],[.402,.985],[.381,.908],[.251,.629],[.126,.415],[.001,.404]])
 const seat=turned([[.45,0],[.49,.16],[.5,.54],[.47,.91],[.423,1],[.359,.86],[.346,.44],[.377,0],[.45,0]])
 const faucet=new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(0,.166,0),
   new T.Vector3(0,.217,-.028),new T.Vector3(0,.236,-.117),new T.Vector3(0,.222,-.189),
   new T.Vector3(0,.194,-.205)]),13,.0175,9,false)
 const horizontal=new T.PlaneGeometry().rotateX(-pi/2)
 for(const s of [-1,1]){
  const women=s>0,accent=women?0x884953:0x325876
  let parent=hall
  const box=(m,x,y,z,w,h,d,g)=>mesh(parent,m,s*x,y,z,w,h,d,g)
  function pocket(x,z,name,stall=false){
   const leaf=new T.Group()
   hall.add(leaf)
   const h=stall?2.15:2.5
   mesh(leaf,stall?ink:accent,0,h/2+.03,0,.082,h,1.32)
   for(const j of [-1,1]){
    mesh(leaf,chrome,j*.05,1.08,-.45,.048,.36,.046)
    mesh(leaf,chrome,j*.045,.18,0,.012,.17,1.29)
   }
   // Recessed strike, finger recess, exposed fixings and rubber seals.
   for(const j of [-1,1]){
    mesh(leaf,shadow,j*.042,1.08,-.45,.004,.439,.105)
    for(const y of [.922,1.24])mesh(leaf,ink,j*.075,y,-.45,.007,.012,.012)
    mesh(leaf,trim,0,h/2+.03,.65*j,.087,h,.017)
    for(const z of [-.55,.55])mesh(leaf,chrome,j*.041,1.08,z,.008,.026,.022)
    if(stall){
     mesh(leaf,chrome,j*.045,1.31,-.46,.014,.067,.051)
     mesh(leaf,0xa2412b,j*.054,1.31,-.46,.005,.027,.032)
    }else{
     for(let k=0;k<6;k++)mesh(leaf,shadow,j*.043,.327+k*.029,.037,.006,.014,.78)
     mesh(leaf,led,j*.042,1.56,0,.007,.012,.86)
    }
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
    box(stall?trim:tile,x,1.78,mid,.115,3.56,len)
    box(ink,x,.066,mid,.124,.111,len)
    box(chrome,x,.126,mid,.127,.009,len)
    box(chrome,x,.91,mid,.121,.012,len)
    if(stall){
     for(let k=0;k<6;k++)box(ink,x,1.33,mid+(k-2.5)*len/6,.12,2.37,.008)
    }
   }
   for(const j of [-1,1])box(chrome,x,h*.5,z+j*.676,.145,h,.022)
   box(ink,x,3.05,z,.15,1.02,1.33)
   box(chrome,x,h+.059,z,.166,.048,1.397)
   if(stall)for(let i=0;i<7;i++)box(trim,x,2.263+i*.041,z,.11,.021,1.329)
   label(name,'',s*(x-.082),2.81,z,1.27,.345,-s*Math.PI/2,women?'#884953':'#325876')
  }
  pocket(3,-20.78,women?'여자화장실':'남자화장실')
  pocket(5.36,-20.78,women?'안쪽 칸':'개인 칸',true)
  parent=interiors
  // The wet room sits just above the hall finish. The threshold bridges
  // the joint without altering either the door track or the walkable area.
  box(tile,6.77,1.78,-20.5,.11,3.56,5)
  box(tile,4.89,.014,-20.49,3.76,1,4.92,horizontal)
  box(chrome,3,.015,-20.78,.113,.01,1.332)
  box(tile,4.886,1.77,-18.072,3.681,3.54,.021)
  for(const y of [.077,.905,2.747])box(chrome,6.707,y,-20.47,.018,.022,4.85)
  // Flush slotted drain and a shadow reveal at the recessed plinth.
  box(chrome,4.183,.017,-19.148,.177,.004,.177)
  box(shadow,4.183,.020,-19.148,.158,.002,.158)
  for(let i=-4;i<=4;i++)box(chrome,4.183+.017*i,.023,-19.148,.01,.003,.154)
  box(shadow,4.19,.101,-18.37,2.04,.173,.48)
  box(ink,4.19,.522,-18.415,2.15,.716,.58)
  for(let i=0;i<4;i++){
   const x=3.392+i*.532
   box(trim,x,.531,-18.711,.521,.681,.014)
   box(shadow,x,.801,-18.722,.247,.041,.006)
   box(chrome,x,.812,-18.738,.253,.012,.037)
  }
  solid(s*4.19,-18.42,1.075,.29,.93)
  box(quartz,4.19,.898,-18.42,2.2,.06,.64)
  box(ink,4.19,.864,-18.726,2.188,.012,.019)
  box(quartz,4.19,.988,-18.139,2.185,.126,.078)
  box(led,4.19,1.173,-18.136,1.909,.012,.038)
  for(const x of [3.68,4.67]){
   // Silvered plane and recessed lightbox with a narrow return at each edge.
   box(shadow,x,1.725,-18.113,.938,1.094,.057)
   box(chrome,x,1.725,-18.148,.918,1.083,.035)
   box(mirror,x,1.725,-18.17,.892,1.058,1,plane).rotation.y=pi
   for(const j of [-1,1])box(led,x+j*.414,1.725,-18.177,.014,.995,.009)
   box(led,x,.854,-18.734,.75,.009,.018)
   box(chrome,x,2.304,-18.182,.922,.057,.167)
   box(led,x,2.279,-18.193,.881,.018,.139)
   box(led,x,2.306,-18.269,.856,.024,.011)
   box(0xb2b4ae,x,.929,-18.493,.486,.003,.312,rod)
   box(porcelain,x,.931,-18.493,.67,.119,.399,bowl)
   box(chrome,x,.944,-18.493,.075,.007,.075,rod)
   box(ink,x,.948,-18.493,.054,.003,.054,rod)
   box(chrome,x,.951,-18.493,.045,.004,.045,rod)
   box(shadow,x,.932,-18.249,.086,.006,.086,rod)
   box(chrome,x,.942,-18.249,.079,.021,.079,rod)
   box(chrome,x,.95,-18.249,1,1,1,faucet)
   box(chrome,x,1.137,-18.454,.041,.025,.041,rod)
   box(ink,x,1.123,-18.454,.03,.004,.03,rod)
   box(shadow,x,1.056,-18.267,.017,.025,.006)
   box(0x408fa2,x,1.055,-18.272,.009,.007,.003)
  }
  // Countertop soap pump, folded towels and wall-mounted paper dispenser.
  box(0x99653b,4.175,1.011,-18.335,.091,.162,.091,rod)
  box(0xe7e1d4,4.175,1.014,-18.335,.092,.084,.092,rod)
  box(shadow,4.175,1.102,-18.335,.054,.037,.054,rod)
  box(chrome,4.175,1.132,-18.335,.017,.041,.017,rod)
  box(ink,4.175,1.151,-18.369,.027,.013,.097)
  box(chrome,5.219,1.299,-19.243,.153,.391,.338)
  box(ink,5.14,1.144,-19.243,.014,.044,.269)
  box(white,5.128,1.084,-19.243,.009,.117,.226).rotation.z=-s*.183
  for(let k=0;k<3;k++)box(white,3.216,.943+.024*k,-18.404,.162,.022,.287).rotation.y=.034*k
  // A real annular seat leaves the deep glazed return and water line visible.
  box(porcelain,6.537,.488,-20.78,.261,.85,.516)
  box(0xc5cacc,6.537,.901,-20.78,.267,.023,.53)
  box(porcelain,6.537,.923,-20.78,.273,.032,.541)
  for(const j of [-1,1])box(chrome,6.52,.944,-20.78+j*.028,.046,.011,.046,rod)
  box(porcelain,6.136,.017,-20.78,.683,.422,.455,pedestal)
  box(0x65979d,6.136,.297,-20.78,.404,.012,.269,rod)
  box(porcelain,6.136,.432,-20.78,.643,.048,.469,seat)
  for(const j of [-1,1]){
   box(chrome,6.383,.447,-20.78+j*.12,.046,.049,.041)
   box(chrome,6.518,.105,-20.78+j*.261,.025,.018,.024)
  }
  box(chrome,6.56,.394,-21.103,.034,.678,.034,rod)
  box(chrome,6.56,.717,-21.073,.044,.044,.076)
  solid(s*6.42,-20.78,.28,.25,.52)
  box(chrome,6.645,.812,-20.168,.141,.109,.205)
  box(chrome,6.585,.799,-20.168,.027,.191,.027,rod).rotation.x=pi/2
  box(white,6.559,.771,-20.168,.143,.124,.143,rod).rotation.x=pi/2
  box(0xb3a693,6.559,.771,-20.168,.04,.127,.04,rod).rotation.x=pi/2
  box(white,6.489,.69,-20.168,.004,.145,.119).rotation.z=-s*.039
  for(const z of [-21.45,-20.10])box(chrome,6.644,1.244,z,.12,.034,.034)
  box(chrome,6.593,1.244,-20.775,.035,1.399,.035,rod).rotation.x=pi/2
  // Extractor with inset louvres on the tiled return.
  box(porcelain,6.687,2.736,-20.78,.046,.347,.54)
  box(shadow,6.659,2.736,-20.78,.017,.279,.453)
  for(let i=-4;i<=4;i++)box(white,6.638,2.736+.03*i,-20.78,.034,.012,.441).rotation.z=s*.27
  if(women)for(const x of [3.68,4.67]){
   // Bags are attached to the active visitors. Empty rooms keep only the ledges.
   box(chrome,x,.489,-21.968,.58,.032,.297)
   box(ink,x,.463,-21.968,.52,.019,.246)
   box(0xb89868,x,.488,-21.817,.548,.012,.014)
  }
 }
 label('← 남자화장실     여자화장실 →','',0,2.57,-17.54,2.26,.29,0,'#223441')
 // Mop bucket and folding warning sign by the lift.
 b(0x167e83,-2.44,.24,-21.95,.46,.45,.46,new T.CylinderGeometry(.5,.4,1,14))
 // The detachable mop is owned by the current floor in melee-weapons.js.
 b(ink,-2.44,.468,-21.95,.431,.007,.431,rod)
 b(0x75acab,-2.44,.473,-21.95,.4,.006,.4,rod)
 b(0x21565c,-2.44,.469,-21.95,.461,.467,.463,ring).rotation.x=pi/2
 for(const j of [-1,1]){
  b(ink,-2.44+j*.157,.043,-21.931,.081,.057,.081,rod).rotation.x=pi/2
  b(0x22373b,-1.92+j*.149,.028,-21.90,.055,.033,.401)
 }
 for(const j of [-1,1])b(0xf3bc2f,-1.92,.32,-21.9+j*.094,.38,.64,.03).rotation.x=-j*.29
 b(ink,-1.92,.628,-21.9,.377,.031,.031,rod).rotation.z=pi/2
 b(ink,-1.92,.536,-21.827,.162,.045,.017).rotation.x=-.29
 for(const j of [-1,1]){
  label('미끄럼 주의','WET FLOOR',-1.92,.281,-21.90+j*.164,.366,.136,j===1?0:pi,'#ffce45','#222222')
  b(ink,-1.92,.117,-21.90+j*.175,.351,.021,.01).rotation.x=-j*.29
 }
 solid(-2.23,-21.95,.49,.22,.58)
 batch(interiors)
 return interiors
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
