import * as T from 'three'

// Reconstruct view-space distances from the SAME depth buffer used for
// visibility. A half-size pass resolves contact at a radius of 14 cm.
const vertexShader=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const common=`
 uniform sampler2D depthImage;
 uniform vec2 size;
 uniform vec2 planes;
 uniform vec2 tanHalf;
 varying vec2 vUv;
 float distanceAt(vec2 uv){
  float d=texture2D(depthImage,uv).r;
  return planes.x*planes.y/(planes.y-d*(planes.y-planes.x));
 }
 vec3 point(vec2 uv){
  float z=distanceAt(uv);
  return vec3((uv*2.-1.)*tanHalf,-1.)*z;
 }
`
const occlusion=common+`
 uniform sampler2D image;
 uniform float economy;
 uniform float hdr;
 // Gather bright emitters at the same resolution as contact shadows. Use a
 // soft knee above white so faces, paper and metal do not acquire a halo.
 #ifdef HAS_BLOOM
 vec3 bright(vec2 uv){
  vec3 c=texture2D(image,uv).rgb;
  float y=dot(c,vec3(.2126,.7152,.0722));
  // LDR cannot distinguish clipped lamps from white ink. Do not bloom it.
  // HDR paper, sign lettering and monitor labels stay at or below 1.0.
  return c*hdr*smoothstep(1.04,1.60,y)/max(y,1.);
 }
 #endif
 void main(){
  vec2 uv=(floor(vUv*size)+.5)/size;
  vec3 p=point(uv);
  vec2 px=1./size;
  vec3 l=p-point(uv-vec2(px.x,0.)),r=point(uv+vec2(px.x,0.))-p;
  vec3 d=p-point(uv-vec2(0.,px.y)),u=point(uv+vec2(0.,px.y))-p;
  vec3 norm=cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u);
  norm*=inversesqrt(max(1.e-20,dot(norm,norm)));
  float radius=clamp(.143*size.y/(-2.*p.z*tanHalf.y),3.,58.);
  float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
  vec2 dir=vec2(cos(angle),sin(angle));
  float sum=0.;
  int count=economy>.5?7:13;
  for(int i=0;i<13;i++){
   if(i>=count)break;
   float t=(float(i)+.55)/float(count);
   vec2 f=uv+dir*px*(1.+radius*t*t);
   vec3 delta=point((floor(f*size)+.5)/size)-p;
   float len=dot(delta,delta);
   float occ=max(0.,(dot(norm,delta)-.0018)*inversesqrt(.000002+len)-.097);
   sum+=occ*(1.-smoothstep(.003,.045,len));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  // Retain reflected light in deep folds. Nearby occluders still cast
  // tighter contacts than the broad shallow pockets around shoulders.
  float a=clamp(1.-sum*(3.12/float(count)),.35,1.);
  // Include the centre and adjacent pixels rather than four displaced
  // copies of the original shape.
  #ifdef HAS_BLOOM
  vec2 tap=px*.85;
  vec3 bloom=.40*bright(uv)+.15*(bright(uv+vec2(tap.x,0.))+bright(uv-vec2(tap.x,0.))
    +bright(uv+vec2(0.,tap.y))+bright(uv-vec2(0.,tap.y)));
  gl_FragColor=vec4(a,bloom);
  #else
  gl_FragColor=vec4(a,0.,0.,0.);
  #endif
 }
`
const finish=common+`
 uniform sampler2D image;
 uniform sampler2D mask;
 uniform float edgeFilter;
 uniform float economy;
 uniform float hdr;
 void main(){
  vec2 px=1./size;
  float z=distanceAt(vUv);
  vec3 col=texture2D(image,vUv).rgb;
  #ifndef EDGE_FILTER
   if(edgeFilter>.5)
  #endif
  {
   // Four axial taps on single-sampled targets. Preserve low-contrast
   // cloth/skin detail and bound highlights next to fine silhouettes.
   vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
   vec3 l=texture2D(image,vUv-dx).rgb,r=texture2D(image,vUv+dx).rgb;
   vec3 u=texture2D(image,vUv-dy).rgb,d=texture2D(image,vUv+dy).rgb;
   vec3 lum=vec3(.2126,.7152,.0722);
   float center=dot(col,lum);
   vec4 light=vec4(dot(l,lum),dot(r,lum),dot(u,lum),dot(d,lum));
   float edge=max(abs(light.x-light.y),abs(light.z-light.w));
   vec3 mean=.25*(l+r+u+d);
   // Keep small texture details and typography sharp. Filter only
   // high-contrast silhouettes rather than softening all four taps.
   float amount=.32*smoothstep(.13,.48,edge/(center+.19));
   col=mix(col,min(mean,1.4*col+.32),amount);
  }
  float sum=0.,weight=0.;
  // Reuse the bright pass in the depth-aware upsample. Do not
  // propagate darkening across objects at different depths.
  #ifdef HAS_BLOOM
  float glowWeight=0.;
  vec3 glow=vec3(0.);
  #endif
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   if(economy>1.5&&(x!=0||y!=0))continue;
   if(economy>.5&&abs(x)+abs(y)>1)continue;
   vec2 offset=vec2(float(x),float(y));
   vec2 uv=vUv+offset*px*1.82;
   float diff=abs(distanceAt(uv)-z);
   float w=1./(1.+dot(offset,offset)+diff*diff*36000./max(1.,z*z));
   vec4 sampleLight=texture2D(mask,uv);
   sum+=sampleLight.r*w;
   #ifdef HAS_BLOOM
   float soft=1./(1.+dot(offset,offset));
   glow+=sampleLight.gba*soft;
   glowWeight+=soft;
   #endif
   weight+=w;
  }
  // The connected local kernel gives a soft lamp halo without a
  // second set of glyphs offset by the old wide diagonal taps.
  #ifdef HAS_BLOOM
  glow/=glowWeight;
  #endif
  float peak=max(col.x,max(col.y,col.z));
  col*=mix(sum/weight,1.,.68*smoothstep(.62,1.4,peak));
  // Roll off shadow compression on nearby surfaces only. The depth
  // gate excludes the bright city plate and the much more distant sky.
  // Scale in linear space so true black stays black and hue is preserved.
  float nearFill=(1.-smoothstep(2.6,8.,z))*(1.-smoothstep(.018,.24,peak));
  col*=1.+.29*nearFill;
  #ifdef HAS_BLOOM
  col+=glow*mix(.070,.111,hdr);
  #endif
  vec2 v=(vUv-.5)*1.56;
  col*=1.-.122*dot(v,v);
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
  #include <tonemapping_fragment>
  // Keep cool, dark suits readable in the toe of the display curve.
  gl_FragColor.rgb+=vec3(.0026,.0037,.0052)*(1.-smoothstep(.0,.16,peak));
  #include <colorspace_fragment>
 }
`

