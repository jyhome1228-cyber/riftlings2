import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One rigid chassis, one interchangeable display. All desks reuse the same
// geometry and materials; damaging one display swaps only its material.
let shell,finish,screen,desktop,fractured
const hinge=-.144,angle=-.22,panels=new WeakMap()

function chassis(){
 const parts=[]
 function box(color,x,y,z,w,h,d,r=0,lid=false){
  let g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
  if(g.index)g=g.toNonIndexed()
  const tint=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3)
  for(let n=0;n<rgb.length;n+=3)tint.toArray(rgb,n)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.translate(x,y,z)
  if(lid)g.rotateX(angle).translate(0,.018,hinge)
  parts.push(g)
 }
 box(0x242832,0,.004,0,.47,.008,.304,.003)
 box(0x575e69,0,.011,0,.476,.014,.31,.005)
 box(0x202731,0,.0177,-.044,.416,.001,.177,.0004)
 box(0x999da7,0,.018,.099,.154,.0006,.093)
 box(0x464b57,0,.0184,.099,.151,.0006,.09)
 box(0x272a32,0,.016,.154,.093,.003,.002)
 for(const sign of [-1,1]){
  box(0x232831,.154*sign,.018,hinge,.089,.019,.021,.005)
  for(let i=0;i<3;i++)box(0x171d27,.2375*sign,.009,-.113+i*.046,.0011,.005,.028)
  for(let i=0;i<21;i++)box(0x343b45,.221*sign,.018,-.117+i*.0076,.011,.0007,.002)
 }
 const rows=[
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,2],
  [1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5],
  [1.75,1,1,1,1,1,1,1,1,1,1,1,2.25],
  [2.25,1,1,1,1,1,1,1,1,1,1,2.75],
  [1,1,1,1.25,6,1.25,1,1,1.5]
 ]
 for(const [k,row] of rows.entries()){
  let x=-.2025
  for(const n of row){
   const w=n*.027,z=-.115+k*.0281
   box(k===0?0x343d48:0x161d27,x+w/2,.0195,z,w-.0028,.004,k===0?.017:.024)
   if(n<3)box(0x939da9,x+.009,.0215,z-.002,.005,.00025,.002)
   x+=w
  }
 }
 box(0x404855,0,.155,0,.476,.306,.012,.005,true)
 box(0x111725,0,.155,.006,.47,.302,.002,.0009,true)
 box(0x546076,0,.301,.007,.006,.004,.001,0,true)
 box(0xc6ced7,0,.157,-.006,.041,.006,.001,0,true)
 const merged=mergeGeometries(parts)
 for(const g of parts)g.dispose()
 return merged
}

function display(broken){
 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=400
 const g=canvas.getContext('2d')
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function line(c,t,x,y,s){g.font='600 '+s+'px sans-serif';g.fillStyle=c;g.fillText(t,x,y)}
 const dark='#173456',blue='#5182c1'
 rect('#e4edf8',0,0,640,400)
 rect(dark,0,0,112,400)
 line('#deebff','STUDIO',18,38,18)
 rect('#395f93',7,70,98,35)
 for(let i=0;i<6;i++){
  rect(i?'#799ec9':'#e0edff',19,84+i*39,10,9)
  rect(i?'#7791b4':'#e0edff',39,86+i*39,48+i%3*6,5)
 }
 rect('#f8fbff',112,0,528,51)
 line(dark,'Monthly overview',136,33,21)
 for(let i=0;i<3;i++){
  const x=132+166*i
  rect(i?'#f9fcff':blue,x,69,155,77)
  line(i?blue:'#dce5fa',['PROJECTS','IN REVIEW','ON TIME'][i],x+14,93,12)
  line(i?dark:'#ffffff',['24','07','91%'][i],x+14,131,31)
 }
 rect('#f9fcff',132,163,317,213)
 line(dark,'Activity',150,195,17)
 for(let i=0;i<5;i++)rect('#dfe8f3',151,221+i*31,277,1)
 for(let i=0;i<12;i++){
  const h=[28,69,51,83,75,88,103,63,76,86,114,131][i]
  rect(i===11?'#2e5ba9':'#a0bee5',155+23*i,345-h,15,h)
 }
 rect('#f9fcff',459,163,160,213)
 line(dark,'Schedule',473,195,17)
 for(let i=0;i<5;i++){
  rect(i%2?blue:'#95bbde',474,215+i*30,11,11)
  rect('#92a4bd',497,217+i*30,93-(i%2)*18,6)
 }
 if(broken){
  rect('#060b18ec',0,0,640,400)
  for(let i=0;i<13;i++)rect(['#73b1ff96','#ea83ae85','#b7e6ff91'][i%3],368+i*i*.59,0,1+i%3,400)
  rect('#111625',398,0,17,400)
  const beam=(x,y,a,r)=>[x+Math.cos(a)*r,y+Math.sin(a)*r]
  for(let i=0;i<19;i++){
   const a=i*2.4
   let x=383,y=157
   g.beginPath();g.moveTo(x,y)
   for(let j=0;j<6;j++){
    const [xx,yy]=beam(x,y,a+.28*Math.sin(i*41+j*6.9),10+j*21)
    g.lineTo(xx,yy)
    if(j===2||j===4){
     const side=a+.67*Math.cos(i)
     g.lineTo(...beam(xx,yy,side,15+j*8));g.moveTo(xx,yy)
    }
    x=xx;y=yy
   }
   g.strokeStyle=i%3?'#aac3d5bd':'#556e8fbd';g.lineWidth=i%3?1.3:2.9;g.stroke()
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map})
}

export function makeLaptop(){
 const group=new T.Group()
 group.name='노트북'
 shell??=chassis()
 finish??=new T.MeshPhongMaterial({vertexColors:true,specular:0x45536a,shininess:43})
 const body=new T.Mesh(shell,finish)
 body.castShadow=body.receiveShadow=true
 screen??=new T.PlaneGeometry(.454,.284)
 desktop??=display(false)
 const panel=new T.Mesh(screen,desktop)
 panel.rotation.x=angle
 panel.position.set(0,.152,.0076).applyQuaternion(panel.quaternion)
 panel.position.y+=.018
 panel.position.z+=hinge
 group.add(body,panel)
 panels.set(group,panel)
 return group
}
export function crackLaptop(group){
 const panel=panels.get(group)
 if(!panel||panel.material===fractured)return false
 panel.material=fractured??=display(true)
 return true
}
export function restoreLaptop(group){
 const panel=panels.get(group)
 if(!panel||panel.material===desktop)return false
 panel.material=desktop
 return true
}
