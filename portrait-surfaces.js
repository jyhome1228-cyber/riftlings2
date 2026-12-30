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
   // A diagonal twill with groups of differently dyed warp yarns.
   // Broad patches of nap remain visible after the fine pattern mips out.
   const slub=sin(5*u+sin(3*v))+cos(7*v+sin(3*u))
   const rib=sin(48*(u-v)+.43*slub)
   const pin=Math.max(0,cos(25*u+.08*sin(3*v)))**8
   const strand=fibres[x]-.5
   const value=216+9*rib+8*strand+10*pin+10*d+5*slub
   a[k]=value-2*pin;a[k+1]=value;a[k+2]=value+4*pin
   h[i]=.146*rib+.084*slub+.065*strand+.049*pin+.066*d
   rough[i]=.88+.056*slub-.04*pin+.078*d-.048*rib
  }else if(hair){
   // Part-directed strand clusters. Rougher roots break the continuous
   // highlight into locks without a second anisotropic specular pass.
   const sweep=u+.088*sin(v+.31*sin(4*u))+.019*cos(2*v+3*u)
   const f=sweep/turn,j=floor(f),p=f-j
   const strand=(1-p)*fibres[j&255]+p*fibres[(j+1)&255]-.5
   const lock=sin(12*sweep+.82*sin(2*v))+.43*cos(23*sweep+v)
   const shine=sin(79*sweep+.11*sin(3*v))
   const value=154+92*strand+26*lock+18*shine+13*d
   a[k]=value+3;a[k+1]=value;a[k+2]=value-2
   h[i]=.34*strand+.127*lock+.083*shine+.045*d
   rough[i]=.85-.075*lock-.126*strand+.069*cos(v)-.036*shine
  }else{
   // Shallow dermal grain and sparse pore depressions, with warmth
   // changing at a much greater wavelength than surface relief.
   const pore=Math.max(0,1-7.5*random())**2
   const blood=sin(4*u+sin(3*v))+cos(7*v+sin(5*u))+.57*sin(11*u-9*v)
   const mottle=.7*sin(12*u+1.8*cos(6*v))+.46*cos(15*v+sin(8*u))
   const creases=sin(19*u+11*v+1.8*sin(3*u-2*v))*sin(25*v-7*u)
   const value=236+12*d-24*pore+3.6*mottle
   a[k]=value+3.2*blood;a[k+1]=value-2.7*blood+1.4*mottle;a[k+2]=value-2.8*blood
   h[i]=.094*d-.315*pore+.046*creases+.025*mottle
   rough[i]=.831+.123*d+.093*pore+.043*blood+.039*mottle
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
