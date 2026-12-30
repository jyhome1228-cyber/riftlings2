import {fittedShell} from './apparel.js'
import {articulatedHand} from './hands.js'
import * as T from 'three'
import {portrait,skinMat,fabric} from './human.js'
import {form,panel} from './detail.js'
import {dermis} from './portrait-surfaces.js'
const {sqrt,max,abs,exp}=Math
const {lerp,clamp}=T.MathUtils
const soles=new T.MeshLambertMaterial({color:0x101317})
const thread=new T.MeshPhongMaterial({color:0x242326,shininess:16,specular:0x3e3b33})
const horn=new T.MeshPhongMaterial({color:0x26232a,shininess:23,specular:0x827567})
const shade=new T.MeshLambertMaterial({color:0x171a20,side:T.DoubleSide})
const shades=[0xdab19a,0xc49b80,0xe1bba4,0xdcb09b,0xd2a184,0xbf9076,0xe0bda8,0xc49b86]
const hair=[0x211d20,0x443c39,0x322521,0x2a2220,0x413634,0x29201f,0x332424,0x302c2c]
const ties=[0x324873,0x662f39,0x30394c,0x684546,0x2b4355,0x713b34,0x3e4940,0x2d384d]

// Reuse the fine non-directional grain on the polished leather.
const leather=new T.MeshStandardMaterial({color:0x211e20,roughness:.418,
 normalMap:dermis.normalMap,roughnessMap:dermis.roughnessMap,normalScale:new T.Vector2(.42,.42)})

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

// Keep yarns parallel along a sleeve or jacket, even as the cross
// sections narrow. Whole wraps place the join at the back of the garment.
function alignWarp(mesh,cols,wraps){
 const uv=mesh.geometry.attributes.uv
 for(let k=0;k<uv.count;k++)uv.setX(k,(k%(cols+1))/cols*wraps/mesh.material.map.repeat.x)
}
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
 alignWarp(hem,32,3)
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

