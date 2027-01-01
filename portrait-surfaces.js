// One set of maps per finish, shared across the entire tower. The colour
// values are linear multipliers of the actor's own base tint. Upload all
// three directly as data, with no canvas conversion or retained height map.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
const {PI,sin,cos,floor,sqrt}=Math
const n=256,turn=2*PI/n
function map(bytes,size,s,t,name){
 const m=new DataTexture(bytes,size,size)
 m.name=name
 m.wrapS=m.wrapT=RepeatWrapping
 m.repeat.set(s,t)
 m.generateMipmaps=true
 m.anisotropy=4
 m.magFilter=LinearFilter
 m.minFilter=LinearMipmapLinearFilter
 m.needsUpdate=true
 return m
}
function finish(kind,s,t){
 let seed=4129
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const count=n*n
 const a=new Uint8ClampedArray(count*4),normal=new Uint8Array(count*4)
 const h=new Float32Array(count),rough=new Float32Array(count)
 const fibres=Float32Array.from({length:n},random)
 const wool=kind==='twill',hair=kind==='hair'
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,k=i*4,u=turn*x,v=turn*y,d=random()-.5
  if(wool){
   // Fine worsted wool. The diagonal passes over two warp yarns at a
   // time; only subtle dye variation survives the longer-distance mips.
   const warp=fibres[x]-.5,weft=fibres[(y+97)&255]-.5
   const slub=sin(5*u+sin(3*v))+cos(7*v+sin(3*u))
   const rib=sin(84*(u-v)+.58*slub+.44*(warp-weft))
   const thread=rib>0?warp:weft
   const pin=Math.max(0,cos(11*u+.04*sin(3*v)))**12
   const value=217+4*rib+16*thread+11*pin+15*d+2*slub
   a[k]=value-2*pin;a[k+1]=value;a[k+2]=value+3*pin
   h[i]=.048*rib+.032*slub+.062*thread+.032*pin+.076*d
   rough[i]=.895+.026*slub-.063*pin+.095*d-.015*rib
  }else if(hair){
   // Wavy underlayers and fine fibres use the same swept UVs. Keep
   // variation across groups of hairs at smaller mip levels as well.
   const sweep=u+.097*sin(v+.37*sin(4*u))+.042*cos(2*v+3*u)
   const f=sweep/turn,j=floor(f),p=f-j
   const strand=(1-p)*fibres[j&255]+p*fibres[(j+1)&255]-.5
   const lock=sin(8*sweep+.58*sin(2*v))+.53*cos(19*sweep+v)
   const shine=sin(82*sweep+.56*sin(3*v))+cos(49*sweep+v)*.46
   const value=150+109*strand+21*lock+14*shine+7*d
   a[k]=value+3;a[k+1]=value;a[k+2]=value-2
   h[i]=.29*strand+.151*lock+.079*shine+.037*d
   rough[i]=.846-.102*lock-.155*strand+.057*cos(v)-.044*shine
  }else{
   // Part of each pore is in shade, with a smoother, oilier rim. Keep
   // broad colour variation once the pore-scale normal map has mipmapped.
   const pore=Math.max(0,1-9.5*random())**2
   const vessel=sin(3*u+sin(2*v)+.4*cos(3*v))+cos(5*v+sin(4*u))
   const blood=.72*vessel+.55*sin(11*u-9*v+sin(7*u+2*v))
   const mottle=.64*sin(12*u+1.8*cos(6*v))+.51*cos(15*v+sin(8*u))
   const creases=sin(19*u+11*v+1.8*sin(3*u-2*v))*sin(25*v-7*u)
   const dot=9*d-19*pore+3.9*mottle
   a[k]=240+dot+4.25*blood;a[k+1]=238+dot-2.15*blood;a[k+2]=237+dot-3.62*blood
   h[i]=.067*d-.224*pore+.048*creases+.022*mottle
   rough[i]=.873+.097*d+.069*pore+.043*blood+.055*mottle-.074*vessel
  }
  a[k+3]=255
 }
 // Central differences wrap in both directions. Roughness uses only
 // one texel per 2x2 block and the standard green channel convention.
 const r=new Uint8ClampedArray(count)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,k=i*4
  const dx=h[y*n+((x-1)&255)]-h[y*n+((x+1)&255)]
  const dy=h[(i-n)&65535]-h[(i+n)&65535]
  const scale=127.5/sqrt(1+dx*dx+dy*dy)
  normal[k]=Math.round(127.5+dx*scale)
  normal[k+1]=Math.round(127.5+dy*scale)
  normal[k+2]=Math.round(127.5+scale)
  normal[k+3]=255
  if(!(x&1)&&!(y&1)){
   const p=y*n+2*x
   r[p+1]=63.75*(rough[i]+rough[i+1]+rough[i+n]+rough[i+n+1])
   r[p+3]=255
  }
 }
 return {
  map:map(new Uint8Array(a.buffer),n,s,t,kind+' tint'),
  normalMap:map(normal,n,s,t,kind+' normal'),
  roughnessMap:map(new Uint8Array(r.buffer),128,s,t,kind+' roughness')
 }
}
export const weave=finish('twill',3,2)
export const dermis=finish('skin',1,1)
export const strands=finish('hair',3,1)
