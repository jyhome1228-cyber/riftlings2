import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {entrance} from './commute.js'
import {armoredVan} from './armored-van.js'

// Use the existing game audio clock so pause and tab suspension freeze the wail.
// The two oscillators are a carrier and its continuous pitch sweep.
function siren(ctx){
 const tone=ctx.createOscillator(),sweep=ctx.createOscillator(),depth=ctx.createGain()
 const volume=ctx.createGain(),filter=ctx.createBiquadFilter()
 const pan=ctx.createStereoPanner?.()
 volume.gain.value=0
 filter.type='lowpass';filter.frequency.value=1250
 tone.type='triangle';tone.frequency.value=795
 depth.gain.value=283;sweep.frequency.value=.41
 sweep.connect(depth);depth.connect(tone.frequency)
 tone.connect(filter);filter.connect(volume)
 if(pan){volume.connect(pan);pan.connect(ctx.destination)}
 else volume.connect(ctx.destination)
 sweep.start();tone.start()
 return {
  mix(range,side,street){
   const t=ctx.currentTime
   pan?.pan.setTargetAtTime(side,t,.16)
   volume.gain.setTargetAtTime((street?.061:.048)/(1+(range/14)**2),t,.24)
   filter.frequency.setTargetAtTime(street?2600:1450,t,.18)
   sweep.frequency.setTargetAtTime(street?1.13:.41,t,.28)
  },
  stop(){
   const t=ctx.currentTime
   volume.gain.setTargetAtTime(0,t,.022)
   tone.stop(t+.13);sweep.stop(t+.13)
   tone.onended=()=>{for(const n of [tone,sweep,depth,filter,volume,pan])n?.disconnect()}
  }
 }
}

