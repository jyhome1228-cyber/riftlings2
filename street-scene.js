import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {abs,sin,cos,PI}=Math
export const arrival=-142
const pots=[-68,-80,-89,-106,-118,-125,-136]
export function streetBounds(x,z){
 if(z<arrival+.28||z> -61.36||abs(x)>3.18)return false
 if(z< -138.7&&abs(x)>2.33)return false
 if(x>2.3&&pots.some(t=>abs(z-t)<.73))return false
 if(x>2.86&&pots.some(t=>abs(z-t-1)<.33))return false
 if(x>2.69&&(abs(z+93)<.36||abs(z+102.54)<.36))return false
 if(z> -63.52&&abs(abs(x)-2.62)<.44)return false
 if(x< -2.6&&[-76,-85,-113,-121].some(t=>abs(z-t)<.78))return false
 return true
}
export function streetClip(from,to){
 const dx=to.x-from.x,dz=to.z-from.z
 const n=Math.ceil(Math.hypot(dx,dz)/.098)
 for(let i=1;i<=n;i++){
  const x=from.x+dx*i/n,z=from.z+dz*i/n
  if(z<arrival+.16||z> -59.8||x< -3.37||z< -138.8&&abs(x)>2.43||
   abs(x-2.92)<.34&&pots.some(t=>abs(z-t)<.38))return (i-1)/n
 }
 return 1
}
const cream=0xffefcf,iron=0x344451,glass=0x364957,coal=0x29333c
function paint(w,h,draw){
 const cv=document.createElement('canvas')
 cv.width=w;cv.height=h
 draw(cv.getContext('2d'),w,h)
 const t=new T.CanvasTexture(cv)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function lettering(text,bg,ink,small=''){
 const map=paint(512,112,(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h)
  g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
  g.font='bold '+(small?58:67)+'px "Pretendard", "Noto Sans KR", sans-serif'
  g.fillText(text,w/2,small?43:h/2,464)
  if(small){
   g.font='600 20px sans-serif';g.fillText(small,w/2,89,426)
  }
 })
 return new T.MeshBasicMaterial({map})
}
const face=new T.PlaneGeometry(1,1)
function plaque(mesh,parent,material,x,y,z,w,h,angle=0){
 const m=mesh(parent,material,x,y,z,w,h,1,face)
 m.rotation.y=angle
 return m
}
export function exitSigns({scene,mesh,group,batch}){
 const gate=group(scene,0,0,-41.32)
 const green=new T.MeshBasicMaterial({color:0x99f5ba})
 const box=(c,x,y,z,w,h,d)=>mesh(gate,c,x,y,z,w,h,d)
 const label=lettering('퇴근 출구','#164735','#d9ffed','E X I T')
 for(const j of [-1,1]){
  const x=3.46*j
  box(iron,x,2.62,0,2.4,.61,.13)
  plaque(mesh,gate,label,x,2.62,.071,2.32,.55)
  for(const s of [-1,1]){
   box(green,x+s*1.09,1.15,0,.036,2.3,.048)
   box(iron,x+s*.12,1.16,.125,.034,.55,.058)
  }
  for(let i=0;i<3;i++)for(const side of [-1,1]){
   box(green,x+.124*side,.009,.49+i*.42,.044,.015,.36).rotation.y=.82*side
  }
 }
 batch(gate);return gate
}
export function streetCostume({group,mesh,batch,oval},o){
 const limb=o.limbs[0]
 const kind=o.street
 const accessory=group(o.head)
 const dark=0x1e2831
 if(kind==='courier'||kind==='caretaker'){
  const rider=kind==='courier'
  oval(accessory,rider?0xeee6d1:dark,0,.22,-.02,.328,rider?.215:.114,.334)
  oval(accessory,dark,0,.199,.108,.27,.029,.194)
  if(rider){
   const bag=group(o.torso,0,.274,-.298)
   mesh(bag,0x267f78,0,0,0,.498,.46,.34)
   mesh(bag,0x182e37,0,.203,0,.513,.047,.354)
   for(const s of [-1,1])mesh(bag,0xe2fdcd,.252*s,.022,0,.007,.049,.334)
   mesh(bag,0xe2fdcd,0,.022,-.172,.498,.049,.008)
   batch(bag)
  }
 }else if(kind==='student'){
  const pack=group(o.torso)
  mesh(pack,dark,0,.31,-.225,.38,.467,.19)
  mesh(pack,0x687587,0,.23,-.325,.31,.145,.055)
  for(const s of [-1,1])mesh(pack,dark,s*.153,.35,.14,.046,.395,.04)
  mesh(pack,0xededde,.1,.41,.17,.105,.043,.012)
  batch(pack)
 }else if(kind==='paper'){
  const sash=group(o.torso)
  mesh(sash,0xedd9a1,0,.311,.152,.088,.55,.014).rotation.z=-.58
  mesh(sash,0xe6bd5c,-.14,.396,.15,.019,.076,.016)
  mesh(sash,0xe6bd5c,-.14,.41,.15,.063,.017,.016)
  batch(sash)
 }
 batch(accessory)
 if(!['paper','gym','smoke','courier'].includes(kind))return {}
 const prop=group(limb.hand,.022,-.071,.004)
 let puff
 if(kind==='smoke'){
  mesh(prop,0xfff7dc,0,0,.021,.009,.009,.085)
  mesh(prop,new T.MeshBasicMaterial({color:0xff6933}),0,0,.066,.011,.011,.01)
  puff=group(prop)
  const fog=new T.MeshBasicMaterial({color:0xb7bcc2,opacity:.16,transparent:true,depthWrite:false})
  for(let i=0;i<4;i++)oval(puff,fog,.032*sin(i*2),i*.063-.067,.071,.044+.031*i,.085+.013*i,.06)
 }else if(kind==='courier'){
  mesh(prop,dark,.022,.031,.024,.088,.168,.015).rotation.x=-.45
  mesh(prop,0x75b9ca,.023,.031,.032,.077,.142,.01).rotation.x=-.45
 }else{
  mesh(prop,0xfff9e5,0,.059,.022,.15,.209,.003)
  mesh(prop,kind==='gym'?0xeb703a:0x298270,0,.12,.026,.131,.061,.004)
  for(let i=0;i<4;i++)mesh(prop,iron,-.008,.071-i*.016,.027,.112-i*.006,.003,.003)
 }
 batch(prop)
 return {prop,puff}
}

