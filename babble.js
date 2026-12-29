// Original non-verbal office chatter. One buffer per utterance, no speech
// service, oscillator graph, external samples, timers or animation callbacks.
const rate=22050, tau=2*Math.PI
// Fundamental, vocal tract scale, syllable time, breath, pitch excursion.
const voices=new Map([
 ['1층 clean 문 여사님',[210,1.095,1.03,.076,1.16]],
 ['4층 clean 최 여사님',[224,1.10,.94,.066,1.36]],
 ['박 대리',[198,1.04,1.00,.045,.95]], ['김 부장',[149,.91,1.13,.066,.84]],
 ['이 사원',[262,1.19,.92,.059,1.23]], ['최 과장',[177,.99,.96,.032,.67]],
 ['한 대리',[231,1.09,1.03,.078,1.12]], ['정 차장',[163,.94,1.05,.041,1.09]],
 ['윤 사원',[246,1.16,.87,.04,1.34]], ['오 팀장',[211,1.01,.91,.031,.82]]
])
// Three moving resonances. Reduce the 21 Korean vowel combinations to
// mouth shapes, deliberately replacing real consonants with puffs and hums.
const mouth=[[795,1330,2560],[550,1870,2650],[595,1110,2560],
 [453,884,2490],[375,1030,2410],[437,1420,2440],[343,2100,2820]]
