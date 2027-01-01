import {hairHeight,hairStyle} from './hairline.js'
import * as T from 'three'
const {sin,cos,PI,exp,abs,sqrt,min,max}=Math
const bell=(x,r)=>exp(-x*x/(r*r))
const soft=(a,b,r,s)=>exp(-a*a/(r*r)-b*b/(s*s))
const saturate=x=>min(1,max(0,x))
const lerp=(a,b,f)=>a+(b-a)*f
const group=(root,x=0,y=0,z=0)=>{
 const obj=new T.Group()
 obj.position.set(x,y,z)
 root.add(obj)
 return obj
}

// Every piece uses indexed vertices so the existing renderer can batch the
// face, ears and nose together, with separate pivots for lids and brows.
function patch(root,material,cols,rows,sample,symmetric=false){
 const count=(cols+1)*(rows+1)
 const pos=new Float32Array(3*count),uv=new Float32Array(2*count),colors=new Float32Array(3*count)
 const idx=new (count<65536?Uint16Array:Uint32Array)(6*cols*rows)
 let slot=0
 for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
  const u=k/cols,v=j/rows
  const n=j*(cols+1)+k,p=n*3
  // The skull relief and pigmentation use abs(x). Keep independent UVs
  // and normals at the seam, but evaluate the relief only once per pair.
  if(symmetric&&2*k>cols){
   const q=p-3*(2*k-cols)
   pos[p]=-pos[q];pos[p+1]=pos[q+1];pos[p+2]=pos[q+2]
   colors[p]=colors[q];colors[p+1]=colors[q+1];colors[p+2]=colors[q+2]
  }else{
  const [x,y,z,r=1,g=1,b=1]=sample(u,v,k,j)
  pos[p]=x;pos[p+1]=y;pos[p+2]=z
  colors[p]=r;colors[p+1]=g;colors[p+2]=b
  }
  uv[n*2]=u;uv[n*2+1]=v
  if(k&&j){
   idx[slot++]=n-cols-2;idx[slot++]=n-cols-1;idx[slot++]=n
   idx[slot++]=n-cols-2;idx[slot++]=n;idx[slot++]=n-1
  }
 }
 const geo=new T.BufferGeometry()
 geo.userData.grid=[cols,rows]
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,material)
 root.add(mesh)
 return mesh
}

// Height, temple radius, front and back depths. Interpolate slopes as well
// as positions so that the chin, jaw and cheeks have no hard ring edges.
// Horizontal sections from the chin through the mandibular angle,
// midface, temples, parietal ridge and occiput. Dimensions in metres.
const skull=[
 [.025,.002,.061,.058],[.029,.022,.079,.019],[.034,.036,.088,-.017],
 [.042,.055,.094,-.043],[.055,.062,.094,-.066],[.066,.064,.091,-.081],
 [.078,.067,.093,-.091],[.096,.071,.092,-.105],[.113,.075,.091,-.114],
 [.127,.078,.091,-.12],[.143,.078,.092,-.124],[.158,.076,.095,-.126],
 [.171,.077,.098,-.126],[.19,.079,.097,-.124],[.211,.08,.092,-.118],
 [.23,.076,.081,-.108],[.248,.065,.064,-.089],[.261,.05,.043,-.07],
 [.271,.029,.017,-.042],[.275,.001,-.011,-.013]
]
// Frontal bones are flatter across the orbital plane than at the temples.
// Use the same section for the facial attachments and hair clearance.
function plane(c,y){
 if(c<=0)return c
 const flat=.31*bell(y-.134,.046)+.145*bell(y-.07,.026)
 return c*(1+flat*(1-c*c))
}
// Width, front and back of a given skull section use the same span.
// Compute the Hermite tangents once per span rather than per vertex.
const spans=skull.slice(1).map((b,k)=>{
 const a=skull[k],p=skull[max(0,k-1)],q=skull[min(skull.length-1,k+2)]
 const d=b[0]-a[0]
 const left=b.map((v,c)=>d*(v-p[c])/(b[0]-p[0]))
 const right=a.map((v,c)=>d*(q[c]-v)/(q[0]-a[0]))
 return {a,b,d,left,right}
})
function spanAt(y){
 let lo=0,hi=spans.length-1
 while(lo<hi){
  const mid=(lo+hi)>>1
  if(spans[mid].b[0]>=y-1e-7)hi=mid
  else lo=mid+1
 }
 return spans[lo]
}
function section(y,c,{a,b,d,left,right}){
 const u=saturate((y-a[0])/d)
 return lerp(a[c],b[c],u*u*(3-2*u))+u*(1-u)*(left[c]*(1-u)-right[c]*u)
}

