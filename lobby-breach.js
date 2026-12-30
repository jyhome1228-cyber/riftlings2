import * as T from 'three'
import {entrance} from './commute.js'
import {restoreGlass} from './glass.js'
import {trackedCarrier} from './tracked-carrier.js'

const {PI,abs,max,min,sin,cos}=Math
const {lerp,smoothstep}=T.MathUtils
const contact=.54,stop=1.51,finish=3.51,center=1.35,finalZ=-38.17,halfDepth=2.32,halfWidth=1.17
const deploy=[1.96,2.22,2.66,2.95]

function dustMask(){
 const c=document.createElement('canvas')
 c.width=c.height=128
 const g=c.getContext('2d')
 const fill=g.createRadialGradient(64,64,0,64,64,64)
 for(const [k,a] of [[0,1],[.14,.83],[.36,.51],[.68,.11],[1,0]])fill.addColorStop(k,'rgba(255,255,255,'+a+')')
 g.fillStyle=fill;g.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function impactFX(root,map){
 // Batch all soft puffs as a single set of view-facing billboards, and
 // the hot aluminium fragments as a second, very short-lived draw.
 const particles=new T.Group()
 root.add(particles)
 const count=28
 const positions=new Float32Array(count*3),size=new Float32Array(count),alpha=new Float32Array(count)
 const geo=new T.BufferGeometry()
 for(const [name,array,stride] of [['position',positions,3],['size',size,1],['alpha',alpha,1]]){
  geo.setAttribute(name,new T.BufferAttribute(array,stride).setUsage(T.DynamicDrawUsage))
 }
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{cloud:{value:map}},
  vertexShader:`
   attribute float alpha,size;
   varying float strength;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=min(230.,size*projectionMatrix[1][1]/max(-p.z,.2));
    strength=alpha*smoothstep(.36,1.5,-p.z);
   }`,
  fragmentShader:`
   uniform sampler2D cloud;
   varying float strength;
   void main(){
    gl_FragColor=vec4(.51,.47,.424,texture2D(cloud,gl_PointCoord).a*strength);
    #include <colorspace_fragment>
   }`
 })
 const dust=new T.Points(geo,mat)
 particles.add(dust);dust.frustumCulled=false;dust.renderOrder=4
 const sparks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffde8f}),38)
 sparks.frustumCulled=false;sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 particles.add(sparks)
 const broken=[]
 const post=new T.BoxGeometry(.057,1.84,.103)
 const rail=new T.MeshLambertMaterial({color:0x465361})
 for(const side of [-1,1])for(const foot of [true,false]){
  const mesh=new T.Mesh(post,rail)
  particles.add(mesh);broken.push({mesh,side,foot})
 }
 const m=new T.Object3D()
 let settled=false
 particles.visible=false
 return (t,reduced)=>{
  particles.visible=t>=0
  if(t<0){settled=false;return}
  if(settled)return
  if(t<1.95){
   for(let i=0;i<count;i++){
    const s=i%2?-1:1,a=i*2.4
    const u=max(0,t-.03*(i%8)-(i%3===0?.22:0))
    const k=smoothstep(u,0,1.46)
    positions[i*3]=center+s*(.46+.41*cos(a)+k*(2.8+sin(a)))
    positions[i*3+1]=.11+(i%4)*.56+.55*sin(k*2.4)
    positions[i*3+2]=entrance+.06+(4.61+sin(a)*1.26)*sin(1.9*k)+min(1,u*4)*1.74
    size[i]=194+(246+135*cos(a))*k
    alpha[i]=(reduced?.19:.39)*smoothstep(u,0,.19)*(1-k)
   }
   for(const a of Object.values(geo.attributes))a.needsUpdate=true
  }
  dust.visible=t<1.95
  sparks.visible=!reduced&&t<.87
  if(sparks.visible){
   for(let i=0;i<sparks.count;i++){
    const s=i%2?-1:1,a=i*2.34,v=max(0,t-(i%4)*.063)
    const y=.39+.225*(i%9)+(sin(a)*2.15-.61)*v-5*v*v
    m.position.set(center+s*(.53+v*(3.49+1.77*cos(a))),y,entrance+.17+v*(6.8+sin(a)))
    m.rotation.set(.39+v*1.14,.49*s,a)
    m.scale.setScalar(v>0&&y>.012?.016*(1-v):0);m.scale.z*=9
    m.updateMatrix();sparks.setMatrixAt(i,m.matrix)
   }
   sparks.instanceMatrix.needsUpdate=true
  }
  // Torn upper beams hang from their pivots. The lower halves spin and
  // settle beside the tracks, leaving the automatic exit lane unobstructed.
  for(const {mesh,side,foot} of broken){
   const k=smoothstep(t,0,foot?.73:.34)
   if(foot){
    mesh.position.set(1.5+side*(.5+1.12*k),.92*(1-k)+.06+sin(k*PI)*.43,entrance+.06+2.38*k)
    mesh.rotation.set(PI*.5*k,.093*side*k,-side*.046*k,'YXZ')
   }else{
    const a=.941*k+(!reduced&&t<1.89?.156*sin(15*t)*Math.exp(-t*2.3):0)
    mesh.rotation.set(-a,0,side*a*.7,'ZXY')
    mesh.position.set(1.5+side*.5,3.72,entrance).add(m.position.set(0,-.92,0).applyQuaternion(mesh.quaternion))
   }
  }
  settled=t>=1.95
 }
}

