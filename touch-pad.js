// The thumb can rest a few pixels off centre. Scale with the drawn ring,
// including small landscape devices. Keep a gap between walk and sprint.
export function readStick(dx,dy,diameter=106,running=false){
 const radius=diameter/2,distance=Math.hypot(dx,dy),unit=distance/radius
 const power=Math.min(1,Math.max(0,(unit-.135)/.48))
 const scale=distance?power/distance:0
 return {x:dx*scale||0,y:dy*scale||0,run:unit>=(running?.77:.9),travel:Math.round(diameter*.295)}
}

// Portrait phones don't have room for the 449px mouse drag used on desktop.
// Keep aim precise. A single horizontal swipe can turn away from a window.
export function lookRate(width,aiming=false){
 return aiming?.007:Math.min(.014,Math.max(.007,Math.PI/(width*.65)))
}

// Reuse the actual action buttons, including existing press/cancel logic.
// Restore their original parents on hybrid devices that switch to mouse UI.
export function fitActionRow($,query){
 const row=$('actionRow')
 if(!row?.ownerDocument)return
 const slots=['drink','healed','sidearm','quickItem','weaponAction'].map(id=>{
  const el=$(id),anchor=row.ownerDocument.createComment(id)
  el.before(anchor)
  return [el,anchor]
 })
 const fit=()=>{
  for(const [el,anchor] of slots){
   if(query.matches)row.append(el)
   else anchor.after(el)
  }
 }
 fit()
 query.addEventListener?.('change',fit)
}