export function contours(i,w,elder){
 // Vary the bony and soft-tissue proportions independently. Stay on
 // the same head and hair sockets, including when a rig is reused.
 const type=i%8,fine=type===3||type===6
 const jaw=elder?-.046:fine?-.065+.020*sin(i):i===0?-.012:.027-.071*cos(2*i)
 const nose=elder?.82:fine?.87+.051*sin(i):.97+.081*sin(i*4)
 const breadth=.99+.089*cos(5.3*i),mass=1+.27*cos(.9*i)
 const maturity=elder?1:i===0?.06:.08+.36*(1+cos(i*1.74-1.1))
 const width=(y,span=spanAt(y))=>w*section(y,1,span)*(1+jaw*bell(y-.064,.022)
   +(.013+.021*mass)*bell(y-.122,.023)+.034*mass*bell(y-.093,.019))
 function relief(x,y){
  const d=abs(x)
  const cheek=.0062*mass*soft(d-.045,y-.119,.026,.023)+.0036*soft(d-.036,y-.086,.025,.026)
  const fold=(.001+.0021*maturity)*soft(d-.034,y-.131,.021,.0045)
   -(.00045+.0014*maturity)*soft(d-.033,y-.126,.021,.004)
   -(.0011+.0021*maturity)*soft(d-.019+.48*(y-.099),y-.089,.0034,.019)
   -.0012*soft(d-.052,y-.089,.021,.019)
   -.0015*soft(d-.026,y-.078,.004,.007)
  const orbit=-.0068*soft(d-.033,y-.147,.022,.0135)+.0055*soft(d-.035,y-.169,.027,.014)-.0027*soft(d-.065,y-.156,.015,.025)+.0014*soft(d-.031,y-.137,.024,.0065)
  const u=d/breadth
  const bridge=.014*soft(u,y-.129,.0115,.032)+.003*soft(u,y-.159,.013,.012)
  const tip=.0155*soft(u,y-.109,.0127,.0116)+.003*soft(u,y-.102,.004,.0076)
  const wing=.0118*soft(u-.0125,y-.105,.0076,.0076)-.002*soft(u-.0195,y-.105,.004,.008)
  const philtrum=.00145*soft(d-.0046,y-.091,.0031,.007)-.001*soft(d,y-.091,.0039,.007)
  const lip=.0046*soft(d,y-.079,.028,.017)+philtrum
  const chin=.0044*soft(d,y-.049,.026,.012)+.0027*soft(d-.043,y-.058,.019,.024)
  const muzzle=.0023*soft(d-.016,y-.082,.020,.018)-.0024*soft(d,y-.064,.020,.0056)
  return muzzle+fold+cheek+orbit+nose*(bridge+tip+wing)+lip+chin
 }
 function at(x,y){
  const span=spanAt(y),f=section(y,2,span),b=section(y,3,span),r=x/width(y,span)
  return (f+b)*.5+(f-b)*.5*plane(sqrt(max(0,1-r*r)),y)+relief(x,y)
 }
 function scalp(y,a){
  const span=spanAt(y),x=width(y,span)*sin(a),c=cos(a),f=section(y,2,span),b=section(y,3,span)
  return [x,y,(f+b)*.5+(f-b)*.5*plane(c,y)+(c>=0?relief(x,y):0)]
 }
 return {width,at,elder,relief,scalp,breadth,maturity,fine}
}
function base(head,i,skin,contour,jaw,action){
 const mat=skin.clone()
 mat.vertexColors=true;mat.side=T.DoubleSide
 mat.roughness=contour.elder?.83:.78
 mat.envMapIntensity=.87
 mat.onBeforeCompile=s=>{
  s.uniforms.speechOpening=jaw
  s.uniforms.faceAction=action
  const muscles=`
   uniform float speechOpening;
   uniform vec3 faceAction;
   varying float skinOil;
   varying float muscleCrease;
   float tissue(vec2 p,vec2 at,vec2 span){
    vec2 d=(p-at)/span;
    return exp(-dot(d,d));
   }
   // Face actions: furrow, wince and lip compression. Keep the ear and
   // occipital surface stationary while facial tissue moves over the skull.
   vec3 muscleOffset(vec3 p){
    float frontal=smoothstep(.022,.093,p.z);
    vec2 q=vec2(abs(p.x),p.y);
    float lower=tissue(q,vec2(.034,.112),vec2(.035,.023));
    float lid=tissue(q,vec2(.036,.141),vec2(.030,.015));
    float brow=tissue(q,vec2(.022,.174),vec2(.033,.019));
    float lip=tissue(q,vec2(.022,.078),vec2(.025,.011));
    float chin=(1.-smoothstep(.056,.087,p.y));
    float pinch=faceAction.x;
    float shock=faceAction.y;
    float press=faceAction.z;
    return frontal*vec3(sign(p.x)*(-.004*pinch*brow+.002*shock*lower-.0015*press*lip),
      -.0037*pinch*brow+.0023*pinch*lid+.0046*shock*lower-.0024*shock*brow-.002*press*lip-.0092*speechOpening*chin,
      .0036*shock*lower+.0021*pinch*brow+.0018*press*lip-.0026*speechOpening*chin);
   }
  `
  s.vertexShader=muscles+s.vertexShader.replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   // Normal response follows the same small displacement gradients.
   vec3 origin=muscleOffset(position);
   vec3 dx=(muscleOffset(position+vec3(.0012,0.,0.))-origin)/.0012;
   vec3 dy=(muscleOffset(position+vec3(0.,.0012,0.))-origin)/.0012;
   vec3 dz=(muscleOffset(position+vec3(0.,0.,.0012))-origin)/.0012;
   objectNormal=normalize(objectNormal-vec3(dot(objectNormal,dx),dot(objectNormal,dy),dot(objectNormal,dz)));
  `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   // Evaluate the glossier T-zone in head space so it remains fixed
   // under jaw motion and does not smear over the separate ear patches.
   float frontal=smoothstep(.077,.10,position.z);
   float nose=(1.-smoothstep(.008,.022,abs(position.x)))*(1.-smoothstep(.022,.047,abs(position.y-.129)));
   float brow=(1.-smoothstep(.014,.048,abs(position.x)))*(1.-smoothstep(.013,.034,abs(position.y-.185)));
   skinOil=frontal*max(nose,.6*brow);
   transformed+=origin;
   vec2 p=vec2(abs(position.x),position.y);
   muscleCrease=frontal*(
      faceAction.x*.32*tissue(p,vec2(.008,.177),vec2(.0024,.013))+
      faceAction.y*.28*tissue(p,vec2(.033,.135),vec2(.025,.0028))+
      (faceAction.y*.23+faceAction.z*.13)*tissue(p,vec2(.022+.52*(.102-p.y),.094),vec2(.0037,.017)));

  `)
  s.fragmentShader='varying float skinOil; varying float muscleCrease;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor*=1.-.169*skinOil;
  `).replace('#include <opaque_fragment>',`
   float rim=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   outgoingLight*=1.-muscleCrease;
   // Warm diffuse tissue saturation, restrained at the ridge of the nose.
   // Use the local diffuse irradiance, so this bounce stays in the
   // shadow on the far side. Avoid a uniform rim on the silhouette.
   outgoingLight+=reflectedLight.indirectDiffuse*vec3(.21,.092,.065)*(1.+rim*rim);
   #include <opaque_fragment>`)
 }
 const {width,at,elder,breadth,maturity,fine}=contour
 const stubble=elder||fine?0:i===0?.085:.102+.097*maturity
 const hairstyle=hairStyle(i,elder),columns=[]
 let radius,front,back
 patch(head,mat,elder?116:i===0?120:96,elder?106:i===0?108:80,(u,v,k)=>{
  const y=lerp(skull[0][0],skull[skull.length-1][0],v),q=2*u-1
  // More samples around the nose and eyes than under the hair.
  if(!columns[k]){
   const a=PI*(.415*q+.585*q*q*q)
   columns[k]={s:sin(a),c:cos(a),scalp:hairHeight(a,i,elder,hairstyle),shade:.085+.046*sin(65*a+i)**2}
  }
  if(!k){
   const span=spanAt(y)
   radius=width(y,span);front=section(y,2,span);back=section(y,3,span)
  }
  const col=columns[k],x=radius*col.s,d=abs(x),c=col.c
  const z=(front+back)*.5+(front-back)*.5*plane(c,y)+(c>=0?contour.relief(x,y):0)
  const edge=y-col.scalp,nape=saturate(-c*1.56)
  const hairShadow=bell(edge,.014)*col.shade*1.33+nape*bell(edge-.005,.011)*.47
   +.114*soft(d-.072,y-.13,.009,.029)
  const jawShade=.36*bell(y-.024,.020)+.119*bell(y-.047,.019)*bell(c,.67)
  // Keep the neck and jaw separated in the three-quarter view. The
  // posterior jaw rises into the ear rather than ending at a flat ring.
  const jawLift=.015*bell(y-.052,.024)*saturate(.72-c)*saturate((y-.026)/.022)
  if(c<=0){
   const occlusion=1-hairShadow-jawShade
   return [x,y+jawLift,z,occlusion,occlusion,occlusion]
  }
  const lid=soft(d-.033,y-.148,.022,.0125)
  const under=soft(d-.034,y-.136,.022,.006)
  const blush=soft(d-.046,y-.12,.023,.016)+.73*soft(d,y-.111,.02,.011)
  const groove=soft(d-.010,y-.100,.010,.004)+.42*soft(d-.026,y-.078,.005,.006)
  const beard=soft(d,y-.052,.075,.021)+.59*soft(d,y-.089,.023,.0049)
  const down=soft(d,y-.065,.022,.004)
  const line=maturity*(.176*soft(d-.019+.48*(y-.099),y-.089,.0039,.02)
   +.149*soft(d-.033,y-.126-.57*(d-.033)**2,.021,.0027)
   +.112*soft(d-.056,y-.144+.38*(d-.047),.01,.0017)
   +.114*soft(d-.056,y-.141+.64*(d-.047),.01,.0016)
   +.134*soft(d-.028+.112*(y-.073),y-.071,.003,.011)
   +.067*soft(d,y-.179-.0013*sin(137*d),.045,.0018)
   +.048*soft(d,y-.188-.0014*sin(129*d),.049,.0016)
   +.078*soft(d-.051,y-.106,.0026,.0026))
  // Pigment follows the form even in diffuse office light. The brow
  // shelf, alar groove and mandibular plane occlude skin beneath them.
  const uN=d/breadth
  const nasal=.19*soft(uN-.018,y-.105,.0037,.007)+.12*soft(uN-.013,y-.124,.0059,.015)
   +.18*soft(uN,y-.099,.014,.0036)-.09*soft(uN,y-.12,.005,.017)
  const orbit=.13*soft(d-.033,y-.157,.022,.006)+.093*soft(d-.018,y-.149,.012,.011)
  const hue=c*blush*(elder?1.12:.77),shade=c*(.196*lid+.106*under+.28*groove+.143*down+stubble*beard+line+nasal+orbit)

  // Keep the cheeks warm, with cooler temples, a hint of beard shadow,
  // and an occluded upper forehead just under the hairline.
  const temple=soft(d-.064,y-.148,.016,.04)*c
  const beardShade=c*stubble*beard
  const grain=(.5+.5*sin(847*x+91*y)*cos(631*y-32*x))
  const freckle=soft(d-.042,y-.128,.027,.022)*Math.max(0,sin(1861*x+611*y)*cos(1713*y-112*x))**5
  const beardRoots=beardShade*(.075+.14*grain)
  const ao=1-shade-hairShadow-beardRoots-.055*temple-.069*soft(d-.032,y-.153,.023,.012)*c-.044*soft(d-.012,y-.105,.008,.004)*c-jawShade-.034*bell(y-.219,.024)-.034*freckle
  const flush=(.033+.016*cos(i))*soft(d-.049,y-.121,.026,.019)+.025*soft(d-.008,y-.11,.014,.016)
  const complexion=.025*sin(83*x+18*y+i)*cos(39*y-14*x)
  return [x,y+jawLift,z,ao*(1.015+complexion)+.077*hue-.055*beardShade+flush,ao*(1.005+complexion)-.036*hue,ao*(.992+complexion)-.055*hue+.034*beardShade+.018*temple]
 },true)
 const earRoot=width(.13)
 for(const sign of [-1,1]){
  // Helix, antihelix and concha share one continuous surface.
  patch(head,mat,32,13,(u,v)=>{
   const a=2*PI*u,up=sin(a),fore=cos(a)
   const z=-.0015+.0143*fore*v-.0069*up*v
   const y=.133+.031*up*v
   const rim=bell(v-.826,.129),ridge=bell(v-.48,.154)*(.63-.44*fore)
   const bowl=bell(v,.36),edge=bell(v-1,.081)
   const lobe=soft(v-.66,up+.91,.23,.28)
   const x=earRoot+.0037+.0073*rim+.007*ridge-.0018*bowl-.021*edge
    -.35*z-.0046*up*up*v*v+.003*lobe+.002*up*v
   const shade=.94-.49*bowl-.16*bell(v-.66,.095)-.11*edge
   return [sign*x,y,z,shade+.077,shade*.78,shade*.74]
  })
  patch(head,mat,14,6,(u,v)=>{
   const q=u*2-1,x=sign*breadth*(.0094+.00436*q)
   const y=.101+.00112*q+.00152*(2*v-1)*sqrt(1-q*q)
   const tone=.102+.34*q*q+.173*v+.171*(2*v-1)**2
   return [x,y,at(x,y)+.00041,tone,tone*.56,tone*.55]
  })
 }
}
function eyesAndBrows(head,i,skin,hair,{at,elder,maturity,fine}){
 const eyes=[],brows=[]
 const detail=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,envMapIntensity:.22,side:T.DoubleSide})
 const lens=new T.MeshStandardMaterial({vertexColors:true,roughness:.425,envMapIntensity:.31,side:T.DoubleSide})
 const {r,g,b}=skin.color
 for(const side of [-1,1]){
  const x=side*(.0319+.0018*sin(2.13*i)),y=.146
  const eye=group(head,x,y,0);eye.name='Eye aperture';eyes.push(eye)
  const tilt=elder?-.00148:.00042+.00148*sin(i*1.84+.83+side*.21)
  const size=(elder?.801:fine?1.031:.977)+.057*cos(i*1.93+.27*side)-.087*maturity
  const width=.01588+.00062*cos(3.1*i)
  const arch=q=>max(0,1-q*q)**.749
  function outline(q,t){
   // Upper apex just nasal to the pupil, lower apex slightly temporal.
   return tilt*q+size*arch(q)*lerp(-.00425*(1+.27*q),.00567*(1-.27*q),t)
  }
  patch(eye,lens,38,14,(u,v)=>{
   const q=u*2-1,dx=side*q*width,dy=outline(q,v)
   const z=at(x+dx,y+dy)+.0012+.0023*arch(q)*sin(PI*v)
   const xI=dx+side*.00024, yI=dy-.00071
   const radius=Math.hypot(xI,yI),stria=.5+.5*sin(27*Math.atan2(yI,xI)+8*radius/.006)
   const iris=saturate((.00656-radius)*2260),pupil=saturate((.00315-radius)*1800)
   const light=(.968-.35*v**3-.25*q*q-.062*(1-v)**3)
   const limbus=1-.58*bell(radius-.0062,.00074)
   const brown=(.047+(.092+.052*stria)*bell(radius-.0047,.00184)*(1-v*.83))*limbus
   const glint=1.16*soft(dx+.00186,dy-.002,.00072,.00071)+.149*soft(dx-.0029,dy+.0016,.00079,.0006)
   const corner=bell(q+.975,.166)
   return [dx,dy,z,lerp(.702*light-.012*corner,lerp(brown,.009,pupil),iris)+glint,
    lerp(.692*light-.176*corner,lerp(brown*.614,.006,pupil),iris)+glint,
    lerp(.665*light-.159*corner,lerp(brown*.392,.005,pupil),iris)+glint]
  })
  for(const upper of [false,true]){
   patch(eye,detail,22,5,(u,v)=>{
    const q=u*2-1,dx=side*q*width,curve=arch(q)
    const dy=outline(q,+upper)+(upper?1:-1)*((upper?.0073:.0052)*v-.00027)*curve
    const z=at(x+dx,y+dy)+.00018+curve*(.0008+.00147*cos(v*PI*.66))
    const lash=upper?.932*(1-saturate(v*3.47)):.23*(1-saturate(v*6))
    const crease=1-(upper?.29:.087)*bell(v-.778,.126)-.085*(1-v)
    const waterline=upper?0:.088*bell(v-.214,.121)
    return [dx,dy,z,lerp(r*crease,.021,lash)+waterline,lerp(g*.934*crease,.017,lash)+waterline*.81,lerp(b*.922*crease,.021,lash)+waterline*.7]
   })
  }
  const brow=group(head,x,.163,0);brow.name='Brow';brows.push(brow)
  const base=new T.Color(elder?0x796559:hair)
  patch(brow,detail,48,6,(u,v)=>{
   const dx=side*lerp(-.019,.0295,u)
   const arch=.0015+.0014*cos(i*3.19)+(elder?.0074:fine?.0069:.0038+.0021*cos(2.8*i))*sin(PI*.924*u)
    -.0058*u**4+.0017*sin(2.36*i)*u+.0008*side*cos(i-.46)
   const thick=(elder?.83:fine?.88:1+.19*sin(2.6*i))*(.00394-.00201*u)*sin(PI*u)**.458
   const dy=arch+(v*2-1)*thick+.00016*sin(77*u+v*3)
   const z=at(x+dx,.163+dy)+.00081+.00055*sin(PI*v)
   const strand=.5+.5*sin(137*u-6*v+1.7*sin(20*u))
   const fade=saturate(.047+.69*max(abs(2*v-1)**3,abs(2*u-1)**6)+.128*strand)
   return [dx,dy,z,lerp(base.r*2.25,r*.83,fade),lerp(base.g*2.05,g*.78,fade),lerp(base.b*1.9,b*.78,fade)]
  })
 }
 return {eyes,brows}
}

