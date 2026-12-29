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
  for(int i=0;i<16;i++){
   float t=(float(i)+.55)/16.;
   vec2 f=uv+dir*px*(1.+radius*t*t);
   vec3 delta=point((floor(f*size)+.5)/size)-p;
   float len=dot(delta,delta);
   float occ=max(0.,(dot(norm,delta)-.0018)*inversesqrt(.000002+len)-.097);
   sum+=occ*(1.-smoothstep(.003,.045,len));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  float a=clamp(1.-sum*.191,.27,1.);
  gl_FragColor=vec4(a,0.,0.,1.);
 }
`
const finish=common+`
 uniform sampler2D image;
 uniform sampler2D mask;
 void main(){
  vec2 px=1./size;
  float z=distanceAt(vUv);
  vec3 col=texture2D(image,vUv).rgb;
  float sum=0.,weight=0.;
  // Discard neighbours on the other side of a silhouette.
  for (int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 offset=vec2(float(x),float(y));
   vec2 coord=vUv+offset*px*1.89;
   float diff=abs(distanceAt(coord)-z);
   float w=1./(1.+dot(offset,offset)+diff*diff*36000./max(1.,z*z));
   sum+=texture2D(mask,coord).r*w;
   weight+=w;
  }
  float ao=sum/weight;
  float peak=max(col.x,max(col.y,col.z));
  col*=mix(ao,1.,.56*smoothstep(.58,1.,peak));
  vec3 glow=vec3(0.);
  vec2 span=px*clamp(size.y/165.,2.4,6.);
  for(int i=0;i<8;i++){
   float angle=float(i)*2.39996;
   vec2 tap=span*(.55+float(i)*.265)*vec2(cos(angle),sin(angle));
   vec3 c=texture2D(image,vUv+tap).rgb;
   glow+=c*smoothstep(.61,.95,dot(c,vec3(.27,.60,.13)));
  }
  col+=.020*glow;
  // Warm highlights, gentle toe and cool ambient shadows.
  col=col*(1.14*col+.85)/(1.04*col+.915);
  col+=vec3(.0012,.0021,.0033)*(1.-smoothstep(.0,.19,peak));
  vec2 v=(vUv-.5)*1.6;
  col*=1.-.16*dot(v,v);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }
`

export function makeLens(renderer,camera,compact=false){
 const size=new T.Vector2(),tanHalf=new T.Vector2(),planes=new T.Vector2(camera.near,camera.far)
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:depth,depthBuffer:true,colorSpace:T.SRGBColorSpace,samples:compact?0:2})
 const mask=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false})
 const plane=new T.PlaneGeometry(2,2),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={size:{value:size},tanHalf:{value:tanHalf},planes:{value:planes},
  depthImage:{value:depth},image:{value:target.texture},mask:{value:mask.texture}}
 function quad(fragmentShader){
  const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false})
  const mesh=new T.Mesh(plane,m)
  mesh.frustumCulled=false
  return mesh
 }
 const occlude=quad(occlusion),resolve=quad(finish)
 const desired=new T.Vector2()
 return function draw(scene,camera){
  renderer.getDrawingBufferSize(desired)
  if(!desired.equals(size)){
   size.copy(desired)
   target.setSize(size.x,size.y)
   mask.setSize(Math.ceil(size.x/2),Math.ceil(size.y/2))
  }
  tanHalf.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(mask)
  renderer.render(occlude,ortho)
  renderer.setRenderTarget(null)
  renderer.render(resolve,ortho)
 }
}
