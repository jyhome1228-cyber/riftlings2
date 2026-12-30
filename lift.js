import * as T from 'three'
import {stampGrain} from './surface-relief.js'
import {plate,keyCenter} from './lift-view.js'

// Local coordinates of the two thresholds. Floor 1 opens towards the
// street, floors 2–7 towards the common office corridor. The car does not
// commit to a landing until the doors have closed and the number has settled.
export function elevator(){
 let floor=3,shown=3,target=3,origin=3
 let riding=false,choosing=false,inCab=false,armed=true
 let t=0,openingAt=0,gap=1,settle=0,side=1
 const pause=.12,readyAt=.34
 const doorTime=.62
 // Security travels in the car, while the player and their floor stay put.
 // The landing remains playable throughout the arrival and the encounter.
 let dispatch='',closing=0,ascent=0
 function summon(){
   if(dispatch||floor!==3||riding||inCab)return false
   dispatch='waiting'
   closing=ascent=0
   choosing=armed=false;settle=0
   shown=1
   return true
 }
 function approach(){
   if(dispatch!=='waiting')return false
   dispatch='ascending'
   return true
 }
 function release(){
   if(!dispatch)return false
   dispatch=''
   shown=floor;gap=1
   choosing=false;armed=true;settle=0
   return true
 }
 function service(dt,sound){
   if(closing<doorTime){
     if(!closing&&dt>0)sound?.('close')
     const span=Math.min(doorTime-closing,dt)
     closing+=span;dt-=span
     gap=1-T.MathUtils.smootherstep(closing,0,doorTime)
   }
   if(dispatch!=='ascending'||dt<=0)return
   const before=ascent
   ascent+=dt
   shown=ascent<.72?1:ascent<1.57?2:3
   if(before<1.57&&ascent>=1.57)sound?.('stop')
   if(before<1.97&&ascent>=1.97)sound?.('open')
   gap=T.MathUtils.smootherstep(ascent,1.97,1.97+doorTime)
   if(ascent>=1.97+doorTime)dispatch='landed'
 }
 function step(dt,x,z,sound,grounded=true){
   if(!riding){
     // The sill is at -13 on office floors and -16.4 in the lobby.
     // Crossing it with one foot, a quick peek or a jump is not boarding.
     const depth=floor===1?z+16.4:-13-z
     inCab=Math.abs(x)<1.36&&depth>=1.15&&depth<3.26
     if(dispatch){service(dt,sound);return}
     if(depth<-.06)armed=true
     if(!inCab||!grounded){choosing=false;settle=0}
     else if(armed){
       side=floor===1?-1:1
       settle=Math.min(readyAt,settle+dt)
       if(settle>=readyAt){choosing=true;armed=false}
     }
     return
   }
   if(t===0&&dt>0)sound?.('close')
   const before=t
   t+=dt
   gap=1-T.MathUtils.smootherstep(t,0,doorTime)+T.MathUtils.smootherstep(t,openingAt,openingAt+doorTime)
   const progress=T.MathUtils.clamp((t-doorTime)/(openingAt-doorTime-.18),0,1)
   shown=origin+Math.sign(target-origin)*Math.round(progress*Math.abs(target-origin))
   if(t>=openingAt-.18)floor=target
   if(before<openingAt-.18&&t>=openingAt-.18)sound?.('arrive')
   if(before<openingAt&&t>=openingAt)sound?.('open')
   if(t>=openingAt+doorTime){riding=false;armed=false;gap=1}
 }
 function choose(n){
   if(dispatch||!choosing||!inCab||riding||!Number.isInteger(n)||n<1||n>7||n===floor)return false
   origin=floor;target=n;choosing=false;riding=true;armed=false
   openingAt=doorTime+.53+.43*Math.abs(target-origin)
   t=settle=0
   return true
 }
 function request(){
   if(dispatch||!inCab||riding||armed)return false
   side=floor===1?-1:1
   armed=false;choosing=true;settle=readyAt
   return true
 }
 function dismiss(){choosing=false;armed=false;settle=0}
 return {step,choose,request,dismiss,summon,approach,release,
   get locked(){return !!dispatch},get waiting(){return dispatch==='waiting'},
   get ascending(){return dispatch==='ascending'},
   get floor(){return floor},get destination(){return target},
   get level(){return shown+'F'},get direction(){return dispatch==='ascending'?1:riding?Math.sign(target-origin):0},
   get riding(){return riding},get arrived(){return floor===1},
   get choosing(){return choosing},get inCab(){return inCab},
   get boarding(){return armed&&settle>0},
   get awaitingEntry(){return armed&&!dispatch&&!riding},
   get side(){return side},
   get focus(){return riding?1-T.MathUtils.smootherstep(t,.25,.82):T.MathUtils.smootherstep(settle,pause,readyAt)},
   get doorState(){return t<doorTime?'closing':t<openingAt-.18?'moving':'arriving'},
   gap(front){return front===(floor!==1)?gap:0}}
}

