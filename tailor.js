import {fittedShell} from './apparel.js'
import {articulatedHand} from './hands.js'
import * as T from 'three'
import {portrait,skinMat,neckMat,fabric} from './human.js'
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

// A shirt, silk tie and wool jacket use the same thread atlas, but the
// pressed cotton and the knot catch light on very different scales.
const shirting=new Map(),silk=new Map(),trousers=new Map()
function clothFinish(cache,color,roughness,grain){
 if(!cache.has(color)){
  const wool=fabric(color),mat=wool.clone()
  mat.onBeforeCompile=wool.onBeforeCompile
  mat.vertexColors=true
  mat.roughness=roughness
  mat.normalScale.setScalar(grain)
  cache.set(color,mat)
 }
 return cache.get(color)
}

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
const jacketCols=36
function tails(torso,suit,profile,base){
 const pivot=new T.Object3D()
 torso.add(pivot)
 const hem=form(pivot,suit,profile,jacketCols),geo=hem.geometry,vertices=geo.attributes.position
 alignWarp(hem,jacketCols,3)
 clothShade(hem,(x,y,z)=>.97-.19*crease(y+.06,.006)-.22*crease(z,.049))
 // A stationary row joins both meshes. Match its complete cross-section
 // so a second silhouette or a lighting seam cannot appear at the waist.
 for(const key of ['position','normal','color','uv']){
  const a=geo.attributes[key],b=base.geometry.attributes[key]
  const size=(jacketCols+1)*a.itemSize
  a.array.set(b.array.subarray(0,size),a.array.length-size)
 }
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
  hem.morphTargetInfluences[k]=clamp(axis.z+.20*axis.y+.16*abs(axis.x),0,1)
  hem.morphTargetInfluences[k+2]=clamp(-axis.z+.20*axis.y,0,1)
 }
}

