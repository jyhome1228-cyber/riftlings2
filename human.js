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
  const cloth=new T.MeshStandardMaterial({color,...weave,normalScale:new T.Vector2(.65,.65),roughness:.87,side:T.DoubleSide})
  // The yarn catches a broad sky reflection along the fold. Use the
  // existing tangent frame and roughness sample, not another texture.
  cloth.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vViewPosition);
    float nap=1.-clamp(abs(dot(normal,eyeDir)),0.,1.);
    float fibre=clamp(1.32-roughnessFactor,.15,.95);
    #ifdef USE_NORMALMAP_TANGENTSPACE
     float across=dot(tbn[1],eyeDir);
     fibre*=1.-.52*across*across;
    #endif
    vec3 jacketNormal=normal*mat3(viewMatrix);
    float upLight=clamp(.36+.76*jacketNormal.y+.22*jacketNormal.z,.055,1.);
    vec3 bounce=reflectedLight.indirectDiffuse;
    outgoingLight+=bounce*(.13+.56*fibre)*upLight;
    outgoingLight+=(vec3(.042,.052,.067)+.16*diffuseColor.rgb)*nap*(.38+.62*nap)*fibre*(.22+upLight);
    #include <opaque_fragment>`)
  }
  fabrics.set(color,cloth)
 }
 return fabrics.get(color)
}
export function skinMat(color){
 if(!skins.has(color))skins.set(color,new T.MeshStandardMaterial({color,...dermis,normalScale:new T.Vector2(.47,.45),roughness:.797,envMapIntensity:.82}))
 return skins.get(color)
}

// Both halves of the neck overlap the collar and sit directly under
// the jaw. Keep their contact shade in joint space during head turns.
const necks=new WeakMap()
export function neckMat(skin){
 if(!necks.has(skin)){
  const neck=skin.clone()
  neck.onBeforeCompile=shader=>{
   shader.vertexShader='varying float jawShadow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float neckY=position.y>.4?position.y-.58:position.y;
    float front=smoothstep(-.055,.032,position.z);
    jawShadow=smoothstep(-.016,.039,neckY)*(.18+.40*front)+.15*(1.-smoothstep(-.012,.009,neckY));`)
   shader.fragmentShader='varying float jawShadow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight*=1.-jawShadow*vec3(.87,.96,1.);
    #include <opaque_fragment>`)
  }
  necks.set(skin,neck)
 }
 return necks.get(skin)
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

