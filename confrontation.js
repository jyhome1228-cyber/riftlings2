const remarks=[
 ['야, 그냥 지나가면 다야?', '잠깐만. 나랑 얘기 좀 해.', '너 아까 나한테 뭐랬냐?'],
 ['거기 서 봐. 어디 가는데?', '사람 말하는데 어딜 가?', '야, 너 나 안 보여?'],
 ['통화 중이잖아요! 좀 조용히 해요!', '여기가 무슨 운동장이에요?', '박 대리, 지금 뭐 하는 거예요?']
]
export function confrontation(){
 let actor=null,age=0,ready=0,seen=new WeakSet(),index=0
 function release(now){
  if(actor){actor.cd=Math.max(actor.cd||0,.85);actor.grabbing=false}
  actor=null;ready=now+8
 }
 return {
  seize(o,now){
   if(actor||now<ready)return false
   actor=o;age=0;o.grabbing=true;o.moving=false
   o.msg="잡았다! 지원 바란다!";o.time=1.45
   return true
  },
  release,get actor(){return actor},
  get age(){return age},
  update(staff,p,now,dt,available,visible,move,face){
   for(const o of staff)o.closingGrip=false
   if(actor){
    const o=actor,d=o.pos.distanceTo(p.pos)
    if(!available||!staff.includes(o)||!o.hp||o.hit||o.down||o.flight||o.swing||o.holding||
       d>.93||!visible(o.pos,p.pos)||p.swing||p.roll||p.dodge||p.hit||p.down||p.block>.3||
       (age+=dt)>=(o.swat?1.45:.94)){release(now);return}
    face(o,p)
    return
   }
   if(!available||now<ready||p.down||p.swing||p.roll||p.dodge||p.hit)return
   for(const o of staff){
    if(!o.hp||o.golf||o.club||o.sprinter||o.fetchItem||o.role||o.security||o.client||o.reinforcement||o.seatBlend||o.riseAt||
       o.flight||o.down||o.hit||o.holding||o.swing||o.throwTime||o.lost||o.flee||o.witness)continue
    const d=o.pos.distanceTo(p.pos)
    if(d>2.75||!visible(o.pos,p.pos))continue
    if(!o.count&&(o.record?.incidentGroup||o.incidentGroup))continue
    if(!o.count&&o.boss&&!o.director&&!seen.has(o)){
     seen.add(o)
     o.msg=o.line;o.time=2.2;o.count=1;o.quietUntil=now+1.45
     o.nextRemark=now+5;o.gripTried=true
     face(o,p);ready=now+3
     return
    }
    if(!o.count&&p.moving&&d<2.4&&!seen.has(o)){
     seen.add(o)
     const kind=(o.i+index)%3
     o.msg=remarks[kind][index++%3];o.time=2.6;o.nextRemark=now+5
     face(o,p)
     if(kind!==2){
      o.count=1;o.quietUntil=now+(kind===1?.46:1.22)
      o.nextThrow=now+6;o.nextShout=now+4;o.wantsGrip=kind===1
     }
     ready=now+(kind===1?.48:5)
     return
    }
    if(!o.count||now<o.quietUntil||o.cd>0||p.block>.3||o.gripTried||(!o.wantsGrip&&o.i%3!==1))continue
    if(d>.76){
     if(d<1.33&&o.wantsGrip){move(o,p.pos,dt,2.1);o.closingGrip=true;return}
     continue
    }
    if(d<.39)continue
    actor=o;age=0;o.gripTried=true;o.grabbing=true;o.moving=false
    o.msg='딱 잡았어. 어디 가려고?';o.time=2.2
    face(o,p);face(p,o)
    return
   }
  }
 }
}