function jacket(torso,suit,skin,shirt,tie,waist,chest,oval,elder){
 // Hips use identical joint spacing on all rigs. Grade the drop from
 // the actor's waist into a common seat instead of shrinking both to
 // the same extent on slim coats.
 const hips=1+.48*(waist-1)
 const profile=[
  [-.058,.206*hips,.147],[-.057,.212*hips,.154],[-.047,.212*hips,.154],
  [.014,.204*hips,.148],[.091,.175*waist,.139],[.168,.165*waist,.132],
  [.193,.166*waist,.132],[.202,.167*waist,.133],[.219,.171*waist,.136],
  [.282,.185*chest,.147],[.343,.199*chest,.152],[.374,.206*chest,.157],[.426,.209*chest,.151],
  [.479,.216,.137,-.006],[.506,.219,.124,-.006],[.531,.213,.112,-.009],[.548,.191,.103,-.009],
  [.565,.129,.087,-.008],[.579,.095,.078,-.007],[.587,.063,.066,-.007]
 ]
 if(elder)for(const row of profile){
  row[1]*=1-.118*clamp((row[0]-.426)/.079,0,1)
  // Rounded upper back, with the forward neckline shaped into the same
  // surface as the yoke. Keep the waist and animated tails in place.
  const curve=crease(row[0]-.422,.105)
  row[3]=-.034*curve
  row[2]+=.034*curve
 }
 // Folds originate at the fastened button, shoulder seam, and lower
 // back. Increase ring density only on the jacket, not on every prop.
 const relief=(y,s,c)=>{
  // The closed button pulls towards the side seams. Scapula volume
  // and underarm folds on the reverse run in the opposite direction.
  const u=abs(s),v=y-.222+.065*u+.007*s
  const taper=clamp((y-.091)*22,0,1)
  const tuck=crease(v,.063)*Math.sin(96*v+.8*s)
  const armhole=crease(y-.431+.069*u-.011*s,.047)*crease(u-.79,.27)
  const fold=taper*(.0034*tuck*(.44+.56*u)+.0042*armhole*Math.sin(103*y+7*u-s))
  const press=c>0?.0027*tuck*crease(u-.41,.31)*taper:
   .009*crease(y-.405+.014*s,.088)*crease(u-.53,.29)-
   .0036*crease(s,.193)*crease(y-.381,.142)+
   .0031*taper*crease(y-.273,.085)*Math.sin(71*y-4.8*u+.95*s)
  return [fold,press]
 }
 const fine=[]
 for(let k=4;k<profile.length-1;k++){
  const a=profile[k],b=profile[k+1],steps=Math.max(1,Math.ceil((b[0]-a[0])/.011))
  for(let t=0;t<steps;t++)fine.push(Array.from({length:4},(_,c)=>lerp(a[c]||0,b[c]||0,t/steps)))
 }
 fine.push(profile.at(-1))
 const base=form(torso,suit,fine,jacketCols,relief)
 alignWarp(base,jacketCols,3)
 clothShade(base,(x,y,z)=>{
  const side=crease(z,.055)
  const lapel=z>0?(elder?crease(x,.014):crease(abs(x)-.571*(y-.219),.04)):0
  const seam=z<0?crease(x,.017)+1.42*crease(abs(x)-.147-.074*(y-.26),.016):0
  const shoulder=z<0?crease(y-.529+.46*abs(x),.032)*crease(abs(x)-.155,.052):0
  const gather=crease(y-.217+.32*abs(x),.017)*crease(x,.127)
  const tension=crease(y-.231+.22*abs(x),.055)*(.045+.042*Math.sin(y*122+abs(x)*31))
  return .986-.38*side-.37*lapel-.13*seam-.137*gather-tension-.17*shoulder-.37*crease(y-.556,.056)*crease(x,.11)
 })
 const drape=tails(torso,suit,profile.slice(0,5),base)
 function front(x,y){
  let k=1
  while(k<profile.length-1&&profile[k][0]<y)k++
  const a=profile[k-1],b=profile[k],t=clamp((y-a[0])/(b[0]-a[0]),0,1)
  const w=lerp(a[1],b[1],t),d=lerp(a[2],b[2],t)
  const s=clamp(x/w,-1,1),c=sqrt(max(0,1-s*s)),[fold,press]=relief(y,s,c)
  return lerp(a[3]||0,b[3]||0,t)+(d+fold+press)*sqrt(max(0,1-(x/(w+fold))**2))
 }
 // Preserve a column of skin inside the collar even in full head turns.
 if(elder)form(torso,neckMat(skin),[[.536,.068,.062,-.012],[.585,.058,.061,-.006],[.622,.055,.052,-.011],[.637,.055,.048,-.014],[.656,.047,.039,-.017],[.684,.014,.021,-.024],[.686,.002,.002,-.024]])
 else form(torso,neckMat(skin),[[.536,.075,.069,-.012],[.59,.057,.061,-.012],[.638,.052,.056,-.010],[.678,.061,.061,-.009]])
 const stand=form(torso,shirt,[[.536,.089,.089,-.007],[.579,.076,.077,-.008],[.598,.071,.071,-.008],[.602,.069,.069,-.008],[.602,.062,.063,-.008]],24)
 clothShade(stand,(x,y,z)=>.96-.41*crease(y-.576,.013)-.22*crease(z,.044)-.21*crease(y-.602,.001))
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

  if(mat.vertexColors)clothShade(strip,(x,y,z,k)=>typeof tint==='function'?tint(x,y,k%9):tint??(mat===suit?1.107+.166*crease(k%9-2,1.32)-.287*crease(k%9-8,.87):1))
  return strip
 }
 const bib=(mat,rows,tint)=>cut(mat,rows.map(([y,w,z,f])=>[y,-w,w,z,f]),tint)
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
 // The standing back collar wraps the nape. Leave a slim strip of
 // pressed cotton above it, with the roll shadow on the shoulder blade.
 const collar=form(torso,suit,[[.539,.128,.074,-.048],[.543,.135,.078,-.046],
  [.554,.122,.073,-.041],[.574,.104,.065,-.036],[.586,.092,.058,-.035],
  [.589,.088,.055,-.034],[.586,.079,.05,-.032]],28)
 clothShade(collar,(x,y,z)=>.97-.48*crease(y-.541,.006)+.26*crease(y-.586,.002)-.24*crease(z,.04))
 bib(shirt,[[.214,.002,.004],[.282,.019,.004],[.374,.042,.004],[.426,.056,.004],[.479,.066,.004],
  [.506,.071,.004],[.531,.071,.004],[.552,.072,.004],[.565,.069,.004],[.579,.059,.006],[.594,.048,.006]],
  (x,y,k)=>.88-.29*crease(abs(x)-.019,.009)-.29*crease(abs(x)-.04,.021)*crease(y-.523,.043)-.26*crease(abs(k-4)-4,.98))
 // Silk knot overlaps the blade. A soft dimple rises from the blade's
 // centre into the shadow immediately beneath the knot.
 bib(tie,[[.225,.004,.005],[.282,.02,.006,.001],[.374,.025,.008,.002],[.426,.023,.008,.003],
  [.479,.019,.008,.004],[.514,.016,.009,.004],[.537,.014,.011,.002],[.543,.012,.01]],
  (x,y,k)=>1.04-.28*crease(abs(k-4)-4,.87)-.62*crease(x,.006)*crease(y-.531,.022)-.42*crease(y-.542,.012))
 bib(tie,[[.534,.011,.012],[.538,.015,.016,.005],[.565,.024,.018,.007],[.573,.023,.017,.005],[.58,.018,.012,.004],[.584,.002,.009]],
  (x,y,k)=>1.14-.39*crease(abs(k-4)-4,1)-.47*crease(y-.535,.007)-.18*crease(y-.58,.008))
 for(const j of [-1,1]){
  const strip=(mat,rows,tint)=>cut(mat,rows.map(([y,a,b,z,f])=>[y,a*j,b*j,z,f]),tint)
  strip(suit,[[.219,.004,.006,.006],[.282,.048,.054,.007],[.374,.096,.102,.007],[.426,.124,.13,.007],[.472,.149,.155,.008],[.482,.112,.121,.008],[.503,.151,.158,.007],[.531,.134,.141,.006],[.552,.117,.124,.006],[.565,.098,.102,.006]],.46)
  // Separate the notched facing and the collar fall at the gorge.
  strip(suit,[[.218,-.001,.005,.009],[.282,.016,.05,.012,.003],[.374,.041,.098,.012,.005],
   [.426,.056,.126,.012,.005],[.472,.066,.151,.013,.005],[.482,.068,.115,.012,.006],
   [.497,.071,.091,.012,.006],[.503,.072,.074,.011]],
   (x,y,k)=>1.13+.28*crease(k-1.8,1.55)-.45*crease(k-8,.88)-.31*crease(y-.496,.012))
  strip(suit,[[.481,.106,.115,.013],[.5,.07,.153,.016,.005],[.531,.074,.134,.014,.004],
   [.55,.073,.119,.013,.004],[.566,.069,.101,.011],[.582,.059,.079,.007]],
   (x,y,k)=>1.045+.18*crease(k-6,1.3)-.29*crease(k-8,.81)-.31*crease(y-.486,.009))
  strip(shirt,[[.496,.05,.053,.012],[.519,.038,.058,.015,.003],[.538,.026,.065,.015,.004],
   [.561,.02,.073,.015,.003],[.574,.014,.068,.014,.004],[.583,.008,.064,.011,.003],[.599,.001,.059,.003]],
   (x,y,k)=>1.015-.28*crease(k,.81)-.17*crease(k-8,.78)-.24*crease(y-.592,.014))
  const inner=.076*waist,outer=.166*waist
  strip(shade,[[.121,inner,outer,.004],[.127,inner,outer,.004]])
  strip(suit,[[.093,inner+.008,outer-.009,.005],[.10,inner,outer,.008],[.12,inner,outer,.009],[.124,inner,outer,.006]])
  if(j===1)strip(suit,[[.393,.092,.164,.004],[.401,.092,.165,.009],[.41,.092,.165,.008],[.413,.092,.165,.005]],
   (x,y)=>1.1-.48*crease(y-.394,.005)-.29*crease(y-.413,.0015))
 }
 for(const y of [.151,.217])oval(torso,horn,0,y,front(0,y)+.012,.017,.017,.007)
 // Sew the centre seam to the actual sampled back contour. A straight
 // tube cuts through the high points and appears as disconnected dashes.
 const back=base.geometry.attributes.position
 const spine=panel(torso,suit,fine.map(([y],r)=>[y,.005,-.005,back.getZ(r*(jacketCols+1))-.00085]),()=>0)
 clothShade(spine,(x,y,z,k)=>.86-.48*crease(k%9-4,1.6)+.23*crease(k%9-1,1.3))
 const opening=fine.filter(([y])=>y<.223).map(([y])=>[-.006,y,front(-.006,y)+.001])
 piping(torso,suit,.0018,opening)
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
 [-.124,.058,.067,.003],[-.066,.061,.069,0,-.009],[-.023,.06,.073,0,-.017],
 [.011,.058,.071,0,-.023],[.031,.051,.061,0,-.03],[.045,.038,.047,0,-.036],[.052,.019,.023,0,-.041],[.053,.001,.001,0,-.045]
]
const lowerSleeve=[
 [-.272,.037,.038],[-.27,.049,.052],[-.263,.044,.048],[-.216,.05,.054],[-.164,.052,.058],[-.112,.052,.061,.003],
 [-.073,.06,.065,.004],[-.056,.058,.061],[-.041,.061,.064,0,0,.002],[-.022,.059,.063,-.002,0,.001],
 [0,.055,.058],[.025,.047,.053],[.045,.033,.038],[.054,.001,.002]
]
const upperLeg=[
 [-.502,.003,.004],[-.492,.036,.041],[-.474,.055,.06],[-.453,.066,.07],[-.427,.069,.076],
 [-.408,.069,.076,0,0,.002],[-.389,.072,.079],[-.324,.078,.088,.002,-.003],
 [-.221,.078,.093,.006,-.006],[-.142,.083,.10,.002,-.011],[-.084,.081,.094,-.004,-.016],[-.058,.078,.087,-.004,-.021],
 [-.023,.074,.081,-.003,-.024],[.024,.067,.072,0,-.026],[.058,.052,.054,0,-.022],[.076,.003,.005]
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
 const skin=skinMat(elder?0xdeab8e:shades[index]),shirt=clothFinish(shirting,elder?0xeee9d7:i%3===2?0xcddae2:0xf1eee6,.92,.24)
 const handMat=elder?new T.MeshStandardMaterial({color:0xe06e86,roughness:.52}):skin
 const tie=clothFinish(silk,ties[index],.59,.34)
 const trouserColor=elder?0x2e414b:i?[0x383c45,0x2e3844,0x3e3936][i%3]:0x1c2b40
 const pants=clothFinish(trousers,trouserColor,.89,.62)
 const waist=elder?1.095:[.985,1.124,.91,.947,1.09,1.065,.918,1.115][index]
 const chest=elder?.985:[1.015,1.075,.96,.965,1.06,1.015,.942,1.051][index]
 const drape=jacket(torso,suit,skin,shirt,tie,waist,chest,oval,elder)
 oval(body,fabric(trouserColor),0,-.016,-.005,.364*waist,.193,.235)
 if(elder)oval(head,neckMat(skin),0,.043,-.012,.103,.112,.112)
 else oval(head,neckMat(skin),0,.035,-.008,.116,.137,.117)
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
   if(mat===shirt)clothShade(mesh,(_,y)=>1-.38*crease(y+.26,.01))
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
