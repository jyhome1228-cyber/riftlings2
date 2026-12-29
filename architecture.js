import * as T from 'three'
import {brushedMetal} from './surfaces.js'

function clothTile(){
 // Two-by-two 500 mm planks: alternating tuft direction, cut pile and dark cut edges.
 const c=document.createElement('canvas'),n=512
 c.width=c.height=n
 const g=c.getContext('2d',{willReadFrequently:true}),data=g.createImageData(n,n),rgba=data.data
 let seed=9833
 function noise(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
 const runs=Array.from({length:512},()=>noise()-.5)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const flip=(x>>8)^(y>>8),i=(y*n+x)*4,u=flip?y:x,v=flip?x:y
  const a=(u&255),b=(v&255)
  const seam=Math.min(a,b,255-a,255-b)
  const tint=(seam<1?-13:seam<3?-5:0)+flip*4+18*runs[u]+11*runs[u>>2]+
     21*(noise()-.5)+4*Math.sin(u*1.57+.25*Math.sin(v*.15))+4*runs[(u>>4)*2+(v>>4)]
  rgba[i]=70+tint;rgba[i+1]=83+tint;rgba[i+2]=94+tint;rgba[i+3]=255
 }
 g.putImageData(data,0,0)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(14,16)
 return tex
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
  for(const z of [-4.8,-1.35,2.1,5.55]){
   spot(side*3.21,z,4.25,1.32,.34,.62)
   for(const x of [side*2.17,side*4.25]){
    spot(x+.65,z+.08,.55,.78,.079,.79)
    for(const j of [-1,1])spot(x+.94*j,z,.113,.881,.043,.95)
   }
  }
 }
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=4
 return tex
}
export function carpetFloor(){
 const map=clothTile(),ao=underlay()
 const mat=new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.00074,shininess:6,specular:0x0c0c0c})
 mat.onBeforeCompile=s=>{
  s.uniforms.underDesk={value:ao}
  s.fragmentShader='uniform sampler2D underDesk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 p=cameraPosition-vViewPosition * mat3(viewMatrix);
    float shadow=texture2D(underDesk,vec2(p.x/14.+.5,.5-p.z/16.)).r;
    float lane=1.-smoothstep(.885,.902,abs(p.x));
    float piping=1.-smoothstep(.007,.014,abs(abs(p.x)-.922));
    float nap=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
    outgoingLight*=mix(vec3(1.),vec3(.67,.77,.84),lane);
    outgoingLight+=vec3(.10,.103,.106)*piping;
    outgoingLight=(outgoingLight+nap*vec3(.029,.035,.04))*(.22+.78*shadow);
    #include <opaque_fragment>`)
 }
 return mat
}

function ceilingMaterial(){
 const cv=document.createElement('canvas')
 cv.width=cv.height=512
 const ctx=cv.getContext('2d')
 ctx.fillStyle='#dfdddd';ctx.fillRect(0,0,512,512)
 let seed=7
 const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 for(let i=0;i<18500;i++){
  ctx.fillStyle=i&1?'#45484e45':'#ffffff72'
  ctx.fillRect(512*random(),512*random(),1.1+random()*1.5,1.5)
 }
 for(let x=6;x<510;x+=8)for(let y=6;y<510;y+=8){
  ctx.fillStyle='#363b4059';ctx.fillRect(x,y,2.8,2.8)
 }
 const map=new T.CanvasTexture(cv)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(14,16)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.00083,specular:0x18191a})
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
   float ax=abs(p.x);
   float soffit=smoothstep(5.44,6.96,ax);
   float wash=1.-smoothstep(.0,.98,abs(ax-3.21));
   float down=1.-smoothstep(.08,.87,abs(mod(p.z+1.725+1.35,3.45)-1.725));
   float centre=1.-smoothstep(.3,1.8,ax);
   outgoingLight*=.79+.23*centre;
   outgoingLight+=vec3(.29,.32,.37)*wash*(.42+.58*down)+vec3(.41,.26,.13)*soffit;
   outgoingLight+=vec3(.32,.235,.166)*smoothstep(4.4,8.,p.z);
   #include <opaque_fragment>`)
 }
 return mat
}

export function architecture(box){
 const dark=0x202931,rail=0x46505a,trim=0xbebfbc
 const frosted=new T.MeshBasicMaterial({color:0xf1f8ff})
 const amber=new T.MeshBasicMaterial({color:0xffe4b7})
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
