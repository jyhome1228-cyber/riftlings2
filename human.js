import {features} from './expression.js'
import * as T from 'three'
const {sin,cos,PI,exp,abs}=Math
const bell=(v,w)=>exp(-((v/w)**2))
function surface(kind){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d'),data=g.createImageData(256,256)
 let state=4129
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const fibers=Array.from({length:256},()=>random())
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=x*PI/128,v=y*PI/128
  const wave=x+3.5*sin(v+.35*sin(4*u))+.66*cos(2*v+3*u)
  const n=kind==='wool'?
    210+12*sin((x+y)*PI/2)+10*cos(y*PI)+16*random()+6*fibers[x]:
    kind==='hair'?102+68*fibers[Math.floor(wave)&255]+19*sin(.54*wave)+34*random()+19*cos(12*u+sin(2*v)):
    225+27*random()+3*sin(11*u)
  const k=(y*256+x)*4,a=data.data;a[k]=a[k+1]=a[k+2]=n;a[k+3]=255
 }
 g.putImageData(data,0,0)
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
const grain=surface('skin'),wool=surface('wool'),hairMap=surface('hair')
wool.repeat.set(3,2)
hairMap.repeat.set(3,1)
const fabrics=new Map(),skins=new Map()
export function fabric(color){
 if(!fabrics.has(color)){
  const cloth=new T.MeshStandardMaterial({color,map:wool,bumpMap:wool,bumpScale:.00038,roughness:.84,side:T.DoubleSide})
  // A soft fibre sheen at grazing angles while keeping the base colour matte.
  cloth.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float nap=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    outgoingLight+=(.024+.092*diffuseColor.rgb)*nap*nap;
    #include <opaque_fragment>`)
  }
  fabrics.set(color,cloth)
 }
 return fabrics.get(color)
}
export function skinMat(color){
 if(!skins.has(color))skins.set(color,new T.MeshStandardMaterial({color,map:grain,bumpMap:grain,bumpScale:.00011,roughness:.68}))
 return skins.get(color)
}

