import {BufferGeometry,BufferAttribute,DynamicDrawUsage,Mesh,MeshBasicMaterial,DoubleSide,
 DataTexture,LinearFilter,Vector3 as V} from 'three'

// One soft circular stamp for the bullet tip and muzzle bloom. Sampling
// just the centre column gives a soft-edged ribbon with no length falloff.
function stamp(){
 const n=32,bytes=new Uint8Array(n*n*4).fill(255)
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1
  bytes[i*4+3]=255*Math.max(0,1-x*x-y*y)**2
 }
 const map=new DataTexture(bytes,n,n)
 map.minFilter=map.magFilter=LinearFilter;map.needsUpdate=true
 return map
}

// One depth-tested draw for all active rounds. Positions come from the
// resolved shot, even where a wall or window shortens the trajectory.
export function bulletEffects(scene){
 const slots=12,quads=8*slots
 const shots=Array.from({length:slots},()=>({start:new V(),end:new V(),live:false}))
 const geo=new BufferGeometry(),indices=[]
 const attr=(name,n)=>{
  const a=new BufferAttribute(new Float32Array(quads*4*n),n).setUsage(DynamicDrawUsage)
  geo.setAttribute(name,a)
  return a
 }
 const pos=attr('position',3),uv=attr('uv',2),color=attr('color',4)
 for(let i=0;i<4*quads;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
 geo.setIndex(indices)
 const mat=new MeshBasicMaterial({map:stamp(),vertexColors:true,transparent:true,side:DoubleSide,
  depthWrite:false,toneMapped:false,fog:false})
 mat.forceSinglePass=true
 const mesh=new Mesh(geo,mat)
 mesh.name='Muzzle flashes and tracers'
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=8
 scene.add(mesh)
 let cursor=0,count=0,roll=0
 const eye=new V(),right=new V(),up=new V(),axis=new V(),normal=new V()
 const a=new V(),b=new V(),tail=new V(),tip=new V()
 function emit(start,end,rapid=false){
  const s=shots[cursor]
  cursor=(cursor+1)%slots
  s.start.copy(start);s.end.copy(end)
  s.rapid=rapid;s.live=true;s.born=null
  s.angle=roll=(roll+2.39996)%(2*Math.PI)
 }
 function quad(start,end,side,width,startWidth,r,g,blue,alpha,round=false){
  for(let i=0;i<4;i++){
   const first=i===0||i===3,v=first?start:end,w=(i<2?-1:1)*(first?startWidth:width)
   pos.setXYZ(count,v.x+w*side.x,v.y+w*side.y,v.z+w*side.z)
   uv.setXY(count,round?(first?0:1):.5,i<2?0:1)
   color.setXYZW(count,r,g,blue,alpha*(first&&!round?.32:1))
   count++
  }
 }
 function glow(center,rx,ry,angle,r,g,blue,alpha){
  const x=Math.cos(angle),y=Math.sin(angle)
  axis.copy(right).multiplyScalar(x).addScaledVector(up,y)
  normal.copy(up).multiplyScalar(x).addScaledVector(right,-y)
  a.copy(center).addScaledVector(axis,-rx)
  b.copy(center).addScaledVector(axis,rx)
  quad(a,b,normal,ry,ry,r,g,blue,alpha,true)
 }
 // First paint owns the start time. Several catch-up ticks in one display
 // frame cannot consume the whole flash before it becomes visible.
 function paint(camera,now,height,reduceMotion=false){
  count=0
  eye.setFromMatrixPosition(camera.matrixWorld)
  right.setFromMatrixColumn(camera.matrixWorld,0)
  up.setFromMatrixColumn(camera.matrixWorld,1)
  for(const s of shots){
   if(!s.live)continue
   s.born??=now
   const age=now-s.born
   if(age>=.135){s.live=false;continue}
   const {start,end,rapid,angle}=s
   const fade=Math.min(1,(.135-age)/.075)*(reduceMotion?.68:1)
   const advance=Math.min(1,.66+age*5.8)
   tip.lerpVectors(start,end,advance)
   tail.lerpVectors(start,end,Math.min(.94,age*6.2))
   axis.subVectors(end,start)
   normal.subVectors(eye,start).cross(axis)
   if(normal.lengthSq()<1e-8)normal.copy(up)
   else normal.normalize()
   // The luminous core stays legible at the far end of the street. The
   // narrower afterimage recedes from the gun as the hot tip advances.
   const px=2/(Math.max(1,height)*camera.projectionMatrix.elements[5])
   const width=Math.max(.012,Math.min(.083,px*tip.distanceTo(eye)*2.45))*(rapid?1:.75)
   const rear=Math.max(.005,Math.min(width,px*tail.distanceTo(eye)*1.5))
   quad(tail,tip,normal,width*3,rear*2.5,1.38,.20,.014,.47*fade)
   quad(tail,tip,normal,width*1.35,rear,2.23,.61,.055,.94*fade)
   quad(tail,tip,normal,width*.62,rear*.58,3.02,2.14,.84,fade)
   glow(tip,width*2.1,width*2.1,0,2.35,.81,.09,.7*fade)
   glow(tip,width,width,0,3,2.6,1.26,fade)
   if(!reduceMotion&&age<.062){
    const power=1-age/.062
    const radius=Math.min(.25,eye.distanceTo(start)*.09)*(rapid?1:.69)*(.6+.4*power)
    glow(start,radius,radius,0,1.64,.36,.015,.62*power)
    glow(start,radius*1.16,radius*.18,angle,2.57,.94,.14,power)
    glow(start,radius*.27,radius*.78,angle,3,2.11,.84,power)
   }
  }
  mesh.visible=count>0
  geo.setDrawRange(0,count/4*6)
  if(count)pos.needsUpdate=uv.needsUpdate=color.needsUpdate=true
 }
 return {emit,paint}
}
