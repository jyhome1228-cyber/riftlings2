import * as T from 'three'

// A single seamless, mipmapped slab sample for both rooms. R stores aggregate,
// GB the fine relief, A slower-varying polish and moisture. Coarse scales are
// periodic, so individual tiles can wrap without a seam across the joints.
function limestone(){
 const n=256,mask=n-1,count=n*n,data=new Uint8Array(4*count)
 let seed=23861
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const grain=Float32Array.from({length:count},random)
 const noise=(x,y,step)=>{
  const u=x&-step,v=y&-step
  const i=(u+step)&mask,j=(v+step)&mask
  const a=(x-u)/step,b=(y-v)/step
  return ((1-a)*grain[u+v*n]+a*grain[i+v*n])*(1-b)+((1-a)*grain[u+j*n]+a*grain[i+j*n])*b
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const id=y*n+x,k=id*4,g=grain[id],h=noise(x,y,8)
  const cloud=noise(x,y,32),chip=g<.034?-52:g>.96?30:0
  data[k]=121+chip+46*g+23*h+41*cloud
  data[k+1]=128+19*(g-grain[(x+1&mask)+y*n])
  data[k+2]=128+19*(g-grain[x+(y+1&mask)*n])
  data[k+3]=255*(.45*noise(x,y,64)+.39*cloud+.16*h)
 }
 const texture=new T.DataTexture(data,n,n)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.generateMipmaps=true
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.anisotropy=4
 texture.needsUpdate=true
 return texture
}

function worldSpace(shader){
 const p='varying vec3 vRestPos;\n'
 shader.vertexShader=p+shader.vertexShader.replace('#include <project_vertex>',`
  vRestPos=(modelMatrix*vec4(transformed,1.)).xyz;
  #include <project_vertex>`)
 shader.fragmentShader=p+shader.fragmentShader
}

