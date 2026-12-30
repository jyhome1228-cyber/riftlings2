import {hairStyle,hairHeight} from './hairline.js'
import {weave,dermis,strands} from './portrait-surfaces.js'
import {features,contours} from './expression.js'
import * as T from 'three'
const {sin,cos,PI,exp,abs}=Math
const bell=(v,w)=>exp(-((v/w)**2))
const hairMap=strands.map
const fabrics=new Map(),skins=new Map()
export function fabric(color){
 if(!fabrics.has(color)){
  const cloth=new T.MeshStandardMaterial({color,...weave,normalScale:new T.Vector2(.75,.75),roughness:.879,side:T.DoubleSide})
  // The yarn catches a broad sky reflection along the fold. Use the
  // existing tangent frame and roughness sample, not another texture.
  cloth.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vViewPosition);
    float nap=1.-clamp(abs(dot(normal,eyeDir)),0.,1.);
    float fibre=clamp(1.22-roughnessFactor,.14,.87);
    #ifdef USE_NORMALMAP_TANGENTSPACE
     fibre*=1.-.39*abs(dot(tbn[1],eyeDir));
    #endif
    vec3 jacketNormal=normal*mat3(viewMatrix);
    float upLight=clamp(.43+.45*jacketNormal.y+.21*jacketNormal.z,.11,1.);
    vec3 bounce=reflectedLight.indirectDiffuse;
    outgoingLight+=bounce*(.15+.53*fibre)*upLight;
    outgoingLight+=(vec3(.043,.055,.071)+.128*diffuseColor.rgb)*nap*nap*fibre*(.55+upLight);
    #include <opaque_fragment>`)
  }
  fabrics.set(color,cloth)
 }
 return fabrics.get(color)
}
export function skinMat(color){
 if(!skins.has(color))skins.set(color,new T.MeshStandardMaterial({color,...dermis,normalScale:new T.Vector2(.52,.48),roughness:.83,envMapIntensity:.82}))
 return skins.get(color)
}

// The three haircuts have different strand counts but a common cap
// grid. Cache the connectivity and sampled guide angles, not the heads.
const n=100,m=22,hairGrids=new Map()
function hairGrid(lockCount){
 if(hairGrids.has(lockCount))return hairGrids.get(lockCount)
 const indices=[],locks=[]
 let count=(n+1)*(m+1)
 for(let j=1;j<=n;j++)for(let k=1;k<=m;k++){
  const l=j*(m+1)+k
  indices.push(l-m-2,l-1,l,l-m-2,l,l-m-1)
 }
 for(let j=0;j<lockCount;j++){
  const theta=j*2*PI/lockCount-PI,start=1+Math.round(j*(n-2)/lockCount)
  const front=bell(theta,.93),span=front>.2?11:8
  locks.push({theta,start,front,span})
  for(let k=1;k<=span;k++)for(let c=1;c<=2;c++){
   const l=count+3*k+c
   indices.push(l-4,l-3,l,l-4,l,l-1)
  }
  count+=3*(span+1)
 }
 const grid={count,locks,index:new T.Uint16BufferAttribute(indices,1)}
 hairGrids.set(lockCount,grid)
 return grid
}

