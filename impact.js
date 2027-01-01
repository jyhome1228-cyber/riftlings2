// Deliberate hit stop starts on the contact pose. Never steer the camera or
// change attack range. Short taps release quickly, a clean finisher hangs.
const profiles={
 //        seconds, weight, body Hz, decay, snap, shaft
 graze:  [.018,.36,141,30,.46,0],
 guard:  [.018,.16,172,38,.44,0],
 hook:   [.046,.64,121,24,.91,0],
 cross:  [.054,.74,104,20,.96,0],
 upper:  [.062,.81, 79,17,.89,0],
 over:   [.066,.85, 92,19,1.09,0],
 direct: [.051,.72,133,23,1.16,0],
 knee:   [.06, .76, 90,18,.56,0],
 kick:   [.071,.86, 89,16,.95,0],
 spin:   [.081,.93, 78,14,1.02,0],
 dive:   [.104,1.0, 72,12,.99,0],
 sprintPunch:[.082,.86,83,17,1.19,0],
 dropkick:[.109,1,65,12,1.07,0],
 rushDesk:[.101,.97,59,13,.74,.06],
 rushGlass:[.086,.82,89,17,.99,.09],
 umbrella:[.052,.64,142,23,.98,.18],
 mop:    [.073,.81, 78,14,.43,.04],
 bat:    [.080,.93, 78,14,.96,.04],
 club:   [.078,.91, 86,15,.86,.31],
 slap:   [.089,.97,95,15,1.28,0],
 book:   [.063,.77,116,22,1.11,.1],
 palm:   [.050,.58,152,28,1.20,0],
 desk:   [.059,.70, 82,15,.82,.04],
 crash:  [.066,.93, 68,14,.68,.09],
 wall:   [.075,.96, 62,13,1.07,.02],
 glass:  [.048,.76, 97,19,.94,.14],
 chair:  [.068,.84, 77,16,.71,.19],
 seatHit:[.086,.98, 65,13,.76,.12],
 screenHit:[.076,.89,87,16,1.12,.03],
 floor:  [.087,1,66,12,.62,0],
 slam:   [.087,.98, 72,13,.97,.34],
 throw:  [.045,.54,140,31,.62,0],
 roll:   [.032,.41, 89,20,.19,0]
}
function kindOf(type,options){
 if(options.blocked)return 'guard'
 if(options.graze)return 'graze'
 if(type==='오른훅'||type==='왼훅'){
  if(options.style==='어퍼컷')return 'upper'
  if(options.style==='오버핸드')return 'over'
  if(options.style==='스트레이트')return 'direct'
 }
 switch(type){
  case '내동댕이':return 'floor'
  case '뒤통수': return options.hardSlap?'slap':'palm'
  case '책치기': return 'book'
  case '책상': return options.collision?'crash':'desk'
  case '벽': return 'wall'
  case '유리': return 'glass'
  case '의자': return 'chair'
  case '왼훅': return 'cross'
  case '니킥': return 'knee'
  case '발차기': return options.dive?'dive':'kick'
  case '날아차기': return options.dive?'dive':'spin'
  case '되돌려차기': case '뒤돌려차기': return 'spin'
  case '골프채': return ['umbrella','mop','bat'].includes(options.tool)?options.tool:options.style==='overhead'?'slam':'club'
  case '던지기':
   if(options.projectile==='chair')return 'seatHit'
   if(options.projectile==='monitor')return 'screenHit'
   return options.bulky?'kick':'throw'
  case '구르기': return 'roll'
  default:return 'hook'
 }
}

