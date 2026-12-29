import * as T from 'three'
const {sin,cos,PI,exp,abs,pow}=Math
function surface(kind){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d'),data=g.createImageData(256,256)
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 const n=kind==='wool'?205+15*sin((x+y)*PI/2)+15*cos(y*PI)+15*Math.random():kind==='hair'?176+39*sin(.6*x+2*sin(y*.05))+38*Math.random():225+28*Math.random()+2*sin(.3*x)
 data.data.set([n,n,n,255],(y*256+x)*4)
 }
 g.putImageData(data,0,0)
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
let grain=surface('skin'),wool=surface('wool'),hairMap=surface('hair')
wool.repeat.set(5,2)
export function fabric(color){return new T.MeshStandardMaterial({color,map:wool,bumpMap:wool,bumpScale:.00055,roughness:.81,side:T.DoubleSide})}
export function skinMat(color){return new T.MeshStandardMaterial({color,map:grain,bumpMap:grain,bumpScale:.0002,roughness:.63})}
function path(parent,mat,points,w){
 const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),10,w,5),mat)
 parent.add(m);return m
}
export function portrait(head,i,skin,hair){
 const dark=new T.MeshStandardMaterial({color:hair}),strands=new T.MeshStandardMaterial({color:new T.Color(hair).multiplyScalar(2.1),map:hairMap,roughness:.49})
 const lid=new T.MeshStandardMaterial({color:0x945445}),lip=new T.MeshStandardMaterial({color:0xaf6052})
 const w=1+.045*sin(4*i),shape=[[.025,.012,.025,.067],[.036,.041,.054,.049],[.053,.056,.071,.033],[.083,.075,.089,.011],[.11,.08,.099,.001],[.14,.083,.107,-.008],[.165,.084,.111,-.012],[.193,.085,.108,-.012],[.216,.081,.1,-.013],[.245,.069,.082,-.015],[.264,.045,.053,-.015],[.274,.002,.002,-.015]]
 let pts=[],uv=[],idx=[]
 const gauss=(x,y,a,b)=>exp(-((x/a)**2+(y/b)**2))
 for(let t=0;t<=70;t++){
 const y=.025+.249*t/70,k=Math.max(1,shape.findIndex(q=>q[0]>=y)),a=shape[k-1],b=shape[k],r=(y-a[0])/(b[0]-a[0]),lerp=j=>a[j]+r*(b[j]-a[j])
 for(let j=0;j<=72;j++){
 let theta=2*PI*(j/72-.5),x=w*lerp(1)*sin(theta),z=lerp(3)+lerp(2)*cos(theta)
 if(cos(theta)>0){
 const d=abs(x)
 z+=.012*gauss(d-.05,y-.121,.023,.027)-.003*gauss(d-.033,y-.147,.017,.01)+.008*gauss(d-.033,y-.163,.026,.01)+.012*gauss(d,y-.083,.034,.022)+.014*gauss(d,y-.136,.01,.033)+.025*gauss(d,y-.113,.012,.011)+.012*gauss(d-.012,y-.11,.009,.009)
 }
 pts.push(x,y,z);uv.push(j/72,t/70)
 const n=t*73+j;if(t&&j)idx.push(n-74,n-73,n,n-74,n,n-1)
 }}
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
 head.add(new T.Mesh(geo,skin))
 const oval=(parent,mat,x,y,z,a,b,c)=>{const m=new T.Mesh(new T.SphereGeometry(1,16,10),mat);m.scale.set(a,b,c);m.position.set(x,y,z);parent.add(m);return m}
 const eyes=[],brows=[]
 const black=new T.MeshStandardMaterial({color:0x261616}),white=new T.MeshStandardMaterial({color:0xe3dbce})
 for(let s of [-1,1]){
 const eye=new T.Group;head.add(eye);eyes.push(eye);eye.position.set(s*.032,.146,.089);eye.rotation.y=s*.26
 oval(eye,white,0,0,0,.015,.0055,.005)
 oval(eye,black,0,0,.004,.0053,.0053,.002)
 oval(eye,white,.0015,.002,.006,.001,.001,.0006)
 path(eye,dark,[[-.016,0,0],[0,.005,.005],[.016,0,0]],.0011)
 path(eye,lid,[[-.014,0,0],[0,-.005,.004],[.014,0,0]],.0008)
 const brow=new T.Group;head.add(brow);brows.push(brow);brow.position.set(s*.032,.165,.1)
 path(brow,dark,[[-s*.019,-.001,.005],[0,.002,.001],[s*.014,.003,-.008],[s*.025,-.001,-.019]],.003)
 oval(head,skin,s*.082,.13,-.003,.013,.026,.016)
 oval(head,lid,s*.09,.131,.002,.005,.016,.009)
 oval(head,skin,s*.088,.127,.009,.005,.01,.005)
 oval(head,black,s*.009,.106,.12,.0037,.0017,.003)
 }
 const mouth=new T.Group;head.add(mouth);mouth.position.set(0,.08,.11)
 oval(mouth,black,0,0,0,.022,.003,.003)
 path(mouth,lip,[[-.024,0,-.009],[-.007,.003,.001],[0,.002,.001],[.007,.003,.001],[.024,0,-.009]],.0022)
 path(mouth,lip,[[-.022,0,-.008],[0,-.003,.001],[.022,0,-.008]],.0024)
 oval(head,dark,0,.243,.024,.085,.047,.071)
 oval(head,dark,0,.205,-.033,.093,.083,.104)
 oval(head,dark,0,.177,-.066,.082,.084,.067)
 for(let s of [-1,1])oval(head,dark,s*.076,.186,-.017,.014,.045,.067)

 for(let k=0;k<85;k++){
 const t=k/84,sign=i%2?1:-1,x=sign*(t-.5)*.156,h=.208+.025*sin(t*5+i*.64)+.005*cos(k*.84)
 path(head,k%4?dark:strands,[[x,h+.003*sin(k),.097-.048*(2*t-1)**2],[x-.012*sign,.245+.021*sin(t*PI),.081-.029*(2*t-1)**2],[x*.76,.288-.031*(2*t-1)**2,-.016],[x*.77,.237,-.115+.035*(2*t-1)**2]],.0028+.0017*cos(k)**2)

 }
 if(i===3||i===6)oval(head,dark,0,.115,-.095,.09,.136,.052)
 if(i%2)for(const s of [-1,1]){
 const m=new T.Mesh(new T.TorusGeometry(.026,.0017,6,32),dark);m.scale.y=.78;m.position.set(s*.034,.145,.111);head.add(m)
 path(head,dark,[[0,.147,.113],[s*.009,.147,.112]],.0018)
 path(head,dark,[[s*.06,.15,.112],[s*.08,.15,.066],[s*.088,.15,0]],.0017)
 }
 return (time,power,reaction,talk)=>{
 const shut=Math.max(reaction,Math.max(0,cos(time*1.7+i)-.994)*166)
 eyes.forEach((eye,j)=>{eye.scale.y=Math.max(.06,1-shut-.31*power);brows[j].rotation.z=(j?1:-1)*(.06+.31*power-.32*reaction);brows[j].position.y=.165-.005*power+.003*reaction})
 mouth.scale.y=1+reaction*2.6+power*.48+(talk?.64*(1+sin(time*18)):0);mouth.scale.x=1-.21*reaction
 }
}
