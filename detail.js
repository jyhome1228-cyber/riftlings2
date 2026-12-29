import * as T from 'three'
// Cross sections are measured in metres from each joint.
export function form(parent,color,rings){
 const pts=[],idx=[],uv=[],n=28
 for(let i=0;i<rings.length;i++){
 let [y,w,d,z=0]=rings[i]
 for(let j=0;j<n;j++){
 let a=2*Math.PI*j/n,k=i*n+j,l=i*n+(j+1)%n
 uv.push(j/n,y*2);pts.push(Math.sin(a)*w,y,z+Math.cos(a)*d)
 if(i)idx.push(k-n,l-n,k,k,l-n,l)
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));const m=new T.Mesh(g,color.isMaterial?color:new T.MeshStandardMaterial({color,roughness:.78,side:T.DoubleSide}))
 parent.add(m);return m
}
// A folded strip following the chest instead of a rigid rectangular lapel.
export function panel(parent,material,rows){
 const p=[],uv=[],idx=[]
 for(const [a,b] of rows){
 const n=p.length/3;p.push(...a,...b);uv.push(0,a[1],.24,b[1])
 if(n)idx.push(n-2,n-1,n,n,n-1,n+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 parent.add(new T.Mesh(g,material))
}
