import {MathUtils} from 'three'

// The office, pavement and living room share a world. These are the two
// clear openings, in metres. The frontage is at world Z=-41.5, not lift Z.
export const entrance=-41.5, apartment=-65
export const furniture=[
 [17,-68.48,.41,1.47],[22.87,-67,.42,1.36],
 [19.92,-71.23,1.72,.58],[21.86,-69.12,.64,.43],
 [17.54,-70.6,.38,.4],[22.66,-70.75,.31,.33]
]
export function commute(createStreet,exitClear=()=>true){
 let view=null,front=0,home=0,frontGoal=false,unlocked=false,inside=false,complete=false
 let welcome=0
 const {abs}=Math
 let construction
 function prepare(){
  if(view||!createStreet)return true
  construction??=createStreet()
  if(!construction?.next){view=construction;return true}
  const part=construction.next()
  if(part.done){view=part.value;construction=null}
  return part.done
 }
 function animate(visible,dt,p,sound){
  if(!visible){
   if(view)view.root.visible=false
   front=0;frontGoal=false;return
  }
  while(!prepare()){ /* finish remaining work on arrival */ }
  const near=exitClear()&&abs(p.x-4)<1.85&&abs(p.z-entrance)<(frontGoal?3.25:2.78)
  if(near!==frontGoal){frontGoal=near;sound?.(near?'open':'close')}
  front=MathUtils.clamp(front+(near?1:-1)*dt*2.35,0,1)
  if(unlocked){
   if(home<1&&home+dt*1.72>=1)sound?.('latch')
   home=Math.min(1,home+dt*1.72)
  }
  inside=unlocked&&p.z<apartment-.35
  if(!complete&&inside){complete=true;welcome=5;sound?.('stop')}
  welcome=Math.max(0,welcome-dt)
  if(view){
   view.root.visible=true
   view.update(front,home,inside,p)
  }
 }
 const besideDoor=p=>abs(p.x-20)<1.35&&abs(p.z-apartment)<1.78
 const atDoor=p=>!unlocked&&besideDoor(p)&&exitClear()
 function unlock(p,sound){
  if(!atDoor(p))return false
  unlocked=true;sound?.('open')
  return true
 }
 // The width of each opening follows the actual animated door leaf.
 function valid(x,z,pad=.24,eye=false){
  if(z>=entrance+.34)return true
  if(!exitClear())return false
  if(abs(z-entrance)<.09+pad)return abs(x-4)<MathUtils.smootherstep(front,0,1)-pad-.03
  if(z>entrance)return x> -7.1&&x<7.1
  if(abs(z-apartment)<.10+pad)return abs(x-20)<.91*MathUtils.smootherstep(home,0,1)-pad
  if(z<apartment){
   return x>16.3+pad&&x<23.7-pad&&z> -72.3+pad&&
    !furniture.some(([a,b,w,d],i)=>(!eye||i<2)&&abs(x-a)<w+pad&&abs(z-b)<d+pad)
  }
  if(z> -48+pad)return x> -4.8+pad&&x<10.9-pad&&(abs(z+44.35)>.10+pad||abs(abs(x-4)-1.74)>.10+pad)
  if(z> -58-pad)return abs(x-4)<1.98-pad
  if(x< -4.8+pad||x>25-pad)return false
  if(abs(z+59.12)<.48+pad&&[.35,8.5,15,22.8].some(a=>abs(x-a)<1.21+pad))return false
  return true
 }
 const crossing=p=>p.z> -59.9&&p.x<6.02
 function aim(p){
  if(p.z>entrance)return [4,entrance,'정문']
  // Do not turn the waypoint toward the flat while the crossing rails or
  // the planters on the far pavement still block the turn.
  if(crossing(p))return [4,-61.3,'횡단보도']
  if(p.x<18.55||p.z> -60)return [20,-62.6,'새봄빌라']
  if(!inside)return [20,-65.1,'우리 집']
  return [20,-70,'거실']
 }
 function region(p){
  if(p.z>entrance)return '로비'
  if(p.z> -48)return '회사 앞'
  if(p.z> -58)return '횡단보도'
  if(p.z>apartment)return '새봄길'
  return '우리 집'
 }
 function prompt(p,touch){
  if(atDoor(p))return touch?'현관문 열기':'E  현관문 열기'
  if(!exitClear())return '호출 미션을 마치고 퇴근하세요'
  if(p.z>entrance)return '퇴근길  ·  안내 데스크 오른쪽 정문'
  if(crossing(p))return '횡단보도를 건너세요'
  if(p.x<18.55)return '건너편 새봄빌라 101호로 가세요'
  if(p.z>=apartment){
   if(!besideDoor(p))return '101호 현관으로 가세요'
   if(home<1&&!valid(20,apartment))return '현관문이 열리고 있어요'
   if(!valid(p.x,apartment))return '열린 현관문 가운데로 이동하세요'
   return '신발 벗고 들어가자.'
  }
  return '오늘도 무사히 퇴근했다.'
 }
 return {prepare,animate,atDoor,unlock,valid,aim,region,prompt,get inside(){return inside},
  get complete(){return complete},get welcome(){return welcome},get unlocked(){return unlocked}}
}
