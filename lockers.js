import * as T from 'three'
import {brushedMetal,softPatch} from './surfaces.js'
import {knuckles} from './combat.js'

const {sin,cos,abs,PI}=Math
const {clamp,smoothstep:smooth,lerp}=T.MathUtils
const V=T.Vector3
const slots=[[-3.89,-7.32,'01'],[3.89,-7.32,'02'],[4.81,-7.32,'03']]

// Fine powder-coat stipple. Long, faint scratches catch the light across
// the enamel, while the louvers retain their own dark, unpainted undersides.
function enamel(){
 const cv=document.createElement('canvas')
 cv.width=cv.height=512
 const g=cv.getContext('2d',{willReadFrequently:true})
 let seed=831
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const base=g.createLinearGradient(0,0,94,512)
 base.addColorStop(0,'#b8c3c6');base.addColorStop(.47,'#aebbc1');base.addColorStop(1,'#8e9fa8')
 g.fillStyle=base;g.fillRect(0,0,512,512)
 const img=g.getImageData(0,0,512,512)
 let state=seed
 const bytes=img.data
 for(let i=0;i<bytes.length;i+=4){
  const x=state=Math.imul(state,1664525)+1013904223>>>0
  const y=state=Math.imul(state,1664525)+1013904223>>>0
  const a=10*((x+y)/4294967296-1)
  bytes[i]+=a;bytes[i+1]+=a;bytes[i+2]+=a
 }
 seed=state
 g.putImageData(img,0,0)
 for(let i=0;i<230;i++){
  const x=rand()*514,y=rand()**.5*512
  g.strokeStyle=i%2?'#33404830':'#fbfffc56'
  g.lineWidth=.22+rand()*.8;g.beginPath();g.moveTo(x,y)
  g.lineTo(x+(rand()-.5)*rand()**3*42,y+(rand()-.5)*6);g.stroke()
 }
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.00078,specular:0x424c50,shininess:42})
}
function badge(number){
 const cv=document.createElement('canvas')
 cv.width=768;cv.height=196
 const g=cv.getContext('2d')
 g.fillStyle='#182731';g.fillRect(0,0,768,196)
 g.fillStyle='#e3ae61';g.fillRect(0,0,178,196)
 g.fillStyle='#1e2a32';g.font='bold 112px Arial';g.textAlign='center';g.fillText(number,89,138)
 g.textAlign='left';g.fillStyle='#f4f5ed';g.font='bold 80px sans-serif';g.fillText('개인 보관함',219,103,530)
 g.fillStyle='#bec9ce';g.font='bold 34px Arial';g.fillText('S T A F F     L O C K E R',224,162)
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}

