import * as T from 'three'
import {microfacet,texturedFinish,stampGrain} from './surface-relief.js'
import {brushedMetal} from './surfaces.js'
import {deskShadows} from './daylight.js'

function clothTile(){
 // Two-by-two 500 mm planks: alternating tuft direction, cut pile and dark cut edges.
 const c=document.createElement('canvas'),n=512
 c.width=c.height=n
 const g=c.getContext('2d',{willReadFrequently:true}),data=g.createImageData(n,n),rgba=data.data
 let seed=9833
 function noise(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
 const runs=Array.from({length:512},()=>noise()-.5)
 // Coarse yarn bundles interrupt the finer tuft lines. A low frequency
 // layer keeps some relief visible after mip sampling at shoulder height.
 const yarn=Array.from({length:64*32},()=>noise()-.5)
 // sin(a+b) is separable. Compute yarn orientation and warp once per
 // strand rather than invoking two sine functions for every texel.
 const su=new Float64Array(n),cu=new Float64Array(n)
 const sv=new Float64Array(n),cv=new Float64Array(n)
 for(let i=0;i<n;i++){
  const phase=.67*Math.sin(i*.15)
  su[i]=Math.sin(i*1.57);cu[i]=Math.cos(i*1.57)
  sv[i]=Math.sin(phase);cv[i]=Math.cos(phase)
 }
 let state=seed
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const flip=(x>>8)^(y>>8),i=(y*n+x)*4,u=flip?y:x,v=flip?x:y
  const a=(u&255),b=(v&255)
  const seam=Math.min(a,b,255-a,255-b)
  const trim=seam===0?-20:seam<3?-6:seam<5?3:0
  const tuft=yarn[(u>>3)+(v>>4)*64]
  const fleck=(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296
  const tint=trim+flip*5+17*runs[u]+14*runs[u>>2]+12*tuft+
     20*(fleck-.5)+(fleck>.985?22:0)+5*(su[u]*cv[v]+cu[u]*sv[v])+
     6*runs[(u>>4)*2+(v>>4)]
  rgba[i]=79+tint;rgba[i+1]=90+tint;rgba[i+2]=99+tint;rgba[i+3]=255
 }
 g.putImageData(data,0,0)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(14,16)
 const detail=microfacet(rgba,n,n,14,16,1.52,.819,.175)
 return {map:tex,detail}
}

// A planar occlusion map for permanent furniture. Movable seats & props
// deliberately do not leave footprints in this map.
function underlay(){
 const c=document.createElement('canvas'),scale=64
 c.width=14*scale;c.height=16*scale
 const g=c.getContext('2d',{willReadFrequently:true})
 g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
 function spot(x,z,w,d,blur,density){
  g.filter='blur('+blur*scale+'px)'
  g.fillStyle='rgba(0,0,0,'+density+')'
  g.fillRect((7+x-w*.5)*scale,(8+z-d*.5)*scale,w*scale,d*scale)
 }
 for(const side of [-1,1]){
  spot(7*side,0,.74,16,.34,.9)
  spot(6.65*side,0,.83,8.12,.16,.9)
  spot(0,8*side,14,.32,.14,.76)
  // Recesses below the skirting, window ledge, cabinets and base rails.
  spot(side*6.957,0,.175,16,.064,.95)
  spot(side*3.89,-7.32,.94,.82,.084,.84)
  spot(0,7.935*side,14,.105,.037,.86)
 }
 // Preserve the red occlusion channel while storing traffic in green.
 // Feather the busy route in from the exit, across each row of desks and
 // around the swivel bases. No extra textures or projected decal draws.
 g.filter='none'
 g.globalCompositeOperation='multiply'
 function traffic(x,z,w,d,amount){
  g.save()
  g.translate((7+x)*scale,(8+z)*scale)
  g.scale(w*scale,d*scale)
  const fade=g.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,'rgba(255,0,255,'+amount+')')
  fade.addColorStop(.36,'rgba(255,0,255,'+(amount*.7)+')')
  fade.addColorStop(1,'rgba(255,0,255,0)')
  g.fillStyle=fade;g.fillRect(-1,-1,2,2)
  g.restore()
 }
 traffic(.06,-4.7,.86,7.8,.86)
 traffic(-.04,2.3,.75,6,.59)
 for(const z of [-4.8,-1.35,2.1,5.55]){
  traffic(0,z+1.55,5.7,.86,.64)
  for(const x of [-4.25,-2.17,2.17,4.25])traffic(x,z+1.09,.69,.73,.55)
 }
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=8
 return tex
}
export function carpetFloor(stations=[]){
 const {map,detail}=clothTile(),ao=underlay(),desks=deskShadows(stations)
 const mat=texturedFinish({map},detail,s=>{
  s.uniforms.underDesk={value:ao}
  s.uniforms.deskHeights={value:desks.value}
  s.fragmentShader='uniform sampler2D underDesk; uniform mat4 deskHeights;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    vec3 p=cameraPosition-vViewPosition * mat3(viewMatrix);
    vec2 floorMask=texture2D(underDesk,vec2(p.x/14.+.5,.5-p.z/16.)).rg;
    float wear=max(0.,floorMask.r-floorMask.g);
    roughnessFactor-=.123*wear;
   `).replace('#include <opaque_fragment>',`
    // Tuft direction follows the alternating half-metre carpet tiles.
    float direction=mod(dot(floor(2.*p.xz),vec2(1.)),2.);
    vec3 eye=normalize(cameraPosition-p);
    float sheen=mix(eye.x*eye.x,eye.z*eye.z,direction);
    float lane=1.-smoothstep(.885,.902,abs(p.x));
    float piping=1.-smoothstep(.007,.014,abs(abs(p.x)-.922));
    float nap=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
    outgoingLight*=.975+.064*sheen;
    outgoingLight+=wear*vec3(.009,.009,.007);
    outgoingLight*=mix(vec3(1.),vec3(.67,.77,.84),lane);
    outgoingLight+=vec3(.10,.103,.106)*piping;
    nap*=(.71+.73*sheen)*(1.-.31*wear);
    // Evaluate just the current cell. The overhang contracts as the
    // frame buckles. The split slab leaves a low, wider contact patch.
    float outerBay=step(3.21,abs(p.x));
    int bay=int(p.x<0.?1.-outerBay:2.+outerBay);
    int row=int(clamp(floor((p.z+6.525)/3.45),0.,3.));
    float standing=deskHeights[bay][row];
    float contact=0.;
    if(standing>=0.){
     vec2 q=p.xz-vec2((p.x<0.?-1.:1.)*mix(2.17,4.25,outerBay),3.45*float(row)-4.8);
     float shade=1.-smoothstep(.17,1.03,abs(q.y));
     vec2 leg=abs(vec2(abs(q.x)-.94,q.y));
     float foot=(1.-smoothstep(.012,.104,leg.x))*(1.-smoothstep(.37,.53,leg.y));
     vec2 base=abs(q-vec2(.65,.08))-vec2(.217,.325);
     float pedestal=1.-smoothstep(-.04,.14,max(base.x,base.y));
     float slab=1.-smoothstep(.34,.75,abs(q.y));
     contact=mix(.53*slab,.33*shade+.45*foot+.36*pedestal,standing);
     contact*=1.-smoothstep(.96,1.045,abs(q.x));
    }
    outgoingLight=(outgoingLight+nap*vec3(.033,.041,.048))*(.31+.69*floorMask.r)*(1.-contact);
    #include <opaque_fragment>`)
 })
 mat.onBeforeRender=desks.update
 return mat
}

