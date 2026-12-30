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
 root.add(new T.Mesh(geo,material))
}

// Height, temple radius, front and back depths. Interpolate slopes as well
// as positions so that the chin, jaw and cheeks have no hard ring edges.
const skull=[
 [.016,.003,.059,.056],[.022,.022,.080,.018],[.032,.039,.089,-.017],
 [.046,.053,.095,-.051],[.068,.065,.095,-.08],[.095,.071,.094,-.099],
 [.113,.078,.093,-.113],[.139,.079,.096,-.119],[.159,.081,.098,-.122],
 [.181,.083,.098,-.122],[.211,.081,.091,-.116],[.235,.074,.078,-.103],
 [.255,.059,.054,-.082],[.271,.031,.022,-.048],[.275,.001,-.011,-.013]
]
function section(y,c){
 const n=max(1,skull.findIndex(row=>row[0]>=y-1e-7))
 const a=skull[n-1],b=skull[n],p=skull[max(0,n-2)],q=skull[min(skull.length-1,n+1)]
 const d=b[0]-a[0],u=saturate((y-a[0])/d)
 const left=d*(b[c]-p[c])/(b[0]-p[0]),right=d*(q[c]-a[c])/(q[0]-a[0])
 return lerp(a[c],b[c],u*u*(3-2*u))+u*(1-u)*(left*(1-u)-right*u)
}

