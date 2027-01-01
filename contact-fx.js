import {BufferGeometry,BufferAttribute,DynamicDrawUsage,Vector3,Vector4,Mesh,MeshBasicMaterial,DoubleSide,Color} from 'three'
import {strikePoint} from './contact.js'
import {bookPoint} from './book-strike.js'

const {sin,cos,min,max,sqrt,exp}=Math
const warm=new Color(0xffab48),hot=new Color(0xff7041),ice=new Color(0x63ceff)
const paper=new Color(0xffedc2),thread=new Color(0xffd692),white=new Color(0xfffbe8)
const axis=new Vector3(),right=new Vector3(),up=new Vector3()
const pos=new Vector3(),direction=new Vector3(),side=new Vector3(),edge=new Vector3()
const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3(),e=new Vector3()
const point=new Vector3(),aim=new Vector3(),joint=new Vector3()
const slots=5,perSlot=40

// Select the surface on the animated body, before the victim starts falling.
// The book uses its moving cover, and clubs pass in the actual swept location.
function contact(o,k,prop,sample){
 const s=o.swing
 if(sample)return point.copy(sample)
 if(!prop&&s?.book&&o.haul?.item===s.book)return bookPoint(o,point)
 if(!prop&&s&&!s.club&&!s.bag&&s.side&&o.limbs?.some(l=>l.j===s.side))
  return strikePoint(o,s,point)
 const from=prop?.node?.position||o.pos
 const high=prop?from.y>1.4:!s?.leg
 if(high&&k.head)k.head.localToWorld(point.set(0,.13,0))
 else if(k.torso)k.torso.localToWorld(point.set(0,.34,0))
 else point.copy(k.pos).setY(1.28)
 if(prop)point.y=max(point.y-.27,min(point.y+.18,from.y))
 aim.subVectors(from,point).setY(0).normalize()
 return point.addScaledVector(aim,high?.114:.154)
}

