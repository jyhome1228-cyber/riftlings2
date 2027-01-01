import * as T from 'three'
import {fractureWeb} from './glass.js'
import {chipShadows,supported} from './debris.js'
import {furnitureParts} from './furniture-parts.js'

const {sin,cos,PI}=Math
const V=T.Vector3,clamp=T.MathUtils.clamp
const rand=(min,max)=>min+Math.random()*(max-min)

export function detailBook(b,mesh,i){
 // Staggered page ends, cloth binding, foil headbands and a ribbon marker.
 for(let j=0;j<6;j++){
  mesh(b,j%2?0xb9a585:0xd4c8af,.095,.0066*(j-2.5),.002,.0017,.001,.249-j*.002)
 }
 for(const sign of [-1,1]){
  mesh(b,0xceb381,-.103,0,sign*.114,.0015,.045,.002)
  mesh(b,0xe2d7c2,-.001,sign*.0235,0,.183,.001,.259)
 }
 const accent=[0xcd593b,0x212e3d,0xdeae60,0x679495][i%4]
 mesh(b,accent,-.047,.008,.138,.011,.0015,.029).rotation.y=.085
 mesh(b,0xb2996e,-.048,.0088,.145,.01,.0006,.0015)
}

// Share one coating on clean and damaged screens. Reflections stay in
// studio coordinates even while a display rotates above the actor's hands.
export function screenGlass(map,color=0xecf2fc){
 const panel=new T.MeshBasicMaterial({map,color})
 panel.customProgramCacheKey=()=>'coated-display'
 panel.onBeforeCompile=s=>{
  const vary='varying vec3 displayWorld; varying vec3 displayN;\n'
  s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',`
   vec4 worldPixel=vec4(transformed,1.);
   vec3 nPixel=normal;
   #ifdef USE_INSTANCING
    worldPixel=instanceMatrix*worldPixel;
    nPixel=mat3(instanceMatrix)*nPixel;
   #endif
   displayWorld=(modelMatrix*worldPixel).xyz;
   displayN=mat3(modelMatrix)*nPixel;
   #include <project_vertex>`)
  s.fragmentShader=vary+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 look=displayWorld-cameraPosition;
   vec3 viewRay=normalize(look);
   vec3 n=normalize(displayN);
   vec3 ray=reflect(viewRay,n);
   float grazing=1.-clamp(abs(dot(viewRay,n)),0.,1.);
   vec2 lamp=displayWorld.xz+ray.xz*((3.48-displayWorld.y)/max(ray.y,.01));
   lamp=abs(mod(lamp+vec2(1.,1.5),vec2(2.,3.))-vec2(1.,1.5));
   float strip=(1.-smoothstep(.42,.72,lamp.x))*(1.-smoothstep(.02,.18,abs(lamp.y-.12)))*smoothstep(.12,.44,ray.y);
   vec2 windowXY=displayWorld.xy+ray.xy*((7.98-displayWorld.z)/max(ray.z,.01));
   float sky=smoothstep(.62,1.43,windowXY.y)*(1.-smoothstep(3.1,3.59,windowXY.y))*
    (1.-smoothstep(6.6,7.,abs(windowXY.x)))*smoothstep(.2,.63,ray.z);
   float mullion=smoothstep(.01,.15,abs(mod(windowXY.x+.7,1.4)-.7));
   float reflectance=.027+.29*grazing*grazing;
   outgoingLight*=1.-reflectance;
   outgoingLight+=reflectance*(vec3(.10,.125,.145)+vec3(.69,.86,1.)*sky*(.16+.84*mullion)+vec3(1.,.93,.81)*strip*2.);
   #include <opaque_fragment>`)
 }
 return panel
}

