// Drinking consumes the cup. Thrown cups can still spill without being consumed.
export const serving=25
export function setFull(cup,filled){
 cup.full=!!filled;cup.empty=!cup.full
 cup.label=cup.full?'커피':'빈 머그컵'
 for(const mesh of cup.surface||cup.liquid||[])mesh.visible=cup.full
}
export function sip(cup,player){
 if(!cup?.full||cup.owner!==player||player.hp<=0||player.hp>=player.maxHP)return 0
 const hp=Math.min(serving,player.maxHP-player.hp)
 player.hp+=hp
 setFull(cup,false)
 return hp
}
export function reachableCup(items,actor,selectable,clear){
 let distance=1.52,cup=null
 for(const it of items){
  if(it.kind!=='coffee'||!it.full||!selectable(it)||it.b)continue
  const v=it.node.position,d=Math.hypot(v.x-actor.pos.x,v.z-actor.pos.z)
  if(d>distance||!clear(actor.pos,v))continue
  distance=d;cup=it
 }
 return cup
}
export function swallow(ctx){
 if(!ctx||ctx.state!=='running')return
 // Two short resonant air pockets followed by a low, damped gulp.
 const now=ctx.currentTime
 for(const [delay,low,high,g] of [[0,432,615,.037],[.056,319,441,.048],[.132,185,255,.049]]){
  const osc=ctx.createOscillator(),vol=ctx.createGain(),at=now+delay
  osc.type='sine'
  osc.frequency.setValueAtTime(low,at);osc.frequency.exponentialRampToValueAtTime(high,at+.067)
  vol.gain.setValueAtTime(0,at);vol.gain.linearRampToValueAtTime(g,at+.009)
  vol.gain.exponentialRampToValueAtTime(.0001,at+.091)
  osc.connect(vol);vol.connect(ctx.destination)
  osc.onended=()=>{osc.disconnect();vol.disconnect()}
  osc.start(at);osc.stop(at+.1)
 }
}

// The three carried servings belong to a run, not to a room's props.
// Charge a serving only once the rim reaches the player's mouth.
export function coffeeReserve(){
 let issued=false,remaining=0
 function issue(){
  if(issued)return false
  issued=true;remaining=3;return true
 }
 function gain(p){
  if(!remaining||p.hp<=0)return 0
  return Math.max(0,Math.floor(p.maxHP*.8)-p.hp)
 }
 function drink(p){
  const hp=gain(p)
  if(hp){p.hp+=hp;remaining--}
  return hp
 }
 return {issue,gain,drink,get issued(){return issued},get count(){return remaining}}
}