function fitCabinets(root,mesh,batch){
 const enamelled=enamel(),steel=brushedMetal(0xc3c7c6),seal=0x182128,inner=0x28333e
 const led=new T.MeshBasicMaterial({color:0x95ffdc})
 const shadow=softPatch(0x0c1216,.71)
 const face=new T.PlaneGeometry(),ground=face.clone().rotateX(-PI/2)
 const rod=new T.CylinderGeometry(.5,.5,1,12)
 const dial=rod.clone().rotateX(PI/2)
 const result=[]
 for(const [x,z,num] of slots){
  // Hinges face away from the central route, so the leaf always swings
  // to the far side of someone approaching from the aisle.
  const j=Math.sign(x),cx=j*.391
  const b=(color,u,y,v,w,h,d,geo)=>mesh(root,color,x+u,y,z+v,w,h,d,geo)
  b(shadow,0,.009,0,1.64,1,1.43,ground)
  b(seal,0,.057,0,.787,.107,.684)
  b(enamelled,0,.127,0,.856,.06,.738)
  b(inner,0,1.079,-.347,.853,1.896,.046)
  b(enamelled,0,2.014,0,.86,.072,.75)
  b(steel,0,1.995,.375,.852,.007,.003)
  b(0x485961,0,1.967,.354,.8,.022,.013)
  b(seal,0,.162,.016,.77,.017,.625)
  b(steel,0,1.902,-.076,.022,.754,.022,rod).rotation.z=PI/2
  for(const side of [-1,1]){
   b(enamelled,side*.406,1.054,0,.046,1.896,.743)
   b(inner,side*.374,1.063,-.004,.018,1.837,.684)
   b(seal,side*.379,1.065,.338,.04,1.825,.02)
   b(steel,side*.392,1.064,.369,.004,1.857,.005)
   b(steel,side*.339,1.906,-.083,.023,.13,.046)
   b(steel,side*.309,1.861,-.067,.032,.016,.086)
  }
  for(let k=-6;k<=6;k++)b(0x384550,k*.055,.174,.004,.019,.006,.496)
  for(const y of [.282,1.049,1.85]){
   b(steel,cx,y,.38,.026,.111,.026,rod)
   for(const q of [-1,1])b(seal,cx,y+q*.034,.38,.028,.005,.028,rod)
  }
  const hinge=new T.Group()
  hinge.position.set(x+cx,0,z+.363)
  root.add(hinge)
  const d=(color,u,y,v,w,h,t,geo)=>mesh(hinge,color,u-cx,y,v,w,h,t,geo)
  // The louver is an actual aperture. A dark return behind each fold
  // keeps the metal readable against both the office and the bright lift.
  const lower=1.375,upper=1.754
  for(const [lo,hi] of [[.16,lower],[upper,1.966]]){
   const h=hi-lo,y=lo+h*.5
   d(enamelled,0,y,0,.765,h,.025)
   d(inner,0,y,-.014,.764,h,.004)
  }
  for(const side of [-1,1]){
   d(enamelled,side*.326,1.5645,0,.113,upper-lower,.025)
   d(inner,side*.326,1.5645,-.014,.113,upper-lower,.004)
   d(0x56626b,side*.273,1.565,.013,.016,.397,.009)
   d(steel,side*.278,1.565,.018,.003,.402,.003)
   d(0x495865,side*.266,1.565,-.012,.014,.395,.016)
   for(const h of [1.385,1.743]){
    d(steel,side*.273,h,.019,.01,.01,.003,dial)
    d(seal,side*.273,h,.021,.006,.001,.001)
   }
  }
  for(let k=0;k<=6;k++){
   const y=lower+k*(upper-lower)/6
   d(seal,0,y,-.002,.535,.011,.024)
   d(0x41505a,0,y+.004,-.015,.535,.004,.006)
   d(0x6a7c84,0,y,.017,.533,.013,.027).rotation.x=.24
   d(steel,0,y+.003,.03,.533,.003,.003)
  }
  d(inner,0,1.247,.014,.44,.126,.009)
  d(steel,0,1.247,.02,.436,.12,.008)
  d(badge(num),0,1.247,.0245,.416,.106,1,face)
  const grip=-j*.288
  d(seal,grip,1.038,.021,.112,.312,.017)
  d(0x344149,grip,1.041,.03,.093,.286,.008)
  d(led,grip,1.16,.036,.041,.008,.003)
  d(steel,grip,1.022,.075,.023,.183,.023,rod)
  for(const h of [.939,1.105])d(steel,grip,h,.053,.026,.026,.05,dial)
  d(steel,grip,.865,.026,.042,.042,.026,dial)
  d(seal,grip,.865,.04,.006,.019,.002)
  // Lower pressed seams and rubber bumper pads.
  for(let i=0;i<3;i++){
   d(0x52606a,0,.269+.033*i,.014,.494,.012,.012)
   d(steel,0,.273+.033*i,.019,.494,.004,.004)
  }
  // Folded seams, strike, and an interior thumb latch on the reverse.
  for(const side of [-1,1]){
   d(0x354551,side*.362,1.061,-.026,.018,1.764,.025)
   d(0x394953,0,1.063+side*.871,-.026,.727,.019,.02)
  }
  d(0x414d56,grip,1.018,-.038,.106,.239,.049)
  d(steel,grip,1.023,-.064,.041,.041,.022,dial)
  d(steel,grip+j*.045,1.023,-.079,.098,.021,.012)
  for(const h of [.928,1.106])d(seal,grip,h,-.064,.013,.013,.005,dial)
  for(const y of [.232,1.888])d(seal,-j*.345,y,-.018,.022,.022,.012,dial)
  batch(hinge)
  result.push({x,z,j,hinge,grip:new V(grip-cx,1.022,.075)})
 }
 batch(root)
 root.traverse(o=>{
  if(o.isMesh&&!o.material.isMeshBasicMaterial)o.castShadow=o.receiveShadow=true
 })
 return result
}

