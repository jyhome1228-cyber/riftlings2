import * as T from 'three'
import {restoreBody,retrieve,toss} from './rag.js'
import {setFull} from './coffee.js'
import {thud} from './impulse.js'
import {chipShadows,supported} from './debris.js'
const {abs,min,max,sin,cos,PI}=Math
const {lerp,smoothstep,clamp}=T.MathUtils
// Keep the entire furnishing (including its mounted props) in its own
// batch so a collapsing desk never leaves a floating screen or drawer.
export function fitDesk(rect,parent,nodes,batch,scope,localZ=rect[1]){
 const [x,z,,,height=.78]=rect,top=new T.Group(),topY=height-.026
 top.position.set(x,topY,localZ)
 for(const m of nodes){m.position.sub(top.position);top.add(m)}
 batch(top);parent.add(top)
 const d={rect,x,z,top,topY,localZ,scope,fixed:scope==='hall'||scope==='lobby'}
 if(scope!=='suite')rect.station=d
 return d
}
function activeOn(d,floor){
 return d.scope==='suite'?floor===7:d.scope==='lobby'?floor===1:
  d.scope==='hall'?floor!==1:floor!==1&&floor!==7
}
const over=(d,v)=>abs(v.x-d.x)<=d.rect[2]+.01&&abs(v.z-d.z)<=d.rect[3]+.025
// Exact entry into an intact desktop, including a diagonal approach.
export function deskAhead(tables,pos,dx,dz,range,clear){
 let found=null
 for(const desk of tables){
  if(desk.inactive||desk.level===2)continue
  const [,,w,h]=desk.rect
  if(abs(desk.x-pos.x)>range+w||abs(desk.z-pos.z)>range+h)continue
  let entry=0,exit=range
  for(const [offset,dir,half] of [[pos.x-desk.x,dx,w],[pos.z-desk.z,dz,h]]){
   if(abs(dir)<.00001){if(abs(offset)>half)exit=-1;continue}
   const a=(-half-offset)/dir,b=(half-offset)/dir
   entry=max(entry,min(a,b));exit=min(exit,max(a,b))
  }
  if(entry<=0||entry>exit||entry>=(found?.distance??Infinity))continue
  const point=new T.Vector3(pos.x+entry*dx,desk.topY??.755,pos.z+entry*dz)
  if(clear(pos,point))found={desk,distance:entry,point,dx,dz}
 }
 return found
}
// The torn centre is modelled as two rough extruded timber panels.
// They reuse shared geometry and the original wood finish.
const split=[[-.038,-.49],[.09,-.37],[-.064,-.23],[.115,-.12],[-.075,.02],[.042,.15],[-.12,.28],[.073,.39],[.014,.49]]
const halves=[[[ -1.025,-.49],...split,[-1.025,.49]],[[1.025,-.49],[1.025,.49],...split.slice().reverse()]]
function panel(points){
 const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
 return new T.ExtrudeGeometry(shape,{steps:1,depth:.052,bevelEnabled:false}).rotateX(-PI/2).translate(0,-.026,0)
}
const fractured=halves.map(panel)
let roundPieces
function roundHalves(){
 if(!roundPieces){
  // Preserve the circular edge of the café tabletops on both halves.
  const rim=Array.from({length:13},(_,i)=>{
   const a=PI*(i/12-.5)
   return [1.025*cos(a),.49*sin(a)]
  })
  const cut=split.slice(1,-1)
  roundPieces=[panel([...rim.map(([x,z])=>[-x,z]),...cut.slice().reverse()]),
   panel([...rim,...cut.slice().reverse()])]
 }
 return roundPieces
}
function fragments(d,oak,edge){
 if(d.fragments)return
 const g=new T.Group()
 g.visible=false;d.top.parent.add(g);d.fragments=g
 for(const geo of d.round?roundHalves():fractured){
  const mesh=new T.Mesh(geo,[d.finish||oak,edge])
  mesh.scale.set(d.rect[2]/1.025,1,d.rect[3]/.49)
  mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)
 }
}
const corner=new T.Vector3()
function floorContact(m){
 const xyz=m.geometry.attributes.position
 let lowest=Infinity
 for(let i=0;i<xyz.count;i++){
  corner.fromBufferAttribute(xyz,i).multiply(m.scale).applyQuaternion(m.quaternion)
  lowest=min(lowest,corner.y)
 }
 return .018-lowest
}
function rushHit(tool){
 return tool==='sprintPunch'||tool==='dropkick'
}
function surface(d,u){
 const lean=u*d.side,z=d.localZ??d.z,y=d.topY??.755
 const bounce=sin(PI*u)
 d.top.rotation.set(.23*u,.078*lean,.19*lean)
 d.top.position.set(d.x+.046*lean,lerp(y,.323,u)+.036*bounce,z-.052*u)
 if(d.legs){
  d.legs.rotation.set(1.46*u,0,.085*lean)
  d.legs.position.y=lerp(.365,.081,u)
  d.legs.scale.z=1-.88*u
  d.pedestal.position.set(d.x+.65+.067*u,.36-.199*u,d.z+.08+.144*u)
  d.pedestal.scale.y=1-.58*u
  d.pedestal.rotation.set(.032*u,.225*u,.09*u)
 }
 if(d.fragments){
  const drive=d.wound?.tool,cast=d.wound?.cast||drive
  // During a running impact the near edge gives way first. The other
  // half levers up before the support buckles and both panels settle.
  const run=rushHit(drive),boots=drive==='dropkick'
  const open=smoothstep(u,run?.006:cast?.013:.04,run?.43:cast?.57:.74)
  d.top.visible=u<(run?.027:.054)
  d.fragments.visible=!d.top.visible
  // The impulse carries both panels in the strike direction. The struck
  // side hits the floor first and rebounds once before the frame settles.
  d.fragments.position.set(d.x+(d.wound?.dx||0)*.098*open,0,z+(d.wound?.dz||0)*.098*open)
  for(const [i,m] of d.fragments.children.entries()){
   const side=i?1:-1
   const first=side===-d.side
   const landing=first?(run?.56:drive?.678:.746):run?.92:.877
   const phase=min(1,u/landing)
   const recoil=sin(PI*smoothstep(u,landing,1))
   const snap=cast?sin(PI*open)*(run?(boots?1.56:1.38):drive?1.25:1):0
   m.rotation.set(.18*u+side*.12*open+.19*(d.wound?.dz||0)*snap,.10*side*open,
    (side*.26+.11*lean)*open+side*.044*recoil+(.17*side-.16*(d.wound?.dx||0))*snap)
   // Fall independently, stopping each torn face at the actual
   // underside, rather than leaving both fragments suspended.
   const landed=floorContact(m)
   const fall=lerp(y,landed,phase)+(drive?.074:.036)*recoil+
    (drive&&!first?(run?.15:.099)*snap:0)
   m.position.set(side*min(.21,d.rect[2]*.31)*open,max(landed,fall),side*min(.12,d.rect[3]*.32)*open)
  }
 }
 // Align the broad support surface with the fallen worktop.
 const b=d.collider
 if(b){
  b.position.y=lerp((d.rect[4]??.78)/2,-.077,u)
  b.quaternion.setFromEuler(.23*u,.078*lean,.19*lean)
  b.aabbNeedsUpdate=true
 }
}
// A gouge opens inwards from the impact. Clamp every vertex to the
// tabletop so small café tables never have cracks hanging in mid-air.
function damageLines(d){
 const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.position.y=.028
 d.top.add(mesh)
 return mesh
}
function tear(d){
 const {x,z}=d.wound,w=d.rect[2],h=d.rect[3]
 const heading=Math.atan2(-z,-x),positions=[],colors=[]
 const dark=new T.Color(0x362012),raw=new T.Color(0xe5b981)
 function vertex(a,b,color){
  const r=d.round?max(1,Math.hypot(a/w,b/h)):1
  positions.push(clamp(a/r,-w,w),0,clamp(b/r,-h,h))
  colors.push(color.r,color.g,color.b)
 }
 for(let branch=-1;branch<=1;branch++){
  const a=heading+.57*branch,dx=cos(a),dz=sin(a)
  const length=min(.96,Math.hypot(w,h)*.91)*(branch?.42:1)
  let px=x,pz=z
  for(let i=0;i<12;i++){
   const len=(i+1)*length/12,jag=sin(i*28.68+branch*49.22)*.022
   const qx=x+dx*len-dz*jag,qz=z+dz*len+dx*jag
   const width=(branch?.007:.016)*(1-i/13)
   for(const side of [-1,1]){
    const c=side===1?raw:dark
    vertex(px,pz,dark);vertex(px+side*dz*width,pz-side*dx*width,c);vertex(qx,qz,dark)
    vertex(qx,qz,dark);vertex(px+side*dz*width,pz-side*dx*width,c);vertex(qx+side*dz*width*.78,qz-side*dx*width*.78,c)
   }
   px=qx;pz=qz
  }
 }
 const geo=d.lines.geometry
 if(geo.hasAttribute('position'))geo.dispose()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeBoundingSphere()
}