// One soft lens stain shared by the light bar, facade and long floor reflections.
// Transparent colour washes avoid changing light counts (and shader variants).
function halo(){
 const c=document.createElement('canvas')
 c.width=c.height=128
 const g=c.getContext('2d'),shade=g.createRadialGradient(64,64,0,64,64,64)
 for(const [p,a] of [[0,1],[.12,.76],[.36,.39],[.67,.14],[1,0]])
  shade.addColorStop(p,'rgba(255,255,255,'+a+')')
 g.fillStyle=shade;g.fillRect(0,0,128,128)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace
 return t
}
function decal(){
 const c=document.createElement('canvas')
 c.width=512;c.height=128
 const g=c.getContext('2d')
 g.fillStyle='#0c3c83';g.fillRect(0,0,512,128)
 g.fillStyle='#ffc344';g.fillRect(0,113,512,15)
 g.beginPath();g.moveTo(75,12);g.lineTo(110,30);g.lineTo(104,80);g.lineTo(75,100);g.lineTo(46,80);g.lineTo(40,30);g.closePath();g.fill()
 g.fillStyle='#fff';g.font='900 78px sans-serif';g.fillText('경찰',130,85)
 g.font='bold 43px sans-serif';g.fillText('POLICE',319,76)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map})
}
function squadCar({scene,mesh,group,batch,panes=[]},map){
 const root=group(scene),vehicle=group(root),body=group(vehicle)
 root.name='112 출동'
 const box=(...a)=>mesh(body,...a)
 const round=new RoundedBoxGeometry(1,1,1,1,.12)
 const white=0xf1f3f7,ink=0x152439,blue=0x0a4386
 const wheel=new T.CylinderGeometry(.5,.5,1,16)
 const plane=new T.PlaneGeometry(),badge=decal()
 const lamp=new T.MeshBasicMaterial({color:0xffffdf})
 const glass=new T.BoxGeometry()
 const a=glass.attributes.position
 for(let i=0;i<a.count;i++)if(a.getY(i)>0){
  a.setX(i,a.getX(i)*.87);a.setZ(i,a.getZ(i)*.66-.07)
 }
 glass.computeVertexNormals()
 box(white,0,.62,0,1.77,.69,4.57,round)
 box(0x243b52,0,1.222,-.139,1.68,.56,2.92,glass)
 box(white,0,1.512,-.32,1.51,.082,2.03,round)
 box(ink,0,1.59,-.32,1.31,.08,.25)
 box(ink,0,.67,2.294,.86,.25,.022)
 for(let i=0;i<3;i++)box(0xa4b7be,0,.6+.064*i,2.312,.77,.014,.02)
 for(const j of [-1,1]){
  box(blue,0,.393,2.25*j,1.56,.153,.114,round)
  box(white,0,.407,2.313*j,.496,.123,.021)
  box(lamp,.63*j,.756,2.286,.393,.105,.038,round)
  box(0xba2128,.56*j,.737,-2.283,.51,.131,.033)
  box(blue,.888*j,.68,0,.024,.36,3.94)
  box(0xffbb38,.901*j,.508,0,.007,.049,3.78)
  box(badge,.91*j,.68,0,1.55,.387,1,plane).rotation.y=j*Math.PI/2
  box(ink,.79*j,1.22,-.23,.086,.58,.087)
  box(white,.8*j,1.22,.957,.079,.91,.068).rotation.x=-.92
  box(white,.8*j,1.22,-1.449,.079,.643,.092).rotation.x=.46
  box(ink,.888*j,1.017,.87,.199,.125,.196,round)
  for(const k of [-1,1]){
   box(0x1d212a,.804*j,.325,1.424*k,.65,.259,.65,wheel).rotation.z=Math.PI/2
   box(0xadb9c5,.942*j,.325,1.424*k,.419,.027,.419,wheel).rotation.z=Math.PI/2
   box(ink,.961*j,.325,1.424*k,.142,.021,.142,wheel).rotation.z=Math.PI/2
  }
 }
 batch(body)
 const inside=group(root),outside=group(root),flares=[]
 const gloss=(color)=>new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false,fog:false})
 for(const s of [-1,1]){
  const color=s<0?0xff1125:0x126dff
  const bulb=new T.MeshBasicMaterial({color})
  mesh(vehicle,bulb,s*.332,1.697,-.32,.628,.13,.258,round)
  const glow=gloss(color),wash=gloss(color)
  const flare=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false}))
  flare.scale.set(2.39,1.46,1);flare.position.set(.356*s,1.73,-.32)
  vehicle.add(flare)
  mesh(vehicle,bulb,.586*s,.585,2.318,.091,.057,.025)
  mesh(inside,wash,3.81+s*1.18,.014,entrance+1.84,4.12,8,1,plane).rotation.x=-Math.PI/2
  mesh(outside,wash,3.12,.024,-79+s*1.58,9,6,1,plane).rotation.x=-Math.PI/2
  mesh(outside,glow,-3.56,1.45,-81+s*1.44,5.2,2.8,1,plane).rotation.y=Math.PI/2
  const sheets=[]
  // Parent the glare to each actual glass sheet, not the wall. Breaking a
  // pane removes its reflection along with the glass.
  for(const pane of panes){
   const x=pane.anchor.position.x
   if(!pane.exterior||Math.abs(pane.anchor.position.z+31.515)>.05||x< -2||Math.sign(x-4)!==s)continue
   const patch=group(pane.sheet)
   const slice=plane.clone(),uv=slice.attributes.uv
   for(let i=0;i<uv.count;i++){
    const worldX=x+(uv.getX(i)-.5)*pane.width
    uv.setX(i,.5+(worldX-(4+s*1.9))/(s<0?9:5))
   }
   mesh(patch,glow,0,-.19,.008,pane.width,3.07,1,slice)
   mesh(patch,glow,0,-.18,.009,pane.width,.25,1,slice)
   batch(patch);patch.renderOrder=3
   sheets.push(patch)
  }
  flares.push({s,bulb,glow,wash,flare,sheets,color})
 }
 return function pose(on,street,t,reduced){
  root.visible=on
  outside.visible=street;inside.visible=!street
  for(const f of flares)for(const patch of f.sheets)patch.visible=on&&!street
  if(!on)return
  const approach=1-T.MathUtils.smoothstep(t,0,2.64)
  if(street){
   vehicle.position.set(5.19,-.055,-83.75-approach*19)
   outside.position.z=-4.75-approach*19
   vehicle.rotation.y=0
  }else{
   vehicle.position.set(8.62+approach*13.5,-.033,-49.6)
   vehicle.rotation.y=-1.39-approach*.18
  }
  for(const {s,bulb,glow,wash,flare,color} of flares){
   const u=reduced?.5:.5+.5*s*Math.sin(t*Math.PI*2.6)
   const k=(1-.77*approach)*(.15+.85*u)
   bulb.color.setHex(color).multiplyScalar(.39+1.85*u)
   flare.material.opacity=.19+.81*u
   glow.opacity=k*.76;wash.opacity=k*.62
  }
  return vehicle.position
 }
}

export function policeResponse(env){
 let pose,sound,start,wasStreet,map,van,vanAt
 return {update(on,street,p,time,audio,reduced,deploy=false){
  env.scene.userData.responseLane=on&&street
  if(!on||!deploy||street!==wasStreet){
   if(vanAt!==undefined)van(false)
   vanAt=undefined
  }
  if(!on){
   if(start!==undefined){pose(false);start=undefined}
   sound?.stop();sound=null
   return
  }
  if(start===undefined||street!==wasStreet){start=time;wasStreet=street}
  map??=halo()
  pose??=squadCar(env,map)
  let source=pose(true,street,time-start,reduced)
  if(deploy){
   van??=armoredVan(env,map)
   vanAt??=time
   const pos=van(true,street,time-vanAt,reduced)
   if((pos.x-p.x)**2+(pos.z-p.z)**2<(source.x-p.x)**2+(source.z-p.z)**2)source=pos
  }
  if(!audio||audio.state==='closed'){sound?.stop();sound=null;return}
  sound??=siren(audio)
  const range=Math.hypot(p.x-source.x,p.z-source.z)
  sound.mix(range,(source.x-p.x)/(range+3),street)
 }}
}
