import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Full-size body in metres, nose along local +Z. Both stops are outside
// navigation bounds, beside the first SWAT deployment on each route.
const {PI,sin,cos}=Math
function insignia(){
 const c=document.createElement('canvas')
 c.width=512;c.height=144
 const g=c.getContext('2d')
 g.fillStyle='#172735';g.fillRect(0,0,512,144)
 g.fillStyle='#ffbd4f';g.fillRect(16,18,9,108)
 g.fillStyle='#f3f8ff'
 g.font='900 77px Pretendard, sans-serif';g.fillText('경찰특공대',42,82,423)
 g.font='bold 30px Arial, sans-serif';g.fillText('P O L I C E     /     S W A T     0 1',45,123,425)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}

export function armoredVan({scene,mesh,group,batch},halo){
 const van=group(scene),body=group(van),doors=group(van)
 van.name='경찰특공대 장갑차'
 doors.name='장갑차 슬라이딩 도어'
 van.visible=false
 const box=(...a)=>mesh(body,...a),round=new RoundedBoxGeometry(1,1,1,1,.085)
 const tyre=new T.CylinderGeometry(.5,.5,1,18),plane=new T.PlaneGeometry()
 const panel=0x344453,trim=0x53616c,black=0x11181f,iron=0x202b37,rubber=0x10141a
 const glass=new T.MeshPhongMaterial({color:0x253f50,specular:0x9db6bf,shininess:32})
 const badge=insignia(),lamp=new T.MeshBasicMaterial({color:new T.Color(1.64,1.55,1.29)})
 // Recessed troop bay, tapered cabin, sloped armoured windshield and hood.
 box(black,0,.52,0,1.88,.4,5.37)
 box(iron,0,1.2,-.18,2.03,1.21,4.95)
 box(panel,0,1.98,-.91,2.07,1.04,3.57)
 box(trim,0,2.526,-.75,2.11,.096,3.92,round)
 box(panel,0,1.146,2.04,2.02,.72,1.32,round)
 box(trim,0,1.52,2.15,1.942,.084,1.14).rotation.x=.095
 const cab=new T.BoxGeometry()
 const p=cab.attributes.position
 for(let i=0;i<p.count;i++)if(p.getZ(i)>.4&&p.getY(i)>0)p.setZ(i,.075)
 cab.computeVertexNormals()
 box(iron,0,1.99,1.33,1.99,1.16,1.15,cab)
 box(glass,0,2.02,1.706,1.943,.926,.082).rotation.x=-.438
 box(black,0,2.02,1.76,.057,.965,.063).rotation.x=-.438
 box(iron,0,2.491,1.21,2.13,.117,.76,round)
 box(black,0,1.094,2.731,1.28,.501,.057)
 for(let i=0;i<6;i++)box(trim,0,.892+i*.078,2.766,1.237,.032,.022)
 box(black,0,.665,2.724,2.17,.307,.282,round)
 box(trim,0,.51,2.757,1.08,.12,.189)
 box(black,0,1.433,2.863,1.41,.054,.077)
 box(iron,0,.546,-2.729,2.19,.217,.176)
 box(black,0,2.614,.793,1.77,.088,.292)
 box(black,0,2.58,-.67,1.11,.067,1.01)
 box(iron,0,2.642,-.67,1,.096,.92,round)
 for(const s of [-1,1]){
  // Split rear doors, reinforced B pillar, mirrors and inset cab side.
  box(panel,s*.507,1.55,-2.714,.975,1.779,.061)
  box(glass,s*.49,2.018,-2.749,.649,.369,.052)
  box(black,s*.72,1.313,-2.758,.213,.065,.055)
  box(0xca3c33,s*.904,.773,-2.768,.113,.311,.05)
  box(panel,s*1.02,1.299,1.212,.071,1.349,1.155)
  box(trim,s*.976,2.02,1.706,.071,.965,.085).rotation.x=-.438
  box(glass,s*1.049,2.032,1.174,.049,.636,.957)
  box(iron,s*1.07,2.014,.651,.063,.91,.094)
  box(iron,s*1.116,1.926,1.58,.27,.057,.073)
  box(black,s*1.257,1.985,1.58,.148,.335,.118,round)
  box(black,s*1.084,1.532,.843,.05,.058,.244)
  box(black,s*1.039,1.525,-.158,.044,1.824,1.399)
  for(const y of [.748,.876,1.004])box(iron,s*1.064,y,-.158,.039,.068,1.12)
  box(0xeeb258,s*1.081,.613,-.158,.043,.047,1.34)
  box(iron,s*1.08,.439,-.086,.317,.157,2.55)
  box(trim,s*1.08,.53,-.086,.302,.029,2.55)
  // Moving side panel slides over the fixed rear quarter.
  const door=(c,x,y,z,w,h,d,g)=>mesh(doors,c,x*s,y,z,w,h,d,g)
  door(panel,1.118,1.565,-.149,.083,1.737,1.425)
  door(black,1.171,2.019,-.149,.033,.528,1.153)
  door(0x415e70,1.193,2.019,-.149,.022,.421,1.047)
  door(badge,1.167,1.399,-.149,1.292,.363,1,plane).rotation.y=s*PI/2
  door(black,1.175,1.083,.303,.06,.058,.268)
  for(let k=-2;k<=2;k++)door(iron,1.22,2.02,-.149+k*.197,.025,.494,.033)
  box(badge,s*1.076,1.321,-1.85,1.448,.407,1,plane).rotation.y=s*PI/2
  box(black,s*.686,1.074,2.823,.083,.779,.119)
  box(lamp,s*.883,1.222,2.717,.298,.127,.057)
  box(0xf3a62e,s*.881,1.062,2.716,.27,.055,.05)
  box(iron,s*.882,2.778,-1.827,.023,.704,.023).rotation.x=-.16
  for(const z of [-1.855,1.823]){
   box(black,s*1.079,1.02,z,.27,.125,1.315,round)
   for(const [color,x,d,w] of [[rubber,1.018,1.014,.364],[trim,1.206,.647,.051],[black,1.24,.49,.033],[panel,1.26,.29,.036]])
    box(color,s*x,.507,z,d,w,d,tyre).rotation.z=PI/2
   for(let i=0;i<8;i++){
    const a=i*PI/4
    box(0x8b969e,s*1.269,.507+.195*cos(a),z+.195*sin(a),.041,.046,.046)
   }
  }
 }
 const beams=[]
 for(const s of [-1,1]){
  const color=s<0?0xff2831:0x186aff
  const strip=new T.MeshBasicMaterial({color})
  for(const z of [.794,-2.362])box(strip,.477*s,2.728,z,.773,.124,.263)
  box(strip,.48*s,.978,2.799,.179,.059,.026)
  const wash=new T.MeshBasicMaterial({map:halo,color,transparent:true,depthWrite:false})
  box(wash,1.19*s,.024,.664,4.8,6.3,1,plane).rotation.x=-PI/2
  const bloom=new T.Sprite(new T.SpriteMaterial({map:halo,color,depthWrite:false}))
  bloom.position.set(.534*s,2.796,.811);bloom.scale.set(2.18,1.31,1)
  van.add(bloom)
  beams.push({strip,wash,bloom,color,s})
 }
 const shade=new T.MeshBasicMaterial({map:halo,color:0x06090c,transparent:true,depthWrite:false,opacity:.89})
 box(shade,0,.013,0,4.7,9.46,1,plane).rotation.x=-PI/2
 for(const g of [body,doors]){
  batch(g)
  for(const m of g.children)m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial
 }
 return (on,market,age,reduced)=>{
  van.visible=on
  if(!on)return
  const distance=12*Math.max(0,1-age/1.08)**2
  van.position.set(market?5.19:9.3+distance,market?-.06:-.037,market?-76.3-distance:-52.5)
  van.rotation.y=market?0:-PI/2
  const open=T.MathUtils.smootherstep(age,.87,1.52)
  doors.position.z=-1.467*open
  body.rotation.x=doors.rotation.x=reduced?0:.021*sin(Math.PI*T.MathUtils.clamp((age-.84)/.43,0,1))
  for(const {strip,wash,bloom,color,s} of beams){
   const intensity=reduced?.5:.5+.5*s*sin(2.6*PI*age)
   strip.color.setHex(color).multiplyScalar(.48+2.37*intensity)
   wash.opacity=.076+.28*intensity
   bloom.material.opacity=.17+.76*intensity
  }
  return van.position
 }
}
