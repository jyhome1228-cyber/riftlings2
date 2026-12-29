import {nickname} from './nicknames.js'
// Indexed by the number on the lift panel. Coordinates are in world metres.
export const departments=['','로비','영업팀','디자인팀','개발팀','마케팅팀','경영지원팀','대표이사실']

const jj='아~ 줴줴이야~', nope='예? 아뇨아뇨아뇨'
// The desk rows match studio.js. Each seat is 95 cm behind its desk.
// Step sideways first, then into the open strip behind the chair backs.
function desk(name,x,deskZ,hp,coat,line,role,responder=false){
 const z=deskZ+.95
 const exitX=Math.sign(x)*(Math.abs(x)<3 ? .74 : 3.24)
 return [name,x,z,hp,coat,line,role,{x,z,exitX,exitZ:z+.66},responder]
}
const people={
 // The first visitor is in the player's path. The guards wait by the main
 // entrance, clear of the reception counter and its two approaches.
 1:[
  ['고객사 박 대표',0,-30.4,100,0x544339,'박 대리님, 저 몇 분째 기다리는 줄 아세요?'],
  ['고객사 정 이사',-3.22,-29.8,95,0x465264,'수정은 다 됐다면서요?'],
  ['고객사 오 팀장',3.16,-30,90,0x776758,'견적이 왜 또 올랐어요?'],
  ['광고주 유 실장',-1.48,-34.2,85,0x466458,'담당자가 전화도 안 받으면 어떡해요?'],
  ['발주처 강 과장',1.67,-34.8,90,0x6e514e,'계약서 원본은요? 또 깜빡하셨어요?'],
  ['보안 김 대장',0,-37.2,95,0x172c40,'방문증을 보여 주세요.','security'],
  ['보안 이 주임',-2.88,-38.1,85,0x213750,'출입문 앞은 비워 주세요.','security'],
  ['보안 조 주임',2.93,-38.1,85,0x213750,'방문 등록은 안내 데스크에서 하시면 됩니다.','security']
 ],
 2:[
  ['송 본부장',.12,1.63,120,0x3c424d,'이번 달 목표까지 얼마 남았지?'],
  ['임 사원',-2.32,-20.38,70,0x7693ac,jj,'mz'],
  desk('문 부장',-2.17,-1.35,110,0x704f3e,'담당자 바뀐 거 왜 나만 몰라?'),
  ['강 주임',1.18,-16.23,75,0x819591,nope,'mz'],
  desk('공 팀장',2.17,-4.8,100,0x464960,'오늘 안에 도장 받아 와요.'),
  desk('장 과장',-4.25,-4.8,95,0x967663,'견적서에 부가세 빠졌는데요?'),
  desk('김 대리',2.17,-1.35,80,0x475f78,'아까 화장실에서 뭐 들었어요?'),
  ['구 인턴',2.19,-19.64,65,0x8a705c,nope,'mz'],
  desk('나 차장',-4.25,2.1,105,0x60585a,'일단 된다고 했으니까 맞춰 봐.'),
  desk('안 사원',-2.17,5.55,70,0x4a6463,'명함 다 떨어졌는데요.','mz'),
  ['양 과장',-1.18,-10.18,90,0x695969,'아까 그 전화 좀 받아 주시지.'],
  desk('채 대리',2.17,2.1,85,0x5b6d87,'납기 당겨 달래요. 또요.'),
  desk('주 사원',-2.17,-4.8,70,0x84816a,'저 계약 하나 땄어요!','mz'),
  desk('방 팀장',-4.25,-1.35,100,0x403e49,'오늘 회식 전원 참석이야.'),
  desk('조 주임',4.25,-4.8,80,0x546258,'이거 제 거래처 아닌데요?')
 ],
 3:[
  ['김 부장',0,1.23,120,0x505760,'박 대리, 오늘 야근 가능하지?','golf'],
  desk('이 사원',-2.17,-4.8,60,0x93aabb,'저 먼저 갈게요!','mz'),
  desk('최 과장',-2.17,-1.35,100,0x735b50,'박 대리, 식장 뷔페 진짜 괜찮더라.',null,true),
  desk('김 과장',2.17,-1.35,80,0x60817b,'휴가인 건 아는데, 노트북 챙겼지?',null,true),
  desk('박 과장',2.17,-4.8,110,0x4b5064,'토요일 새벽 다섯 시, 등산로 입구다.'),
  desk('임 주임',4.25,-1.35,70,0xac8b72,'이번엔 진짜 비밀로 해 주세요.'),
  desk('오 팀장',2.17,2.1,100,0x495a6a,'회의 딱 5분만!',null,true),
  ['유 인턴',-1.2,-10.49,65,0x7792a0,jj,'mz'],
  desk('최 대리',-4.25,2.1,110,0x544759,'어우, 누가 창문 좀 열어 봐.',null,true),
  ['고 주임',1.26,-15.92,80,0x5f7061,nope,'mz'],
  ['전 대리',-2.62,-20.42,85,0x565d6d,'로고 조금만 더 키워 달래요.'],
  desk('김 대리',-4.25,-1.35,90,0x785d4d,'에어컨 좀 더 세게 틀죠?')
 ],
 4:[
  ['노 팀장',-.15,-1.53,105,0x38465d,'배포한 사람 누구야?'],
  ['남 주임',1.16,-10.2,80,0x687784,nope,'mz'],
  desk('민 과장',4.25,2.1,90,0x726363,'새로고침 해 보셨어요?'),
  desk('차 사원',-2.17,-1.35,70,0x466b67,'제 컴에선 되는데요?','mz'),
  desk('표 실장',4.25,-4.8,115,0x544859,'일정 좀 당기자. 이번 주로.'),
  desk('김 대리',2.17,2.1,85,0x835f50,'기름값 반만 내면 태워 드릴게요.'),
  desk('하 부장',-4.25,-4.8,110,0x4d5761,'로그부터 가져와 봐.'),
  ['신 사원',2.29,-20.54,70,0x828680,jj,'mz'],
  desk('마 주임',2.17,-1.35,80,0x607890,'퇴근 전에 한 번만 봐 줘요.'),
  desk('우 인턴',-2.17,-4.8,65,0x525353,'저 혹시 서버 껐어요?','mz'),
  ['정 책임',-1.26,-16.69,100,0x546b72,'비밀번호 또 잊으셨어요?'],
  ['장 선임',-2.14,-19.58,90,0x66645d,'어제부터 계속 오류 나요.'],
  desk('김 선임',2.17,-4.8,95,0x484661,'저녁은 회사 카드로 되죠?')
 ],
 5:[
  ['김 실장',-.17,5.32,115,0x53425d,'댓글은 누가 보고 있어?'],
  ['서 사원',-1.14,-16.67,70,0x8a776d,jj,'mz'],
  desk('송 팀장',4.25,-1.35,100,0x695147,'촬영장 예약 취소됐대.'),
  ['길 주임',-2.46,-20.14,80,0x647c83,nope,'mz'],
  desk('전 과장',2.17,-4.8,90,0x4b5d73,'오늘 광고비 다 쓴 거예요?'),
  desk('백 부장',-4.25,-1.35,110,0x52495a,'이게 요즘 유행이야?'),
  desk('원 대리',4.25,2.1,85,0x7f6968,'보도자료 오늘 나간대요.'),
  desk('손 인턴',-2.17,-4.8,65,0x657861,'조회수 보셨어요?','mz'),
  ['홍 팀장',2.52,-19.54,105,0x3d4f5a,'지금 로비에 광고주 왔대.'],
  ['이 주임',1.23,-10.29,80,0x6b554d,'저 얼굴 안 나오게 해 주세요.'],
  desk('서 차장',-4.25,2.1,100,0x464864,'이번 주말 촬영 괜찮지?'),
  desk('노 인턴',2.17,2.1,70,0x718791,'그거 벌써 한물갔는데.','mz'),
  desk('명 사원',-2.17,-1.35,75,0x777c79,'협찬 택배 온 거 보셨어요?'),
  desk('기 대리',2.17,-1.35,85,0x4a4e5d,'아까 올린 영상 내려야 돼요.')
 ],
 6:[
  ['황 전무',.19,1.82,120,0x2c3b51,'박 대리, 나 좀 보고 가.'],
  ['김 주임',2.62,-20.37,80,0x766050,jj,'mz'],
  desk('박 차장',-4.25,-4.8,100,0x706574,'휴가 신청은 미리미리.'),
  ['남 사원',1.18,-15.87,75,0x86949e,nope,'mz'],
  desk('임 부장',4.25,2.1,110,0x495568,'집은 내 거지. 월세는… 관리비야.'),
  desk('정 대리',2.17,2.1,85,0x596459,'영수증 하나 빠졌어요.'),
  desk('채 실장',4.25,-1.35,110,0x565157,'이번 분기 비용 좀 줄이자.'),
  desk('임 인턴',-2.17,-4.8,65,0x817b77,'제 사원증 못 보셨어요?','mz'),
  desk('류 팀장',-4.25,2.1,100,0x5a687d,'급여 명세서 확인해 봐.'),
  desk('황 과장',2.17,-1.35,95,0x68544d,'법인카드 반납하셔야죠.'),
  desk('구 대리',-2.17,-1.35,80,0x445b66,'결재 아직도 안 났어요?')
 ],
 7:[
  ['차 대표이사',0,-1.82,150,0x301e2a,'소식 들었다. 덤벼라!'],
  ['문 부사장',-1.72,-3.58,95,0x454354,'복도 쪽은 내가 맡지.'],
  ['천 전무',1.72,-3.58,90,0x363f4c,'오늘 이사회 안건은 자네야.'],
  ['배 상무',-3.5,-2.46,90,0x565044,'다들 자리에서 일어나!'],
  ['기 이사',3.5,-2.46,85,0x3f534e,'대표님 앞에서 이게 무슨 짓이야!'],
  ['맹 이사',-2.54,-.54,85,0x48414d,'자네, 사직서는 썼나?'],
  ['황 이사',2.54,-.54,90,0x594036,'자네 인사 고과가 궁금한가?'],
  ['차 이사',-3.68,1.3,80,0x51444a,'내 결재부터 받고 가!'],
  ['문 이사',3.68,1.3,80,0x596374,'대표님 책상에서 손 떼!'],
  ['조 이사',-1.48,2.48,90,0x352421,'이사회를 소집한 보람이 있군.'],
  ['탁 이사',1.48,2.48,85,0x273346,'이런 식으로 퇴근하겠다고?']
 ]
}

