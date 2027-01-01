import {MathUtils} from 'three'

// Travel in metres. Deceleration is integrated analytically before the
// collision sweep so frame rate never sets the distance of a kick.
// A cast has a flatter horizontal velocity curve than a kick. Its
// vertical motion is sampled by the skeleton from this same clock.
export const castTime=.42,slamTime=.23
const strength={'메치기':3.28,'내동댕이':.91,'구르기':.65,'뒤돌려차기':3.21,'골프채':2.58,'오른훅':.54,'왼훅':.92,'발차기':2.72,'날아차기':3.66,'되돌려차기':3.44,'니킥':1.54}
export function launch(actor,type,angle,bulk=false,blocked=false){
 const range=blocked?.07:type==='던지기'?(bulk?2.37:.92):(strength[type]||.55)
 const cast=!blocked&&(type==='메치기'||type==='내동댕이')
 const duration=cast?(type==='메치기'?castTime:slamTime):.15+Math.sqrt(range)*.198
 actor.flight={x:Math.sin(angle),z:Math.cos(angle),range,t:0,duration,angle,cast,crashed:false,kick:!blocked&&type.endsWith('차기')}
 actor.pushAngle=angle
 return actor.flight
}

// A horizontal blow carries the ribs and hips away together. A vertical
// blow spends most of its energy folding the knees in place. End both at
// the floor contact in tumblePose. This never alters the strike's damage.
export function swingImpulse(f,tool,stroke){
 f.tool=tool;f.stroke=stroke
 const bat=tool==='bat',mop=tool==='mop',down=stroke==='overhead'
 f.lift=down?0:(bat?.285:mop?.168:.237)*(stroke==='outward'?.9:1)
 f.range=down?(bat?1.54:mop?1.32:1.43):(bat?3.72:mop?3.08:3.44)*(stroke==='outward'?.95:1)
 f.duration=.407
 return f
}

// Use the projectile's incoming bearing from launch(), even if the thrower
// has since turned. The broad seat carries the centre of mass further while
// a lighter display loses more momentum as the casing comes apart.
export function propImpulse(f,kind){
 if(kind!=='chair'&&kind!=='monitor')return f
 const chair=kind==='chair'
 f.tool=kind;f.stroke='projectile'
 f.lift=chair?.225:.148
 f.range=chair?3.9:3.38
 f.drag=chair?.27:.39
 f.duration=.407
 return f
}

// Full run-ups use the same swept, drag-limited path as a heavy tool.
// Match the landing clock in tumblePose, including a knockout. A standing
// tap and the aerial jump variant keep their original impulse.
export function rushImpulse(f,kind){
 if(kind!=='sprintPunch'&&kind!=='dropkick')return f
 const boots=kind==='dropkick'
 f.rush=kind;f.tool=kind;f.stroke='rush'
 f.range=boots?4.12:3.32
 f.drag=boots?.21:.34
 f.duration=.407
 return f
}

// Keep normal combo spacing on open carpet. A table in the line of
// travel catches the next backward step. Never steer the victim to it.
export function staggerToDesk(f,edge){
 if(!edge)return
 f.range=Math.max(f.range,edge.distance+.47)
 f.duration=.25+.094*f.range
 f.stagger=true
}

// The collision absorbs most of the horizontal momentum. Shift the hips
// over the failing edge, then let friction on the fragments stop the slide.
export function spillOver(f,desk){
 const left=1-f.t/f.duration
 const remaining=f.range*left*(f.drag?1-f.drag+f.drag*left:left)
 f.deskImpact=desk
 f.range=f.tool?Math.min(1.48,.82+remaining*.52):f.cast?Math.min(1.34,.74+remaining*.44):Math.min(1.18,.58+remaining*.37)
 if(f.rush){
  // The desk absorbs the first part of the momentum. A blow near the
  // end of travel only slides the victim partway over the broken top.
  const boots=f.rush==='dropkick'
  f.range=Math.min(boots?1.64:1.38,.66+remaining*(boots?.46:.41))
 }
 // Let the desk finish collapsing (.39 s) before a KO skeleton is
 // handed to the physics solver inside the former tabletop collider.
 f.duration=(f.cast||f.tool)?.432:.37
 f.t=0
 f.carry=.57
}