function lips(head,i,skin,{at,elder,fine,maturity}){
 const lip=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const center=.0778+.00105*sin(2.7*i)
 const upper=group(head),lower=group(head),inside=group(head,0,center,0),{r,g,b}=skin.color
 inside.name='Mouth opening';upper.name='Upper lip';lower.name='Lower lip'
 const h=elder?.0249:.0268+.00246*cos(i*2+.58)
 const corners=(elder?-.0017:.00144*cos(1.27*i)-.0011*maturity)
 const line=q=>center+.00067*(bell(abs(q)-.293,.197)-.32)+corners*q*q+.00065*sin(i*1.7+.5)*q
 const fullness=(elder?.81:fine?1.062:.934)+.084*cos(2.2*i)
 patch(inside,lip,28,8,(u,v)=>{
  const q=2*u-1,x=h*q,shape=1-q*q
  const dy=(v-1)*.0097*shape+corners*q*q
  const z=at(x,line(q))+.00025+.0010*shape
  return [x,dy,z,.035,.012,.012]
 })
 for(const top of [false,true]){
  patch(top?upper:lower,lip,28,8,(u,v)=>{
   const q=2*u-1,x=q*h
   const shape=(1-q*q)**.716,thickness=fullness*(top?.00434+.00144*bell(abs(q)-.31,.194):.0061)
   const y=line(q)+(top?1:-1)*shape*(v*thickness+.00024)
   const z=at(x,y)+shape*(.0015+.00148*sin(PI*v)-.00152*v*v)+.0002
   const amount=(1-.88*(v**2))*shape**.41
   const shade=(1-.34*bell(v,.14))*(top?.827:1.015)+(!top?.089*bell(v-.398,.245)*shape:0)
   const lipGrain=1-.047*sin(49*q+4*v)**8*sin(PI*v)
   return [x,y,z,r*(1-(elder?.025:.08)*amount)*shade*lipGrain,g*(1-(elder||fine?.55:.434)*amount)*shade*lipGrain,b*(1-(elder||fine?.39:.315)*amount)*shade*lipGrain]
  })
 }
 // The teeth are a separate recessed row, visible only during sufficiently
 // open speech. A closed mouth no longer has a permanently painted white band.
 const teeth=patch(inside,lip,24,3,(u,v)=>{
  const q=2*u-1,x=.77*h*q,shape=1-q*q,dy=-.0017-(.0023+.0016*v)*shape
  const z=at(x,line(q))+.00055+.00083*shape
  const tone=.44-.09*v-.045*cos(q*PI*5)**12
  return [x,dy,z,tone,tone*.88,tone*.73]
 })
 teeth.name='Upper teeth';teeth.visible=false
 // A narrow non-reflective crease joins both lips when the jaw is closed.
 // The outer edge remains skin-coloured and shares the sculpted surface.
 const seam=patch(head,lip,32,3,(u,v)=>{
  const q=2*u-1,x=q*h,y=line(q)+(.00056*(v*2-1))*Math.max(0,1-q*q)**.62
  const z=at(x,y)+.00142+.0021*(1-q*q)
  const fade=Math.abs(v*2-1)*.71+.403*Math.abs(q)**4
  return [x,y,z,lerp(.079,r*.59,fade),lerp(.032,g*.48,fade),lerp(.03,b*.51,fade)]
 })
 seam.name='Closed lip crease'
 return {inside,upper,lower,teeth,seam,center}
}