export function contours(i,w,elder){
 const jaw=i===0?.042:.095*cos(4.2*i),nose=elder?.825:1.03+.145*sin(i*4),mass=.86+.22*cos(.9*i)
 const width=y=>w*section(y,1)*(1+(elder?-.113*bell(y-.053,.025)+.046*bell(y-.112,.027):(.047+jaw)*bell(y-.063,.027)-.035*bell(y-.097,.015)+.027*bell(y-.129,.017)))
 function relief(x,y){
  const d=abs(x)
  const cheek=elder?.009*soft(d-.046,y-.107,.034,.029)+.004*soft(d-.038,y-.065,.015,.021):.0128*soft(d-.054,y-.129,.019,.017)+.0035*soft(d-.042,y-.076,.022,.027)
  // Preserve a continuous skin surface under the lower lids and the
  // folds at the corners of the mouth. Facial hair is disabled here.
  const fold=elder?.003*soft(d-.035,y-.131,.022,.0045)-.0018*soft(d-.033,y-.126,.021,.004)
   -.0028*soft(d-.021+.405*(y-.096),y-.087,.0039,.019)
   -.0014*soft(d-.028+.112*(y-.073),y-.071,.003,.011)
   +.0019*soft(d-.014,y-.051,.051,.016):
   -.0027*soft(d-.019+.392*(y-.099),y-.094,.0034,.017)
   -.0021*soft(d-.031,y-.135,.019,.0033)
   -.0036*soft(d-.052,y-.091,.017,.018)
   -.002*soft(d-.026,y-.079,.004,.006)
   +.0018*soft(d-.004,y-.096,.0026,.006)
   -.0024*soft(d,y-.067,.019,.0045)
  const orbit=-.0102*soft(d-.034,y-.147,.023,.014)+.0063*soft(d-.035,y-.168,.028,.012)-.0025*soft(d-.064,y-.157,.014,.026)
  const bridge=.0148*soft(d,y-.135,.0095,.029)
  const tip=(elder?.0109:.0161)*soft(d,y-.115,.0113,.0108)
  const wing=.0101*soft(d-.0132,y-.109,.008,.007)
  const lip=.0057*soft(d,y-.086,.032,.018)-.0016*soft(d,y-.096,.0031,.006)
  const chin=(elder?.001:.0073)*soft(d,y-.045,.022,.011)+.0031*soft(d-.044,y-.06,.017,.022)
  return fold+cheek*(elder?1:mass)+orbit+nose*(bridge+tip+wing)+lip+chin
 }
 function at(x,y){
  const f=section(y,2),b=section(y,3),r=x/width(y)
  return (f+b)*.5+(f-b)*.5*sqrt(max(0,1-r*r))+relief(x,y)
 }
 function scalp(y,a){
  const x=width(y)*sin(a),c=cos(a),f=section(y,2),b=section(y,3)
  return [x,y,(f+b)*.5+(f-b)*.5*c+(c>=0?relief(x,y):0)]
 }
 return {width,at,elder,relief,scalp}
}
function base(head,i,skin,contour,jaw,action){
 const mat=skin.clone()
 mat.vertexColors=true;mat.side=T.DoubleSide
 mat.roughness=contour.elder?.814:.77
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
    float lip=tissue(q,vec2(.022,.082),vec2(.025,.011));
    float chin=(1.-smoothstep(.061,.093,p.y));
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
   objectNormal=normalize(objectNormal-vec3(dot(objectNormal,dx),dot(objectNormal,dy),0.));
  `).replace('#include <begin_vertex>',`
   #include <begin_vertex>
   // Evaluate the glossier T-zone in head space so it remains fixed
   // under jaw motion and does not smear over the separate ear patches.
   float frontal=smoothstep(.077,.10,position.z);
   float nose=(1.-smoothstep(.008,.022,abs(position.x)))*(1.-smoothstep(.022,.047,abs(position.y-.129)));
   float brow=(1.-smoothstep(.014,.048,abs(position.x)))*(1.-smoothstep(.013,.034,abs(position.y-.185)));
   skinOil=frontal*max(nose,.6*brow);
   transformed+=muscleOffset(position);
   vec2 p=vec2(abs(position.x),position.y);
   muscleCrease=frontal*(
      faceAction.x*.32*tissue(p,vec2(.008,.177),vec2(.0024,.013))+
      faceAction.y*.28*tissue(p,vec2(.033,.135),vec2(.025,.0028))+
      (faceAction.y*.23+faceAction.z*.13)*tissue(p,vec2(.022+.52*(.102-p.y),.094),vec2(.0037,.017)));

  `)
  s.fragmentShader='varying float skinOil; varying float muscleCrease;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor*=1.-.284*skinOil;
  `).replace('#include <opaque_fragment>',`
   float rim=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   outgoingLight*=1.-muscleCrease;
   outgoingLight+=diffuseColor.rgb*vec3(.112,.038,.026)*rim*rim;
   #include <opaque_fragment>`)
 }
 const {width,at,elder}=contour
 const stubble=elder?0:i===0?.138:i===1||i===4||i===7?.235:.105
 const hairstyle=hairStyle(i,elder)
 let radius,front,back
 patch(head,mat,elder?116:92,elder?106:72,(u,v,k)=>{
  const y=.016+.259*v,q=2*u-1
  // More samples around the nose and eyes than under the hair.
  const a=PI*(.415*q+.585*q*q*q)
  if(!k){radius=width(y);front=section(y,2);back=section(y,3)}
  const x=radius*sin(a),d=abs(x),c=cos(a)
  const z=(front+back)*.5+(front-back)*.5*c+(c>=0?contour.relief(x,y):0)
  const lid=soft(d-.033,y-.148,.024,.012)
  const under=soft(d-.034,y-.136,.022,.006)
  const blush=soft(d-.046,y-.12,.023,.016)+.73*soft(d,y-.111,.02,.011)
  const groove=soft(d-.012,y-.105,.007,.003)+.39*soft(d-.023,y-.083,.009,.009)
  const beard=soft(d,y-.047,.075,.022)+.6*soft(d,y-.093,.022,.005)
  const down=soft(d,y-.067,.022,.004)
  const line=elder?.184*soft(d-.021+.405*(y-.096),y-.087,.0039,.02)
   +.149*soft(d-.033,y-.126-.57*(d-.033)**2,.021,.0027)
   +.112*soft(d-.056,y-.144+.38*(d-.047),.01,.0017)
   +.114*soft(d-.056,y-.141+.64*(d-.047),.01,.0016)
   +.134*soft(d-.028+.112*(y-.073),y-.071,.003,.011)
   +.094*soft(d,y-.179-.0013*sin(137*d),.045,.0018)
   +.085*soft(d,y-.188-.0014*sin(129*d),.049,.0016)
   +.078*soft(d-.051,y-.106,.0026,.0026):0
  const hue=max(0,c)*blush*(elder?1.66:1),shade=max(0,c)*(.29*lid+.087*under+.38*groove+.11*down+stubble*beard+line)
  // Keep the cheeks warm, with cooler temples, a hint of beard shadow,
  // and an occluded upper forehead just under the hairline.
  const temple=soft(d-.064,y-.148,.016,.04)*max(0,c)
  const jawShade=max(0,c)*stubble*beard
  const scalp=hairHeight(a,i,elder,hairstyle)
  const hairShadow=bell(y-scalp,.0075)*(.085+.046*sin(65*a+i)**2)
  const grain=(.5+.5*sin(847*x+91*y)*cos(631*y-32*x))
  const freckle=soft(d-.042,y-.128,.027,.022)*Math.max(0,sin(1861*x+611*y)*cos(1713*y-112*x))**5
  const beardRoots=jawShade*(.075+.14*grain)
  const ao=1-shade-hairShadow-beardRoots-.11*temple-.12*soft(d-.032,y-.153,.023,.012)*max(0,c)-.08*soft(d-.012,y-.105,.008,.004)*max(0,c)-.22*bell(y-.021,.016)-.066*bell(y-.219,.024)-.06*freckle
  return [x,y,z,ao+.038*hue-.135*jawShade,ao-.105*hue,ao-.079*hue+.054*jawShade+.025*temple]
 },true)
 for(const sign of [-1,1]){
  // Helix, antihelix and concha share one continuous surface.
  patch(head,mat,32,13,(u,v)=>{
   const a=2*PI*u,up=sin(a),fore=cos(a)
   const z=-.002+.0155*fore*v-.0054*up*v
   const y=.13+.027*up*v
   const rim=bell(v-.83,.124),ridge=bell(v-.49,.141)*(.51-.47*fore)
   const bowl=bell(v,.4),edge=bell(v-1,.08)
   const x=width(.13)-.001+.0054+.0068*rim+.0085*ridge-.0029*bowl-.021*edge-.27*z-.0046*up*up*v*v
   const shade=.91-.43*bowl-.08*bell(v-.66,.095)
   return [sign*x,y,z,shade+.055,shade*.76,shade*.72]
  })
  patch(head,mat,14,6,(u,v)=>{
   const q=u*2-1,x=sign*(.0093+.0037*q)
   const y=.1056-.0008*q+.0013*(2*v-1)*sqrt(1-q*q)
   const tone=.087+.22*q*q+.16*v
   return [x,y,at(x,y)+.00041,tone,tone*.56,tone*.55]
  })
 }
}
function eyesAndBrows(head,i,skin,hair,{at,elder}){
 const eyes=[],brows=[]
 const detail=new T.MeshStandardMaterial({vertexColors:true,roughness:.483,side:T.DoubleSide})
 const {r,g,b}=skin.color
 for(const side of [-1,1]){
  const x=side*(.0321+.0012*sin(2.13*i)),y=.146
  const eye=group(head,x,y,0);eyes.push(eye)
  const slant=elder?-.0021:.00062+.00119*sin(i*1.84+.83+side*.48),size=elder?.86:i===0?.91+.043*side:.95+.08*sin(i*1.7+side*.21)
  function outline(q,t){
   const curve=powArch(q)
   return slant*q+size*curve*lerp(-.00335,.00445,t)+.00047*q
  }
  function powArch(q){return max(0,1-q*q)**.74}
  patch(eye,detail,36,12,(u,v)=>{
   const q=u*2-1,dx=side*q*.0156,dy=outline(q,v)
   const z=at(x+dx,y+dy)+.0017+.0031*powArch(q)*sin(PI*v)
   const xI=dx-side*.00032, yI=dy-.00073
   const r=Math.hypot(xI,yI), stria=.5+.5*sin(33*Math.atan2(yI,xI)+8*r/.006)
   const iris=saturate((.00615-r)*2300),pupil=saturate((.00326-r)*2300)
   const light=(.81-.42*v*v-.25*q*q)
   const brown=.017+(.048+.024*stria)*bell(r-.0042,.0013)*(.97-v)
   const glint=soft(dx+.0019,dy-.0022,.00086,.00094)+.32*soft(dx-.0023,dy-.00068,.00073,.00078)
   const a=lerp(.73*light,lerp(brown,.009,pupil),iris)+.88*glint
   return [dx,dy,z,a,a*(.982-.40*iris)+glint*.48,a*(.946-.54*iris)+glint*.64]
  })
  for(const upper of [false,true]){
   patch(eye,detail,22,5,(u,v)=>{
    const q=u*2-1,dx=side*q*.0156,curve=powArch(q)
    const dy=outline(q,+upper)+(upper?1:-1)*(.0045*v-.00029)*curve
    const z=at(x+dx,y+dy)+.0008+.0011*cos(v*PI*.8)+.0003*curve
    const lash=upper?.84*(1-saturate(v*5.2)):.13*(1-v)
    const crease=1-(upper?.27:.13)*bell(v-.74,.13)
    return [dx,dy,z,lerp(r*crease,.026,lash),lerp(g*.89*crease,.014,lash),lerp(b*.91*crease,.013,lash)]
   })
  }
  const brow=group(head,x,.163,0);brows.push(brow)
  const base=new T.Color(elder?0x796559:hair)
  patch(brow,detail,28,5,(u,v)=>{
   const dx=side*lerp(-.018,.028,u)
   const arch=.001+(elder?.0068:.0045)*sin(PI*.97*u)-.004*u*u*u+.0015*sin(i)*u
   const thick=(elder?.72:1)*(.0037-.002*u)*sin(PI*u)**.31
   const dy=arch+(v*2-1)*thick+.00029*sin(62*u+v)
   const z=at(x+dx,.163+dy)+.0014+.00064*sin(PI*v)
   const fade=.45*max(abs(2*v-1)**6,abs(2*u-1)**7)
   return [dx,dy,z,lerp(base.r*1.46,r,fade),lerp(base.g*1.46,g,fade),lerp(base.b*1.46,b,fade)]
  })
 }
 return {eyes,brows}
}

