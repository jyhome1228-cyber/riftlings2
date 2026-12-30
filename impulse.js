import {MathUtils} from 'three'

// Travel in metres. Deceleration is integrated analytically before the
// collision sweep so frame rate never sets the distance of a kick.
const strength={'구르기':.65,'뒤돌려차기':3.21,'골프채':2.58,'오른훅':.54,'왼훅':.92,'발차기':2.72,'날아차기':3.66,'되돌려차기':3.44,'니킥':1.54,'사격':.12}
export function launch(actor,type,angle,bulk=false,blocked=false){
 const range=blocked?.07:type==='던지기'?(bulk?2.37:.92):(strength[type]||.55)
 const duration=.15+Math.sqrt(range)*.198
 actor.flight={x:Math.sin(angle),z:Math.cos(angle),range,t:0,duration,angle,crashed:false}
 actor.pushAngle=angle
 return actor.flight
}

export function advanceFlight(o,dt,{move,glassAt,crash,land}){
 const f=o.flight
 if(!f)return
 const {x,z}=f
 const old=1-f.t/f.duration
 f.t=Math.min(f.duration,f.t+dt)
 const left=1-f.t/f.duration
 let remaining=f.range*(old*old-left*left),stalled=false
 // Sweep the torso, not the fists. Near a mullion a body can hit a pane
 // without being narrow enough to pass through the remaining frame.
 while(remaining>.000001){
  const ds=Math.min(.085,remaining)
  if(!f.crashed&&f.range>=.45){
   const hit=glassAt(o.pos,x,z,.335+ds,1.24,.085)
   if(hit){
    f.crashed=true
    if(crash(o,hit,f)){
     f.range=Math.max(f.range*.84,1.1)
     if(!hit.pane.exterior){
      const cross=hit.pane.axis==='z',u=cross?'z':'x'
      const center=hit.pane.rect?.[cross?1:0]
      if(center!==undefined){
       const toward=MathUtils.clamp((center-o.pos[u])*1.75,-.58,.58)
       f[u]=.4*f[u]+toward
      }
     }
    }
   }
  }
  const a=o.pos.x,b=o.pos.z
  move(o,f.x*ds,f.z*ds)
  if(Math.hypot(o.pos.x-a,o.pos.z-b)<ds*.08){stalled=true;break}
  remaining-=ds
 }
 if(stalled||left<=0){
  o.flight=null
  land(o,f)
 }
}

// Small Web Audio transients are generated once. The glove, cloth, chest,
// glass contact and floor strikes have different time envelopes.
const banks=new WeakMap()
export function thud(audio,type,amount=1){
 if(!audio||audio.state!=='running')return
 if(!banks.has(audio))banks.set(audio,new Map())
 const cache=banks.get(audio)
 if(!cache.has(type)){
  const [hz,decay,noise,body,tail]=({
   pile:[89,41,.10,.415,.085],heel:[149,38,.448,.44,.18],
   tap:[158,28,.62,.28,.08],hook:[127,23,.83,.49,.18],
   leg:[89,17,.71,.65,.16],land:[65,13,.49,.58,.3],
   swish:[278,14,.04,.006,.4],metal:[348,27,.48,.4,.34],
   burst:[154,29,.99,.48,.31],heavyShot:[87,18,.92,.57,.49],
   shot:[109,15,.85,.49,.48],wood:[182,26,.45,.38,.22]
  })[type]||[110,22,.48,.49,.24]
  const rate=audio.sampleRate,length=type==='swish'?.19:.51
  const b=audio.createBuffer(1,Math.round(rate*length),rate)
  const data=b.getChannelData(0)
  let slow=0,prev=0,phase=0,air=0
  for(let i=0;i<data.length;i++){
   const t=i/rate,n=Math.random()*2-1
   slow+=.21*(n-slow)
   // Cloth accelerates into a short rush of air. End before the
   // actual impact tail, so a missed swing has no artificial thump.
   if(type==='swish'){
    const u=Math.min(1,t/.082),v=Math.max(0,1-(t-.082)/.108)
    air+=(.038+.08*u)*(n-air)
    data[i]=Math.tanh(1.52*air+.35*(slow-air))*u*u*Math.min(1,v*v)
    continue
   }
   phase+=6.283185*hz*(.54+.64*Math.exp(-29*t))/rate
   const rasp=(n-prev)*noise*.46*Math.exp(-t*95)
   // Jacket catches first. Hips and shoulders settle against the floor
   // on separate beats so a landing does not sound like another punch.
   if(type==='land'){
    const contact=Math.max(0,t-.069)
    const slap=t>.069?Math.sin(390*contact)*Math.exp(-23*contact)+.44*slow*Math.exp(-13*contact):0
    data[i]=Math.tanh(.64*Math.sin(phase)*Math.exp(-18*t)+.38*slap+rasp+slow*.49*Math.exp(-10*t))
    prev=n;continue
   }
   const a=rasp+
    body*(Math.sin(phase)+.32*Math.sin(phase*1.67))*Math.exp(-t*decay)+
    tail*slow*(Math.exp(-t*11)+1.6*Math.exp(-Math.abs(t-.045)*72))
   data[i]=Math.tanh(a)*.84;prev=n
  }
  cache.set(type,b)
 }
 const src=audio.createBufferSource(),g=audio.createGain()
 src.buffer=cache.get(type);src.playbackRate.value=(type==='swish'&&amount<.7?1.14:.938)+.124*Math.random()
 g.gain.value=Math.min(1,amount);src.connect(g);g.connect(audio.destination)
 src.onended=()=>{src.disconnect();g.disconnect()}
 src.start()
}