// A window or a ceiling panel lights many neighbouring fibres together.
// The UV bitangent follows the comb. Use the existing normal map frame
// instead of adding a tangent stream, alpha cards or another light pass.
function hairLight(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  #ifdef USE_NORMALMAP_TANGENTSPACE
    vec3 fibreH=normalize(normalize(vViewPosition)+mat3(viewMatrix)*vec3(.325,.857,.401));
    float across=dot(tbn[1],fibreH);
    float along=clamp(dot(normal,fibreH),0.,1.);
    float band=pow(max(0.,1.-across*across),28.);
    float strandLight=clamp((1.-roughnessFactor)*1.94,.08,1.);
    outgoingLight-=.46*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
    outgoingLight+=vec3(.038,.041,.048)*band*along*along*strandLight;
  #endif
  #include <opaque_fragment>`)
}
function hairFinish(shade,elder){
 const mat=new T.MeshStandardMaterial({color:new T.Color(shade).multiplyScalar(elder?1.39:1.68),...strands,
  normalScale:new T.Vector2(.67,.41),roughness:.87,envMapIntensity:.49,side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=hairLight
 return mat
}

// One swept surface from the nape to the crown, with a separate temple
// cut for each actor. The strand texture travels with the parting.
function hairstyle(head,i,w,shade,elder){
 const bob=!elder&&(i%8===3||i%8===6),style=hairStyle(i,elder),part=style.part
 const mat=hairFinish(shade,elder)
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
 // Comb the top across the part, with less travel on close-cut sides.
 const fullness=style.volume/.01,comb=elder?.24:bob?.19:.21+.36*fullness
 const short=!elder&&(i%8===4||i%8===7)
 const grey=elder||player?0:i%8===1?.68:i%8===7?.35:0
 for(let j=0;j<=n;j++){
  const angle=PI*(2*j/n-1),a=abs(angle)
  const front=bell(a,1.05),rear=bell(PI-a,1.16)
  const rim=hairHeight(angle,i,elder,style)
  const edge=bob?rim-(rim-(i%8===6?.002:.039)-.022*rear-.003*sin(8*angle))/(1+exp(-18*(a-1.09))):rim
  const taper=elder||bob?0:Math.min(1,(1-front)*(.62+12*style.fade))
  for(let k=0;k<=m;k++){
   const t=Math.max(0,(k-1)/(m-1)),v=sin(PI*.5*t),arc=sin(PI*t)
   const y=Math.max(bob?-.015:.018,edge+(crown-edge)*v)
   const point=scalp.scalp(Math.max(bob?.076:.021,y),angle)
   const swept=angle+part*(comb*front+.159*rear)*arc
   const split=bell(angle-part*(.5+.37*t),.073+.049*t)*front
   const crest=bell(angle+part*(.26-.55*t),.73)*bell(t-.46,.37)
   const strand=26*swept+1.63*sin(7*swept+i)+.66*sin(4*t+i)
   const wave=.00145*sin(strand)+.0019*cos(swept*9+i)+.00064*cos(swept*41+i)
   const curl=elder?(.006+.002*sin(13*angle+5*t))*bell(y-.193,.109):
    bob?(.014*bell(y-.108,.101)+.014*bell(a-1.62,.47)*bell(y-.124,.064)+.023*bell(y-.026,.034))*(1-front):0
   const body=(short?.004:.006+.010*fullness)*arc**.66+.009*crest*(.42+fullness)-.0056*split
   const edgeDepth=k===0?-.0035:k===1?.00175:.0034
   const cut=taper*bell(t,.255)
   const clearance=Math.max(k===0?-.0035:.0018,edgeDepth+(wave+curl+body)*(1-v*.78)*(1-.84*cut))
   const up=Math.max(0,Math.min(1,(y-.164)/.11)),h=Math.sqrt(Math.max(0,1-up*up))
   const crownLift=Math.max(.007,style.height-crown)
   const offset=clearance*h
   const top=crownLift*v*v+arc*(crest*(.004+.009*fullness)-.005*split+wave*.52)*v
   const u=.5+swept/(2*PI)
   const silver=grey*(.32+.68*bell(a-1.42,.51))*(.14+.86*bell(t-.22,.28))*(1.15+.82*cos(36*angle+i+3*t))
   const root=.79+.24*Math.min(1,t*6)+cut*(short?2.55:1.67)+silver
   const tint=root*(1+.122*sin(strand)+.075*sin(13*swept+i)+.034*cos(47*swept-7*t)-.38*split)
   vertex(k===m?0:point[0]+sin(angle)*offset,k===m?crown+crownLift:y+top,
    k===m?-.012:point[2]+cos(angle)*offset,u,t,tint*(1+.12*cut),tint*.965+silver*.18,tint*(.945-.08*cut)+silver*.35)
  }
 }
 // Sample the curved cap between columns. Snapping each row to a whole
 // column creates steps across the bangs and detached tips at the temples.
 const stride=3*(m+1)
 for(let j=0;j<locks.length;j++){
  const {theta,start,front,span}=locks[j]
  const length=.5+.5*cos(15.21*j)
  const fringe=(.001+.002*length+(.001+.0026*fullness+.001*length)*front)*(.46+.54*front)
  const salt=grey*(.34+.66*bell(abs(theta)-1.5,.4))*(1+cos(8.42*j))
  const edgeFade=elder||bob?0:(1-front)*(.68+7.2*style.fade)
  const merge=.42+.24*length+.2*front
  const shift=(.28*sin(1.45*j)+.38*cos(4.11*j))
  const flow=(part*(comb*front+.12)+.066*cos(7*theta+i))*n/(2*PI)
  for(let k=0;k<=span;k++){
   const t=k/span,arc=sin(PI*t)
   const column=start+shift-flow*(1-t)**1.6*.29+flow*.38*arc
   const spread=(.53+.26*length)*(.22+.78*arc**.48)
   const loft=(short?.0015:.0014+.002*length+.0037*front*fullness)*sin(PI*(.14+.86*t))
   const blend=edgeFade*bell(t,.53)
   const silver=salt*(1-.78*t)
   const tint=.86+.18*length+.11*arc+.062*cos(j*33.71+6*t)+blend*(short?2.5:1.62)+silver
   for(let c=-1;c<=1;c++){
    const f=Math.min(n-.001,Math.max(0,column+c*spread))
    const left=Math.floor(f),w=f-left,i3=left*stride+(k+1)*3
    const bump=loft+.00084*arc*(1-c*c)-.0039*(t/merge)**2
    const a=(f/n-.5)*2*PI
    const x=p[i3]+(p[i3+stride]-p[i3])*w+bump*sin(a)
    const y=p[i3+1]+(p[i3+stride+1]-p[i3+1])*w-fringe*(1-t)**3
    const z=p[i3+2]+(p[i3+stride+2]-p[i3+2])*w+bump*cos(a)+.002*front*(1-t)**2
    vertex(x,y,z,(start+shift+c*spread)/n,k/(m-1),tint*(1+.1*blend),tint*.974+silver*.18,tint*(.94-.07*blend)+silver*.35)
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
// A single open sheet follows the two side locks into the nape. A pooled
// actor can put the length away when the next floor has a different role.
let drapeGeometry
export function longHair(anchor){
 if(!drapeGeometry){
  const columns=56,rows=18,g=new T.PlaneGeometry(1,1,columns,rows)
  const {position,uv}=g.attributes,color=new T.BufferAttribute(new Float32Array(3*position.count),3)
  for(let j=0;j<=columns;j++){
   const u=j/columns,a=1.04+u*(2*PI-2.08)
   const hem=-.076+.03*bell(a-PI,1.23)+.009*cos(14*a)+.003*sin(31*a)
   for(let k=0;k<=rows;k++){
    const idx=k*(columns+1)+j,t=k/rows
    const fall=T.MathUtils.smoothstep(t,0,.39),wave=sin(PI*t)
    const angle=a+.032*wave*sin(6*a)+.074*cos(a*.5)*t*t
    const width=.062+.045*fall+.012*wave-.009*t**5
    const crest=.005*sin(13*a+2*t)+.0028*sin(23*a-4*t)
    const depth=.092+.029*fall+.008*wave
    position.setXYZ(idx,(width+crest)*sin(angle),.246+(hem-.246)*t,(depth+crest)*cos(angle)-.014-.027*t**3)
    uv.setXY(idx,u+.01*wave*sin(8*a),1-t)
    const tint=(.94+.12*cos(16*a+2*t)+.044*cos(24*a))*(1-.24*t**4)
    color.setXYZ(idx,tint,tint*.974,tint*.956)
   }
  }
  g.setAttribute('color',color)
  g.computeVertexNormals()
  drapeGeometry=g
 }
 let mat
 anchor.traverse(o=>{if(o.material?.map===hairMap&&o.material.vertexColors)mat=o.material})
 const length=new T.Mesh(drapeGeometry,mat||hairFinish(0x332824,false))
 length.matrixAutoUpdate=false
 length.receiveShadow=true
 anchor.add(length)
 return length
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