function ceilingMaterial(){
 const cv=document.createElement('canvas')
 cv.width=cv.height=512
 const ctx=cv.getContext('2d',{willReadFrequently:true})
 ctx.fillStyle='#dfdddd';ctx.fillRect(0,0,512,512)
 let seed=7
 const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 stampGrain(ctx,512,128,(g,n)=>{
  for(let i=0;i<1156;i++){
   g.fillStyle=i&1?'#45484e45':'#ffffff72'
   g.fillRect(n*random(),n*random(),1.1+random()*1.5,1.5)
  }
 })
 for(let x=6;x<510;x+=8)for(let y=6;y<510;y+=8){
  ctx.fillStyle='#fff9';ctx.fillRect(x+.6,y+.8,2.9,2.9)
  ctx.fillStyle='#363b4063';ctx.fillRect(x,y,2.8,2.8)
 }
 // Rolled acoustic-board edges read as bevels beside the metal T bars.
 for(let i=0;i<4;i++){
  ctx.fillStyle='#38475460';ctx.fillRect(0,0,512,4)
  ctx.fillStyle='#43526027';ctx.fillRect(0,4,512,4)
  ctx.fillStyle='#ffffff94';ctx.fillRect(0,8,512,1.7)
  ctx.translate(512,0);ctx.rotate(Math.PI/2)
 }
 const map=new T.CanvasTexture(cv)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(14,16)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const detail=microfacet(ctx.getImageData(0,0,512,512).data,512,512,14,16,.47,.866,.29)
 return texturedFinish({map},detail,s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   float ax=abs(p.x);
   float soffit=smoothstep(5.44,6.96,ax);
   // A broad diffused return from each suspended fluorescent bank,
   // with a narrower core that falls off beyond the two end caps.
   float bank=abs(ax-3.21);
   float dz=abs(mod(p.z+1.725+1.35,3.45)-1.725);
   float wash=1.-smoothstep(.74,2.18,bank);
   float down=1.-smoothstep(.08,1.29,dz);
   float track=1.-smoothstep(.046,.15,abs(ax-.76));
   vec2 grille=abs(vec2(ax-1.33,mod(p.z+1.59,3.18)-1.59));
   float recess=1.-smoothstep(0.,.12,max(grille.x-.26,grille.y-.17));
   float centre=1.-smoothstep(.3,1.8,ax);
   outgoingLight*=.79+.23*centre;
   outgoingLight*=1.-.27*track-.39*recess;
   outgoingLight+=vec3(.23,.26,.29)*wash*(.09+.91*down*down)+vec3(.41,.26,.13)*soffit;
   outgoingLight+=vec3(.32,.235,.166)*smoothstep(4.4,8.,p.z);
   #include <opaque_fragment>`)
 })
}