const shape=[0,1,0,1,2,1,2,1,3,0,1,1,3,4,2,1,6,4,5,5,6]
const clamp=x=>x<0?0:x>1?1:x
function randomFor(name){
 let seed=23791
 for(const c of name)seed=Math.imul(seed^c.codePointAt(0),16777619)
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

function render(ctx,name,line){
 const rng=randomFor(name),random=randomFor(name+line)
 const [base,scale,pace,air,swing]=voices.get(name)||
  [155+98*rng(),.91+.26*rng(),.9+.2*rng(),.035+.037*rng(),.78+.45*rng()]
 const syllables=[]
 let t=0
 for(const c of line){
  if(t>2.3||syllables.length>=25)break
  const n=c.charCodeAt(0)-0xac00
  if((n<0||n>11171)&&!/[0-9a-zㄱ-ㅎㅏ-ㅣ]/i.test(c)){
   const prev=syllables[syllables.length-1]
   if(prev)prev.pause=Math.max(prev.pause,/[!?.,:;…？！]/.test(c)?.097:.024)
   continue
  }
  const prev=syllables[syllables.length-1]
  if(prev)t+=prev.pause
  const korean=n>=0&&n<11172,initial=korean?Math.floor(n/588):n&15
  const vowel=korean?shape[Math.floor(n/28)%21]:Math.floor(random()*7)
  const coda=korean&&n%28!==0, soft=[2,5,6,11].includes(initial)
  const hiss=initial===9||initial===10||initial===18
  const length=pace*(.074+.029*random()+(coda?.013:0))
  syllables.push({at:Math.round(t*rate),length,vowel,coda,soft,hiss,pause:0})
  t+=length-.005
 }
 if(!syllables.length)return null
 const asking=/[?？]/.test(line),excited=/[!！]/.test(line)
 const samples=new Float32Array(Math.ceil((t+.098)*rate))
 let from=mouth[5],phase=0,noise=0,previousPitch=base
 for(let k=0;k<syllables.length;k++){
  const {at,length,vowel,coda,soft,hiss,pause}=syllables[k]
  const last=k===syllables.length-1,to=mouth[vowel]
  const count=Math.round(rate*(length+(last?.047:pause>.07?.019:0)))
  const accent=(!k||syllables[k-1].pause>0)?1.08:.94+.13*random()
  const pitch=base*(excited?1.09:1)*(1+swing*(.105*Math.sin(2.61*k+1.1)+.16*random()-.085-.08*k/syllables.length))
  const finish=last?(asking?.31:excited?-.2:-.17):pause>.05?.096:.085*(random()-.5)
  const attack=soft?.009:hiss?.023:.016
  const pcm=new Float32Array(count)
  let a=0,b=0,c=0,d=0,e=0,f=0,u=0,v=0,w=0,energy=0,peak=0
  // Parallel resonators, with mouth position updated every 32 samples.
  // The glottal flow derivative has a gentle opening and a quicker closure.
  const r1=.981,r2=.973,r3=.959
  let jitter=1,lag1=0,lag2=0
  for(let i=0;i<count;i++){
   const x=i/count,sec=i/rate
   if((i&31)===0){
    const blend=clamp(x*3.3),close=coda?clamp((x-.63)*2.3):0
    const freq=j=>(from[j]+(to[j]-from[j])*blend)*(1-.19*close)*scale
    u=2*r1*Math.cos(tau*freq(0)/rate)
    v=2*r2*Math.cos(tau*freq(1)/rate)
    w=2*r3*Math.cos(tau*freq(2)/rate)
   }
   const hz=previousPitch+(pitch-previousPitch)*clamp(x*3.5)
   phase+=hz*jitter*(1+(.082*swing)*4*x*(1-x)+finish*x*x)/rate
   if(phase>=1){phase--;jitter=.984+.032*random()}
   const pulse=phase<.44?.375*Math.sin(Math.PI*phase/.44):
    phase<.605?-Math.sin(Math.PI*(phase-.44)/.165):0
   const white=2*random()-1
   noise+=.47*(white-noise)
   const open=clamp(sec/attack)
   const puff=(hiss?.64:soft?.03:.24)*(1-open)
   const src=pulse*open+noise*(air+puff)
   // Compensate for the spectral rolloff of the glottal source.
   const breath=2*(src-.88*lag2)
   lag2=lag1;lag1=src
   const p=u*a-r1*r1*b+breath*(1-r1),q=v*c-r2*r2*d+breath*(1-r2),r=w*e-r3*r3*f+breath*(1-r3)
   b=a;a=p;d=c;c=q;f=e;e=r
   const env=clamp(sec/.006)*clamp((1-x)*4.4)*(1-.16*x)
   const sample=env*(p+1.15*q+.88*r+.11*src+.084*puff*(white-noise))
   energy+=sample*sample;peak=Math.max(peak,Math.abs(sample))
   pcm[i]=sample
  }
  const level=accent*Math.min(.40/(peak+.0001),.097/Math.sqrt(energy/count+.000001))
  for(let i=0;i<count;i++)samples[at+i]+=level*pcm[i]
  previousPitch=pitch*(1+finish)
  from=pause>.07?mouth[5]:to
 }
 // Quiet asymmetric early reflections keep the direct voice centered.
 const buffer=ctx.createBuffer(2,samples.length,rate)
 for(let side=0;side<2;side++){
  const out=buffer.getChannelData(side),delay=side?358:263
  for(let i=0;i<samples.length;i++)out[i]=samples[i]+
   (i>=delay?.075*samples[i-delay]:0)+(i>=713?.036*samples[i-713]:0)
 }
 return buffer
}

export function makeBabble(ctx){
 let active
 const cache=new Map()
 function stop(){
  if(!active)return
  const {src,volume}=active
  active=null
  if(ctx.state==='closed')return
  const now=ctx.currentTime
  volume.gain.setValueAtTime(volume.gain.value,now)
  volume.gain.linearRampToValueAtTime(0,now+.014)
  src.stop(now+.016)
 }
 function say(name,line,gain=1){
  stop()
  if(!ctx||ctx.state==='closed'||!line||!(gain>0))return 0
  name=String(name||'').trim().slice(0,48)
  line=String(line).trim().slice(0,128)
  const key=name+'\0'+line
  let buffer=cache.get(key)
  if(!buffer){
   buffer=render(ctx,name,line)
   if(!buffer)return 0
   if(cache.size>=5)cache.delete(cache.keys().next().value)
   cache.set(key,buffer)
  }
  const src=ctx.createBufferSource(),volume=ctx.createGain()
  src.buffer=buffer
  volume.gain.value=Math.min(1.5,gain)
  src.connect(volume);volume.connect(ctx.destination)
  src.onended=()=>{
   if(active?.src===src)active=null
   src.disconnect();volume.disconnect()
  }
  active={src,volume,buffer,since:ctx.currentTime}
  src.start()
  return buffer.duration
 }
 function envelope(){
  if(!active)return 0
  const data=active.buffer.getChannelData(0)
  const begin=Math.floor((ctx.currentTime-active.since)*rate)
  let sum=0
  for(let i=Math.max(0,begin);i<Math.min(begin+656,data.length);i+=4)sum+=data[i]*data[i]
  return Math.min(1,Math.sqrt(sum/164)*7.9)
 }
 return {say,stop,envelope}
}
