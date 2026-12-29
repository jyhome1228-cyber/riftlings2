import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const clamp=T.MathUtils.clamp,plane=new T.PlaneGeometry()
const brokenEdges=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.73,depthWrite:false})
brokenEdges.forceSinglePass=true
const bandShape=new T.PlaneGeometry()
const bands=mergeGeometries([[0,.35],[-.206,.018],[.206,.018],[-.244,.007],[.244,.007]]
 .map(([y,h])=>bandShape.clone().scale(1,h,1).translate(0,y,0)))

// Glazing lives in its own group. The handles are fixed to the stile, so
// the track, door frame and safety sensor still work after either leaf breaks.
export function pane({parent,material,etch,x=0,y,z=0,width,height,angle=0,rect,axis='x',exterior=false,door=false}){
 const anchor=new T.Group()
 anchor.position.set(x,y,z)
 anchor.rotation.y=angle
 parent.add(anchor)
 const sheet=new T.Group()
 anchor.add(sheet)
 const face=new T.Mesh(plane,material)
 face.scale.set(width,height,1)
 sheet.add(face)
 if(etch){
  const band=new T.Mesh(bands,etch)
  band.position.set(0,1.36-y,.002)
  band.scale.x=width
  sheet.add(band)
 }
 const item={anchor,sheet,width,height,rect,axis,exterior,door,broken:false,damage:0}
 if(rect)rect.pane=item
 return item
}

// Each strike is projected into the pane's own space, including when a leaf
// is travelling. A cracked pane therefore keeps its impact location on opening.
function fracture(item,at,seed){
 const width=item.width,height=item.height
 const cv=document.createElement('canvas')
 cv.width=512;cv.height=1024
 const g=cv.getContext('2d')
 g.setTransform(cv.width/width,0,0,-cv.height/height,cv.width*.5,cv.height*.5)
 g.translate(at.x,at.y)
 const tau=2*Math.PI
 function r(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const point=(ang,radius)=>[radius*Math.cos(ang),radius*Math.sin(ang)]
 // Dark refraction against highlights, paired with a narrow silver bevel.
 function fissure(points,w){
  g.beginPath()
  for(const pt of points)g.lineTo(...pt)
  g.strokeStyle='rgba(15,38,49,.79)';g.lineWidth=w*2.15;g.stroke()
  g.save();g.translate(-.002,.002)
  g.lineWidth=w;g.strokeStyle='rgba(236,253,255,.98)';g.stroke()
  g.restore()
 }
 const rays=[],n=17
 const dist=[.012,.036,.068,.13,.21,.31,.46,.65,.93,1.36,1.9,2.6]
 for(let i=0;i<n;i++){
  let a=(i+r()*.6)*tau/n
  const line=[[0,0]]
  const count=(i%3===0?dist.length:5+Math.floor(r()*6))
  for(let j=0;j<count;j++){
   const radius=dist[j]*(.88+r()*.24)
   a+=(r()-.5)*.095
   const [x,y]=point(a,radius)
   const [u,v]=line.at(-1)
   const kink=[(x+u)*.5+(r()-.5)*.18*(radius-dist[Math.max(0,j-1)]), (y+v)*.5+(r()-.5)*.025]
   const lineWidth=Math.max(.0035,.011-.00092*j)*(i%3===0?1.35:.95)
   fissure([[u,v],kink,[x,y]],lineWidth)
   if(j>2&&r()<.45){
    const off=a+(r()<.5?-1:1)*(.31+r()*.74)
    const [dx,dy]=point(off,.025+.138*r())
    fissure([kink,[kink[0]+dx*.55,kink[1]+dy*.58],[kink[0]+dx,kink[1]+dy]],lineWidth*.57)
   }
   line.push([x,y])
  }
  rays.push(line)
 }
 for(let i=0;i<n;i++){
  const a=rays[i],b=rays[(i+1)%n]
  for(let j=1;j<Math.min(a.length,b.length,9);j++){
   if(j>1&&r()<j*.092)continue
   const u=a[j],v=b[j],q=[(u[0]+v[0])*(.46+r()*.09),(u[1]+v[1])*(.46+r()*.09)]
   if(r()<.26){
    g.beginPath();g.moveTo(...u);g.lineTo(...q);g.lineTo(...v);g.lineTo(...b[j-1]);g.lineTo(...a[j-1]);g.closePath()
    g.fillStyle='rgba(191,224,231,'+(.052+r()*.24)+')';g.fill()
   }
   fissure([u,q,v],.004+r()*.003)
  }
 }
 for(let j=0;j<95;j++){
  const [x,y]=point(r()*tau,r()**2*.109)
  g.fillStyle=j%4?'#e5f8fff2':'#325065bf';g.fillRect(x,y,.004+r()*.01,.004+r()*.011)
 }
 const tex=new T.CanvasTexture(cv)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,depthWrite:false,transparent:true})
 mat.forceSinglePass=true
 const cracks=new T.Mesh(plane,mat)
 cracks.scale.set(width,height,1)
 cracks.renderOrder=7
 item.anchor.add(cracks)
 return cracks
}

