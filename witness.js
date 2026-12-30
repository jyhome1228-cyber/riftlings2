import {MathUtils,Vector3} from 'three'
import {bend,support} from './combat.js'

const {smoothstep:ss,clamp,lerp}=MathUtils
const {atan2,sin,cos,hypot}=Math

// Each row has a junior's, a supervisor's, a concerned colleague's and
// a deadline-driven colleague's take. Rotate the rows for repeated incidents.
const lines={
 club:[
  ['와, 저거 김 부장님 채 아니에요?','골프채 당장 내려놔!','다들 숙여! 골프채야!','연습장은 지하잖아요!'],
  ['설마 여기서 풀스윙을?','박 대리, 채 이리 내!','손에 든 거부터 내려놔요.','공도 없이 뭘 치는 거야!']
 ],
 thrown:[
  ['와, 방금 내 머리 스쳤어!','사무실에서 뭘 던지는 거야!','뒤에! 날아와요!','제발 비품은 좀 놔둬요.'],
  ['와 씨, 뒤통수 맞을 뻔!','물건 집어던지지 마!','다들 고개 숙여요!','그거 또 사려면 결재받아야 돼!']
 ],
 fall:[
  ['어? 잠깐만, 진짜 쓰러졌어!','사람 넘어졌잖아! 그만해!','괜찮아요? 일어나실 수 있어요?','아, 의자 좀 치워 봐요!'],
  ['헐, 방금 소리 들었어요?','넘어졌는데 더 칠 거야?','누가 좀 부축해 줘요!','잠깐, 바닥에 사람 있어요!']
 ],
 roll:[
  ['아니, 여기서 구른다고?','사람 다리 걸지 마!','발 조심해요, 밑으로 와요!','바닥 닦은 지 얼마나 됐다고!'],
  ['와, 볼링핀 된 줄!','거기 통로 비켜!','다리 삐끗한 거 아니에요?','내 의자 바퀴에 걸리겠어!']
 ],
 flying:[
  ['이거 방금 날아차기 맞죠?','야! 발 내려!','머리 조심해요!','구두 신고 날아다녀요?'],
  ['와, 진짜 날았어!','발로 차면 어떡해!','책상 모서리 조심해요!','천장까지 고장 내려고?']
 ],
 glass:[
  ['와 씨, 진짜 깨졌잖아!','유리 밟지 말고 뒤로 가!','파편 튀어요! 눈 가려요!','유리 교체비 또 나가겠네.'],
  ['저쪽 유리문 박살 났어요!','다들 이쪽으로 돌아가!','손으로 줍지 마요!','시설팀에 누가 연락해요!']
 ],
 manager:[
  ['야, 단톡 봤어? 김 부장님이랑 박 대리…','김 부장 일은 내가 보고할게.','김 부장님 괜찮으신가?','아까 부장님이 먼저 친 거 봤죠?'],
  ['김 부장님 얘기 벌써 2층까지 났대.','부장님 얘기 그만 퍼뜨려.','부장님 오늘 왜 저러셔…','이러다 부장님 회의 또 밀리겠네.']
 ],
 fight:[
  ['헐, 저 오늘 첫 출근인데요.','둘 다 지금 뭐 하는 거야!','싸우지 말고 얘기해요.','이러면 다 같이 야근이에요!'],
  ['아, 저 여기서 빠질게요.','그만하고 각자 자리로 가!','그만해요! 사람 다치겠어요.','다들 좀 조용히 해 봐요!']
 ],
 noise:[
  ['아, 저 화상 회의 중인데요!','시끄러워! 일 좀 하자!','무슨 소리예요? 다친 사람 없죠?','전화 중이잖아! 좀 조용히 해!'],
  ['이어폰 껴도 다 들려요!','여기가 무슨 체육관이야?','어디서 이렇게 큰 소리가 나요?','오타 났잖아요, 또!']
 ]
}

const airborne=['날아차기','되돌려차기','뒤돌려차기']
export function incident(type,target){
 if(type==='유리')return 'glass'
 if(type==='스윙'||type==='골프채')return 'club'
 if(type==='던지기')return 'thrown'
 if(type==='구르기')return 'roll'
 if(airborne.includes(type))return 'flying'
 if(target&&(target.down||!target.hp))return 'fall'
 return type?'fight':'noise'
}

function personality(o){
 if(o.mz)return 0
 if(/(팀장|실장|이사|본부장|차장|부장|전무|책임)$/.test(o.name))return 1
 return o.i%2?2:3
}

const props={
 '의자':['의자가 왜 날아와!','내 의자 내려놔요!'],
 '모니터':['모니터 날아와요!','그 비싼 모니터를 던져?'],
 '화분':['화분! 머리 조심해요!','그 화분 내가 키우던 건데!'],
 '머그컵':['컵 날아와요!','으악! 커피 튀잖아!'],
 '책':['책은 읽으라고 있는 거야!','저 책 진짜 두꺼운데…'],
 '서류철':['서류철에 맞을 뻔했어!','서류 누가 다시 정리해요?'],
 '다이어리':['잠깐, 제 다이어리예요!','다이어리 저 좀 주실래요?']
}

