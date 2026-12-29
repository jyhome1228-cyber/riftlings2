import * as T from 'three'

// Every instance is a flat, convex prism. The eight corner slots let the
// original pane come apart along matching edges, without a mesh per fragment.
const capacity=640
function prism(){
 const pos=[],idx=[]
 for(const z of [1,-1,0]){
  const base=pos.length/3
  pos.push(0,0,z)
  for(let k=0;k<8;k++){
   pos.push(k,1,z)
   const a=base+k+1,b=base+(k+1)%8+1
   if(z>=0)idx.push(base,a,b)
   if(z<=0)idx.push(base,b,a)
   if(z===1)idx.push(a,a+9,b,b,a+9,b+9)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setIndex(idx)
 function attribute(key){
  const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  geo.setAttribute(key,a.setUsage(T.DynamicDrawUsage))
 }
 for(const key of ['edgeA','edgeB','edgeC','edgeD','film'])attribute(key)
 return geo
}

function fragmentMaterial(){
 // The floor contact and silhouette are drawn with the same instances. The
 // reflected banks of ceiling strips move across the faces as they tumble.
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
    attribute vec4 edgeA,edgeB,edgeC,edgeD,film;
    varying vec4 tint;
    varying float rim;
    void main(){
     float k=position.x;
     vec4 pair=k<2.?edgeA:k<4.?edgeB:k<6.?edgeC:edgeD;
     vec2 xy=mix(pair.xy,pair.zw,mod(k,2.))*position.y;
     vec3 p=(instanceMatrix*vec4(xy,position.z*film.x,1.)).xyz;
     vec3 center=instanceMatrix[3].xyz;
     vec3 sight=center-cameraPosition;
     float d=length(sight);
     float alpha=film.z*smoothstep(.12,.46,d);
     rim=position.y;
     if(position.z==0.){
      p.xz+=vec2(.28,-.17)*center.y;
      p.y=.009;
      tint=vec4(.012,.032,.038,alpha*.36*(1.-smoothstep(.025,.23,center.y)));
      rim=-1.;
     }else{
      vec3 normalW=instanceMatrix[2].xyz;
      vec3 r=reflect(sight/max(d,.001),normalW);
      float fresnel=pow(1.-min(1.,abs(dot(normalW,sight/max(d,.001)))),3.);
      vec2 hit=center.xz+(3.52-center.y)*r.xz/max(.08,r.y);
      vec2 strip=abs(mod(hit+vec2(1.,1.5),vec2(2.,3.))-vec2(1.,1.5));
      float light=(1.-smoothstep(.11,.24,strip.x))*(1.-smoothstep(.64,.99,strip.y))*smoothstep(.09,.4,r.y);
      float shine=pow(max(0.,dot(r,normalize(vec3(-.43,.74,.5)))),46.);
      float sky=smoothstep(-.42,.84,r.y);
      vec3 c=mix(vec3(.022,.082,.098),vec3(.56,.74,.78),sky)*film.y;
      c+=vec3(.33,.41,.43)*fresnel+vec3(1.08,1.04,.94)*(light+shine+film.w);
      tint=vec4(c,alpha*min(1.,.27+.37*fresnel+.38*light+.48*shine+.17*film.w));
     }
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    varying vec4 tint;
    varying float rim;
    void main(){
     float line=smoothstep(.87,1.,rim);
     vec3 edge=mix(vec3(.041,.17,.18),vec3(.85,1.,1.),smoothstep(.12,.47,tint.g));
     gl_FragColor=vec4(mix(tint.rgb,edge,line),tint.a*(1.+.73*line));
     #include <colorspace_fragment>
    }`
 })
}

// Clip a pane against the perpendicular bisectors of nearby fracture seeds.
// Jittered strata give compact safety-glass cells instead of uniform rectangles.
function tessellate(w,h,rand,emit){
 const spacing=Math.max(.108,Math.sqrt(w*h/208))
 const nx=Math.max(1,Math.round(w/spacing)),ny=Math.max(1,Math.round(h/spacing))
 const sites=[]
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  sites.push([w*((i+.09+.82*rand())/nx-.5),h*((j+.09+.82*rand())/ny-.5)])
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const [x,y]=sites[i+j*nx]
  let poly=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]
  for(let n=Math.max(0,j-2);n<=Math.min(ny-1,j+2);n++)
   for(let m=Math.max(0,i-2);m<=Math.min(nx-1,i+2);m++){
    if(n===j&&m===i)continue
    const [u,v]=sites[m+n*nx],a=u-x,b=v-y,cut=.5*(u*u+v*v-x*x-y*y)
    const next=[]
    let prev=poly[poly.length-1],d=a*prev[0]+b*prev[1]-cut
    for(const pt of poly){
     const q=a*pt[0]+b*pt[1]-cut
     if((q<0)!==(d<0)){
      const t=d/(d-q)
      next.push([prev[0]+t*(pt[0]-prev[0]),prev[1]+t*(pt[1]-prev[1])])
     }
     if(q<0)next.push(pt)
     prev=pt;d=q
    }
    poly=next
   }
  while(poly.length>8){
   let shortest=Infinity,remove=0
   for(let k=0;k<poly.length;k++){
    const p=poly[k],q=poly[(k+1)%poly.length],dist=(p[0]-q[0])**2+(p[1]-q[1])**2
    if(dist<shortest){shortest=dist;remove=k}
   }
   poly.splice(remove,1)
  }
  let u=0,v=0
  for(const pt of poly){u+=pt[0];v+=pt[1]}
  u/=poly.length;v/=poly.length
  emit(u,v,poly.map(([a,b])=>[a-u,b-v]))
 }
}

export function createSplinters(scene){
 const geo=prism(),mat=fragmentMaterial(),mesh=new T.InstancedMesh(geo,mat,capacity)
 mesh.name='Tempered glass fragments'
 mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.renderOrder=6
 scene.add(mesh)
 const {edgeA,edgeB,edgeC,edgeD,film}=geo.attributes
 const corners=[edgeA,edgeB,edgeC,edgeD],chips=[]
 const axisY=new T.Vector3(0,1,0),spin=new T.Quaternion(),matrix=new T.Matrix4()
 let dirty=false,seed=173
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const jitter=()=>rand()*2-1
 function burst({x,y,z,width,height,axis,hitX=x,hitY=y,hitZ=z,dx=0,dz=1,power=1}){
  const across=axis==='x',normal=across?dz:dx,along=across?dx:dz
  const u0=across?hitX-x:hitZ-z,v0=hitY-y
  const force=T.MathUtils.clamp(power,.5,2)
  function spawn(u,v,points,fine=false){
   const du=u-u0,dv=v-v0,r=Math.hypot(du,dv)
   const intensity=(fine?1:.21+.79*Math.exp(-2.05*r))*force
   const away=(normal<0?-1:1)*(.56+.44*Math.abs(normal))
   const thrust=(away*(fine?2.85:2.18)+jitter()*(fine?3.9:1.65))*intensity
   const lateral=(du/Math.max(.09,r)*1.36+along*1.17+jitter()*(fine?2.9:.93))*intensity
   const up=(dv/Math.max(.09,r)*1.62+jitter()*(fine?2.6:1.02)+.39)*intensity
   const pos=new T.Vector3(x+(across?u:0),y+v,z+(across?0:u))
   const vel=new T.Vector3(across?lateral:thrust,up,across?thrust:lateral)
   const axis3=new T.Vector3(jitter(),jitter(),jitter()).normalize()
   const q=new T.Quaternion().setFromAxisAngle(axisY,across?0:-Math.PI/2)
   if(fine)q.multiply(spin.setFromAxisAngle(axis3,rand()*Math.PI))
   const radius=Math.max(...points.map(([a,b])=>Math.hypot(a,b)))
   chips.push({pos,vel,q,points,radius,axis3,age:-Math.min(.063,r*.034),
    speed:(fine?21:6)*(1+rand())*(.57+intensity),tint:.51+rand()*.72,
    thickness:fine?.0013:.003,life:fine?1.5+rand()*2:6+rand()*6,
    bounces:0,rest:null,asleep:false})
  }
  tessellate(width,height,rand,spawn)
  // A second, much finer spray originates only at the point of contact.
  for(let k=0;k<84;k++){
   const a=.006+rand()*.025,b=a*(.18+.64*rand())
   spawn(u0+.057*jitter(),v0+.057*jitter(),[[-a,-b],[a,-b*.42],[jitter()*a,b]],true)
  }
  if(chips.length>capacity)chips.splice(0,chips.length-capacity)
  dirty=true
  update(0)
 }
 function advance(c,dt){
  const {pos,vel,q}=c
  if(c.asleep)return
  if(c.rest){
   q.slerp(c.rest,1-Math.exp(-29*dt))
   pos.x+=vel.x*dt;pos.z+=vel.z*dt
   vel.multiplyScalar(Math.exp(-14*dt))
   if(q.angleTo(c.rest)<.016&&vel.lengthSq()<.00015){q.copy(c.rest);c.asleep=true}
  }else{
   pos.addScaledVector(vel,dt)
   pos.y-=4.905*dt*dt
   vel.y-=9.81*dt
   vel.multiplyScalar(Math.exp(-.37*dt))
   q.premultiply(spin.setFromAxisAngle(c.axis3,c.speed*dt))
   if(pos.y>3.47){pos.y=3.47;vel.y=-Math.abs(vel.y)*.36}
  }
  const ny=2*(q.y*q.z-q.x*q.w)
  const floor=.013+c.thickness+c.radius*Math.sqrt(Math.max(0,1-ny*ny))
  if(c.rest||pos.y<=floor){
   pos.y=floor
   if(c.rest||vel.y>=0)return
   vel.y*=-.23-rand()*.13
   vel.x*=.52;vel.z*=.52;c.speed*=-.51
   if(++c.bounces>=3||vel.y<.63){
    // Land on whichever face is closest to horizontal, keeping the heading.
    c.rest=new T.Quaternion().setFromEuler(new T.Euler(ny>0?-Math.PI/2:Math.PI/2,
     Math.atan2(2*(q.y*q.w-q.x*q.z),1-2*(q.y*q.y+q.z*q.z)),0,'YXZ'))
    vel.y=0
   }
  }
 }
 function update(dt){
  if(!chips.length)return
  let n=0
  for(const c of chips){
   c.age+=dt
   if(c.age>=c.life){dirty=true;continue}
   let left=Math.min(c.age,dt)
   while(left>0&&!c.asleep){
    const step=Math.min(.025,left)
    advance(c,step);left-=step
   }
   chips[n]=c
   if(dirty)for(let j=0;j<4;j++){
    const p=c.points,a=p[Math.min(j*2,p.length-1)],b=p[Math.min(j*2+1,p.length-1)]
    corners[j].setXYZW(n,a[0],a[1],b[0],b[1])
   }
   matrix.makeRotationFromQuaternion(c.q).setPosition(c.pos)
   mesh.setMatrixAt(n,matrix)
   const fade=T.MathUtils.smoothstep(c.life-c.age,0,Math.min(1.65,c.life*.47))
   film.setXYZW(n,c.thickness,c.tint,fade,.34*Math.exp(-19*Math.max(0,c.age)))
   n++
  }
  chips.length=mesh.count=n
  mesh.visible=n>0
  if(dirty)for(const a of corners)a.needsUpdate=true
  dirty=false
  film.needsUpdate=mesh.instanceMatrix.needsUpdate=true
 }
 function dispose(){
  chips.length=0
  mesh.removeFromParent()
  mesh.dispose();geo.dispose();mat.dispose()
 }
 return {burst,update,dispose,clear(){chips.length=mesh.count=0;mesh.visible=false;dirty=true}}
}
