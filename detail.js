import * as T from 'three'
const turn=2*Math.PI

function surface(parent,material,cols,rows,point,loop=false){
 const xyz=[],uv=[],index=[],stride=cols+1
 for(let r=0;r<rows;r++)for(let c=0;c<=cols;c++){
  const [x,y,z,u,v]=point(r,c/cols)
  xyz.push(x,y,z);uv.push(u,v)
  if(r&&c){
   const i=r*stride+c
   index.push(i-stride-1,i-stride,i,i-stride-1,i,i-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index);geo.computeVertexNormals()
 if(loop){
  // A UV seam at the back still needs a continuous lighting normal.
  const normals=geo.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
  for(let k=0;k<rows*stride;k+=stride){
   a.fromBufferAttribute(normals,k).add(b.fromBufferAttribute(normals,k+cols)).normalize()
   normals.setXYZ(k,a.x,a.y,a.z);normals.setXYZ(k+cols,a.x,a.y,a.z)
  }
 }
 const m=new T.Mesh(geo,material)
 parent.add(m);return m
}
// Circular sections, measured from the pivot of each bone in metres.
// Optional drape displaces a ring by several mm for alternating fabric folds.
export function form(parent,material,rings,cols=18){
 return surface(parent,material,cols,rings.length,(r,t)=>{
  const [y,w,d,z=0,x=0,drape=0]=rings[r],a=turn*(t-.5)
  const pleat=drape*(Math.sin(3*a+r*.8)+.55*Math.cos(6*a+r*.71))
  return [x+(w+pleat)*Math.sin(a),y+2*drape*Math.sin(a+.61*r),z+(d+pleat)*Math.cos(a),t*(w+d)*Math.PI,y*1.64]
 },true)
}
// Cut a notched lapel, collar, lining or pocket to the actual chest surface.
export function panel(parent,material,rows,depth){
 return surface(parent,material,8,rows.length,(r,t)=>{
  const [y,a,b,lift=0,fold=0]=rows[r],x=a+(b-a)*t
  return [x,y,depth(x,y)+lift+Math.sin(t*Math.PI)*fold,x*1.64,y*1.64]
 })
}
