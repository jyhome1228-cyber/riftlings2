import {Vector3,Quaternion,MathUtils} from 'three'

// The 3D wall plate and its interactive face share a single coordinate system.
// CSS coordinates are in design pixels; each one maps to 2 mm of the plate.
export const plate={x:1.435,y:1.56,z:-14.7,w:360,h:382,unit:.002}

// Four 60 px rows, the executive office spanning both columns.
export const keyCenter=n=>({x:n%2?52:220,y:300-Math.floor((n-1)/2)*60})

export function lensForPlate(width,height,fov,side,liftZ){
 const {x,y,z,w,h,unit}=plate
 const lens=height/(2*Math.tan(fov*Math.PI/360))
 const angle=MathUtils.smoothstep(width/height,.66,1.39)*.38+.045
 const sin=Math.sin(angle),cos=Math.cos(angle)
 // Budget for the near edge growing towards the viewer on wide phones.
 const usable=height*(height<500?.90:.84)
 const scale=Math.min(1.5,width*.84/w,usable/(h+usable*sin*w*.5/lens))
 const dist=Math.min(2.46,lens*unit/scale)
 const shift=Math.max(0,Math.min(width*.127*MathUtils.smoothstep(width/height,.72,1.12),(width-w*scale*(cos+width*sin*.5/lens))*.35,1.21*lens/dist))
 const offset=shift*dist/lens
 // Look towards the right-hand panel from either landing. The viewer sees
 // the lift door on the left; portrait layouts stay almost head-on.
 const eye=new Vector3(side*(x-dist*cos-offset*sin),y,z+liftZ+side*(dist*sin-offset*cos))
 const heading=angle-(side===1?Math.PI/2:-Math.PI/2)
 const turn=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),heading)
 // Project the thin screen on the in-world bezel instead of centring a
 // detached dialog on the viewport. Perspective applies to hit targets too.
 const s=lens*unit/dist
 const face='matrix3d('+[s*cos,0,0,-sin*unit/dist,0,s,0,0,0,0,1,0,shift,0,0,1].join(',')+')'
 return {eye,turn,face}
}

export function liftLens(camera,liftZ){
 let cached,oldWidth,oldHeight,oldSide,oldFov
 function dirty(side){
  return innerWidth!==oldWidth||innerHeight!==oldHeight||camera.fov!==oldFov||side!==oldSide
 }
 function apply(progress,side){
  if(dirty(side)){
   cached=lensForPlate(oldWidth=innerWidth,oldHeight=innerHeight,oldFov=camera.fov,oldSide=side,liftZ)
   document.getElementById('console').style.transform=cached.face
  }
  const mix=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?Number(progress===1):progress
  camera.position.lerp(cached.eye,mix)
  camera.quaternion.slerp(cached.turn,mix)
  camera.updateMatrixWorld()
 }
 return {apply,dirty}
}

// A short confirmation click and the longer arrival bell share one voice.
// They use the existing unlocked game audio context, never a second player.
export function liftChime(audio,type){
 if(audio?.state!=='running')return
 const arrive=type==='arrive',start=audio.currentTime,length=arrive?.54:.105
 const pitch=arrive?789:1146
 const tone=audio.createOscillator(),gain=audio.createGain()
 tone.frequency.setValueAtTime(pitch,start)
 tone.frequency.exponentialRampToValueAtTime(pitch*.976,start+length)
 gain.gain.setValueAtTime(.0001,start)
 gain.gain.exponentialRampToValueAtTime(arrive?.081:.052,start+.008)
 gain.gain.exponentialRampToValueAtTime(.0001,start+length)
 tone.connect(gain);gain.connect(audio.destination)
 tone.start(start);tone.stop(start+length)
 tone.onended=()=>{tone.disconnect();gain.disconnect()}
}
