import * as T from 'three'

export function rooms({hall,b,mesh,label,divider,solid,portals,chrome,white,led,batch}){
 const stone=0xd7e1df,ink=0x243a44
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
  pocket(5.36,-20.78,women?'안쪽 칸':'사용 중',true)
  box(stone,6.77,1.78,-20.5,.11,3.56,5)
  box(stone,4.9,.007,-20.5,3.76,.012,4.93)
  for(let k=0;k<10;k++)box(0x94a3a2,4.9,.015,-22.91+k*.5,3.76,.003,.009)
  for(let k=0;k<8;k++)box(0x94a3a2,3+k*.5,.015,-20.5,.009,.003,4.9)
  box(ink,4.19,.47,-18.42,2.15,.86,.58)
  solid(s*4.19,-18.42,1.075,.29,.93)
  box(white,4.19,.91,-18.42,2.2,.07,.64)
  for(const x of [3.68,4.67]){
   box(chrome,x,1.69,-18.13,.9,1.1,.055)
   box(0x98aebb,x,1.69,-18.17,.84,1.04,.04)
   box(led,x,2.28,-18.18,.91,.044,.08)
   box(white,x,.98,-18.49,.65,.09,.39)
   box(0xb4c6ca,x,1.027,-18.49,.55,.008,.3)
   box(chrome,x,1.065,-18.24,.04,.24,.04)
   box(chrome,x,1.18,-18.33,.04,.04,.21)
  }
  box(white,6.52,.55,-20.78,.26,.87,.53)
  box(chrome,6.51,1,-20.78,.08,.025,.115)
  box(white,6.13,.24,-20.78,.68,.46,.49,new T.SphereGeometry(.5,18,12))
  box(white,6.13,.45,-20.78,.59,.09,.44,new T.CylinderGeometry(.5,.48,1,20))
  box(ink,6.13,.5,-20.78,.42,.01,.31,new T.CylinderGeometry(.5,.48,1,20))
  solid(s*6.42,-20.78,.28,.25,.52)
  box(chrome,6.67,.78,-20.17,.19,.04,.14)
  box(white,6.53,.78,-20.17,.15,.13,.15,new T.CylinderGeometry(.5,.5,1,12)).rotation.x=Math.PI/2
  if(women)for(const x of [3.7,4.72]){
   box(0x513435,x,.66,-21.96,.42,.31,.19)
   box(0xbd9261,x,.69,-21.86,.077,.057,.018)
   box(0x513435,x,.83,-21.96,.123,.122,.022,new T.TorusGeometry(1,.13,6,16))
  }
 }
 label('← 남자화장실     여자화장실 →','',0,2.57,-17.54,2.26,.29,0,'#223441')
 // Mop bucket and folding warning sign by the lift.
 b(0x167e83,-2.44,.24,-21.95,.46,.45,.46,new T.CylinderGeometry(.5,.4,1,14))
 b(chrome,-2.44,.89,-21.95,.033,1.48,.033).rotation.z=.13
 for(const j of [-1,1])b(0xf3bc2f,-1.92,.32,-21.9+j*.094,.38,.64,.03).rotation.x=-j*.29
 label('미끄럼 주의','',-1.92,.31,-21.776,.37,.14,0,'#ffce45','#222222')
 solid(-2.23,-21.95,.49,.22,.58)
}

export function visitors(floor){
 if(floor===1)return []
 return [
 ['clean','청소부 할머니',-1.32,-21.84,0x247e78,'아이고, 방금 닦았는데 또 뛰어다녀!'],
 ['seat','속이 안 좋은 윤 대리',-6.08,-20.78,0x59718b,'아직 볼일 보는 중이라고요! 문 좀 닫아요!'],
 ['date','비밀연애 중인 정 대리',6.08,-20.42,0x474055,'우린 그냥… 회의 중이었어요!'],
 ['partner','비밀연애 중인 한 주임',6.11,-21.2,0xab7774,'자기야… 아니, 정 대리님!'],
 ['powder','쉬는 중인 유 주임',3.76,-21.44,0xb88379,'꺄악! 여기 여자화장실이에요!'],
 ['lip','몰래 쉬던 최 사원',4.71,-21.45,0x586982,'나가요! 당장!']
 ].map(([role,name,x,z,coat,line])=>({role,name,x,z,coat,line,hp:65,
 seat:role==='seat'?{x,z,exitX:-5.87,exitZ:-20.25}:null}))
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
