// Different personalities on each landing. Voice, age, display and place in
// the contact book belong to the floor record, never to the pooled model.
const workers={
 1:['문 여사님',64,'퇴근은 좋은데, 나갈 때 방문증은 반납하고 가야지!'],
 4:['최 여사님',60,'아이고, 박 대리! 닦은 데만 골라 밟는 것도 재주다.']
}
export function cleaningStaff(floor){
 if(!workers[floor])return null
 const [name,age,line]=workers[floor]
 return {name,age,line,gender:'female',displayName:name+' · '+age+'세',workFloor:floor}
}
const lines={
 mop:['박 대리, 그거 잡은 김에 복도 끝까지 밀어 줘.','내 대걸레! 쓰고 나면 꼭 빨아서 갖다 놔!','물 튀잖아! 손목으로 돌리지 말고 허리로 밀어야지!'],
 umbrella:['우산은 밖에 나가서 펴! 안에서 펴면 복 나간다.','남의 우산 들고 가는 거 아니지? 손잡이 봐 봐.','그거 휘두르면 눈 찔려! 끝을 아래로 해야지!'],
 sprint:['내가 방금 닦았어! 스케이트 탈 일 있니?', '그렇게 빠른데 아침마다 왜 늦어?', '야, 구두로 뛰면 아래층 사장님 다 들려!','엘리베이터는 뛰어도 먼저 안 와!'],
 kick:['발은 좀 닦고 올리지 그래!', '구두 밑창 떨어지면 네가 붙일 거야?', '박 대리, 발보다 입으로 먼저 말해 봐!'],
 tumble:['아이고, 바닥은 내가 닦을 테니 일어나!', '등으로 닦을 거면 저 모서리도 좀 부탁해!'],
 punch:['어깨 힘 빼! 그렇게 쥐면 네 손만 아파.', '그 힘으로 분리수거나 좀 도와줘!', '싸우고 나면 정리까지 하고 가는 거다!'],
 club:['골프채는 내려놓고 저기 밀대나 좀 잡아 봐.', '야, 천장 등 깨면 네 월급에서 깐다!', '여기가 골프장이야? 잔디도 안 깔았어!'],
 carry:['그거 내려놔. 허리 나가면 너만 손해야.', '들 때는 무릎부터 굽히라니까!', '그걸 왜 들고 다녀? 이사 가니?'],
 health:['얼굴이 왜 그래? 잠깐 앉아서 커피라도 마셔.', '박 대리, 오늘은 좀 쉬어. 회사 안 망해.'],
 crouch:['거기 앉으면 바지 다 젖어!', '뭐 떨어뜨렸어? 아까 백 원은 내가 주웠는데.'],
 jump:['뭐가 그리 신나? 월급 들어왔니?', '그만 좀 뛰어. 밑에서 또 올라오겠다!'],
 wait:['손은 씻었어? 물만 묻히고 나온 거 다 알아.', '퇴근할 때 의자는 좀 밀어 넣고 가.', '어제 그 커피 컵 네 거지? 이름 다 써 있더라.', '어이구, 넥타이 삐뚤어진 것 좀 봐.', '퇴근한다고 동네방네 소문내고 가니?', '박 대리, 집에 가는 길에 어머니한테 전화 좀 드려.', '팀장 눈치 보지 말고 단추나 똑바로 잠가.', '승강기 버튼은 한 번만 눌러도 돼.']
}
function topic(p,carrying,air,crouch){
 if(p.swing?.dive&&p.down||p.roll||p.down)return 'tumble'
 if(p.swing?.leg)return 'kick'
 if(p.club?.userData?.kind==='mop'||p.club?.userData?.kind==='umbrella')return p.club.userData.kind
 if(p.swing?.club)return 'club'
 if(p.swing)return 'punch'
 if(air)return 'jump'
 if(carrying)return 'carry'
 if(p.club)return 'club'
 if(p.sprinting)return 'sprint'
 if(crouch)return 'crouch'
 if(p.hp<=45)return 'health'
 return 'wait'
}
export function scold(o,p,now,carrying,air,crouch){
 const k=topic(p,carrying,air,crouch)
 const changed=k!==o.lastAction
 o.lastAction=k
 // Keep a brief action (a single swing, jump or tumble) until the previous
 // sentence finishes. Do not queue chatter after walking out of earshot.
 if(changed&&k!=='wait')o.pending={k,until:now+1.8}
 if(now<(o.afterLine||0))return false
 const pending=now<o.pending?.until
 if(!pending&&now<(o.nextCall||0))return false
 const event=pending?o.pending.k:k
 o.pending=null
 const pool=lines[event]
 const takes=o.takes??={}
 const take=takes[event]??(o.workFloor+2)
 const first=event==='wait'&&!o.spoken
 o.msg=first?o.line:pool[take%pool.length]
 o.spoken=true
 if(!first)takes[event]=take+1
 o.time=o.scoldLength=2.42
 o.afterLine=now+2.27
 o.nextCall=now+(event==='wait'?3.35:2.8)
 return true
}