// A short filtered clink for the release and a low thud with a delayed
// spring rebound when the latch catches. No extra asset requests.
const latches=new Map()
function click(audio,shut){
 if(audio?.state!=='running')return
 const key=audio.sampleRate+(shut?1:0)
 if(!latches.has(key)){
  const rate=audio.sampleRate,buffer=audio.createBuffer(1,Math.ceil(rate*.34),rate)
  const wave=buffer.getChannelData(0)
  let prev=0
  for(let j=0;j<wave.length;j++){
   const t=j/rate,n=Math.random()-.5
   prev+=(n-prev)*.27
   const a=shut?1:.62,hit=.26*Math.exp(-68*t)*prev
   const tap=Math.max(0,t-.056)
   wave[j]=a*(hit+.097*sin(t*(shut?707:1261))*Math.exp(-36*t)+
    .038*(sin(2108*t)+sin(3667*t))*Math.exp(-19*t)+
    (tap>0?(.068*prev+.045*sin(tap*5671))*Math.exp(-60*tap):0))
  }
  latches.set(key,buffer)
 }
 const src=audio.createBufferSource()
 src.buffer=latches.get(key);src.connect(audio.destination);src.start()
}

// A blink bridges the external shoulder camera and the eye behind the
// louvers, avoiding a fly-through of the player's head and steel shell.
function shade(){
 const m=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{blink:{value:0}},
  vertexShader:'varying vec2 q; void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 q; uniform float blink;
   void main(){
    float edge=smoothstep(.27,1.72,dot(q,q));
    float v=.49*edge;
    gl_FragColor=vec4(.015,.022,.027,mix(v,1.,blink));
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),m)
 quad.frustumCulled=false;quad.renderOrder=200;quad.visible=false
 return quad
}