export function roster(floor){
 return people[floor].map(([name,x,z,hp,coat,line,role,seat,responder=false],i)=>({
  nickname:nickname(floor,i),voiceKey:floor===7||name==='김 대리'?floor+'층 '+name:name,
  name,x,z:floor>1&&z< -19?-19.04:z,hp,coat,line,mz:role==='mz',security:role==='security',client:floor===1&&!role,
  seat:seat?{...seat}:null,responder,golf:role==='golf',director:floor===7,ceo:floor===7&&i===0
 }))
}

// These are distinct people from the regular 2F staff. They only appear
// in the 3F incident and never enter the lobby's armed security roster.
export function liftReinforcements(){
 const team=[
  ['보안 조 반장',-.52,-23.71,60,0x182d42,'여기서 멈추세요!',true],
  ['보안 유 주임',.52,-23.71,60,0x203850,'통로 비켜 주세요!',true],
  ['영업팀 홍 대리',0,-24.55,50,0x55746e,'아래층까지 다 들려요!'],
  ['영업팀 백 사원',-.8,-25.29,45,0x74859a,'부장님 어디 계세요?'],
  ['영업팀 차 과장',.8,-25.29,55,0x665755,'누가 2층까지 전화했어?']
 ]
 return team.map(([name,x,z,hp,coat,line,unarmedGuard=false],i)=>({
  nickname:nickname(0,i),
  name,x,z,hp,maxHP:hp,coat,line,unarmedGuard,reinforcement:true,sourceFloor:unarmedGuard?1:2,
  security:false,client:false,golf:false,seat:null,responder:false,mz:name==='영업팀 백 사원'
 }))
}