// All flashes, rotating scraps and short streaks share one preallocated
// transparent triangle batch. No sprites, screen projection or per-hit lights.
export function contactEffects(scene,small=false){
 const capacity=slots*perSlot*12
 const vertices=new BufferAttribute(new Float32Array(capacity*3),3).setUsage(DynamicDrawUsage)
 const colors=new BufferAttribute(new Float32Array(capacity*4),4).setUsage(DynamicDrawUsage)
 const geometry=new BufferGeometry()
 geometry.setDrawRange(0,0)
 geometry.setAttribute('position',vertices)
 geometry.setAttribute('color',colors)
 const material=new MeshBasicMaterial({vertexColors:true,transparent:true,side:DoubleSide,depthTest:true,depthWrite:false})
 material.forceSinglePass=true
 const mesh=new Mesh(geometry,material)
 mesh.name='Contact fragments'
 mesh.frustumCulled=false
 mesh.visible=false
 mesh.renderOrder=2
 scene.add(mesh)
 const flash=new Vector4(0,0,0,0),tint=new Color()
 const bursts=Array.from({length:slots},()=>({time:1,origin:new Vector3(),
  pieces:Array.from({length:perSlot},()=>({v:new Vector3(),normal:new Vector3()}))}))
 let cursor=0,count=0,seed=7261
 function rand(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
 }
 function emit(origin,vector,feel,received=false){
  if(!origin||!Number.isFinite(origin.x+origin.y+origin.z))return
  const f=bursts[cursor],kind=feel.kind,book=kind==='book',guard=kind==='guard'
  cursor=(cursor+1)%slots
  f.origin.copy(origin)
  f.time=0
  f.power=min(1.2,max(.22,feel.weight))
  f.tint=guard?ice:received?hot:warm
  axis.copy(vector).normalize()
  if(axis.lengthSq()<.1)axis.set(0,0,1)
  right.set(axis.z,0,-axis.x)
  if(right.lengthSq()<.01)right.set(1,0,0)
  right.normalize()
  up.crossVectors(axis,right).normalize()
  const streaks=Math.round((small?4:6)+6*f.power)
  f.size=streaks+(book?9:0)+Math.round((small?7:13)*f.power)
  const phase=rand()*6.28
  for(let i=0;i<f.size;i++){
   const p=f.pieces[i],ray=i<streaks,leaf=book&&i>=streaks&&i<streaks+9
   const theta=phase+i*2.39996+rand()*.42
   p.ray=ray;p.leaf=leaf
   p.v.copy(right).multiplyScalar(cos(theta)).addScaledVector(up,sin(theta)+.28)
    .addScaledVector(axis,rand()*1.65-.59).normalize()
   p.normal.crossVectors(p.v,axis).normalize()
   p.phase=rand()*6.28
   p.speed=(ray?3.6+rand()*4.6:leaf?1.5+rand()*2:1.75+rand()*2.85)*(.42+.68*f.power)
   p.life=ray?.093+.092*rand():leaf?.38+.22*rand():.21+.18*rand()
   p.radius=(ray?.007+.01*rand():leaf?.019+.019*rand():.005+.009*rand())*(.52+.61*f.power)
  }
  paint()
 }
 function vertex(x,col,alpha,shade=1){
  vertices.setXYZ(count,x.x,x.y,x.z)
  colors.setXYZW(count++,col.r*shade,col.g*shade,col.b*shade,alpha)
 }
 function paint(){
  count=0;flash.w=0
  for(const f of bursts){
   const t=f.time
   if(t>=.61)continue
   // A quick local bounce on skin, cloth and nearby props. The strongest
   // light wins on simultaneous contacts without changing shader variants.
   const power=f.power*max(0,1-t/.122)**2
   if(power>flash.w){
    flash.set(f.origin.x,f.origin.y,f.origin.z,power)
    tint.copy(f.tint)
   }
   for(let i=0;i<f.size;i++){
    const p=f.pieces[i],u=t/p.life
    if(u>=1)continue
    const {v,normal,radius}=p
    const age=t+(p.ray?.041:.016)
    const drag=p.ray?8:p.leaf?3.7:5.6
    const travel=(1-exp(-drag*age))*p.speed/drag
    pos.copy(f.origin).addScaledVector(v,travel)
    pos.y-=age*age*(p.leaf?2.6:4.6)
    const angle=p.phase+age*(p.leaf?19:8)
    edge.crossVectors(v,normal)
    side.copy(normal).multiplyScalar(cos(angle)).addScaledVector(edge,sin(angle))
    if(p.ray){
     // A faceted taper catches the light from the side as well as head-on.
     const length=travel*(.87-.62*u),width=radius*(1-u)
     a.copy(pos);b.copy(pos).addScaledVector(v,-length)
     joint.copy(pos).addScaledVector(v,-.32*length)
     c.copy(joint).addScaledVector(side,width)
     d.copy(joint).addScaledVector(side,-width)
     edge.crossVectors(side,v)
     e.copy(joint).addScaledVector(edge,width*.88)
     const alpha=(1-u)*.95
     for(const x of [c,d]){
      vertex(a,white,alpha,2);vertex(x,f.tint,alpha,1.65);vertex(e,white,alpha,1.9)
      vertex(b,f.tint,0);vertex(x,f.tint,alpha,1.65);vertex(e,white,alpha,1.9)
     }
    }else{
     // Tumble individual bits of paper, with alternating bright and shaded
     // faces. Fine fabric flecks are shorter and lose speed more quickly.
     const alpha=min(1,3*(1-u)),span=radius*(1-.38*u)
     direction.copy(v).multiplyScalar(cos(1.47*angle)).addScaledVector(edge,sin(1.47*angle))
     edge.crossVectors(side,direction)
     const shade=.45+.9*Math.abs(edge.y*.84+edge.z*.48)
     const col=p.leaf?paper:f.tint===warm?thread:f.tint
     side.multiplyScalar(span*.53)
     direction.multiplyScalar(span)
     a.copy(pos).add(side).add(direction)
     b.copy(pos).sub(side).addScaledVector(direction,.66)
     c.copy(pos).sub(side).sub(direction)
     d.copy(pos).add(side).addScaledVector(direction,-.87)
     vertex(a,col,alpha,shade);vertex(b,col,alpha,shade);vertex(c,col,alpha,shade)
     vertex(c,col,alpha,shade*.78);vertex(d,col,alpha,shade*.78);vertex(a,col,alpha,shade*.78)
    }
   }
  }
  mesh.visible=count>0
  geometry.setDrawRange(0,count)
  if(!count)return
  for(const buffer of [vertices,colors]){
   buffer.clearUpdateRanges()
   buffer.addUpdateRange(0,count*buffer.itemSize)
   buffer.needsUpdate=true
  }
 }
 function advance(dt,clear=false){
  if(!mesh.visible)return
  for(const f of bursts)f.time=clear?1:f.time+dt
  paint()
 }
 function strike(o,k,feel,prop,sample,received){
  const at=contact(o,k,prop,sample)
  if(prop?.velocity)aim.copy(prop.velocity)
  else aim.subVectors(k.pos,o.pos).setY(0).normalize()
  if(feel.kind==='upper')aim.y=.82
  if(feel.kind==='over'||feel.kind==='slap'||feel.kind==='book')aim.y=-.4
  emit(at,aim,feel,received)
 }
 return {strike,emit,advance,flash,tint,mesh}
}