// Pre-bake the long reflections, abrasion and light falloff into the finishes.
// Only the shared floor indicator changes after the cabin has been batched.
export function dressLift({cab,hall,lobby,mesh,doors,steel,white,oak,departments}){
 const c=(...a)=>mesh(cab,...a), l=(...a)=>mesh(lobby,...a)
 const dark=0x19232b, trim=0x806f59, chrome=0xc4c5bf
 const lamp=new T.MeshBasicMaterial({color:0xfff1d4})
 let seed=923
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 function image(w,h,draw,lit=false){
   const cv=document.createElement('canvas');cv.width=w;cv.height=h
   draw(cv.getContext('2d',{willReadFrequently:true}),w,h)
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return lit?new T.MeshBasicMaterial({map}):new T.MeshLambertMaterial({map})
 }
 function gradient(g,x,y,w,h,colors,vertical=false){
   const m=g.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0))
   colors.forEach((v,i)=>m.addColorStop(i/(colors.length-1),v))
   g.fillStyle=m;g.fillRect(x,y,w,h)
 }
 function pool(g,x,y,w,h,color){
   g.save();g.translate(x,y);g.scale(w,h)
   const m=g.createRadialGradient(0,0,0,0,0,1)
   m.addColorStop(0,color);m.addColorStop(1,'#00000000')
   g.fillStyle=m;g.fillRect(-1,-1,2,2);g.restore()
 }
 function text(g,s,x,y,size,color,align='center'){
   g.font='bold '+size+'px Arial, "Noto Sans KR", sans-serif'
   g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y)
 }
 function grain(g,w,h,amt){
   const d=g.getImageData(0,0,w,h),p=d.data
   // Keep the LCG in a local register across the whole surface.
   let state=seed
   for(let i=0;i<p.length;i+=4){
     state=Math.imul(state,1664525)+1013904223|0
     const v=((state>>>0)/4294967296-.5)*amt;p[i]+=v;p[i+1]+=v;p[i+2]+=v
   }
   seed=state
   g.putImageData(d,0,0)
 }
 // Stainless steel brushed along the direction of travel. The soft dark band
 // near the base suggests the reflection of the stone floor and handrail.
 const metal=image(512,512,(g,w,h)=>{
   gradient(g,0,0,w,h,['#6b7174','#8d9396','#c0bcb4','#eeebe2','#b6b6ae','#a6a6a4','#777f84','#535a60','#797d80','#b0b1ae','#686f74'])
   gradient(g,0,0,w,h,['#1418109b','#fffef735','#fff7df00','#48627326','#222c3648','#313c49a6'],true)
   for(let i=0;i<3000;i++){
     g.fillStyle=i%2?'#fff8df0c':'#0a24330a'
     g.fillRect(rand()*w,rand()*h-120,.4+rand(),80+rand()*340)
   }
   grain(g,w,h,7)
   g.fillStyle="#121d22";g.fillRect(0,0,3,h);g.fillRect(w-3,0,3,h)
   g.fillStyle="#b7bfbe";g.fillRect(3,0,1.4,h);g.fillRect(w-4.4,0,1.4,h)
 },true)
 const slate=image(768,768,(g,w,h)=>{
   g.fillStyle='#8f8e89';g.fillRect(0,0,w,h)
   for(let j=0;j<15;j++)for(let i=0;i<15;i++){
     let a=152+Math.floor(rand()*14),x=i*w/15,y=j*h/15
     g.fillStyle='rgb('+[a+3,a+1,a-5]+')';g.fillRect(x,y,w/15-.5,h/15-.5)
     pool(g,x+rand()*50,y+rand()*50,50,30,'#74675121')
   }
   for(let i=0;i<850;i++){
     const x=rand()*w,y=rand()*h
     g.fillStyle=i%2?'#fff3da28':'#1e2f391e'
     g.fillRect(x,y,1+rand()*2,1+rand())
   }
   for(let j of [-1,1]){
     for(let k of [1,3,5,7])pool(g,w/2+j*k*51,340,25,660,'#fff0cd58')
     for(let z of [128,384,640])pool(g,w/2+j*256,z,74,103,'#15202bbf')
     pool(g,w/2+j*194,490,160,70,'#111d2b9e')
   }
   pool(g,384,128,172,76,'#142332b0')
   gradient(g,0,0,w,h,['#17273980','#24354a00','#654d2f10','#18283700','#1325336d'],true)
   gradient(g,0,0,w,h,['#16233080','#16233000','#16233000','#16233000','#16233080'])
   grain(g,w,h,20)
 })
 // The painted bands still read as satin stone on devices without a
 // reflection buffer. Direct highlights and the reflected lobby share a finish.
 const floor=new T.MeshStandardMaterial({map:slate.map,roughness:.39,metalness:.032,envMapIntensity:.46})
 floor.userData.planar='lobby'
 const stone=image(512,512,(g,w,h)=>{
   gradient(g,0,0,w,h,['#908777','#cfc2ae','#cabda9','#b8ae9e','#5c584f'],true)
   // Wrap long mineral veins at the sample's seam. Keep the lighting
   // and panel joints unique across the full width of the stone.
   stampGrain(g,w,256,(tile,n)=>{
     for(let i=0;i<3750;i++){
       const x=rand()*n,y=rand()*n,r=rand(),cube=r*r*r
       const width=cube*cube*87+2,height=rand()*1.1
       tile.fillStyle=i%2?'#faf0cb13':'#352d221a'
       tile.fillRect(x,y,width,height)
       if(x+width>n)tile.fillRect(x-n,y,width,height)
     }
   })
   for(let k=0;k<3;k++){
     const x=(k+.5)*w/3
     pool(g,x,40,101,299,'#fff0c8b3')
     g.fillStyle='#1819195e';g.fillRect(k*w/3,0,1.3,h)
     g.fillStyle='#fff8e06d';g.fillRect(k*w/3+1.3,0,1,h)
   }
   grain(g,w,h,14)
 })
 const cabinFloor=image(256,256,(g,w,h)=>{
   g.fillStyle='#5e5d5a';g.fillRect(0,0,w,h)
   pool(g,128,130,143,165,'#fdf7e39a')
   for(let a of [15,18]){
     g.strokeStyle='#cabca7';g.strokeRect(a,a,w-2*a,h-2*a)
   }
   grain(g,w,h,30)
 })
 for(const m of cab.children){
   const {x,y}=m.position
   if(y<0)m.material=cabinFloor
   else if(Math.abs(x)>1.55)m.material=metal
   else if(y===1)m.material=dark
   else if(y>3.07&&m.scale.y<.05)m.material=lamp
 }
 for(const {door} of doors)door.material=metal
 // The car opens on opposite ends. Light boxes and gaskets sit above
 // the two clear openings, leaving the full navigable width intact.
 const strip=new T.MeshBasicMaterial({color:0x72ebcc})
 for(const side of [-1,1]){
  mesh(hall,strip,side*1.421,1.585,-22.746,.018,3.05,.021)
  mesh(cab,strip,side*1.49,2.958,-14.7,.026,.03,3.1)
 }
 const indicator=image(512,112,()=>{},true)
 const ctrl=image(plate.w*2,plate.h*2,(g,w,h)=>{
   g.scale(2,2)
   gradient(g,0,0,plate.w,plate.h,['#1b2730','#0c141a','#121f28'])
   g.fillStyle='#050b10';g.fillRect(15,13,330,73)
   text(g,'N I N E    T O W E R',101,34,11,'#d0d7dc','left')
   text(g,'EV 01',322,34,11,'#d0d7dc','right')
   for(let i=1;i<=7;i++){
     const {x,y}=keyCenter(i)
     text(g,departments[i],x+37,y-8,13,'#ebeff2','left')
     for(let j=0;j<5;j++){
       g.fillStyle='#879097';g.fillRect(x+38+j*6,y+8,3,3)
     }
   }
   text(g,'EXECUTIVE',323,120,12,'#d6bc8f','right')
   g.fillStyle='#83919c';g.fillRect(18,334,324,1)
   text(g,'◀│▶    문 열기',180,355,16,'#e5e8ec')
 },true)
 let previous=''
 function display(level,direction=0,destination=3,active=false){
   const key=level+'/'+direction+'/'+destination+'/'+active
   if(key===previous)return
   previous=key
   strip.color.set(direction&&level!==destination+'F'?0xffa54a:active?0xffdf98:0x72ebcc)
   const g=indicator.map.image.getContext('2d')
   g.fillStyle='#0c151a';g.fillRect(0,0,512,112)
   const busy=direction&&level!==destination+'F'
   text(g,busy?(direction>0?'▲':'▼'):'◆',61,57,45,'#ecba70')
   text(g,level,156,60,78,'#ffcc80')
   const title=busy?(destination+'층 '+(direction>0?'상행':'하행')):departments[destination]
   text(g,title,254,39,Math.min(32,239/title.length),'#fcf3df','left')
   text(g,busy?'IN TRANSIT':destination===1?'LOBBY':'OFFICE',254,81,21,'#d4d0be','left')
   indicator.map.needsUpdate=true
   const panel=ctrl.map.image.getContext('2d')
   panel.fillStyle='#050b10'
   panel.fillRect(16,14,80,71)
   panel.fillRect(100,44,236,39)
   text(panel,level,55,52,35,'#ffca75')
   text(panel,busy?title:active?'목적층 선택':title,101,61,18,'#fbf7ee','left')
   for(let i=1;i<=7;i++){
     const {x,y}=keyCenter(i),on=i===destination
     panel.beginPath();panel.arc(x,y,23,0,Math.PI*2)
     panel.lineWidth=3
     panel.fillStyle='#1b2730';panel.fill()
     panel.strokeStyle=on?'#ffbb4e':'#b6bec3';panel.stroke()
     text(panel,String(i),x,y+1,22,on?'#ffcd75':'#f0f3f7')
   }
   ctrl.map.needsUpdate=true
 }
 const discBolt=new T.CylinderGeometry(.5,.5,1,8)
 display('3F')
 // Flush exterior display so a player in the corridor can see the lift
 // coming up through the floors before the doors part.
 mesh(hall,indicator,0,3.327,-22.833,1.68,.365,.01)
 for(const side of [-1,1]){
   const z=-14.7+side*1.62
   for(const s of [-1,1])c(dark,s*1.496,1.54,z,.078,3.08,.065)
   c(metal,0,2.979,z,3.03,.241,.046)
   c(dark,0,2.658,z,3.03,.412,.046)
   c(trim,0,2.445,z,3.03,.016,.05)
   c(indicator,0,2.647,z-side*.025,1.56,.337,.008)
   c(chrome,0,.008,z,3.04,.016,.125)
   for(let i=-1;i<=1;i++)c(dark,0,.017,z+i*.029,3.04,.002,.009)
   c(dark,side*1.504,.092,-14.7,.038,.184,3.34)
   c(trim,side*1.48,.193,-14.7,.026,.014,3.34)
   c(metal,side*1.463,1.013,-14.7,.061,.056,3.24)
   for(const z of [-16.08,-14.7,-13.32])c(chrome,side*1.487,.964,z,.079,.087,.043)
   // Two mirrored, recessed destination panels. The face is the same
   // size as the live controls projected onto it during boarding.
   const {x,y,z:mid,w,h,unit}=plate
   c(dark,side*(x+.06),y,mid,.04,h*unit+.105,w*unit+.105)
   c(metal,side*(x+.04),y,mid,.045,h*unit+.083,w*unit+.083)
   c(dark,side*(x+.02),y,mid,.024,h*unit+.016,w*unit+.016)
   c(ctrl,side*(x+.006),y,mid,.012,h*unit,w*unit)
   c(strip,side*(x+.01),y+h*unit/2+.021,mid,.018,.006,w*unit-.035)
   for(const j of [-1,1])for(const k of [-1,1]){
     const m=c(steel,side*(x+.009),y+k*(h*unit/2+.026),mid+j*(w*unit/2+.024),.014,.012,.014,discBolt)
     m.rotation.z=Math.PI/2
   }
   for(let k=-6;k<=6;k++){
     c(dark,side*1.507,2.207,mid+k*.022,.02,.069,.009)
   }
   c(dark,side*1.27,3.077,-14.7,.23,.05,3.36)
   c(lamp,side*1.27,3.046,-14.7,.121,.014,3.27)
   c(trim,side*1.504,2.81,-14.7,.04,.038,3.33)
   c(dark,0,3.063,-14.7+side*.815,1.97,.04,.14)
   for(let k=-10;k<=10;k++)c(chrome,k*.09,3.038,-14.7+side*.815,.022,.023,.14)
 }
 // The reception hall uses the same shell and furniture colliders. Keep
 // the camera's sight line and the full gap between the two counters clear.
 const wayfinding=image(1024,176,(g,w,h)=>{
   gradient(g,0,0,w,h,['#14222a','#20333e','#13222e'])
   g.fillStyle='#e5c78f';g.fillRect(26,24,6,128)
   text(g,'1F',135,95,111,'#f5cf94')
   text(g,'안내 데스크',269,92,72,'#fff7e5','left')
   text(g,'SECURITY',830,94,43,'#d4cab5')
 },true)
 const welcome=image(768,192,(g,w,h)=>{
   gradient(g,0,0,w,h,['#17252f','#263943','#16232b'])
   text(g,'N I N E   T O W E R',384,82,56,'#f4e0b6')
   text(g,'S  E  O  U  L',384,141,22,'#c3b18d')
 },true)
 const plinth=image(512,256,(g,w,h)=>{
   gradient(g,0,0,w,h,['#131b1e','#253137','#101a1f'],true)
   for(let i=0;i<60;i++){
     g.fillStyle='#0c1519';g.fillRect(i*w/60,0,3,h)
     g.fillStyle='#c1a78440';g.fillRect(i*w/60+3,0,1.5,h)
   }
   gradient(g,0,0,w,h,['#ffce7c69','#fbc57e00','#a4937400','#1016165e'],true)
 })
 // Small CCTV views share one material. Perspectives are painted once,
 // so the lobby doesn't add a second renderer or four scene traversals.
 const monitor=image(448,256,(g,w,h)=>{
   g.fillStyle='#142225';g.fillRect(0,0,w,h)
   for(let row=0;row<2;row++)for(let col=0;col<2;col++){
     g.save();g.translate(4+col*222,4+row*126)
     g.fillStyle='#374e52';g.fillRect(0,0,218,122)
     g.fillStyle='#6f8b8b'
     g.beginPath();g.moveTo(0,122);g.lineTo(94,51);g.lineTo(133,51);g.lineTo(218,122);g.closePath();g.fill()
     for(let i=0;i<3;i++){
       const f=1/(i+1)
       g.fillStyle='#273d43';g.fillRect(103-91*f,48-27*f,19*f,89*f)
       g.fillRect(113+75*f,48-27*f,14*f,89*f)
       g.fillStyle='#e4f6e8';g.fillRect(116-32*f,47-39*f,57*f,8*f)
     }
     g.fillStyle='#e4a397';g.fillRect(11,10,6,6)
     text(g,'CAM 0'+(row*2+col+1),26,14,11,'#e4f6ea','left')
     g.restore()
   }
   grain(g,w,h,16)
 },true)
 const ceiling=image(512,512,(g,w,h)=>{
   g.fillStyle='#babbb4';g.fillRect(0,0,w,h)
   for(let i=-3;i<=3;i++){
     const x=256+i*68.25
     gradient(g,x-28,0,56,h,['#fff6de00','#fff0d5d9','#fff6de00'])
     for(let j=0;j<8;j++){
       g.strokeStyle='#252a303b';g.strokeRect(x,j*64,68,64)
     }
   }
   for(let s of [-1,1])for(const z of [85,256,426])pool(g,256+s*171,z,51,72,'#262a3088')
   grain(g,w,h,19)
 })
 const access=image(256,144,(g,w,h)=>{
   g.fillStyle='#132737';g.fillRect(0,0,w,h)
   text(g,'방문 등록',128,40,32,'#f9f7f1')
   text(g,'VISITOR CHECK-IN',128,83,18,'#e1ae66')
   g.fillStyle='#65dbbe';g.fillRect(51,114,154,6)
 },true)
 for(const m of lobby.children){
   const {x,y,z}=m.position
   if(y<0)m.material=floor
   else if(y===3.79)m.material=ceiling
   else if(y===3.72){m.material=lamp;m.scale.x=.035}
   else if(y===2.86&&z===-30){m.material=wayfinding;m.position.z=-29.1}
   else if(Math.abs(x)===7.4||z===-16.4||y===1.85)m.material=stone
   else if(y===.68||y===.51)m.material=plinth
   else if(y===1.39||y===1.06)m.material=oak
 }
 // Removed the old raised grid above the polished stone material.
 for(const m of [...lobby.children])if(m.position.y===.002)lobby.remove(m)
 const disc=new T.CylinderGeometry(.5,.5,1,12)
 const directory=image(448,640,(g,w,h)=>{
   gradient(g,0,0,w,h,['#26373d','#14232b'],true)
   text(g,'N I N E   T O W E R',48,65,27,'#e6c894','left')
   text(g,'층별 안내',48,142,49,'#efecea','left')
   for(let i=7;i>=1;i--){
     const y=214+(7-i)*63
     g.fillStyle='#937e62';g.fillRect(48,y-36,352,2)
     text(g,i+'F',48,y,39,'#e6c894','left')
     text(g,departments[i],153,y,Math.min(31,238/departments[i].length),'#f4efe0','left')
   }
 },true)
 const plantPot=new T.CylinderGeometry(.5,.37,1,16)
 const leaf=new T.SphereGeometry(.5,6,4)
 const greens=[0x344a38,0x496043,0x71824a]
 function plant(x,y,z,r){
   l(stone,x,y+r*.52,z,r,1.04*r,r,plantPot)
   l(dark,x,y+r*1.04,z,r*.92,.022,r*.92,disc)
   for(let i=0;i<15;i++){
     const a=i*2.4,tilt=.2+.92*rand(),len=r*(1+rand()*.4)
     const m=l(greens[i%3],x+.45*len*Math.sin(a)*Math.sin(tilt),y+r*1.02+.45*len*Math.cos(tilt),z+.45*len*Math.cos(a)*Math.sin(tilt),r*.34,len,r*.075,leaf)
     m.rotation.set(tilt,a,0,'YXZ')
   }
 }
 for(const side of [-1,1]){
   l(dark,side*3.625,1.805,-16.531,1.402,2.018,.081)
   l(directory,side*3.625,1.805,-16.579,1.34,1.923,.017)
   l(dark,side*4.48,.091,-16.53,5.91,.182,.054)
   plant(side*4.995,1.11,-22.19,.23)
   plant(side*3.97,.003,-32.44,.739)
   plant(side*5.23,.003,-32.44,.491)
   l(dark,side*1.68,3.41,-29.1,.031,.65,.031)
   l(dark,side*1.52,1.57,-16.55,.1,3.14,.073)
   l(trim,side*1.59,1.57,-16.56,.029,3.14,.05)
   l(chrome,side*1.85,1.34,-16.52,.17,.38,.06)
   l(dark,side*1.85,1.34,-16.557,.146,.35,.024)
   l(lamp,side*1.85,1.34,-16.571,.066,.066,.012)
   l(dark,side*7.292,.108,-24,.065,.216,15)
   l(trim,side*7.28,.224,-24,.06,.014,15)
   l(dark,side*7.268,3.59,-24,.15,.31,15)
   l(lamp,side*7.277,3.429,-24,.073,.015,15)
   for(const z of [-29,-24,-19]){
     l(trim,side*5,.362,z,1.055,.044,1.055)
     l(dark,side*5,3.655,z,1.068,.169,1.068)
     for(const s of [-1,1]){
       l(dark,side*5,1.98,z+s*.51,.145,3.18,.031)
       l(trim,side*5,1.98,z+s*.527,.086,3.18,.019)
     }
     l(dark,side*4.493,1.98,z,.03,3.18,.18)
     l(lamp,side*4.473,1.98,z,.012,3.12,.023)
   }
   for(let i=0;i<7;i++){
     const z=-17.6-i*2.1
     l(dark,side*6.83,3.715,z,.237,.051,.237,disc)
     l(lamp,side*6.83,3.681,z,.145,.027,.145,disc)
     l(dark,side*1.42,3.716,z,.181,.042,.181,disc)
     l(lamp,side*1.42,3.69,z,.115,.016,.115,disc)
   }
   for(const z of [-19.3,-26.55]){
     l(dark,side*3.25,3.724,z,.52,.033,1.47)
     for(let i=-9;i<=9;i++)l(chrome,side*3.25,3.697,z+i*.074,.507,.034,.039)
   }
   // Integrated card readers and printouts sit on the flanking counters.
   const x=side*3.8
   l(dark,x,.076,-22,3.052,.15,1.063)
   l(lamp,x,.993,-21.452,2.95,.018,.024)
   l(trim,x,1.048,-21.401,3.113,.035,.029)
   l(dark,x-side*.34,1.136,-22.26,.31,.065,.177)
   l(dark,x-side*.34,1.336,-22.26,.254,.365,.043)
   l(access,x-side*.34,1.35,-22.233,.233,.142,.016)
   l(chrome,x-side*.34,1.246,-22.234,.112,.012,.018)
   l(dark,x-side*.86,1.16,-21.87,.33,.12,.256)
   l(access,x-side*.86,1.233,-21.863,.286,.038,.196).rotation.x=.2
   l(white,x+side*.29,1.132,-21.909,.37,.047,.28).rotation.y=.16
   l(dark,x+side*.29,1.162,-21.909,.17,.012,.017).rotation.y=-.32
   l(dark,x+side*.648,1.188,-22.23,.42,.168,.291)
   for(let k=0;k<3;k++)l(chrome,x+side*(.57+k*.078),1.207,-22.077,.058,.012,.024)
   for(let k=0;k<2;k++){
     const xx=x+side*(.8+k*.115)
     l(oak,xx,1.241,-22.115,.096,.271,.234)
     l(white,xx,1.302,-21.994,.07,.084,.01)
   }
   // Desk monitors, bases, keyboards and communication handsets.
   l(dark,side,1.449,-29,.368,.035,.234)
   l(dark,side,1.565,-29.028,.076,.28,.084)
   l(monitor,side,1.66,-28.957,.641,.387,.012)
   l(dark,side,1.452,-28.682,.46,.04,.154)
   for(let k=0;k<4;k++)l(steel,side,1.476,-28.728+k*.031,.412,.011,.019)
   l(dark,side*1.53,1.45,-28.783,.09,.055,.139)
   l(trim,side*1.525,.08,-28.58,1,.038,.054)
   plant(side*1.889,1.433,-29.187,.241)
 }
 l(dark,0,3.354,-16.547,3.14,.466,.065)
 l(indicator,0,3.343,-16.589,1.502,.328,.022)
 l(lamp,0,1.325,-28.585,4.097,.024,.028)
 l(welcome,0,.765,-28.57,2.03,.509,.047)
 l(dark,0,1.532,-29.01,.24,.212,.203)
 l(steel,0,1.709,-29.01,.04,.232,.053)
 // Automatic glass exit at X=4. Keep the handrail clear of the opening.
 for(let y of [.14,1.01,2.923,3.6]){
   l(dark,-2.18,y,-31.474,10.36,.063,.08)
   l(dark,6.18,y,-31.474,2.36,.063,.08)
 }
 // Soft contact shading around counter bases and pillars.
 const contact=image(128,128,(g,w,h)=>{
   for(let i=0;i<25;i++){
     g.fillStyle='#14171306';g.fillRect(i,i,w-2*i,h-2*i)
   }
 },true)
 contact.transparent=true;contact.depthWrite=false
 const plane=new T.PlaneGeometry()
 function ao(x,z,w,d){l(contact,x,.002,z,w,d,1,plane).rotation.x=-Math.PI/2}
 ao(0,-29,5.26,1.52)
 for(const side of [-1,1]){
   ao(side*3.8,-22,3.95,1.84)
   for(const z of [-19,-24,-29])ao(side*5,z,1.71,1.71)
 }
 return display
}