const shops=[
 ['별빛약국','#156050','#ebfff3','PHARMACY'],
 ['모퉁이 서점','#f4e7cb','#332e26','책과 문구'],
 ['다온교회','#333c59','#f5f1e6','DAON COMMUNITY'],
 ['24시 편의점','#2457ab','#eaffae','새벽에도 열려 있습니다'],
 ['서울안경','#254953','#e4f4f2','SEOUL OPTICAL'],
 ['손칼국수','#983c25','#fff3e5','매일 직접 뽑는 면'],
 ['한빛 부동산','#f4ca47','#26344f','전세   매매   월세'],
 ['문화세탁','#204965','#eef5fe','수선 전문'],
 ['한빛 체육관','#302c3c','#f6c26c','OPEN 06 — 23'],
 ['바른치과','#eff4f9','#183559','DENTAL CLINIC']
]

export function* buildStreet({scene,mesh,group,oval,batch}){
 const district=group(scene)
 district.name='가온로에서 솔빛아파트까지'
 const traffic=[],regions=[]
 let state=19
 const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const lamp=new T.MeshBasicMaterial({color:0xffedbf})
 const lit=new T.MeshBasicMaterial({color:0xffd49a})
 const red=new T.MeshBasicMaterial({color:0xff4239})
 const green=new T.MeshBasicMaterial({color:0x86ffb9})
 const gold=0xe8ae40
 const cyl=new T.CylinderGeometry(.5,.5,1,10)
 const tree=new T.IcosahedronGeometry(.5,1)
 const ink=shops.map(words=>lettering(...words))
 function finish(g,casts=true){
  batch(g)
  for(const m of g.children){
   if(!m.isMesh)continue
   m.castShadow=casts&&!m.material.isMeshBasicMaterial
   m.receiveShadow=true
  }
 }
 const ground=group(district)
 const b=(...a)=>mesh(ground,...a)
 // Paver joints and asphalt noise stay in world space as the player advances.
 function paving(asphalt){
  const map=paint(256,256,g=>{
   g.fillStyle=asphalt?'#44494e':'#7b8185'
   g.fillRect(0,0,256,256)
   if(!asphalt)for(let i=0;i<8;i++)for(let j=-1;j<4;j++){
    const tone=155+Math.floor(rnd()*26)
    g.fillStyle='rgb('+tone+','+tone+','+(tone-3)+')'
    g.fillRect(j*64+(i%2)*32,i*32,63,31)
   }
   for(let i=0;i<5500;i++){
    g.fillStyle=rnd()>.5?'#fff2':'#0002'
    g.fillRect(256*rnd(),256*rnd(),1+2*rnd(),1)
   }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshLambertMaterial({map})
 }
 function surface(material,x,z,w,d,y){
  const geo=new T.PlaneGeometry(w,d).rotateX(-PI/2)
  const uv=geo.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/2.5,uv.getY(i)*d/2.5)
  b(material,x,y,z,1,1,1,geo)
 }
 const pavement=paving(false),road=paving(true)
 surface(road,5,-104,52,109,-.061)
 surface(pavement,0,-77,7.23,33,0)
 surface(pavement,0,-122.5,7.23,41,0)
 surface(pavement,13.43,-104,4.5,100,.009)
 for(let i=0;i<11;i++)b(0xe6dec8,0,-.028,-94-i*.75,5.67,.061,.4)
 for(let j=0;j<78;j++){
  const z=-64-j
  if(z< -93&&z> -103)continue
  b(0xbab3a5,3.52,-.036,z,.192,.104,.99)
  b(0xc7953b,-1.77,.009,z,.31,.012,.996)
  for(let i=0;i<3;i++)b(0xeeb543,-1.87+i*.101,.019,z,.045,.012,.966)
 }
 for(let i=0;i<28;i++){
  b(cream,7.39,-.051,-62-i*3.11,.1,.012,1.78)
  b(gold,3.92,-.051,-62-i*3.11,.135,.012,3.12)
 }
 for(let i=0;i<4;i++){
  const z=-63-i*22
  b(iron,2.33,.006,z,.63,.009,.54)
  for(let k=0;k<6;k++)b(0x575c61,2.33,.011,z-.2+k*.08,.503,.006,.035)
 }
 for(let sign of [-1,1])b(cream,0,.005,-97.75+4.75*sign,4.92,.012,.23)
 finish(ground,false)
 yield '횡단보도'
 function sign(g,material,x,y,z,w,h,yaw=0){
  return plaque(mesh,g,material,x,y,z,w,h,yaw)
 }
 // Each facade shares baked geometry with its awning, joinery and shop
 // interior. Rooms farther down the street are culled as a unit.
 function building(side,z,index){
  const g=group(district,side<0?-3.79:15.1,0,z)
  g.rotation.y=side<0?PI/2:-PI/2
  const box=(...args)=>mesh(g,...args)
  const c=[0x91644e,0x91877f,0xb9b0a0,0x999b9f][index%4]
  const levels=3+Math.floor(rnd()*5)
  box(c,0,levels*1.55,-4.91,8.25,levels*3.1,8.1)
  box(iron,0,3.12,-.43,8.29,.76,.93)
  box(coal,0,.12,-.34,8.22,.24,1.11)
  for(const j of [-1,1])box(c,j*3.967,1.55,-.36,.345,3.1,1.15)
  box(0xc7a780,0,1.4,-.81,7.8,2.65,.15)
  for(let k=-3;k<=3;k++){
   box(iron,k,1.49,.081,.06,2.67,.1)
   if(k===0||k===-1)continue
   box(k%3?0x445866:0x4b5b59,k-.45,1.54,-.675,.95,2.32,.05)
   for(let i=0;i<3;i++){
    box(0x6b4e3e,k-.45,.57+i*.53,-.436,.95,.062,.35)
    for(let l=0;l<4;l++)box([0xe9b568,0x957654,0xceccc1,0x8a9e88][(k+i+l+4)%4],k-.78+l*.208,.753+i*.53,-.444,.145,.27,.175)
   }
   box(k%2?lit:lamp,k-.46,2.49,-.36,.77,.047,.092)
  }
  for(const h of [1.14,2.13])box(iron,0,h,.095,7.68,.033,.059)
  box(0x233b46,-.96,1.41,-.43,1.94,2.31,.18)
  box(0x869096,-.82,1.21,.13,.035,.43,.068)
  sign(g,ink[index%ink.length],0,3.16,.09,7.53,.664)
  box([0x643c32,0x264950,0xba7241][index%3],0,2.59,.31,7.9,.095,.975).rotation.x=.156
  box(lamp,0,2.509,.14,7.18,.046,.059)
  if(side<0){
   box(iron,3.31,3.74,.9,.108,.64,1.84)
   sign(g,ink[index%ink.length],3.245,3.74,.946,1.736,.576,-PI/2)
  }
  for(let i=1;i<levels;i++){
   box(0xcabcb1,0,3.1*i+.53,-.405,8.3,.27,1.11)
   for(let j=-1;j<=1;j++){
    box(iron,j*2.54,3.1*i+1.77,-.344,2.32,1.867,.825)
    box(rnd()<.18?lit:glass,j*2.54,3.1*i+1.77,.08,2.159,1.708,.035)
    box(0xd8d0c3,j*2.54,3.1*i+1.77,.107,.05,1.76,.062)
   }
  }
  // Air conditioner, vent slats, drain and the shop's retractable awning.
  box(iron,-3.71,4,.261,.09,7.84,.09)
  box(cream,2.76,4.04,.37,1.16,.66,.56)
  for(let n=0;n<5;n++)box(iron,2.76,3.84+n*.095,.657,1.01,.034,.022)
  if(index%2){
   for(let n=0;n<10;n++)box(n%2?cream:c,-3.15+.7*n,2.8,.56,.7,.075,1.12).rotation.x=.24
  }
  finish(g)
  regions.push([g,z])
 }
 const rows=[-64.52,-72.79,-81.06,-89.33,-106.18,-114.45,-122.72,-130.99,-139.26]
 for(const [i,z] of rows.entries()){
  building(-1,z,[0,2,3,4,5,6,8,7,1][i]);building(1,z,i+3)
  yield '상점가'
 }
 const street=group(district)
 const post=(...a)=>mesh(street,...a)
 for(const [i,z] of pots.entries()){
  post(0x414b4e,2.89,.15,z,.875,.3,.875)
  post(0x543f2b,2.89,.28,z,.8,.1,.8)
  post(0x5d4d3f,2.91,1.96,z,.207,3.52,.203,cyl)
  for(let n=0;n<7;n++){
   const a=n*2.39,r=Math.sqrt(n)*.43
   post([0x5a6543,0x6a7039,0xb38f40,0xa67a33][(n+i)%4],2.88+r*cos(a),4.97-r*1.07,z+r*sin(a),1.96,1.97,2.14,tree)
  }
  post(iron,3.22,2.53,z+1,.128,5.06,.128,cyl)
  post(iron,2.36,4.94,z+1,1.82,.118,.127)
  post(0x313d46,1.49,4.875,z+1,.821,.13,.34)
  post(lamp,1.49,4.792,z+1,.742,.055,.302)
 }
 for(const z of [-76,-85,-113,-121]){
  post(iron,-3.04,.61,z,.35,1.21,.68)
  sign(street,ink[3],-2.844,.799,z,.638,.506,PI/2)
  post(cream,-3.04,1.224,z,.39,.052,.69)
 }
 for(const z of [-93,-102.54]){
  post(iron,3.035,2.49,z,.126,4.98,.126,cyl)
  post(iron,.36,4.85,z,5.5,.131,.131)
  post(coal,2.86,3.02,z,.53,1.16,.34)
  for(const j of [1,-1]){
   post(j<0?green:0x61423b,2.87,3.02+j*.258,z+.18,.337,.337,.063,tree)
   post(j<0?green:0x61423b,2.87,3.02+j*.258,z-.18,.337,.337,.063,tree)
  }
  sign(street,lettering(z===-93?'가온로  24길':'솔빛아파트  ↑','#245690','#ffffff',z===-93?'Gaon-ro 24-gil':'SOLBIT  40 m'),.021,4.51,z+.086,4.21,.899)
 }
 // Back facing storefronts complete the street when the camera turns.
 for(const [z,name,yaw] of [[-59.57,'나인웍스',PI],[-142.3,'솔빛아파트    101동',0]]){
  const entry=group(district,0,0,z)
  entry.rotation.y=yaw
  const box=(...args)=>mesh(entry,...args)
  box(0x807d79,0,13,-5.73,28,26,11.2)
  for(let i=0;i<7;i++){
   for(let j=-3;j<=3;j++){
    box(iron,j*3.89,5.46+3.02*i,0,2.826,1.93,.334)
    box(rnd()<.48?lit:glass,j*3.89,5.46+3.02*i,.181,2.58,1.7,.086)
    box(iron,j*3.89,5.46+3.02*i,.23,.061,1.73,.059)
   }
   box(0xc5bfb5,0,4.12+3.02*i,0,27.98,.248,.91)
  }
  box(0x222d36,0,3.01,1.48,5.62,.221,3.87)
  box(lamp,0,2.92,3.37,5.46,.072,.037)
  for(const j of [-1,1]){
   box(0xa19381,j*2.62,1.51,3.19,.345,3.031,.34)
   box(glass,j*.77,1.39,.112,1.524,2.78,.22)
   box(iron,j*1.532,1.39,.218,.106,2.776,.177)
   box(gold,j*.128,1.245,.271,.052,.71,.063)
   box(lit,j*1.97,1.823,.088,.119,1.507,.134)
  }
  sign(entry,lettering(name,'#143034','#fff5d4',yaw?'NINEWORKS':'S O L B I T   /   1 0 1'),0,3.605,.376,4.6,.924)
  finish(entry)
 }
 finish(street)
 const distant=group(district)
 for(let i=0;i<27;i++){
  const x=rnd()*28+26,z=-55-rnd()*104,h=21+rnd()*36
  mesh(distant,[0x6a7681,0x9b917d,0x828993][i%3],x,h/2,z,10,h,11)
  for(let j=1;j<h/3;j++)mesh(distant,0x424f61,x-5.01,j*3,z,.13,.961,10)
 }
 finish(distant,false)
 yield '차량'
 const panel=new RoundedBoxGeometry(1,1,1,1,.13)
 const cabin=new T.BoxGeometry()
 const points=cabin.attributes.position
 for(let j=0;j<points.count;j++)if(points.getY(j)>0){
  points.setZ(j,points.getZ(j)*.69-.032)
  points.setX(j,points.getX(j)*.9)
 }
 cabin.computeVertexNormals()
 function car(i){
  const vehicle=group(district)
  const item=(...args)=>mesh(vehicle,...args)
  const body=[0xbcbab4,0xaf5844,0x354252,0xe89d35][i%4]
  item(body,0,.586,0,1.75,.677,4.28,panel)
  item(0x304453,0,1.166,-.076,1.637,.55,2.74,cabin)
  item(body,0,1.443,-.16,1.5,.097,1.96,panel)
  item(iron,0,.314,2.053,1.58,.095,.225,panel)
  for(let k=-1;k<=1;k++)item(0x84929b,0,.71+k*.048,2.169,.654,.012,.015)
  item(cream,0,.718,2.178,.097,.082,.025,cyl).rotation.x=PI/2
  for(const s of [-1,1]){
   item(body,s*.945,1.034,.87,.274,.135,.208)
   item(iron,s*.88,.57,0,.028,.04,3.38)
   item(iron,s*.88,.72,0,.022,.4,.019)
   for(const k of [-1,1])item(cream,s*.89,.818,k*.63,.026,.042,.21)
   item(iron,0,.442,s*2.146,1.51,.22,.04)
   item(cream,0,.437,s*2.177,.46,.124,.024)
   item(body,s*.785,1.15,0,.046,.575,.12)
   item(body,s*.76,1.17,-1.28,.079,.65,.084).rotation.x=.56
   for(const k of [-1,1])item(s===1?lamp:red,k*.595,.715,s*2.149,.421,.124,.032)
   item(coal,0,.71,s*2.149,.697,.171,.03)
   for(const j of [-1,1]){
    item(0x21282f,.812*s,.27,1.32*j,.59,.25,.59,cyl).rotation.z=PI/2
    item(0x90949b,.822*s,.27,1.32*j,.366,.258,.366,cyl).rotation.z=PI/2
   }
  }
  for(const s of [-1,1]){
   item(body,s*.766,1.162,1.054,.075,.75,.067).rotation.x=-.75
   item(iron,s*.24,.963,1.257,.57,.022,.03).rotation.z=s*.11
   for(const z of [-1.32,1.32]){
    item(coal,s*.956,.27,z,.153,.026,.153,cyl).rotation.z=PI/2
    for(let j=0;j<3;j++)item(cream,s*.954,.27,z,.017,.31,.025).rotation.x=j*PI/3
   }
  }
  if(i%4===3)item(lamp,0,1.61,.021,.36,.151,.29)
  vehicle.rotation.y=i%2?PI:0
  finish(vehicle)
  return vehicle
 }
 for(let i=0;i<6;i++)traffic.push(i<4?car(i):traffic[i-4].clone())
 const rogue=group(district)
 rogue.add(traffic[0].clone())
 plaque(mesh,rogue,lettering('28가 1759','#f7f7ef','#102334'),0,.438,2.192,.468,.12)
 rogue.visible=false
 const hazards=group(rogue)
 for(const s of [-1,1])mesh(hazards,lit,s*.766,.807,2.169,.14,.073,.024)
 const door=group(rogue,-.88,.84,.96)
 mesh(door,0xbcbab4,0,-.15,-.55,.09,.51,1.13)
 mesh(door,glass,0,.32,-.55,.06,.43,1.13)
 let started=null
 function blocked(x,z,pad=0){
  if(!rogue.visible)return false
  const dx=x-rogue.position.x,dz=z-rogue.position.z,a=rogue.rotation.y
  return abs(dx*cos(a)-dz*sin(a))<.9+pad&&abs(dz*cos(a)+dx*sin(a))<2.14+pad
 }
 const porch=new T.PointLight(0xffca8c,12,6,1.8)
 porch.position.set(0,2.61,-140.85)
 district.add(porch)
 function update(t,at){
  if(started===null&&at.z< -97)started=t
  if(started!==null){
   const age=t-started,k=T.MathUtils.smootherstep(age,0,2.35)
   rogue.visible=age>0;hazards.visible=age%1<.48
   rogue.position.set(5.8-3.43*k,0,-120+5.45*k)
   rogue.rotation.y=-.72*sin(PI*k)
   door.rotation.y=1.12*(T.MathUtils.smoothstep(age,2.35,2.82)-T.MathUtils.smoothstep(age,3.64,4.1))
  }
  for(const [g,z] of regions)g.visible=abs(at.z-z)<39
  for(const [i,v] of traffic.entries()){
   const u=(i*17+t*(i%2?8.57:7.85))%102
   v.position.set(i%2?9.32:5.55,0,i%2?-49-u:-151+u)
   // Reserve the kerb lane in front of the responding police vehicles.
   if(scene.userData.responseLane){
    const leave=T.MathUtils.smoothstep(v.position.z,-116,-108)
    v.position.x+=leave*(i%2?.73:2.17)
   }
   v.visible=abs(at.z-v.position.z)<45&&v.position.z> -140&&v.position.z< -62
  }
 }
 return {district,update,blocked,exited:t=>started!==null&&t-started>2.84,arrive(){porch.intensity=21}}
}