const rate=24000, tau=2*Math.PI
// Each one-shot is baked once per context. The contact crack leads a
// descending body resonance and the delayed rustle of clothes. Club strikes
// add two inharmonic modes of the metal shaft. No samples or oscillator nodes.
function bake(ctx,kind){
 const [,,pitch,decay,snap,ring]=profiles[kind]
 const solid=kind!=='guard'&&kind!=='roll'
 const straight=kind==='sprintPunch',boots=kind==='dropkick'
 const glazing=kind==='glass'||kind==='rushGlass'
 const hand=straight||kind==='slap'||['hook','cross','upper','over','direct'].includes(kind)
 const leg=boots||['kick','knee','spin','dive'].includes(kind),crash=kind==='crash'||kind==='rushDesk'
 const body=kind==='floor',deep=kind==='upper'||kind==='over'
 const slapTime=kind==='direct'?.002:deep?.008:.005
 const n=crash||body||kind==='wall'||glazing?10080:6864,buffer=ctx.createBuffer(2,n,rate)
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
 let seed=pitch*307,phase=0,low=0,mid=0,previous=0
 let crack=1,envelope=1,sweep=1,buzz=1
 const dc=Math.exp(-138/rate),de=Math.exp(-decay/rate)
 const ds=Math.exp(-49/rate),db=Math.exp(-29/rate)
 for(let i=0;i<n;i++){
  const t=i/rate
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const noise=seed/2147483648-1
  low+=.067*(noise-low)
  mid+=.43*(noise-mid)
  const attack=((noise-previous)*.39+mid*.73)*snap*crack
  const shell=(Math.sin(phase)+.32*Math.sin(2.26*phase+.15)+.15*Math.sin(3.81*phase))*envelope
  const cloth=low*(.54+1.6*Math.max(0,1-Math.abs(t-.036)*33))*envelope
  const metallic=ring?ring*buzz*(Math.sin(tau*926*t)+.61*Math.sin(tau*2174*t)):0
  // Keep the initial edge crisp even on a phone speaker. Leave headroom
  // for nearby reactions and the sound of glass.
  // A short, delayed mid-bass knock keeps the attack audible on small
  // speakers. Bake it into the same buffer to avoid extra voices in crowds.
  const u=Math.max(0,t-.012)
  const knock=solid?(1-Math.exp(-350*u))*Math.exp(-27*u)*
   (.44*Math.sin(tau*(70+pitch*.32)*u)+.24*Math.sin(tau*(165+pitch*.5)*u)):0
  // The high, dry glove slap leads the chest thump and a softer jacket tail.
  const v=Math.max(0,t-(body?.042:.021))
  const tail=solid?(1-Math.exp(-390*v))*Math.exp(-(body?17:33)*v)*
   ((body?.78:deep?.6:.33)*Math.sin(tau*(body?58:deep?87:113)*v)+low*.86):0
  // A very short, brighter seam ahead of the jacket crumple separates
  // individual punches even when two voices overlap on a phone.
  const slap=hand?((mid-low)*1.55+.34*Math.sin(tau*(330+pitch)*t))*
   Math.exp(-130*Math.abs(t-slapTime)):0
  // The fist and heel have separate attack bands. Follow the dry edge
  // with a short chest resonance in the range of a small phone speaker.
  let material=0
  if(hand||leg){
   const delay=leg?.014:deep?.011:.007
   const edge=Math.max(0,1-Math.abs(t-delay)/(leg?.013:.007))
   material=(mid-low)*(leg?1.36:1.81)*edge
   if(t>delay&&t<.15){
    const dt=t-delay
    material+=(1-dt/(.15-delay))**3*(leg?.63:.38)*
     (Math.sin(tau*dt*(154+pitch*.78-189*dt))+.78*low)
   }
   if(straight||boots){
    // The glove snaps against cloth. The second sole follows the first
    // with a low, broader note. Share a single voice and leave room for
    // the desk or window transient a fraction of a second later.
    const delay=boots?.024:.012,d=Math.max(0,t-delay)
    const pad=Math.exp(-140*Math.abs(t-delay))
    material+=(mid-low)*pad*(boots?1.3:.86)+
     Math.exp(-(boots?21:28)*d)*(1-Math.exp(-470*d))*
      (.67*Math.sin(tau*(boots?87:143)*d)+.49*Math.sin(tau*(boots?158:218)*d)+low)
   }
  }else if(kind==='club'||kind==='slam'||kind==='bat'||kind==='mop'){
   // A hollow wooden knock, a damped cloth slap, or a high metallic
   // strike. The deeper chest resonance follows the leading edge.
   const bat=kind==='bat',mop=kind==='mop'
   const delay=mop?.034:bat?.019:.013
   const resonant=bat?367:mop?179:1397
   const attack=(mid-low)*(mop?.79:1.38)+Math.sin(tau*resonant*t)*(mop?.37:.61)
   const thump=Math.max(0,t-delay)
   material=attack*Math.exp(-(mop?31:bat?59:39)*t)
   if(thump>0)material+=(1-Math.exp(-410*thump))*Math.exp(-23*thump)*
    (.75*Math.sin(tau*(bat?146:114)*thump)+(mop?1.4:.71)*low)
  }else if(kind==='seatHit'||kind==='screenHit'){
   // The seat lands flat, then the loose casters chatter. The screen
   // has a short plastic crack followed by the duller stand contact.
   const seat=kind==='seatHit',delay=seat?.018:.031
   const rattle=Math.exp(-167*Math.abs(t-(seat?.044:.014)))+
    .56*Math.exp(-141*Math.abs(t-(seat?.079:.037)))+
    (seat?.39*Math.exp(-113*Math.abs(t-.115)):0)
   const d=Math.max(0,t-delay)
   material=(.74*Math.sin(tau*(seat?178:419)*t)+.84*(mid-low))*Math.exp(-(seat?33:66)*t)+
    rattle*(seat?.37*Math.sin(tau*762*t)+.81*mid:1.12*(noise-mid))+
    (1-Math.exp(-320*d))*Math.exp(-21*d)*(.82*Math.sin(tau*(seat?123:163)*d)+.64*low)
  }else if(body){
   // Shoulder, then jacket and heels. The low thump has a narrow middle
   // band so the two contacts also separate on a phone speaker.
   const slap=Math.exp(-96*Math.abs(t-.036))
   const heels=Math.exp(-59*Math.abs(t-.123))+.53*Math.exp(-74*Math.abs(t-.181))
   material=.64*slap*(mid-low)+.63*Math.sin(tau*139*t)*Math.exp(-12*t)+
    heels*(.54*Math.sin(tau*83*t)+.84*low)
  }else if(kind==='wall'){
   // Flat slap followed by the lower resonance of the partition.
   material=.97*(mid-low)*Math.exp(-96*Math.abs(t-.012))+
    (1-Math.exp(-260*v))*Math.exp(-12*v)*
    (.71*Math.sin(tau*133*v)+.47*Math.sin(tau*246*v)+1.14*low)
  }else if(glazing){
   // The frame rattles briefly before the loose shards land.
   const fracture=Math.max(0,1-Math.abs(t-.028)*68)+.57*Math.max(0,1-Math.abs(t-.068)*91)
   material=(noise-mid)*1.54*fracture+Math.exp(-13*u)*(1-Math.exp(-520*u))*
    (.26*Math.sin(tau*1523*u)+.17*Math.sin(tau*3437*u))
  }else if(crash){
   // A shoulder hits the hollow board. A dry wood split follows, then
   // loose objects bounce. This is a single voice, not a stack per prop.
   const split=Math.max(0,1-Math.abs(t-.034)*56)
   const clatter=Math.max(0,1-Math.abs(t-.096)*45)+
     .58*Math.max(0,1-Math.abs(t-.154)*51)+.35*Math.max(0,1-Math.abs(t-.237)*61)
   material=(.61*Math.sin(tau*192*t)+.39*Math.sin(tau*327*t))*buzz+
    split*(1.6*mid+.74*noise)+clatter*(.37*mid+1.19*low+.14*Math.sin(tau*478*t))
  }
  if(kind==='rushDesk'||kind==='rushGlass'){
   const ty=Math.max(0,t-.018)
   // The frame and broad panel take the load before the smaller pieces
   // bounce. Keep the late taps in the same stereo buffer as the crack.
   const scatter=Math.exp(-83*Math.abs(t-.068))+.76*Math.exp(-119*Math.abs(t-.128))+
    .48*Math.exp(-92*Math.abs(t-.216))+.25*Math.exp(-125*Math.abs(t-.273))
   material+=.55*(1-Math.exp(-490*ty))*Math.exp(-15*ty)*Math.sin(tau*(glazing?173:91)*ty)+
    scatter*(glazing?(.61*(noise-mid)+.19*Math.sin(tau*2533*t)):(1.04*low+.26*Math.sin(tau*334*t)))
  }
  const s=attack*(solid?1.36:1)+(solid?.84:.62)*shell+.52*cloth+metallic+knock+tail+slap+material
  left[i]=.63*Math.tanh(s)*Math.min(1,i/10,(n-1-i)/480)
  phase+=tau*pitch*(.65+1.25*sweep)/rate
  previous=noise;crack*=dc;envelope*=de;sweep*=ds;buzz*=db
 }
 // Work backwards to keep the two short wall reflections out of the dry tap.
 for(let i=n-1;i>=0;i--){
  const fade=Math.min(1,(n-1-i)/480)
  right[i]=left[i]+fade*(.15*(left[i-439]||0)-.08*(left[i-795]||0))
  left[i]+=fade*(.13*(left[i-302]||0)-.09*(left[i-982]||0))
 }
 return buffer
}