function lips(head,i,skin,{at,elder}){
 const lip=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.468})
 const upper=group(head),lower=group(head),inside=group(head,0,.081,0),{r,g,b}=skin.color
 const h=elder?.022:.0252+.0019*cos(i*2)
 const line=q=>.081+.00088*cos(PI*q*2)-(elder?.0008:.00165)*q*q+.00047*sin(i*1.7)*q
 patch(inside,lip,28,8,(u,v)=>{
  const q=2*u-1,x=h*q,shape=1-q*q
  const dy=(v-1)*.0097*shape-.00122*q*q
  const z=at(x,line(q))+.0011+.0019*shape
  const tooth=v>.867&&abs(q)<.76?.35*(.88+.12*cos(5*PI*q)**2):0
  return [x,dy,z,.043+tooth,.008+tooth*.914,.009+tooth*.801]
 })
 for(const top of [false,true]){
  patch(top?upper:lower,lip,28,8,(u,v)=>{
   const q=2*u-1,x=q*h
   const shape=(1-q*q)**.78,thickness=(elder?.95:1)*(top?.0033+.0016*bell(abs(q)-.31,.19):.0048)
   const y=line(q)+(top?1:-1)*shape*(v*thickness+.00024)
   const z=at(x,y)+shape*(.00135+.0018*sin(PI*v)-.00116*v*v)+.00015
   const amount=(1-.7*(v**3))*shape**.41
   const shade=(1-.26*bell(v,.125))*(top?.91:1)
   return [x,y,z,r*(1-(elder?.04:.16)*amount)*shade,g*(1-(elder?.75:.48)*amount)*shade,b*(1-(elder?.54:.34)*amount)*shade]
  })
 }
 return {inside,upper,lower}
}