// Single unlit batch for the lamp covers. The recessed ridges cast a
// narrow rim shadow while the middle of the diffuser stays luminous.
function diffuser(){
 const c=document.createElement('canvas')
 c.width=512;c.height=32
 const g=c.getContext('2d'),pixels=g.createImageData(512,32)
 for(let y=0;y<32;y++)for(let x=0;x<512;x++){
  const i=(y*512+x)*4
  const edge=Math.min(y,31-y,x,511-x)
  const bevel=edge<1?54:edge<2?23:edge<3?10:0
  const tube=6*Math.cos((y-8)*Math.PI/8)+3*Math.sin(x*Math.PI/2)
  const cover=(x&127)<2?22:0
  const v=tube-bevel-cover
  pixels.data[i]=247+v;pixels.data[i+1]=253+v;pixels.data[i+2]=260+v;pixels.data[i+3]=255
 }
 g.putImageData(pixels,0,0)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 // Values above diffuse white keep the luminaire cores separate from paper.
 return new T.MeshBasicMaterial({map,color:new T.Color(1.74,1.79,1.82)})
}
export function architecture(box){
 const dark=0x202931,rail=0x46505a,trim=0xbebfbc
 const frosted=diffuser()
 const amber=new T.MeshBasicMaterial({color:new T.Color(0xffe4b7).multiplyScalar(1.49)})
 const steel=brushedMetal(0x8d9395)
 const cylinder=new T.CylinderGeometry(.5,.5,1,12)
 const ceiling=ceilingMaterial()
 box(ceiling,0,3.63,0,14,.12,16)
 const seam=new T.MeshLambertMaterial({color:0x909698})
 for(let j=-6;j<=6;j++)box(seam,j,3.566,0,.009,.01,16)
 for(let j=-7;j<=7;j++)box(seam,0,3.566,j,14,.01,.009)

 // Deep side coves, dark reveals and wall washers above the pin-up areas.
 for(const dir of [-1,1]){
  const u=x=>dir*x
  box(rail,u(6.12),3.51,0,1.46,.111,15.92)
  box(trim,u(6.13),3.413,0,1.35,.134,15.86)
  box(amber,u(6.858),3.424,0,.047,.029,15.82)
  box(dark,u(5.584),3.342,0,.079,.017,15.74)
  box(steel,u(5.476),3.369,0,.031,.061,15.84)
  for(let j=-3;j<=3;j++){
   const z=j*2.02
   box(dark,u(6.421),3.328,z,.143,.043,.143,cylinder)
   box(amber,u(6.421),3.301,z,.098,.014,.098,cylinder)
  }
  box(dark,u(.76),3.53,0,.11,.076,15.9)
  for(let j=-2;j<=2;j++){
   const z=j*3.18
   box(rail,u(.76),3.446,z,.126,.102,.126,cylinder)
   box(frosted,u(.76),3.387,z,.094,.023,.094,cylinder)
   box(rail,u(1.33),3.55,z,.559,.045,.379)
   for(let k=-5;k<=5;k++)box(trim,u(1.33),3.517,z+k*.032,.54,.026,.017)
  }
  // Long softboxes, with separate suspension wires, endplates and central louvre.
  for(let j=0;j<4;j++){
   const z=-4.8+3.45*j
   for(const k of [-1,1]){
    const x=u(3.21+k*1.46)
    box(rail,x,3.337,z,.011,.456,.011,cylinder)
    box(steel,x,3.54,z,.064,.053,.064,cylinder)
   }
   box(dark,u(3.21),3.103,z,3.83,.105,.392)
   box(rail,u(3.21),3.139,z,3.84,.019,.401)
   for(const k of [-1,1]){
    box(frosted,u(3.21),3.046,z+k*.091,3.72,.018,.149)
    box(steel,u(3.21+1.902*k),3.094,z,.03,.095,.389)
   }
  }
 }
 // Recessed glazing, overlapping seals and separate tilting blind banks.
 box(0x63717a,0,.334,7.962,13.99,.67,.095)
 box(dark,0,.666,7.898,13.99,.05,.157)
 box(steel,0,.707,7.895,13.99,.032,.18)
 for(let i=0;i<=10;i++){
  const x=-7+1.4*i
  box(dark,x,2.104,7.951,.056,2.87,.085)
  box(steel,x,2.104,7.898,.046,2.87,.032)
 }
 for(let j=0;j<5;j++){
  const x=-5.6+j*2.8
  const count=[13,7,5,9,15][j]
  box(dark,x,3.49,7.817,2.79,.103,.152)
  for(let k=0;k<count;k++)box(trim,x,3.415-.058*k,7.806,2.767,.005,.082).rotation.x=-.33
  const y=3.403-.058*count
  box(steel,x,y,7.805,2.772,.028,.072)
  for(const side of [-1,1])box(rail,x+side*1.08,(3.45+y)/2,7.78,.005,3.45-y,.006)
 }
 return ceiling
}