// Short chips remain in the glazing channel. They use the local frame so
// that a damaged door can slide all the way back into its pocket.
function fringe(width,height,seed){
 const verts=[],colors=[]
 const r=()=>((seed=Math.imul(seed,1103515245)+12345|0)>>>0)/4294967296
 for(let side=0;side<4;side++){
  const vertical=side<2,s=side%2?1:-1
  const dim=vertical?height:width
  let a=-dim/2
  const at=(k,d)=>vertical?[s*(width*.5-d),k,.002]:[k,s*(height*.5-d),.001]
  while(a<dim/2){
   const b=Math.min(dim/2,a+.014+r()*.081)
   const reach=(.007+r()**3*.076)*(Math.abs(a)>dim*.41?1.84:1)
   if(r()<.79){
    verts.push(...at(a,0),...at(b,0),...at((a+b)/2,reach))
    colors.push(.05,.19,.23,.76,.96,1,.55,.78,.84)
   }
   a=b
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const edge=new T.Mesh(geo,brokenEdges)
 edge.renderOrder=4
 return edge
}

// One short buffer per timbre. Inharmonic ringing, glass grit and staggered
// floor ticks are mixed offline so a single impact needs only one source.
const samples=new Map()
function sound(audio,broken){
 if(!audio||audio.state!=='running')return
 const key=audio.sampleRate+':'+broken
 if(!samples.has(key)){
  const rate=audio.sampleRate,buf=audio.createBuffer(1,Math.ceil((broken?1.32:.37)*rate),rate)
  const data=buf.getChannelData(0)
  let seed=29
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  function ring(t0,amp,hz,decay,grit){
   let prev=0
   const start=Math.floor(t0*rate),end=Math.min(data.length,start+Math.ceil(6*rate/decay))
   for(let i=start;i<end;i++){
    const t=(i-start)/rate,n=r()-.5
    data[i]+=amp*Math.exp(-t*decay)*(.67*Math.sin(hz*t*6.283185)+.26*Math.sin(1.762*hz*t*6.283185)+grit*(n-prev))
    prev=n
   }
  }
  ring(0,.49,127,41,.9);ring(.002,.163,1168,19,.33);ring(.005,.146,2841,25,.39)
  if(broken){
   for(let i=0;i<44;i++)ring(.009+r()**2*.26,.029+.046*r(),1183+r()*4780,14+47*r(),.83)
   for(let i=0;i<53;i++)ring(.197+r()*.846,.013+.056*r(),1766+r()*5050,22+43*r(),.27)
  }
  for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i])*.68
  samples.set(key,buf)
 }
 const src=audio.createBufferSource()
 src.buffer=samples.get(key);src.playbackRate.value=.965+Math.random()*.077
 src.connect(audio.destination);src.start()
}

// Projection is evaluated in world metres. A narrow tolerance is allowed
// at the meeting stile, but blows outside the plane or from behind a wall miss.
export function castGlass(list,start,dx,dz,reach,y,margin=.07,vertical=0){
 const mag=Math.hypot(dx,dz)
 if(mag<1e-6)return null
 dx/=mag;dz/=mag
 let best=null
 for(const pane of list){
  if(pane.broken||pane.recessed)continue
  const cross=pane.axis==='z',normal=cross?dx:dz
  if(Math.abs(normal)<.19)continue
  const c=pane.anchor.getWorldPosition(new T.Vector3())
  const t=(cross?c.x-start.x:c.z-start.z)/normal
  if(t<.005||t>reach)continue
  const h=y+t*vertical
  if(Math.abs(h-c.y)>pane.height*.5-.01)continue
  const offset=cross?start.z+t*dz-c.z:start.x+t*dx-c.x
  const miss=Math.abs(offset)-pane.width*.5
  if(miss>margin)continue
  const score=t+Math.max(0,miss)*3
  if(best&&score>=best.score)continue
  const u=clamp(offset,-pane.width*.5+.041,pane.width*.5-.041)
  const at=new T.Vector3(c.x+(cross?0:u),h,c.z+(cross?u:0))
  best={pane,point:at,score,distance:t,dx,dz}
 }
 return best
}

// Only the seed and the local impact point survive a trip in the lift.
// Release each generated texture or edge mesh, never the shared glass plane.
export function restoreGlass(p,state){
 if(p.cracks){
  p.cracks.removeFromParent()
  p.cracks.material.map.dispose();p.cracks.material.dispose();p.cracks=null
 }
 if(p.edge){
  p.edge.removeFromParent();p.edge.geometry.dispose();p.edge=null
 }
 p.damage=state?.damage??0
 p.mark=state?.mark
 p.broken=p.damage>=1
 p.sheet.visible=!p.broken
 if(p.broken){
  p.edge=fringe(p.width,p.height,p.mark.seed)
  p.anchor.add(p.edge)
 }else if(p.mark)p.cracks=fracture(p,p.mark.at,p.mark.seed)
}

export function strikeGlass(hit,power,fx,audio){
 if(!hit||hit.pane.broken)return false
 const {pane:p,point,dx,dz}=hit
 const c=p.anchor.getWorldPosition(new T.Vector3())
 const at=p.anchor.worldToLocal(point.clone())
 const seed=(4521+c.x*724+point.y*2167+c.z*191+at.x*185)|0
 p.damage+=power
 const shatter=p.damage>=1
 sound(audio,shatter)
 if(shatter){
  restoreGlass(p,{damage:p.damage,mark:{at,seed}})
  fx.burst({x:c.x,y:c.y,z:c.z,width:p.width,height:p.height,axis:p.axis,hitX:point.x,hitY:point.y,hitZ:point.z,dx,dz,power})
 }else if(!p.cracks)restoreGlass(p,{damage:p.damage,mark:{at,seed}})
 return true
}