export function makeLens(renderer,camera,compact=false){
 // Resolve in linear light. Only the last full-screen pass writes sRGB
 // and applies ACES. Do not apply the display curve in a mirror or mask.
 const mobile=matchMedia('(pointer:coarse)').matches
 const hdr=!!renderer.extensions?.has('EXT_color_buffer_float')&&!compact
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=hdr?.935:1.06
 const size=new T.Vector2(),tanHalf=new T.Vector2(),planes=new T.Vector2(camera.near,camera.far)
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:depth,depthBuffer:true,colorSpace:hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace,type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:compact||mobile?0:2})
 const mask=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const plane=new T.PlaneGeometry(2,2),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={edgeFilter:{value:target.samples?0:1},hdr:{value:hdr?1:0},economy:{value:compact||mobile?1:0},size:{value:size},tanHalf:{value:tanHalf},planes:{value:planes},
  depthImage:{value:depth},image:{value:target.texture},mask:{value:mask.texture}}
 function quad(fragmentShader){
  const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false})
  // Clamped LDR images cannot produce bloom. Exclude the five bright-pass
  // reads and the full-screen glow accumulation on that path entirely.
  if(hdr)m.defines.HAS_BLOOM=1
  const mesh=new T.Mesh(plane,m)
  mesh.frustumCulled=false
  return mesh
 }
 const occlude=quad(occlusion),resolve=quad(finish)
 if(!target.samples)resolve.material.defines.EDGE_FILTER=1
 occlude.material.toneMapped=false
 const desired=new T.Vector2()
 const samples=target.samples
 const prepare=(limited,crowded=false)=>{
  uniforms.economy.value=crowded&&(limited||compact||mobile)?2:limited||mobile||compact||crowded?1:0
  if(!samples)return
  const next=limited?0:samples
  if(next!==target.samples){
   target.dispose()
   target.samples=next
   // Under pressure the resolve must already be compiled. Only change a
   // uniform, never relink a program in the middle of a camera turn.
   uniforms.edgeFilter.value=next?0:1
  }
 }
 function draw(scene,camera){
  renderer.getDrawingBufferSize(desired)
  if(!desired.equals(size)){
   size.copy(desired)
   target.setSize(size.x,size.y)
   const divisor=compact?3:2
   mask.setSize(Math.ceil(size.x/divisor),Math.ceil(size.y/divisor))
  }
  tanHalf.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
  // Three r188 renders the depth pass before collecting light counts.
  // Prime only the scene's light layout on a cold context. The empty
  // group has no materials, so this neither submits draws nor waits for
  // shaders. It prevents a second set of depth variants on first movement.
  if(scene.isScene&&renderer.shadowMap?.enabled&&renderer.info?.programs?.length===0){
   renderer.compile(new T.Group(),camera,scene)
  }
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(mask)
  renderer.render(occlude,ortho)
  renderer.setRenderTarget(null)
  renderer.render(resolve,ortho)
 }
 // Queue the first office programs on the graphics thread while the CPU
 // builds the roster. A separate group references renderable leaves only;
 // it must never reparent game objects or count scene lights twice.
 draw.warm=(scene,roots)=>{
  if(!renderer.compileAsync||!renderer.extensions?.has('KHR_parallel_shader_compile'))return
  const set=new T.Group()
  for(const root of roots)root.traverseVisible(node=>{
   if(node.isMesh&&node.material.visible&&!node.children.length)set.children.push(node)
  })
  const prior=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(target)
   return renderer.compileAsync(set,camera,scene)
  }finally{
   renderer.setRenderTarget(prior)
  }
 }
 draw.prepare=prepare
 return draw
}
