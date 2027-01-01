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
 // Reflected window light, foam seams, painted sparring circle and scuffing.
 g.scale(w/1000,h/600)
 const band=g.createLinearGradient(0,0,0,600)
 for(const [y,c] of [[0,'#151922'],[.23,'#535a5e'],[.54,'#3a4151'],[1,'#101320']])band.addColorStop(y,c)
 g.fillStyle=band;g.fillRect(0,0,1000,600)
 fade(g,385,134,375,324,'#fabc6da1')
 fade(g,840,188,292,198,'#aecfff57')
 for(let i=0;i<11;i++){
  g.fillStyle='#0509114d'
  g.fillRect(i*100,0,1.5,600);g.fillRect(0,i*100,1000,1.5)
  g.fillStyle='#fbf2d916'
  g.fillRect(i*100+1.5,0,1.2,600);g.fillRect(0,i*100+1.5,1000,1.2)
 }
 g.strokeStyle='#f8953dac';g.lineWidth=4
 g.beginPath();g.arc(500,300,171,0,2*PI);g.stroke()
 g.lineWidth=1.6;g.strokeStyle='#efe7c964'
 g.beginPath();g.arc(500,300,163,0,2*PI);g.stroke()
 g.lineWidth=2;g.strokeRect(311,112,378,376)
 g.fillStyle='#edeada90';g.textAlign='center'
 g.font='italic 1000 40px Arial,sans-serif';g.fillText('RIFTLINGS',500,371)
 for(const x of [311,680])for(let i=0;i<5;i++)g.fillRect(x,279+i*10,9,3.5)
 for(const [x,y,rx,ry] of [[252,160,62,32],[300,116,48,21],[700,116,48,21],[746,190,110,44]])fade(g,x,y,rx,ry,'#07080eeb')
 for(const x of [440,560])fade(g,x,309,74,32,'#07070ecd')
 for(const x of [155,843])fade(g,x,240,203,415,'#090b15ae')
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

// An independent studio. Only the CPU image of the already loaded panorama
// is sampled. Actors, props and their shadow rigs remain owned by the caller.
export function trainingRoom(skyline){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.047,90)
 const lane=.39
 const set=new T.Group(),cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
 scene.background=new T.Color(0x131925)
 set.rotation.y=lane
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
 part(graphite,0,-.046,0,22,.088,16)
 part(artwork(1024,640,rubber),0,0,0,10,6,1,plane).rotation.x=-PI/2
 part(artwork(1536,512,(g,w,h)=>skylineView(g,w,h,skyline)),0,.85,-3.26,15,5,1,plane)
 // Full-height window bays with dark acoustic panels and a narrow sill.
 part(graphite,0,.24,-2.56,10,.48,.22)
 part(steel,0,.51,-2.53,10,.05,.25)
 part(trim,0,3.06,-2.57,10,.37,.38)
 part(glow,0,2.885,-2.37,8,.028,.034)
 for(let side of [-1,1]){
  for(let i=0;i<3;i++){
   const x=side*(1.48+1.4*i)
   part(graphite,x,1.7,-2.54,.091,2.45,.147)
   part(steel,x+.032,1.7,-2.465,.015,2.45,.012)
  }
  part(trim,side*6.54,1.67,-2.35,6.5,3.34,.28)
  for(let i=0;i<16;i++)part(graphite,side*(3.36+i*.103),1.67,-2.18,.051,3.34,.06)
  part(orange,side*3.36,1.54,-2.147,.04,3.08,.043)
  part(graphite,side*6.5,-.01,-2.26,6.6,.24,.4)
  for(let i=0;i<5;i++)part(steel,side*2.14,2.802-i*.064,-2.33,1.3,.026,.12).rotation.x=.38
 }
 // Padded posts and individually bound ropes on the far side of the mat.
 for(const sign of [-1,1]){
  const x=sign*2
  part(graphite,x,.663,-1.84,.185,1.326,.21)
  part(orange,x,.835,-1.717,.213,.838,.22)
  part(0xffac49,x-sign*.1,.83,-1.605,.015,.76,.003)
  part(graphite,x,.386,-1.72,.21,.082,.23)
  for(const y of [.32,.6,.89,1.184])part(graphite,x-sign*.21,y,-1.84,.28,.072,.067)
 }
 for(const y of [.32,.6,.89,1.184])rod(y===1.184?0xa04b2c:graphite,0,y,-1.84,.02,3.82).rotation.z=PI/2
 // Curved leather heavy bag, straps, swivel and suspended ceiling rail.
 const x=-2.48,z=-1.4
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
 part(trim,x,2.81,-1.93,.13,.143,1.48)
 part(steel,x,2.56,-1.86,.06,.058,.77).rotation.x=-.56
 // Two raked rows of hex dumbbells and a bench at the opposite corner.
 const head=new T.CylinderGeometry(1,1,1,6)
 for(const sign of [-1,1]){
  part(trim,2.53+.51*sign,.34,-1.11,.07,.68,.08).rotation.x=-.35
  part(graphite,2.53+.51*sign,.049,-1.11,.11,.098,.64)
 }
 for(let j=0;j<2;j++){
  const y=.358+j*.343,depth=-1.05-j*.23
  part(steel,2.53,y-.074,depth,1.31,.05,.233)
  part(orange,2.53,y-.062,depth+.118,1.245,.007,.005)
  for(let i=0;i<4;i++){
   const x=2.07+.304*i
   rod(light,x,y,depth,.019,.238).rotation.z=PI/2
   for(const side of [-1,1])part(trim,x+.107*side,y,depth,.081,.067,.081,head).rotation.z=PI/2
  }
 }
 for(const sign of [-1,1])part(steel,3.3+.41*sign,.21,-.1,.08,.42,.28)
 part(orange,3.3,.425,-.1,1.24,.039,.374)
 part(graphite,3.3,.49,-.1,1.25,.106,.38)
 const flat=new T.MeshLambertMaterial({vertexColors:true})
 createBatcher(flat)(set)
 const rim=new T.DirectionalLight(0xffbd7f,3.94)
 rim.position.set(-4,3.1,-4)
 const front=new T.DirectionalLight(0xfff3eb,2.38)
 front.position.set(2.4,2.6,3.5)
 const ambient=new T.HemisphereLight(0xeaf1ff,0xacabbf,1.46)
 scene.add(rim,front,ambient)
 const clear=()=>1
 function follow(player,aspect){
  if(camera.aspect!==aspect)projectView(camera,aspect)
  // Same shoulder, pitch and boom as the office. Face the sparring lane
  // slightly across the mat so the next blow stays visible behind the guard.
  frameShoulder(camera,player.pos,-lane,.16,0,0,0,false,clear,clear)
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
