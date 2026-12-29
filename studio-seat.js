import {BoxGeometry,Vector3} from 'three'

// Put two rings around the welt and retain vertices across the broad faces.
// A bevel-only box leaves the middle of the seat completely flat.
export function upholsteredFoam(back=false){
 const [w,h,d,r,sx,sy,sz]=back
  ?[.49,.586,.067,.031,8,10,2]
  :[.504,.088,.49,.039,6,2,6]
 const g=new BoxGeometry(1,1,1,sx,sy,sz),{position,normal}=g.attributes
 const axis=(t,a,n)=>{
  if(n===2)return t*2*a
  const k=(.5-Math.abs(t))*n
  return Math.sign(t)*(k<2?a-k*r/2:(a-r)*(n-2*k)/(n-4))
 }
 const min=new Vector3(r-w/2,r-h/2,r-d/2),max=min.clone().negate()
 const surface=new Vector3(),centre=new Vector3(),edge=new Vector3()
 for(let i=0;i<position.count;i++){
  surface.set(axis(position.getX(i),w/2,sx),axis(position.getY(i),h/2,sy),axis(position.getZ(i),d/2,sz))
  centre.copy(surface).clamp(min,max)
  edge.subVectors(surface,centre).normalize()
  surface.copy(centre).addScaledVector(edge,r)
  const {x,y,z}=surface
  const core=1-(x/(w/2))**2
  if(back){
   const lumbar=core*Math.exp(-((y+.128)**2)/.008)
   surface.x*=.945+.21*y-.045*lumbar
   surface.z+=.132*y-.89*x*x-.017*lumbar*(.5-z/d)
   // Side bolsters soften toward the shoulders.
   surface.z-=.01*(1-core)*Math.cos(y*6)
  }else{
   // A shallow bowl and a rolled front edge under the thighs.
   surface.y-=.012*core*(1-(z/(d/2))**2)*(.5+y/h)
   surface.y-=.009*Math.max(0,-z/(d/2))**4
  }
  position.setXYZ(i,surface.x,surface.y,surface.z)
 }
 // Join the normals along the UV islands. Keep the islands themselves
 // separate so the threads follow the sides of the cushion.
 g.computeVertexNormals()
 const sums=new Map(),adjacent=[]
 for(let i=0;i<position.count;i++){
  const p=surface.fromBufferAttribute(position,i)
  const key=[p.x,p.y,p.z].map(v=>Math.round(v*1e5)).join('/')
  let n=sums.get(key)
  if(!n){n=new Vector3();sums.set(key,n)}
  adjacent.push(n.add(edge.fromBufferAttribute(normal,i)))
 }
 for(const n of sums.values())n.normalize()
 adjacent.forEach((n,i)=>normal.setXYZ(i,n.x,n.y,n.z))
 return g
}
