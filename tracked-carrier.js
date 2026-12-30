import * as T from 'three'

const {sin,cos,PI,abs,exp}=Math
const {smoothstep,lerp}=T.MathUtils
function paint(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw(c.getContext('2d'))
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function lettering(){
 const map=paint(640,176,g=>{
  g.fillStyle='#1e2c38';g.fillRect(0,0,640,176)
  g.fillStyle='#fbbc34'
  for(let i=0;i<3;i++){
   g.beginPath()
   for(const [x,y] of [[20,138],[54,138],[105,32],[71,32]])g.lineTo(x+i*43,y)
   g.fill()
  }
  g.fillStyle='#eff6fa';g.font='900 80px sans-serif'
  g.fillText('경찰특공대',201,96,424)
  g.fillStyle='#bfcbd1';g.font='bold 34px sans-serif'
  g.fillText('S W A T    /    P O L I C E     0 3',202,146,418)
 })
 map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}

// One UV loop wraps the grouser pads around each track. The paint moves
// with distance travelled while both belts share one geometry and material.
function track(){
 const pos=[],uv=[],idx=[]
 const r=.382,half=1.783,span=4*half+2*PI*r
 for(const j of [0,1])for(let i=0;i<=12;i++){
  const a=PI*(i/12+j),z=half*(1-j*2)+r*sin(a),y=.398+r*cos(a)
  const d=(i/12*PI*r+j*span*.5)/span
  const k=pos.length/3
  pos.push(-.212,y,z,.212,y,z)
  uv.push(0,d,1,d)
  if(k)idx.push(k-2,k,k-1,k-1,k,k+1)
 }
 const k=pos.length/3
 pos.push(-.212,.78,half,.212,.78,half);uv.push(0,1,1,1)
 idx.push(k-2,k,k-1,k-1,k,k+1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 const map=paint(128,64,g=>{
  g.fillStyle='#0e1318';g.fillRect(0,0,128,64)
  g.fillStyle='#4b5357';g.fillRect(1,3,126,53)
  g.fillStyle='#79848b';g.fillRect(1,4,126,5)
  g.fillStyle='#171c20';g.fillRect(11,6,106,48)
  g.fillStyle='#2d3539';g.fillRect(14,11,100,36)
  g.fillStyle='#606569';g.fillRect(10,38,108,6)
 })
 map.wrapT=T.RepeatWrapping
 map.repeat.y=54
 return {geo,span,mat:new T.MeshLambertMaterial({map})}
}

// Hull dimensions match the moving body in lobby-breach. Keep the turret
// below the hanging reception sign and both hatches clear of the EXIT lane.
export function trackedCarrier({parent,mesh,batch},halo){
 const group=(parent,name)=>{
  const obj=new T.Group()
  obj.name=name;parent.add(obj);return obj
 }
 const tank=group(parent,'특공대 궤도 장갑차'),body=group(tank,'차체')
 const shell=group(body,'장갑판'),turret=group(body,'포탑'),hatches=group(body,'하차문')
 const steel=0x475763,navy=0x283947,edge=0x647480,mid=0x374854
 const inset=0x101820,black=0x0e1216,rubber=0x20262a,amber=0xec9434
 const plane=new T.PlaneGeometry(),disc=new T.CylinderGeometry(.5,.5,1,16)
 const bolt=new T.CylinderGeometry(.5,.5,1,6)
 const glass=new T.MeshPhongMaterial({color:0x183140,specular:0xd7e8ff,shininess:61})
 const white=new T.MeshBasicMaterial({color:new T.Color(2.06,1.95,1.75)})
 const badge=lettering()
 const box=(...a)=>mesh(shell,...a),gun=(...a)=>mesh(turret,...a)
 const belt=track()
 // Taper at the upper and lower armour seams instead of a rectangular cab.
 function taper(bottom,top,back,front){
  const geo=new T.BoxGeometry()
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=p.getZ(i)
   p.setX(i,p.getX(i)*(y>0?top:bottom))
   if(y>0)p.setZ(i,z+(z>0?-front:back))
  }
  geo.computeVertexNormals()
  return geo
 }
 box(inset,0,.55,0,1.76,.69,4.11)
 box(navy,0,1.093,0,2.07,.75,4.294,taper(.95,1,.025,.018))
 box(mid,0,1.587,-.19,2.07,.552,3.751,taper(1,.846,.037,.115))
 box(edge,0,1.868,-.34,1.77,.045,3.144)
 box(navy,0,1.9,-.34,1.74,.046,3.108)
 // Ram, front glacis, intake vanes, viewport surround and towing clevises.
 box(inset,0,.526,2.125,1.754,.44,.15)
 box(steel,0,.456,2.211,1.881,.403,.078).rotation.x=.16
 box(edge,0,.296,2.245,1.943,.073,.061)
 box(inset,0,.968,2.171,1.266,.563,.084)
 for(let i=0;i<8;i++)box(steel,0,.753+.058*i,2.216,1.143,.027,.059).rotation.x=-.15
 for(const x of [-.519,0,.519])box(navy,x,.945,2.243,.039,.49,.058)
 box(mid,0,1.353,1.941,2.114,.26,.58).rotation.x=.21
 box(badge,0,1.339,2.24,1.133,.272,1,plane).rotation.x=-.053
 box(black,0,1.628,1.436,1.686,.334,.077).rotation.x=-.665
 box(steel,0,1.823,1.328,1.783,.047,.285)
 box(navy,0,1.37,-2.089,1.98,.624,.117)
 box(inset,0,1.41,-2.154,.944,.22,.022)
 box(badge,0,1.4,-2.175,.914,.208,1,plane).rotation.y=PI
 const flares=[]
 for(const s of [-1,1]){
  const q=(c,x,...rest)=>box(c,s*x,...rest)
  const door=(c,x,...rest)=>mesh(hatches,c,s*x,...rest)
  q(black,.893,.391,0,.399,.652,3.582)
  q(belt.mat,.893,0,0,1,1,1,belt.geo)
  for(let i=-3;i<=3;i++){
   const end=abs(i)===3,z=i*(end?.594:.522)
   const y=end?.399:.344,d=end?.727:.516
   q(rubber,.895,y,z,d,.41,d,disc).rotation.z=PI/2
   q(steel,1.102,y,z,d*.8,.032,d*.8,disc).rotation.z=PI/2
   q(inset,1.119,y,z,d*.64,.016,d*.64,disc).rotation.z=PI/2
   q(mid,1.135,y,z,d*.441,.022,d*.441,disc).rotation.z=PI/2
   q(edge,1.151,y,z,d*.22,.021,d*.22,bolt).rotation.z=PI/2
   if(end)for(let k=0;k<8;k++){
    const a=k*PI/4
    q(mid,1.128,y+.218*sin(a),z+.218*cos(a),.041,.023,.041,bolt).rotation.z=PI/2
   }
  }
  q(steel,.912,.842,.01,.447,.124,4.362)
  q(inset,1.127,.894,-.128,.042,.069,3.986)
  for(let i=-3;i<=3;i++){
   q(navy,1.124,.717,.557*i,.056,.284,.531).rotation.z=.11*s
   for(const k of [-1,1])q(edge,1.155,.81,.557*i+.209*k,.029,.035,.041)
  }
  for(const z of [-1.837,-1.33,-.823,1.28,1.817]){
   q(steel,1.06,1.147,z,.074,.432,.472)
   q(navy,1.1,1.162,z,.04,.373,.419)
   q(mid,.96,1.602,z,.069,.433,.45).rotation.z=s*.212
  }
  // Sliding armour exposes a dark bay with amber floor strips. Upper
  // guide and steps remain fixed as four responders dismount in pairs.
  q(black,1.028,1.36,.294,.084,.984,1.472)
  q(black,.978,1.696,.294,.105,.322,1.436)
  q(inset,1.126,1.815,.219,.083,.082,1.942)
  for(const y of [.947,1.029,1.11])q(steel,1.085,y,.302,.055,.021,1.355)
  q(amber,1.096,1.116,.295,.044,.025,.555)
  door(navy,1.122,1.386,.295,.092,.899,1.435)
  door(steel,1.172,1.6,.296,.021,.245,.994)
  door(glass,1.188,1.604,.293,.022,.191,.933)
  for(let k=-2;k<=2;k++)door(inset,1.208,1.6,.294+k*.184,.028,.224,.023)
  door(badge,1.178,1.22,.295,1.117,.303,1,plane).rotation.y=s*PI/2
  door(black,1.186,1.447,.805,.034,.039,.183)
  q(rubber,.814,1.121,2.151,.551,.442,.146)
  q(steel,.831,1.135,2.221,.435,.268,.035)
  for(const x of [.743,.915]){
   q(inset,x,1.163,2.238,.171,.171,.044,disc).rotation.x=PI/2
   q(white,x,1.163,2.269,.131,.131,.036,disc).rotation.x=PI/2
  }
  q(amber,.831,1.008,2.235,.272,.041,.017)
  for(let k=-2;k<=2;k++)q(edge,.827+k*.095,1.145,2.294,.014,.248,.018)
  for(const x of [.707,.819])q(inset,x,.644,2.235,.045,.177,.121)
  q(amber,.764,.608,2.31,.186,.053,.051)
  for(const y of [.37,.546])for(const x of [.14,.472,.829])q(inset,x,y,2.283,.035,.035,.032,bolt).rotation.x=PI/2
  q(glass,.412,1.636,1.485,.735,.239,.023).rotation.x=-.665
  q(edge,.43,1.73,1.419,.694,.015,.013)
  for(let i=0;i<3;i++)q(black,.237+i*.194,1.636,1.5,.022,.284,.037).rotation.x=-.665
  q(inset,.886,1.889,-1.58,.094,.161,.087)
  q(steel,.886,2.091,-1.618,.017,.359,.017).rotation.x=-.17
  // A pair of forward-facing blades beneath the lightbar and one
  // shared falloff mask imply spill without adding lights to the scene.
  const color=s<0?0xff2333:0x1b6eff
  const lens=new T.MeshBasicMaterial({color})
  const shine=new T.Sprite(new T.SpriteMaterial({color,map:halo,depthWrite:false,blending:T.AdditiveBlending}))
  shine.position.set(s*.662,1.972,.836);shine.scale.set(1.28,.845,1);body.add(shine)
  q(inset,.665,1.948,.695,.503,.133,.248)
  q(lens,.665,1.965,.696,.462,.104,.257)
  q(lens,.536,.971,2.273,.095,.135,.033)
  const glow=new T.MeshBasicMaterial({color,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  mesh(tank,glow,s*.854,.024,2.61,3.58,5.35,1,plane).rotation.x=-PI/2
  flares.push({lens,glow,shine,color,s})
 }
 // Low remote turret with pivot, armoured mantlet and recessed barrel.
 turret.position.set(0,1.915,-.224)
 gun(black,0,.025,0,1.268,.105,1.268,disc)
 gun(steel,0,.186,0,1.393,.311,1.205,taper(1,.797,.085,.062))
 gun(navy,0,.341,-.047,1.143,.058,1.049)
 gun(black,0,.378,-.148,.584,.056,.584,disc)
 gun(inset,0,.218,.57,.618,.274,.349)
 for(const s of [-1,1]){
  gun(navy,.496*s,.2,.555,.277,.204,.184)
  gun(black,.496*s,.218,.649,.182,.093,.02)
  gun(glass,.496*s,.218,.664,.142,.051,.018)
 }
 for(const [z,w,len,col] of [[.781,.278,.452,mid],[1.181,.195,.465,edge],[1.583,.169,.712,inset],[1.939,.212,.145,steel],[2.119,.157,.339,mid],[2.327,.224,.29,inset],[2.479,.228,.03,edge],[2.498,.155,.015,black]]){
  gun(col,0,.212,z,w,len,w,disc).rotation.x=PI/2
 }
 const shade=new T.MeshBasicMaterial({map:halo,color:0x04090e,depthWrite:false,transparent:true,opacity:.97})
 mesh(tank,shade,0,.013,0,4.488,7.32,1,plane).rotation.x=-PI/2
 for(const g of [shell,hatches,turret]){
  batch(g)
  for(const m of g.children)m.receiveShadow=m.castShadow=!m.material.isMeshBasicMaterial
 }
 return {tank,hatches,turret,pose(age,z,open,reduced){
  belt.mat.map.offset.y=54*(z+48)/belt.span
  hatches.position.z=-open*1.508
  const impact=Math.max(0,age-.54),brake=Math.max(0,age-1.42)
  body.rotation.x=reduced?0:.042*sin(impact*24)*exp(-impact*7)+.064*sin(brake*16)*exp(-brake*4)
  turret.rotation.y=reduced?.19:lerp(-.23,.32,smoothstep(age,.42,1.87))+.18*sin(age*.965)*smoothstep(age,1.56,3.39)
  for(const {lens,glow,shine,color,s} of flares){
   const k=reduced?.5:.5+.5*s*sin(2.64*PI*age)
   lens.color.setHex(color).multiplyScalar(.4+2.21*k)
   glow.opacity=.079+.278*k
   shine.material.opacity=.16+.785*k
  }
 }}
}
