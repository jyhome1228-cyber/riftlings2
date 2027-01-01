import * as T from 'three'
import {createBatcher} from './gpu.js'
import {projectView} from './display.js'
import {frameShoulder} from './shoulder.js'

const {PI}=Math
function artwork(w,h,paint){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}
function fade(g,x,y,w,h,color){
 g.save()
 g.translate(x,y);g.scale(w,h)
 const q=g.createRadialGradient(0,0,0,0,0,1)
 q.addColorStop(0,color);q.addColorStop(1,'transparent')
 g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
}
function rubber(g,w,h){
 // Paint in centimetres, with the centre of the sparring circle at (0, .25).
 g.scale(w/1440,h/1440)
 const band=g.createLinearGradient(0,0,0,1440)
 for(const [y,c] of [[0,'#171c2a'],[.2,'#454d59'],[.51,'#383e50'],[.82,'#303748'],[1,'#101320']])band.addColorStop(y,c)
 g.fillStyle=band;g.fillRect(0,0,1440,1440)
 fade(g,532,236,486,427,'#fabc6d95')
 fade(g,1200,390,420,514,'#aecfff66')
 fade(g,730,900,556,326,'#8b99b638')
 // Window reflections, interlocking rubber tiles and the outer training line.
 for(let i=-2;i<=2;i++){
  fade(g,716+i*185,219,93,323,'#ffd09f24')
  fade(g,1280,458+i*149,303,69,'#b6d5fe24')
 }
 for(let i=0;i<18;i++){
  g.fillStyle='#05091158'
  g.fillRect(i*80,0,1.6,1440);g.fillRect(0,i*80,1440,1.6)
  g.fillStyle='#fbf2d91a'
  g.fillRect(i*80+1.6,0,1,1440);g.fillRect(0,i*80+1.6,1440,1)
 }
 g.strokeStyle='#b4bdd242';g.lineWidth=3;g.strokeRect(295,286,850,699)
 g.save()
 g.translate(720,440)
 for(const sign of [-1,1]){
  g.fillStyle='#edf3ff65';g.fillRect(sign*96,211,2,291)
  for(let i=0;i<6;i++)g.fillRect(sign*96,240+i*50,sign*(i%2?8:20),2)
  g.fillStyle='#ff9b337a';g.fillRect(sign*100,211,4,291)
  for(let i=0;i<8;i++)fade(g,sign*680,100+i*116,135,141,'#090b1580')
  fade(g,sign*354,902,205,91,'#040714e0')
 }
 g.strokeStyle='#f8953dbc';g.lineWidth=4
 g.beginPath();g.arc(0,0,171,0,2*PI);g.stroke()
 g.lineWidth=1.6;g.strokeStyle='#efe7c97a'
 g.beginPath();g.arc(0,0,163,0,2*PI);g.stroke()
 g.lineWidth=2;g.strokeRect(-189,-188,378,376)
 g.fillStyle='#edeada90';g.textAlign='center'
 g.font='italic 1000 40px Arial,sans-serif';g.fillText('RIFTLINGS',0,71)
 for(const x of [-189,180])for(let i=0;i<5;i++)g.fillRect(x,-21+i*10,9,3.5)
 for(const [x,y,rx,ry] of [[-322,-264,64,37],[-208,-246,65,43],[205,-246,63,43],[316,-269,99,52],[412,-244,102,42]])fade(g,x,y,rx,ry,'#07080eeb')
 g.restore()
 // A fixed speckle pattern avoids shimmering when the drill is repeated.
 const im=g.getImageData(0,0,w,h)
 let seed=232
 for(let i=0;i<im.data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const k=(seed>>>28)-8
  for(let j=0;j<3;j++)im.data[i+j]+=k
 }
 g.putImageData(im,0,0)
}
function skylineView(g,w,h,skyline){
 const sky=g.createLinearGradient(0,0,0,h)
 sky.addColorStop(0,'#7b98ba');sky.addColorStop(.38,'#f7c39e');sky.addColorStop(1,'#405163')
 g.fillStyle=sky;g.fillRect(0,0,w,h)
 const image=skyline?.image
 if(image?.width){
  g.drawImage(image,0,0,w,h)
 }else{
  // Keep a city silhouette even if the office photo hasn't finished decoding.
  for(let i=0;i<59;i++){
   const t=h*(.35+.26*Math.abs(Math.sin(4.56*i)))
   g.fillStyle=i%2?'#455670':'#374963';g.fillRect(i*w/59,t,w/52,h)
   g.fillStyle='#fad8ac68'
   for(let j=0;j<11;j++)g.fillRect(i*w/59+4,t+6+j*11,11,3)
  }
 }
 g.fillStyle='#2438613b';g.fillRect(0,0,w,h)
 fade(g,w*.28,h*.32,w*.38,h*.59,'#ffb96fca')
 const base=g.createLinearGradient(0,0,0,h)
 base.addColorStop(0,'#18233344');base.addColorStop(.22,'#ffdca327');base.addColorStop(.52,'#1f263e6a');base.addColorStop(.86,'#101b33eb')
 g.fillStyle=base;g.fillRect(0,0,w,h)
}
function bagWrap(g,w,h){
 const light=g.createLinearGradient(0,0,w,0)
 for(const [x,col] of [[0,'#161822'],[.25,'#070912'],[.31,'#8b7771'],[.36,'#282a35'],[.51,'#12141d'],[.64,'#2b3040'],[.75,'#090911'],[1,'#161822']])light.addColorStop(x,col)
 g.fillStyle=light;g.fillRect(0,0,w,h)
 g.fillStyle='#fa9026';g.fillRect(0,85,w,9);g.fillRect(0,h-90,w,36)
 g.fillStyle='#090912';g.fillRect(0,h-79,w,4)
 for(let x=62;x<w;x+=128){
  g.fillStyle='#070811a8';g.fillRect(x,0,4,h)
  g.fillStyle='#ffffff66'
  for(let i=0;i<h;i+=7)g.fillRect(x+4,i,1.5,4)
 }
 for(let i=0;i<30;i++){
  const y=38+i*14.6
  fade(g,182+19*Math.sin(i*2.1),y,26,6,i%2?'#fff1d622':'#0608174d')
 }
 g.translate(w*.5,h*.49)
 g.rotate(-PI/2)
 g.fillStyle='#f5efe1';g.textAlign='center';g.font='italic 1000 49px Arial,sans-serif'
 g.fillText('RIFTLINGS',0,12)
}