function woodChips(scene){
 const capacity=56,chips=[],matrix=new T.Matrix4(),size=new T.Vector3()
 // Long, irregular tear-out rather than square blocks. The cross-grain
 // splinter shares geometry, lighting and a single draw across every desk.
 const shape=new T.Shape([[-.5,.18],[-.16,-.42],[.5,-.21],[.25,.01],[.33,.44],[-.29,.21]].map(p=>new T.Vector2(...p)))
 const geo=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateX(-PI/2)
 const mesh=new T.InstancedMesh(geo,new T.MeshPhongMaterial({specular:0x2f2019,shininess:12}),capacity)
 mesh.name='Torn wood';mesh.count=0;mesh.visible=mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.receiveShadow=true
 scene.add(mesh)
 const shadows=chipShadows(scene,capacity,'Wood contact')
 const hues=[0x875637,0xc28b5d,0xe8c287,0xefd2a8].map(c=>new T.Color(c))
 const spin=new T.Quaternion(),rest=new T.Quaternion()
 function scatter({desk:d,dx,dz,cast,tool},burst,split=false){
  const count=split?12:tool?32:cast?36:burst?24:7
  if(chips.length+count>capacity)chips.splice(0,chips.length+count-capacity)
  for(let i=0;i<count;i++){
   const large=burst&&i%4===0
   const force=(split?1.13:tool?2.37:cast?2.16:burst?1.74:.84)*(large?.66:1)
   const scale=new T.Vector3((large?.12:.022)+Math.random()*.077,.004+Math.random()*.011,.008+Math.random()*.023)
   const pos=new T.Vector3(d.x+d.wound.x,(d.topY??.755)+.037,d.z+d.wound.z)
   const velocity=new T.Vector3((dx+Math.random()*2-1)*force,1+Math.random()*(large?1.45:2.6),(dz+Math.random()*2-1)*force)
   if(split){
    // A second spray leaves the seam as the worktop tears open.
    pos.set(d.x,(d.topY??.755)-.018,d.z+(Math.random()*2-1)*d.rect[3])
    velocity.x+=i%2?1.37:-1.37
    velocity.y*=.71
   }
   const axis=new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize()
   const yaw=(i+.7)*2.39996,q=new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,yaw)
   chips.push({d,scale,pos,velocity,q,yaw,axis,speed:large?9:19+i%7,age:0,life:2.3+Math.random()*1.8,ink:hues[i%4],settled:false,base:0})
  }
 }
 function update(dt){
  if(!chips.length)return
  let n=0
  for(const c of chips){
   c.age+=dt
   if(c.age>=c.life)continue
   const {d,scale,pos,velocity:v,q}=c
   if(c.base&&!supported(d,pos.x,pos.z)){c.settled=false;c.base=0}
   if(!c.settled){
    const top=(d.topY??.755)+.026,above=pos.y>=top-.01
    pos.addScaledVector(v,dt);pos.y-=4.905*dt*dt;v.y-=9.81*dt
    q.multiply(spin.setFromAxisAngle(c.axis,c.speed*dt))
    c.base=above&&supported(d,pos.x,pos.z)?top:0
    const y=c.base+scale.y*.5+.007
    if(pos.y<=y&&v.y<0){
     pos.y=y;v.y*=-.25;v.x*=.5;v.z*=.5;c.speed*=-.47
     if(v.y<.41){v.set(0,0,0);c.settled=true}
    }
   }
   if(c.settled)q.slerp(rest.setFromAxisAngle(T.Object3D.DEFAULT_UP,c.yaw),1-Math.exp(-27*dt))
   const fade=smoothstep(c.life-c.age,0,.62)
   matrix.compose(pos,q,size.copy(scale).multiplyScalar(fade))
   mesh.setMatrixAt(n,matrix);mesh.setColorAt(n,c.ink)
   shadows.add(pos,q,scale,c.base,fade)
   chips[n++]=c
  }
  chips.length=mesh.count=n;mesh.visible=n>0
  if(n)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  shadows.flush()
 }
 return {scatter,update,clear(){chips.length=mesh.count=0;mesh.visible=false;shadows.flush()}}
}
export function workstations({stations,fixtures=[],scene,items,blocks,oak,hideSlot,invalidate}){
 const saved=new Map(),moving=new Set(),chips=woodChips(scene)
 const edge=new T.MeshStandardMaterial({color:0xb38a5c,roughness:.96})
 const desks=[],impacts=new Map()
 function register(d){
  desks.push(d)
  d.level=0;d.side=1;d.collapsed=false
  d.inactive=!activeOn(d,3)
  d.lines=damageLines(d);d.lines.visible=false
  if(d.inactive)retrieve(d.collider)
  // The pelvis and chest can still reach a desk after a knockout hands
  // control to Cannon. Defer mesh and physics changes until after the step.
  d.collider?.addEventListener('collide',({body,contact})=>{
   if(d.inactive||d.level===2||body.collisionFilterGroup!==2||body.mass<9||
      abs(contact.getImpactVelocityAlongNormal())<1.35)return
   const r=contact.bi===body?contact.ri:contact.rj,v=body.velocity
   const point=new T.Vector3().copy(body.position).add(r)
   const speed=max(.1,Math.hypot(v.x,v.z))
   impacts.set(d,{desk:d,point,dx:v.x/speed,dz:v.z/speed})
  })
 }
 for(const d of stations)register(d)
 for(const r of fixtures)if(r.station)register(r.station)
 function body(pos,dx,dz){
  for(const desk of desks){
   if(desk.inactive||desk.level===2)continue
   const w=desk.rect[2]+(desk.fixed?.23:.21),h=desk.rect[3]+(desk.fixed?.23:.20)
   const x=pos.x-desk.x,z=pos.z-desk.z
   if(abs(x+dx)>=w||abs(z+dz)>=h||x*dx>=0&&z*dz>=0)continue
   const length=max(.00001,Math.hypot(dx,dz))
   const point=new T.Vector3(desk.x+T.MathUtils.clamp(x,-desk.rect[2],desk.rect[2]),
    desk.topY??.755,desk.z+T.MathUtils.clamp(z,-desk.rect[3],desk.rect[3]))
   return {desk,point,dx:dx/length,dz:dz/length}
  }
 }
 function thrown(it,{station,prop,point}){
  if(!it.thrower||it.dropped||it.debris)return
  // A direct hit on an anchored screen transfers the blow to its table.
  const desk=station||(prop?.mount&&desks.find(d=>!d.inactive&&over(d,prop.node.position)))
  if(!desk||desk.inactive||desk.level===2)return
  const v=it.velocity,speed=max(.001,Math.hypot(v.x,v.z))
  return {desk,point,dx:v.x/speed,dz:v.z/speed}
 }
 function leaveMark(d){
  d.lines.visible=d.level===1
  if(d.lines.visible)tear(d)
 }
 function spill(d,dx,dz){
  const run=rushHit(d.wound.tool)
  const furniture=run||d.wound.tool==='chair'||d.wound.tool==='monitor'
  for(const it of items){
   const v=it.node.position
   if(it.absent||it.kind==='chair'||it.owner||it.b||it.broken&&it.kind==='pot'||v.y<(d.topY??.755)||!over(d,v))continue
   hideSlot(it)
   retrieve(it.mount);it.mount=null
   if(it.coffee)setFull(it,false)
   const lift=run?(d.wound.tool==='dropkick'?1.78:1.62):d.wound.tool?1.51:d.wound.cast?1.38:1
   const speed=new T.Vector3(dx*.92*lift+1.6*(v.x-d.x),(.63+Math.random()*.81)*lift,dz*.85*lift+1.86*(v.z-d.z))
   Object.assign(it,{live:true,debris:true,contacts:[],thrower:null,elapsed:0,dropped:false,velocity:speed,impactPlayed:true})
   const kicked=it.kind==='monitor'&&!it.broken&&furniture
   if(kicked){
    // Lift the foot over the moving tabletop. The off-centre collision
    // twists the stand towards the unharmed side while the panel tumbles.
    const thrust=run?(d.wound.tool==='dropkick'?2.24:1.94):1.84
    speed.set(thrust*dx+.49*d.side*dz,run?2.27:2.41,thrust*dz-.49*d.side*dx)
   }
   it.b=toss(it.node,speed,it)
   if(kicked){
    // Small books and cups share this initial volume. They must not trip
    // the display's impact callback as soon as the desk releases them.
    it.b.collisionFilterMask=~4
    it.b.dislodged=true
    it.b.angularVelocity.set(5.33*dz,1.82*d.side,-5.33*dx)
   }else if(furniture)it.b.collisionFilterGroup=4
  }
 }
 function hit(aim,heavy,audio){
  const {desk:d,point,dx,dz}=aim
  if(d.inactive||d.level===2)return false
  d.level=heavy?2:d.level+1;d.age=0
  d.wound={x:clamp(point.x-d.x,-d.rect[2],d.rect[2]),z:clamp(point.z-d.z,-d.rect[3],d.rect[3]),dx,dz,cast:!!aim.cast,tool:aim.tool}
  if(d.round){
   const norm=max(1,Math.hypot(d.wound.x/d.rect[2],d.wound.z/d.rect[3]))
   d.wound.x/=norm;d.wound.z/=norm
  }
  d.side=d.wound.x<0?1:-1
  leaveMark(d);moving.add(d)
  chips.scatter(aim,d.level===2)
  thud(audio,'wood',d.level===2?.97:.59)
  if(d.level===2){
   fragments(d,oak,edge)
   spill(d,dx,dz)
   d.onBreak?.()
   invalidate()
   return true
  }
  return false
 }
 function update(dt,audio){
  for(const aim of impacts.values())hit(aim,true,audio)
  impacts.clear()
  for(const d of moving){
   const before=d.age
   d.age+=dt
   if(d.level===2){
    const u=min(1,d.age/.39)
    if(d.wound.tool&&before<.103&&d.age>=.103){
     chips.scatter({desk:d,dx:d.wound.dx,dz:d.wound.dz},true,true)
     thud(audio,'wood',.55)
    }
    if(before<.33&&d.age>=.33)thud(audio,'metal',.56)
    surface(d,u*u+.055*sin(PI*u))
    if(u===1){
     moving.delete(d);d.collapsed=true
     retrieve(d.collider)
     const i=blocks.indexOf(d.rect)
     if(i>=0)blocks.splice(i,1)
     invalidate()
    }
   }else{
    surface(d,0)
    d.top.rotation.z=d.side*.037*sin(d.age*39)*Math.exp(-d.age*8)
    d.top.rotation.x=.046*sin(d.age*34)*Math.exp(-d.age*9)
    if(d.age>.55){surface(d,0);moving.delete(d)}
   }
  }
  chips.update(dt)
 }
 function arrive(from,to){
  moving.clear();impacts.clear()
  chips.clear()
  saved.set(from,desks.map(({level,wound,side})=>({level,wound,side})))
  const states=saved.get(to)
  desks.forEach((d,i)=>{
   d.inactive=!activeOn(d,to)
   const at=blocks.indexOf(d.rect)
   if(!d.inactive){
    Object.assign(d,states?.[i]||{level:0,wound:null,side:1})
    d.collapsed=d.level===2
    if(d.collapsed)fragments(d,oak,edge)
    surface(d,Number(d.collapsed));leaveMark(d)
   }
   if(d.inactive||d.collapsed){
    if(at>=0)blocks.splice(at,1)
    retrieve(d.collider)
   }else{
    if(!d.fixed&&at<0)blocks.push(d.rect)
    restoreBody(d.collider)
   }
  })
 }
 return {desks,register,body,thrown,hit,update,arrive}
}