const rounds=new Set([8,9,10,11,12,13,14,15,16,17])
export function features(head,i,w,skin,hair,elder=false){
 const contour=contours(i,w,elder),jaw={value:0},action={value:new T.Vector3()}
 base(head,i,skin,contour,jaw,action)
 const {eyes,brows}=eyesAndBrows(head,i,skin,hair,contour)
 const {inside,upper,lower}=lips(head,i,skin,contour)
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
  const shut=max(reaction*.91,blink)
  // Smooth action-unit changes across separate facial muscles. A blow
  // lifts the cheeks, closes the lids and opens the jaw independently.
  const furrow=saturate(power*.84+reaction*.47+(talk?.095+.18*speech:0))
  const press=saturate((1-open)*(power*.64+reaction*.33+(talk?.19:0)))
  action.value.x=lerp(action.value.x,furrow,ease)
  action.value.y=lerp(action.value.y,reaction,ease)
  action.value.z=lerp(action.value.z,press,ease)
  for(let j=0;j<eyes.length;j++){
   eyes[j].scale.y=max(.075,1-shut-.24*power)
   eyes[j].position.y=.146+.0018*action.value.y-.0016*action.value.x
   eyes[j].rotation.z=(j?1:-1)*(.025*sin(.78*time+i)-.035*reaction)
   brows[j].rotation.z=(j?1:-1)*(.147*action.value.x-.11*reaction+.031*speech)
   brows[j].position.y=.163-.0029*action.value.x-.0018*reaction+(elder?.0036:.0015)*speech
  }
  inside.scale.y=.022+open
  inside.scale.x=1-.13*round*open+.052*action.value.y
  inside.position.y=.0812-.0009*action.value.z
  upper.position.y=.0011*open-.00085*action.value.z
  upper.position.z=.00075*action.value.z
  lower.position.y=-.00835*open+.0007*action.value.z
  lower.position.z=.00099*open+.001*action.value.z
  upper.scale.x=lower.scale.x=1-.081*round*open+.036*action.value.y
 }
}
