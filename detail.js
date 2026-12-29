import * as T from 'three'
// Cross sections are measured in metres from each joint.
export function form(parent,color,rings){
 const pts=[],idx=[],n=28
 for(let i=0;i<rings.length;i++){
 let [y,w,d,z=0]=rings[i]
 for(let j=0;j<n;j++){
 let a=2*Math.PI*j/n,k=i*n+j,l=i*n+(j+1)%n
 pts.push(Math.sin(a)*w,y,z+Math.cos(a)*d)
 if(i)idx.push(k-n,l-n,k,k,l-n,l)
 }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.78,side:T.DoubleSide}))
 parent.add(m);return m
}
