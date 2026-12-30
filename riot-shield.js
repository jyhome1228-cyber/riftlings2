import {BoxGeometry,CanvasTexture,Group,Mesh,MeshPhongMaterial,SRGBColorSpace,Vector3} from 'three'

// The two halves and their collision planes use the same dimensions. Keep the
// bottom edge above the feet and leave the firing arm on the open side.
export const shieldWidth=.714,shieldHeight=1.25,shieldDepth=.054,shieldCapacity=10
const point=new Vector3()
const panels=[]
function panel(i){
 if(panels[i])return panels[i]
 const geo=new BoxGeometry(shieldWidth/2,shieldHeight,shieldDepth)
 const {uv,normal}=geo.attributes
 for(let n=0;n<uv.count;n++){
  if(normal.getZ(n)>.9)uv.setX(n,(i+uv.getX(n))*.5)
  else uv.setXY(n,.008,.01)
 }
 return panels[i]=geo
}

// A small dynamic face texture per pooled prop. The ten amber cells and
// impact marks are only repainted on a hit, never during ordinary pursuit.
function paint(shield,left,impact){
 const map=shield.userData.material.map
 if(!map)return
 const g=map.image.getContext('2d')
 if(!impact){
  g.fillStyle='#121e2b';g.fillRect(0,0,256,448)
  g.fillStyle='#526379';g.fillRect(5,5,246,438)
  g.fillStyle='#202d40';g.fillRect(8,8,240,432)
  g.fillStyle='#0d1522';g.fillRect(25,32,206,83)
  g.fillStyle='#6a859c';g.fillRect(31,38,194,68)
  g.fillStyle='#344c60';g.fillRect(31,42,194,64)
  g.fillStyle='#4d687b';g.fillRect(31,42,194,23)
  g.fillStyle='#aecbdb';g.fillRect(31,42,194,3)
  for(let x of [16,240])for(let y of [16,119,249,430]){
   g.fillStyle='#afbac2';g.fillRect(x-2,y-2,4,4)
  }
  g.fillStyle='#102135';g.fillRect(16,136,224,104)
  g.textAlign='center';g.fillStyle='#f8f9ef';g.font='900 49px sans-serif'
  g.fillText('경 찰',128,187)
  g.font='bold 37px sans-serif';g.fillText('POLICE',128,227)
  for(let i=0;i<6;i++){
   g.fillStyle='#101924';g.fillRect(30+i*36,288,17,124)
   g.fillStyle='#445469';g.fillRect(30+i*36,288,3,124)
  }
 }else{
  const {x,y}=shield.worldToLocal(point.copy(impact))
  const cx=(x/shieldWidth+.5)*256,cy=(.5-y/shieldHeight)*448
  for(const [n,ink] of [[8,'#96a0aa'],[6,'#0a1016'],[3,'#313d48']]){
   g.beginPath();g.arc(cx,cy,n,0,Math.PI*2);g.fillStyle=ink;g.fill()
  }
  g.strokeStyle='#b4b9ba';g.lineWidth=1.5
  for(let i=0;i<5;i++){
   const a=i*1.258+left,dx=Math.cos(a),dy=Math.sin(a),r=13+(i%3)*6
   g.beginPath();g.moveTo(cx+dx*7,cy+dy*7)
   g.lineTo(cx+dx*10-dy*3,cy+dy*10+dx*3)
   g.lineTo(cx+dx*r,cy+dy*r);g.stroke()
  }
 }
 for(let i=0;i<shieldCapacity;i++){
  g.fillStyle=i>=left?'#080f19':left<=3?'#ff5328':'#ffca48'
  g.fillRect(25+21*i,255,17,11)
 }
 map.needsUpdate=true
}
function build(){
 const shield=new Group()
 shield.name='경찰 방패'
 let map=null
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas')
  c.width=256;c.height=448
  map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace
 }
 const material=new MeshPhongMaterial({map,shininess:38,specular:0x596774})
 shield.userData.material=material
 for(let i=0;i<2;i++){
  const half=new Mesh(panel(i),material)
  half.receiveShadow=true;shield.add(half)
 }
 return shield
}

export function fitShield(base,o){
 if(base.riotShield)base.riotShield.visible=false
 if(!o.police||!o.shieldBearer||!o.hp)return
 const shield=base.riotShield??=build()
 o.root.add(shield)
 o.shield=shield;o.shieldHP=shieldCapacity;o.shieldAt=-Infinity
 paint(shield,o.shieldHP)
 shieldPose(o,0)
}
export function strikeShield(o,hit,now){
 if(!o.hp||!o.shieldHP||!o.shield?.visible)return false
 o.shieldAt=now
 paint(o.shield,--o.shieldHP,hit)
 if(!o.shieldHP){
  o.cd=Math.max(o.cd,.65)
  o.time=1.1;o.msg='방패 파손! 엄호해!'
 }
 return true
}
export function shieldPose(o,now){
 const shield=o.shield
 if(!shield)return
 const age=now-o.shieldAt,broken=!o.shieldHP
 shield.visible=!!(o.hp&&!o.down&&!o.swing&&(!broken||age<.42))
 if(!shield.visible)return
 const kick=Math.max(0,1-age/.13),sway=(o.stride||0)*Math.sin(o.phase||0)
 shield.position.set(.126+.012*sway,.919+.016*sway,.51-.018*kick)
 shield.rotation.x=.052*kick
 shield.userData.material.emissive.setRGB(.21*kick,.08*kick,.018*kick)
 const t=broken?age/.42:0
 for(let i=0;i<2;i++){
  const s=i?1:-1,h=shield.children[i]
  h.position.set(s*(shieldWidth*.25+.31*t),-.88*t*t,.27*t)
  h.rotation.set(-1.51*t,.23*t*s,-.36*s*t)
 }
 if(!broken&&o.gun&&o.limbs?.length===2&&!o.hit){
  const [firing,grip]=o.limbs
  // Keep the pistol beside the panel instead of pushing its muzzle through it.
  firing.arm.rotation.z=-.168
  grip.arm.rotation.set(-.46,0,-.075)
  grip.elbow.rotation.x=-1.98
  grip.hand.rotation.x=.9
 }
}
