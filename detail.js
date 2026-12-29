import * as T from 'three'
const {sin,cos,abs,exp}=Math
const turn=2*Math.PI
const bell=(x,w)=>exp(-(x*x)/(w*w))

function surface(parent,material,cols,rows,point,loop=false){
 const stride=cols+1,count=stride*rows
 const xyz=new Float32Array(count*3),uv=new Float32Array(count*2)
 const index=new (count<65536?Uint16Array:Uint32Array)(6*cols*(rows-1))
 let offset=0
 for(let r=0;r<rows;r++)for(let c=0;c<=cols;c++){
  const [x,y,z,u,v]=point(r,c/cols)
  const i=r*stride+c
  xyz[i*3]=x;xyz[i*3+1]=y;xyz[i*3+2]=z;uv[2*i]=u;uv[2*i+1]=v
  if(r&&c){
   index[offset++]=i-stride-1;index[offset++]=i-stride;index[offset++]=i
   index[offset++]=i-stride-1;index[offset++]=i;index[offset++]=i-1
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 geo.setIndex(new T.BufferAttribute(index,1));geo.computeVertexNormals()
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
export function form(parent,material,rings,cols=18,seam){
 return surface(parent,material,cols,rings.length,(r,t)=>{
  const [y,w,d,z=0,x=0,drape=0]=rings[r],a=turn*(t-.5)
  const pleat=drape*(Math.sin(3*a+r*.8)+.55*Math.cos(6*a+r*.71))
  const side=Math.sin(a),front=Math.cos(a)
  let fold=0,press=0
  if(seam)[fold,press]=seam(y,side,front)
  return [x+(w+pleat+fold)*side,y+2*drape*Math.sin(a+.61*r),z+(d+pleat+fold+press)*front,t*(w+d)*Math.PI,y*1.64]
 },true)
}
// Cut a notched lapel, collar, lining or pocket to the actual chest surface.
export function panel(parent,material,rows,depth){
 return surface(parent,material,8,rows.length,(r,t)=>{
  const [y,a,b,lift=0,fold=0]=rows[r],x=a+(b-a)*t
  return [x,y,depth(x,y)+lift+Math.sin(t*Math.PI)*fold,x*1.64,y*1.64]
 })
}

// Conceal the joint inside its adjoining section, keeping the sleeve cap
// and trouser knee softly rounded through the full range of poses.
const profiles={
 arm:[[-.22,.001],[-.179,.33],[-.092,.46],[0,.515],[.089,.522],[.25,.489],[.4,.475],[.59,.456],[.717,.423],[.79,.45],[.84,.429],[.89,.46],[.946,.428],[1,.415],[1.11,.31],[1.17,.035]],
 elbow:[[-.204,.001],[-.15,.375],[-.05,.515],[.043,.549],[.113,.519],[.16,.534],[.22,.51],[.31,.53],[.49,.511],[.67,.482],[.83,.474],[.964,.473],[.978,.483],[1,.479],[1,.045]],
 thigh:[[-.146,.001],[-.064,.41],[0,.507],[.094,.52],[.209,.545],[.318,.52],[.47,.501],[.61,.479],[.74,.465],[.823,.45],[.897,.43],[.964,.429],[1,.414],[1.134,.295],[1.177,.032]],
 knee:[[-.147,.001],[-.084,.455],[.02,.558],[.077,.543],[.116,.565],[.178,.525],[.275,.547],[.41,.525],[.623,.496],[.72,.481],[.765,.487],[.81,.472],[.863,.491],[.91,.482],[.936,.5],[.961,.503],[.961,.043]]
}
export function tailoredLimb(node,material,length,width,side,kind){
 const lower=kind==='elbow'||kind==='knee',leg=kind==='thigh'||kind==='knee'
 const rows=profiles[kind].map(([t,r])=>[-t*length,r*width,t]).reverse()
 return surface(node,material,16,rows.length,(i,u)=>{
  const [y,r,t]=rows[i],a=turn*(u-.5)
  const c=cos(a),s=sin(a),near=bell(t-(lower?.135:.87),.142)
  const breadth=leg?.945:1
  const wrinkle=near*(.0031*sin(35*t+s*4+side)+.0022*cos(50*t-c*3))
  const pressed=leg?.006*Math.pow(abs(c),18)*Math.max(0,1-near):0
  const bow=kind==='knee'?-.014*bell(t-.33,.22):kind==='thigh'?.009*bell(t-.42,.24):0
  const crease=kind==='knee'?.004*bell(t-.826,.078)*sin(56*t+3*s):0
  return [(r+wrinkle)*s*breadth,y+near*.012*(s*side+.3*c),c*(r+pressed+wrinkle+crease)+bow,u,y*2]
 },true)
}