export function createLockers({scene,mesh,batch}){
 const root=new T.Group()
 root.name='Staff lockers'
 scene.add(root)
 const cases=fitCabinets(root,mesh,batch)
 const blocks=cases.map(({x,z})=>[x,z,.43,.375,2.05])
 const shadow=shade()
 root.add(shadow)
 let current=null,dir=0,t=0,wait=0,baseYaw=null,basePitch=0,source=null,angle=0,lastPose=-1
 const start=new V(),step=new V(),eye=new V(),focus=new V(),grip=new V()
 const tilt=new T.Quaternion(),look=new T.Matrix4()
 function near(pos){
  // The two doors on the right share an approach. Pick the closest door.
  let closest=null,reach=1.45
  for(const item of cases){
   const dx=pos.x-item.x,dz=pos.z-item.z
   if(dz<=.408||dz>=1.66||abs(dx)>=1.03)continue
   const distance=Math.hypot(dx,dz-.37)
   if(distance<reach){closest=item;reach=distance}
  }
  return closest
 }
 function clip(from,to){
  // Slab intersection with a narrow shoulder clearance around each case.
  let best=1
  const dx=to.x-from.x,dz=to.z-from.z
  for(const [x,z,w,d] of blocks){
   const rx=x-from.x,rz=z-from.z
   if(abs(rx)>abs(dx)+w+.121||abs(rz)>abs(dz)+d+.121)continue
   let a=0,b=best
   if(abs(dx)>.00001){
    const mx=rx/dx,h=(w+.12)/abs(dx)
    a=Math.max(a,mx-h);b=Math.min(b,mx+h)
   }else if(abs(rx)>w+.12)continue
   if(abs(dz)>.00001){
    const mz=rz/dz,h=(d+.12)/abs(dz)
    a=Math.max(a,mz-h);b=Math.min(b,mz+h)
   }else if(abs(rz)>d+.12)continue
   if(a<=b)best=Math.max(0,a-.005)
  }
  return best
 }
 function toggle(p,audio,canExit){
  if(dir)return false
  if(current){
   dir=-1
   const {x,z,j}=current
   // Use the open side of the doorway when a pursuer is checking the handle.
   for(const [u,v] of [[0,1.08],[-.53,1.12],[-.72,.76],[.35,1.39],[0,1.49],[-.88,1.41]]){
    if(!canExit||canExit(x+j*u,z+v)){start.set(x+j*u,0,z+v);break}
   }
  }else{
   current=near(p.pos)
   if(!current)return false
   dir=1;wait=0;baseYaw=null;lastPose=-1
   start.copy(p.pos)
   angle=p.root.rotation.y
  }
  source=audio
  click(source,false)
  return true
 }
 function update(dt,p){
  if(!current)return
  wait+=dt
  if(!dir)return
  const {x,z,j,hinge}=current
  const prev=t
  t=clamp(t+dir*dt/(dir===1?1.13:1.03),0,1)
  const open=smooth(t,.14,.416)*(1-smooth(t,.689,.959))
  hinge.rotation.y=j*(1.695*open+.026*sin(PI*open))
  if(prev<.954&&t>=.954||prev>.146&&t<=.146)click(source,true)
  const approach=smooth(t,0,.19),enter=smooth(t,.352,.69)
  step.set(x-.124*j,0,z+.957)
  p.pos.lerpVectors(start,step,approach)
  p.pos.x=lerp(p.pos.x,x,enter)
  p.pos.z=lerp(p.pos.z,z-.04,enter)
  p.pos.y=.16*smooth(t,.413,.6)
  p.root.rotation.y=angle+Math.atan2(sin(PI-angle),cos(PI-angle))*approach
  if(t===1)dir=0
  if(t===0){
   dir=0;current=null;source=null
   shadow.visible=false
   p.root.visible=true;p.floor.visible=true
  }
 }
 function view(camera,p,yaw=0,pitch=0){
  if(!current)return
  const {x,z,j,hinge}=current
  shadow.visible=t>.39
  shadow.material.uniforms.blink.value=1-smooth(abs(t-.5),.023,.106)
  if(t<.5){
   // The left and right banks open in opposite directions. Keep the near
   // shoulder clear of the latch and have the player pull with that hand.
   const w=smooth(t,0,.204)
   eye.set(x-j*.89,1.752,z+(camera.aspect<.78?2.84:2.35))
   focus.set(x,1.293,z+.31)
   tilt.setFromRotationMatrix(look.lookAt(eye,focus,camera.up))
   camera.position.lerp(eye,w);camera.quaternion.slerp(tilt,w)
   p.root.visible=true;p.floor.visible=true
   // Combat hit-stop can repaint an unchanged simulation step.
   if(p.limbs&&lastPose!==wait){
    lastPose=wait
    const arm=p.limbs[j===1?1:0]
    const hold=smooth(t,.015,.153)*(1-smooth(t,.245,.375))
    grip.copy(current.grip)
    hinge.localToWorld(grip)
    if(hold>0)knuckles(p.torso,arm.arm,arm.elbow,arm.hand,grip,j,.38,hold)
    arm.fingers.rotation.z=-j*(.32+1.04*hold)
    const bend=sin(PI*smooth(t,.006,.49))
    p.torso.rotation.x+=.215*bend
    p.torso.rotation.y-=j*.15*bend
    for(const {thigh,knee,j:side} of p.limbs){
     const lift=Math.max(0,sin(4.1*PI*t)*side)
     thigh.rotation.x-=.38*lift
     knee.rotation.x+=.62*lift
    }
   }
  }else{
   if(baseYaw==null){baseYaw=yaw;basePitch=pitch}
   const swivel=clamp(Math.atan2(sin(yaw-baseYaw),cos(yaw-baseYaw)),-.5,.5)
   const dip=clamp(pitch-basePitch,-.16,.23)
   eye.set(x-.029*sin(swivel)+.004*sin(wait*1.99),
    1.576+.004*sin(wait*2.84),z+.138-.023*smooth(t,.58,.924))
   camera.position.copy(eye)
   camera.rotation.set(-.049-dip,PI-swivel,.0025*sin(wait*1.49),'YXZ')
   p.root.visible=false;p.floor.visible=false
  }
  camera.updateMatrixWorld()
 }
 return {
  root,blocks,near,clip,toggle,update,view,
  get current(){return current},
  get active(){return !!current},
  get hidden(){return !!current&&t>=.49},
  get prompt(){return !current?'캐비닛에 숨기':dir===1?'숨는 중':dir===-1?'나오는 중':'캐비닛에서 나오기'}
 }
}
