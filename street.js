import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {glazing,brushedMetal} from './surfaces.js'

// Generated once on first arrival in the lobby. Each static zone is batched
// separately. Only the sliding leaves and interior lighting change in play.
export function* buildStreet({scene,mesh,batch,city,oak,oval,group}){
 const root=group(scene),paving=group(root),row=group(root),house=group(root)
 const b=(...a)=>mesh(paving,...a),f=(...a)=>mesh(row,...a),h=(...a)=>mesh(house,...a)
 root.visible=false
 const steel=brushedMetal(0x727e85),coal=0x233039,cream=0xf0e5d6,stain=0x614738
 const warm=new T.MeshBasicMaterial({color:0xffe2ae}),day=new T.MeshBasicMaterial({color:0xe4f6fb})
 const tube=new T.CylinderGeometry(.5,.5,1,12),rounded=new RoundedBoxGeometry(1,1,1,2,.13)
 const bulb=new T.SphereGeometry(.5,9,6)
 const leaf=new T.IcosahedronGeometry(.5,1)
 let seed=3407
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function paint(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 function sign(parent,text,x,y,z,w,h,back='#132a36',ink='#f5d298',angle=0){
  const cv=paint(768,Math.max(90,Math.round(768*h/w)),(g,W,H)=>{
   g.fillStyle=back;g.fillRect(0,0,W,H)
   g.fillStyle=ink;g.font='800 '+Math.round(H*.58)+'px Pretendard,Arial,sans-serif'
   g.textAlign='center';g.textBaseline='middle';g.fillText(text,W*.5,H*.544,W*.90)
  })
  const label=mesh(parent,new T.MeshBasicMaterial({map:cv}),x,y,z,w,h,.044)
  label.rotation.y=angle
 }
 function stone(color,scale,w,d,slabs){
  const grain=paint(384,384,(g,W,H)=>{
   const a=g.createImageData(W,H)
   for(let i=0;i<a.data.length;i+=4){
    const n=197+scale*(random()-.5)+6*Math.sin(((i>>2)%W)*.32)
    a.data[i]=n;a.data[i+1]=n;a.data[i+2]=n;a.data[i+3]=255
   }
   g.putImageData(a,0,0)
   if(slabs){
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     g.fillStyle='rgba(20,30,40,'+(.025+random()*.095)+')'
     g.fillRect(i*96,j*96,96,96)
     g.fillStyle='#232f3982';g.fillRect(i*96,j*96,96,1.7);g.fillRect(i*96,j*96,1.7,96)
     g.fillStyle='#ffffff6c';g.fillRect(i*96,j*96+2,96,1)
    }
   }
  })
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(w/2.4,d/2.4)
  return new T.MeshPhongMaterial({color,map:grain,bumpMap:grain,bumpScale:slabs?.005:.015,shininess:slabs?25:49,specular:slabs?0x393435:0x615753})
 }
 // A ground-level panorama behind the rooflines, clear of the full route.
 const horizon=new T.PlaneGeometry()
 for(const [x,z,a] of [[-34,-54,Math.PI/2],[52,-54,-Math.PI/2],[8,-87,0]]){
  b(city,x,11,z,109,43,1,horizon).rotation.y=a
 }
 const clear=glazing(false,city.map)
 for(const j of [-1,1]){
  b(steel,4+j*1.03,1.42,-41.5,.08,2.84,.32)
  b(coal,j*12,3.86,-40.99,9.2,7.72,1)
  b(0x485a65,j*12,1.8,-41.594,8.9,3.22,.21)
 }
 b(coal,0,9.61,-40.85,15,12,.99)
 for(let level=0;level<4;level++){
  b(0x455c70,0,5.14+level*2.88,-41.412,14.95,2.25,.04)
  for(let i=-7;i<8;i++)b(steel,i,5.14+level*2.88,-41.492,.048,2.27,.095)
 }
 b(coal,4,2.72,-41.48,2.26,.33,.46)
 b(day,4,2.526,-41.47,2.10,.03,.071)
 sign(paving,'나가는 곳   ·   EXIT',4,2.79,-41.21,2.34,.42,'#0e3e3a','#e8fff3')
 sign(paving,'N I N E    T O W E R',1,3.29,-41.75,6,.55,'#142736','#eaf1ef',Math.PI)
 const doors=[-1,1].map(j=>{
  const door=group(root,4+j*.5,0,-41.55)
  const q=(...a)=>mesh(door,...a)
  q(clear,0,1.26,0,.982,2.49,.025)
  for(const s of [-1,1])q(steel,s*.48,1.26,0,.037,2.53,.064)
  for(const y of [.05,1.14,2.465])q(steel,0,y,0,.975,.058,.062)
  q(day,0,1.21,0,.974,.018,.051)
  batch(door);return door
 })
 b(steel,4,.004,-41.49,2,.009,.26)
 b(stone(0xc0bcb2,41,67,6.5,true),6,-.08,-44.75,67,.16,6.5)
 b(stone(0x515967,113,67,10,false),6,-.128,-53,67,.18,10)
 b(stone(0xc0b9ae,42,67,7,true),6,-.08,-61.5,67,.16,7)
 for(const z of [-48,-58]){
  b(0xbdbab5,6,-.044,z,68,.083,.18)
  b(0xd69a38,6,-.035,z+(z===-48?-.35:.35),68,.006,.086)
  for(let j=-4;j<=11;j++)if(j!==1&&j!==2&&j!==3){
   b(steel,j*2.25,.42,z,.066,.84,.07,tube)
   for(const y of [.47,.82])b(0x354857,j*2.25+(j===0?.95:-1.1),y,z,j===0?1.9:2.25,.064,.067)
  }
  for(const y of [.47,.82])b(0x354857,6.4,y,z,.81,.064,.067)
  b(steel,6.75,.42,z,.066,.84,.07,tube)
  for(const x of [1.98,6.02]){
   b(coal,x,.43,z,.12,.86,.12,tube)
   b(warm,x,.72,z,.127,.097,.127,tube)
  }
  for(let i=0;i<36;i++)for(let j=0;j<3;j++)b(0xc79531,2.25+i*.1,.009,z+(z===-48?.32:-.32)+j*.09,.045,.018,.045,bulb)
 }
 for(let i=0;i<12;i++)b(0xeae6d8,4,-.034,-48.51-i*.81,3.77,.007,.42)
 for(let i=-6;i<=8;i++)if(i!==1)b(0xf9c15c,i*4,-.034,-53,2.45,.007,.102)
 for(const x of [1.1,6.9])b(0xf9f4e8,x,-.034,-53,.3,.007,9)
 function rail(x,z){
  b(0x8b877a,x,.26,z,2.4,.52,.94)
  b(coal,x,.11,z,2.44,.13,.975)
  for(let i=-3;i<=3;i++)b(i%2?0x425c44:0x687947,x+i*.323,.677,z,.74,.51+random()*.43,.86,leaf)
  b(0x533a2a,x,2,z,.183,3.3,.19,tube)
  for(let j=0;j<9;j++){
   const a=j*2.4
   b([0x56663b,0x92713f,0x947234,0x606e37][j%4],x+Math.cos(a)*.97,3.7+random()*1.41,z+Math.sin(a)*.91,1.91+random(),2+random(),2.21,leaf)
  }
 }
 for(const x of [.35,8.5,15,22.8])rail(x,-59.12)
 for(const x of [-4.8,10.91,25])for(let i=0;i<2;i++){
  if(x===10.91&&i||x===25&&!i)continue
  const z=i?-61.5:-44.75
  b(coal,x,.55,z,.23,1.1,6.7)
  for(let q=-3;q<=3;q++)b(q%2?0x445b40:0x516847,x,1.14,z+q*.92,.92,.73,1.2,leaf)
 }
 for(const x of [2.26,5.74]){
  b(steel,x,.46,-44.35,.175,.91,.175,tube)
  b(warm,x,.73,-44.35,.18,.117,.18,tube)
 }
 for(const x of [1.36,6.64]){
  const z=x<4?-47.75:-58.18
  b(coal,x,2.33,z,.11,4.66,.11,tube)
  b(coal,x,4.56,z,.29,.08,1.64)
  b(warm,x,4.502,z,.26,.04,1.61)
  b(coal,x,2.93,z,.51,1.09,.24,rounded)
  for(const mark of [0,1])b(mark?new T.MeshBasicMaterial({color:0x74f7be}):0x472826,x,3.15-.46*mark,z,.304,.304,.271,bulb)
 }
 yield
 function parkedCar(x,z,color,dir){
  const car=group(root,x,0,z),q=(...a)=>mesh(car,...a)
  car.rotation.y=dir
  const body=new T.MeshPhongMaterial({color,shininess:78,specular:0xafbace})
  q(body,0,.615,0,4.33,.736,1.87,rounded)
  q(0x253748,-.24,1.067,0,2.536,.81,1.707,rounded)
  q(body,-.295,1.488,0,2.219,.078,1.634,rounded)
  for(const j of [-1,1]){
   q(body,.85,1.076,1.017*j,.228,.133,.255)
   q(coal,0,.421,.936*j,3.56,.067,.022)
   q(coal,-.19,.68,.94*j,.015,.57,.02)
   q(coal,j*2.164,.55,0,.018,.267,1.19)
   q(cream,j*2.182,.54,0,.019,.136,.484)
   for(const k of [-1,1]){
    q(steel,k*.692,.844,.944*j,.225,.044,.028)
    q(coal,k*1.36,.326,1.002*j,.146,.025,.146,tube).rotation.x=Math.PI/2
   }
   q(coal,-.19,1.205,.846*j,.085,.575,.067)
   q(day,2.148,.717,.611*j,.07,.136,.51,rounded)
   q(new T.MeshBasicMaterial({color:0xdb513e}),-2.144,.71,.602*j,.056,.167,.52)
   for(const k of [-1,1]){
    q(0x1c2329,k*1.36,.326,.822*j,.67,.304,.67,tube).rotation.x=Math.PI/2
    q(0x83919b,k*1.36,.326,.955*j,.425,.078,.425,tube).rotation.x=Math.PI/2
   }
  }
  batch(car)
 }
 parkedCar(-2,-50.51,0xeee9dc,0);parkedCar(10.83,-55.38,0xb9592c,Math.PI)
 parkedCar(18,-55.4,0x5b6f92,Math.PI);parkedCar(-10,-50.5,0x405064,0)
 // Brick and pale stone shopfronts, apartment above, repeated window bays.
 for(const [x,w,clad] of [[-5,11,0x7e6258],[4,7,0xb69879],[11,7,0x938275],[20,11,0xb3a998],[30,9,0x876154]]){
  yield
  const levels=3+Math.floor(random()*3)
  f(clad,x,3.42+levels*1.38,-68.41,w-.07,2.76*levels,6.82)
  for(let j=0;j<levels;j++){
   const y=4.65+j*2.76
   f(cream,x,y-1.24,-64.914,w,.115,.21)
   for(let i=1;i<w;i+=2){
    const cx=x+i-w/2
    f(coal,cx,y,-64.949,1.56,1.83,.115)
    f(random()<.29?warm:0x4f697f,cx,y,-64.858,1.39,1.665,.026)
    f(cream,cx-.239,y,-64.826,.04,1.69,.041)
    f(cream,cx,y-.83,-64.774,1.55,.058,.27)
    if(j%2===0){
     f(steel,cx,y-.37,-64.58,1.54,.04,.056)
     for(let k=-3;k<=3;k++)f(steel,cx+k*.23,y-.64,-64.58,.026,.51,.029)
    }
   }
  }
  f(steel,x+w/2-.22,5,-64.63,.116,9.96,.116,tube)
  f(cream,x+1,3.62,-64.55,1.22,.61,.444)
  for(let n=0;n<5;n++)f(coal,x+1,3.42+n*.092,-64.319,1.05,.035,.023)
  if(x===20)continue
  f(clad,x,1.53,-66,w-.03,3.7,1.87)
  f(0x304354,x,1.34,-65.01,w-.27,2.45,.111)
  for(let i=0;i<w-1;i++){
   const cx=x+.98-w/2+i
   f(steel,cx+.5,1.38,-64.919,.041,2.53,.088)
   for(let j=0;j<3;j++){
    f(stain,cx,.45+j*.48,-64.86,.99,.054,.19)
    for(let k=-2;k<=2;k++)f([0xd49d58,0x68887c,0xeddfc2,0xd48769][(i+j+k+4)%4],cx+k*.181,.59+j*.48,-64.842,.132,.24+random()*.15,.083)
   }
  }
  f(clear,x,1.37,-64.7,w-.26,2.45,.019)
  f(x===4?0x166d6b:0x344254,x,2.69,-64.49,w-.11,.073,.91).rotation.x=.155
 }
 sign(row,'해오름 부동산',-5,3.07,-64.73,9,.59,'#303e55','#fff1d6')
 sign(row,'세탁  ·  수선',4,3.07,-64.73,6.7,.6,'#156365','#fff6e4')
 sign(row,'새봄 24시 마트',11,3.07,-64.73,6.74,.6,'#eaddc5','#a23921')
 sign(row,'고요 커피',30,3.07,-64.73,8.6,.6,'#63493c','#fff3ca')
 sign(row,'새봄빌라     16 m    →',4,2.016,-64.59,3.28,.61,'#235087','#f5faff')
 for(const j of [-1,1]){
  f(0xb5a497,20+3.23*j,1.72,-65.05,4.54,3.44,.20)
  f(0x383637,20+1*j,1.36,-64.99,.13,2.72,.28)
  f(steel,20+1.418*j,1.43,-64.846,.11,.54,.091)
  f(warm,20+1.418*j,1.43,-64.769,.082,.48,.049)
  h(cream,20+3.8*j,1.54,-68.7,.19,3.12,7.52)
  h(stain,20+3.686*j,.081,-68.7,.028,.162,7.51)
 }
 f(0xb5a497,20,3.035,-65.02,2,1,.19)
 f(coal,20,3.155,-64.47,4.32,.133,1.2)
 sign(row,'새봄빌라  101',20,2.825,-64.871,2.37,.44,'#27323a','#ffe3ae')
 const flat=group(root,20,0,-65)
 mesh(flat,0x294a4d,0,1.272,0,1.86,2.545,.09)
 for(let i=-5;i<=5;i++)mesh(flat,0x233536,i*.154,1.27,.056,.013,2.425,.036)
 mesh(flat,coal,.674,1.19,.089,.168,.39,.067,rounded)
 mesh(flat,warm,.674,1.28,.132,.105,.027,.019)
 mesh(flat,steel,.587,1.075,.158,.327,.055,.068)
 batch(flat)
 // Warm interior, offset entry mat, shoe cabinet, bookcase, sofa, rug and reading lamp.
 h(oak,20,-.065,-68.67,7.61,.132,7.41)
 h(cream,20,3.109,-68.66,7.62,.156,7.4)
 h(warm,20,2.991,-68.91,1.16,.08,1.16,tube)
 h(0xe8dfce,20,1.58,-72.38,7.62,3.2,.18)
 h(0x364b54,19.92,1.947,-72.264,4.21,1.755,.096)
 h(city,19.92,1.947,-72.21,4.1,1.658,1,new T.PlaneGeometry())
 for(const j of [-1,1]){
  h(cream,19.92+j*.78,1.94,-72.163,.065,1.72,.058)
  for(let i=0;i<8;i++)h(i%2?0xbd9d7d:0xe0c5a3,19.92+j*(2.08+.054*i),1.48,-72+.062*Math.sin(i),.08,2.91,.063)
 }
 h(0x5d645d,20,.014,-65.88,1.82,.021,1.126)
 for(const x of [19.33,19.583])h(0xdfc6a2,x,.071,-66.035,.185,.09,.35,rounded)
 h(oak,22.86,.608,-67,.82,1.24,2.67)
 for(let j=-3;j<=3;j++)h(coal,22.429,.613,-67+j*.371,.027,1.17,.022)
 h(0x835644,17,1.107,-68.48,.713,2.214,2.94)
 for(let i=0;i<5;i++){
  h(oak,17.31,.17+i*.416,-68.48,.224,.058,2.91)
  for(let j=0;j<13;j++)h([0x849786,0x445564,0xc78053,0xe8e2cf][(i+j)%4],17.357,.365+i*.416,-69.76+j*.204,.156,.311,.123)
 }
 const linen=stone(0xa6a494,58,1,1,false)
 h(stain,19.92,.181,-71.23,3.48,.31,1.17,rounded)
 h(linen,19.92,.723,-71.671,3.4,.838,.367,rounded)
 for(let j=-1;j<=1;j++)h(linen,19.92+j*1.037,.402,-71.15,1.025,.247,.898,rounded)
 for(let j of [-1,1]){
  h(linen,19.92+j*1.608,.576,-71.18,.271,.601,1.12,rounded)
  h(j>0?0xc07646:0xdac9aa,19.92+j*1.06,.777,-71.316,.67,.578,.255,rounded).rotation.set(-.19,0,.22*j)
 }
 h(0xb99f82,20,.011,-69.261,4,.013,2.49)
 h(oak,21.86,.458,-69.12,1.31,.107,.885,rounded)
 for(const i of [-1,1])h(stain,21.86+i*.46,.217,-69.12,.079,.435,.684)
 h(cream,21.78,.615,-69.033,.151,.197,.151,tube)
 h(stain,21.78,.715,-69.033,.13,.005,.13,tube)
 h(steel,22.66,.86,-70.75,.046,1.72,.046,tube)
 h(steel,22.66,.049,-70.75,.56,.097,.56,tube)
 h(warm,22.66,1.69,-70.75,.631,.565,.631,new T.CylinderGeometry(.32,.5,1,24))
 h(0xbb7957,17.54,.295,-70.6,.543,.59,.543,tube)
 for(let i=0;i<12;i++){
  const a=i*2.4
  h(i%2?0x4a7149:0x506340,17.54+Math.sin(a)*.262,.95+random()*.531,-70.6+Math.cos(a)*.24,.31,.83,.194,leaf).rotation.z=Math.sin(a)
 }
 for(const g of [row,paving,house]){
  yield
  batch(g)
  g.traverse(m=>{if(m.isMesh)m.receiveShadow=!m.material.transparent})
 }
 return {root,update(front,home,inside,p){
  for(const [i,d] of doors.entries())d.position.x=4+(i?1:-1)*(.5+T.MathUtils.smootherstep(front,0,1))
  flat.position.x=20-1.95*T.MathUtils.smootherstep(home,0,1)
  house.visible=p.z< -57&&p.x>10
  flat.visible=row.visible=true
 }}
}