export function witnessLine(event,o,prop,take){
 if(event==='club'&&prop?.userData?.kind==='bat')return ['몽둥이 내려놔!','다들 피하세요!','조심해!','저거 뭐야!'][(personality(o)+take)%4]
 if(event==='club'&&prop?.userData?.kind==='mop')return ['대걸레 물 다 튀잖아요!','그거 청소할 때 쓰는 거야!','다들 피해요!','청소 여사님한테 이를 거야!'][(personality(o)+take)%4]
 if(event==='club'&&prop?.userData?.kind==='umbrella')return ['아니 그거 제 우산인데요!','우산 내려놔!','우산 끝 조심해요!','오늘 비 온다고요!'][(personality(o)+take)%4]
 const named=event==='thrown'&&props[prop?.diary?'다이어리':prop?.label]
 if(named&&take%2===0)return named[(personality(o)+(take>>1))%named.length]
 return lines[event][named?take>>1&1:take%2][personality(o)]
}

export function startWitness(o,event,point,now){
 const role=personality(o),seated=!!o.seatBlend
 const dx=point.x-o.pos.x,dz=point.z-o.pos.z,d=hypot(dx,dz)
 const yaw=o.root.rotation.y,diff=atan2(dx,dz)-yaw
 const turn=atan2(sin(diff),cos(diff))
 // A seated witness stays anchored to the chair. Only standing colleagues
 // can step out of the way, using the game's ordinary collision solver.
 let style
 if(event==='manager')style='whisper'
 else if(event==='club'||event==='glass')style='shield'
 else if(event==='thrown'||event==='flying')style=seated||role===2?'shield':'backstep'
 else if(event==='roll')style=seated?'startle':'backstep'
 else if(event==='fall')style=role===0?'gasp':'check'
 else if(role===1||role===3)style='stop'
 else style=role===2?'startle':'gasp'
 const duration=style==='shield'?1.19:style==='backstep'?1.42:style==='whisper'?2.02:1.68
 const stride=style==='backstep'&&d>.05?clamp(1.06-.13*d,.34,.77)/d:0
 o.witness={style,at:now,duration,yaw,turn,side:turn<0?-1:1,seated,dx:-dx*stride,dz:-dz*stride}
 o.nextWitness=now+duration+.87
 // Ordinary greetings should not compete with a silent witness animation.
 o.nextRemark=Math.max(o.nextRemark||0,now+duration+.55)
}

function envelope(t,duration,onset){
 return ss(t,0,onset)*(1-ss(t,duration-.45,duration))
}

export function witnessStep(o,now,dt,move){
 const r=o.witness,t=now-r.at
 if(t>=r.duration){
  o.root.rotation.y=r.yaw
  o.witness=null
  return false
 }
 o.moving=false
 if(!r.seated){
  const turn=clamp(r.turn,-1.37,1.37)
  o.root.rotation.y=r.yaw+turn*envelope(t,r.duration,.41)
  if(r.style==='backstep'){
   const u=ss(t,.085,.617)-ss(t-dt,.085,.617)
   if(u>0){
    const {x,z}=o.pos
    move(o,r.dx*u,r.dz*u)
    o.moving=hypot(x-o.pos.x,z-o.pos.z)>.001
   }
  }
 }
 return true
}

const goal=new Vector3(),pole=new Vector3()
export function witnessPose(o,now){
 const {body,head,torso,limbs,witness:r}=o
 const {style,side,duration,seated}=r,t=now-r.at
 const shield=style==='shield',back=style==='backstep',shock=style==='startle'
 const whisper=style==='whisper',check=style==='check',stop=style==='stop'
 const watch=envelope(t,duration,.183),weight=envelope(t,duration,shield?.175:.297)
 const wince=ss(t,0,.083)*(1-ss(t,.103,.311))
 const turn=clamp(r.turn-(o.root.rotation.y-r.yaw),-1.65,1.65)
 if(!watch)return
 // Turn the eyes and chin first, follow with the shoulders and finally the
 // hands. Leave the natural footwork from the base pose on a retreat.
 head.rotation.y+=turn*.52*watch+side*(whisper?.27*sin(t*5):0)*weight
 torso.rotation.y+=turn*(seated?.44:.34)*weight
 torso.rotation.x+=(shield?(seated?.306:.47):check?.286:back?-.18:whisper?.071:-.11)*weight
 head.rotation.x+=weight*(shield?.27:check?.178:shock?-.136:-.062)+wince*.16
 torso.rotation.z+=side*weight*(shield?.186:whisper?-.123:shock?.111:.069)
 if(shield&&!seated)body.position.y-=.217*weight
 o.expression(now,stop?.53*weight:0,wince*(shield?.81:.46),o.time>0)
 for(const l of limbs){
  const {j,arm,elbow,hand,fingers}=l
  if(shield&&!seated)support(l.thigh,l.knee,l.shoe,body,j*(.116+.069*weight),.062,j*.056*weight,j*.096)
  const active=j===side
  const wave=sin(t*13+j)*weight
  // Palm positions relative to the chest. Keep hands clear of the face.
  let x=.283,y=.278,z=.296
  if(shield){x=.157;y=.775+(active?.047:-.033);z=.206}
  else if(back||shock){x=back?.32:.221;y=active?.582:.433;z=back?.481:.328}
  else if(check){x=.294;y=.219;z=active?.422:.303}
  else if(stop&&active){x=.244+.047*wave;y=.536+.047*wave;z=.588}
  else if(active){x=whisper?.153:.091;y=.657;z=.217}
  goal.set(x*j,y,z)
  pole.set(.81*j,shield?-.49:-1,-.31)
  bend(arm,elbow,goal,pole,.31,.346,-1,weight)
  hand.rotation.x=lerp(hand.rotation.x,stop||back?-.95:shield?-.42:-.23,weight)
  fingers.rotation.z=lerp(fingers.rotation.z,-j*(stop||back?.089:shield?.51:.28),weight)
  l.curl?.()
 }
}