function jacket(torso,suit,skin,shirt,tie,waist,chest,oval,elder){
 const profile=[
  [-.058,.199*waist,.135],[-.057,.205*waist,.148],[-.047,.207*waist,.149],
  [.014,.193*waist,.142],[.091,.175*waist,.139],[.168,.165*waist,.132],
  [.193,.166*waist,.132],[.202,.167*waist,.133],[.219,.171*waist,.136],
  [.282,.185*chest,.147],[.343,.199*chest,.152],[.374,.206*chest,.157],[.426,.209*chest,.151],
  [.479,.216,.137,-.006],[.506,.214,.124,-.006],[.531,.203,.108,-.009],[.552,.177,.096,-.009],
  [.565,.13,.087,-.008],[.579,.095,.078,-.007],[.587,.063,.066,-.007]
 ]
 if(elder)for(const row of profile){
  row[1]*=1-.118*clamp((row[0]-.426)/.079,0,1)
  // Rounded upper back, with the forward neckline shaped into the same
  // surface as the yoke. Keep the waist and animated tails in place.
  const curve=crease(row[0]-.422,.105)
  row[3]=-.034*curve
  row[2]+=.034*curve
 }
 const drape=tails(torso,suit,profile.slice(0,5))
 // Folds originate at the fastened button, shoulder seam, and lower
 // back. Increase ring density only on the jacket, not on every prop.
 const relief=(y,s,c)=>{
  const waist=crease(y-.206+.058*Math.abs(s),.071)
  const shoulder=crease(y-.479+.039*Math.abs(s),.04)
  const back=c<0?crease(y-.272,.135):0
  const fold=(c>0?(.6+.4*clamp(Math.abs(s)*3,0,1)):1)*.0031*waist*Math.sin(108*y+4.2*Math.abs(s))+
    .0035*shoulder*Math.sin(142*y+3*s)+
    .0023*back*Math.sin(65*y-3.7*s)
  const press=.0029*waist*crease(Math.abs(s)-.41,.31)*Math.cos(127*y-5.5*Math.abs(s))
  return [fold,press]
 }
 const fine=[]
 for(let k=4;k<profile.length-1;k++){
  const a=profile[k],b=profile[k+1],steps=Math.max(1,Math.ceil((b[0]-a[0])/.011))
  for(let t=0;t<steps;t++)fine.push(Array.from({length:4},(_,c)=>lerp(a[c]||0,b[c]||0,t/steps)))
 }
 fine.push(profile.at(-1))
 const base=form(torso,suit,fine,36,relief)
 alignWarp(base,36,3)
 clothShade(base,(x,y,z)=>{
  const side=crease(z,.055)
  const lapel=z>0?(elder?crease(x,.014):crease(abs(x)-.571*(y-.219),.04)):0
  const seam=z<0?crease(x,.012)+.62*crease(abs(x)-.161,.018):0
  const gather=crease(y-.217+.32*abs(x),.017)*crease(x,.127)
  const tension=crease(y-.231+.22*abs(x),.055)*(.045+.042*Math.sin(y*122+abs(x)*31))
  return .982-.32*side-.31*lapel-.12*seam-.107*gather-tension-.25*crease(y-.562,.075)*crease(x,.108)
 })
 function front(x,y){
  let k=1
  while(k<profile.length-1&&profile[k][0]<y)k++
  const a=profile[k-1],b=profile[k],t=clamp((y-a[0])/(b[0]-a[0]),0,1)
  const w=lerp(a[1],b[1],t),d=lerp(a[2],b[2],t)
  const s=clamp(x/w,-1,1),c=sqrt(max(0,1-s*s)),[fold,press]=relief(y,s,c)
  return lerp(a[3]||0,b[3]||0,t)+(d+fold+press)*sqrt(max(0,1-(x/(w+fold))**2))
 }
 // Preserve a column of skin inside the collar even in full head turns.
 if(elder)form(torso,skin,[[.536,.068,.062,-.012],[.585,.058,.061,-.006],[.622,.055,.052,-.011],[.637,.055,.048,-.014],[.656,.047,.039,-.017],[.684,.014,.021,-.024],[.686,.002,.002,-.024]])
 else form(torso,skin,[[.536,.075,.069,-.012],[.59,.057,.061,-.012],[.638,.052,.056,-.010],[.678,.061,.061,-.009]])
 form(torso,shirt,[[.536,.089,.089,-.007],[.579,.076,.077,-.008],[.60,.071,.071,-.008],[.602,.064,.065,-.008]])
 const cut=(mat,rows,tint)=>{
  const refined=[]
  for(let k=0;k<rows.length-1;k++){
   const a=rows[k],b=rows[k+1],n=Math.max(1,Math.ceil((b[0]-a[0])/.013))
   for(let t=0;t<n;t++)refined.push(Array.from({length:5},(_,j)=>lerp(a[j]||0,b[j]||0,t/n)))
  }
  refined.push(rows.at(-1))
  // The lapel and shirt sit above the finely sampled wool rather than
  // cutting through a raised fold between widely spaced panel vertices.
  const strip=panel(torso,mat,refined,(x,y)=>front(x,y)+.0026)

  if(mat===suit)clothShade(strip,(_,y,z,k)=>tint??(1.107+.166*crease(k%9-2,1.32)-.287*crease(k%9-8,.87)))
 }
 const bib=(mat,rows)=>cut(mat,rows.map(([y,w,z,f])=>[y,-w,w,z,f]))
 if(elder){
  // A bound-edge cleaning tunic, with a front zip instead of a tie.
  // The pocket and yoke are cut from the same cross sections as the body.
  const edging=fabric(0xa5dace),cotton=fabric(0x214450)
  bib(cotton,[[.093,.009,.005],[.169,.009,.004],[.216,.009,.006],[.282,.009,.005],[.374,.009,.005],[.426,.009,.005],[.48,.009,.006],[.549,.008,.003]])
  bib(shirt,[[.48,.002,.009],[.506,.034,.008],[.529,.049,.007],[.552,.072,.006],[.568,.083,.009],[.58,.074,.009],[.594,.055,.007]])
  bib(edging,[[.506,.029,.011],[.511,.034,.012]])
  for(const side of [-1,1]){
   const strip=(mat,rows)=>cut(mat,rows.map(([y,x,X,z,f])=>[y,x*side,X*side,z,f]))
   strip(edging,[[.473,0,.011,.009],[.51,.033,.052,.013,.003],[.556,.068,.093,.012],[.578,.06,.08,.008]])
   strip(cotton,[[.097,.057,.138,.004],[.112,.042,.154,.01,.004],[.193,.042,.151,.01,.007],[.202,.04,.154,.007]])
   strip(edging,[[.19,.039,.154,.015,.005],[.201,.039,.154,.014,.006]])
   const rows=[[.365,.07,.15,.005],[.39,.07,.15,.006]]
   if(side<0){
    strip(shirt,rows)
    strip(cotton,[[.371,.085,.138,.008],[.375,.085,.138,.009]])
    strip(cotton,[[.38,.085,.114,.008],[.383,.085,.114,.009]])
   }else{
    const terry=fabric(0xf8c082)
    strip(terry,[[.207,.063,.138,.005],[.236,.065,.133,.008,.004],[.255,.07,.128,.008,.004]])
    strip(terry,[[.137,.078,.128,.028,.006],[.181,.057,.14,.021,.009],[.208,.057,.14,.021,.006],[.219,.066,.136,.01]])
    strip(shirt,[[.146,.075,.133,.029,.007],[.151,.073,.133,.029,.007]])
   }
  }
  form(torso,edging,[[.411,.213,.185,-.034],[.426,.215,.183,-.034],[.433,.216,.182,-.034]],32)
  oval(torso,horn,0,.452,front(0,.452)+.009,.015,.042,.009)
  return drape
 }
 bib(shirt,[[.214,.002,.004],[.282,.019,.004],[.374,.042,.004],[.426,.056,.004],[.479,.066,.004],[.506,.071,.004],[.531,.071,.004],[.552,.072,.004],[.565,.069,.004],[.579,.059,.006],[.594,.048,.006]])
 bib(tie,[[.219,.004,.006],[.282,.024,.007,.002],[.374,.023,.008,.002],[.426,.023,.008,.003],[.479,.019,.008,.004],[.506,.014,.009],[.526,.011,.008],[.53,.013,.011,.004],[.548,.019,.012,.003],[.56,.02,.011,.003],[.565,.017,.009],[.58,.014,.009]])
 for(const j of [-1,1]){
  const strip=(mat,rows,tint)=>cut(mat,rows.map(([y,a,b,z,f])=>[y,a*j,b*j,z,f]),tint)
  strip(suit,[[.219,.004,.006,.006],[.282,.048,.054,.007],[.374,.096,.102,.007],[.426,.124,.13,.007],[.472,.149,.155,.008],[.482,.112,.121,.008],[.503,.151,.158,.007],[.531,.134,.141,.006],[.552,.117,.124,.006],[.565,.098,.102,.006]],.46)
  strip(suit,[[.215,-.001,.005,.009],[.282,.016,.05,.012,.003],[.374,.041,.098,.012,.004],[.426,.056,.126,.012,.005],[.472,.066,.151,.013,.005],[.482,.068,.115,.012,.005],[.503,.074,.154,.013,.005],[.531,.078,.137,.01,.004],[.552,.077,.12,.01,.003],[.565,.07,.10,.009],[.578,.057,.071,.006]])
  strip(shirt,[[.497,.044,.045,.011],[.514,.035,.052,.014,.003],[.535,.023,.059,.015,.004],[.553,.018,.071,.014,.003],[.568,.006,.073,.012,.003],[.581,.004,.065,.01,.003],[.599,.001,.059,.003]])
  const inner=.076*waist,outer=.166*waist
  strip(shade,[[.121,inner,outer,.004],[.127,inner,outer,.004]])
  strip(suit,[[.093,inner+.008,outer-.009,.005],[.10,inner,outer,.008],[.12,inner,outer,.009],[.124,inner,outer,.006]])
  if(j===1)strip(suit,[[.398,.093,.165,.005],[.407,.093,.165,.009],[.412,.093,.165,.006]])
 }
 for(const y of [.151,.229])oval(torso,horn,0,y,front(0,y)+.008,.014,.014,.006)
 const centre=profile.slice(4,-1).map(([y,w,d])=>[0,y,-d])
 piping(torso,suit,.00172,centre)
 piping(torso,suit,.002,[[-.006,.218,.142],[-.007,.173,.131],[-.009,.091,.142]])
 for(const j of [-1,1]){
  const side=profile.slice(4,12).map(([y,w,d])=>[j*w*.924,y,-d*.38])
  piping(torso,suit,.0015,side)
 }
 return drape
}