// One swept surface from the nape to the crown, with a separate temple
// cut for each actor. The strand texture travels with the parting.
function hairstyle(head,i,w,shade,elder){
 const bob=!elder&&(i===3||i===6),part=i%2?1:-1
 const mat=new T.MeshStandardMaterial({color:new T.Color(shade).multiplyScalar(1.82),map:hairMap,bumpMap:hairMap,bumpScale:.00027,roughness:.585,side:T.DoubleSide})
 const p=[],uv=[],idx=[],n=92,m=22
 const profile=[[0,.078,.088,-.021],[.069,.086,.096,-.02],[.096,.088,.103,-.018],[.135,.09,.113,-.015],[.18,.092,.116,-.012],[.21,.092,.115,-.01],[.235,.087,.106,-.009],[.255,.078,.092,-.007],[.27,.063,.076,-.006],[.282,.044,.05,-.003],[.289,.026,.029,0],[.293,0,0,0]]
 for(let j=0;j<=n;j++){
  const angle=PI*(2*j/n-1),a=abs(angle)
  const front=bell(a,.95)
  const back=bell(PI-a,1.055)
  const temple=bell(a-1.47,.215)
  const sideburn=bell(a-1.235,.102)
  const line=.141+.069*front-.056*back+.012*temple-.013*sideburn
  const asym=.010*sin(angle*4+i*2.8)+.012*bell(angle-.46*part,.16)
  const rim=line+(elder?.009*front+.039*back:0)+(asym-(i%3)*.008)*front+.0016*sin(angle*26)+.0012*sin(39*angle+i)
  const edge=bob?rim-.103/(1+exp(-14*(a-1.14))):rim
  for(let k=0;k<=m;k++){
   const t=Math.max(0,(k-1)/(m-1)),v=sin(PI*.5*t)
   const y=Math.min(.293,Math.max(0,edge+(.293-edge)*v))
   const h=Math.max(1,profile.findIndex(r=>r[0]>=y)),b=profile[h],a0=profile[h-1]
   const f=(y-a0[0])/(b[0]-a0[0]),lerp=c=>a0[c]+(b[c]-a0[c])*f
   const swirl=angle+part*(.39*front+.15)*sin(PI*t)
   const swept=bell(angle-part*.46,.076)*front
   const wave=.00155*sin(28*angle+sin(PI*t))+.00155*cos(angle*11+i+sin(PI*t))+.00094*cos(angle*47+i)-.006*swept
   const curl=elder?(.0065+.0024*sin(13*angle+5*t)+.002*cos(18*angle-11*t))*bell(y-.193,.109):bob?.013*bell(y-.101,.069):0
   const rimDepth=k===0?-.023:k===1?-.009:k===2?-.003:0
   const offset=(wave+curl+rimDepth+.012*front*bell(t-.35,.23)-.006*back*bell(t,.35))*(1-t)
   const width=w*lerp(1)+offset,depth=lerp(2)+offset
   const x=sin(swirl)*width-part*.012*v*v
   const lift=(.004*sin(i*2.1)-.002*cos(i))*v-.008*swept*sin(PI*t)
   p.push(x,y+lift+(k===0?.003:0),lerp(3)+cos(swirl)*depth)
   uv.push(j/n,t)
   const l=j*(m+1)+k
   if(j&&k)idx.push(l-m-2,l-1,l,l-m-2,l,l-m-1)
  }
 }
 // Small tapered locks lie along the same curved guide as the main
 // hair surface, with their tips lifted clear of the hairline.
 const lockCount=bob?49:66
 for(let j=0;j<lockCount;j++){
  const theta=j*2*PI/lockCount-PI,start=1+Math.round(j*(n-2)/lockCount)
  const front=bell(theta,.93)
  const origin=p.length/3
  const fringe=(.0017+.0045*(.5+.5*cos(15.21*j))+.0063*front)*(.3+.7*front)
  const span=front>.2?11:8
  for(let k=0;k<=span;k++){
   const t=k/span
   const h=k+1,column=Math.min(n-1,Math.max(1,start))
   const i3=3*(column*(m+1)+h)
   const fullness=.086+.93*sin(PI*t)**.45
   const loft=(.0022+.002*sin(51.82*j)+.0012*front)*sin(PI*(.29+.71*t))
   for(let c=-1;c<=1;c++){
    const w=.45*c*fullness,point=i3+Math.sign(c)*3*(m+1)
    const surface=d=>p[i3+d]*(1-abs(w))+p[point+d]*abs(w)
    const bump=loft+.00105*fullness*(1-c*c)-.003*t*t
    const x=surface(0)+bump*sin(theta)+part*.007*front*(t-1)
    const y=surface(1)-fringe*(1-t)**3
    const z=surface(2)+bump*cos(theta)+.004*front*(1-t)**2
    p.push(x,y,z)
    uv.push((column+c*.4)/n,t*.64)
    const l=origin+3*k+c+1
    if(k&&c>-1)idx.push(l-4,l-3,l,l-4,l,l-1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.userData.grid=[m,n]
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 const norm=geo.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
 for(let k=0;k<=m;k++){
  const r=n*(m+1)+k
  a.fromBufferAttribute(norm,k).add(b.fromBufferAttribute(norm,r)).normalize()
  norm.setXYZ(k,a.x,a.y,a.z);norm.setXYZ(r,a.x,a.y,a.z)
 }
 for(let u=m;u<(n+1)*(m+1);u+=m+1)norm.setXYZ(u,0,1,0)
 if(elder){
  // Lighter silver at the temples, darker roots at the nape. Wind a
  // ridged chignon into the swept hair, using the strand map on both.
  mat.vertexColors=true
  function silver(geometry){
   const {position:q,uv}=geometry.attributes
   const tint=new T.BufferAttribute(new Float32Array(q.count*3),3)
   for(let k=0;k<q.count;k++){
    const u=uv.getX(k),v=uv.getY(k),a=2*PI*(u-.5)
    const light=.8+.13*sin(27*a)+.14*sin(16*a+sin(4*v))+.31*bell(abs(a)-1.16,.44)*(1-v)
    tint.setXYZ(k,light*1.02,light,light*.953)
   }
   geometry.setAttribute('color',tint)
  }
  silver(geo)
  const bun=new T.SphereGeometry(1,36,18)
  const b=bun.attributes.position
  for(let k=0;k<b.count;k++){
   const x=b.getX(k),y=b.getY(k),z=b.getZ(k)
   const groove=1+.078*sin(10*Math.atan2(y,x)+z*3)*Math.hypot(x,y)
   b.setXYZ(k,.074*x*groove,.061*y*groove,.058*z*groove)
  }
  silver(bun);bun.computeVertexNormals()
  const knot=new T.Mesh(bun,mat)
  knot.position.set(0,.225,-.124)
  // Loose waves sweep around the ears and tuck into the bun. Both the
  // sculpted portrait and its distant baked copy share these highlights.
  const silverTrim=new T.MeshStandardMaterial({color:0xc3bcb5,map:hairMap,roughness:.57})
  for(const s of [-1,1]){
   for(let j=0;j<5;j++){
    const x=.0025*j
    path(head,silverTrim,[
     [s*(.06+x),.254,-.022],[s*(.08+x),.222,.033],
     [s*(.084+x),.192,.043],[s*(.081+x),.169,.031],
     [s*(.084+x),.153,.012],[s*.079,.156,-.036]
    ],.0074-.00042*j)
   }
  }
  const pin=new T.MeshStandardMaterial({color:0x7d4152,roughness:.36})
  for(const s of [-1,1]){
   const bar=new T.Mesh(new T.TorusGeometry(.037,.004,6,28),pin)
   bar.position.set(.047*s,.219,-.109)
   bar.rotation.y=s*1.24
   head.add(bar)
  }
  head.add(knot)
 }
 head.add(new T.Mesh(geo,mat))
}
function path(parent,mat,points,w){
 const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),10,w,5),mat)
 parent.add(m);return m
}
// Keep the near portrait, its voice response and facial pivots intact.
// The distant mesh samples the very same silhouette and colours in bind pose;
// the finer hair locks and subpixel eyelid geometry need no separate draws.
const distant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
function distantPortrait(near){
 // Allocate once for the exact original grid samples and indexed hair.
 let points=0,indices=0
 near.traverse(m=>{
  if(!m.isMesh)return
  const geo=m.geometry
  if(geo.userData.grid){
   const [x,y]=geo.userData.grid.map(n=>Math.ceil(n/3))
   points+=(x+1)*(y+1);indices+=6*x*y
  }else{
   points+=geo.attributes.position.count;indices+=geo.index.count
  }
 })
 const vertices=new Float32Array(points*3),colors=new Float32Array(points*3)
 const triangles=new (points<65536?Uint16Array:Uint32Array)(indices)
 let cursor=0,offset=0
 const p=new T.Vector3(),ink=new T.Color()
 near.updateMatrixWorld(true)
 near.traverse(m=>{
  if(!m.isMesh)return
  const geo=m.geometry,mat=m.material
  const {position,color}=geo.attributes
  const start=cursor/3
  function copy(k){
   p.fromBufferAttribute(position,k).applyMatrix4(m.matrixWorld)
   p.toArray(vertices,cursor)
   ink.copy(mat.color)
   if(color){
    ink.r*=color.getX(k);ink.g*=color.getY(k);ink.b*=color.getZ(k)
   }
   if(mat.map===hairMap)ink.multiplyScalar(.655)
   ink.toArray(colors,cursor);cursor+=3
  }
  if(geo.userData.grid){
   const [w,h]=geo.userData.grid
   const nx=Math.ceil(w/3),ny=Math.ceil(h/3)
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    copy(Math.round(h*j/ny)*(w+1)+Math.round(w*i/nx))
    const k=start+j*(nx+1)+i
    if(i&&j){
     triangles[offset++]=k-nx-2;triangles[offset++]=k-nx-1;triangles[offset++]=k
     triangles[offset++]=k-nx-2;triangles[offset++]=k;triangles[offset++]=k-1
    }
   }
  }else{
   for(let k=0;k<position.count;k++)copy(k)
   for(const k of geo.index.array)triangles[offset++]=start+k
  }
 })
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.BufferAttribute(vertices,3))
 mesh.setAttribute('color',new T.BufferAttribute(colors,3))
 mesh.setIndex(new T.BufferAttribute(triangles,1))
 mesh.computeVertexNormals()
 return new T.Mesh(mesh,distant)
}

