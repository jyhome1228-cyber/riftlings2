import * as T from 'three'
import {retrieve,toss} from './rag.js'
import {setFull} from './coffee.js'
import {thud} from './impulse.js'
const {abs,min,max,sin,cos,PI}=Math
const {lerp,smoothstep}=T.MathUtils
// Exact entry into an intact desktop, including a diagonal approach.
export function deskAhead(tables,pos,dx,dz,range,clear){
 let found=null
 for(const desk of tables){
  if(desk.inactive||desk.level===2||abs(desk.x-pos.x)>range+1.04||abs(desk.z-pos.z)>range+.5)continue
  let entry=0,exit=range
  for(const [offset,dir,w] of [[pos.x-desk.x,dx,1.028],[pos.z-desk.z,dz,.49]]){
   if(abs(dir)<.00001){if(abs(offset)>w)exit=-1;continue}
   const a=(-w-offset)/dir,b=(w-offset)/dir
   entry=max(entry,min(a,b));exit=min(exit,max(a,b))
  }
  if(entry<=0||entry>exit||entry>=(found?.distance??Infinity))continue
  const point=new T.Vector3(pos.x+entry*dx,.756,pos.z+entry*dz)
  if(clear(pos,point))found={desk,distance:entry,point,dx,dz}
 }
 return found
}
// The torn centre is modelled as two rough extruded timber panels.
// They reuse shared geometry and the original wood finish.
const split=[[-.038,-.49],[.09,-.37],[-.064,-.23],[.115,-.12],[-.075,.02],[.042,.15],[-.12,.28],[.073,.39],[.014,.49]]
const halves=[[[ -1.025,-.49],...split,[-1.025,.49]],[[1.025,-.49],[1.025,.49],...split.slice().reverse()]]
const fractured=halves.map(points=>{
 const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
 return new T.ExtrudeGeometry(shape,{steps:1,depth:.052,bevelEnabled:false}).rotateX(-PI/2).translate(0,-.026,0)
})
function fragments(d,oak,edge){
 if(d.fragments)return
 const g=new T.Group()
 g.visible=false;d.top.parent.add(g);d.fragments=g
 for(const geo of fractured){
  const mesh=new T.Mesh(geo,[oak,edge])
  mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)
 }
}
const corner=new T.Vector3()
function floorContact(m){
 const xyz=m.geometry.attributes.position
 let lowest=Infinity
 for(let i=0;i<xyz.count;i++){
  corner.fromBufferAttribute(xyz,i).applyQuaternion(m.quaternion)
  lowest=min(lowest,corner.y)
 }
 return .018-lowest
}
function surface(d,u){
 const lean=u*d.side
 const bounce=sin(PI*u)
 d.top.rotation.set(.23*u,.078*lean,.19*lean)
 d.top.position.set(d.x+.046*lean,lerp(.755,.323,u)+.036*bounce,d.z-.052*u)
 d.legs.rotation.set(1.46*u,0,.085*lean)
 d.legs.position.y=lerp(.365,.081,u)
 d.legs.scale.z=1-.88*u
 d.pedestal.position.set(d.x+.65+.067*u,.36-.199*u,d.z+.08+.144*u)
 d.pedestal.scale.y=1-.58*u
 d.pedestal.rotation.set(.032*u,.225*u,.09*u)
 if(d.fragments){
  const open=smoothstep(u,.11,.77)
  d.top.visible=u<.20
  d.fragments.visible=u>=.20
  d.fragments.position.set(d.x,0,d.z-.052*u)
  for(const [i,m] of d.fragments.children.entries()){
   const side=i?1:-1
   m.rotation.set(.18*u+side*.12*open,.10*side*open,(side*.26+.11*lean)*open)
   // Fall independently, stopping each torn face at the actual
   // underside, rather than leaving both fragments suspended.
   const landed=floorContact(m)
   const fall=lerp(.755,landed,u*u)
   m.position.set(side*.21*open,max(landed,fall+.032*bounce),side*.12*open)
  }
 }
 // Align the broad support surface with the fallen worktop.
 const b=d.collider
 if(b){
  b.position.y=lerp(.39,-.077,u)
  b.quaternion.setFromEuler(.23*u,.078*lean,.19*lean)
  b.aabbNeedsUpdate=true
 }
}
function damageLines(d){
 const g=new T.Group(),path=[]
 let x=0,z=0
 for(let k=0;k<13;k++){
  const u=x+.047+Math.random()*.056,v=z-.011+Math.random()*.056
  path.push(x,0,z,u,0,v)
  if(k%3===0)path.push(x,0,z,x+.112,0,z-.086)
  x=u;z=v
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(path,3))
 const crack=new T.LineSegments(geom,new T.LineBasicMaterial({color:0x372215}))
 g.add(crack);d.top.add(g)
 return g
}
export function workstations({stations,scene,items,blocks,oak,hideSlot,invalidate}){
 const saved=new Map(),moving=new Set(),chips=[]
 const cube=new T.BoxGeometry()
 const edge=new T.MeshStandardMaterial({color:0xb38a5c,roughness:.96})
 const wood=[0x885635,0xc99663,0xf2d29a].map(color=>new T.MeshLambertMaterial({color}))
 for(const d of stations){
  d.level=0;d.side=1;d.collapsed=false
  d.lines=damageLines(d);d.lines.visible=false
 }
 function leaveMark(d){
  d.lines.visible=d.level>0
  if(!d.level)return
  const {x,z}=d.wound
  d.lines.position.set(x,.028,z)
  d.lines.rotation.y=Math.atan2(z,-x)+.21
 }
 function scatter({point,dx,dz},burst){
  for(let i=0;i<(burst?24:7);i++){
   let piece=chips.find(p=>!p.visible)
   if(!piece&&chips.length<56){
    piece=new T.Mesh(cube,wood[i%3]);scene.add(piece);chips.push(piece)
   }
   if(!piece)break
   piece.visible=true;piece.position.copy(point)
   piece.scale.set(.024+Math.random()*.12,.005+Math.random()*.014,.009+Math.random()*.021)
   piece.rotation.set(i*3,i*.78,i)
   const force=burst?1.67:.79
   piece.userData={vx:(dx+Math.random()*2-1)*force,vy:1+Math.random()*2.2,vz:(dz+Math.random()*2-1)*force,age:0}
  }
 }
 function spill(d,dx,dz){
  for(const it of items){
   const v=it.node.position
   if(it.absent||it.kind==='chair'||it.owner||it.b||it.broken&&it.kind==='pot'||v.y<.755||
      abs(v.x-d.x)>1.04||abs(v.z-d.z)>.515)continue
   hideSlot(it)
   retrieve(it.mount);it.mount=null
   if(it.coffee)setFull(it,false)
   const speed=new T.Vector3(dx*.92+1.6*(v.x-d.x),.63+Math.random()*.81,dz*.85+1.86*(v.z-d.z))
   Object.assign(it,{live:true,debris:true,contacts:[],thrower:null,elapsed:0,dropped:false,velocity:speed,impactPlayed:true})
   it.b=toss(it.node,speed,it)
  }
 }
 function hit(aim,heavy,audio){
  const {desk:d,point,dx,dz}=aim
  if(d.level===2)return false
  d.level=heavy?2:d.level+1;d.age=0
  d.wound={x:point.x-d.x,z:point.z-d.z}
  d.side=d.wound.x<0?1:-1
  leaveMark(d);moving.add(d)
  scatter(aim,d.level===2)
  thud(audio,'wood',d.level===2?.97:.59)
  if(d.level===2){
   fragments(d,oak,edge)
   spill(d,dx,dz)
   invalidate()
   return true
  }
  return false
 }
 function update(dt,audio){
  for(const d of moving){
   const before=d.age
   d.age+=dt
   if(d.level===2){
    const u=min(1,d.age/.39)
    if(before<.31&&d.age>=.31)thud(audio,'metal',.56)
    surface(d,u*u+.055*sin(PI*u))
    if(u===1){
     moving.delete(d);d.collapsed=true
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
  for(const m of chips)if(m.visible){
   const c=m.userData
   c.age+=dt;c.vy-=9.81*dt
   m.position.x+=c.vx*dt;m.position.z+=c.vz*dt;m.position.y+=c.vy*dt
   m.rotation.x+=8*dt;m.rotation.y+=4*dt
   if(m.position.y<.011){
    m.position.y=.011;m.rotation.x=m.rotation.z=0
    c.vy*=-.23;c.vx*=.37;c.vz*=.37
   }
   if(c.age>1.67)m.visible=false
  }
 }
 function arrive(from,to){
  moving.clear()
  for(const m of chips)m.visible=false
  if(from!==1&&from!==7)saved.set(from,stations.map(({level,wound,side})=>({level,wound,side})))
  const states=saved.get(to)
  stations.forEach((d,i)=>{
   Object.assign(d,states?.[i]||{level:0,wound:null,side:1})
   d.collapsed=d.level===2
   const at=blocks.indexOf(d.rect)
   if(d.collapsed){
    if(at>=0)blocks.splice(at,1)
    fragments(d,oak,edge)
   }else if(to!==7&&!d.inactive&&at<0)blocks.push(d.rect)
   surface(d,Number(d.collapsed));leaveMark(d)
  })
 }
 return {hit,update,arrive}
}
