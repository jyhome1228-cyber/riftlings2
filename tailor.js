import * as T from 'three'
import {portrait,skinMat,fabric} from './human.js'
import {form,panel} from './detail.js'
const {sqrt,max,abs,exp}=Math
const {lerp,clamp}=T.MathUtils
const leather=new T.MeshPhongMaterial({color:0x201e20,specular:0x514a4a,shininess:21})
const soles=new T.MeshLambertMaterial({color:0x101317})
const thread=new T.MeshPhongMaterial({color:0x242326,shininess:16,specular:0x3e3b33})
const horn=new T.MeshPhongMaterial({color:0x26232a,shininess:23,specular:0x827567})
const shade=new T.MeshLambertMaterial({color:0x171a20,side:T.DoubleSide})
const shades=[0xe2aa88,0xcc9576,0xeabc9f,0xe3a68c,0xd79c75,0xc48768,0xe1ac92,0xc39278]
const hair=[0x211d20,0x443c39,0x322521,0x2a2220,0x413634,0x29201f,0x332424,0x302c2c]
const ties=[0x324873,0x662f39,0x30394c,0x684546,0x2b4355,0x713b34,0x3e4940,0x2d384d]

// Bake soft occlusion into the wool. A shared vertex colour layer keeps
// the lapels and seam shadows tintable when the player changes floors.
function clothShade(mesh,shade){
 const geo=mesh.geometry,position=geo.attributes.position
 const tint=new T.BufferAttribute(new Float32Array(position.count*3),3)
 for(let k=0;k<position.count;k++){
  const v=shade(position.getX(k),position.getY(k),position.getZ(k),k)
  tint.setXYZ(k,v,v,v)
 }
 geo.setAttribute('color',tint)
 return mesh
}
const crease=(x,width)=>exp(-((x/width)**2))

function piping(group,material,r,points){
 const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const mesh=new T.Mesh(new T.TubeGeometry(line,points.length*2,r,4),material)
 if(material.vertexColors)clothShade(mesh,()=>.69)
 group.add(mesh)
}

// A pair of morph targets on each side lets the jacket tails ride up over either
// thigh without moving the lapels or buttons. This is a separate animated
// mesh, so leave its morph data out of the fixed-geometry batches.
function tails(torso,suit,profile){
 const pivot=new T.Object3D()
 torso.add(pivot)
 const hem=form(pivot,suit,profile,32),geo=hem.geometry,vertices=geo.attributes.position
 clothShade(hem,(x,y,z)=>.97-.19*crease(y+.06,.006)-.22*crease(z,.049))
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([j,side])=>{
  const delta=new Float32Array(vertices.count*3)
  for(let k=0;k<vertices.count;k++){
   const x=vertices.getX(k),y=vertices.getY(k),z=vertices.getZ(k)
   const weight=clamp(.5+j*x*7,0,1)*clamp(.77+side*z*4.9,0,1)
   const fold=weight*clamp((.091-y)/.149,0,1)
   delta[3*k]=j*.006*fold
   delta[3*k+1]=.128*fold
   delta[3*k+2]=side*.032*fold
  }
  return new T.BufferAttribute(delta,3)
 })
 hem.updateMorphTargets()
 const axis=new T.Vector3(),inverse=new T.Quaternion()
 return (thigh,j)=>{
  axis.set(0,-1,0).applyQuaternion(thigh.quaternion).applyQuaternion(inverse.copy(torso.quaternion).invert())
  const k=j<0?0:1
  hem.morphTargetInfluences[k]=clamp(axis.z+.36*axis.y+.16*abs(axis.x),0,1)
  hem.morphTargetInfluences[k+2]=clamp(-axis.z+.20*axis.y,0,1)
 }
}

