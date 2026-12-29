import * as T from 'three'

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
 g.fillStyle='#07151d6a';g.fillRect(0,0,w,h)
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
 for(let i=0;i<20;i++){
  const angle=2*PI*i/20+rand(-.11,.11)
  let u=0,v=0,a=angle
  g.beginPath();g.moveTo(0,0)
  const length=i%3?rand(66,172):rand(215,439)
  for(let r=1;r<length;){
   const inc=rand(7,28)
   a=angle+rand(-.29,.29)
   u+=inc*cos(a);v+=inc*sin(a)
   g.lineTo(u,v)
   if(r<100&&rand(0,1)>.5){
    g.lineTo(u+22*cos(a+.84),v+22*sin(a+.84));g.moveTo(u,v)
   }
   r+=inc
  }
  g.lineJoin='bevel'
  g.lineWidth=3.8;g.strokeStyle='#050a16d9';g.stroke()
  g.lineWidth=1.9;g.strokeStyle='#d4eff7e0';g.stroke()
 }
 for(let k=0;k<36;k++){
  const t=2*PI*k/36,r=rand(14,49)
  g.beginPath();g.moveTo(0,0);g.lineTo(r*cos(t),r*sin(t))
  g.lineTo(.86*r*cos(t+.31),.86*r*sin(t+.31));g.closePath()
  g.fillStyle=k%5?'#070a13':'#172437';g.fill()
  g.strokeStyle='#101927';g.lineWidth=1;g.stroke()
 }
 for(let i=0;i<175;i++){
  const a=rand(0,2*PI),r=rand(1,1.29)**14
  g.fillStyle=i%3?'#baddff':'#65808c'
  g.fillRect(r*cos(a),r*sin(a),rand(.3,2.6),rand(.5,3))
 }
 g.restore()
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map,color:0xe0e7f8})
}

export function restoreScreen(item,local){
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
 // The broken trim hangs down on the side nearest the incoming blow.
 const s=local.x<0?-1:1
 const skew=new T.Mesh(new T.BoxGeometry(.013,.318,.015),
  new T.MeshPhongMaterial({color:0x253039,shininess:40,specular:0x4f667f}))
 skew.rotation.set(-.206,0,.094*s)
 skew.position.set(.414*s,.013,.052)
 item.node.add(skew)
 item.screenHit=local.clone();item.damageParts=[torn,skew]
 return face
}

// One short impact sample per material, with delayed granular clinks and
// a lower plastic snap under the sharp panel crack. No external sound files.
const sounds=new Map()
function impact(audio,monitor){
 if(audio?.state!=='running')return
 const rate=audio.sampleRate,key=rate+'-'+monitor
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
  sound(0,.51,monitor?114:212,28,.68)
  sound(.018,.23,monitor?332:811,34,.63)
  for(let i=0;i<28;i++)sound(rand(.01,.75)**1.6,rand(.028,.11),monitor?rand(750,4160):rand(980,2740),rand(21,92),monitor?.75:.35)
  if(monitor)for(let i=0;i<9;i++)sound(.037+rand(0,.185),.093,rand(110,442),106,1.3)
  for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i])*.61
  sounds.set(key,buffer)
 }
 const source=audio.createBufferSource()
 source.buffer=buffer;source.playbackRate.value=rand(.93,1.07)
 source.connect(audio.destination);source.start()
}

