// A local probe for the office. Model the window, blinds, ceiling strips,
// painted walls and oak bounce in linear radiance. Author all six faces and
// the roughness levels up front, without rendering six auxiliary cameras.
import {CubeTexture,DataTexture,DataUtils,HalfFloatType,LinearMipmapLinearFilter,LinearFilter,RGBAFormat} from 'three'

const {abs,sqrt,exp,min,max}=Math
const ramp=(a,b,x)=>{
 const f=max(0,min(1,(x-a)/(b-a)))
 return f*f*(3-2*f)
}
const faces=[[1,0,0,0,0,-1,0,-1,0],[-1,0,0,0,0,1,0,-1,0],
 [0,1,0,1,0,0,0,0,1],[0,-1,0,1,0,0,0,0,-1],
 [0,0,1,1,0,0,0,-1,0],[0,0,-1,-1,0,0,0,-1,0]]
function side(size,f,spread){
 const data=new Uint16Array(4*size*size)
 const blur=.015+.75*spread,wide=1/(1+4*blur)
 const half=DataUtils.toHalfFloat
 for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k+=4){
  const u=2*(i+.5)/size-1,v=2*(j+.5)/size-1
  const inv=1/sqrt(1+u*u+v*v)
  const x=(f[0]+u*f[3]+v*f[6])*inv
  const y=(f[1]+u*f[4]+v*f[7])*inv
  const z=(f[2]+u*f[5]+v*f[8])*inv
  const az=x/max(.04,z),el=y/max(.04,z)
  const sky=ramp(.48-blur,.55+blur,z)*(1-ramp(.19-blur,.22+blur,abs(el-.075)))
  const frame=1-.78*(1-ramp(.012,.022+blur,abs(az*4.8-Math.round(az*4.8))))*wide
  const window=sky*frame*wide
  const lamp=exp(-((abs(x)-.51)**2/(.002+.45*blur*blur)+(abs(z)-.39)**2/(.027+.48*blur*blur)))*max(0,y)*wide*wide
  const wall=.057+.076*y+.042*(1-abs(y))
  const floor=max(0,-y)
  const fill=.091*spread+.033*max(0,z)
  data[k]=half(wall+fill+floor*.127+window*1.83+lamp*4.75)
  data[k+1]=half(wall+fill+floor*.085+window*2.09+lamp*4.61)
  data[k+2]=half(wall+fill+floor*.059+window*2.45+lamp*4.38)
  data[k+3]=0x3c00
 }
 return new DataTexture(data,size,size,RGBAFormat,HalfFloatType)
}
export function officeProbe(){
 const levels=6
 const make=i=>faces.map(f=>side(64>>i,f,1-sqrt(max(0,1-i/(levels-1)))))
 const probe=new CubeTexture(make(0))
 // In three r188 uncompressed cube textures store level zero in image.
 // Shader LOD 5 is diffuse. The 1x1 tail completes the sampler.
 for(let i=1;i<=levels;i++)probe.mipmaps.push({width:64>>i,height:64>>i,image:make(i)})
 probe.isPMREMTexture=true
 probe.type=HalfFloatType
 probe.generateMipmaps=false;probe.magFilter=LinearFilter
 probe.minFilter=LinearMipmapLinearFilter
 probe.needsUpdate=true
 return probe
}