function jacket(torso,suit,skin,shirt,tie,waist,chest,oval){
 const profile=[
  [-.058,.208*waist,.143],[-.057,.215*waist,.154],[-.047,.214*waist,.155],
  [.014,.205*waist,.15],[.091,.18*waist,.14],[.168,.168*waist,.128],
  [.193,.168*waist,.128],[.202,.17*waist,.131],[.219,.173*waist,.131],
  [.282,.19*chest,.14],[.374,.207*chest,.149],[.426,.213*chest,.147],
  [.479,.23,.134],[.506,.24,.122],[.531,.229,.115],[.552,.199,.104],
  [.565,.155,.095],[.579,.108,.085],[.587,.068,.071]
 ]
 const drape=tails(torso,suit,profile.slice(0,5))
 const base=form(torso,suit,profile.slice(4),32)
 clothShade(base,(x,y,z)=>{
  const side=crease(z,.055)
  const lapel=z>0?crease(abs(x)-.571*(y-.219),.04):0
  return .97-.32*side-.22*lapel-.23*crease(y-.562,.075)*crease(x,.108)
 })
 function front(x,y){
  let k=1
  while(k<profile.length-1&&profile[k][0]<y)k++
  const a=profile[k-1],b=profile[k],t=clamp((y-a[0])/(b[0]-a[0]),0,1)
  const w=lerp(a[1],b[1],t),d=lerp(a[2],b[2],t)
  return d*sqrt(max(0,1-(x/w)**2))
 }
 // Preserve a column of skin inside the collar even in full head turns.
 form(torso,skin,[[.536,.079,.072,-.012],[.59,.064,.065,-.01],[.638,.059,.061,-.008],[.678,.065,.069]])
 form(torso,shirt,[[.536,.089,.089,-.007],[.579,.076,.077,-.008],[.60,.071,.071,-.008],[.602,.064,.065,-.008]])
 const cut=(mat,rows,tint)=>{
  const strip=panel(torso,mat,rows,front)
  if(mat===suit)clothShade(strip,(_,y,z,k)=>tint??(1.12+.092*crease(k%9-2,1.32)-.25*crease(k%9-8,.87)))
 }
 const bib=(mat,rows)=>cut(mat,rows.map(([y,w,z,f])=>[y,-w,w,z,f]))
 bib(shirt,[[.214,.002,.004],[.282,.023,.004],[.374,.05,.004],[.426,.065,.004],[.479,.075,.004],[.506,.08,.004],[.531,.079,.004],[.552,.078,.004],[.565,.074,.004],[.579,.061,.007],[.594,.048,.006]])
 bib(tie,[[.219,.004,.006],[.282,.028,.007,.002],[.374,.028,.008,.003],[.426,.023,.008,.003],[.479,.019,.008,.004],[.506,.014,.009],[.526,.011,.008],[.53,.013,.011,.004],[.548,.026,.013,.005],[.56,.024,.011,.003],[.565,.019,.009],[.58,.014,.009]])
 for(const j of [-1,1]){
  const strip=(mat,rows,tint)=>cut(mat,rows.map(([y,a,b,z,f])=>[y,a*j,b*j,z,f]),tint)
  strip(suit,[[.219,.004,.006,.006],[.282,.048,.054,.007],[.374,.096,.102,.007],[.426,.124,.13,.007],[.472,.149,.155,.008],[.482,.112,.121,.008],[.503,.151,.158,.007],[.531,.134,.141,.006],[.552,.117,.124,.006],[.565,.098,.102,.006]],.46)
  strip(suit,[[.215,-.001,.005,.009],[.282,.016,.05,.012,.003],[.374,.041,.098,.012,.004],[.426,.056,.126,.012,.005],[.472,.066,.151,.013,.005],[.482,.068,.115,.012,.005],[.503,.074,.154,.013,.005],[.531,.078,.137,.01,.004],[.552,.077,.12,.01,.003],[.565,.07,.10,.009],[.578,.057,.071,.006]])
  strip(shirt,[[.492,.045,.047,.021],[.507,.033,.060,.019,.003],[.531,.022,.076,.018,.004],[.552,.018,.085,.016,.005],[.567,.008,.08,.013,.004],[.578,.004,.07,.012,.003],[.599,.001,.063,.003]])
  const inner=.076*waist,outer=.166*waist
  strip(shade,[[.121,inner,outer,.004],[.127,inner,outer,.004]])
  strip(suit,[[.093,inner+.008,outer-.009,.005],[.10,inner,outer,.008],[.12,inner,outer,.009],[.124,inner,outer,.006]])
  if(j===1)strip(suit,[[.398,.093,.165,.005],[.407,.093,.165,.009],[.412,.093,.165,.006]])
 }
 for(const y of [.148,.221])oval(torso,horn,0,y,front(0,y)+.009,.019,.019,.009)
 const centre=profile.slice(4,-1).map(([y,w,d])=>[0,y,-d])
 piping(torso,suit,.00172,centre)
 piping(torso,suit,.002,[[-.006,.218,.142],[-.007,.173,.131],[-.009,.091,.142]])
 for(const j of [-1,1]){
  const side=profile.slice(4,12).map(([y,w,d])=>[j*w*.924,y,-d*.38])
  piping(torso,suit,.0015,side)
 }
 return drape
}

