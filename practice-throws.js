import {Group} from 'three'
import {batThrow} from './bat-throw.js'
import {createTool} from './melee-weapons.js'
import {equipClub,restClub,unequipClub} from './golf.js'
import {practiceProp} from './practice-prop.js'
import {thud} from './impulse.js'

const {abs,atan2,cos,sin}=Math
const inside=({x,y,z})=>abs(x)<6.36&&z> -3.55&&z<8.72&&y<3.12

// Use the same forward projection as the office, with a little more room
// for a beginner to line up the over-the-shoulder view. Never pull a throw
// toward a coach at the player's side or behind them.
function aligned(p,coach,heading,pitch){
 const x=coach.pos.x-p.pos.x,z=coach.pos.z-p.pos.z
 const dx=sin(heading),dz=cos(heading),d=x*dx+z*dz
 return pitch>-.29&&pitch<.55&&d>.36&&abs(x*dz-z*dx)<.49+d*.15
}

export function practiceThrows({p,coach,state,scene,audio,monitorModel,hit,miss}){
 const rack=new Group(),bat=createTool('baseball')
 scene.add(rack)
 let landed=false
 const flight=batThrow({p,scene:rack,npcs:[coach],tables:{desks:[]},
  floors:{clip:()=>1,glassAt:()=>null},clear:(_,point)=>inside(point),free:()=>true,
  rack:{drop(){bat.removeFromParent()}},
  release:()=>thud(audio,'swish',1),
  hit:(_,item)=>{landed=true;hit('bat',item)},
  land:()=>{thud(audio,'wood',.52);if(!landed)miss('bat')}})
 const screen=practiceProp({p,coach,state,scene,audio,monitorModel,inside,
  hit:item=>hit('monitor',item),miss:()=>miss('monitor')})

 function place(kind,spot){
  if(kind==='bat')restClub(bat,rack,spot.x,spot.z)
  else screen.show(spot)
 }
 function pick(kind){
  if(p.club||state.holding||state.throwTime||p.swing)return false
  if(kind==='monitor')return screen.pick()
  if(bat.parent!==rack)return false
  equipClub(bat,p)
  return true
 }
 function toss(kind,heading,pitch=.16){
  const assist=aligned(p,coach,heading,pitch)
  const angle=assist?atan2(coach.pos.x-p.pos.x,coach.pos.z-p.pos.z):heading
  if(kind==='monitor')return screen.toss(angle,pitch,assist)
  if(p.club!==bat)return false
  landed=false
  return flight.start(0,angle,pitch)
 }
 function step(dt){
  if(!state.holding&&!state.throwTime)flight.recover(p)
  flight.step(dt)
  screen.step(dt)
 }
 function dispose(){
  flight.reset()
  if(p.club===bat)unequipClub(bat,rack)
  rack.removeFromParent()
  bat.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
  screen.dispose()
 }
 return {place,pick,toss,wind:flight.wind,step,dispose}
}