const banks=new WeakMap()
function play(ctx,kind,weight,received){
 if(!ctx||ctx.state!=='running')return
 let bank=banks.get(ctx)
 if(!bank){
  bank={buffers:new Map(),last:-Infinity,kind:'',variant:0}
  banks.set(ctx,bank)
 }
 const now=ctx.currentTime,simultaneous=now-bank.last<.024
 // A sweep can touch three bodies in the same tick. Do not stack three
 // identical transients at full gain or repeat the sound on subsequent frames.
 if(simultaneous&&bank.kind===kind)return
 if(!bank.buffers.has(kind))bank.buffers.set(kind,bake(ctx,kind))
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 source.buffer=bank.buffers.get(kind)
 bank.variant=(bank.variant+3)%7
 source.playbackRate.value=1.06-.11*weight+.014*(bank.variant-3)
 gain.gain.value=(.49+.47*weight)*(received?.84:1)*(simultaneous?.46:1)*(kind==='glass'||kind==='rushGlass'?.73:1)
 source.connect(gain);gain.connect(ctx.destination)
 source.onended=()=>{source.disconnect();gain.disconnect()}
 source.start()
 bank.last=now;bank.kind=kind
}

export function strikeFeedback(audio,type,options={}){
 const kind=kindOf(type,options)
 // Keep the familiar HUD cues while the run-up has its own transient.
 const rush=!options.blocked&&(options.rush==='sprintPunch'||options.rush==='dropkick')
 const sample=!rush?kind:kind==='crash'?'rushDesk':kind==='glass'?'rushGlass':
  options.rush==='sprintPunch'&&(kind==='direct'||kind==='hook'||kind==='cross')?'sprintPunch':
  options.rush==='dropkick'&&kind==='dive'?'dropkick':kind
 const [pause,force]=profiles[sample]
 const extra=options.blocked?0:(options.running?.08:0)+(options.finisher?.16:0)
 const weight=Math.min(1,force+extra)
 const stop=sample!==kind?pause:options.drive&&!options.blocked?
  (options.collision?(kind==='glass'?.082:.094):options.style==='overhead'?.096:kind==='bat'?.09:kind==='mop'?.077:.084):
  options.cast?(kind==='floor'?(options.finisher?.105:.082):kind==='glass'?.077:.092):
  kind==='dive'?pause:Math.min(.088,pause+extra*.075)
 play(audio,sample,weight,options.received)
 return {kind,weight,stop}
}