function dressShoe(shoe){
 form(shoe,soles,[[-.061,.001,.002,.058],[-.06,.051,.115,.056],[-.055,.057,.13,.055],[-.043,.058,.132,.055],[-.04,.056,.13,.055]],16)
 form(shoe,leather,[[-.044,.057,.129,.055],[-.031,.056,.127,.055],[-.018,.055,.122,.053],[-.007,.054,.113,.044],[.006,.053,.087,.018],[.02,.052,.078,.007],[.036,.051,.067,-.002],[.056,.047,.058,-.005],[.062,.04,.044,-.008],[.064,.002,.003,-.008]],16)
 for(let k=0;k<4;k++){
  const y=.013+k*.009,z=.098-k*.009
  piping(shoe,thread,.0023,[[-.026,y,z-.011],[0,y+.002,z],[.026,y,z-.011]])
 }
}
function palm(hand,j,skin,group,oval){
 const fingers=group(hand,0,-.09,0)
 const tips=group(fingers,0,-.035,0),thumb=group(hand,-j*.025,-.055,.04)
 form(hand,skin,[[-.104,.012,.026],[-.099,.024,.038],[-.087,.029,.043],[-.061,.029,.045],[-.042,.03,.041],[-.019,.026,.033],[.018,.03,.034],[.038,.022,.025]],12)
 for(let f=0;f<4;f++){
  const z=(f-1.5)*.0207,length=[.061,.076,.083,.074][f],s=[.84,.97,1,.97][f]
  oval(hand,skin,.012*j,-.089,z,.03*s,.029*s,.022*s)
  oval(fingers,skin,0,-.015,z,.023*s,.053*s,.022*s)
  oval(tips,skin,0,-.008,z,.022*s,length*.46,.021*s)
  oval(tips,skin,-j*.005,-.008-length*.25,z,.019*s,length*.38,.019*s).rotation.z=-j*.47
 }
 oval(hand,skin,-j*.018,-.052,.033,.035,.068,.035).rotation.x=-.326
 oval(thumb,skin,0,-.019,0,.026,.059,.026)
 function close(){
  const grip=clamp(abs(fingers.rotation.z)/2.15,0,1)
  tips.rotation.z=-j*(.19+.834*grip)
  thumb.position.y=-.055-.015*grip
  thumb.rotation.x=-.095+1.22*grip
  thumb.rotation.z=-j*(.19+.143*grip)
 }
 return {fingers,close}
}