// Retain the artwork outside the failed LCD matrix. The fracture origin is
// computed in screen space, so opposing shots tear the panel in different places.
function deadPixels(item,at){
 // Recorded local damage regenerates the same split lines after a floor change.
 let seed=(3928+at.x*415247+at.y*64183)|0
 const rand=(min,max)=>min+((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296*(max-min)
 const c=document.createElement('canvas')
 c.width=640;c.height=368
 const g=c.getContext('2d'),w=c.width,h=c.height
 const x=clamp(at.x/.785+.5,.065,.935)*w,y=clamp(.5-(at.y-.093)/.448,.075,.925)*h
 const image=item.display.map.image
 const draw=(dx,dy)=>g.drawImage(image,...item.screen,dx,dy,w,h)
 draw(0,0)
 g.fillStyle='#07151d76';g.fillRect(0,0,w,h)
 // A damaged gate driver leaves stale, offset columns beside the black line.
 const cut=clamp(x+(x>w/2?-1:1)*rand(135,234),0,w)
 g.save();g.beginPath();g.rect(Math.min(cut,x),0,Math.abs(cut-x),h);g.clip()
 draw(rand(-18,18),rand(-38,24));g.fillStyle='#3521406b';g.fillRect(0,0,w,h);g.restore()
 const start=Math.max(0,x-rand(45,100)),end=Math.min(w,x+rand(50,118))
 g.fillStyle='#070d14';g.fillRect(start,0,end-start,h)
 for(let j=0;j<27;j++){
  g.save()
  g.beginPath();g.rect(0,y+rand(-65,65),w,rand(1,8));g.clip()
  g.globalAlpha=.48;draw(rand(-62,62),rand(-3,3))
  g.restore()
 }
 const rgb=['#c4e9f9','#71ecea','#4d38bc','#b4186b','#c9ece4','#042441','#8fa2d8']
 for(let j=0;j<78;j++){
  g.fillStyle=rgb[j%rgb.length];g.globalAlpha=rand(.2,.94)
  const u=rand(start,end)
  g.fillRect(u,j%3?0:y,rand(.55,j%9?1.5:9),j%2?h:y)
 }
 for(let j=0;j<16;j++){
  g.fillStyle=rgb[j%rgb.length];g.globalAlpha=rand(.26,.7)
  g.fillRect(j%3?0:x,y+rand(-24,24),w,rand(.4,2))
 }
 g.globalAlpha=1
 g.save();g.translate(x,y)
 // The dead region spreads asymmetrically through the liquid-crystal film.
 const scar=(cx,cy,a,b,phase)=>{
  g.beginPath()
  for(let k=0;k<85;k++){
   const t=k*2*PI/85,m=1+.12*cos(t*3+phase)+.086*sin(t*7)+rand(-.045,.045)
   g.lineTo(cx+a*cos(t)*m,cy+b*sin(t)*m)
  }
  g.closePath()
  g.fillStyle='#040812';g.fill()
  g.lineWidth=1.5;g.strokeStyle='#232340';g.stroke()
 }
 for(let k=0;k<16;k++){
  const a=rand(0,2*PI),d=rand(33,97)
  scar(cos(a)*d,sin(a)*d,rand(1.7,10),rand(1.8,7.8),a)
 }
 scar(5,1,69,49,2.41);scar(-17,17,47,58,1.83)
 g.save();g.scale(687,620)
 fractureWeb(g,(x*2187+y*331)|0,true)
 g.restore()
 for(let k=0;k<8;k++){
  const a=2*PI*k/8+rand(-.32,.31),r=rand(6,17)
  g.beginPath();g.moveTo(0,0);g.lineTo(r*cos(a),r*sin(a))
  g.lineTo(r*cos(a+.71)*.69,r*sin(a+.71)*.69);g.closePath()
  g.fillStyle=k%3?'#18232c':'#a8b6c5';g.fill()
 }
 g.restore()
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return screenGlass(map,0xe0e7f8)
}

import {crackLaptop,restoreLaptop} from './laptop.js'
export function restoreScreen(item,local){
 if(item.kind==='laptop'){
  item.screenHit=local?.clone()||null
  return local?crackLaptop(item.node):restoreLaptop(item.node)
 }
 if(item.damageParts){
  for(const m of item.damageParts){
   m.removeFromParent()
   m.material.map?.dispose();m.material.dispose();m.geometry.dispose()
  }
  item.node.traverse(m=>{if(m.material===item.display)m.visible=true})
  item.damageParts=null;item.screenHit=null
 }
 if(!local)return
 const face=damagePanel(item,local)
 face.color.setRGB(.95*.78,.97*.78,.78)
}
function damagePanel(item,local){
 const face=deadPixels(item,local)
 item.node.traverse(m=>{if(m.material===item.display)m.visible=false})
 const torn=new T.Mesh(new T.PlaneGeometry(.785,.448),face)
 torn.position.set(0,.093,.024)
 item.node.add(torn)
 // Pivot around the surviving upper clip rather than the centre of the strip.
 const s=local.x<0?-1:1
 const skew=new T.Mesh(new T.BoxGeometry(.013,.318,.015).translate(0,-.159,0),
  new T.MeshPhongMaterial({color:0x253039,shininess:40,specular:0x4f667f}))
 skew.rotation.set(-.206,0,.094*s)
 skew.position.set(.401*s,.172,.018)
 // Exposed connector contacts at the sprung edge.
 const pins=new T.Mesh(new T.BoxGeometry(.006,.117,.005),new T.MeshPhongMaterial({color:0xb89763,shininess:55}))
 pins.position.set(.402*s,-.022,.022)
 item.node.add(pins)
 face.userData.trim=skew
 face.userData.bias=s
 item.node.add(skew)
 item.screenHit=local.clone();item.damageParts=[torn,skew,pins]
 return face
}

// One short impact sample per material, with delayed granular clinks and
// a lower plastic snap under the sharp panel crack. No external sound files.
const sounds=new Map()
function impact(audio,monitor,chair=false){
 if(audio?.state!=='running')return
 const rate=audio.sampleRate,key=rate+'-'+(chair?'chair':monitor)
 let buffer=sounds.get(key)
 if(!buffer){
  buffer=audio.createBuffer(1,Math.ceil(rate*.86),rate)
  const data=buffer.getChannelData(0)
  const sound=(t0,amp,f,decay,noise)=>{
   let prev=0
   const start=Math.floor(t0*rate)
   for(let i=start;i<Math.min(data.length,start+Math.ceil(rate*6/decay));i++){
    const n=rand(-1,1),t=(i-start)/rate,phase=2*PI*f*t
    data[i]+=amp*Math.exp(-decay*t)*(.65*sin(phase)+.26*sin(phase*1.56)+(n-prev)*noise)
    prev=n
   }
  }
  if(chair){
   // The seat bracket snaps before the column rattles against the casters.
   sound(0,.65,78,24,.36)
   sound(.016,.38,194,33,.75)
   sound(.051,.19,487,16,.23)
   for(let j=0;j<8;j++)sound(.073+j*.057,.15-j*.012,rand(166,691),56,.63)
  }else{
   sound(0,.51,monitor?114:212,28,.68)
   sound(.018,.23,monitor?332:811,34,.63)
   for(let i=0;i<28;i++)sound(rand(.01,.75)**1.6,rand(.028,.11),monitor?rand(750,4160):rand(980,2740),rand(21,92),monitor?.75:.35)
   if(monitor)for(let i=0;i<9;i++)sound(.037+rand(0,.185),.093,rand(110,442),106,1.3)
  }
  for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i])*.61
  sounds.set(key,buffer)
 }
 const source=audio.createBufferSource()
 source.buffer=buffer;source.playbackRate.value=rand(.93,1.07)
 source.connect(audio.destination);source.start()
}