export function restroomFinishes(){
 const map=limestone()
 const tile=new T.MeshPhongMaterial({map,color:0xf0f3f2,specular:0x555d62,shininess:48})
 tile.customProgramCacheKey=()=>'restroom-porcelain'
 tile.onBeforeCompile=shader=>{
  worldSpace(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 W=vRestPos;
   float X=abs(W.x);
   bool ground=W.y<.028;
   vec3 U=abs(normalize(cross(dFdx(W),dFdy(W))).x)>.85?vec3(0.,0.,1.):vec3(1.,0.,0.);
   vec3 V=ground?vec3(0.,0.,1.):vec3(0.,1.,0.);
   vec2 m=vec2(dot(W,U),dot(W,V));
   vec2 pitch=ground?vec2(.48):vec2(.6,.3);
   vec2 cell=m/pitch;
   vec2 fromMid=fract(cell)-.5;
   vec2 edge=(.5-abs(fromMid))*pitch;
   vec2 aa=clamp(fwidth(m),vec2(.0003),vec2(.012));
   vec2 line=1.-smoothstep(vec2(.00095)-aa,.0023+aa,edge);
   float grout=max(line.x,line.y);
   vec4 grain=texture2D(map,m*vec2(.94,1.12));
   float variation=fract(dot(floor(cell),vec2(.721,.349)));
   float wetness=ground?smoothstep(.49,.67,grain.a)*smoothstep(-21.2,-18.6,W.z):0.;
   vec3 mineral=ground?vec3(.43,.505,.528):vec3(.91,.922,.872);
   if(!ground&&W.y<.90)mineral=vec3(.21,.34,.366);
   diffuseColor.rgb*=mineral*(.54+.66*grain.r+.069*variation)*(1.-.47*grout-.145*wetness);
  `).replace('#include <normal_fragment_maps>',`
   vec2 glaze=.135*sign(fromMid)*(1.-smoothstep(vec2(.0004),vec2(.005),edge));
   vec2 slope=(grain.gb-.502)*.25-glaze;
   normal=normalize(normal+mat3(viewMatrix)*(U*slope.x+V*slope.y));
   specularStrength=(.31+.68*wetness)*(1.-.87*grout);
  `).replace('#include <opaque_fragment>',`
   float side=min(abs(X-5.36),min(abs(X-3.),abs(X-6.72)));
   if(ground){
    float panel=smoothstep(.59,.8,abs(W.z+20.78));
    float shade=min(mix(.65,side,panel),min(-18.06-W.z,W.z+22.78));
    float base=length(vec2((X-6.23)*.78,W.z+20.78));
    outgoingLight*=.61+.39*smoothstep(.0,.49,min(shade,base-.12));
    if(X<5.34)outgoingLight*=.54+.46*smoothstep(.54,1.12,-W.z-18.);
    vec3 eye=W-cameraPosition;
    vec2 image=W.xz+eye.xz*(3.48/max(.22,-eye.y))+.9*slope;
    float track=1.-smoothstep(.024,.29,abs(image.y+20.47));
    float fixture=(1.-smoothstep(.12,.50,abs(abs(image.x)-4.5)))*(1.-smoothstep(1.1,1.57,abs(image.y+21.5)));
    outgoingLight+=vec3(.97,.923,.84)*(.038+.27*wetness)*(track+.79*fixture)*(1.-grout);
   }else{
    float end=min(W.y,3.57-W.y);
    outgoingLight*=.69+.31*smoothstep(.0,.63,end);
    float lamp=1.-smoothstep(.0,.93,length(vec2(W.y-2.29,W.z+18.15)));
    outgoingLight+=vec3(.105,.148,.164)*lamp;
   }
   #include <opaque_fragment>`)
 }
 // Approximate the static room seen in the mirrors by intersecting reflected
 // view rays with the opposite slats, side panels and luminaires. No render
 // target and no extra scene pass. Polish marks stay on the glass.
 const mirror=new T.MeshBasicMaterial({map})
 mirror.userData.planar='vanity'
 mirror.customProgramCacheKey=()=>'restroom-silver'
 mirror.onBeforeCompile=shader=>{
  worldSpace(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 W=vRestPos;
   vec3 ray=reflect(normalize(W-cameraPosition),vec3(0.,0.,-1.));
   vec2 rear=W.xy+ray.xy*(4.54/max(.11,-ray.z));
   float X=abs(rear.x);
   float panel=smoothstep(.0,.28,min(X-3.05,5.3-X));
   float rib=1.-smoothstep(.23,.5,abs(fract(X*11.11)-.5));
   vec3 room=mix(vec3(.23,.32,.345),vec3(.52,.398,.28)*(.82+.18*rib),panel);
   room=mix(vec3(.086,.113,.131),room,smoothstep(.29,.92,rear.y));
   float ceiling=smoothstep(3.43,3.62,rear.y);
   vec2 lamp=W.xz+ray.xz*((3.46-W.y)/max(.04,ray.y));
   float strip=1.-smoothstep(.015,.096,abs(lamp.y+20.47));
   room=mix(room,vec3(.608,.685,.742)+vec3(.64,.58,.51)*strip,ceiling);
   float streak=texture2D(map,vMapUv*vec2(2.22,.67)).r;
   float rim=max(abs(vMapUv.x-.5),abs(vMapUv.y-.5));
   diffuseColor.rgb=room*.77+vec3(.096,.129,.147)+.071*(streak-.6)+.20*smoothstep(.46,.51,rim);
  `)
 }
 const porcelain=new T.MeshPhongMaterial({color:0xf3f6ef,shininess:81,specular:0x939fa2})
 const quartz=new T.MeshPhongMaterial({color:0xe7dece,map,shininess:34,specular:0x5b6465})
 // Quartz shares geometry detail but uses a monochrome albedo, not the normal channels.
 quartz.customProgramCacheKey=()=>'restroom-quartz'
 quartz.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
    'diffuseColor.rgb*=.44+.68*texture2D(map,vMapUv*vec2(2.1,.7)).r;')
 }
 return {tile,mirror,porcelain,quartz}
}
