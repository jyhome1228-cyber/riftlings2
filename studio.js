import * as T from 'three'
import {microfacet,texturedFinish,stampGrain} from './surface-relief.js'
import {upholsteredFoam} from './studio-seat.js'
import {offices} from './directory.js'
import {screenGlass} from './props.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI}=Math
const tau=2*PI
let paintOffice,stage
export function stageStudio(floor){
 return offices[floor]?stage?.(offices[floor]):null
}
export function setStudioFloor(floor){paintOffice?.(offices[floor])}

// Printed matter and the open artboards share artwork. Each atlas occupies a single draw call.
function graphics(){
 const sheet=document.createElement('canvas'),screens=document.createElement('canvas')
 sheet.width=sheet.height=1536
 screens.width=1536;screens.height=900
 const paper=sheet.getContext('2d',{willReadFrequently:true}),ui=screens.getContext('2d')
 let ctx=paper
 function rect(ink,x,y,w,h){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h)}
 function dot(ink,x,y,r){ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
 function label(ink,word,x,y,size,bold=true){
  ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif'
  ctx.fillStyle=ink;ctx.fillText(word,x,y)
 }
 const ivory='#f2eee2',black='#121a23',red='#ef542f',blue='#13468b'
 const posters=[]
 function printPosters(office){
  for(let i=0;i<3;i++){
   const bg=[ivory,office.bg,office===offices[3]?red:office.bg][i],ink=bg===office.bg?ivory:black
   posters[i]=[512*i,0,500,700]
   paper.save();paper.translate(512*i,0)
   rect(bg,0,0,500,700)
   label(ink,office===offices[3]?'SEOUL    DESIGN    WEEK':'NINE     '+office.english,24,40,17)
   label(ink,'0'+(i+1),452,40,20)
   rect(ink,24,59,452,2)
   if(!i){
    label(ink,'Offset',18,173,134)
    for(let j=0;j<14;j++){
     let t=j/13
     paper.fillStyle=j%2?red:black;paper.beginPath()
     paper.ellipse(126+t*247,390,74,178,t*.86-.45,0,tau);paper.fill()
    }
   }else if(i===1){
    const fade=paper.createLinearGradient(0,70,0,482)
    fade.addColorStop(0,'#1a4180');fade.addColorStop(.52,'#769394');fade.addColorStop(1,'#ffb375')
    rect(fade,24,84,452,472);dot('#ffe5ac',291,282,68)
    for(let j=0;j<6;j++){
     paper.fillStyle=['#c97859','#965464','#634662','#3a4363','#273756','#162944'][j]
     paper.beginPath();paper.moveTo(24,556)
     for(let x=24;x<=476;x+=2)paper.lineTo(x,365+j*31+sin(x*.012+j*6.9)*52+sin(x*.03+j)*8+sin(x*.18)*1.2)
     paper.lineTo(476,556);paper.fill()
    }
    label(ink,'한강의 빛',42,163,54)
   }else{
    for(let j=0;j<22;j++){
     paper.save();paper.translate(248,324);paper.rotate(j*PI/22)
     rect(ink,-221,-4,442,8);paper.restore()
    }
    dot(ivory,248,324,69);label(black,'R',200,372,136)
   }
   rect(ink,24,598,452,2)
   label(ink,['Type & Form','After Sunset','Radius'][i],24,643,36)
   label(ink,['활자와 형태','빛의 기록','반경의 변화'][i],24,676,18)
   label(ink,'SEOUL  •  2026',343,675,18)
   paper.restore()
  }
 }
 printPosters(offices[3])
 const board=[0,716,900,468]
 function printBoard(office){
  paper.save();paper.translate(0,716)
  rect('#f2f1e9',0,0,900,468)
  label(office.bg,office.name+'  주간 일정',24,53,33)
  label(blue,'12. 28 — 01. 01',688,53,22)
  for(let i=0;i<5;i++){
   const x=24+i*171
   rect('#768487',x,74,168,2)
   rect('#adb6b9',x,88,1,352)
   label(i===4?'#c44e38':black,['MON','TUE','WED','THU','FRI'][i],x+14,112,19)
   for(let j=0;j<[3,2,2,3,0][i];j++){
    paper.save();paper.translate(x+14,135+j*100);paper.rotate(sin(i*7+j*2)*.055)
    rect('#22221a33',2,4,135,82);rect(['#fbe787','#f6b794','#aad5d1'][(i+j)%3],0,0,135,82)
    label(black,office.tasks[i+j],12,30,19)
    label(black,['10:30','14:00','16:30'][j],12,59,18,false)
    paper.restore()
   }
  }
  paper.restore()
 }
 printBoard(offices[3])
 const clock=[924,716,352,352]
 paper.save();paper.translate(1100,892);dot('#f5f3ea',0,0,176)
 for(let j=0;j<60;j++){rect(black,-(j%5?1:3),-164,j%5?2:6,j%5?7:17);paper.rotate(tau/60)}
 paper.textAlign='center'
 for(let j=1;j<=12;j++)label(black,j,sin(tau*j/12)*123,10-cos(tau*j/12)*123,30,false)
 label(black,'SEOUL',0,-68,12)
 for(const [angle,len,w,ink] of [[359/720,80,10,black],[59/60,135,6,black],[.33,143,3,red]]){
  paper.save();paper.rotate(angle*tau);rect(ink,-w/2,-len,w,len+22);paper.restore()
 }
 dot(black,0,0,8);dot(red,0,0,4);paper.restore()
 const palette=[1294,716,218,288]
 rect(ivory,...palette)
 label(black,'SWATCHES  01',1307,746,19)
 for(let i=0;i<12;i++){
  const x=1308+i%3*65,y=762+Math.floor(i/3)*59
  rect([black,blue,'#6989ac','#cc7151',red,'#fcc68b','#224440','#357567','#81a489','#625541','#91745b','#dbc8b9'][i],x,y,57,41)
  rect(black,x,y+44,28,3)
 }
 // The unused strip below the shelf insert holds two printed job tickets.
 const tickets=[[0,1320,161,111],[170,1320,161,111]]
 const spine=[0,1200,336,112],print=[348,1200,578,236]
 function printForms(office){
  tickets.forEach(([x,y,w,h],i)=>{
   rect('#f5f1e6',x,y,w,h)
   rect(office.bg,x,y,w,23)
   label('#ffffff',office.name+'     '+(i?'02':'01'),x+10,y+17,12)
   label(office.bg,office.tasks[i*3],x+10,y+47,18)
   for(let j=0;j<4;j++){
    rect('#647175',x+10,y+56+j*13,6,6)
    rect('#9ca09f',x+22,y+58+j*13,106-j*10,2)
   }
   rect(i?'#af5946':'#548476',x+131,y+78,19,19)
  })
  rect('#f1f1ed',...spine);rect(black,0,1200,24,112)
  label(office.bg,office.name+' 자료실',44,1253,29);label(black,'ARCHIVE',44,1288,22)
  rect('#f9f7ef',...print);label(office.bg,office.form,380,1261,36)
  for(let i=0;i<6;i++)rect('#596470',380,1290+i*18,380+sin(i*8)*80,3)
  for(let i=0;i<4;i++)rect(['cyan','magenta','yellow',black][i],782+i*28,1227,26,21)
 }
 printForms(offices[3])
 const brief=[940,1200,574,224]
 rect('#f4f5ee',...brief);label(black,'프로젝트 진행 현황',963,1261,40)
 for(let i=0;i<7;i++){
  rect('#a1acb0',967,1294+i*16,520,2)
  rect('#a1acb0',967+i*77,1282,2,121)
  rect([red,blue,'#74a997'][i%3],993+i*46,1286+i*16,168,10)
 }
 const serial=[22,1442,426,85],brand=[482,1442,452,85]
 rect('#151b22',...serial);rect('#161e27',...brand)
 label('#c4cacd','STUDIO 32    /    D-3206    IPS',31,1467,20)
 label('#c4cacd','100–240 V   50 / 60 Hz',31,1491,15,false)
 label('#c4cacd','N°  2612 09019 006',31,1513,15,false)
 for(let j=0;j<49;j++)rect('#d6d7d4',283+j*3,1456,1+Math.round(sin(j*12.5)*.5+.5),55)
 label('#b3bfc6','N I N E    D I S P L A Y',510,1499,39)
 // Inserts for the slim aluminium holders on the aisle side of each desk.
 const markers=[]
 for(let i=0;i<16;i++){
  const x=952+i%8*73,y=1433+Math.floor(i/8)*48
  markers.push([x,y,71,46])
  rect('#dce0de',x,y,71,46)
  rect(['#796452','#394f63','#476364','#835540'][i>>2],x+4,y+4,6,38)
  label('#26333c',String(i+1).padStart(2,'0'),18+x,y+34,31)
 }
 // Use the spare area of the print sheet for key legends and two lock screens.
 const legends=[922,1074,432,120]
 const rows=['`1234567890-=←＋−','→QWERTYUIOP[]789','⇪ASDFGHJKL;\'↵456','⇧ZXCVBNM,./⇧↑123','⌃✧⌘ ⌘↑←↓→0']
 paper.save();paper.textAlign='center'
 for(let j=0;j<rows.length;j++)for(let k=0;k<rows[j].length;k++){
  const x=legends[0]+k*27,y=legends[1]+j*24
  rect(j===0&&!k?'#b76443':'#515e66',x,y,27,24)
  rect('#ffffff1f',x+1,y+1,25,1)
  label('#dce2df',rows[j][k],x+13.5,y+17,14,false)
 }
 const phones=[[1367,1015,78,163],[1452,1015,78,163]]
 for(let i=0;i<2;i++){
  const [x,y,w,h]=phones[i]
  const sky=paper.createLinearGradient(x,y,x+w,y+h)
  sky.addColorStop(0,i?'#12172d':'#1e2738');sky.addColorStop(.57,i?'#375472':'#315861');sky.addColorStop(1,i?'#ce795f':'#27293b')
  rect(sky,x,y,w,h)
  rect('#07141f',x+28,y+6,22,5)
  label('#efedef','12월 29일',x+39,y+31,7)
  label('#ffffff','17:59',x+39,y+55,22,false)
  if(i){
   rect('#142534aa',x+6,y+73,w-12,21)
   dot('#8bdac5',x+15,y+83,4)
   rect('#ffffffcc',x+22,y+79,30,2)
   rect('#ffffff88',x+22,y+85,43,2)
  }
  rect('#f6f6f8',x+25,y+154,28,2)
 }
 paper.restore()
 // A faint paper grain is generated once and shared by all the printed matter.
 let seed=3856
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 // 36 impressions at 1:1 preserve the 63,000 flecks without issuing
 // 63,000 separate fills against the atlas.
 stampGrain(paper,1536,256,(g,n)=>{
  for(let i=0;i<1750;i++){
   g.fillStyle=i%2?'#f6e7ce13':'#080d1a0c'
   g.fillRect(next()*n,next()*n,1+next(),1)
  }
 })
 // Four different workstations with editable spreads, layers, palettes and a typesetting grid.
 const monitors=[]
 // Use the same four screen regions for a department's working documents.
 function displayWork(office,i){
  const code=office===offices[4],slides=office===offices[5],ink=code?'#d9e4ef':'#23313e'
  rect(code?'#19232e':'#f5f6f8',0,0,768,450)
  rect(office.bg,0,0,768,58)
  label('#fff',office.name+'     /     '+office.tasks[i],22,37,22)
  label('#ffffffbc','N I N E',670,36,17)
  if(code){
   rect('#222e3c',0,58,152,392)
   for(let n=0;n<12;n++){
    if(n===i+1)rect('#37567d',0,70+n*22,152,22)
    label(ink,['▾  src','   services','   views','   models','   index.js','   themes','▾  tests','   ui','   system','▸  assets','▸  docs','▸  scripts'][n],14,86+n*22,14,false)
   }
   for(let n=0;n<20;n++){
    label('#72889b',n+1,163,84+n*18,12,false)
    for(let k=0,x=200+n%5*12;k<5;k++){
     const w=12+((n*23+i*13+k*31)%65)
     rect(['#8cc3de','#bfb7ed','#d8b888','#96bf94'][(i+n+k)%4],x,77+n*18,w,6)
     x+=w+8
    }
   }
  }else if(slides){
   rect('#d1d2d5',0,58,152,392)
   for(let n=0;n<4;n++){
    rect(n===i?office.bg:'#fff',14,71+n*92,123,83)
    ui.drawImage(sheet,...posters[n%3],32,76+n*92,52,73)
   }
   ui.drawImage(sheet,...posters[i%3],205,93,221,309)
   label(ink,office.tasks[i],456,164,36)
   for(let j=0;j<9;j++)rect('#83848a',458,211+j*16,239+sin(j+1)*27,5)
  }else{
   label(ink,i%2?office.form:'월별 현황',30,112,25)
   for(let j=0;j<11;j++){
    rect('#c5cdd6',31,140+j*25,384,1)
    for(let k=0;k<4;k++)label(ink,k?String(130+(j+i*15+k*22)*41):office.tasks[j%6],34+96*k,158+j*25,13,false)
    if(j===10)break
    const h=56+((62*j+83*i)%177)
    rect(j===i*2?'#da8d59':office.bg,454+j*29,390-h,20,h)
   }
   for(let k=0;k<5;k++)rect('#c5cdd6',31+k*96,140,1,250)
  }
 }
 function drawScreens(office){
  ctx=ui
  for(let i=0;i<4;i++){
   const u=i%2*768,v=Math.floor(i/2)*450
   monitors[i]=[u,v,768,450]
   ui.save();ui.translate(u,v)
   if(office!==offices[3]){
    displayWork(office,i)
    ui.restore()
    continue
   }
   const dark=i!==3,panel=dark?'#292d34':'#f0f1f3',mid=dark?'#40464c':'#c0c8cb',ink=dark?'#cfd6dd':'#465155'
   rect(dark?'#565a5f':'#dedfe0',0,0,768,450)
   rect(panel,0,0,768,57);rect(panel,0,0,34,450);rect(panel,613,0,155,450)
   for(let j=0;j<3;j++)dot(['#e67672','#f9c060','#6fb882'][j],14+j*15,12,5)
   label(ink,'File       Edit       Type       Layer       Select       View       Window',72,17,11,false)
   rect(mid,33,29,580,27)
   label(ink,['Offset  —  master','한강의 빛  —  인쇄용','Radius  —  draft','전시 포스터  —  최종'][i]+'     @  66.7 %',49,47,11,false)
   for(let j=0;j<14;j++){
    rect(mid,9,69+j*24,15,15);rect(ink,12+j%3*2,74+j*24,8-j%3*2,6)
   }
   for(let j=0;j<11;j++){
    let y=212+19*j
    if(j===3)rect('#3876a2',618,y-12,145,19)
    dot(ink,626,y-4,3);rect(j%2?ivory:red,639,y-9,14,11)
    label(ink,'Layer  '+(12-j),664,y,11,false)
   }
   label(ink,'Properties',625,54,12)
   for(let j=0;j<4;j++){
    rect(mid,626,68+18*j,122,5);rect(ink,626,68+18*j,62+sin(i+j)*43,5)
   }
   ui.drawImage(sheet,...palette,624,140,56,43)
   ui.drawImage(sheet,...palette,684,140,56,43)
   function art(id,x,y,w){
    ui.shadowBlur=7;ui.shadowColor='#0008';ui.shadowOffsetY=4
    ui.drawImage(sheet,...posters[id],x,y,w,w*1.4)
    ui.shadowColor='transparent'
   }
   if(i===0){art(0,90,98,226);art(2,333,98,226)}
   else if(i===1){art(1,196,70,256);rect('#68cfdf88',221,56,1,394);rect('#68cfdf88',34,136,578,1)}
   else if(i===2){art(2,90,92,230);ui.drawImage(sheet,...palette,351,92,207,275)}
   else for(let j=0;j<3;j++)art(j,59+j*182,125,171)
   const glow=ui.createLinearGradient(183,0,345,450)
   glow.addColorStop(0,'#d3eeff35');glow.addColorStop(.64,'#b2cde503');glow.addColorStop(1,'#020b1c24')
   rect(glow,0,0,768,450);ui.restore()
  }
 }
 drawScreens(offices[3])
 function atlas(c,lit){
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return lit?new T.MeshLambertMaterial({map}):screenGlass(map)
 }
 const art=atlas(sheet,true),display=atlas(screens,false)
 // Matte display glass picks up the window bank and ceiling softboxes.
 // Use the actual panel normal, including when picked up or thrown.
 display.customProgramCacheKey=()=>'studio-display-v1'
 display.onBeforeCompile=s=>{
  const props='varying vec3 panelPos; varying vec3 panelN;\n'
  s.vertexShader=props+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    mat4 screenModel=modelMatrix;
    #ifdef USE_INSTANCING
      screenModel=screenModel*instanceMatrix;
    #endif
    panelPos=(screenModel*vec4(transformed,1.)).xyz;
    panelN=mat3(screenModel)*normal;`)
  s.fragmentShader=props+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 e=normalize(panelPos-cameraPosition),n=normalize(panelN),r=reflect(e,n);
    float rim=clamp(1.+dot(e,n),0.,1.);
    vec2 windowHit=panelPos.xy+r.xy*((7.97-panelPos.z)/max(r.z,.05));
    float windowMask=smoothstep(.1,.4,r.z)*(1.-smoothstep(6.6,7.1,abs(windowHit.x)))*
       (1.-smoothstep(1.23,1.66,abs(windowHit.y-2.14)));
    float post=smoothstep(.01,.18,abs(mod(windowHit.x+.7,1.4)-.7));
    vec2 lampHit=panelPos.xz+r.xz*((3.49-panelPos.y)/max(r.y,.05));
    vec2 cell=abs(mod(lampHit+vec2(1.,1.5),vec2(2.,3.))-vec2(1.,1.5));
    float glint=smoothstep(.1,.32,r.y)*(1.-smoothstep(.4,.84,cell.x))*
       (1.-smoothstep(.07,.42,cell.y))*(1.-smoothstep(6.,7.,max(abs(lampHit.x),abs(lampHit.y))));
    outgoingLight*=1.-.37*rim*rim;
    outgoingLight+=vec3(.78,.9,1.)*(.0035+.023*windowMask*post+.061*rim*rim*rim)+vec3(.046,.044,.04)*glint;
    #include <opaque_fragment>`)
 }
 let printed=offices[3],displayed=offices[3]
 stage=office=>()=>{
  if(office!==printed){
   ctx=paper
   printPosters(office);printBoard(office);printForms(office)
   printed=office
   art.map.needsUpdate=true
   return art.map
  }
  if(office!==displayed){
   drawScreens(office)
   displayed=office
   display.map.needsUpdate=true
   return display.map
  }
  return null
 }
 function repaint(office){
  const remaining=stage(office)
  while(remaining()){}
 }
 return {paper:art,display,repaint,tickets,posters,monitors,clock,board,palette,spine,print,brief,legends,phones,serial,brand,markers}
}