const angry=['ㅅㅂ롬이','개 ㅅㄲ가','이 ㅅㄲ뭐야','시 ㅂㄹ놈이','뒤질라고','이 시X로미!','야, 이게 미쳤나!','내가 만만해 보여?']
const clientAngry=['이게 고객한테 할 짓이야?','대표 불러! 당장!','계약이고 뭐고 끝이야!','보안팀! 여기요!','당신 이름이 뭐야!']
const guardAngry=['뒤로 물러나세요!','지금 당장 멈추세요!','다들 대피하세요!','두 손 보이세요!']
const complaints=['저기요! 제 말 안 들리세요?','대표님한테 직접 얘기할게요.','오늘 안에 끝내 준다면서요?','이게 지금 몇 번째예요?','이러면 다음 계약은 힘들죠.']
const chatter=['벌써 퇴근해요?','박 대리님, 잠깐만요.','메일 확인하셨어요?']
const junior=[jj,nope,'아 그건 좀…','저 오늘 약속 있는데요?']
const guards=['방문증은 반납하고 가세요.','무슨 일이십니까?','방문 예약하셨나요?']

// Keep greetings and hit reactions independent. Exhaust each speaker's lines
// before repeating, including the transition between two shuffled rounds.
const conversations=new WeakMap()
function next(o,channel,lines,opener){
 let history=conversations.get(o)
 // A recycled 3D actor gets a fresh script when a different floor loads.
 if(!history||history.speaker!==o.name){
  history={speaker:o.name}
  conversations.set(o,history)
 }
 const deck=history[channel]??={left:[],last:null}
 if(!deck.left.length)deck.left=[...new Set(lines)]
 const allowed=deck.left.filter(s=>s!==deck.last)
 const line=!deck.last&&opener ? opener : allowed[Math.floor(Math.random()*allowed.length)]
 deck.left.splice(deck.left.indexOf(line),1)
 deck.last=line
 return line
}
export function insult(o){
 return next(o,'angry',o.security||o.unarmedGuard?guardAngry:o.client?clientAngry:angry)
}
export function remark(o){
 const extras=o.security||o.unarmedGuard?guards:o.client?complaints:o.mz?junior:chatter
 return next(o,'ambient',o.line?[o.line,...extras]:extras,o.line)
}