export function lobbyBreach({lobby,mesh,batch,panes,frames}){
 const hull=[256,256,halfWidth,halfDepth,2.24]
 const root=new T.Group()
 root.name='정문 돌파';root.visible=false
 root.position.z=-lobby.position.z
 lobby.add(root)
 let vehicle,fx,shards,active=false,broken=false,visible=false,time=0,next=0
 const sheets=panes.filter(p=>p.anchor.parent===lobby&&p.anchor.position.x>0&&p.anchor.position.x<3)
 const old=[]
 function prepare(){
  if(vehicle)return
  const halo=dustMask()
  vehicle=trackedCarrier({parent:root,mesh,batch},halo)
  fx=impactFX(root,halo)
 }
 function sync(show){
  visible=show
  if(!visible||!active){hull[0]=hull[1]=256;return}
  hull[0]=vehicle.tank.position.x
  hull[1]=vehicle.tank.position.z
 }
 function pose(reduced){
  const f=min(time/contact,1),g=min(1,max(0,(time-contact)/(stop-contact)))
  // The nose reaches the glass at contact. The same quadratic braking
  // profile drives the track UVs, the physical chassis and camera stops.
  const z=time<contact?lerp(-49.5,entrance-halfDepth,f):lerp(entrance-halfDepth,finalZ,g*(2-g))
  const x=lerp(.89,center,smoothstep(time,.51,1.17))
  vehicle.tank.position.set(x,0,z)
  vehicle.pose(time,z,smoothstep(time,1.43,1.97),reduced)
  fx(time-contact,reduced)
  sync(visible)
 }
 function start(glassFX){
  if(active)return false
  prepare()
  shards=glassFX;active=root.visible=true
  pose(false)
  return true
 }
 function breakFront(){
  broken=true;frames.visible=false
  let count=0
  for(const p of sheets){
   old.push({damage:p.damage,mark:p.mark})
   if(p.broken)continue
   restoreGlass(p,{damage:2,mark:{seed:221+count++,at:new T.Vector3(0,-.51,0)}})
  }
  // One wide burst reuses the scene's fragment pool instead of running
  // three independent Voronoi tessellations on the collision frame.
  if(count)shards?.burst({x:1.5,y:1.87,z:entrance,width:2.95,height:3.7,axis:'x',hitX:center,hitY:1.23,dx:.17,dz:1,power:2})
 }
 function clearHull(actors){
  const [x,z]=hull
  for(const actor of actors){
   if(!actor.hp||actor.flight||actor.down||actor.entering)continue
   const v=actor.pos
   if(v.z<entrance||abs(v.x-x)>halfWidth+.262||abs(v.z-z)>halfDepth+.262)continue
   // A sweeping front bumper carries a body toward the open aisle. Near
   // either fender step sideways so nobody is pinned against the counter.
   if(abs(v.x-x)>.76||v.z<z+.6){
    v.x=x+Math.sign(v.x-x||1)*(halfWidth+.288)
   }else{
    v.z=z+halfDepth+.288
    if(v.z< -39.65&&v.z> -40.09)v.x=2.55
   }
  }
 }
 function step(dt,actors,onImpact,onDeploy,reduced=false){
  if(!active)return
  time+=dt
  if(!broken&&time>=contact){
   breakFront()
   onImpact?.()
  }
  pose(reduced)
  if(visible&&broken&&actors)clearHull(actors)
  while(next<deploy.length&&time>=deploy[next]){
   const i=next++,side=i%2?-1:1
   onDeploy?.(i,center+side*1.572,finalZ+(i<2?.61:.044))
  }
 }
 function reset(){
  if(!active)return
  active=broken=root.visible=false
  next=time=0;shards=null
  frames.visible=true
  for(let i=0;i<old.length;i++)restoreGlass(sheets[i],old[i])
  old.length=0
  fx(-1);sync(visible)
 }
 return {hull,prepare,start,step,sync,reset,get time(){return time},get active(){return active},
  get broken(){return broken},get done(){return time>=finish}}
}
