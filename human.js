import * as T from 'three'
const {sin,cos,PI,exp,abs,pow,sqrt,max,min}=Math
const {smoothstep:ss,lerp,clamp}=T.MathUtils
const tau=2*PI,gauss=(x,y,a,b)=>exp(-((x/a)**2+(y/b)**2))
function noise(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}
function tile(n,draw){
 const canvas=document.createElement('canvas')
 canvas.width=n;canvas.height=n
 const g=canvas.getContext('2d')
 draw(g,n)
 const t=new T.CanvasTexture(canvas)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4
 return t
}
function weave(type){
 const r=noise(type+27716)
 return tile(256,(g,n)=>{
  const data=g.createImageData(n,n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   // Alternating warp / weft and a fine diagonal twill.
   const a=tau*x/n,b=tau*y/n
   const thread=sin(a*64)*sin(b*64)
   let k=type===0?239+15*r()-20*r()**11+2*sin(31*a+9*b):
    type===1?201+13*thread+12*sin((a+b)*32)+15*r()+4*sin(17*a)+5*sin(b*9)+3*cos(a+b*13):
    164+30*sin(114*a+4*sin(b*7))+22*sin(83*a+2*cos(3*b))+28*r()
   data.data.set([k,k,k,255],(y*n+x)*4)
  }
  g.putImageData(data,0,0)
 })
}
const grain=weave(0),wool=weave(1),hairMap=weave(2)
wool.repeat.set(3.35,2.8)
hairMap.repeat.set(4.1,1.65)
const textiles=new Map()
export function fabric(color){
 if(!textiles.has(color)){
  const mat=new T.MeshPhongMaterial({color,map:wool,bumpMap:wool,bumpScale:.00064,specular:0x17191d,shininess:11,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    outgoingLight+=edge*(diffuseColor.rgb*.29+vec3(.011,.013,.015));
    #include <opaque_fragment>
   `)
  }
  textiles.set(color,mat)
 }
 return textiles.get(color)
}
export function skinMat(color){
 return new T.MeshPhongMaterial({color,map:grain,bumpMap:grain,bumpScale:.00019,specular:0x201719,shininess:26})
}

// Polygon strips share indexed normals and UVs with the rest of the actor.
function grid(parent,mat,u,v,sample,paint=false){
 const pts=[],uv=[],idx=[],ink=[]
 for(let y=0;y<=v;y++)for(let x=0;x<=u;x++){
  const p=sample(x/u,y/v)
  pts.push(p[0],p[1],p[2])
  uv.push(x/u,y/v)
  if(paint)ink.push(p[3],p[4],p[5])
  const k=y*(u+1)+x
  if(x&&y)idx.push(k-u-2,k-u-1,k,k-u-2,k,k-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(paint)geo.setAttribute('color',new T.Float32BufferAttribute(ink,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,mat)
 parent.add(mesh);return mesh
}
function path(parent,mat,pts,r,steps=10){
 const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
 const geo=new T.TubeGeometry(curve,steps,r,5)
 parent.add(new T.Mesh(geo,mat))
}
const ball=new T.SphereGeometry(1,12,9)
function oval(parent,mat,x,y,z,w,h,d){
 const m=new T.Mesh(ball,mat)
 m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m)
 return m
}
const profiles=[
 [.025,.003,.013,.065],[.030,.023,.032,.056],[.037,.037,.042,.051],
 [.049,.052,.058,.039],[.064,.066,.076,.018],[.088,.073,.092,.005],
 [.113,.081,.098,.001],[.138,.082,.104,-.004],[.159,.081,.109,-.008],
 [.183,.085,.108,-.011],[.205,.083,.103,-.012],[.226,.078,.097,-.013],
 [.246,.068,.082,-.015],[.263,.047,.055,-.015],[.273,.024,.028,-.015],[.276,.001,.001,-.015]
]
function skull(y){
 let n=1
 while(n<profiles.length-1&&profiles[n][0]<y)n++
 const lo=profiles[n-1],hi=profiles[n],t=clamp((y-lo[0])/(hi[0]-lo[0]),0,1)
 const at=k=>lerp(lo[k],hi[k],t)
 return [at(1),at(2),at(3)]
}
const iris=tile(160,(g,n)=>{
 const r=noise(394)
 g.fillStyle='#dfd6cc';g.fillRect(0,0,n,n)
 g.translate(n*.5,n*.489);g.scale(.413,1)
 const grad=g.createRadialGradient(0,0,20,0,0,81)
 grad.addColorStop(0,'#0d0a09');grad.addColorStop(.52,'#36211b');grad.addColorStop(.91,'#4b3125');grad.addColorStop(1,'#1a100e')
 g.beginPath();g.arc(0,0,79,0,tau);g.fillStyle=grad;g.fill()
 for(let j=0;j<80;j++){
  const a=j*tau/80,b=34+32*r(),c=66+11*r()
  g.beginPath();g.moveTo(cos(a)*b,sin(a)*b);g.lineTo(cos(a)*c,sin(a)*c);g.strokeStyle='#9a67364e';g.lineWidth=2;g.stroke()
 }
 g.beginPath();g.arc(0,0,33,0,tau);g.fillStyle='#0e0c10';g.fill()
 g.beginPath();g.arc(-20,-26,10,0,tau);g.fillStyle='#eff6ff';g.fill()
 g.beginPath();g.arc(27,24,5,0,tau);g.fillStyle='#a5a7ac';g.fill()
})
iris.colorSpace=T.SRGBColorSpace
const eyeMat=new T.MeshPhongMaterial({map:iris,shininess:62,specular:0x42332c,side:T.DoubleSide})
const inner=new T.MeshLambertMaterial({color:0x441f1c,side:T.DoubleSide})
const shine=new T.MeshPhongMaterial({color:0x786a56,specular:0xefeada,shininess:42})
const frame=new T.MeshPhongMaterial({color:0x221e1a,specular:0x777266,shininess:42})
const hairShades=[0x251e1d,0x37312e,0x211c18,0x312323,0x302321,0x282321,0x432c25,0x4c433e]
// The full portrait is used at conversational distance. More distant
// faces retain their silhouette, eye colour, eyewear and haircut in two draws.
const distant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
function bakeFace(group){
 for(const m of group.children){
  if(m.material===eyeMat)continue
  if(m.geometry===ball)m.geometry=ball.clone()
  const g=m.geometry,n=g.attributes.position.count
  const c=g.attributes.color||new T.BufferAttribute(new Float32Array(n*3).fill(1),3)
  const tint=m.material.color
  for(let k=0;k<n;k++)c.setXYZ(k,c.getX(k)*tint.r,c.getY(k)*tint.g,c.getZ(k)*tint.b)
  g.setAttribute('color',c);m.material=distant
 }
}
export function portrait(anchor,i,skin){
 const level=new T.LOD(),head=new T.Group(),far=new T.Group()
 level.addLevel(head,0);level.addLevel(far,4.8,.1);anchor.add(level)
 const bob=i===3||i===6||i===11
 const wide=[1,1.078,.966,.949,1,.972,.955,1.054][i%8]
 const jaw=[1,1.07,.957,.878,1,.94,.885,1.013][i%8]
 const mature=i===1||i===5||i===7
 const eyeY=.145+.0017*sin(i*1.35)
 const eyeD=.032+.0022*sin(i*4.81)
 const nose=.012+(mature?.002:0)+.001*cos(i*4)
 const mouthWidth=(.023+.00155*cos(i))*jaw
 const face=skin.clone()
 face.vertexColors=true
 const width=(r,y)=>r*wide*lerp(jaw,1,ss(y,.045,.127))
 function relief(x,y){
  const d=abs(x),b=x>0?.00042:-.00042
  return .012*gauss(d-.049,y-.122,.022,.022)
  -.0046*gauss(d-eyeD,y-eyeY-b,.017,.0095)
  +.0074*gauss(d-.032,y-.161,.024,.012)
  +.0089*gauss(d,y-.083,.033,.019)
  +.003*gauss(d,y-.043,.024,.013)
  -.0026*gauss(d,y-.060,.016,.007)
  +.014*gauss(d,y-.137,.0096,.032)
  +.005*gauss(d,y-.117,.010,.019)
  +.0137*gauss(d,y-.112,.011,.0106)
  +.011*gauss(d-nose,y-.108,.0069,.0069)
  -.0023*gauss(d-.008,y-.102,.005,.0039)
  -.0018*gauss(d,y-.094,.0027,.0062)
  -(mature?.0021:.0008)*gauss(d-.02+(.094-y)*-.32,y-.091,.005,.013)
  -.0038*gauss(d-.059,y-.086,.018,.016)
 }
 function front(x,y){
  const [w,d,z]=skull(y)
  return z+d*sqrt(max(0,1-(x/width(w,y))**2))+relief(x,y)
 }
 const r=noise(9812+71*i)
 function features(u,v){
  const t=tau*(u-.5),sn=sin(t),cs=cos(t),y=.025+.251*v
  const [w,d,off]=skull(y)
  const x=width(w,y)*sn,ax=abs(x),fr=ss(cs,0,.45)
  const z=off+d*cs+fr*relief(x,y)
  const warmth=fr*(.14*gauss(ax-.045,y-.115,.028,.023)+.15*gauss(ax,y-.113,.02,.013))
  const socket=fr*(.38*gauss(ax-eyeD,y-eyeY,.022,.012)+.13*gauss(ax-eyeD,y-eyeY+.009,.019,.005))
  const nasals=.24*gauss(ax,y-.103,.019,.005)
  const stubble=fr*(1-ss(y,.048,.09+(ax-.027)*.64))*(i===1||i===7?.21:i===3||i===6?.028:.094)
  const dim=(1-.27*(1-ss(y,.03,.067))-.19*ss(y,.18,.221)-.13*(1-fr)-socket-fr*nasals)*(1-.58*stubble)+r()*.026
  return [x,y,z,dim*(1-stubble*.71),dim*(1-warmth-stubble*.31),dim*(1-warmth*.94)]
 }
 grid(head,face,66,57,features,true)
 grid(far,face,24,20,features,true)
 const skinColor=skin.color
 const flush=new T.MeshLambertMaterial({color:skinColor.clone().multiply(new T.Color(.66,.42,.38)),side:T.DoubleSide})
 const lip=new T.MeshPhongMaterial({color:skinColor.clone().multiply(new T.Color(.76,.475,.517)),specular:0x221814,shininess:26,side:T.DoubleSide})
 const line=new T.MeshLambertMaterial({color:skinColor.clone().multiply(new T.Color(.26,.137,.129)),side:T.DoubleSide})
 const dark=new T.MeshPhongMaterial({color:hairShades[i%8],shininess:26,specular:0x251f1c,map:hairMap,bumpMap:hairMap,bumpScale:.00058,side:T.DoubleSide})
 const brows=[],eyes=[]
 for(const s of [-1,1]){
  const brow=new T.Group(),eye=new T.Group()
  head.add(eye,brow)
  const mid=eyeD*s,ey=eyeY+.00056*s
  eye.position.y=ey
  const h=.0055+.00053*sin(i*3.3),hw=.0156-.00074*cos(i*4.2)
  function eyePoint(t,v){
   const x=mid+t*hw,y=(v<0?v*.68:v)*h*max(0,1-t*t)**.69+t*s*.0013
   return [x,y,front(x,ey+y)+.0015+.0033*(1-t*t)*(1-v*v)]
  }
  grid(eye,eyeMat,18,5,(u,v)=>eyePoint(2*u-1,2*v-1))
  grid(far,eyeMat,8,3,(u,v)=>{
   const p=eyePoint(2*u-1,2*v-1)
   p[1]+=ey;p[2]+=.0012;return p
  })
  path(far,dark,[[mid-.02,browHeight(-1),0],[mid,browHeight(0),0],[mid+.02,browHeight(1),0]].map(([x,y])=>[x,y,front(x,y)+.002]),.00224,4)
  function browHeight(t){return ey+.019-.003*t*t-.001*t*s}
  grid(eye,line,16,1,(u,v)=>{
   const t=2*u-1,a=eyePoint(t,1)
   return [a[0],a[1]+v*.00148*(1-t*t)**.56,a[2]+.00028]
  })
  grid(eye,flush,16,1,(u,v)=>{
   const t=2*u-1,a=eyePoint(t,-1)
   return [a[0],a[1]-v*.00109*(1-t*t)**.56,a[2]+.00023]
  })
  grid(head,flush,16,1,(u,v)=>{
   const t=2*u-1,a=eyePoint(t,1),y=ey+a[1]+(.0027+.0006*v)*(1-t*t)**.58
   return [a[0],y,front(a[0],y)+.00075]
  })
  eyes.push(eye)
  const browY=ey+.017
  brow.position.set(mid,browY,front(mid,browY))
  grid(brow,dark,15,2,(u,v)=>{
   const a=u-.5,x=.042*a*s,y=.0047*sin(PI*u*.96)-.0026*u+.00065*sin(i*3)+
     (v-.5)*(.0051+.00078*cos(i))*(1-u**3)*min(1,.35+u*8)
   return [x,y,front(mid+x,browY+y)+.0021-brow.position.z]
  })
  brows.push(brow)
  const ear=new T.Group()
  ear.position.set(s*.082*wide,.129,-.007)
  ear.rotation.y=s*.72;ear.rotation.z=-s*.124
  head.add(ear)
  oval(far,skin,ear.position.x,.129,-.007,.012,.028,.012)
  oval(ear,skin,0,0,0,.014,.029,.009)
  oval(ear,flush,.002*s,.001,.007,.008,.017,.0037)
  path(ear,skin,[[-s*.004,.012,.004],[0,.023,.005],[s*.009,.021,.005],[s*.012,.009,.004],[s*.009,-.011,.004],[s*.004,-.019,.005]],.0024)
  path(ear,skin,[[.003*s,.014,.01],[.004*s,.01,.01],[0,.003,.011],[.001*s,-.007,.011]],.00147)
  oval(ear,skin,-s*.005,-.004,.01,.004,.005,.003)
  const nx=nose*s*.75,ny=.104
  oval(head,line,nx,ny,front(nx,ny)+.00056,.00312,.00119,.0011).rotation.z=s*.245
 }
 const mouth=new T.Group()
 mouth.position.y=.079+.0016*cos(i*2.6)
 head.add(mouth)
 function lips(u,v,side){
  const t=u*2-1,x=t*mouthWidth,w=(1-t*t)**.73
  const y=(side>0?.00394+.0017*sin(abs(t)*PI*1.76):-.0051)
  const seam=.00061*sin(3.1*u)-.0017*pow(t,2)
  const h=side?seam+w*(side*.00069+v*y):seam+w*(v-.5)*.00284
  const z=front(x,mouth.position.y+h)+.00059+(side?.00201:.00175)*w+.00079*sin(PI*v)*w
  return [x,h,z]
 }
 for(const side of [-1,1])grid(mouth,lip,18,4,(u,v)=>lips(u,v,side))
 grid(mouth,inner,18,2,(u,v)=>lips(u,v,0))
 grid(far,lip,10,2,(u,v)=>{
  const p=lips(u,1,2*v-1);p[1]+=mouth.position.y;p[2]+=.001;return p
 })
 path(far,inner,[-1,0,1].map(t=>{
  const x=t*mouthWidth,y=mouth.position.y-.001*t*t
  return [x,y,front(x,y)+.004]
 }),.00132,4)
 const drift=i%2?1:-1
 const part=drift*(.38+.09*sin(i*3))
 function hairline(a){
  const d=abs(a),front=1-ss(d,.43,1.27),rear=ss(d,1.525,2.91)
  return .157+.051*front-.076*rear+.007*gauss(a-part,0,.14,1)
    +.006*sin(a*5+1.76*i)*front+.005*cos(2.71*a+i)*front
    -.014*gauss(d-1.18,0,.132,1)+(i===1?.015*front:0)
 }
 function cap(a,v,out=0){
  const lo=hairline(a),h=lerp(lo,.276,sin(v*PI/2))
  const [w,d,z]=skull(h)
  const puff=sin(v*PI)*(.003+.008*(1-ss(abs(a),.42,1.3)))
  const t=a-drift*.88*v+.05*sin(v*PI+a*3)
  const wrinkle=(.0009*cos(a*38+v)+.00065*sin(a*25-v))*ss(v,0,.19)
  const coat=(.005+puff+wrinkle+out)*(1-ss(v,.8,1))
  return [sin(t)*(width(w,h)+coat),h+(.0114+.0048*cos(i))*v+out*v,cos(t)*(d+coat)+z]
 }
 grid(head,dark,54,17,(u,v)=>cap(tau*(u-.5),v))
 grid(far,dark,26,10,(u,v)=>cap(tau*(u-.5),v))
 const sheen=new T.MeshPhongMaterial({color:dark.color.clone().multiplyScalar(1.59),specular:0x3b3430,shininess:44,side:T.DoubleSide,map:hairMap})
 for(let j=0;j<45;j++){
  const a=-1.38+2.76*j/44,w=.045+r()*.071,partSide=a>part?1:-1
  const down=(.002+r()*.008)*(1-ss(abs(a),1,1.32))
  const tipShift=partSide*(.069+.165*r())
  grid(head,j%7===3?sheen:dark,3,8,(u,v)=>{
   const t=a+tipShift*(1-v)**2+(u-.5)*w*(.07+sin(v*PI*.96))
   const pt=cap(t,v*.84,.0019+.0019*sin(u*PI)*sin(v*PI))
   pt[1]-=down*(1-v)**4
   return pt
  })
 }
 if(!bob)for(let j=0;j<28;j++){
  const a=1.36+j*(tau-2.72)/27,w=.085+.09*r(),down=.0025+.004*r()
  grid(head,j%7===1?sheen:dark,2,6,(u,v)=>{
   const t=a+(u-.5)*w*(.08+sin(v*PI*.9))
   const h=t>PI?t-tau:t
   const p=cap(h,v*.8,.00087+.0012*sin(u*PI)*sin(v*PI))
   p[1]-=down*(1-v)**4
   return p
  })
 }
 if(bob){
  function locks(u,v){
   const a=1.12+(tau-2.24)*u
   const c=sin(PI*v),lift=ss(v,.72,1)
   const wave=.003*cos(31*a+v*2.61)+.002*sin(47*a-v)
   return [sin(a)*(.09+.011*c-.022*lift+wave),-.028+.227*v+.023*cos(a)**2*(1-v)+wave,
    cos(a)*(.118+.009*c-.026*lift+wave)-.009-.012*(1-c)]
  }
  grid(head,dark,51,8,locks)
  grid(far,dark,18,5,locks)
 }
 if(i%2)for(const s of [-1,1]){
  const rim=[]
  for(let j=0;j<=24;j++){
   const a=tau*j/24,f=u=>Math.sign(u)*abs(u)**(i===1?.73:.91)
   const x=(.033+.025*f(cos(a)))*s
   rim.push([x,eyeY+.018*f(sin(a)),.111-.114*(abs(x)-.033)])
  }
  path(head,frame,rim,.00163,27)
  path(far,frame,rim,.0018,12)
  path(far,frame,[[s*.058,eyeY+.003,.108],[s*.087,.152,.02],[s*.088,.145,-.014]],.0019,4)
  path(far,frame,[[0,eyeY+.003,.115],[s*.009,eyeY+.003,.114]],.0016,2)
  path(head,frame,[[0,eyeY+.003,.115],[s*.009,eyeY+.003,.114]],.00154)
  path(head,frame,[[s*.058,eyeY+.003,.108],[s*.079,.151,.073],[s*.088*wide,.152,.002],[s*.09*wide,.138,-.019]],.00153)
  oval(head,shine,.058*s,eyeY+.004,.109,.00152,.00143,.00161)
 }
 bakeFace(far)
 return (time,power,reaction,talk)=>{
  const shut=max(reaction,max(0,cos(time*1.7+i)-.994)*166)
  eyes.forEach((eye,j)=>{
   eye.scale.y=max(.045,1-shut-.29*power)
   const brow=brows[j]
   brow.rotation.z=(j?1:-1)*(.013+.161*power-.115*reaction)
   brow.position.y=eyeY+.017-.003*power+.002*reaction
  })
  mouth.scale.y=1+reaction*1.2+power*.27+(talk?.35*(1+sin(time*18)):0)
  mouth.scale.x=1-.06*reaction
 }
}