// Thin, bowed ceramic pieces retain the curvature of the original pot.
function ceramicChip(){
 const rim=[[-.5,.32],[-.15,-.42],[.43,-.31],[.5,.15],[.09,.51]]
 const shape=new T.Shape(rim.map(p=>new T.Vector2(...p)))
 const geo=new T.ExtrudeGeometry(shape,{depth:.49,bevelEnabled:false})
 geo.translate(0,0,-.245).rotateX(-PI/2)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.25-2*p.getX(i)**2)
 geo.computeVertexNormals()
 return geo
}

export function createPropFX(scene,hideSlot,desks=[]){
 const scraps=[],flicker=[],parts=furnitureParts(scene,desks)
 const capacity=340,matrix=new T.Matrix4(),scaleBuffer=new T.Vector3()
 const pieces=new T.InstancedMesh(new T.DodecahedronGeometry(.5,0),
  new T.MeshPhongMaterial({specular:0x8d969a,shininess:35}),capacity)
 const ceramic=new T.InstancedMesh(ceramicChip(),new T.MeshPhongMaterial({specular:0x515355,shininess:57}),capacity)
 const shadows=chipShadows(scene,capacity,'Prop contact')
 pieces.receiveShadow=ceramic.receiveShadow=true
 pieces.name='Display and soil debris';ceramic.name='Ceramic shards'
 const sparks=new T.InstancedMesh(new T.BoxGeometry(),
  new T.MeshBasicMaterial({color:0xffefb0,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),capacity)
 const pools=[pieces,sparks,ceramic]
 for(const m of pools){
  m.frustumCulled=m.visible=false
  m.count=0
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(m)
 }
 function breakProp(item,point,velocity,audio){
  if(!item||item.broken||item.absent||item.owner)return false
  const chair=item.kind==='chair',monitor=item.kind==='monitor'||item.kind==='laptop'
  // Only the launched object comes apart. A parked chair may still be
  // occupied, and an anchored display retains its damaged LCD and stand.
  const split=(chair||item.kind==='monitor')&&item.b&&!item.dropped&&velocity&&
   (item.b.dislodged||item.thrower&&!item.debris&&Math.hypot(velocity.x,velocity.y,velocity.z)>3.1)
  if(!split&&!monitor&&item.kind!=='pot')return false
  hideSlot(item)
  item.broken=true
  const node=item.node,center=node.getWorldPosition(new V())
  const local=node.worldToLocal((point||center).clone())
  const v=velocity||new V()
  if(split){
   parts.scatter(item,v)
   item.absent=true
   node.visible=false
   if(item.shadow)item.shadow.visible=false
   local.clampScalar(-.29,.29)
  }else if(item.kind==='laptop'){
   local.set(clamp(local.x,-.22,.22),clamp(local.y,.018,.25),-.155)
   restoreScreen(item,local)
  }else if(monitor){
   local.set(clamp(local.x,-.353,.353),clamp(local.y,-.1,.283),.028)
   flicker.push({face:damagePanel(item,local),age:0})
  }else{
   node.visible=false
   local.set(0,-item.size*.36,0)
  }
  const origin=node.localToWorld(local.clone())
  const speed=clamp(Math.hypot(v.x,v.y,v.z)*.098,.7,1.56)
  const size=monitor||chair?1:clamp(item.size*1.5,.42,1.3)
  // Laptop origins are at their hinges, monitor origins are at the stand.
  // Use the real support for both instead of guessing the top from the pivot.
  const desk=!item.b&&desks.find(d=>supported(d,center.x,center.z))
  const top=desk?(desk.topY??.755)+.026:center.y-item.halfHeight
  const surface=!item.b&&top>.68?{x:center.x,y:top,z:center.z,desk}:null
  for(let j=0;j<(chair?28:monitor?72:88);j++){
   const spark=monitor&&j<27,leaf=!monitor&&!chair&&j<14,grit=!monitor&&!chair&&j>=39
   const shard=!monitor&&!chair&&!leaf&&!grit
   const a=rand(0,2*PI),r=rand(.24,spark?4.4:grit?1.5:2.19)*speed
   const color=spark?0xfffbc3:leaf?[0x437847,0x264d33,0x67834b][j%3]:
    grit?[0x44372a,0x724a35,0x917455][j%3]:chair?[0x1e2631,0x354553,0x8f989c][j%3]:monitor?
     [0x0e1a25,0x32404d,0x232a32,0x090f16,0xacc6cc,0xc68f64][j%6]:
     [0xd1b38a,0xd4cec1,0xb39873,0xf0e7d4][j%4]
   const k=rand(.5,1.45)*size
   const scale=spark?new V(.004,.004,.068):leaf?new V(.076,.013,.164):
    grit?new V(.023,.019,.029):chair?new V(.026,.015,.073):monitor?new V(.023,.013,j%4?.059:.162):new V(.079,.028,.136)
   scale.multiplyScalar(k)
   const pos=origin.clone()
   if(leaf)pos.y+=rand(.14,.62)*size
   if(shard){
    pos.x+=sin(a)*.162*item.size;pos.z+=cos(a)*.162*item.size
    pos.y+=rand(-.17,.16)*item.size
   }else if(!spark){
    pos.x+=rand(-.071,.071)*size;pos.z+=rand(-.067,.067)*size
   }
   const vel=new V(r*sin(a)+.115*v.x,rand(-.32,spark?3.2:2.33),r*cos(a)+.115*v.z)
   const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),a)
   if(spark)q.setFromUnitVectors(new V(0,0,1),vel.clone().normalize())
   const spin=new T.Quaternion().setFromAxisAngle(new V(rand(-1,1),rand(-1,1),rand(-1,1)).normalize(),rand(.09,.37))
   scraps.push({spark,leaf,shard,scale,pos,vel,q,spin,ink:new T.Color(color),surface,base:0,
    restitution:leaf?.04:grit?.12:shard?.36:.24,age:0,life:spark?rand(.09,.33):rand(3.5,7),bounces:0})
  }
  if(scraps.length>capacity)scraps.splice(0,scraps.length-capacity)
  impact(audio,monitor,chair)
  update(0)
  return true
 }
 const stepSpin=new T.Quaternion(),rest=new T.Quaternion(),forward=new V(0,0,1),direction=new V()
 function update(dt){
  parts.update(dt)
  if(!scraps.length&&!flicker.length)return
  for(let i=flicker.length-1;i>=0;i--){
   const a=flicker[i]
   a.age+=dt
   const dim=a.age<.057?1.9:a.age<.099?.09:a.age<.142?1.1:.78
   a.face.color.setRGB(.95*dim,.97*dim,dim)
   const trim=a.face.userData.trim
   if(trim){
    const oscillation=Math.sin(a.age*33)*Math.exp(-a.age*8)
    trim.rotation.x=-.206+.17*oscillation
    trim.rotation.z=a.face.userData.bias*(.094+.066*oscillation)
   }
   if(a.age>.66)flicker.splice(i,1)
  }
  let active=0
  pieces.count=sparks.count=ceramic.count=0
  for(const f of scraps){
   f.age+=dt
   if(f.age>=f.life)continue
   const {pos,vel,surface}=f
   // If the desk shatters a moment after a screen, settled chips fall too.
   if(f.bounces===3&&f.base&&surface?.desk&&surface.desk.level===2){
    f.bounces=0;f.base=0
   }
   if(f.bounces<3){
    const above=surface&&pos.y>=surface.y-.01
    if(f.leaf)vel.multiplyScalar(Math.exp(-2.3*dt))
    pos.addScaledVector(vel,dt)
    pos.y-=4.905*dt*dt;vel.y-=9.81*dt
    if(f.spark)f.q.setFromUnitVectors(forward,direction.copy(vel).normalize())
    else f.q.multiply(stepSpin.identity().slerp(f.spin,Math.min(1,dt*60)))
    const on=above&&(surface.desk?supported(surface.desk,pos.x,pos.z):
     Math.abs(pos.x-surface.x)<(surface.y>.99?.31:1)&&pos.z>surface.z-.295&&pos.z<surface.z+.681)
    f.base=on?surface.y:0
    const floor=f.base+.007+f.scale.y*.5
    if(pos.y<floor&&vel.y<0){
     pos.y=floor;vel.x*=.53;vel.z*=.53;vel.y*=-f.restitution
     f.bounces++
     if(vel.y<.34||f.bounces>=3){f.bounces=3;vel.set(0,0,0)}
    }
   }else{
    rest.setFromAxisAngle(T.Object3D.DEFAULT_UP,f.spin.y*29)
    f.q.slerp(rest,Math.min(1,dt*18))
   }
   const mesh=f.spark?sparks:f.shard?ceramic:pieces
   const fade=clamp((f.life-f.age)/(f.spark?.05:.72),0,1)
   if(!f.spark)shadows.add(pos,f.q,f.scale,f.base,fade)
   scaleBuffer.copy(f.scale).multiplyScalar(fade)
   if(f.spark)scaleBuffer.z*=clamp(vel.length()*.33,.14,1.6)
   matrix.compose(pos,f.q,scaleBuffer)
   mesh.setMatrixAt(mesh.count,matrix)
   if(!f.spark)mesh.setColorAt(mesh.count,f.ink)
   mesh.count++
   scraps[active++]=f
  }
  scraps.length=active
  shadows.flush()
  for(const mesh of pools){
   mesh.visible=mesh.count>0
   if(!mesh.visible)continue
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 return {breakProp,update,clear(){
  parts.clear()
  scraps.length=flicker.length=0
  for(const mesh of pools){mesh.count=0;mesh.visible=false}
  shadows.flush()
 }}
}
