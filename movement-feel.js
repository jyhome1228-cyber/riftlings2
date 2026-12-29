import {MathUtils} from 'three'
import {thud} from './impulse.js'

// Ground distance, not key presses, determines the rhythm. Translation only:
// the camera's aim never changes, including on a multi-hit or a fast turn.
export function movementFeel(){
 const view={back:0,side:0,up:0}
 let gait=0,run=0,armed=0,shock=0,side=0,last=-1,lastTime=-1
 function impact(weight,sideways=0){
  shock=Math.min(1,shock+weight)
  side=sideways
 }
 function sample(p,dt,time,audio,mutedMotion,ground){
  const w=p.footwork,phase=w?.phase||0
  const moving=p.moving&&ground&&!p.dodge&&!p.roll&&!p.swing&&!p.pocket
  const foot=phase<Math.PI?0:1
  if(moving&&last>=0&&foot!==last&&time-lastTime>.16){
   const hard=p.pos.z< -7.74
   thud(audio,hard?'heel':'pile',(p.sprinting?.25:.133)*(foot?.937:1))
   lastTime=time
  }
  last=moving?foot:-1
  gait=MathUtils.damp(gait,moving?w?.fast||0:0,17,dt)
  run=MathUtils.damp(run,moving&&p.sprinting?1:0,8,dt)
  armed=MathUtils.damp(armed,p.club&&!p.roll?1:0,13,dt)
  shock=Math.max(0,shock-dt*5.6)
  const scale=mutedMotion?0:1
  view.back=scale*(.225*run+.085*shock*shock)+.137*armed
  // One short lateral kick and a smaller return. Never change the
  // camera bearing or apply the recoil to the movement controls.
  const recoil=.039*side*shock*shock*Math.cos(7.6*(1-shock))
  view.side=.155*armed+scale*(.017*gait*Math.cos(phase-.29)+recoil)
  view.up=.077*armed+scale*(.015*gait*Math.cos(phase*2-.93)+.025*shock)
 }
 return {impact,sample,view}
}