const rounds=new Set([8,9,10,11,12,13,14,15,16,17])
export function features(head,i,w,skin,hair,elder=false){
 const contour=contours(i,w,elder),jaw={value:0},action={value:new T.Vector3()}
 base(head,i,skin,contour,jaw,action)
 const {eyes,brows}=eyesAndBrows(head,i,skin,hair,contour)
 const {inside,upper,lower,teeth,seam,center}=lips(head,i,skin,contour)
 let start=0,last=false,tokens=[],previous=-1
 // The fourth argument can be a chat bubble or a boolean. A synchronized
 // voice envelope in the fifth slot can control opening instead of the beat.
 return function expression(time,power=0,reaction=0,talk=false,envelope){
  if(last!==talk||time<previous){
   last=talk;start=time
   tokens=typeof talk==='string'?Array.from(talk):[]
  }
  const step=max(0,time-start)*(6.25+.27*sin(i*2.5))
  const token=tokens.length?tokens[Math.floor(step)%tokens.length]:'가'
  const phoneme=token.charCodeAt(0)-44032
  const vowel=phoneme>=0&&phoneme<11172?Math.floor(phoneme/28)%21:-1
  const round=rounds.has(vowel)?1:0
  const beat=talk?sin(PI*(step-Math.floor(step)))**1.13:0
  const pause=/[\s.,!?…]/.test(token)
  const speech=Number.isFinite(envelope)?saturate(envelope):(talk&&!pause?beat*(round?.58:vowel===20?.42:.93):0)
  const target=min(1,reaction*.83+power*.133+speech)
  const ease=previous<0?1:1-exp(-min(.1,max(0,time-previous))*37)
  previous=time
  const open=jaw.value=lerp(jaw.value,target,ease)
  const blink=bell(1-cos(time*(1.63+i*.071)+i*2.187+1.03),.004)
  const shut=max(action.value.y*.88,blink)
  const focus=.018*sin(time*1.8+i)
  // Smooth action-unit changes across separate facial muscles. A blow
  // lifts the cheeks, closes the lids and opens the jaw independently.
  const furrow=saturate(power*.84+reaction*.47+(talk?.095+.18*speech:0))
  const press=saturate((1-open)*(power*.64+reaction*.33+(talk?.19:0)))
  action.value.x=lerp(action.value.x,furrow,ease)
  action.value.y=lerp(action.value.y,reaction,ease)
  action.value.z=lerp(action.value.z,press,ease)
  for(let j=0;j<eyes.length;j++){
   eyes[j].scale.y=max(.075,1-shut-.18*action.value.x)
   eyes[j].position.y=.146+.0018*action.value.y-.0016*action.value.x
   eyes[j].rotation.z=(j?1:-1)*(.013*sin(.78*time+i)-.026*reaction+focus)
   brows[j].rotation.z=(j?1:-1)*(.147*action.value.x-.11*action.value.y+.031*speech)
   brows[j].position.y=.163-.0029*action.value.x-.0018*action.value.y+(elder?.0036:.0015)*speech
  }
  const tilt=.025*action.value.y*sin(i+1)+.013*speech*cos(i+1)
  upper.rotation.z=lower.rotation.z=inside.rotation.z=seam.rotation.z=tilt
  upper.position.x=lower.position.x=center*tilt
  seam.position.x=center*tilt
  inside.scale.y=.013+open
  teeth.visible=open>.24
  seam.visible=open<.18
  seam.position.y=-.0003*action.value.z
  inside.scale.x=1-.13*round*open+.052*action.value.y
  inside.position.y=center-.00072*action.value.z
  upper.position.y=.00064*open-.00038*action.value.z
  upper.position.z=.00075*action.value.z
  lower.position.y=-.00835*open+.00036*action.value.z
  lower.position.z=.00099*open+.001*action.value.z
  upper.scale.x=lower.scale.x=1-.081*round*open+.036*action.value.y
 }
}
