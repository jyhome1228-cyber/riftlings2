// One quiet traffic bed for the whole building. Shape filtered tyre noise,
// wind and two passing engines once, never on a window impact or a render tick.
function traffic(ctx){
 const rate=16000,n=rate*13
 const buffer=ctx.createBuffer(1,n,rate),data=buffer.getChannelData(0)
 let seed=2254,rumble=0,road=0,air=0,phase=0
 for(let i=0;i<n;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const noise=seed/2147483648-1
  rumble+=.038*(noise-rumble)
  road+=.19*(noise-road)
  air+=.65*(noise-air)
  const t=i/rate,car=t<6?(t-2.79)*1.38:(t-9.58)*.85
  const pass=1/(1+car*car),gust=1-Math.abs(i*2/n-1)
  phase+=Math.PI*2/rate*(t<6?108:78)*(1-.088*car*Math.sqrt(pass))
  const tyre=(road-rumble)*.47+(air-road)*(.14+.44*pass)
  const motor=pass*(.085*Math.sin(phase)+.034*Math.sin(phase*2))
  data[i]=(rumble*.72+tyre*(.59+.17*gust+.54*pass)+motor)*Math.min(1,i/320,(n-1-i)/320)
 }
 return buffer
}

function ramp(param,target,now,delay){
 param.cancelScheduledValues(now)
 param.setTargetAtTime(target,now,delay)
}

export function streetScore(){
 let master,music,street,filter,pan,duck,loading=false,enabled=true
 let exposure=0,bearing=0,failures=0,retryAt=0
 function sync(){
  if(master)ramp(master.gain,enabled&&!document.hidden?1:0,master.context.currentTime,.05)
 }
 function start(ctx){
  if(loading||!ctx?.decodeAudioData||ctx.state==='closed'||ctx.currentTime<retryAt||typeof location==='undefined')return
  if(!master){
   master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
   // Keep impact ducking on a separate stage. Turning during a hit must
   // never cancel its release or restore the old, sealed-room music level.
   duck=ctx.createGain();duck.connect(master)
   music=ctx.createGain();music.gain.value=0;music.connect(duck)
   street=ctx.createGain();street.gain.value=.012
   filter=ctx.createBiquadFilter()
   filter.type='lowpass';filter.Q.value=-3;filter.frequency.value=640
   pan=ctx.createStereoPanner?.()
   const city=ctx.createBufferSource()
   city.buffer=traffic(ctx);city.loop=true
   city.connect(filter);filter.connect(street)
   if(pan){street.connect(pan);pan.connect(duck)}else street.connect(duck)
   city.start()
   document.addEventListener('visibilitychange',sync)
   sync()
  }
  loading=true
  fetch(new URL('seoul.mp3',location.href)).then(r=>{
   if(!r.ok)throw new Error('music')
   return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   const loop=ctx.createBufferSource()
   loop.buffer=buffer;loop.loop=true
   loop.connect(music)
   music.gain.value=0
   ramp(music.gain,.245+.29*exposure,ctx.currentTime,.16)
   loop.start()
  }).catch(()=>{
   loading=false
   // Each pointer and keyboard input also tries to unlock audio. Allow
   // one immediate retry, then keep a missing file off the combat path.
   if(++failures>1)retryAt=ctx.currentTime+Math.min(30,2**Math.min(5,failures-1))
  })
 }

 // All exterior bays are flat children of room, hall or lobby. Only the
 // lobby carries an offset. Use actual bay centres, including side windows;
 // door leaves, cracked-but-intact panes and elevator interiors stay sealed.
 function update(panes,pos,yaw,floor,enclosed,outdoors){
  if(!master)return
  let weight=0,x=0,z=0,nearest=0
  if(!enclosed&&!outdoors)for(let i=0;i<panes.length;i++){
   const w=panes[i]
   if(!w.broken||!w.exterior||w.door)continue
   const a=w.anchor.position,offset=w.anchor.parent.position
   const worldZ=a.z+offset.z
   if((floor===1)!==(worldZ< -30))continue
   const dx=a.x+offset.x-pos.x,dz=worldZ-pos.z,d2=dx*dx+dz*dz
   if(d2>=196)continue
   const proximity=(1-d2/196)/(1+d2/18)
   const direction=proximity/Math.sqrt(.5+d2)
   weight+=proximity
   x+=dx*direction;z+=dz*direction
   nearest=Math.max(nearest,proximity)
  }
  // Adjacent openings broaden the source rather than summing full-volume
  // loops. A near opening delivers about +6 dB of music and clears the air.
  const amount=enclosed?0:outdoors?1:Math.min(1,nearest+.15*(weight-nearest))
  const side=weight?.76*amount*(x*Math.cos(yaw)+z*Math.sin(yaw))/weight:0
  const now=master.context.currentTime
  if(Math.abs(amount-exposure)>.009||!amount&&exposure){
   const delay=amount>exposure?.085:.23
   exposure=amount
   ramp(music.gain,.245+.29*amount,now,delay)
   ramp(street.gain,.012+.175*amount,now,delay)
   ramp(filter.frequency,640+6100*amount,now,delay)
  }
  if(pan&&(Math.abs(side-bearing)>.018||!side&&bearing)){
   bearing=side
   ramp(pan.pan,side,now,.08)
  }
 }
 return {start,update,mute(on){enabled=!on;sync()},dip(){
  if(!master||!enabled||document.hidden)return
  const t=master.context.currentTime
  ramp(duck.gain,.327,t,.012)
  duck.gain.setTargetAtTime(1,t+.15,.14)
 }}
}
