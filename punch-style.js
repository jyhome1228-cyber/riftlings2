// A queued follow-up has a beat. A tap after recovery retains the original
// left or right hook. Do not change hit IDs: combo counters, guard and
// knockdown all use the underlying left/right pair.
const chain=['','어퍼컷','오버핸드','스트레이트']
export function punchStyle(s){
 if(!s||s.rear||s.leg||s.club||s.bag)return ''
 if(s.type!=='오른훅'&&s.type!=='왼훅')return ''
 return s.running?'스트레이트':chain[s.beat]||''
}