// One swept surface from the nape to the crown, with a separate temple
// cut for each actor. The strand texture travels with the parting.
function hairstyle(head,i,w,shade,elder){
 const bob=!elder&&(i%8===3||i%8===6),style=hairStyle(i,elder),part=style.part
 const mat=new T.MeshStandardMaterial({color:new T.Color(shade).multiplyScalar(1.52),...strands,normalScale:new T.Vector2(.72,.54),roughness:.81,envMapIntensity:.57,side:T.DoubleSide,vertexColors:true})
 const scalp=contours(i,w,elder)
 // The cap is generated from the actual face/skull surface. All strands
 // follow the true skull normals instead of intersecting a second ellipse.
 const crown=.275,player=i===0&&!elder
 const {count,locks,index}=hairGrid(player?116:bob?76:94)
 // Keep the cap in double precision until the tapered locks have sampled
 // its vertices. Fill colours and UVs in the final GPU arrays directly.
 const p=new Float64Array(3*count),uv=new Float32Array(2*count),tints=new Float32Array(3*count)
 let cursor=0,texel=0
 function vertex(x,y,z,u,v,shade,green,blue){
  p[cursor]=x;p[cursor+1]=y;p[cursor+2]=z
  tints[cursor]=shade;tints[cursor+1]=green;tints[cursor+2]=blue
  uv[texel++]=u;uv[texel++]=v;cursor+=3
 }
 for(let j=0;j<=n;j++){
  const angle=PI*(2*j/n-1),a=abs(angle)
  const front=bell(a,.95)
  const rim=hairHeight(angle,i,elder,style)
  const edge=bob?rim-.103/(1+exp(-14*(a-1.14))):rim
  for(let k=0;k<=m;k++){
   const t=Math.max(0,(k-1)/(m-1)),v=sin(PI*.5*t)
   const y=Math.max(.018,edge+(crown-edge)*v)
   const point=scalp.scalp(y,angle)
   const swept=bell(angle-part*(.46+.21*sin(PI*t)),.085)*front
   const wave=.00135*sin(28*angle+3*sin(PI*t)+.7*sin(7*angle))+.0011*cos(angle*11+i+sin(PI*t))+.0008*cos(angle*47+i)-.0021*swept+.0031*front*sin(7*angle+3*t)
   const curl=elder?(.006+.0018*sin(13*angle+5*t))*bell(y-.193,.109):bob?.011*bell(y-.101,.069):0
   const crop=(player?.002:style.fade*.14)*(1-front)*bell(t,.39)
   const body=(.007+style.volume*.47)*sin(PI*t)**.65
   const edgeDepth=k===0?-.0035:k===1?.0028:.0042
   const clearance=Math.max(k===0?-.0035:.0025,edgeDepth+(wave+curl+body+(player?.004:.0015)*front*bell(t-.32,.26)-crop)*(1-v*.83))
   const up=Math.max(0,Math.min(1,(y-.164)/.11))
   const h=Math.sqrt(Math.max(0,1-up*up))
   const crownLift=Math.max(.010,style.height-crown)
   const offset=clearance*h
   const top=crownLift*v*v
   // Track swept hair in UV space without dragging the edge across temples.
   const u=j/n+part*((player?.057:.026)*front+.017)*sin(PI*t)
   const fade=(1-front)*Math.exp(-Math.pow(t/.28,2))*style.fade*7.3
   const root=.66+.33*Math.min(1,t*6)+fade
   const shade=root*(.93+.087*sin(17*angle+2*t)+.056*sin(47*angle+5*t)+.028*cos(73*angle-7*t))
   vertex(k===m?0:point[0]+sin(angle)*offset,k===m?crown+crownLift:point[1]+top,
    k===m?-.012:point[2]+cos(angle)*offset,u,t,shade,shade*.975,shade*.953)
  }
 }
 // Small tapered locks lie along the same curved guide as the main
 // hair surface, with their tips lifted clear of the hairline.
 for(let j=0;j<locks.length;j++){
  const {theta,start,front,span}=locks[j]
  const fringe=(.0012+.0028*(.5+.5*cos(15.21*j))+(player?.004+.009*bell(theta-.34,.41):style.level<.21?.012:.007)*front)*(.25+.75*front)
  for(let k=0;k<=span;k++){
   const t=k/span
   const h=k+1,column=Math.min(n-1,Math.max(1,Math.round(start+part*(player?10:3)*front*sin(PI*.5*t))))
   const i3=3*(column*(m+1)+h)
   const fullness=.086+.93*sin(PI*t)**.45
   const loft=(.0021+.0017*sin(51.82*j)+.0034*front)*sin(PI*(.29+.71*t))
   const tint=.76+.19*Math.sin(j*12.79)**2+.13*Math.sin(PI*t)+.032*cos(j*33.71+6*t)
   for(let c=-1;c<=1;c++){
    const w=.45*c*fullness,point=i3+Math.sign(c)*3*(m+1)
    const surface=d=>p[i3+d]*(1-abs(w))+p[point+d]*abs(w)
    const bump=loft+.00105*fullness*(1-c*c)-.003*t*t
    const x=surface(0)+bump*sin(theta)+part*.007*front*(t-1)
    const y=surface(1)-fringe*(1-t)**3
    const z=surface(2)+bump*cos(theta)+.004*front*(1-t)**2
    vertex(x,y,z,(column+c*.4)/n,t*.64,tint,tint*.98,tint*.94)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.userData.grid=[m,n]
 geo.userData.scalpCap=true
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 geo.setAttribute('color',new T.BufferAttribute(tints,3))
 geo.setIndex(index);geo.computeVertexNormals()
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
  const silverTrim=new T.MeshStandardMaterial({color:0xc3bcb5,...strands,roughness:.68})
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
  if(!m.isMesh||!m.visible)return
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
  if(!m.isMesh||!m.visible)return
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
 head.name=i===0?'Player portrait':'Staff portrait'
 const dark=new T.MeshStandardMaterial({color:elder?0x682b42:0x2c272a,roughness:elder?.3:.46,metalness:elder?.6:.26})
 const w=elder?1.035:1+.041*sin(4*i)
 hairstyle(head,i,w,hair,elder)
 if(elder||i%4===1||i%8===7)for(const s of [-1,1]){
 const m=new T.Mesh(new T.TorusGeometry(.0248,elder?.0021:.00135,6,40),dark)
 m.scale.y=elder?.832:.667
 m.position.set(s*.033,elder?.14:.145,.11);m.rotation.y=s*.217;head.add(m)
 if(elder){
  // A warm gilt rivet and a pearl catching the corridor lights.
  const pearl=new T.Mesh(new T.SphereGeometry(.0061,8,6),pearlMat)
  pearl.position.set(.086*s,.111,.002);head.add(pearl)
  path(head,dark,[[s*.056,.149,.105],[s*.064,.15,.103]],.003)
 }
 path(head,dark,[[0,.151,.117],[s*.01,.148,.116]],.0013)
 path(head,dark,[[s*.056,.15,.105],[s*.078,.15,.066],[s*.088,.15,0]],.00125)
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