// All furniture dimensions are in metres. The lights, loose objects and collision volumes live in main.js.
export function* dressStudio({room,mesh,oak,items=[],scene=room,stations=[],batch}){
 const art=graphics()
 yield [30,'모니터와 가구 배치 중']
 // Build each movable object in the same coordinates as the rest of the
 // workstation. Its local origin is the centre of its collision volume.
 let owner=room
 function begin(){
  owner=new T.Group()
  scene.add(owner)
 }
 function loose(kind,label,x,y,z,halfWidth,halfHeight,halfDepth,variant,details={}){
  const node=owner
  node.name=label
  node.position.set(x,y,z)
  for(const part of node.children)part.position.sub(node.position)
  items.push({node,kind,label,bulky:true,halfWidth,halfHeight,halfDepth,variant:kind+variant,...details})
  owner=room
 }
 const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,metalness:.045})
 // Neutral enamel gets cooler light on upper-facing edges and subtle
 // occlusion below the worksurface. This uses merged vertices and instances.
 enamel.customProgramCacheKey=()=>'powdercoat'
 enamel.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=normalize(vViewPosition);
   vec3 wallN=inverseTransformDirection(normal,viewMatrix);
   float yWorld=cameraPosition.y-inverseTransformDirection(ray,viewMatrix).y*length(vViewPosition);
   float rim=1.-clamp(abs(dot(normal,ray)),0.,1.);
   float cavity=smoothstep(.08,.83,yWorld);
   outgoingLight*=mix(vec3(.73,.716,.698),vec3(1.,1.007,1.018),cavity);
   outgoingLight+=vec3(.025,.028,.032)*rim*rim*(.62+.38*wallN.y);
   #include <opaque_fragment>`)
 }
 const steel=0x303940,black=0x151b20,alu=0xa7b1b3,white=0xe9e8e2,slate=0x47555d
 const cube=new T.BoxGeometry,rod=new T.CylinderGeometry(.5,.5,1,10),wheel=new T.CylinderGeometry(.5,.5,1,8,1,false).rotateX(PI/2)
 const rim=new T.CylinderGeometry(.5,.5,1,32).rotateX(PI/2)
 const panels=new Map(),paints=new Map()
 const inset=new T.PlaneGeometry()
 // Low-amplitude orange peel on the moulded ABS catches a grazing light.
 const dots=new Uint8ClampedArray(128*128*4)
 let seed=921
 for(let i=0;i<dots.length;i+=4){
  seed=Math.imul(seed,1664525)+1013904223>>>0
  dots[i]=dots[i+1]=dots[i+2]=178+(seed>>>26)
  dots[i+3]=255
 }
 const tooth=microfacet(dots,128,128,3,2,.38,.67,.25)
 const shell=texturedFinish({vertexColors:true},tooth)
 const glaze=texturedFinish({vertexColors:true,roughness:.49},tooth)
 // Fired glaze has only a fraction of the orange peel of moulded ABS.
 glaze.normalScale.setScalar(.44)
 // The same satin finish appears on drawer pulls, exposed shafts and leg extrusions.
 // Brushing follows the metal in object UV space even when a desk folds
 // or a chair is thrown. Use a tiny mipmapped strip, shared by all metals.
 const lines=new Uint8Array(64*128*4)
 for(let y=0;y<128;y++){
  seed=Math.imul(seed,1664525)+1013904223>>>0
  const streak=139+(seed>>>26)+(y%37===0?42:0)
  for(let x=0;x<64;x++){
   const i=(y*64+x)*4
   seed=Math.imul(seed,1664525)+1013904223>>>0
   lines[i]=lines[i+1]=lines[i+2]=streak+(seed>>>28);lines[i+3]=255
  }
 }
 const polish=microfacet(lines,64,128,2,2,.35,.375,.35)
 const satin=texturedFinish({vertexColors:true,metalness:.63},polish)
 for(const [mat,gloss] of [[shell,.04],[glaze,.13]]){
  const finish=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'sealed-finish-'+gloss
  mat.onBeforeCompile=s=>{
   finish(s)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float edge=1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
    float white=(1.-smoothstep(.02,.32,abs(ray.y-.19)))*(1.-smoothstep(.31,.97,abs(ray.x)));
    float shine=(1.-smoothstep(.01,.062,abs(ray.y-.728)));
    outgoingLight+=vec3(.77,.86,1.)*(.42*white+shine*.54+edge*edge)*${gloss};
    #include <opaque_fragment>`)
  }
 }

 const brushed=satin.onBeforeCompile
 satin.onBeforeCompile=shader=>{
  brushed(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
   float strip = 1.-smoothstep(.015,.22,abs(r.y-.48));
   float rolloff = pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
   float brush=.38-roughnessFactor;
   outgoingLight*=(.74+.21*smoothstep(-.36,.34,r.y))*(1.+.29*brush);
   outgoingLight+=vec3(.93,.98,1.)*((.21+.28*brush)*strip+.12*rolloff);
   #include <opaque_fragment>`)
 }
 // Thread orientation alternates in adjacent tufts. Muted warp and weft
 // variations keep the fabric readable after mipmapping on small screens.
 const swatch=document.createElement('canvas')
 swatch.width=swatch.height=256
 const weave=swatch.getContext('2d')
 weave.fillStyle='#848484';weave.fillRect(0,0,256,256)
 for(let y=0;y<256;y+=4)for(let x=0;x<256;x+=4){
  const warp=(x+y)%8,shade=Math.round(213+16*sin(x*1.75)+12*cos(y*2.01)+9*cos((x+y)*.36))
  seed=Math.imul(seed,1664525)+1013904223>>>0
  const dye=shade+(seed>>>27)-15
  weave.fillStyle='rgb('+dye+','+dye+','+dye+')'
  weave.fillRect(x,y,warp?3:4,warp?4:3)
  weave.fillStyle='#ffffff77';weave.fillRect(x+1,y+1,warp?1:3,warp?3:1)
 }
 const thread=new T.CanvasTexture(swatch)
 thread.wrapS=thread.wrapT=T.RepeatWrapping;thread.repeat.set(2,2);thread.anisotropy=4
 const pile=microfacet(weave.getImageData(0,0,256,256).data,256,256,2,2,.4,.845,.19)
 const cloth=texturedFinish({map:thread,vertexColors:true},pile)
 paintOffice=office=>{
  art.repaint(office)
  cloth.color.setHex(office.fabric)
 }
 // Upholstery has a fibre sheen at grazing angles and a softer,
 // darker fade towards the welt. Partitions use the same tightly woven cloth.
 cloth.customProgramCacheKey=()=>'upholstery-twill'
 const twill=cloth.onBeforeCompile
 cloth.onBeforeCompile=s=>{
  twill(s)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
   vec2 st=vMapUv*.5;
   // Folded hems and short stitches fade below a pixel on distant chairs.
   vec2 folded=abs(fract(st)-.5);
   float margin=max(folded.x,folded.y);
   vec2 aa=fwidth(st);
   float blend=1.-smoothstep(.006,.022,max(aa.x,aa.y));
   float threadPos=(folded.x>folded.y?st.y:st.x)*54.;
   float threadMask=smoothstep(.08,.23,fract(threadPos))*(1.-smoothstep(.65,.86,fract(threadPos)));
   float welt=1.-smoothstep(.002,.009,abs(margin-.442));
   outgoingLight*=1.-.14*smoothstep(.435,.501,margin)-.3*blend*welt;
   outgoingLight+=diffuseColor.rgb*(.32*edge*edge+.76*blend*welt*threadMask);
   outgoingLight+=vec3(.025,.028,.031)*edge*edge*edge;
   #include <opaque_fragment>`)
 }
 function solid(ink,x,y,z,w,h,d,shape=cube){
  if(ink.isMaterial)return mesh(owner,ink,x,y,z,w,h,d,shape)
  // Cache each shape/colour pair. The outer batch transforms a clone of the geometry.
  if(!paints.has(shape))paints.set(shape,new Map)
  const colors=paints.get(shape)
  if(!colors.has(ink)){
   const g=shape.clone(),n=g.attributes.position.count,values=new Float32Array(3*n)
   const tint=new T.Color(ink)
   const normal=g.attributes.normal
   const foliage=shape===leaf||shape===underside
   for(let i=0;i<n;i++){
    // Slightly darken the underside and unexposed return edges.
    let amount=.965+.035*normal.getY(i)-.13*Math.max(0,-normal.getY(i))
    if(foliage){
     // Midrib and margin colours follow the curved leaf vertices.
     amount*=(1.12-.71*g.attributes.uv.getY(i))*(i%3===1?1.22:.79)
    }
    values[i*3]=tint.r*amount;values[i*3+1]=tint.g*amount;values[i*3+2]=tint.b*amount
   }
   g.setAttribute('color',new T.BufferAttribute(values,3))
   if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i))
   colors.set(ink,g)
  }
  return mesh(owner,ink===alu?satin:enamel,x,y,z,w,h,d,colors.get(ink))
 }
 function image(region,x,y,z,w,h,yaw=0,pitch=0,angle=0,material=art.paper){
  if(!panels.has(region)){
   const plane=region===art.clock?new T.CircleGeometry(.5,32):new T.PlaneGeometry(),uv=plane.attributes.uv,[l,t,a,b]=region
   const {width,height}=material.map.image
   for(let j=0;j<uv.count;j++)uv.setXY(j,(l+2+uv.getX(j)*(a-4))/width,1-(t+2+(1-uv.getY(j))*(b-4))/height)
   panels.set(region,plane)
  }
  const m=mesh(owner,material,x,y,z,w,h,1,panels.get(region))
  m.rotation.set(pitch,yaw,angle,'YXZ')
  return m
 }
 const cushion=upholsteredFoam(),seatBack=upholsteredFoam(true)
 const pads=new RoundedBoxGeometry(.067,.041,.29,1,.017)
 const piping=new T.TubeGeometry(new T.CatmullRomCurve3([
  [-.22,.075,-.19],[-.234,.074,.12],[-.199,.073,.223],[.199,.073,.223],
  [.234,.074,.12],[.22,.075,-.19],[.19,.073,-.221],[-.19,.073,-.221]
 ].map(v=>new T.Vector3(...v)),true,'catmullrom',.18),28,.0027,4,true)
 function chair(x,z,id){
  begin()
  const fabric=[0x34454d,0x43535a,0x364552,0x333c43][id%4]
  solid(fabric,x,.475,z,1,1,1,cushion).material=cloth
  solid(fabric,x,.818,z+.232,1,1,1,seatBack).material=cloth
  solid(0x61727a,x,.436,z,1,1,1,piping)
  solid(black,x,.401,z,.28,.068,.256)
  solid(steel,x,.18,z,.084,.24,.084,rod)
  solid(black,x,.262,z,.092,.026,.092,rod)
  solid(steel,x,.357,z+.069,.157,.051,.112)
  solid(alu,x-.144,.386,z+.061,.125,.012,.012).rotation.z=.17
  solid(black,x-.203,.371,z+.062,.089,.022,.062).rotation.z=.17
  solid(alu,x,.34,z,.053,.123,.053,rod)
  solid(steel,x,.572,z+.244,.067,.368,.059).rotation.x=.12
  solid(black,x,.744,z+.258,.303,.055,.032)
  // The lumbar adjuster and detents are part of the same chair rig.
  solid(slate,x,.73,z+.284,.048,.15,.016)
  solid(black,x,.734,z+.293,.037,.131,.006)
  for(let j=-2;j<=2;j++)solid(steel,x,.725+j*.017,z+.297,.022,.005,.003)
  solid(steel,x,.766,z+.3,.077,.026,.018)
  solid(alu,x,.768,z+.31,.052,.003,.003)
  solid(0xa47949,x+.161,1.024,z+.264,.03,.043,.009).rotation.set(-.13,-.31,0)
  solid(0xe4c499,x+.161,1.031,z+.27,.019,.002,.001).rotation.set(-.13,-.31,0)
  for(const j of [-1,1]){
   solid(black,x+j*.277,.669,z,1,1,1,pads)
   solid(steel,x+j*.274,.534,z,.034,.245,.074)
   solid(steel,x+j*.226,.415,z,.126,.031,.059)
   solid(slate,x+j*.081,.803,z+.261,.029,.267,.027).rotation.set(.14,0,-j*.68)
   solid(alu,x+j*.274,.588,z,.03,.093,.057)
   solid(alu,x+j*.109,.809,z+.277,.012,.012,.005,wheel)
   solid(0x121a1e,x+j*.109,.809,z+.28,.007,.0018,.002).rotation.z=.65
   solid(0x151e22,x+j*.283,.611,z+.038,.018,.017,.007)
  }
  for(let j=0;j<5;j++){
   const a=j*tau/5+sin(id%4)*.55,s=sin(a),c=cos(a)
   solid(steel,x+s*.146,.107,z+c*.146,.045,.041,.31).rotation.set(.196,a,0,'YXZ')
   solid(black,x+s*.294,.073,z+c*.294,.035,.037,.035,rod)
   solid(black,x+s*.294,.041,z+c*.294,.081,.081,.055,wheel).rotation.y=a+1.13
   solid(slate,x+s*.294,.041,z+c*.294,.049,.049,.058,wheel).rotation.y=a+1.13
  }
  loose('chair','의자',x,.558,z,.33,.558,.334,id%4)
 }
 const monitorBack=new RoundedBoxGeometry(.808,.479,.044,1,.011)
 const keyboard=new RoundedBoxGeometry(.459,.018,.152,1,.007)
 const mouse=new T.SphereGeometry(.5,10,5)
 const cable=new T.TubeGeometry(new T.CatmullRomCurve3([
  [-.121,.79,-.281],[-.103,.789,-.349],[-.175,.801,-.35],[-.206,.705,-.39],[-.18,.39,-.355],[-.51,.315,-.35],[-.682,.585,-.34]
 ].map(v=>new T.Vector3(...v))),16,.006,5)
 const charger=new T.TubeGeometry(new T.CatmullRomCurve3([
  [.513,.791,.095],[.501,.788,.146],[.442,.789,.112],[.428,.789,-.058],[.362,.787,-.205],[.212,.788,-.312],[.044,.787,-.326],[-.144,.79,-.33],[-.178,.787,-.352]
 ].map(v=>new T.Vector3(...v))),26,.0026,5)
 // Studio tabletops have a small eased edge and different slices of the oak sheet.
 const tops=Array.from({length:4},(_,i)=>{
  const g=new RoundedBoxGeometry(2.06,.055,.98,1,.007)
  const uv=g.attributes.uv
  for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)+.31*i,uv.getY(k)+.27*i)
  g.setIndex(Array.from({length:uv.count},(_,j)=>j))
  return g
 })
 const divider=new RoundedBoxGeometry(2.036,.524,.038,1,.013)
 for(let k=0;k<divider.attributes.uv.count;k++)divider.attributes.uv.setX(k,divider.attributes.uv.getX(k)*4)
 // Over-ear headphones on a weighted stand in selected work bays.
 const headband=new T.TubeGeometry(new T.CatmullRomCurve3([
  [-.088,.148,0],[-.09,.197,0],[-.065,.247,0],[0,.271,0],
  [.065,.247,0],[.09,.197,0],[.088,.148,0]
 ].map(p=>new T.Vector3(...p))),20,.007,6)
 const pad=new T.TorusGeometry(.036,.011,6,20).rotateY(PI/2)
 const cup=new T.CylinderGeometry(.5,.45,1,20).rotateZ(PI/2)
 function headphones(x,z,light){
  const casing=light?0xbcc0bd:0x25292e,cushion=light?0x777872:0x171b1e
  solid(steel,x,.787,z,.135,.009,.135,band)
  solid(alu,x,.914,z,.012,.25,.012,rod)
  solid(steel,x,1.039,z,.068,.010,.043)
  solid(casing,x,.7825,z,1,1,2.064,headband)
  for(const s of [-1,1]){
   solid(alu,x+s*.088,.916,z,.004,.054,.015)
   solid(casing,x+s*.092,.891,z,.023,.097,.084,cup)
   solid(alu,x+s*.105,.891,z,.003,.074,.063,cup)
   solid(casing,x+s*.107,.891,z,.003,.068,.057,cup)
   solid(cushion,x+s*.072,.891,z,.021,.084,.072,cup).material=cloth
   solid(cushion,x+s*.066,.891,z,1,1.09,.935,pad)
  }
 }
 const caps=[],coords=[],indices=[]
 // A single indexed mesh per keyboard keeps the fine print above each keycap
 // without introducing a draw call per key, or masking the gaps between keys.
 const keyRows=[]
 for(let j=0;j<5;j++)for(let k=0;k<(j===4?10:16);k++){
  const space=j===4&&k===3
  const offset=j===4?(k>3?6:space?3:0):0
  const x=-.21+(k+offset)*.028,z=.132+j*.027,half=space?.096:.012
  keyRows.push({x,z,width:2*half,ink:j===0&&!k?0xbb6944:slate})
  if(space)continue
  const start=caps.length/3
  for(const [sx,sz] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
   caps.push(x+sx*(half-.001),.81635,z+sz*.01)
   coords.push((art.legends[0]+27*k+13.5+sx*11.5)/1536,1-(art.legends[1]+24*j+12+sz*10.7)/1536)
  }
  indices.push(start,start+1,start+2,start,start+2,start+3)
 }
 const keyFaces=new T.BufferGeometry()
 keyFaces.setAttribute('position',new T.Float32BufferAttribute(caps,3))
 keyFaces.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 keyFaces.setIndex(indices);keyFaces.computeVertexNormals()
 function desk(x,z,id,station){
  const table=stations.find(s=>s.x===x&&s.z===z)
  // Only build two extra groups per desk. All details still batch by finish.
  const first=room.children.length
  const trim=[0x5a6a71,0x46606a,0x75858a,0x777b77][station>>2]
  solid(oak,x,.755,z,1,1,1,tops[(id*3+Math.floor(id/4))%4])
  solid(0x886442,x,.737,z+.49,2.044,.005,.003)
  solid(0xdeb889,x,.775,z+.4905,2.044,.002,.002)
  solid(slate,x,.676,z-.26,1.87,.073,.26)
  for(const s of [-1,1]){
   for(const k of [-1,1])solid(alu,x+s*.94,.374,z+k*.39,.062,.72,.051)
   solid(steel,x+s*.94,.028,z,.078,.047,.846)
   solid(alu,x+s*.94,.683,z,.073,.064,.854)
  }
  const frameEnd=room.children.length
  // Pedestal drawers with recessed pulls and a lock.
  solid(0x888f8e,x+.65,.364,z+.08,.471,.643,.706)
  solid(steel,x+.65,.023,z+.08,.422,.046,.643)
  for(let j=0;j<3;j++){
   const y=.156+.208*j
   solid(0xd4d6d2,x+.65,y,z+.439,.462,.2,.025)
   solid(slate,x+.65,y+.049,z+.453,.204,.027,.008)
   solid(alu,x+.65,y+.057,z+.46,.212,.014,.023)
   solid(0x939da0,x+.65,y+.037,z+.456,.174,.0015,.003)
   for(const sign of [-1,1])solid(steel,x+.65+sign*.085,y+.047,z+.461,.006,.006,.003,wheel)
  }
  solid(alu,x+.828,.619,z+.454,.023,.023,.009,wheel)
  solid(black,x+.828,.619,z+.462,.003,.013,.004)
  const drawerEnd=room.children.length
  solid(trim,x,1.011,z-.47,1,1,1,divider).material=cloth
  solid(alu,x,1.274,z-.47,2.035,.009,.028)
  for(const s of [-1,1]){
   solid(steel,x+s*.994,1.02,z-.489,.0025,.459,.002)
   solid(steel,x+s*.881,.813,z-.491,.045,.127,.009)
   solid(alu,x+s*.881,.832,z-.497,.009,.009,.004,wheel)
  }
  const aisle=station<8?1:-1
  const marker=x+aisle*.844
  solid(steel,marker,1.188,z-.49,.117,.073,.009)
  solid(alu,marker,1.188,z-.495,.109,.066,.003)
  image(art.markers[station],marker,1.188,z-.497,.098,.060,PI)
  // The aisle face has a narrow document holder. The printed job tickets
  // use the shared atlas and travel with the divider when a desk collapses.
  if(id%3!==2){
   const px=x+aisle*(id%2?.561:.446)
   solid(steel,px,.988,z-.494,.294,.148,.01)
   solid(0xeae5d9,px-.007,1.052,z-.507,.258,.19,.011).rotation.z=.044
   solid(id%2?0xe6a95b:0x81989d,px+.068,1.153,z-.512,.071,.033,.004)
   image(art.tickets[id%2],px,1.046,z-.515,.261,.178,PI)
   solid(slate,px,.95,z-.527,.295,.08,.014)
   solid(alu,px,.989,z-.536,.294,.006,.003)
   for(const j of [-1,1])solid(slate,px+.145*j,.95,z-.51,.006,.08,.04)
  }else{
   const px=x+aisle*.602
   image(art.tickets[station%2],px,1.069,z-.491,.194,.135,PI,0,.071*aisle)
   solid(0xc7a375,px,1.134,z-.494,.069,.019,.004).rotation.z=-.086
  }
  solid(0x333e42,x-.725,.705,z-.258,.22,.09,.238)
  solid(black,x,0,z,1,1,1,cable)
  // A loose USB lead curves back into the cable grommet, independent
  // of the movable monitor and its stand.
  solid(steel,x-.119,.79,z-.277,.021,.014,.029)
  solid(black,x-.119,.79,z-.297,.012,.011,.019)
  solid(black,x-.119,.794,z-.255,.009,.002,.003)
  solid(alu,x-.119,.79,z-.258,.013,.006,.012)
  solid(alu,x-.184,.784,z-.35,.098,.005,.098,band)
  solid(steel,x-.184,.787,z-.35,.086,.002,.086,band)
  solid(black,x-.192,.788,z-.35,.042,.002,.042,rod)
  begin()
  solid(steel,x,.791,z-.18,.286,.015,.209)
  solid(black,x,.785,z-.18,.263,.005,.186)
  solid(alu,x,.799,z-.18,.281,.002,.202)
  solid(slate,x,.951,z-.229,.057,.313,.068)
  solid(alu,x,.925,z-.264,.039,.169,.005)
  solid(black,x,1.205,z-.2,1,1,1,monitorBack).material=shell
  solid(steel,x,1.205,z-.196,.809,.462,.005)
  image(art.monitors[id%4],x,1.207,z-.177,.785,.448,0,0,0,art.display)
  solid(0xa4c9ba,x+.368, .974,z-.177,.013,.005,.003)
  solid(steel,x,1.181,z-.233,.408,.236,.044)
  solid(black,x,1.154,z-.259,.116,.107,.016)
  for(const i of [-1,1])for(const j of [-1,1]){
   solid(alu,x+i*.046,1.154+j*.043,z-.267,.009,.009,.004,wheel)
   solid(black,x+i*.046,1.154+j*.043,z-.269,.006,.0015,.001)
  }
  image(art.serial,x-.134,1.159,z-.256,.12,.034,PI)
  image(art.brand,x,1.365,z-.223,.164,.027,PI)
  for(const j of [-1,1]){
   for(let k=0;k<6;k++)solid(black,x+j*.119,1.218+k*.013,z-.256,.149,.005,.004)
   solid(black,x+j*.126,1.107,z-.256,.124,.03,.004)
   for(let k=0;k<4;k++){
    solid(slate,x+j*(.085+k*.027),1.11,z-.259,.021,.011,.005)
    solid(k===1?0x3c6784:0x080b10,x+j*(.085+k*.027),1.11,z-.262,.017,.007,.002)
   }
  }
  if(id%4===1){
   solid(steel,x-.093,1.445,z-.21,.065,.028,.035)
   solid(black,x-.093,1.469,z-.204,.118,.045,.043)
   solid(alu,x-.093,1.469,z-.18,.032,.032,.007,wheel)
   solid(black,x-.093,1.469,z-.175,.023,.023,.007,wheel)
   solid(0x87c9c1,x-.058,1.469,z-.18,.005,.005,.004)
  }
  loose('monitor','모니터',x,1.114,z-.2,.404,.332,.125,id%4,
   {display:art.display,screen:art.monitors[id%4]})
  if(id%3!==1){
   solid([slate,0x3f4d58,0x373f44,0x5c5550][id%4],x+.046,.784,z+.2,.832,.003,.361).material=cloth
   solid(0x708088,x+.046,.7856,z+.375,.819,.0005,.0016)
  }
  if(!table?.laptop){
  solid(black,x,.795,z+.186,1,1,1,keyboard)
  for(const key of keyRows)solid(key.ink,x+key.x,.81,z+key.z,key.width,.012,.022)
  solid(art.paper,x,0,z,1,1,1,keyFaces)
  }
  solid(steel,x+.342,.799,z+.207,.071,.049,.123,mouse).rotation.y=-.12
  solid(0x20272b,x+.344,.821,z+.189,.0025,.0018,.035).rotation.y=-.12
  solid(0x1a2428,x+.337,.821,z+.236,.008,.003,.009,mouse)
  solid(alu,x+.211,.804,z+.136,.011,.001,.003)
  for(let k=0;k<3;k++)solid(k?0x364745:0x89c4ae,x+.132+k*.013,.806,z+.108,.005,.002,.003)

  solid(black,x+.345,.822,z+.192,.008,.007,.019)
  // A bent sheet-steel support at each end of the loose book row.
  for(const dir of [-1,1]){
   const bx=x+.7115+dir*.129
   solid(slate,bx,.862,z-.281,.003,.158,.145)
   solid(alu,bx,.942,z-.281,.004,.002,.144)
   solid(slate,bx+dir*.015,.784,z-.281,.03,.003,.145)
  }
  // Personal pin-ups, paper proofs and standing samples, clear of the loose books.
  const print=id%2?art.print:art.brief
  if(id%3===0)image(print,x-.683,1.074,z-.449,.417,.166,0,0,-.035)
  else{
   image(id%2?art.palette:art.posters[id%3],x-.82,1.089,z-.449,.179,.237,0,0,.047)
   for(let k=0;k<(id%2?1:2);k++){
    const px=x-.63+k*.118
    solid([0xe8bb81,0xf8d86b,0x97cab9][(id+k)%3],px,1.106,z-.446,.109,.114,.005).rotation.z=sin(k+id)*.14
    solid(0xaa764a,px,1.151,z-.442,.011,.011,.01,wheel)
   }
  }
  if(id%3!==1)image(id%2?art.palette:art.posters[(station+1)%3],x+.869,1.119,z-.448,.135,.17,0,0,-.07)
  if(id%4===0||id%4===3){
   if(id===0||id===4||id===11)headphones(x-.855,z-.29,id===0)
   solid(id%4?steel:alu,x-.596,.849,z-.292,.102,.131,.102,rod)
   solid(black,x-.596,.916,z-.292,.092,.003,.092,rod)
   for(let j=0;j<6;j++)solid([black,0xcd724a,alu][j%3],x-.596+sin(j*4)*.031,.943,z-.292+cos(j*4)*.031,.009,.127+.021*sin(j),.009).rotation.z=-.29*sin(j*4)
  }else if(id%4===2)plant(x-.67,.783,z-.285,.25,id)
  else{
   for(let j=0;j<3;j++){
    solid(j===1?0x555f6b:white,x-.71,.797+j*.024,z-.26,.319,.023,.204).rotation.y=.03*j
   }
   image(print,x-.71,.858,z-.26,.288,.147,.06,-PI/2)
  }
  if(id%2===0){
   const a=id%4?-.24:.11
   solid(id%4?alu:black,x+.533,.791,z+.015,.083,.013,.159).rotation.y=a
   solid(black,x+.533,.798,z+.015,.081,.003,.155).rotation.y=a
   if(id%5!==0)image(art.phones[id%4?1:0],x+.533,.8,z+.015,.075,.148,a,-PI/2)
   if(id%4){
    solid(id>7?white:black,x,0,z,1,1,1,charger)
    solid(id>7?white:black,x+.512,.791,z+.1,.013,.006,.018).rotation.y=a
   }
  }else if(id%3!==0){
   // A colour strip and a pencil laid beside the monitor base.
   image(art.palette,x+.449,.783,z-.225,.112,.164,.132*cos(id),-PI/2)
   solid(id%4===1?0xb75e35:steel,x+.344,.788,z-.201,.008,.164,.008,rod).rotation.set(PI/2,0,.17)
  }
  if(table&&batch){
   const top=table.top=new T.Group(),legs=table.legs=new T.Group()
   const pedestal=table.pedestal=new T.Group()
   top.position.set(x,.755,z);legs.position.set(x,.365,z);pedestal.position.set(x+.65,.36,z)
   const fixed=room.children.slice(first)
   // The first four meshes are the slab, moulding and cable tray.
   fixed.forEach((m,index)=>{
    const i=index+first
    const g=index<4||i>=drawerEnd?top:i<frameEnd?legs:pedestal
    m.position.sub(g.position);g.add(m)
   })
   for(const g of [top,legs,pedestal]){batch(g);room.add(g)}
  }
 }
 // Curved leaves with a central vein, a raised tip and a darker underside.
 const leaf=new T.PlaneGeometry(1,1,2,6),lp=leaf.attributes.position
 for(let j=0;j<7;j++){
  const t=j/6
  for(let k=-1;k<=1;k++){
   lp.setXYZ(j*3+k+1,k*(.011+.104*sin(PI*t)),t*1.38-.66*t**3-(k?.026:0),t*t*.466)
  }
 }
 leaf.computeVertexNormals()
 const underside=leaf.clone()
 for(let i=0;i<underside.index.count;i+=3){
  const a=underside.index.getX(i+1)
  underside.index.setX(i+1,underside.index.getX(i+2))
  underside.index.setX(i+2,a)
 }
 underside.computeVertexNormals()
 // Open the rim so the soil and gravel stay visible above the glazed foot.
 const ceramic=new T.CylinderGeometry(.5,.397,1,24,1,true)
 const mouth=new T.TorusGeometry(.214,.013,6,28).rotateX(PI/2)
 const band=new T.CylinderGeometry(.5,.5,1,24)
 function plant(x,y,z,size,id){
  begin()
  id=Math.abs(id)%2
  const pot=id?0xb79f81:0xe0ddd0
  const glazed=(...a)=>{solid(...a).material=glaze}
  glazed(pot,x,y+.248*size,z,.433*size,.45*size,.433*size,ceramic)
  glazed(pot,x,y+.016*size,z,.35*size,.032*size,.35*size,band)
  glazed(pot,x,y+.47*size,z,size,size,size,mouth)
  glazed(0x6c7169,x,y+.122*size,z,.37*size,.014*size,.37*size,band)
  glazed(0x6c7169,x,y+.164*size,z,.38*size,.005*size,.38*size,band)
  solid(0x473729,x,y+.456*size,z,.43*size,.012*size,.43*size,band)
  for(let j=0;j<15;j++){
   const a=j*2.4,u=size*(.13+.048*sin(j))
   solid([0x927862,0x655442,0xb99975][j%3],x+u*cos(a),y+.46*size,z+u*sin(a),.041*size,.029*size,.053*size,mouse)
  }
  for(let j=0;j<(size<.5?7:15);j++){
   const a=j*2.4+id,u=size*(.73+.12*sin(j*7+id)+j*.022)
   for(const side of [leaf,underside]){
    const color=side===leaf?[0x4b7240,0x48774b,0x315f3f][j%3]:0x305438
    solid(color,x,y+.452*size,z,u,u,u,side).rotation.set(.44-j*.041,a,.13*cos(j*27),'YXZ')
   }
  }
  loose('pot','화분',x,y+.618*size,z,.231*size,.618*size,.231*size,[size,id].join('/'),{size})
 }
 let id=0
 for(const x of [-4.25,-2.17,2.17,4.25])for(const z of [-4.8,-1.35,2.1,5.55]){
  // Balance the four active projects along both axes while keeping the
  // monitor geometry, its screen atlas and its breakable variant in sync.
  if(x===-2.17&&z===5.55){id++;continue}
  const style=[1,3,0,2,0,1,2,3,2,0,3,1,3,2,1,0][id]
  desk(x,z,style+4*Math.floor(id/4),id);chair(x,z+.95,id);id++
  if(id%3===0)yield [30+id/3,'책상과 의자 배치 중']
 }
 for(const side of [-1,1]){
  const yaw=-side*PI/2
  // Keep the travel lane clear. Only the shallow cabinetry and planting occupy floor space.
  const wall=(ink,u,y,v,w,h,d)=>solid(ink,(6.95-v)*side,y,u*side,d,h,w)
  const print=(region,u,y,v,w,h,a=0)=>image(region,(6.95-v)*side,y,u*side,w,h,yaw,0,a)
  const framed=(region,u,y,w,h)=>{
   wall(steel,u,y,.026,w+.04,h+.04,.05)
   wall(white,u,y,.052,w,h,.009)
   print(region,u,y,.058,w-.067,h-.067)
  }
  wall(slate,0,.072,.279,8.01,.14,.49)
  wall(oak,0,1.329,.3,8.09,.032,.61)
  for(let j=-3;j<=3;j++){
   const u=j*1.15
   wall(0x747c7b,u,.722,.281,1.148,1.177,.564)
   for(const k of [-1,1]){
    wall(0xc9cdcb,u+k*.285,.721,.573,.563,1.17,.027)
    wall(steel,u+k*.061,.92,.61,.022,.145,.027)
    wall(alu,u+k*.061,.92,.624,.012,.139,.006)
    // Recessed base vents and a cylinder on each lockable door.
    for(let r=0;r<4;r++)solid(0x61686a,(6.95-.588)*side,.228+r*.017,(u+k*.285)*side,.281,.005,1,inset).rotation.y=yaw
    if(k>0){
     solid(alu,(6.95-.593)*side,.787,(u+.061)*side,.018,.024,.024,rod).rotation.z=PI/2
     wall(steel,u+.061,.787,.606,.003,.012,.003)
    }
   }
   print(art.spine,u-.381,1.18,.589,.167,.055)
   if((j+side)%3===0){
    for(let i=0;i<5;i++){
     const h=.292+.056*cos(i*8)
     wall([slate,white,0x9a5039,0x254352,0x767c77][i],u-.29+.081*i,1.345+h/2,.239,.079,h,.276)
     wall(0xe3dcce,u-.29+.081*i,1.435,.379,.055,.089,.004)
     wall(black,u-.29+.081*i,1.439,.382,.043,.005,.002)
    }
    wall(white,u+.179,1.423,.256,.398,.156,.292)
    wall(slate,u+.179,1.429,.402,.091,.023,.004)
   }
  }
  for(const z of [-6,6])plant(side*6.293,0,z,.89,z+side)
  plant(side*1.53,0,-6.2,.44,side+1)
  plant(side*6.653,1.345,-side*3.735,.613,side)
  if(side<0){
   framed(art.board,-1.33,2.404,2.81,1.47)
   wall(alu,-1.33,1.658,.089,2.85,.036,.175)
   for(let j=0;j<3;j++)wall([black,0xb04d3e,0x326890][j],-1.372+j*.203,1.691,.136,.167,.017,.017)
   for(let j=0;j<3;j++)framed(art.posters[j],1.03+j*1.08,2.414,.956,1.35)
   const clock=solid(steel,side*6.908,2.53,side*4.57,.563,.563,.066,rim)
   clock.rotation.y=yaw
   print(art.clock,4.57,2.53,.078,.517,.517)
   for(let j=0;j<3;j++){
    const shape=j===0?art.print:j===1?art.brief:art.palette
    print(shape,-3.409+j*.028,2.777-j*.368,.012,.476,j===2?.504:.215,.021*sin(j*5))
   }
  }else{
   // A mounted pin-up grid with taped proofs, swatches and staggered presentation boards.
   wall(steel,0,2.391,.026,5.877,1.53,.05)
   wall(0x947458,0,2.391,.053,5.805,1.459,.018)
   for(let j=0;j<3;j++){
    const u=-2.443+j*1.839
    print(art.posters[2-j],u,2.41,.074,.714,.999,.051*cos(j*4))
    print(art.palette,u+.672,2.555,.076,.438,.577,-.081)
    print(j%2?art.print:art.brief,u+.897,2.006,.079,.802,.314,.033)
    print(art.posters[(j+1)%3],u+1.077,2.691,.069,.258,.354,.042)
    wall(0xe1cf9e,u,2.918,.082,.181,.058,.007)
    for(let k=0;k<2;k++)wall(k?0xe6d278:0xe19d72,u+1.352,2.517+k*.227,.081,.197,.186,.01)
   }
   for(const j of [-1,1])framed(art.posters[j+1],j*4.362,2.392,1.026,1.411)
  }
 }
}