const pearlMat=new T.MeshStandardMaterial({color:0xf9e5c2,roughness:.31})
export function portrait(anchor,i,skin,hair,elder=false){
 const head=new T.Group()
 const dark=new T.MeshStandardMaterial({color:elder?0x682b42:hair,roughness:elder?.3:.64,metalness:elder?.6:0})
 const w=elder?1.035:1+.041*sin(4*i)
 hairstyle(head,i,w,hair,elder)
 if(elder||i%2)for(const s of [-1,1]){
 const m=new T.Mesh(new T.TorusGeometry(.026,elder?.00246:.0017,6,32),dark)
 m.scale.y=elder?.832:.78
 m.position.set(s*.034,elder?.14:.145,.11);m.rotation.y=s*.217;head.add(m)
 if(elder){
  // A warm gilt rivet and a pearl catching the corridor lights.
  const pearl=new T.Mesh(new T.SphereGeometry(.0061,8,6),pearlMat)
  pearl.position.set(.086*s,.111,.002);head.add(pearl)
  path(head,dark,[[s*.056,.149,.105],[s*.064,.15,.103]],.003)
 }
 path(head,dark,[[0,.147,.117],[s*.009,.147,.116]],.0018)
 path(head,dark,[[s*.06,.15,.105],[s*.08,.15,.066],[s*.088,.15,0]],.0017)
 }
 const expression=features(head,i,w,skin,hair,elder)
 if(i===0)anchor.add(head)
 else{
  // Bake before attaching to the actor so all points are head-local.
  expression(0)
  const far=distantPortrait(head),levels=new T.LOD()
  levels.addLevel(head,0);levels.addLevel(far,4.8,.1)
  anchor.add(levels)
 }
 return expression
}