export function createPropFX(scene,hideSlot){
 const scraps=[],flicker=[]
 const capacity=340,matrix=new T.Matrix4(),scaleBuffer=new T.Vector3()
 const pieces=new T.InstancedMesh(new T.DodecahedronGeometry(.5,0),
  new T.MeshPhongMaterial({specular:0x8d969a,shininess:35}),capacity)
 const sparks=new T.InstancedMesh(new T.BoxGeometry(),
  new T.MeshBasicMaterial({color:0xffefb0,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),capacity)
 for(const m of [pieces,sparks]){
  m.frustumCulled=m.visible=false
  m.count=0
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(m)
 }
 function breakProp(item,point,velocity,audio){
  if(!item||item.broken||!['monitor','pot'].includes(item.kind))return false
  const monitor=item.kind==='monitor'
  hideSlot(item)
  item.broken=true
  const node=item.node,center=node.getWorldPosition(new V())
  const local=node.worldToLocal((point||center).clone())
  const v=velocity||new V()
  if(monitor){
   local.set(clamp(local.x,-.353,.353),clamp(local.y,-.1,.283),.028)
   flicker.push({face:damagePanel(item,local),age:0})
  }else{
   node.visible=false
   local.set(0,-item.size*.36,0)
  }
  const origin=node.localToWorld(local.clone())
  const speed=clamp(Math.hypot(v.x,v.y,v.z)*.098,.7,1.56)
  const size=monitor?1:clamp(item.size*1.5,.42,1.3)
  const tabletop=!item.b&&center.y-item.halfHeight>.68
  const surface=tabletop?{x:center.x,y:center.y-item.halfHeight,z:center.z}:null
  for(let j=0;j<(monitor?72:88);j++){
   const spark=monitor&&j<27,leaf=!monitor&&j<14,grit=!monitor&&j>=39
   const a=rand(0,2*PI),r=rand(.24,spark?4.4:2.19)*speed
   const color=spark?0xfffbc3:leaf?[0x437847,0x264d33,0x67834b][j%3]:
    grit?[0x44372a,0x724a35,0x917455][j%3]:monitor?
     [0x0e1a25,0x32404d,0x232a32,0x090f16,0xacc6cc,0xc68f64][j%6]:
     [0xd1b38a,0xd4cec1,0xb39873,0xf0e7d4][j%4]
   const k=rand(.5,1.45)*size
   const scale=spark?new V(.004,.004,.068):leaf?new V(.076,.013,.164):
    grit?new V(.023,.019,.029):monitor?new V(.023,.013,j%4?.059:.162):new V(.079,.028,.136)
   scale.multiplyScalar(k)
   const pos=origin.clone()
   if(leaf)pos.y+=rand(.14,.62)*size
   if(!spark){
    pos.x+=rand(-.071,.071)*size;pos.z+=rand(-.067,.067)*size
   }
   const vel=new V(r*sin(a)+.115*v.x,rand(-.32,spark?3.2:2.33),r*cos(a)+.115*v.z)
   const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),a)
   if(spark)q.setFromUnitVectors(new V(0,0,1),vel.clone().normalize())
   const spin=new T.Quaternion().setFromAxisAngle(new V(rand(-1,1),rand(-1,1),rand(-1,1)).normalize(),rand(.09,.37))
   scraps.push({spark,leaf,scale,pos,vel,q,spin,ink:new T.Color(color),surface,age:0,life:spark?rand(.09,.33):rand(3.5,7),bounces:0})
  }
  if(scraps.length>capacity)scraps.splice(0,scraps.length-capacity)
  impact(audio,monitor)
  update(0)
  return true
 }
 const stepSpin=new T.Quaternion(),rest=new T.Quaternion()
 function update(dt){
  if(!scraps.length&&!flicker.length)return
  for(let i=flicker.length-1;i>=0;i--){
   const a=flicker[i]
   a.age+=dt
   const dim=a.age<.057?1.9:a.age<.099?.09:a.age<.142?1.1:.78
   a.face.color.setRGB(.95*dim,.97*dim,dim)
   if(a.age>.19)flicker.splice(i,1)
  }
  let active=0
  pieces.count=sparks.count=0
  for(const f of scraps){
   f.age+=dt
   if(f.age>=f.life)continue
   const {pos,vel,surface}=f
   if(f.bounces<3){
    vel.y-=dt*(f.leaf?5.2:9.81)
    pos.addScaledVector(vel,dt)
    if(!f.spark)f.q.multiply(stepSpin.identity().slerp(f.spin,dt*60))
    const on=surface&&Math.abs(pos.x-surface.x)<(surface.y>.99?.31:1)&&
     pos.z>surface.z-.295&&pos.z<surface.z+.681
    const floor=(on?surface.y:0)+.009+f.scale.y*.46
    if(pos.y<floor&&vel.y<0){
     pos.y=floor;vel.x*=.53;vel.z*=.53;vel.y*=-.29
     f.bounces++
     if(vel.y<.34)f.bounces=3
    }
   }else{
    rest.setFromAxisAngle(T.Object3D.DEFAULT_UP,f.ink.r*29)
    f.q.slerp(rest,Math.min(1,dt*18))
   }
   const mesh=f.spark?sparks:pieces
   const fade=clamp((f.life-f.age)/(f.spark?.05:.72),0,1)
   matrix.compose(pos,f.q,scaleBuffer.copy(f.scale).multiplyScalar(fade))
   mesh.setMatrixAt(mesh.count,matrix)
   if(!f.spark)mesh.setColorAt(mesh.count,f.ink)
   mesh.count++
   scraps[active++]=f
  }
  scraps.length=active
  for(const mesh of [pieces,sparks]){
   mesh.visible=mesh.count>0
   if(!mesh.visible)continue
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 return {breakProp,update,clear(){
  scraps.length=flicker.length=pieces.count=sparks.count=0
  pieces.visible=sparks.visible=false
 }}
}
