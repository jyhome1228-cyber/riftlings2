// The introduction is skippable, but the player still walks to the window.
export const exchange=[
 {text:'박 대리, 맨 처음 걸로 다시 해.',duration:1.85},
 {text:'아… 처음 거로요…? 언제까지요?',duration:2.35,self:true},
 {text:'월요일…',duration:1.25}
]
export function opening(){
 let phase='thought',time=0,line=0,skipped=false
 const change=to=>{phase=to;time=0}
 function notify(){
  if(phase!=='thought')return
  change('message')
  return 'notify'
 }
 return {
  notify,
  get phase(){return phase},
  get time(){return time},
  get line(){return phase==='confront'&&!skipped?exchange[line]:null},
  get locked(){return phase!=='counter'&&phase!=='brawl'},
  get waiting(){return phase==='confront'},
  get skippable(){return !skipped&&this.waiting},
  skip(){
   if(skipped||phase!=='message'&&!this.waiting)return false
   skipped=true
   return true
  },
  step(dt,near,inReach=true){
   time+=dt
   if(phase==='thought'&&time>=.72)return notify()
   if(phase==='message'&&near){
    change('confront')
    return 'approach'
   }
   // Skip text, not the short step into the first hook's contact range.
   // A moved chair must never trap the controls in an intro animation.
   if(skipped&&phase==='confront'&&!inReach&&time<.46)return
   if(phase==='confront'&&(skipped||time>=exchange[line].duration)){
    if(skipped||++line===exchange.length){
     change('counter')
     return 'ready'
    }
    time=0
   }
  },
  fight(){
   if(phase!=='counter')return false
   change('brawl');return true
  }
 }
}
export function riseFromDesk(o,dt){
 if(!o.riseAt)return
 o.riseAt=Math.max(.001,o.riseAt-dt)
 if(o.riseAt>1.07)return
 const t=1-o.riseAt/1.07,soft=t*t*(3-2*t)
 const {x,z,exitX,exitZ}=o.seat
 o.seatBlend=1-Math.min(1,soft*1.64)
 o.pos.x=x+(exitX-x)*soft
 o.pos.z=z+(exitZ-z)*soft*soft
 o.root.rotation.y=Math.PI-Math.sign(exitX-x)*1.67*soft
 if(o.riseAt<=.001){
  o.pos.set(exitX,0,exitZ);o.seatBlend=0;o.riseAt=0
  o.home=exitZ;o.homePos.copy(o.pos)
  o.record.stood=true
 }
}