export function dressActor({body,torso,head,oval,group,coat,i}){
 const index=i%8
 // The roster reuses rigs across floors and changes only their suit colour.
 const base=fabric(coat),suit=base.clone()
 suit.onBeforeCompile=base.onBeforeCompile
 suit.vertexColors=true
 const skin=skinMat(shades[index]),shirt=fabric(i%3===2?0xcddae2:0xf1eee6)
 const tie=fabric(ties[index]),pants=fabric(i?[0x383c45,0x2e3844,0x3e3936][i%3]:0x1c2b40)
 const waist=[1,1.124,.95,.947,1.04,1.065,.937,1.097][index]
 const chest=[1.01,1.065,.981,.965,1.04,1,.96,1.048][index]
 const drape=jacket(torso,suit,skin,shirt,tie,waist,chest,oval)
 oval(body,pants,0,-.016,-.005,.364*waist,.193,.235)
 oval(head,skin,0,.035,-.008,.116,.137,.117)
 const expression=portrait(head,i,skin,hair[index])
 const limbs=[]
 for(const j of [-1,1]){
  const arm=group(torso,j*.218,.505,0),elbow=group(arm,0,-.31),hand=group(elbow,0,-.29)
  const thigh=group(body,j*.108,0),knee=group(thigh,0,-.432)
  const shoe=group(knee,0,-.417,0)
  // Rounded, nested ends bridge the joint without separate elbow or knee balls.
  const fit=(node,mat,rows,s=1)=>{
   const mesh=form(node,mat,rows.map(([y,w,d,z,x,fold])=>[y,w*s,d*s,z,x*j||0,fold]),16)
   if(mat===suit)clothShade(mesh,(x,y,z)=>.985-.25*crease(x*j+.058,.031)-.124*crease(y+.27,.014))
  }
  fit(arm,suit,[
   [-.362,.004,.004],[-.352,.033,.034],[-.328,.051,.053],[-.306,.056,.057],[-.291,.057,.061,-.003,0,.002],
   [-.272,.055,.059],[-.26,.059,.064,-.003,0,.002],[-.242,.058,.061],[-.196,.06,.067],
   [-.124,.067,.077,.003],[-.066,.074,.082,0,-.005],[-.023,.079,.087,0,-.008],
   [.011,.078,.088,0,-.01],[.038,.067,.072,0,-.015],[.056,.049,.055,0,-.023],[.066,.015,.017,0,-.033],[.067,.001,.001,0,-.033]
  ],chest)
  fit(elbow,suit,[
   [-.272,.037,.038],[-.27,.049,.052],[-.263,.05,.052],[-.216,.05,.054],[-.164,.052,.058],[-.112,.057,.063,.003],
   [-.073,.06,.065,.004],[-.056,.058,.061],[-.041,.061,.064,0,0,.002],[-.022,.059,.063,-.002,0,.001],
   [0,.055,.058],[.025,.047,.053],[.045,.033,.038],[.054,.001,.002]
  ],chest)
  fit(elbow,shirt,[[-.292,.028,.032],[-.289,.041,.043],[-.26,.044,.046]])
  for(let f=0;f<3;f++)oval(elbow,horn,j*.049*chest,-.248+f*.017,-.009,.007,.012,.012)
  const {fingers,close}=palm(hand,j,skin,group,oval)
  function curl(){close();drape(thigh,j)}
  fit(thigh,pants,[
   [-.502,.003,.004],[-.492,.036,.041],[-.474,.055,.06],[-.453,.066,.07],[-.427,.069,.076],
   [-.408,.069,.076,0,0,.002],[-.389,.072,.079],[-.324,.078,.088,.002,-.003],
   [-.221,.087,.102,.006,-.005],[-.142,.091,.105,.002,-.011],[-.072,.094,.109,-.004,-.014],
   [-.023,.093,.105,-.002,-.017],[.024,.09,.102,0,-.014],[.058,.062,.073,0,-.014],[.076,.003,.005]
  ],chest)
  fit(knee,pants,[
   [-.397,.043,.055,-.006],[-.393,.058,.069,-.005],[-.382,.059,.072,-.004,0,.002],
   [-.363,.054,.063,-.004],[-.349,.059,.066,-.004,0,.003],[-.326,.055,.064,-.005],
   [-.258,.058,.068,-.008],[-.166,.067,.077,-.013],[-.126,.069,.079,-.012],
   [-.076,.066,.075,-.006],[-.051,.07,.077,-.004,0,.002],[-.033,.067,.074],
   [-.014,.071,.079,.001,0,.002],[.007,.069,.077],[.036,.056,.062],[.057,.034,.041],[.068,.003,.006]
  ],chest)
  dressShoe(shoe)
  limbs.push({shoe,j,arm,elbow,hand,fingers,thigh,knee,curl})
 }
 return {limbs,expression,suit}
}
