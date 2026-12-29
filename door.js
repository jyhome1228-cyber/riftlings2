import {pane} from './glass.js'
import * as T from 'three'

// Coordinates along the track (u) and perpendicular to it (v). The two
// collision boxes follow the same smooth stroke as the visible panels.
export function slidingPair({parent,mesh,batch,x,z,angle=0,half=1.14,name,glass,etch,metal,chrome}){
 const cross=Math.abs(angle)>1
 const frame=new T.Group()
 frame.position.set(x,0,z)
 frame.rotation.y=angle
 parent.add(frame)
 const track=(...args)=>mesh(frame,...args)
 const duration=.78
 const halves=[]
 const opening=half+.035
 const rubber=0x12191d
 for(const side of [-1,1]){
  const u=side*(half+.038)
  track(metal,u,1.372,.012,.075,2.744,.18)
  track(chrome,u-side*.04,1.372,.08,.006,2.74,.025)
  track(rubber,0,.008,side*.038,half*2,.016,.014)
  const panel=new T.Group()
  frame.add(panel)
  const part=(...args)=>mesh(panel,...args)
  const grip=-side*(half/2-.11)
  for(const dir of [-1,1]){
   const edge=dir*(half/2-.024)
   part(metal,edge,1.346,0,.048,2.68,.063)
   part(rubber,edge-dir*.026,1.36,0,.007,2.54,.026)
   // Satin steel D pull on both faces with standoffs and rosettes.
   part(chrome,grip,1.13,.111*dir,.033,.709,.033,new T.CylinderGeometry(.5,.5,1,12))
   for(const h of [.85,1.41]){
    part(metal,grip-side*.041,h,.014*dir,.095,.043,.012)
    part(chrome,grip,h,.061*dir,.024,.102,.024,new T.CylinderGeometry(.5,.5,1,10)).rotation.x=Math.PI/2
    part(metal,grip,h,.012*dir,.054,.018,.054,new T.CylinderGeometry(.5,.5,1,12)).rotation.x=Math.PI/2
   }
  }
  part(metal,0,.067,0,half,.105,.069)
  part(chrome,0,.047,.036,half-.035,.042,.004)
  part(metal,0,2.653,0,half,.091,.064)
  part(rubber,-side*(half*.5-.005),1.36,0,.014,2.69,.072)
  batch(panel)
  const rect=cross?[x,z,.06,half/2,2.69]:[x,z,half/2,.06,2.69]
  const glassPane=pane({parent:panel,material:glass,etch,y:1.347,width:half-.095,height:2.546,
    rect,door:true,axis:cross?'z':'x'})
  const stiles=[-1,1].map(()=>cross?[x,z,.06,.024,2.69]:[x,z,.024,.06,2.69])
  halves.push({panel,side,rect,glassPane,stiles})
 }
 track(metal,0,2.755,0,half*4.1,.151,.22)
 track(rubber,0,2.704,.115,half*4.1,.01,.01)
 track(chrome,0,.003,0,half*2,.006,.159)
 batch(frame)
 let phase=0,goal=0
 function local(p){
  return cross?[p.z-z,p.x-x]:[p.x-x,p.z-z]
 }
 function near(p){
  const [u,v]=local(p)
  return Math.abs(u)<half+.27 && Math.abs(v)<1.68
 }
 function obstructed(p){
  const [u,v]=local(p)
  return Math.abs(v)<.41&&Math.abs(u)<half+.18
 }
 function draw(){
  const gap=opening*T.MathUtils.smootherstep(phase,0,1)
  for(const {panel,side,rect,stiles,glassPane} of halves){
   const u=side*(half/2+gap)
   panel.position.x=u
   if(!cross)glassPane.recessed=gap>=half-.04
   if(cross)rect[1]=z-u*Math.sign(angle)
   else rect[0]=x+u
   for(let i=0;i<2;i++)stiles[i][cross?1:0]=rect[cross?1:0]+(i?1:-1)*(half/2-.024)
  }
 }
 draw()
 return {
  name,near,obstructed,x,z,cross,
  snapshot(){return {phase,goal}},
  restore(state){phase=state?.phase??0;goal=state?.goal??0;draw()},
  separates(a,b){
   const [u,v]=local(a),[,other]=local(b)
   return Math.abs(u)<half+.38&&Math.abs(v)<1.36&&v*other<=0
  },
  get closing(){return !goal&&phase>0},
  rectangles:halves.map(h=>h.rect),
  stiles:halves.flatMap(h=>h.stiles),panes:halves.map(h=>h.glassPane),
  get damaged(){return halves.some(h=>h.glassPane.broken)},
  get label(){return goal?'문 닫기':'문 열기'},
  get moving(){return phase!==goal},
  get open(){return phase===1},
  toggle(p,sound){
   if((goal||this.damaged)&&obstructed(p))return false
   goal=1-goal
   sound?.(goal?'open':'close')
   return true
  },
  update(dt,p,sound){
   if(phase===goal)return
   if(!goal&&obstructed(p))goal=1
   if(this.damaged&&obstructed(p))return
   phase=T.MathUtils.clamp(phase+(goal?dt:-dt)/duration,0,1)
   draw()
   if(phase===goal)sound?.(goal?'stop':'latch')
  }
 }
}

export function doorSound(audio,type){
 if(!audio||audio.state!=='running')return
 const sliding=type==='open'||type==='close',dt=sliding?.76:.137
 const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*dt),audio.sampleRate)
 const data=buf.getChannelData(0)
 let roll=0
 for(let i=0;i<data.length;i++){
  const t=i/audio.sampleRate,q=t/dt,noise=Math.random()-.5
  roll+=.14*(noise-roll)
  const bump=Math.exp(-t*41)
  data[i]=sliding?(.44*roll+.018*noise)*Math.sin(Math.PI*q)**1.25+noise*.095*bump:
   (.052*Math.sin(t*935)+roll*.45)*bump+(type==='latch'&&t>.058?.14*noise*Math.exp(-85*(t-.058)):0)
 }
 const source=audio.createBufferSource()
 source.buffer=buf;source.connect(audio.destination);source.start()
}
