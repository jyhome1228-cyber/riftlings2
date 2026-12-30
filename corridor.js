import {rooms} from './washroom.js'
import {pane} from './glass.js'
import * as T from 'three'
import {slidingPair} from './door.js'
import {finish,glazing,interior,softPatch,brushedMetal} from './surfaces.js'
import {furnishSuites} from './suites.js'
import {offices} from './directory.js'
import {setStudioFloor} from './studio.js'

const signs=new Map()
let officeDoor,department=3
// The meshes are already batched, so keep their materials and repaint only
// the shared canvas textures when the car reaches a different office.
export function setDepartment(floor){
 if(!offices[floor]||floor===department)return
 department=floor
 if(officeDoor)officeDoor.name=offices[floor].name
 for(const {draw,variable} of signs.values())if(variable)draw()
 setStudioFloor(floor)
}
function plaque(title,sub,w,h,bg,ink='#fbf6df'){
 const key=[title,sub,w,h,bg,ink].join('|')
 if(signs.has(key))return signs.get(key).mat
 const cv=document.createElement('canvas')
 cv.width=768;cv.height=Math.round(768*h/w)
 const g=cv.getContext('2d'),cy=cv.height
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const mat=new T.MeshBasicMaterial({map:tex})
 function draw(){
  const {name,english,bg:color}=offices[department]
  const expand=s=>s.replace('{n}',department).replace('{team}',name).replace('{en}',english)
  g.fillStyle=bg||color;g.fillRect(0,0,768,cy)
  g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
  g.font='bold '+Math.round(Math.min(sub?cy*.42:cy*.58,500))+'px Arial,sans-serif'
  g.fillText(expand(title),384,cy*(sub?.39:.54),690)
  if(sub){
   g.font='600 '+Math.round(cy*.16)+'px Arial,sans-serif'
   g.fillStyle='#e8ca98';g.fillText(expand(sub),384,cy*.765,658)
  }
  tex.needsUpdate=true
 }
 draw()
 signs.set(key,{mat,draw,variable:!bg||/\{(n|team|en)\}/.test(title+sub)})
 return mat
}
export function buildCorridor({hall,mesh,oval,group,texture,steel,white,oak,batch,city}){
 const b=(...a)=>mesh(hall,...a)
 const glass=glazing(false,city.map),etch=glazing(true)
 const metal=0x26343b,trim=0x706756
 const chrome=brushedMetal()
 const bronze=brushedMetal(0xac9165)
 const wood=interior(finish(0,0xd5ac85,1.3,3))
 const wall=interior(finish(1,0xfaf7ee,3,2))
 const stone=interior(finish(2,0xe7e5dc,7,7.5,38),'tile')
 const plaster=interior(finish(1,0xf2f0e9,6,8))
 const glow=new T.MeshBasicMaterial({color:0xffedc5}),led=new T.MeshBasicMaterial({color:0xf2faff})
 const green=new T.MeshBasicMaterial({color:0x61f1bc})
 const shade=softPatch(0x111a22,.53),pool=softPatch(0xffdbac,.26,true)
 const flat=new T.PlaneGeometry(),ground=new T.PlaneGeometry().rotateX(-Math.PI/2)
 function label(title,sub,x,y,z,w,h,a=0,bg,ink){
  b(plaque(title,sub,w,h,bg,ink),x,y,z,w,h,1,flat).rotation.y=a
 }
 const walls=[],fixtures=[]
 function solid(x,z,w,d,h=1){
  const rect=[x,z,w,d,h]
  fixtures.push(rect)
  b(shade,x,.007,z,3.15*w,1,3.25*d,ground)
  return rect
 }
 function divider(x,z,w,d){walls.push([x,z,w,d,3.58])}
 const portals=[
  {name:offices[department].name,x:0,z:-8,angle:0,half:1.24},
  {name:'회의실',x:2.06,z:-12.1,angle:-Math.PI/2,half:1.1},
  {name:'탕비실',x:-2.06,z:-14.1,angle:Math.PI/2,half:1.1}
 ].map(params=>slidingPair({parent:hall,mesh,batch,glass,etch,metal,chrome,...params}))
 officeDoor=portals[0]
 b(stone,0,-.047,-15.5,14,.094,15)
 const joint=0x777c7a
 for(let x=-6;x<=6;x++)b(joint,x,.001,-15.5,.006,.002,15)
 for(let z=-22;z<=-9;z++)b(joint,0,.001,z,14,.002,.006)
 b(plaster,0,3.602,-15.5,14,.094,15)
 for(let x=-6;x<=6;x++)b(0x858b8b,x,3.553,-15.5,.012,.007,15)
 for(let z=-22;z<=-9;z++)b(0x858b8b,0,3.553,z,14,.007,.012)
 // Ceiling tracks, recessed diffusers and short return grilles.
 for(let z=-9.5;z>=-22;z-=3){
  for(let i of [-1,1]){
   for(const x of [1.25,4.5]){
    const width=x<2?.12:.34
    b(metal,x*i,3.536,z,width+.048,.038,2.47)
    b(chrome,x*i,3.52,z,width+.024,.012,2.45)
    b(x<2?led:glow,x*i,3.507,z,width,.016,2.41)
    b(pool,x*i,.006,z,2.34,1,4.33,ground)
   }
  }
  b(0x58646a,0,3.537,z,.67,.024,.39)
  for(let n=-5;n<=5;n++)b(white,0,3.515,z+n*.031,.643,.021,.014)
  b(white,0,3.49,z+.71,.12,.086,.12,new T.CylinderGeometry(.5,.43,1,12))
  b(green,0,3.445,z+.71,.023,.006,.023)
 }
 const panes=portals.flatMap(d=>d.panes)
 for(const i of [-1,1]){
  // Studio frontage and the two returns, including slim oak battens.
  const x=i*4.14
  divider(x,-8,2.88,.062)
  b(wall,x,1.79,-8,5.71,3.58,.12)
  b(metal,x,.077,-7.923,5.71,.154,.037)
  b(wood,x,1.789,-7.892,5.685,3.52,.077)
  for(let u=1.37;u<6.96;u+=.112)b(wood,u*i,1.77,-7.837,.066,3.53,.072)
  b(metal,x,.064,-7.773,5.7,.128,.044)
  b(glow,x,3.438,-7.798,5.7,.026,.023)
  b(metal,i*1.735,1.232,-7.773,.151,.254,.067)
  b(green,i*1.735,1.311,-7.737,.082,.015,.009)
  b(steel,i*1.735,1.215,-7.736,.094,.077,.008)
  b(0xc9c7bd,i*1.735,1.215,-7.728,.057,.033,.007)
  // Each suite ends at the lift vestibule.
  divider(4.52*i,-18,2.46,.062)
  b(wall,4.52*i,1.78,-18,4.92,3.56,.12)
  b(wall,6.965*i,1.78,-13,.13,3.56,10.07)
  b(metal,6.887*i,.066,-13,.038,.132,9.97)
  for(const z of [-17.918,-8.079,-18.08])b(metal,4.52*i,.063,z,4.88,.126,.035)
  // Corridor partitions. The panes are physically offset from the sliding leaves.
  const pivot=i>0?-12.1:-14.1,angle=-i*Math.PI/2
  const ax=i*2.06
  b(metal,ax+i*.04,3.18,-13,.26,.753,10)
  b(wall,ax,3.204,-13,.183,.68,10)
  b(wood,ax,2.994,-13,.195,.35,10)
  b(glow,ax-i*.102,2.843,-13,.009,.018,10)
  for(const [from,to] of [[-18,pivot-1.1],[pivot+1.97,-8]]){
   const mid=(from+to)*.5,run=to-from,n=Math.ceil(run/1.4)

   b(metal,ax+i*.08,.06,mid,.196,.12,run)
   b(metal,ax+i*.08,2.749,mid,.196,.1,run)
   for(let k=0;k<n;k++){
    const center=from+(k+.5)*run/n
    const rect=[ax+i*.145,center,.038,run/(2*n)-.019,2.72]
    panes.push(pane({parent:hall,material:glass,etch,x:rect[0],z:center,y:1.41,
     width:run/n-.048,height:2.59,angle,axis:'z',rect}))
   }
   for(let k=0;k<=n;k++){
    const zz=from+run*k/n
    divider(ax+i*.137,zz,.046,.026)
    b(metal,ax+i*.137,1.405,zz,.077,2.716,.048)
    b(trim,ax+i*.097,1.405,zz,.009,2.716,.012)
   }
  }
  const u=pivot+1.535
  divider(ax+i*.037,u,.134,.435)
  b(wood,ax+i*.051,1.395,u,.122,2.7,.866)
  b(metal,ax+i*.013,1.395,u,.17,2.7,.58)
  label(i>0?'회의실':'탕비실',i>0?'{n}01   MEETING':'{n}02   PANTRY',ax-.09*i,1.64,u,.54,.339,angle)
  b(steel,ax-i*.101,1.217,u,.041,.194,.124)
  b(green,ax-i*.123,1.268,u,.006,.012,.077)
  b(metal,ax-i*.33,2.54,u,.68,.294,.069)
  label(i>0?'{n}01':'{n}02','',ax-.33*i,2.54,u+.036,.48,.227)
  label(i>0?'{n}01':'{n}02','',ax-.33*i,2.54,u-.036,.48,.227,Math.PI)
  // Side windows looking over Seoul at the end of the corridor.
  for(let k=-2;k<2;k++)panes.push(pane({parent:hall,material:glass,x:i*6.93,y:1.91,z:-20.5+(k+.5)*1.23,
    width:1.19,height:3.14,axis:'z',angle,exterior:true}))
  b(city,i*35,2,-20.5,76,32,1,flat).rotation.y=angle
  b(metal,i*6.92,.167,-20.5,.16,.334,5.06)
  for(let k=-2;k<=2;k++)b(metal,i*6.926,1.91,-20.5+k*1.23,.122,3.25,.058)
  for(let y of [.35,2.85,3.46])b(chrome,i*6.92,y,-20.5,.133,.053,4.97)
  for(let k=0;k<7;k++)b(white,i*6.84,3.47-k*.084,-20.5,.135,.026,4.95).rotation.z=-i*.24
  // Stone slab surrounds, stainless call station, return air slots and floor map.
  b(wall,i*4.24,1.78,-23,5.52,3.56,.183)
  b(metal,i*4.24,.064,-22.883,5.48,.128,.054)
  for(let dx=1.62;dx<6.9;dx+=.89)b(trim,i*dx,1.77,-22.903,.012,3.545,.015)
  b(steel,1.481*i,1.573,-22.956,.162,3.146,.28)
  b(chrome,1.483*i,1.573,-22.795,.143,3.146,.054)
  b(bronze,1.61*i,1.57,-22.855,.024,3.14,.101)
  b(wood,5.66*i,1.793,-22.872,2.54,3.49,.087)
  for(let u=4.43;u<6.95;u+=.09)b(wood,i*u,1.77,-22.788,.049,3.42,.083)
  b(glow,4.35*i,1.808,-22.833,.023,3.49,.026)
  // A timber bench with steel legs and soft cushions.
  const bx=5.16*i
  solid(bx,-21.99,1.16,.37,.54)
  b(oak,bx,.364,-21.99,2.34,.081,.712)
  for(const s of [-1,1]){
   b(metal,bx+s*.97,.17,-21.99,.072,.34,.543)
   b(0x45565b,bx+s*.575,.467,-21.99,1.133,.127,.693)
   b(0x34464d,bx+s*.575,.673,-22.293,1.133,.43,.09).rotation.x=-.13
  }
  b(pool,i*3.11,2.83,-22.889,2.9,3.9,1,flat)
  b(led,i*.627,2.763,-7.881,1.185,.021,.009)
 }
 b(metal,0,3.178,-8,2.65,.782,.228)
 b(chrome,0,3.489,-7.867,2.56,.018,.03)
 label('엘리베이터    ↑','E L E V A T O R     ·     1–7F',0,3.134,-7.877,2.29,.518)
 label('{team}','{n}F     {en}',0,3.134,-8.126,2.17,.519,Math.PI)
 b(metal,-2.592,1.646,-7.753,1.39,.548,.085)
 label('{team}','{n}F     {en}',-2.592,1.646,-7.705,1.379,.54)
 b(metal,2.475,1.646,-7.753,1.39,.548,.085)
 label('비상구    ↑','',2.475,1.646,-7.705,1.37,.527,0,'#12634f')
 // Suspended wayfinding and a recessed line over the lift threshold.
 for(const i of [-1,1])b(metal,i*.76,3.261,-17.61,.019,.589,.019)
 b(metal,0,2.913,-17.61,2.207,.41,.114)
 label('↑   엘리베이터     1–7F','',0,2.916,-17.547,2.164,.394)
 label('{team}     ↑','',0,2.916,-17.674,2.164,.394,Math.PI)
 b(metal,0,3.525,-20.47,13.61,.065,.168)
 b(glow,0,3.486,-20.47,13.54,.019,.11)
 b(metal,0,3.3,-23,3.12,.512,.269)
 label('◆    {n} F','',0,3.327,-22.847,1.25,.338,0,'#101c23','#ffce86')
 label('{n}F','{team}',-2.962,1.751,-22.882,1.31,1.26)
 b(chrome,1.95,1.305,-22.872,.255,.701,.07)
 label('↕','',1.95,1.306,-22.826,.191,.203,0,'#192830','#ecaf50')
 for(let q=0;q<4;q++)b(metal,0,.005,-23+q*.038,2.93,.011,.013)
 const interiors=rooms({hall,b,mesh,label,divider,solid,portals,chrome,white,led,batch})
 furnishSuites({hall,mesh,oval,group,steel,white,oak,texture,solid,batch})
 return {walls,fixtures,portals,panes,interiors}
}
