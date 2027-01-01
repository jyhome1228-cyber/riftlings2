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

// Both laminated panes and display covers develop radial cracks. The lines
// share their endpoints with the curved arrest cracks, so tiny reflective
// facets across a junction do not float away from it. Coordinates in metres.
export function fractureWeb(g,seed,screen=false){
 const tau=2*Math.PI
 function r(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const point=(a,d)=>[Math.cos(a)*d,Math.sin(a)*d]
 const paths=[],rays=[]
 function segment(path,w,glint=1){
  paths.push({path,w,glint})
 }
 // A central crush zone growing into large, sparse slivers.
 const radii=[.011,.021,.035,.057,.086,.124,.176,.241,.328,.483,.694,1.05,1.62,2.47]
 const n=screen?19:24,rotation=r()*tau
 for(let i=0;i<n;i++){
  const a=rotation+tau*(i+.16+.67*r())/n
  let angle=a
  const line=[[0,0]],length=i%4===0?radii.length:5+Math.floor(8*r())
  const bias=.79+.43*r()
  for(let k=0;k<length;k++){
   const d=radii[k]*bias*(.93+r()*.13)
   angle=.6*angle+.4*a+(r()-.5)*.077
   const p=line.at(-1),q=point(angle,d)
   const mag=Math.hypot(q[0]-p[0],q[1]-p[1])
   const bend=(r()-.5)*mag*.108
   const elbow=[.47*p[0]+.53*q[0]-bend*Math.sin(angle),.47*p[1]+.53*q[1]+bend*Math.cos(angle)]
   const w=(.0016+.0055*Math.exp(-3.8*d))*(i%4===0?1.32:.83)*(.78+.46*r())
   segment([p,elbow,q],w,.62+.38*r())
   line.push(q)
   if(k>3&&r()<.55){
    const b=angle+(r()<.5?-1:1)*(.24+r()*.88)
    const tip=point(b,(.029+.071*r())*(1+d*.33))
    segment([elbow,[elbow[0]+tip[0]*.45,elbow[1]+tip[1]*.52],
     [elbow[0]+tip[0],elbow[1]+tip[1]]],Math.max(.00155,w*.46),.44+r()*.46)
   }
  }
  rays.push(line)
 }
 for(let i=0;i<n;i++){
  const a=rays[i],b=rays[(i+1)%n]
  for(let k=1;k<Math.min(a.length,b.length,11);k++){
   if(k>2&&r()<k*.077)continue
   const p=a[k],q=b[k]
   const d=.443+r()*.087
   const bridge=[d*(p[0]+q[0]),d*(p[1]+q[1])]
   if(r()<.66){
    g.beginPath()
    for(const v of [p,bridge,q,b[k-1],a[k-1]])g.lineTo(...v)
    g.closePath()
    const opacity=(.061+r()*.32)*(1-.065*k)
    g.fillStyle='rgba('+(r()<.32?'6,24,30,':'193,232,241,')+opacity+')'
    g.fill()
   }
   segment([p,bridge,q],(.0043-.00025*k)*(.66+.7*r()),.56+r()*.42)
  }
 }
 g.save()
 g.lineJoin='bevel'
 // Canvas paths are frozen as commands are added. Construct each stroke
 // at its own offset so light and dark sides stay distinct at close range.
 for(const bright of [false,true]){
  for(const {path,w,glint} of paths){
   const offset=(bright?-1:1)*w*.41
   g.beginPath()
   for(const [x,y] of path)g.lineTo(x+offset,y-offset*.65)
   g.globalAlpha=glint
   g.lineWidth=w*(bright?1:1.61)
   g.strokeStyle=bright?'#f5ffff':screen?'#020610':'#112f39'
   g.stroke()
  }
 }
 for(let j=0;j<285;j++){
  const a=r()*tau,d=.007+r()**2*.112,[x,y]=point(a,d)
  const w=.001+r()**3*.0067
  g.globalAlpha=.4+r()*.6
  g.fillStyle=j%5===0?'#274552':'#f2ffff'
  g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+w*.36);g.lineTo(x-1.36*w*Math.cos(a),y-1.7*w*Math.sin(a));g.fill()
 }
 g.restore()
}

// Keep the fracture on the moving leaf, in the strike's local coordinates.
function fracture(item,at,seed){
 const width=item.width,height=item.height
 const cv=document.createElement('canvas')
 cv.width=512;cv.height=1024
 const g=cv.getContext('2d')
 g.setTransform(cv.width/width,0,0,-cv.height/height,cv.width*.5,cv.height*.5)
 g.translate(at.x,at.y)
 fractureWeb(g,seed)
 const tex=new T.CanvasTexture(cv)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,depthWrite:false,transparent:true})
 mat.forceSinglePass=true
 mat.customProgramCacheKey=()=>'laminate-crush-zone'
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 eyeRay;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   eyeRay=-mvPosition.xyz;`)
  s.fragmentShader='varying vec3 eyeRay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float glint=abs(dot(normalize(eyeRay),normalize(vec3(.24,.57,.72))));
   float band=fract(glint*5.8+.32*vMapUv.y);
   float flash=1.-smoothstep(.013,.127,abs(band-.54));
   outgoingLight*=.79+.46*glint+1.29*flash;
   diffuseColor.a=min(1.,diffuseColor.a*(1.1+.43*flash));
   #include <opaque_fragment>`)
 }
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
    const start=at(a,0),end=at(b,0),tip=at(a+(b-a)*(.19+.62*r()),reach)
    const bevel=at(a+(b-a)*.08,reach*.36)
    verts.push(...start,...end,...tip,...start,...tip,...bevel)
    colors.push(.05,.19,.23,.53,.74,.8,.24,.46,.51,.08,.27,.25,.88,.99,1,.17,.37,.34)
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
  fx.burst({x:c.x,y:c.y,z:c.z,width:p.width,height:p.height,axis:p.axis,hitX:point.x,hitY:point.y,hitZ:point.z,dx,dz,power,rush:hit.rush})
 }else if(!p.cracks)restoreGlass(p,{damage:p.damage,mark:{at,seed}})
 return true
}
