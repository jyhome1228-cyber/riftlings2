// Start on the first user gesture. Decode outside the animation loop.
export function streetScore(){
 let bus,loading=false,enabled=true
 const level=.245
 function volume(v,delay=.06){
  if(!bus)return
  const t=bus.context.currentTime
  bus.gain.cancelScheduledValues(t)
  bus.gain.setTargetAtTime(v,t,delay)
 }
 function start(ctx){
  if(loading||!ctx?.decodeAudioData||typeof location==='undefined')return
  loading=true
  fetch(new URL('seoul.mp3',location.href)).then(r=>{
   if(!r.ok)throw new Error('music')
   return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   const loop=ctx.createBufferSource()
   loop.buffer=buffer;loop.loop=true
   bus=ctx.createGain();bus.gain.value=0
   loop.connect(bus);bus.connect(ctx.destination);loop.start()
   const sync=()=>volume(enabled&&!document.hidden?level:0,.16)
   document.addEventListener('visibilitychange',sync)
   sync()
  }).catch(()=>{loading=false})
 }
 return {start,mute(on){enabled=!on;volume(enabled?level:0)},dip(){
  if(!bus||!enabled||document.hidden)return
  volume(.08,.012);bus.gain.setTargetAtTime(level,bus.context.currentTime+.15,.14)
 }}
}