function wallMark(g,w,h){
 g.fillStyle='#171c26';g.fillRect(0,0,w,h)
 g.fillStyle='#f58b24';g.fillRect(0,0,10,h);g.fillRect(w-10,0,10,h)
 g.textAlign='center'
 g.font='italic 1000 108px Arial,sans-serif'
 g.fillStyle='#fff2d9';g.fillText('RIFTLINGS',w/2,115)
 g.font='bold 34px Arial,sans-serif'
 g.fillStyle='#feb76a';g.fillText('B O X I N G     C L U B',w/2,177)
}

// An independent studio. Only the CPU image of the already loaded panorama
// is sampled. Actors, props and their shadow rigs remain owned by the caller.
export function trainingRoom(skyline){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.047,90)
 const set=new T.Group(),cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
 scene.background=new T.Color(0x131925)
 scene.add(set)
 const mats=new Map()
 function part(color,x,y,z,w,h,d,geometry=cube){
  if(!mats.has(color))mats.set(color,color.isMaterial?color:new T.MeshLambertMaterial({color}))
  const mesh=new T.Mesh(geometry,mats.get(color))
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);set.add(mesh)
  return mesh
 }
 const cyl=new T.CylinderGeometry(1,1,1,14)
 const rod=(c,x,y,z,r,h)=>part(c,x,y,z,r,h,r,cyl)
 const graphite=0x1a1d29,steel=0x465368,trim=0x282e3d,light=0xc5cbd0,orange=0xf5791b
 const glow=new T.MeshBasicMaterial({color:0xffdfb6})
 const cool=new T.MeshBasicMaterial({color:0xe0eaff})
 const sky=artwork(1536,512,(g,w,h)=>skylineView(g,w,h,skyline))
 part(graphite,0,-.046,3.05,14.6,.088,14.7)
 part(artwork(1152,1152,rubber),0,0,3.05,14.4,14.4,1,plane).rotation.x=-PI/2
 // Wrap the corner with a second window wall, reusing the city panorama.
 part(sky,0,1.15,-4.31,16,5.24,1,plane)
 part(sky,7.26,1.15,3.05,17,5.24,1,plane).rotation.y=-PI/2
 part(graphite,0,.21,-4.02,14.4,.42,.25)
 part(steel,0,.447,-4,14.4,.054,.3)
 part(trim,0,3.17,-4,14.4,.57,.38)
 part(glow,0,2.885,-3.8,9.6,.028,.034)
 for(const sign of [-1,1]){
  for(let i=0;i<3;i++){
   const x=sign*(1.26+1.76*i)
   part(graphite,x,1.68,-4,.091,2.45,.147)
   part(steel,x+.032,1.68,-3.925,.015,2.45,.012)
  }
  part(trim,sign*6,1.7,-4,2.46,3.4,.28)
  for(let i=0;i<20;i++)part(graphite,sign*(4.9+i*.115),1.7,-3.83,.055,3.4,.06)
  part(orange,sign*4.81,1.54,-3.8,.04,3.08,.043)
  for(let i=0;i<5;i++)part(steel,sign*3.87,2.802-i*.064,-3.87,1.7,.026,.12).rotation.x=.38
 }
 part(graphite,7,.275,3.05,.24,.55,14.4)
 part(steel,6.985,.578,3.05,.29,.05,14.4)
 part(trim,7,3.1,3.05,.28,.62,14.4)
 for(let i=0;i<9;i++)part(graphite,7,1.68,-3.08+i*1.54,.16,2.25,.088)
 for(let i=0;i<5;i++)part(steel,6.9,2.73-.065*i,3.05,.12,.029,14.24).rotation.z=.41
 for(const z of [-3.53,9.55])part(trim,7,1.68,z,.28,3.4,1.3)
 // Acoustic wall with orange pilasters, slatted panels, raised club lettering.
 part(trim,-7,1.71,3.05,.24,3.42,14.45)
 part(graphite,-6.85,.23,3.05,.083,.46,14.32)
 part(orange,-6.835,.479,3.05,.064,.04,14.31)
 for(let i=0;i<9;i++){
  const z=-3.35+i*1.6
  part(steel,-6.85,1.88,z,.081,2.71,1.55)
  for(let j=0;j<10;j++)part(trim,-6.79,1.88,z-.7+.155*j,.08,2.74,.133)
  if(i%2===0)part(orange,-6.75,1.88,z-.79,.055,2.8,.045)
 }
 const mark=artwork(768,224,wallMark)
 part(graphite,-6.734,1.93,3.05,.124,1.23,4.08)
 part(mark,-6.665,1.93,3.05,4,1.16,1,plane).rotation.y=PI/2
 // Lobby-facing double doors, louvred lockers and wood benches.
 part(steel,0,1.71,10.13,14.4,3.42,.24)
 part(graphite,0,1.17,9.96,2.45,2.34,.12)
 part(mark,0,2.807,9.99,2.5,.731,1,plane).rotation.y=PI
 for(const sign of [-1,1]){
  part(trim,sign*.563,1.128,9.878,1.1,2.254,.06)
  part(0x687d93,sign*.593,1.553,9.835,.834,1.14,.033)
  part(light,sign*.153,1.106,9.775,.034,.426,.088)
  part(orange,sign*.593,1.263,9.81,.834,.061,.014)
  part(graphite,sign*4.06,1.06,9.79,5.2,2.12,.45)
  part(glow,sign*4.06,2.17,9.65,5.15,.019,.02)
  for(let i=0;i<10;i++){
   const x=sign*(1.74+.516*i)
   part(i%5===4?0x8d4b2b:trim,x,1.095,9.55,.485,1.955,.068)
   part(light,x,1.816,9.509,.129,.047,.013)
   for(let j=0;j<3;j++)part(graphite,x,1.68-.046*j,9.509,.28,.017,.013)
   part(steel,x+sign*.143,1.132,9.486,.052,.137,.068)
  }
  for(let i=0;i<3;i++)part(0xb47849,sign*3.58,.454,8.91+.155*i,3.63,.064,.137)
  for(const x of [2.17,4.99])part(trim,sign*x,.212,9.06,.085,.424,.398)
 }
 // Recessed light banks and ceiling beams keep an upward look inside the gym.
 part(0x333c4b,0,3.45,3.05,14.4,.165,14.57)
 for(let i=0;i<5;i++){
  const z=-3.61+i*2.93
  part(trim,0,3.286,z,14.08,.19,.137)
  for(const x of [-4.3,0,4.3]){
   part(graphite,x,3.277,z+.86,2.66,.232,.27)
   part(cool,x,3.146,z+.86,2.57,.035,.185)
  }
 }
 // Padded posts and individually bound ropes on the far side of the mat.
 for(const sign of [-1,1]){
  const x=sign*2
  part(graphite,x,.663,-2.86,.185,1.326,.21)
  part(orange,x,.835,-2.737,.213,.838,.22)
  part(0xffac49,x-sign*.1,.83,-2.625,.015,.76,.003)
  part(graphite,x,.386,-2.74,.21,.082,.23)
  for(const y of [.32,.6,.89,1.184])part(graphite,x-sign*.21,y,-2.86,.28,.072,.067)
 }
 for(const y of [.32,.6,.89,1.184])rod(y===1.184?0xa04b2c:graphite,0,y,-2.86,.02,3.82).rotation.z=PI/2
 // Curved leather heavy bag, straps, swivel and suspended ceiling rail.
 const x=-3.22,z=-2.71
 const profile=[[0,-.715],[.129,-.715],[.187,-.7],[.211,-.646],[.215,-.48],[.215,.53],[.209,.665],[.183,.705],[0,.705]]
 const leather=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32)
 for(let i=0;i<leather.attributes.uv.count;i++)
  leather.attributes.uv.setY(i,(leather.attributes.position.getY(i)+.715)/1.42)
 part(artwork(512,512,bagWrap),x,1.21,z,1,1,1,leather).rotation.y=PI+.47
 for(const sign of [-1,1]){
  part(graphite,x+.121*sign,2.04,z,.039,.54,.048).rotation.z=.39*sign
  part(steel,x+.025*sign,2.5,z,.012,.45,.012)
 }
 for(const y of [2.32,2.68])rod(light,x,y,z,.045,.108)
 part(trim,x,2.81,-3.36,.13,.143,1.48)
 part(steel,x,2.56,-3.17,.06,.058,.77).rotation.x=-.56
 // Two raked rows of hex dumbbells and a bench at the opposite corner.
 const head=new T.CylinderGeometry(1,1,1,6)
 for(const sign of [-1,1]){
  part(trim,3.16+.51*sign,.34,-3.02,.07,.68,.08).rotation.x=-.35
  part(graphite,3.16+.51*sign,.049,-3.02,.11,.098,.64)
 }
 for(let j=0;j<2;j++){
  const y=.358+j*.343,depth=-2.96-j*.23
  part(steel,3.16,y-.074,depth,1.31,.05,.233)
  part(orange,3.16,y-.062,depth+.118,1.245,.007,.005)
  for(let i=0;i<4;i++){
   const x=2.7+.304*i
   rod(light,x,y,depth,.019,.238).rotation.z=PI/2
   for(const side of [-1,1])part(trim,x+.107*side,y,depth,.081,.067,.081,head).rotation.z=PI/2
  }
 }
 for(const sign of [-1,1])part(steel,4.39+.41*sign,.21,-2.8,.08,.42,.28)
 part(orange,4.39,.425,-2.8,1.24,.039,.374)
 part(graphite,4.39,.49,-2.8,1.25,.106,.38)
 const flat=new T.MeshLambertMaterial({vertexColors:true})
 createBatcher(flat)(set)
 const rim=new T.DirectionalLight(0xffbd7f,3.94)
 rim.position.set(-4,3.1,-4)
 const front=new T.DirectionalLight(0xfff3eb,2.38)
 front.position.set(2.4,2.6,3.5)
 const ambient=new T.HemisphereLight(0xeaf1ff,0xacabbf,1.46)
 scene.add(rim,front,ambient)
 // The walkable mat is inset from the fixtures. Reserve a little extra
 // space around the near plane, including when looking down at the floor.
 function clip(a,b){
  let f=1
  if(b.x>6.46)f=Math.min(f,(6.46-a.x)/(b.x-a.x))
  if(b.x< -6.46)f=Math.min(f,(-6.46-a.x)/(b.x-a.x))
  if(b.z>8.61)f=Math.min(f,(8.61-a.z)/(b.z-a.z))
  if(b.z< -2.28)f=Math.min(f,(-2.28-a.z)/(b.z-a.z))
  return f
 }
 const clear=()=>1
 const view={side:0,back:0,up:0}
 function follow(player,aspect,yaw=0,pitch=.16,near=0,pickup=0){
  if(camera.aspect!==aspect)projectView(camera,aspect)
  // Ease past the near shoulder in tight quarters without taking away aim.
  // At arm's length the player's back would hide the cup and other props.
  // Offset the eye, keeping the player's chosen heading and throw intact.
  view.side=.38*near+.88*pickup
  view.up=.38*near+.28*pickup
  view.back=-(aspect<.8?.15:.52)*pickup
  const slope=pitch+(.085*near+.21*pickup)*Math.max(0,Math.min(1,(.6-pitch)/.42))
  frameShoulder(camera,player.pos,yaw,slope,0,.26*near,0,false,clip,clear,view)
 }
 function dispose(){
  set.traverse(m=>{
   if(!m.isMesh)return
   m.geometry.dispose()
   m.material.map?.dispose()
   m.material.dispose()
  })
  scene.remove(set,rim,front,ambient)
 }
 return {scene,camera,follow,dispose}
}