// The office pathfinder keeps a wide aisle along the two side walls.
// Only launches with enough travel to cross that aisle can enter it.
export function allowWallTravel(f,pos){
 const lateral=Math.abs(f.x)
 if(pos.z<=-7.62||lateral<.33)return
 const start=pos.x*Math.sign(f.x)
 if(start+f.range*lateral<5.94)return
 f.wallTravel=true
 f.range=Math.max(f.range,(6.62-start)/lateral)
}

// Return the struck face's inward normal. Low furniture has its own
// breakage and fall physics. The two side walls are part of the room mesh.
export function wallContact(pos,dx,dz,stationary){
 const x=pos.x+dx,z=pos.z+dz,graze=.17*Math.hypot(dx,dz)
 if(z> -7.62&&Math.abs(x)>=6.60&&x*dx>0&&Math.abs(dx)>graze)return {nx:-Math.sign(x),nz:0}
 for(const [cx,cz,w,d,height] of stationary){
  if(!(height>=2||w===.5&&d===.5))continue
  if(Math.abs(x-cx)>w+.34||Math.abs(z-cz)>d+.34)continue
  const a=Math.abs(pos.x-cx)-w,b=Math.abs(pos.z-cz)-d
  if(a>b&&a>=.21&&Math.abs(dx)>graze&&(pos.x-cx)*dx<0)return {nx:Math.sign(pos.x-cx),nz:0}
  if(b>=a&&b>=.21&&Math.abs(dz)>graze&&(pos.z-cz)*dz<0)return {nx:0,nz:Math.sign(pos.z-cz)}
 }
}

// Keep a little speed along the face while reversing the normal
// component. The exterior sill keeps the body inside after a shatter.
export function rebound(f,surface,nx,nz){
 const glass=surface==='glass'
 const tangent=(f.z*nx-f.x*nz)*(glass?.45:.27)
 const speed=Math.hypot(1,tangent)
 f.nx=nx;f.nz=nz;f.surface=surface;f.crashed=true
 f.x=(nx-nz*tangent)/speed;f.z=(nz+nx*tangent)/speed
 f.range=glass?(f.tool?.79:f.cast?.74:.57):.89
 if(f.rush){
  const boots=f.rush==='dropkick'
  f.range=glass?(boots?.98:.83):(boots?1.09:.91)
 }
 f.duration=glass?.325:.37
 f.t=0;f.carry=.57
}

export function advanceFlight(o,dt,{move,glassAt,atSill,crash,land}){
 const f=o.flight
 if(!f)return
 const {x,z}=f
 const old=1-f.t/f.duration
 f.t=Math.min(f.duration,f.t+dt)
 const left=1-f.t/f.duration
 const airborne=(f.cast||f.tool)&&!f.deskImpact&&!f.surface
 const drag=f.drag??(f.tool?.37:.23)
 const distance=airborne?(old-left)*(1-drag+drag*(old+left)):old*old-left*left
 let remaining=f.stopped?0:f.range*distance,stalled=false
 // Sweep the torso, not the fists. Near a mullion a body can hit a pane
 // without being narrow enough to pass through the remaining frame.
 while(remaining>.000001){
  const ds=Math.min(.085,remaining)
  if(!f.crashed&&!f.deskImpact&&f.range>=.45){
   // The sill stops the feet before the window. Sweep the shoulder
   // perpendicular to the pane so oblique kicks don't break the next bay.
   const sill=(f.kick||airborne)&&atSill?.(o.pos,z)
   const hit=sill?glassAt(o.pos,0,Math.sign(z),.47+Math.abs(z)*ds,1.24,.085):
    glassAt(o.pos,x,z,.335+ds,1.24,.085)
   if(hit){
    if(sill){hit.dx=x;hit.dz=z}
    f.crashed=true
    if(crash(o,hit,f)){
     if(f.surface&&hit.pane.exterior)return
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
  // A desk impact starts a new trajectory at this exact contact. Do
  // not integrate the unused portion of the incoming impulse a second time.
  if(move(o,f.x*ds,f.z*ds)===true)return
  if(Math.hypot(o.pos.x-a,o.pos.z-b)<ds*.08){stalled=true;break}
  remaining-=ds
 }
 // A blocked lane arrests lateral movement but cannot move the floor
 // contact sound (or a KO hand-off) to the first frame of the fall.
 if(stalled&&(f.cast||f.tool)&&left>0){f.stopped=true;return}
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
   wood:[182,26,.45,.38,.22]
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