const canvas=new T.MeshStandardMaterial({color:0x474754,roughness:.87})
const foam=new T.MeshStandardMaterial({color:0xd3cec0,roughness:.78})
function workShoe(shoe){
 form(shoe,foam,[[-.061,.002,.003,.058],[-.06,.055,.118,.054],[-.053,.06,.13,.054],[-.036,.06,.13,.054],[-.028,.052,.117,.053]],20)
 form(shoe,canvas,[[-.038,.059,.13,.054],[-.02,.06,.126,.054],[0,.057,.11,.045],[.025,.052,.081,.021],[.044,.047,.063,0],[.052,.038,.043,0],[.053,.001,.001]],20)
 piping(shoe,foam,.0028,[[-.052,.005,.075],[-.033,.024,.084],[0,.031,.087],[.033,.024,.084],[.052,.005,.075]])
}
let shoeParts
function dressShoe(shoe){
 if(shoeParts){
  for(const piece of shoeParts)shoe.add(piece.clone())
  return
 }
 form(shoe,soles,[[-.061,.001,.002,.058],[-.06,.051,.115,.056],[-.055,.057,.13,.055],[-.043,.058,.132,.055],[-.04,.056,.13,.055]],16)
 form(shoe,leather,[[-.044,.057,.129,.055],[-.031,.056,.127,.055],[-.018,.055,.122,.053],[-.007,.054,.113,.044],[.006,.053,.087,.018],[.02,.052,.078,.007],[.036,.051,.067,-.002],[.056,.047,.058,-.005],[.062,.04,.044,-.008],[.064,.002,.003,-.008]],16)
 for(let k=0;k<4;k++){
  const y=.013+k*.009,z=.098-k*.009
  piping(shoe,thread,.0023,[[-.026,y,z-.011],[0,y+.002,z],[.026,y,z-.011]])
 }
 shoeParts=shoe.children.slice()
}
// Immutable cut profiles shared by the matching garment meshes.
const upperSleeve=[
 [-.362,.004,.004],[-.352,.033,.034],[-.328,.051,.053],[-.306,.052,.054,-.005],[-.291,.057,.061,-.003,0,.002],
 [-.272,.055,.059],[-.26,.059,.064,-.003,0,.002],[-.242,.058,.061],[-.196,.06,.067],
 [-.124,.058,.067,.003],[-.066,.061,.069,0,-.009],[-.023,.059,.070,0,-.017],
 [.011,.055,.067,0,-.021],[.038,.046,.055,0,-.026],[.056,.032,.040,0,-.029],[.066,.015,.017,0,-.033],[.067,.001,.001,0,-.033]
]
const lowerSleeve=[
 [-.272,.037,.038],[-.27,.049,.052],[-.263,.044,.048],[-.216,.05,.054],[-.164,.052,.058],[-.112,.052,.061,.003],
 [-.073,.06,.065,.004],[-.056,.058,.061],[-.041,.061,.064,0,0,.002],[-.022,.059,.063,-.002,0,.001],
 [0,.055,.058],[.025,.047,.053],[.045,.033,.038],[.054,.001,.002]
]
const upperLeg=[
 [-.502,.003,.004],[-.492,.036,.041],[-.474,.055,.06],[-.453,.066,.07],[-.427,.069,.076],
 [-.408,.069,.076,0,0,.002],[-.389,.072,.079],[-.324,.078,.088,.002,-.003],
 [-.221,.078,.093,.006,-.006],[-.142,.083,.10,.002,-.011],[-.072,.087,.103,-.004,-.014],
 [-.023,.093,.105,-.002,-.017],[.024,.09,.102,0,-.014],[.058,.062,.073,0,-.014],[.076,.003,.005]
]
const lowerLeg=[
 [-.397,.043,.055,-.006],[-.393,.058,.069,-.005],[-.382,.059,.072,-.004,0,.002],
 [-.363,.054,.063,-.004],[-.349,.059,.066,-.004,0,.003],[-.326,.055,.064,-.005],
 [-.258,.049,.062,-.008],[-.166,.058,.069,-.013],[-.126,.062,.072,-.012],
 [-.076,.066,.075,-.006],[-.051,.07,.077,-.004,0,.002],[-.033,.067,.074],
 [-.014,.071,.079,.001,0,.002],[.007,.069,.077],[.036,.056,.062],[.057,.034,.041],[.068,.003,.006]
]
export function dressActor({body,torso,head,oval,group,coat,i,role}){
 const elder=role==='clean'
 // Use uniform scaling about the soles, leaving bone directions and all
 // hinge assumptions in the same local frame as other characters.
 if(elder)body.parent.scale.setScalar(.91)
 const index=i%8
 // The roster reuses rigs across floors and changes only their suit colour.
 const base=fabric(coat),suit=base.clone()
 suit.onBeforeCompile=base.onBeforeCompile
 suit.vertexColors=true
 const skin=skinMat(elder?0xdeab8e:shades[index]),shirt=fabric(elder?0xeee9d7:i%3===2?0xcddae2:0xf1eee6)
 const handMat=elder?new T.MeshStandardMaterial({color:0xe06e86,roughness:.52}):skin
 const tie=fabric(ties[index]),pants=fabric(elder?0x2e414b:i?[0x383c45,0x2e3844,0x3e3936][i%3]:0x1c2b40)
 const waist=elder?1.095:[.985,1.124,.91,.947,1.09,1.065,.918,1.115][index]
 const chest=elder?.985:[1.015,1.075,.96,.965,1.06,1.015,.942,1.051][index]
 const drape=jacket(torso,suit,skin,shirt,tie,waist,chest,oval,elder)
 oval(body,pants,0,-.016,-.005,.364*waist,.193,.235)
 if(elder)oval(head,skin,0,.043,-.012,.103,.112,.112)
 else oval(head,skin,0,.035,-.008,.116,.137,.117)
 // Keep the jaw pivot and grip sockets in the original rig space.
 head.scale.set(i===0?.956:.949+.021*Math.cos(i*2),i===0?.932:.914+.016*Math.sin(i*3),i===0?.95:.929)
 const expression=portrait(head,i,skin,elder?0xb2b2ad:hair[index],elder)
 const limbs=[]
 for(const j of [-1,1]){
  const arm=group(torso,j*(elder?.195:.218),.505,0),elbow=group(arm,0,-.31),hand=group(elbow,0,-.29)
  const thigh=group(body,j*.108,0),knee=group(thigh,0,-.432)
  const shoe=group(knee,0,-.417,0)
  // Rounded, nested ends bridge the joint without separate elbow or knee balls.
  const fit=(node,mat,rows,s=1)=>{
   if(elder&&node===arm)s*=.91
   // Run a pressed crease down each trouser leg and soften the line
   // into diagonal folds close to the hinges, before computing normals.
   const leg=mat===pants,axis=node===thigh?-.432:node===arm?-.31:0
   const seam=leg||mat===suit?(y,side,front)=>{
    const d=y-axis,bend=crease(d,.105)
    return [.0021*bend*Math.sin(d*82+1.9*side*j),leg?.0048*(1-bend)*front**22:0]
   }:null
   const mesh=form(node,mat,rows.map(([y,w,d,z,x,fold])=>[y,w*s,d*s,z,x*j||0,fold]),16,seam)
   if(mat===suit||mat===pants)alignWarp(mesh,16,leg?2:1)
   if(mat===suit)clothShade(mesh,(x,y,z)=>.985-.25*crease(x*j+.058,.031)-.124*crease(y+.27,.014))
  }
  fittedShell(arm,elbow,suit,upperSleeve,lowerSleeve,j,chest*(elder?.93:1),'arm')
  if(!elder)fit(elbow,shirt,[[-.292,.028,.032],[-.289,.041,.043],[-.26,.044,.046]])
  if(elder){
   fit(elbow,handMat,[[-.307,.026,.029],[-.296,.035,.039],[-.274,.044,.048],[-.261,.051,.054],[-.243,.053,.055],[-.231,.052,.054],[-.218,.055,.058],[-.201,.056,.058],[-.198,.057,.061],[-.187,.057,.061],[-.185,.042,.043]])
   fit(elbow,shirt,[[-.197,.058,.063],[-.192,.058,.063]])
  }else for(let f=0;f<4;f++)oval(elbow,horn,j*.046*chest,-.25+f*.014,-.009,.005,.008,.009)
  const {fingers,close,thumb}=articulatedHand(hand,j,handMat,group)
  function curl(){close();drape(thigh,j)}
  fittedShell(thigh,knee,pants,upperLeg,lowerLeg,j,chest,'leg')
  if(elder)workShoe(shoe)
  else dressShoe(shoe)
  limbs.push({shoe,j,arm,elbow,hand,fingers,thumb,thigh,knee,curl})
 }
 return {limbs,expression,suit}
}
