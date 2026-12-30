import {MathUtils,Vector3} from 'three'
const {sin,cos,tan}=Math
// The camera knows about the controls and obstructions, never the opponent,
// striking hand, animation progress or impulse. Heading remains independent
// of where the character aims his hands, even very close to a wall.
export function frameShoulder(camera, player, yaw, pitch, seat, close, carZ, riding, gun, clip, cabinetClip, motion, heavy=false){
 const portrait=camera.aspect<.8
 const ordinary=!riding&&!gun&&!seat&&(carZ> -12.4||carZ< -17.4)&&motion
 const side=(riding?0:heavy?(portrait?.39:.57):MathUtils.lerp(portrait?.22:.4,portrait?.26:.587,seat))+(ordinary?motion.side*(portrait?.62:1):0)
 const anchor=player.clone().setY(1.31-.105*seat+(ordinary?motion.up:0))
 const shoulder=anchor.clone()
 shoulder.x+=cos(yaw)*side
 shoulder.z+=sin(yaw)*side
 anchor.lerp(shoulder,Math.min(clip(anchor,shoulder),cabinetClip(anchor,shoulder)))
 const back=new Vector3(-sin(yaw),0,cos(yaw))
 let range=MathUtils.lerp(3.1-close*(portrait?.64:.96),portrait?2.09:1.90,seat)
 if(ordinary)range+=motion.back
 if(carZ< -12.4&&carZ> -17.4){range=1.52;anchor.y=1.42}
 if(riding){
  anchor.y=1.63
  if(portrait)anchor.x*=.36
 }
 if(gun&&carZ< -16.7)anchor.y=1.42
 // The pendants hang below the ceiling. Shorten the boom before the
 // near plane reaches the underside, preserving the player's aiming angle.
 const elevation=riding?.01:pitch
 const slope=tan(elevation)
 const outside=player.z< -42&&player.z> -64.6
 const ceiling=outside?3.68:player.z<=-64.6?2.53:player.z< -7.4&&player.z> -23?2.32:2.74
 if(slope>.001)range=Math.min(range,(ceiling-anchor.y)/slope)
 if(slope<-.001)range=Math.min(range,(anchor.y-.24)/-slope)
 const eye=anchor.clone().addScaledVector(back,range)
 range*=Math.min(clip(anchor,eye),cabinetClip(anchor,eye))
 camera.position.copy(anchor)
 if(range<.72)camera.position.y=1.59
 else{
  camera.position.addScaledVector(back,range)
  const lift=.28*(1-MathUtils.smoothstep(range,.72,1.29))
  camera.position.y=MathUtils.clamp(anchor.y+lift+range*slope,.23,gun?2.03:ceiling)
 }
 camera.rotation.set(-elevation,-yaw,0,'YXZ')
 camera.updateMatrixWorld()
 return range
}
