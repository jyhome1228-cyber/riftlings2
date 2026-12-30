// Accumulate only active fighting time at reception. A quiet arrival, a fight
// behind the lift and distant shots from the street cannot start the breach.
export function receptionAlarm(){
 let pressure=0,until=-Infinity,called=false
 function engage(now){until=now+2.8}
 function advance(dt,now,pos,fighting){
  if(called)return false
  const near=pos.z< -28&&pos.z> -40.6&&Math.abs(pos.x)<6.1
  if(near&&(fighting||now<until))pressure+=dt
  else pressure=Math.max(0,pressure-dt*1.5)
  if(pressure<1.82)return false
  called=true
  return true
 }
 function leave(){pressure=0;until=-Infinity}
 return {advance,engage,leave,get called(){return called}}
}

// A short, one-shot rumble on approach, followed by a low impact and
// scattering high, brittle impacts. Time is local to the game's AudioContext.
export function breachSound(ctx,impact){
 if(!ctx||ctx.state!=='running')return
 const rate=ctx.sampleRate
 const sound=ctx.createBuffer(1,Math.floor(rate*(impact?1.32:.66)),rate)
 const v=sound.getChannelData(0)
 let low=0,crush=0,phase=0,ring=0,chips=0,previous=0
 for(let i=0;i<v.length;i++){
  const t=i/rate,n=2*Math.random()-1
  low+=(n-low)*.043
  crush+=(low-crush)*.025
  if(!impact){
   phase+=(41+58*t)*6.283185/rate
   const track=.6+.4*Math.sin(phase*.38)
   v[i]=Math.tanh((Math.sin(phase)*.29+low*.75+crush*1.6)*track)*t*Math.min(1,(.66-t)*11)
  }else{
   phase+=(37+110*Math.exp(-26*t))*6.283185/rate
   if(Math.random()<.0014){ring=1800+4400*Math.random();chips=.2}
   chips*=1-86/rate
   const scatter=chips*Math.sin(t*6.283185*ring)
   const boom=.78*Math.sin(phase)+crush*5.4
   const snap=(n-previous)*.19+low
   v[i]=Math.tanh(boom*Math.exp(-4.2*t)+snap*Math.exp(-19*t)+
      (scatter+.11*n)*Math.exp(-2.6*t)+.25*Math.sin(phase*3.41)*Math.exp(-8*t))*.82
   previous=n
  }
 }
 const src=ctx.createBufferSource()
 src.buffer=sound;src.connect(ctx.destination)
 src.onended=()=>src.disconnect()
 src.start()
}
