// Tap windows follow the input clock, independent of hit stop and slow motion.
export function gestures(){
 let previous='',at=-Infinity
 function clear(){previous='';at=-Infinity}
 function double(key,now){
  const pair=key===previous&&now>=at&&now-at<=320
  if(pair)clear()
  else{previous=key;at=now}
  return pair
 }
 return {double,clear}
}

export const smooth=t=>t*t*(3-2*t)
export function advanceMove(action,dt){
 const before=action.t
 action.t=Math.min(1,before+dt/action.duration)
 return action.length*(smooth(action.t)-smooth(before))
}

// Project onto the swept lane, not a radius around the player's back.
export function inLane(start,other,dx,dz,step){
 const x=other.x-start.x,z=other.z-start.z
 const depth=x*dx+z*dz
 return depth>=0&&depth<=step+.54&&Math.abs(x*dz-z*dx)<.62
}

export function evading(p,type){
 if(type==='사격'||type==='던지기')return false
 const action=p.dodge||p.roll
 return !!action&&action.t>=.06&&action.t<=(p.roll?.77:.72)
}
