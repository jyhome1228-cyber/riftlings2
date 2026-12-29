import {rally} from './washroom.js'
import {opening,callColleagues,riseFromDesk} from './scene-story.js'
import {createGolfClub,restClub,equipClub,unequipClub} from './golf.js'
import {departments,remark,insult,liftReinforcements} from './tenants.js'
import {setDepartment} from './corridor.js'
import {crowd} from './crowd.js'
import {storeys} from './storeys.js'
import {equipment} from './kit.js'
import {towerUI} from './tower-ui.js'
import {provoke,lobbyEncounter} from './encounter.js'
import {pane,strikeGlass} from './glass.js'
import {createSplinters} from './splinters.js'
import {dressStudio} from './studio.js'
import {finish,interior,glazing} from './surfaces.js'
import {doorSound} from './door.js'
import {createPose,carryFrame} from './motion.js'
import {createLockers} from './lockers.js'
import {createPropFX,detailBook} from './props.js'
import {advanceFlight,launch,thud} from './impulse.js'
import {candidates,selectable,bodyContact,breakableAhead,launchVelocity} from './interact.js'
import {buildFloors,liftZ} from './floors.js'
import {routing,insults} from './pursuit.js'
import seoul from './seoul.js'
import {dressActor} from './tailor.js'
import {strikePoint,contactGap} from './contact.js'
import {registerDesk,itemName,refill,drink} from './desk-items.js'
import {clearRagdolls,prepare,collapse,simulate,toss,retrieve} from './rag.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id), V=T.Vector3, {sin:S,cos:C,PI,abs,min,max,hypot}=Math
const scene=new T.Scene, camera=new T.PerspectiveCamera(58,1,.04,90), renderer=startRenderer()
function startRenderer(){
 try {return new T.WebGLRenderer({antialias:true})}
 catch(error){
  document.body.classList.add('gpuUnavailable')
  $('webglNotice').hidden=false
  $('retry').onclick=()=>location.reload()
  throw error
 }
}
const canvas=renderer.domElement
document.body.prepend(canvas)
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<.82?72:58
 camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(1.45,devicePixelRatio,1420/Math.sqrt(innerWidth*innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
}
resize();onresize=resize
scene.background=new T.Color(0xffedd3)
scene.fog=new T.FogExp2(0xd5e3ee,.012)
scene.add(new T.HemisphereLight(0xfff9ef,0xc0ccdf,1.75))
const sun=new T.DirectionalLight(0xffe1bf,1.95)
sun.position.set(-7,5,-4);scene.add(sun)
const mats=new Map, cube=new T.BoxGeometry, ball=new T.SphereGeometry(.5,10,8)
function put(parent,obj,x,y,z){parent.add(obj);obj.position.set(x,y,z);return obj}
function group(parent,x=0,y=0,z=0){return put(parent,new T.Group,x,y,z)}
function mesh(parent,color,x,y,z,w,h,d,geo=cube){
 if(!mats.has(color))mats.set(color,color.isMaterial?color:new T.MeshLambertMaterial({color}))
 let m=put(parent,new T.Mesh(geo,mats.get(color)),x,y,z);m.scale.set(w,h,d);return m
}
const oval=(...args)=>mesh(...args,ball)
function texture(draw){
 const c=document.createElement('canvas');c.width=c.height=512;draw(c.getContext('2d'))
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const carpet=texture(g=>{
 g.fillStyle='#697480';g.fillRect(0,0,512,512)
 for(let k=0;k<4;k++){
 g.save();g.translate(128+256*(k%2),128+256*Math.floor(k/2));if(k===0||k===3)g.rotate(PI/2)
 for(let u=-128;u<128;u+=3){g.fillStyle=['#2c374847','#ebf4ff30','#142c431a','#cedae524'][Math.floor(Math.random()*4)];g.fillRect(u,-128,2,256)}
 g.strokeStyle='#20334870';g.lineWidth=2;g.strokeRect(-128,-128,256,256);g.restore()
 }
 for(let i=0;i<60000;i++){g.fillStyle=Math.random()<.5?'#16233222':'#ffffff20';g.fillRect(Math.random()*512,Math.random()*512,1,5)}
 g.strokeStyle='#23344355';g.strokeRect(0,0,512,512)
})
carpet.wrapS=carpet.wrapT=T.RepeatWrapping;carpet.repeat.set(10,12);carpet.anisotropy=4
const skyline=new T.TextureLoader().load(seoul)
skyline.colorSpace=T.SRGBColorSpace
const city=new T.MeshBasicMaterial({map:skyline,side:T.DoubleSide,fog:false})
const glass=glazing(),windows=[]
const items=[]
const flatPaint=new T.MeshLambertMaterial({vertexColors:true})

let holding=null,throwTime=0,reachTime=0,pendingThrow=false,look=0,tilt=0
const room=group(scene),steel=0x354352,white=0xe6e5df,wood=0xc09971
const box=(...a)=>mesh(room,...a)
box(interior(new T.MeshStandardMaterial({map:carpet,bumpMap:carpet,bumpScale:.003,roughness:.94})),0,-.06,0,14,.12,16)
const plaster=texture(g=>{
 g.fillStyle='#deded9';g.fillRect(0,0,512,512)
 for(let j=0;j<9600;j++){g.fillStyle=j%2?'#34353645':'#ffffff69';g.fillRect(512*Math.random(),512*Math.random(),1+Math.random()*3,1.8)}
 for(let j=0;j<2;j++){g.strokeStyle='#918e88';g.lineWidth=2;g.strokeRect(0,256*j,512,256)}
})
plaster.wrapS=plaster.wrapT=T.RepeatWrapping;plaster.repeat.set(7,8)
const ceiling=new T.MeshStandardMaterial({map:plaster,bumpMap:plaster,bumpScale:.0015})
box(ceiling,0,3.63,0,14,.12,16)
const wallFinish=interior(finish(1,0xeff1ed,7,2))
for(let side of [-1,1]){
 box(wallFinish,side*7,1.8,0,.1,3.6,16)
 box(steel,side*6.93,.08,0,.06,.16,16)
 if(side>0){
  box(0x858783,0,.35,side*8,14,.7,.1)
  for(let x=-7;x<=7;x+=1.4)box(steel,x,2,side*8,.06,3.3,.08)
  for(let j=0;j<7;j++)box(white,0,3.52-j*.085,side*7.93,14,.038,.11)
 }
 const exterior=mesh(scene,city,0,1,side>0?37:-55,98,39,1,new T.PlaneGeometry())
 exterior.rotation.y=side>0?PI:0
 if(side>0)for(let i=0;i<10;i++)windows.push(pane({parent:room,material:glass,x:-6.3+1.4*i,y:2.14,z:7.97,
  width:1.35,height:2.88,exterior:true}))
 if(side>0)for(let i=-4;i<=4;i++){
 const x=i*5.3+1.4,base=-5-3*C(i*4),z=side*(21+S(i*6)*6)
 box(0x596572,x,base-5,z,3.5,10,3.7)
 box(0x84909a,x+.56,base+.35,z,1.2,.69,1.2)
 for(let y=0;y<9;y++)box(0x273a51,x,base-.55-y*.85,z-side*1.86,3.38,.61,.03)
 }
}
const oak=interior(finish(0,0xf5c89b,1,.74,19))
const diffuser=new T.MeshBasicMaterial({color:0xfffbef})
for(let x=-6;x<=6;x+=2){
 box(0x949995,x,3.555,0,.025,.025,16)
 for(let z=-6;z<=6;z+=3){
 box(steel,x,3.546,z,1.32,.048,.53)
 box(white,x,3.522,z,1.29,.025,.51)
 for(let u of [-1,1])box(diffuser,x,3.503,z+.116*u,1.2,.018,.193)
 }
 if(x%4===0)for(let z of [-4,2]){
 box(0x858b91,x+.8,3.53,z,.9,.05,.59)
 for(let j=0;j<15;j++)box(white,x+.8,3.494,z-.25+j*.036,.82,.028,.017)
 }
}
for(let z=-7;z<=7;z++)box(0x949995,0,3.555,z,14,.025,.02)
const blocks=[]
const titles=['TYPE','SEOUL','FORM','OBJECT']
const inks=['#213345','#ab553a','#366663','#454552']
const covers=titles.map((name,i)=>new T.MeshStandardMaterial({map:texture(g=>{
 g.fillStyle=inks[i];g.fillRect(0,0,512,512)
 g.fillStyle='#ece7dc';g.font='bold 99px Arial';g.fillText(name,27,112)
 g.font='24px Arial';g.fillText('STUDIO  /  VOL. 0'+(i+1),30,153);g.fillRect(30,178,448,3)
 for(let j=0;j<12;j++)g.fillRect(30+j*36,225,16,100+87*S(j*.4))
 g.font='bold 22px Arial';g.fillText('NINE   DESIGN   PRESS',30,480)
})}))
function book(x,y,z,i,flat){
 const b=group(scene,x,y,z)
 mesh(b,0xe7decb,0,0,0,.19,.047,.26)
 mesh(b,covers[i],0,.026,0,.2,.006,.271)
 mesh(b,covers[i],0,-.026,0,.2,.006,.271)
 mesh(b,covers[i],-.098,0,0,.009,.056,.27)
 for(let k=-2;k<=2;k++)mesh(b,0xc2b8a5,0,k*.008,.13,.188,.001,.002)
 mesh(b,0xe2cba8,-.103,0,.088,.003,.042,.011)
 mesh(b,0xe2cba8,-.103,0,-.067,.003,.026,.069)
 if(!flat)b.rotation.set(PI/2,0,-PI/2,'XYZ')
 else{
  b.rotation.y=.22
  mesh(b,0x232327,.067,.031,0,.011,.003,.274)
  mesh(b,0xb95b44,.023,.009,.146,.009,.003,.033)
  mesh(b,0xc9ae73,-.021,.03,-.063,.072,.002,.003)
 }
 detailBook(b,mesh,i)
 batch(b);b.children.forEach(m=>{m.castShadow=true;m.receiveShadow=true})
 items.push({node:b,label:flat?'다이어리':'책',diary:flat,title:titles[i],variant:flat?'diary'+i:null})
}
const ceramics=[0x9f4531,0xcedbe0].map(color=>new T.MeshPhongMaterial({color,specular:0x807461,shininess:66}))
const coffee=new T.MeshPhongMaterial({color:0x352421,specular:0xb48d69,shininess:89})
const fileCover=new T.MeshPhongMaterial({color:0x314965,specular:0x283644,shininess:17})
const porcelainRim=new T.TorusGeometry(.069,.0026,6,32).rotateX(Math.PI/2)
const crema=new T.MeshPhongMaterial({color:0xc29e75,shininess:50})
function desk(x,z){
 blocks.push([x,z,1.03,.49])
 const file=group(scene,x-.68,.816,z+.07)
 mesh(file,white,0,0,0,.29,.066,.37)
 mesh(file,fileCover,0,.036,0,.304,.009,.38)
 mesh(file,fileCover,-.148,0,0,.009,.074,.38)
 for(let k=0;k<5;k++)mesh(file,0xc0b7a7,0,k*.011-.022,.185,.275,.0013,.0018)
 mesh(file,0xf3b748,.15,.017,-.098,.027,.006,.056)
 mesh(file,0xf0ece7,0,.042,0,.16,.005,.067)
 items.push({node:file,label:'서류철'})
 for(let i=0;i<4;i++)book(x+.62+.061*i,.916,z-.281,i,false)
 book(x+Math.sign(-x)*.866,.814,z+.307,Math.abs(Math.round(z*2))%4,true)
 const cup=group(scene,x+.68,.86,z+.21)
 mesh(cup,ceramics[+(x>0)],0,0,0,.14,.155,.14,new T.CylinderGeometry(.5,.44,1,32,1,true))
 mesh(cup,ceramics[+(x>0)],0,-.003,0,.13,.15,.13,new T.CylinderGeometry(.5,.44,1,32,1,true).scale(-1,1,1))
 mesh(cup,ceramics[+(x>0)],0,.078,0,1,1,1,porcelainRim)
 mesh(cup,ceramics[+(x>0)],0,-.074,0,.124,.009,.124,new T.CylinderGeometry(.5,.5,1,32))
 oval(cup,coffee,0,.065,0,.131,.002,.131)
 for(let k=0;k<8;k++)oval(cup,crema,.058*S(k*.13),.066, .058*C(k*.13),.002+(k%3)*.001,.0008,.003)
 mesh(cup,ceramics[+(x>0)],.076,.008,0,.043,.046,.04,new T.TorusGeometry(1,.21,7,18))
 items.push({node:cup,label:'머그컵',coffee:true})

}
for(let x of [-4.25,-2.17,2.17,4.25])for(let z of [-4.8,-1.35,2.1,5.55]){
 desk(x,z)
}
dressStudio({room,mesh,oak,items,scene})
for(const it of items)if(it.kind==='chair'){
 const v=it.node.position
 const rect=[v.x,v.z,.25,.24,1.03]
 rect.item=it;it.block=rect;blocks.push(rect)
}
// Batch fixed geometry and each rigid limb separately.
function batch(root){
 const sets=new Map
 for(const m of [...root.children])if(m.isMesh){
 m.updateMatrix();let geo=m.geometry.clone().applyMatrix4(m.matrix)
 // Bake plain opaque paint into vertex colours. Decals and textured
 // finishes retain their own samplers and UVs.
 let mat=m.material
 if(mat.isMeshLambertMaterial&&!mat.map&&!mat.vertexColors&&!mat.transparent&&mat.side===T.FrontSide){
  const n=geo.attributes.position.count,ink=new Float32Array(3*n)
  for(let k=0;k<n;k++)mat.color.toArray(ink,k*3)
  geo.setAttribute('color',new T.BufferAttribute(ink,3))
  mat=flatPaint
 }
 if(!sets.has(mat))sets.set(mat,[])
 sets.get(mat).push(geo);root.remove(m)
 }
 for(const [mat,gs] of sets)root.add(new T.Mesh(mergeGeometries(gs),mat))
}
// Untouched loose props share draw calls. On pickup only the selected
// copy leaves its batch and follows the hand and the physics body.
const parked=group(scene),racks=new Map()
function hideSlot(item){
 if(!item.slot)return
 const {pool,index}=item.slot
 pool.forEach(m=>{m.setMatrixAt(index,new T.Matrix4().makeScale(0,0,0));m.instanceMatrix.needsUpdate=true})
 item.node.visible=true
 item.slot=null
}
for(const item of items){
 const label=item.variant||item.title||item.label+(item.node.position.x<0?'L':'R')
 registerDesk(item)
 if(!item.title)batch(item.node)
 if(item.coffee)item.liquid=item.node.children.filter(m=>m.material===coffee||m.material===crema)
 if(!racks.has(label))racks.set(label,[])
 racks.get(label).push(item)
}
for(const row of racks.values()){
 const pool=row[0].node.children.map(m=>{
  const inst=new T.InstancedMesh(m.geometry,m.material,row.length)
  inst.castShadow=inst.receiveShadow=true
  parked.add(inst);return inst
 })
 row.forEach((item,index)=>{
  item.node.updateMatrix()
  item.node.visible=false
  item.slot={pool,index}
  for(const m of pool)m.setMatrixAt(index,item.node.matrix)
 })
}
batch(room)
const floors=buildFloors(scene,mesh,batch,city,steel,white,oak,oval,group,texture)
for(const [cosmetic,x,label,color] of [['powder',3.7,'쿠션 팩트',0xeab7ab],['lip',4.72,'립스틱',0xad234b]]){
 const node=group(scene,x,.82,-21.96)
 const round=new T.CylinderGeometry(.5,.5,1,18)
 const w=cosmetic==='lip'?.044:.15
 mesh(node,0x342736,0,0,0,w,.053,w,round)
 mesh(node,0xdcac66,0,.028,0,w,.009,w,round)
 mesh(node,color,0,.052,0,w*.9,.041,w*.9,round)
 items.push({node,label,cosmetic})
}
floors.panes.push(...windows)
const shards=createSplinters(scene)
const lockers=createLockers({scene,mesh,batch})
blocks.push(...lockers.blocks)
prepare(blocks,floors.stationary,floors.moving,items)
const pursue=routing(blocks,floors)
const propFX=createPropFX(scene,hideSlot)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
sun.castShadow=true
sun.position.set(-4,7,6)
sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:1536)
Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:28})
sun.shadow.normalBias=.012;sun.shadow.bias=-.00025
room.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=!m.material.transparent&&m.material!==ceiling&&m.material.color.getHex()!==white&&m.material!==wallFinish&&!m.material.isMeshBasicMaterial}})
function downlight(col,intensity,z){
 const light=put(scene,new T.SpotLight(col,intensity,8,1.34,.72,1.9),0,3.37,z)
 scene.add(light.target)
 return light
}
const spill=downlight(0xffeed3,8,-4),keyLight=downlight(0xfff5e6,8,3)
scene.children.find(l=>l.isHemisphereLight).intensity=1.26
const shadow=new T.MeshBasicMaterial({map:texture(g=>{
 let d=g.createRadialGradient(256,256,0,256,256,256);d.addColorStop(0,'#111a29aa');d.addColorStop(1,'#111a2900');g.fillStyle=d;g.fillRect(0,0,512,512)
}),transparent:true,depthWrite:false})
const patches=group(scene)
for(const rect of blocks){
 const [x,z,w,d]=rect
 if(rect.item){
  rect.item.shadow=mesh(scene,shadow,x,.004,z,.99,1,1.01,new T.PlaneGeometry().rotateX(-PI/2))
 }else mesh(patches,shadow,x,.003,z,w*3.6,1,d*4,new T.PlaneGeometry().rotateX(-PI/2))
}
batch(patches)
function actor(i,name,x,z,maxHP,coat,line){
 const root=group(scene,x,0,z),body=group(root,0,.91),torso=group(body),head=group(torso,0,.58)
 const {limbs,expression,suit}=dressActor({body,torso,head,mesh,oval,group,coat,i})
 root.traverse(n=>{if(n.isGroup)batch(n)})
 root.traverse(n=>{if(n.isMesh){n.receiveShadow=true;n.castShadow=n.geometry.attributes.position.count>60}});const tag=document.createElement('div');tag.className='tag';document.body.append(tag)
 tag.innerHTML='<span></span>'+name+'<i><em></em></i>'
 if(!i)tag.hidden=true;const floor=mesh(scene,shadow,x,.009,z,1.13,.75,1,new T.PlaneGeometry());floor.rotation.x=-PI/2
 return {suit,expression,root,body,torso,head,limbs,tag,floor,pos:root.position,name,i,hp:maxHP,maxHP,line,home:z,homePos:root.position.clone(),phase:0,hit:0,cd:0,count:0,fall:0,time:0}
}
const p=actor(0,'박 대리',-2.17,3.05,100,0x243958,'')
const occupants=crowd(actor,p,uniform,(base,o)=>{
 base.styles??={}
 for(const node of Object.values(base.styles))node.visible=false
 const kind=o.role==='clean'?'grey':['partner','powder','lip'].includes(o.role)?'long':null
 if(!kind)return
 if(!base.styles[kind]){
  const hair=base.styles[kind]=group(base.head),gray=kind==='grey',tone=gray?0xada9a4:0x382622
  oval(hair,tone,0,.113,-.027,.137,.106,.136)
  oval(hair,tone,0,gray?.1:-.039,-.126,.104,gray?.084:.208,.087)
  for(const j of [-1,1])oval(hair,tone,j*.1,.023,-.023,.039,gray?.085:.144,.085)
  batch(hair)
 }
 base.styles[kind].visible=true
})
function uniform(role){
 const patch=group(role.torso)
 const symbol=new T.MeshBasicMaterial({map:texture(g=>{
  g.fillStyle='#102436';g.fillRect(0,0,512,512)
  g.strokeStyle='#d2b379';g.lineWidth=21;g.strokeRect(13,13,486,486)
  g.fillStyle='#ffe6ac';g.font='bold 140px Arial';g.textAlign='center'
  g.fillText('보안',256,240);g.font='bold 80px Arial';g.fillText('SECURITY',256,371,445)
 })})
 mesh(patch,symbol,0,.393,-.151,.246,.121,.014)
 for(const j of [-1,1]){
  mesh(patch,0xd7b675,.174*j,.561,0,.106,.025,.115)
  mesh(patch,0x132637,.174*j,.575,0,.039,.008,.113)
 }
 mesh(patch,symbol,-.137,.409,.131,.095,.084,.018).rotation.y=-.42
 batch(patch);return patch
}
const {staff,npcs,guards,all}=occupants,keys=new Set
const lobby=lobbyEncounter(),supply=equipment(scene,group,mesh,batch)
const switchFixtures=storeys({items,blocks,floors,hideSlot,shards,propFX})
let current=3,securityNotice=0,guarded=false,gunMode=false,fireWait=0,chainKick=false,rounds=12,reload=0
setDepartment(current)
scene.add(sun.target)
const story=opening(),club=createGolfClub(),clubSpot=new V(.88,0,1.92)
let ownClub=false,clubQueued=false,squad=[],fightTime=0,showMessage=0
const kim=staff.find(o=>o.golf)
kim.practice=true
equipClub(club,kim)
const clubNear=()=>current===3&&!ownClub&&!story.locked&&p.pos.distanceTo(clubSpot)<2.2
function takeOffClub(){
 unequipClub(club,scene);club.visible=false;clubQueued=false
}
function takeClub(){
 if(!p.hp||gunMode||seated||rise||holding||lockers.active||p.swing||floors.riding||floors.choosing||!ownClub&&!clubNear())return
 if(p.club)takeOffClub()
 else{
  ownClub=true
  club.visible=true
  equipClub(club,p)
  thud(audio,'metal',.48)
  notice=1.08;$('hit').textContent='골프채 장착'
 }
}
function occupied(x,z){
 return npcs.some(o=>o.hp&&o.seatBlend&&abs(o.seat.x-x)<.06&&abs(o.seat.z-z)<.06)
}
function intro(dt){
 if(current!==3||!p.hp)return
 const close=!rise&&!seated&&dist(kim)<1.49&&abs(p.pos.x)<.995
 const action=story.step(dt,close)
 if(action==='notify'){
  mechanism('stop')
 }else if(action==='complain'){
  guarded=false;crouch=false;air=0;combo=0
  kim.practice=false
  restClub(club,scene,clubSpot.x,clubSpot.z)
  kim.msg='야, 이걸 일이라고 했어? 정신 안 차려!';kim.time=1.98
  face(kim,p);face(p,kim)
  yaw=Math.atan2(kim.pos.x-p.pos.x,p.pos.z-kim.pos.z)
  pitch=.15;duel=2.1
 }else if(action==='hit'){
  kim.swing={type:'오른훅',target:p,t:0,duration:.59,leg:false,side:-1,opener:true}
 }
 if(story.waiting&&dist(kim)>.72){
  face(kim,p)
  const step=min(dist(kim)-.72,2.2*dt),a=kim.root.rotation.y
  move(kim,S(a)*step,C(a)*step)
  kim.moving=true
 }
 if(floors.waiting&&elapsed-fightTime>3&&p.pos.z< -17.25&&floors.approach()){
  squad=liftReinforcements().map(r=>occupants.add(r))
  pursue.invalidate()
 }
 if(squad.length&&!floors.ascending&&!squad[0].engaged){
  for(const [i,o] of squad.entries()){
   o.engaged=true;o.count=1;o.join=true;o.msg=o.line;o.time=2.4
   o.nextShout=elapsed+4;o.nextThrow=Infinity
   o.quietUntil=elapsed+.32+i*.19
  }
 }
 if(floors.locked&&squad.length&&squad.every(o=>!o.hp&&!o.flight)){
  floors.release();showMessage=2.5
 }
}
function notifyStory(touch){
 const phase=story.phase,active=current===3&&!ended&&!floors.riding&&!floors.choosing&&p.hp
 $('notification').hidden=!active||phase!=='message'
 const thought=phase==='thought'?'아, 회사 개짜증 나네… 진짜 못 해 먹겠다.':
  phase==='counter'&&story.time<3.1?'나도 반격해 볼까?':''
 $('storyLine').hidden=!active||!thought
 $('thought').textContent=thought
 $('clubMarker').hidden=true
 let title=''
 if(active){
  if(phase==='message')$('tip').textContent=seated?(touch?'터치해서 일어나기':'C  의자에서 일어나기'):'골프 연습 중인 김 부장에게 다가가세요'
  if(story.waiting)$('tip').textContent='김 부장'
  if(phase==='counter'&&story.time<5&&!clubNear()&&!holding&&!nearestItem())$('tip').textContent=touch?'훅  ·  발차기':'좌클릭  훅    우클릭  발차기'
  if(!story.locked&&!ownClub&&p.pos.distanceTo(clubSpot)<5){
   const q=clubSpot.clone().setY(1.13).project(camera)
   if(q.z>0&&q.z<1&&abs(q.x)<.9&&abs(q.y)<.85){
    const marker=$('clubMarker')
    marker.hidden=false;marker.style.left=(50+q.x*50)+'%';marker.style.top=(50-q.y*50)+'%'
   }
  }
  if(clubNear()&&!holding&&!selected){
   $('grab').textContent='골프채'
   $('tip').textContent=touch?'골프채 집기  ·  휘두르기':'F  골프채 집기    좌클릭  휘두르기'
  }
  if(floors.ascending)title='승강기 접근 중   '+floors.level+'  ↑  3F'
  else if(floors.locked&&squad.length)title='승강기 앞  ·  '+squad.filter(o=>o.hp).length+'명 남음'
  else if(showMessage>0)title='승강기 이용 가능'
  else if(floors.waiting&&elapsed-fightTime>3&&p.pos.z< -7.65)title='아래층에서 지원 인력이 올라옵니다'
 }
 $('mission').hidden=!title
 $('mission').textContent=title
 $('clubSwitch').hidden=!ownClub||gunMode||!!holding||!!ended||floors.inCab||floors.riding
 $('clubSwitch').textContent=p.club?'골프채 넣기':'골프채 들기'
 if(p.club){
  $('jab').textContent='스윙'
  if(!ended&&!floors.inCab&&!nearKit()&&!floors.riding&&!floors.near(p.pos)&&!lockers.active&&!lobby.active){
   if(closest()||current===3&&squad.length&&floors.locked||current===1&&lobby.active)$('tip').textContent=touch?'골프채 휘두르기':'좌클릭  스윙    B  골프채 넣기'
   else if(nearestItem())$('tip').textContent=touch?'골프채 넣기':'B  골프채 넣기'
  }
 }
}
function pistol(o){
 const hand=o.limbs[0].hand
 o.gun=group(hand,0,-.083,0)
 mesh(o.gun,0x232b36,0,-.079,0,.047,.222,.062)
 mesh(o.gun,0x141c24,0,-.018,.053,.04,.062,.134).rotation.x=-.18
 mesh(o.gun,0xc3ced6,0,-.175,-.03,.015,.03,.007)
 o.muzzle=group(o.gun,0,-.206,0)
}
function stow(o){
 o.gun?.removeFromParent();o.gun=o.muzzle=null;o.drawTime=0
}
function orient(){
 yaw=current===1?0:PI
 p.root.rotation.y=PI-yaw
 pitch=.16;look=tilt=0
}
function resetInput(){
 keys.clear();guarded=false;joyX=joyY=0;touchRun=false;stick.classList.remove('running');drag=null
 stick.firstChild.style.transform=''
 if(stickControl!==null&&stick.hasPointerCapture(stickControl))stick.releasePointerCapture(stickControl)
 stickControl=null
}
function travel(n){
 if(!floors.choosing||!floors.choose(n))return
 resetInput()
 if(holding)release(p,true)
 clubQueued=false
 for(const o of npcs){
  if(o.holding)release(o,true)
  o.swing=null
 }
 p.swing=p.recoil=kneeLock=null
 combo=air=duel=notice=glassFocus=0
 crouch=chainKick=queueHook=false
 p.pos.set(0,0,liftZ-14.7)
 p.footwork=null
 gunMode=false;stow(p);lobby.leave();securityNotice=0
 $('hit').textContent=''
}
function arrive(floor){
 clearRagdolls()
 setDepartment(floor)
 switchFixtures(current,floor)
 const index=blocks.indexOf(supply.block)
 if(index!==-1)blocks.splice(index,1)
 if(floor===2)blocks.push(supply.block)
 occupants.enter(floor)
 if(!ownClub)club.visible=floor===3
 squad=[]
 pursue.invalidate()
 current=floor
 selected=selectionOrigin=aimTarget=null;choices=[]
 p.pos.set(0,0,liftZ-14.7);orient()
}
const nearKit=()=>current===2&&!lobby.found&&!floors.riding&&supply.near(p.pos)
function holster(){
 if(!nearKit()||holding||p.swing||air||!p.hp)return
 if(p.club)takeOffClub()
 lobby.find()
 face(p,{pos:supply.cart.position})
 p.pocket=.68
 thud(audio,'metal',.35)
 $('hit').textContent='권총을 품에 넣었습니다';notice=1.65
}
function chooseFists(){
 if(!lobby.offer(elapsed))return
 if(p.club)takeOffClub()
 lobby.decline()
}
function toggleGun(){
 if(current!==1||floors.riding||floors.choosing||!p.hp||ended||!gunMode&&!guards.some(g=>g.hp)||!lobby.toggle(elapsed))return
 gunMode=lobby.drawn;guarded=false
 if(gunMode){
  if(p.club)takeOffClub()
  pistol(p);p.drawTime=.48;fireWait=.48
  p.swing=null;chainKick=queueHook=false
 }else stow(p)
 thud(audio,'metal',.35)
}
function witness(victim){
 if(current!==1||floors.riding||!lobby.alert(victim,guards,p,canSee,elapsed))return
 for(const [i,g] of guards.entries()){
  g.time=2;g.msg=['거기 멈추세요!','고객님, 뒤로 가세요!','무슨 일이야!'][i]
  g.cd=.75+.2*i;g.delay=.13+i*.11
 }
 if(!lobby.found)securityNotice=2.3
}
// All damage sources use the same physical sheet. Release the obstruction
// on the impact frame; the animation of falling pieces continues separately.
let glassFocus=0,glassFraming=0
function hitPane(hit,power){
 if(!strikeGlass(hit,power,shards,audio))return false
 const broken=hit.pane.broken
 if(broken)pursue.invalidate()
 const close=hit.point.distanceTo(p.pos)<3.4
 if(close){
  shake=Math.max(shake,broken?.045:.024)
  glassFocus=1
  freeze=Math.max(freeze,broken?.032:.019)
 }
 return true
}
const traces=[]
function fire(from,to){
 const start=from.muzzle.getWorldPosition(new V()),end=to?to.pos.clone().setY(1.35):start.clone().addScaledVector(new V(S(yaw),.14-pitch,-C(yaw)),15)
 if(from===p&&!to){
  const d=end.clone().sub(start),span=Math.hypot(d.x,d.z)
  const hit=floors.glassAt(start,d.x,d.z,span,start.y,.012,d.y/span)
  if(hit&&hitPane(hit,1.64))end.copy(hit.point)
 }
 const line=new T.Line(new T.BufferGeometry().setFromPoints([start,end]),new T.LineBasicMaterial({color:0xffcf73}))
 scene.add(line);traces.push({line,time:.088});from.kickback=.14;impact(true)
 if(to&&to.hp&&floors.clear(from.pos,to.pos))damage(from,to,'사격')
}
let aimTarget=null
function acquire(){
 const valid=guards.filter(o=>o.hp&&!o.down&&floors.clear(p.pos,o.pos)).map(o=>{
 const projected=o.pos.clone().setY(1.33).project(camera)
 return {o,projected,d:hypot(projected.x*camera.aspect,projected.y)}
 }).filter(a=>a.projected.z>0&&a.projected.z<1&&a.d<.65)
 const pick=valid.sort((a,b)=>a.d-b.d)[0]
 aimTarget=pick?.o
 const mark=$('aim')
 mark.style.left=(50+(pick?.projected.x||0)*50)+'%'
 mark.style.top=(50-(pick?.projected.y||0)*50)+'%'
 mark.style.color=pick?'#ffaf54':'#fff'
}
function shoot(){
 if(fireWait>0||reload>0||!p.hp||p.swing||floors.riding)return
 acquire()
 const o=aimTarget
 fireWait=.21;rounds--;if(!rounds)reload=1.18
 if(o)face(p,o)
 fire(p,o)
}
function security(o,dt){
 o.moving=false
 if(floors.riding||!p.hp||o.swing||o.hit>.12||o.flight||o.down)return
 const d=dist(o),sight=canSee(o.pos,p.pos)
 if(!lobby.active){
  if(d<3&&sight){face(o,p);speak(o)}
  return
 }
 o.delay=max(0,(o.delay||0)-dt)
 if(o.delay)return
 if(lobby.armed(elapsed)&&!o.gun){
  pistol(o);o.drawTime=.5;o.cd=.78+.23*(o.i%3);o.msg='무기 내려놔!';o.time=1
 }
 if(o.gun){
  if(!sight||d>7)navigate(o,p.pos,dt,2.95)
  else{
   face(o,p)
   if(o.cd<=0&&!o.drawTime){
    fire(o,p);o.cd=2.06+.27*(o.i%3);o.time=.81
    o.msg=['멈춰!','여기다!','지원 요청!'][o.i%3]
   }
  }
  return
 }
 if(!sight||d>1.05){navigate(o,p.pos,dt,d>2.2?3.98:2.48);return}
 face(o,p)
 if(o.cd>0)return
 const n=o.turn||0;o.turn=n+1
 const type=n%3===2?(d<.78?'니킥':'발차기'):n%3?'왼훅':'오른훅'
 o.swing={type,target:p,t:0,duration:n%3===2?.68:.53,leg:n%3===2,side:type==='왼훅'?1:-1}
 o.cd=1.58+.13*(o.i%3)
}
function speak(o){
 if(o.time>0||elapsed<(o.nextRemark||0))return
 o.msg=remark(o);o.time=o.client?2.47:1.92
 o.nextRemark=elapsed+(o.client?3.26:4.55)+Math.random()*.67
}
let touchRun=false,queuedSip=false
let air=0,combo=0,queueHook=false,crouch=false,cinema=false,seatX=-2.17,seatZ=3.05,exitX=-.63;let seated=true,rise=0,yaw=0,pitch=.19,joyX=0,joyY=0,freeze=0,shake=0,elapsed=0,notice=0,audio,ended=false
p.root.rotation.y=PI
function startAudio(){
 if(!audio && window.AudioContext)audio=new AudioContext()
 if(audio?.state==='suspended')audio.resume().catch(()=>{})
}
const mechanism=type=>doorSound(audio,type)
function sip(){
 if(p.sip||throwTime||pendingThrow||!p.hp)return
 if(p.hp>=p.maxHP){$('hit').textContent='체력이 가득 찼습니다';notice=1;return}
 if(reachTime){queuedSip=true;return}
 p.sip=.94;guarded=false
}
function updateSip(dt){
 if(!p.sip)return
 p.sip=max(0,p.sip-dt)
 if(p.sip<=.4&&holding?.coffee&&!holding.empty){
  const gain=drink(p,holding)
  if(gain){$('hit').textContent='커피  +'+gain+' HP';notice=1.2}
 }
}
function sitKey(mode='auto'){
 if(p.sip||queuedSip||floors.riding||floors.choosing)return
 if(mode==='seat'){
  if(seated||ended)return stand()
  if(story.waiting||lockers.active||air||rise||p.swing||throwTime||holding||!p.hp||gunMode||p.pocket)return
  return chairAction()
 }
 if(mode==='use'&&seated&&!ended)return
 if(holding?.coffee&&!holding.empty)return sip()
 if(!ended&&story.locked&&!seated)return
 if(floors.inCab&&!ended)return floors.request()
 if(nearKit()&&!floors.near(p.pos)&&!holding)return holster()
 if(!gunMode&&!ended&&!seated&&!rise&&!p.swing&&!air&&(lockers.active||!floors.near(p.pos)&&lockers.near(p.pos))){
  if(p.club)takeOffClub()
  if(holding){$('hit').textContent='먼저 손에 든 물건을 던지세요';notice=1;return}
  if(!lockers.toggle(p,audio,(x,z)=>!staff.some(o=>o.hp&&hypot(x-o.pos.x,z-o.pos.z)<.58)))return
  crouch=false;guarded=false;combo=0;chainKick=false;queueHook=false
  return
 }
 if(seated||ended)return stand()
 if(air||rise||p.swing||throwTime||!p.hp)return
 const door=floors.near(p.pos)
 if(door){
  if(!door.toggle(p.pos,mechanism)){
   $('hit').textContent='문에서 한 걸음 물러나세요';notice=1
  }
  return
 }
 if(holding||mode==='use')return
 chairAction()
}
function chairAction(){
 if(crouch){crouch=false;return}
 let near=blocks.filter(b=>b[2]===.25&&!occupied(b[0],b[1])).find(([x,z])=>hypot(x-p.pos.x,z-p.pos.z)<1.18)
 if(!near){crouch=!crouch;return}
 if(p.club)takeOffClub()
 ;[seatX,seatZ]=near;exitX=p.pos.x
 exitX=seatX+Math.sign(seatX)*(abs(seatX)<3?-1.54:1.54)
 p.pos.set(seatX,0,seatZ);p.root.rotation.y=PI;seated=true;crouch=false;yaw=0
}
function stand(){
 if(ended){location.reload();return}
 if(!seated)return
 seated=false;rise=1
}
function move(o,x,z){
 const v=o.pos
 function valid(x,z){return !(o===p&&story.locked&&z< -2.8)&&floors.valid(x,z)&&
 !(o!==p&&lockers.active&&hypot(x-lockers.current.x,z-lockers.current.z)<.95)&&(o===p||(current===1?z<liftZ-16.7:o.reinforcement||z>liftZ-12.7))&&!blocks.some(([a,b,w,h])=>abs(x-a)<w+.21&&abs(z-b)<h+.2)&&!all.some(k=>k!==o&&k.hp&&!k.down&&hypot(x-k.pos.x,z-k.pos.z)<.48)}
 if(valid(v.x+x,v.z))v.x+=x
 if(valid(v.x,v.z+z))v.z+=z
}
const dist=o=>o.pos.distanceTo(p.pos)
function closest(){return npcs.filter(o=>o.hp&&!o.down&&(!gunMode||o.security)&&dist(o)<1.38&&canSee(o.pos,p.pos)).sort((a,b)=>dist(a)-dist(b))[0]}
function face(o,k){o.root.rotation.y=Math.atan2(k.pos.x-o.pos.x,k.pos.z-o.pos.z)}
function intent(){
 const x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+joyX
 const y=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-joyY
 return {x,y,moving:hypot(x,y)>.12}
}
const sprintKey=()=>touchRun||keys.has('ShiftLeft')||keys.has('ShiftRight')
function jump(){
 if(lockers.active||holding||floors.riding||floors.choosing)return
 if(seated)return stand()
 if(!story.locked&&!air&&!rise&&p.hp&&!p.swing){
  p.stationaryJump=!intent().moving
  air=.72;queueHook=false;crouch=false;combo=0}
}
// Keep the displayed move through a short recoil so touch and mouse agree.
let kneeLock=null,kneeUntil=0
function kneeAvailable(target){
 if(!target)return false
 if(dist(target)<.75){kneeLock=target;kneeUntil=elapsed+.24;return true}
 return target===kneeLock&&dist(target)<.86&&elapsed<kneeUntil
}
function attack(kick){
 if(lockers.active||floors.choosing||floors.riding||p.drawTime||p.pocket)return
 if(seated||ended)return stand()
 if(!p.hp||rise||throwTime||floors.riding||story.locked||p.sip||queuedSip)return
 p.combatUntil=elapsed+2.2
 if(gunMode&&!kick&&!air)return shoot()
 if(holding){grab();return}
 if(p.club&&!kick&&!air){
  if(p.swing){clubQueued=true;return}
  const arc=npcs.filter(o=>o.hp&&!o.down&&dist(o)<2.1&&canSee(o.pos,p.pos))
  const score=o=>dist(o)-.51*((o.pos.x-p.pos.x)*S(yaw)-(o.pos.z-p.pos.z)*C(yaw))
  const target=arc.sort((a,b)=>score(a)-score(b))[0]
  if(target)face(p,target)
  else p.root.rotation.y=PI-yaw
  crouch=false;combo=0
  p.swing={type:'골프채',target,t:0,duration:.70,leg:false,side:-1,club:true}
  return
 }
 if(p.swing){if(kick&&!p.swing.leg)chainKick=true;else if(!kick&&p.swing.type==='오른훅')queueHook=true;return}
 crouch=false
 const input=intent(),running=!air&&input.moving&&sprintKey(),spin=!!air&&p.stationaryJump
 const heading=yaw+(running?Math.atan2(input.x,input.y):0)
 const fx=S(heading),fz=-C(heading)
 const reach=spin?1.24:air?2.05:running?(kick?2.06:1.67):kick?1.5:1.24
 let windowHit=floors.glassAt(p.pos,fx,fz,reach,air?1.49:kick?1.14:1.42,.084)
 const surface=!gunMode&&breakableAhead(items,p.pos,fx,fz,max(reach,1.4),canSee,.155)
 if(surface&&(!windowHit||surface.distance<windowHit.distance))windowHit=surface
 const type=spin?'되돌려차기':air?'날아차기':kick?(!running&&!windowHit&&kneeAvailable(closest())?'니킥':'발차기'):combo>0?'왼훅':'오른훅'
 const leg=type.endsWith('차기')||type==='니킥'
 const range=spin?1.33:air?2.18:running?(leg?2.13:1.84):leg?1.64:1.35
 const target=npcs.filter(o=>{
  if(!o.hp||o.down||gunMode&&!o.security)return false
  const d=dist(o),ahead=(o.pos.x-p.pos.x)*fx+(o.pos.z-p.pos.z)*fz
  return d<range&&(!windowHit||d<windowHit.distance&&ahead>d*.77)&&
   (!running||ahead>d*.54)&&canSee(o.pos,p.pos)
 }).sort((a,b)=>dist(a)-dist(b))[0]
 const glassAim=target?null:windowHit
 if(target)face(p,target)
 else if(glassAim){
  if(glassAim.prop?.kind==='monitor'){
   const {x,z}=glassAim.prop.node.position
   glassAim.point.x=T.MathUtils.clamp(p.pos.x+fx*glassAim.distance,x-.372,x+.372)
   glassAim.point.z=z+Math.sign(p.pos.z-z)*.023
  }
  p.root.rotation.y=Math.atan2(glassAim.point.x-p.pos.x,glassAim.point.z-p.pos.z)
  glassFocus=1
 }else p.root.rotation.y=PI-heading
 if(air)air=max(air,spin?.67:.49)
 combo=0
 p.swing={type,target,glassAim,t:0,contact:spin?.58:.43,duration:spin?.66:leg?.56:running?.42:.39,leg,running,side:type==='왼훅'?1:-1}
}
let selected=null,choices=[],selectionOrigin=null
function nearbyItems(){
 if(seated||rise||gunMode||p.club||ended||holding||lockers.active||floors.riding||story.locked)return []
 return candidates(items.filter(unoccupied),p.pos,yaw,canSee)
}
function nearestItem(){
 if(selected&&selectionOrigin&&selectionOrigin.distanceTo(p.pos)>.72)selected=null
 if(selected&&!choices.includes(selected))selected=null
 return selected||choices[0]
}
function cycleItem(){
 choices=nearbyItems()
 if(!choices.length)return
 selected=choices[(choices.indexOf(nearestItem())+1)%choices.length]
 selectionOrigin=p.pos.clone()
}
function canSee(a,b){
 return floors.clear(a,b)&&lockers.clip(a,b)>.975
}
function unoccupied(it){
 return it.kind!=='chair'||!occupied(it.node.position.x,it.node.position.z)&&!(seated&&hypot(it.node.position.x-seatX,it.node.position.z-seatZ)<.05)
}
function pick(o,it){
 if(!it||!selectable(it)||!unoccupied(it))return false
 hideSlot(it)
 if(it.mount){retrieve(it.mount);it.mount=null}
 if(it.block){
  const index=blocks.indexOf(it.block)
  if(index>=0)blocks.splice(index,1)
  it.block=null;pursue.invalidate()
 }
 retrieve(it.b);it.b=null;it.owner=o
 if(it.shadow)it.shadow.visible=false
 it.start=it.node.position.clone();it.rot=it.node.quaternion.clone()
 if(o===p){holding=it;reachTime=.78;selected=null;guarded=false;crouch=false}
 else{o.holding=it;o.reachTime=.78;o.throwTime=0}
 thud(audio,'swish',.33)
 return true
}
function grab(){
 if(floors.choosing||story.locked||p.sip||queuedSip)return
 if(nearKit()&&!floors.near(p.pos)&&!holding)return holster()
 if(seated||rise||p.swing||throwTime||!p.hp||gunMode||ended||lockers.active||floors.riding||air)return
 if(holding){
  if(reachTime>0){pendingThrow=true;return}
  throwTime=.54
  return
 }
 if(p.club||clubNear()&&!selected)return takeClub()
 choices=nearbyItems()
 if(!pick(p,nearestItem())){$('hit').textContent='물건에 더 가까이 가세요';notice=.85}
}
function smash(it,point,velocity){
 if(!it||it.broken||it.owner||!['monitor','pot'].includes(it.kind))return false
 if(!propFX.breakProp(it,point,velocity,audio))return false
 if(it.mount&&it.kind==='pot'){retrieve(it.mount);it.mount=null}
 if(it.kind==='pot'){retrieve(it.b);it.b=null}
 it.live=false
 if(p.pos.distanceTo(point)<5){
  shake=max(shake,.041);freeze=max(freeze,.039)
  $('hit').textContent=it.label+' 파손';notice=.65
 }
 return true
}
function throwTarget(o,it,angle){
 if(o!==p)return lockers.active?null:p.pos.clone().setY(1.21)
 const dx=S(angle),dz=C(angle)
 const pane=floors.glassAt(p.pos,dx,dz,8.3,1.34,.045)
 const surface=breakableAhead(items,p.pos,dx,dz,6.9,canSee,.195)
 let target=pane?.point,distance=pane?.distance||8.5
 if(surface&&surface.distance<distance){target=surface.point;distance=surface.distance}
 if(surface&&target===surface.point&&distance<2.4)glassFocus=1
 for(const k of npcs){
  const x=k.pos.x-p.pos.x,z=k.pos.z-p.pos.z,d=x*dx+z*dz
  if(!k.hp||k.down>0||d<.36||d>distance||abs(x*dz-z*dx)>.305+d*.072||!canSee(k.pos,p.pos))continue
  distance=d;target=k.pos.clone().setY(1.25)
 }
 return pitch<.51&&pitch>-.29?target:null
}
function release(o,drop=false){
 const it=o===p?holding:o.holding
 if(!it)return
 const angle=o===p?PI-yaw:o.root.rotation.y
 it.owner=null
 if(o===p){holding=null;p.sip=0;queuedSip=false;reachTime=0;pendingThrow=false;if(drop)throwTime=0}
 else{o.holding=null;o.reachTime=0;o.cd=.91;if(drop)o.throwTime=0}
 const pos=it.node.position,reach=pos.clone().sub(o.pos),r=hypot(reach.x,reach.z)
 const radius=it.bulky?max(it.halfWidth,it.halfDepth)+.045:.145
 const close=floors.glassAt(o.pos,reach.x,reach.z,r+radius,pos.y,.05)
 if(close&&r>.01){
  const safe=max(0,close.distance-radius)/r
  pos.x=o.pos.x+reach.x*safe;pos.z=o.pos.z+reach.z*safe
 }
 const target=drop?null:throwTarget(o,it,angle)
 let impulse=drop?new V(.63*S(angle),.04,.63*C(angle)):launchVelocity(it,pos,angle,pitch,target,o!==p)
 it.live=true;it.contacts=[];it.thrower=o;it.dropped=drop;it.elapsed=0
 it.velocity=impulse;it.b=toss(it.node,impulse,it);it.impactPlayed=false
 if(!drop)thud(audio,'swish',it.bulky?.95:.58)
}
function approachItem(o,it,t,dt){
 if(!it||t<=.56)return
 const {x,z}=o.pos,dx=it.start.x-x,dz=it.start.z-z
 const d=hypot(dx,dz),reach=it.kind==='monitor'?.91:.77
 if(d<=reach)return
 const step=min(dt*4.1,d-reach)/d
 move(o,dx*step,dz*step)
 if(hypot(o.pos.x-x,o.pos.z-z)>.001)o.moving=true
}
function attach(o,it){
 const frame=carryFrame(o,it)
 it.node.position.copy(frame.position)
 it.node.quaternion.copy(frame.quaternion)
}
function updateItems(dt){
 propFX.update(dt)
 if(holding){
  attach(p,holding)
  reachTime=max(0,reachTime-dt)
  if(!reachTime&&queuedSip){queuedSip=false;sip()}
  if(!reachTime&&pendingThrow){pendingThrow=false;throwTime=.54}
  if(!p.hp||throwTime>0&&throwTime<=.23)release(p,!p.hp)
 }
 throwTime=max(0,throwTime-dt)
 for(const o of npcs){
  if(o.holding){
   attach(o,o.holding)
   o.reachTime=max(0,o.reachTime-dt)
   if(!o.hp||o.down||lockers.active||floors.riding)release(o,true)
   else if(o.throwTime>0&&o.throwTime<=.23)release(o)
  }
  o.throwTime=max(0,(o.throwTime||0)-dt)
 }
 for(const it of items){
  if(!it.b||!it.live&&it.b.sleepState===2)continue
  const pos=it.node.position,v=it.b.velocity
  const to=new V().copy(it.b.position)
  if(it.live){
   it.elapsed+=dt
   const span=hypot(it.velocity.x,it.velocity.z),loc=it.velocity
   if(!it.dropped&&span>3.1){
    // The perimeter has an independent solid sill. Sweep the exterior
    // glazing before the rigid-body rebound can reverse the throw.
    const hit=floors.glassAt(pos,loc.x,loc.z,dt*span+(it.bulky?.37:.14),pos.y,.046,v.y/span)
    if(hit?.pane.exterior&&hitPane(hit,1.37)){
     it.live=false;smash(it,hit.point,loc)
    }
   }
   for(const c of it.contacts){
    if(!it.live)break
    const {panel,prop,point,speed}=c
    if(prop&&speed>2.15&&!it.dropped)smash(prop,point,loc)
    if(panel&&!panel.broken&&!panel.recessed&&speed>2.85&&!it.dropped)
     hitPane({pane:panel,point,dx:loc.x/span,dz:loc.z/span},min(1.52,speed/(it.bulky?3.4:5.5)))
    if(speed>2.03&&(!it.dropped||speed>4.1))smash(it,point,loc)
    if(!it.impactPlayed&&speed>2.18){
     thud(audio,it.kind==='chair'?'metal':'wood',min(.75,speed*.074));it.impactPlayed=true
    }
    if(speed>2.85||panel||prop)it.live=false
   }
   it.contacts.length=0
   if(!it.b)continue
   if(it.live&&!it.dropped){
    for(const k of it.thrower===p?npcs:[p]){
     if(!k.hp||k.down>0||k===p&&(lockers.active||floors.riding)||!bodyContact(pos,to,k.pos,it.bulky)||!canSee(k.pos,to))continue
     damage(it.thrower,k,'던지기',it)
     it.live=false;v.scale(-.17,v);smash(it,to,loc)
     break
    }
   }
   if(it.elapsed>2.9||to.y<.11||v.lengthSquared()<.6)it.live=false
  }
  if(!it.b)continue
  pos.copy(to);it.node.quaternion.copy(it.b.quaternion)
  if(it.shadow){
   it.shadow.visible=!gunMode&&to.y<1.45
   it.shadow.position.set(pos.x,.009,pos.z)
  }
 }
 choices=nearbyItems()
 $('grab').textContent=p.club?'넣기':holding?'던지기':nearestItem()?.label||'집기'
 $('next').hidden=choices.length<2
}
function impact(){thud(audio,'shot',.8)}
function damage(o,k,type,prop=null){
 if(!k.hp||k===p&&(lockers.active||floors.riding))return
 const defended=k!==p&&k.block>.68&&!k.swing&&!k.holding&&type.endsWith('훅')&&k.count>0
 const blocked=defended||type!=='사격'&&k===p&&guarded&&!p.swing&&!holding&&!story.waiting
 const amount=blocked?1:prop?.bulky?(o===p?30:13):o===p?({'오른훅':16,'왼훅':19,'골프채':38,'니킥':22,'발차기':24,'날아차기':32,'되돌려차기':34,'던지기':18,'사격':26})[type]+(o.swing?.running&&!prop?4:0):o.security?(type==='사격'?9:7):o.join?4:5+(o.i%5)
 k.hp=max(0,k.hp-amount);k.hit=blocked?.12:.34;k.react=type;k.count++;k.time=2.3
 if(o===kim&&k===p&&story.phase==='strike'){
  story.struck()
  if(abs(yaw)<.65)yaw=0
 }
 if(k!==p){
  if(k.seatBlend&&!k.riseAt)k.riseAt=1.07
  if(o===p&&k.golf&&story.fight()){
   callColleagues(staff,elapsed)
   floors.summon();fightTime=elapsed
  }
  if(!k.security)provoke(k,elapsed,insult)
  if(o===p){
   witness(k)
   if(current>1&&current!==3&&!staff.some(a=>a.join&&a.hp&&!a.lost))rally(staff,k,elapsed,items.filter(it=>!it.cosmetic&&!it.bulky&&selectable(it)),canSee)
  }
 }
 const a=prop?Math.atan2(prop.velocity.x,prop.velocity.z):o.root.rotation.y
 const heavy=type==='골프채'||type.endsWith('차기')||type==='니킥'||prop?.bulky
 k.pushAngle=a;k.lost=false;k.search=null
 const kinetic=k!==p&&!k.security&&!k.seatBlend&&type!=='사격'&&!blocked
 if(kinetic){
  duel=dist(k)<2.55?(heavy?1.08:.58):0
  if(k.holding)release(k,true)
  k.swing=null;k.cd=max(k.cd,heavy?.53:.32);k.nextThrow=max(k.nextThrow||0,elapsed+.38)
  const flight=launch(k,type,a,!!prop?.bulky)
  if(o.swing?.running&&!prop)flight.range+=.55
  k.root.rotation.y=a+PI
 }else k.recoil=type==='사격'?.012:blocked?.036:heavy?.33:.135
 if(!blocked&&k===p&&holding&&heavy)release(p,true)
 combatPulse=blocked?.13:heavy?.37:.23
 shake=blocked?.014:heavy?.074:.042;freeze=blocked?.022:heavy?.078:.044
 thud(audio,blocked?'tap':heavy?'leg':'hook',blocked?.69:.95)
 $('hit').textContent=(k===p?'피격':o.swing?.running&&!prop?'러닝 '+type:type)+'  −'+amount;notice=.53
 if(blocked)$('hit').textContent='가드  −1'
 if(type==='골프채')thud(audio,'metal',.52)
 if(k.security||k.unarmedGuard)k.msg='뒤로 물러나세요!'
 if(k===p){$('damage').style.opacity=1;setTimeout(()=>$('damage').style.opacity=0,135)}
 if(!k.hp){k.swing=null;if(!kinetic)collapse(k,a)}
}
const pose=createPose({p,dist,state:()=>({seated,rise,crouch,air,gunMode,guarded,elapsed,look,tilt,seatX,holding,reachTime,throwTime})})
function navigate(o,target,dt,speed){
 const d=o.pos.distanceTo(target)
 if(d<.19)return
 const a=pursue(o.pos,target,elapsed)
 const dir=Math.atan2(S(a-o.root.rotation.y),C(a-o.root.rotation.y))
 o.root.rotation.y+=dir*(1-Math.exp(-15*dt))
 const near=floors.near(o.pos)
 if(near&&!near.open&&!near.moving&&near.separates(o.pos,target)&&(!canSee(o.pos,target)||o.stuck>.15)){
  near.toggle(o.pos,mechanism)
 }
 const step=min(d,dt*speed),x=o.pos.x,z=o.pos.z
 move(o,S(a)*step,C(a)*step)
 if(hypot(o.pos.x-x,o.pos.z-z)<.001){
  o.stuck=(o.stuck||0)+dt
  if(o.stuck>.1){
   const side=(o.i%2?1:-1)*(Math.floor(o.stuck/1.05)%2?-1:1)
   move(o,C(a)*step*side,-S(a)*step*side)
  }
 }else o.stuck=0
 o.moving=hypot(o.pos.x-x,o.pos.z-z)>.001
}

function chase(o,dt){
 if(o.golf&&!o.count){
  if(!story.waiting)o.moving=false
  if(story.phase==='counter'&&story.time>.34&&o.pos.x<.17&&o.pos.z<2.19){
   move(o,dt*1.25,0);face(o,p);o.moving=true
  }
  return
 }
 o.moving=false
 if(o.reinforcement&&floors.ascending)return
 if(o.role&&!o.count){
  if(o.role==='clean'&&dist(o)<3.35&&canSee(o.pos,p.pos)){
   face(o,p)
   if(elapsed>(o.scold||0)){
    o.msg=[o.line,'어이구, 싸울 힘 있으면 걸레나 좀 빨아 줘!','거기! 젖은 바닥에 발자국 좀 봐!'][o.round||0]
    o.round=((o.round||0)+1)%3;o.scold=elapsed+4;o.time=2.7
   }
  }
  if(o.startled>elapsed){
   if(!o.seatBlend)face(o,p)
   if(o.holding&&!o.reachTime&&!o.throwTime){
    if(inLadies()&&canSee(o.pos,p.pos))o.throwTime=.54
    else release(o,true)
   }
  }else if(o.holding)release(o,true)
  return
 }
 if(o.seatBlend||o.riseAt){
  riseFromDesk(o,dt)
  if(!o.riseAt&&!o.count&&!story.locked&&dist(o)<2.43&&canSee(o.pos,p.pos))speak(o)
  return
 }
 const d=dist(o)
 if(floors.riding||o.down||o.flight||o.hit>.13||o.swing||!p.hp)return
 if(!o.count||o.lost){
  if(o.lost){
   if(!lockers.active&&d<2.66&&canSee(o.pos,p.pos)){
    o.lost=false;o.time=1.2;o.msg='거기 있었구나!';o.cd=.66
   }else if(o.pos.distanceTo(o.homePos)>.46)navigate(o,o.homePos,dt,1.32)
   return
  }
  if(d<(o.client?4.1:2.9)&&canSee(o.pos,p.pos)&&!lockers.active){
   speak(o)
   if(o.client){
    face(o,p)
    if(d>1.56&&o.i===1&&p.pos.z<liftZ-17.6)navigate(o,p.pos,dt,1.12)
    return
   }
  }
  if(!seated&&!o.client&&d>1.6){
   const delta=o.home+(o.i===5?.18:.77)*S(elapsed*.7+o.i)-o.pos.z
   if(abs(delta)>.045){o.root.rotation.y=delta>0?0:PI;move(o,0,Math.sign(delta)*dt*.49);o.moving=true}
  }
  return
 }
 if(elapsed<o.quietUntil){
  face(o,p)
  return
 }
 if(lockers.active){
  if(!o.search){
   const {x,z}=lockers.current
   o.search=new V(x+(o.i%2?.41:-.41),0,z+1.41)
   o.searchTime=0;o.msg='어디 갔지?';o.time=1.6
  }
  o.searchTime+=dt
  if(o.pos.distanceTo(o.search)>.35)navigate(o,o.search,dt,2.46)
  else o.root.rotation.y=PI+.75*S(elapsed*2.64)
  if(o.searchTime>4.6){o.search=null;o.lost=true;o.time=0}
  return
 }
 if(o.search){o.search=null;o.cd=.76}
 const sight=canSee(o.pos,p.pos)
 if(o.holding||o.throwTime){
  if(!o.throwTime){
   if(o.reachTime>.28){
    const a=o.holding.start.clone().sub(o.pos)
    o.root.rotation.y=Math.atan2(a.x,a.z)
   }else face(o,p)
   if(!o.reachTime){
    if(sight&&d<9.1){
     o.throwTime=.54;o.nextThrow=elapsed+5.2
     o.msg=o.holding.label+' 받아!';o.time=.75
    }else if(d>1.05)navigate(o,p.pos,dt,2.96)
    else release(o,true)
   }
  }
  return
 }
 if(o.time<=0&&elapsed>(o.nextShout||0)){
  o.shouts=(o.shouts||0)+1;o.msg=o.client?insult(o):insults[(o.i*3+o.shouts*7)%insults.length];o.time=1.56;o.nextShout=elapsed+3.74
 }
 if(o.join&&o.fetchItem){
  const it=o.fetchItem
  if(!selectable(it)||elapsed>o.fetchUntil||d<1.5)o.fetchItem=null
  else if(o.pos.distanceTo(it.node.position)>1.39){
   navigate(o,it.node.position,dt,3.14);return
  }else{
   o.fetchItem=null
   if(canSee(o.pos,it.node.position)&&pick(o,it)){o.msg=it.label+' 던진다!';o.time=1;return}
  }
 }
 if(!o.reinforcement&&sight&&d>2.18&&d<7.6&&elapsed>=(o.nextThrow||0)&&o.cd<.47){
  const choice=items.filter(it=>selectable(it)&&it.node.position.distanceToSquared(o.pos)<3.55&&canSee(o.pos,it.node.position))
  const rank=it=>it.node.position.distanceTo(o.pos)+(it.title?-.28:it.kind==='chair'?.38:it.bulky?.19:0)
  choice.sort((a,b)=>rank(a)-rank(b))
  if(choice.length&&pick(o,choice[0])){
   o.time=1.02;o.msg=choice[0].label+' 던진다!';o.nextThrow=elapsed+5.2
   return
  }
  o.nextThrow=elapsed+.19
 }
 if(sight&&d<1.22)face(o,p)
 if(sight&&d<1.12&&o.cd<=0){
  if(o.join&&npcs.some(k=>k!==o&&k.swing?.target===p&&k.swing.t<.55))return
  const n=o.turn||0;o.turn=n+1
  const type=n===0?'오른훅':n%4===2?(d<.76?'니킥':'발차기'):n%2?'왼훅':'오른훅'
  const leg=type==='니킥'||type==='발차기'
  o.swing={type,target:p,t:0,duration:leg?.64:.44,leg,side:type==='왼훅'?1:-1}
  o.cd=n%4===1?.71:1.48
 }else if(sight&&d<1.02&&o.cd>.48){
  const a=o.root.rotation.y,side=dt*.44*(o.i%2?1:-1)
  move(o,C(a)*side,-S(a)*side);o.moving=true
 }else if(!sight||d>.76)navigate(o,p.pos,dt,d>2.24?3.68:1.98)
}

let crashTime=0,combatPulse=0,duel=0,lens=0,haulLens=0
const flightRules={
 move,glassAt:floors.glassAt,
 crash(o,hit,f){
  if(!hitPane(hit,1.4))return false
  o.down=1.65;o.swing=null;o.hit=0;o.time=0;o.block=0;o.cd=2.02
  o.root.rotation.y=f.angle+PI
  duel=1.17;crashTime=.46;shake=.091;freeze=.057
  $('hit').textContent='유리 파손 · 다운';notice=.86
  thud(audio,'land',.85)
  return true
 },
 land(o,f){
  if(!o.hp)collapse(o,f.angle,f.crashed?2.18:1.11)
 }
}
function react(o,dt){
 if(o.drawTime)o.drawTime=max(0,o.drawTime-dt)
 if(o.pocket)o.pocket=max(0,o.pocket-dt)
 if(o.down){
  const was=o.down
  o.down=max(0,o.down-dt)
  if(was>1.25&&o.down<=1.25)thud(audio,'land',.72)
 }
 if(o.flight)advanceFlight(o,dt,flightRules)
 if(o.recoil>0&&o.hp){
  const len=min(dt*1.35,o.recoil)
  move(o,S(o.pushAngle)*len,C(o.pushAngle)*len)
  o.recoil-=len
 }
 o.hit=max(0,o.hit-dt);o.cd-=dt;o.time-=dt
}
const inLadies=()=>current>1&&p.pos.x>3&&p.pos.z< -18&&p.pos.z> -23
let insideWC=false
function roomEvents(){
 if(current===1||floors.riding){insideWC=false;return}
 const entered=inLadies()&&!insideWC
 insideWC=inLadies()
 for(const door of floors.portals.slice(3)){
  const opened=door.open&&!door.seen
  door.seen=door.open
  if(!opened||Math.abs(p.pos.x-door.x)>2.4||Math.abs(p.pos.z-door.z)>1.9)continue
  for(const o of npcs){
   if(!o.hp||o.count)continue
   if(door.name==='사용 중'&&o.role==='seat'||door.name==='안쪽 칸'&&['date','partner'].includes(o.role)||door.name==='여자화장실'&&o.role==='powder'){
    o.msg=door.name==='여자화장실'?'팀장님 가셨나? 5분만 더 쉬자…':o.line
    o.time=3.1;o.startled=elapsed+3.1
   }
  }
 }
 if(entered){
  for(const o of npcs){
   if(!o.hp||o.count||!['lip','powder'].includes(o.role))continue
   o.msg=o.line;o.time=2.65;o.startled=elapsed+3
   const it=items.find(a=>a.cosmetic===o.role&&!a.b&&!a.owner)
   if(it&&pick(o,it)&&o.role==='lip')o.reachTime+=.32
  }
 }
}
function update(dt){
 lockers.update(dt,p)
 floors.animate(dt,p.pos,mechanism,npcs)
 if(floors.floor!==current)arrive(floors.floor)
 if(!p.hp&&floors.choosing)floors.dismiss()
 if(floors.choosing)return
 roomEvents()
 updateSip(dt)
 intro(dt);showMessage=max(0,showMessage-dt)
 crashTime=max(0,crashTime-dt);combatPulse=max(0,combatPulse-dt)
 duel=max(0,duel-dt)
 lens=T.MathUtils.damp(lens,!gunMode&&!lockers.active&&(p.swing?.target||duel>.2)?1:0,duel>.2?9:6,dt)
 haulLens=T.MathUtils.damp(haulLens,holding?.bulky||throwTime?1:0,8,dt)
 shards.update(dt)
 glassFocus=max(0,glassFocus-dt*.77)
 glassFraming=T.MathUtils.damp(glassFraming,T.MathUtils.smoothstep(glassFocus,.09,.74),15,dt)
 const zLight=p.pos.z
 const hallway=T.MathUtils.smoothstep(-zLight,5,11)
 spill.position.z=T.MathUtils.lerp(-4,zLight-3,hallway)
 keyLight.position.z=T.MathUtils.lerp(3,zLight+1.6,hallway)
 spill.position.x=keyLight.position.x=p.pos.x*hallway*.82
 for(const l of [spill,keyLight])l.target.position.set(l.position.x,0,l.position.z)
 {
  sun.target.position.z=Math.min(0,zLight+4)
  sun.position.z=sun.target.position.z+6
  sun.target.updateMatrixWorld()
 }

 securityNotice=max(0,securityNotice-dt);fireWait-=dt
 if(reload>0){reload=max(0,reload-dt);if(!reload)rounds=12}
 for(let i=traces.length-1;i>=0;i--){
 const t=traces[i];t.time-=dt;if(t.time<=0){scene.remove(t.line);t.line.geometry.dispose();t.line.material.dispose();traces.splice(i,1)}
 }
 elapsed+=dt;air=max(0,air-dt);combo=max(0,combo-dt);notice-=dt;if(notice<=0)$('hit').textContent=''
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 let {x,y}=intent()
 yaw+=axis('ArrowRight','ArrowLeft')*dt*2
 if((x||y)&&seated)stand()
 if(rise){rise=max(0,rise-dt/1.12);const step=T.MathUtils.smoothstep(1-rise,.39,1)
 p.pos.x=seatX+(exitX-seatX)*step;p.pos.z=seatZ+.31*S(step*PI)}
 if(story.locked&&!seated&&!rise){
  guarded=false
  if(story.waiting||current===3&&dist(kim)<1.49&&abs(p.pos.x)<.995){x=y=0}
 }
 const direction=PI-yaw
 const goal=p.pocket?Math.atan2(supply.cart.position.x-p.pos.x,supply.cart.position.z-p.pos.z):reachTime&&holding?Math.atan2(holding.start.x-p.pos.x,holding.start.z-p.pos.z):direction
 const delta=Math.atan2(S(goal-p.root.rotation.y),C(goal-p.root.rotation.y))
 look=T.MathUtils.damp(look,T.MathUtils.clamp(delta,-1.18,1.18),18,dt)
 tilt=T.MathUtils.damp(tilt,pitch-.15,15,dt)
 if(!seated&&!p.swing&&p.hp&&!lockers.active)p.root.rotation.y+=delta*(1-Math.exp(-dt*(reachTime?12:7)))
 p.moving=false
 const sprint=(x||y)&&sprintKey()&&!crouch&&!reachTime&&!p.sip
 p.pace=T.MathUtils.damp(p.pace||0,sprint?1:0,sprint?14:21,dt)
 if(p.hp&&!rise&&!seated&&!lockers.active&&!floors.riding&&(x||y)&&!p.sip){
  const a=yaw+Math.atan2(x,y),s=p.swing
  const ox=p.pos.x,oz=p.pos.z
  let speed=(2.52+1.88*p.pace)*dt*min(1,hypot(x,y))
  if(reachTime)speed*=.12
  else if(s){
   if(!s.done&&(s.target||s.glassAim||s.type==='날아차기'))speed=0
   else if(s.type==='되돌려차기')speed=0
   else speed*=s.running?(s.done?.58:.93):.51
  }else if(holding?.bulky)speed*=.69
  else if(crouch)speed*=.44
  move(p,S(a)*speed,-C(a)*speed)
  p.moving=hypot(p.pos.x-ox,p.pos.z-oz)>.0001
 }
 for(const o of all)react(o,dt)
 for(const o of all){

  if(!o.hp){if(o.flight)pose(o,dt);else o.fall=min(1,o.fall+dt*.38);continue}
  if(o.security)security(o,dt)
  else if(o!==p)chase(o,dt)
  if(o===p)approachItem(p,holding,reachTime,dt)
  else approachItem(o,o.holding,o.reachTime,dt)
  o.stride=T.MathUtils.damp(o.stride||0,o.moving||o.swing?.running&&!o.swing.done?1:0,13,dt)
  o.phase+=dt*(o===p?9+4*p.pace:5)*o.stride
 let posed=false
 const s=o.swing
 if(s){
 const contact=s.contact||.43
 if(!s.whoosh&&s.t>.12){s.whoosh=true;thud(audio,'swish',s.leg?.88:.52)}
 if(s.glassAim&&s.t<contact){
  const aim=s.glassAim,forward=o.root.rotation.y
  const space=(aim.point.x-o.pos.x)*S(forward)+(aim.point.z-o.pos.z)*C(forward)
  const reach=s.type==='되돌려차기'?.85:s.leg?.89:.595
  const step=T.MathUtils.clamp(space-reach,-dt*2.1,dt*(s.running?6.4:s.leg?5.4:4.6))
  move(o,S(forward)*step,C(forward)*step)
 }
 if(s.type==="날아차기"&&!s.target&&!s.glassAim&&s.t<contact)move(o,S(o.root.rotation.y)*3*dt,C(o.root.rotation.y)*3*dt)
 if(s.target?.hp&&!s.target.down&&s.t<contact){
  face(o,s.target)
  const d=o.pos.distanceTo(s.target.pos)
  const reach=s.club?1.47:s.type==='니킥'?.55:s.type==='되돌려차기'?.985:s.type==='날아차기'?.98:s.leg?.995:.695
  if(d<(s.club||s.leg?2.2:s.running?1.84:1.56)){
   const remaining=max(dt,(contact-s.t)*s.duration)
   const step=T.MathUtils.clamp((d-reach)*dt/remaining,-dt*(s.club?1.55:3),dt*(s.running?6.4:s.leg?6:5))
   move(o,S(o.root.rotation.y)*step,C(o.root.rotation.y)*step)
  }
 }
 s.t=min(1,s.t+dt/s.duration)
 if(!s.done&&s.t>=contact){
 s.done=true;s.t=contact
 if(!s.club){pose(o,dt);posed=true}
 if(s.club){
  const a=o.root.rotation.y
  const victims=npcs.filter(k=>k.hp&&!k.down&&dist(k)<1.93&&canSee(o.pos,k.pos)&&
    (k.pos.x-o.pos.x)*S(a)+(k.pos.z-o.pos.z)*C(a)>.17*dist(k))
    .sort((a,b)=>dist(a)-dist(b)).slice(0,3)
  for(const victim of victims)damage(p,victim,'골프채')
  if(!victims.length){
   const hit=floors.glassAt(o.pos,S(a),C(a),1.88,1.31,.085)
   const prop=breakableAhead(items,o.pos,S(a),C(a),1.88,canSee,.18)
   if(prop&&(!hit||prop.distance<hit.distance))smash(prop.prop,prop.point,new V(S(a)*8,1,C(a)*8))
   else if(hit)hitPane(hit,1.81)
  }
 }
 if(o===p&&!s.target&&!s.club){
  // The contact pose has already updated the hand/foot matrices. Sample
  // that point again so moving glass cannot break from an earlier aim.
  const tip=strikePoint(o,s),dx=tip.x-o.pos.x,dz=tip.z-o.pos.z
  const hit=floors.glassAt(o.pos,dx,dz,hypot(dx,dz)+.098,tip.y,.065)
  const prop=s.glassAim?.prop
  if(hit&&tip.distanceTo(hit.point)<.1)hitPane(hit,s.leg?(s.type==='발차기'?1.29:1.72):.56)
  else if(prop&&selectable(prop)&&canSee(o.pos,prop.node.position)&&contactGap(o,s)<=.095){
   const a=o.root.rotation.y
   smash(prop,tip,new V(S(a)*6,1,C(a)*6))
  }
 }
 if(!s.club&&s.target?.hp&&!s.target.down&&canSee(o.pos,s.target.pos)&&contactGap(o,s)<=.065)damage(o,s.target,s.type)
 }
 if(s.opener&&s.done&&story.phase==='strike'){
  // An angled approach can catch a desk corner. Retry the step-in before
  // continuing the story instead of advancing on a missed swing.
  if(s.t>=1){face(o,p);s.t=0;s.done=false;s.whoosh=false}
 }
 if(s.t>=1||o===p&&s.done&&s.t>(s.club?.915:.72)&&(chainKick||queueHook||clubQueued)){
 o.swing=null
 if(o===p&&clubQueued){clubQueued=false;attack(false)}else if(o===p&&queueHook&&s.type==='오른훅'){queueHook=false;combo=.5;attack(false)}else if(o===p&&chainKick){chainKick=false;attack(true)}else if(o===p&&s.type==='오른훅')combo=.5
 }
 }
 if(!posed)pose(o,dt)
 }
 simulate(dt);updateItems(dt);for(const o of all)if(!o.hp&&!o.flight){o.body.getWorldPosition(o.floor.position);o.floor.position.y=.009}
 const count=lobby.active?guards:staff.filter(o=>!o.reinforcement)
 const down=count.filter(o=>!o.hp).length
 $('hp').textContent=p.hp+' HP';$('bar').style.width=p.hp+'%'
 $('score').textContent=(lobby.active?'보안팀':current===1?'클라이언트':'직원')+' '+(count.length-down)+' / '+count.length+
   (gunMode?'  ·  '+(reload?'재장전':rounds+'발'):lobby.found?'  ·  권총 소지':'')
 ended=p.fall===1
 if(ended&&document.pointerLockElement)document.exitPointerLock();let target=closest(),touch=matchMedia('(pointer:coarse),(max-width:720px)').matches
 const running=sprintKey()&&intent().moving
 $('special').textContent=air?(p.stationaryJump?'되돌려차기':'날아차기'):running?'러닝 킥':kneeAvailable(target)?'니킥':'발차기'
 $('tip').textContent=ended?(p.hp?'전원 다운':'체력 소진')+' · 다시 출근하기':seated?(touch?'터치':'C')+'　의자에서 일어나기':rise?'일어나는 중':holding?itemName(holding,staff)+' · '+(touch?'던지기':'F 던지기'):target?target.name+'　'+(air?(p.stationaryJump?'되돌려차기':'날아차기'):combo?'왼훅':'오른훅'):nearestItem()?(touch?'집기':'F')+'　'+itemName(nearestItem(),staff):'직원에게 다가가세요'
}
function view(){
 const z=p.pos.z,carZ=z-liftZ,touch=matchMedia('(pointer:coarse),(max-width:720px)').matches
 const nearDoor=!seated&&!ended&&!gunMode&&floors.near(p.pos)
 const glazingAhead=!rise&&!seated&&!ended&&!gunMode&&floors.glassAt(p.pos,S(yaw),-C(yaw),1.23,1.42,.076)
 const area=floors.zone(p.pos)
 const officeInView=current!==1&&(z> -11.5||C(yaw)<.75||lockers.active)
 room.visible=parked.visible=patches.visible=officeInView
 lockers.root.visible=current!==1
 supply.cart.visible=current===2
 supply.kit.visible=!lobby.found
 supply.led.material.color.set(lobby.found?0x506474:0xffbc58)
 $('where').textContent=floors.riding?floors.level+' · 이동 중':floors.floor+'F · '+area
 $('sit').textContent=nearDoor?nearDoor.label:seated?'일어나기':crouch?'일어서기':'앉기'
 const hiding=current!==1&&!seated&&!rise&&(lockers.active||!floors.near(p.pos)&&lockers.near(p.pos))
 if(hiding)$('sit').textContent=lockers.active?'나오기':'숨기'
 if(floors.inCab)$('sit').textContent=floors.locked?'교전 중':'층 선택'
 if(nearKit()&&!floors.near(p.pos)&&!holding)$('sit').textContent=$('grab').textContent='권총 집기'
 $('sit').classList.toggle('interact',!!(nearDoor||hiding||floors.inCab||nearKit()))
 $('jab').textContent=gunMode?'사격':sprintKey()&&intent().moving?'러닝 훅':'훅'
 $('aim').hidden=!gunMode||ended
 if(!ended){
 if(hiding)$('tip').textContent=holding?'먼저 물건을 던지세요':(matchMedia('(pointer:coarse)').matches?'':'E  ')+lockers.prompt
 else if(holding)$('tip').textContent=itemName(holding,staff)+' · '+(matchMedia('(pointer:coarse)').matches?'던지기':'F 던지기')
 else if(floors.riding)$('tip').textContent=floors.destination+'층 '+departments[floors.destination]+' 이동 중'
 else if(floors.inCab&&floors.locked)$('tip').textContent='승강기 앞 지원 인력을 제압하세요'
 else if(floors.inCab)$('tip').textContent=touch?'직진해서 내리기  ·  층 선택':'직진해서 내리기  ·  E 층 선택'
 else if(nearKit()&&!nearDoor)$('tip').textContent='보안 장비함  ·  '+(matchMedia('(pointer:coarse)').matches?'권총 집기':'F 권총 집기')
 else if(current===1){
  if(!lobby.active)$('tip').textContent=closest()?closest().name+(p.club?'  ·  스윙':'  ·  훅'):'안내 데스크 앞에 고객이 기다립니다'
  else if(securityNotice)$('tip').textContent='보안팀 접근 중  ·  맨손 격투'
  else if(!guards.some(g=>g.hp))$('tip').textContent='보안팀 제압  ·  엘리베이터로 복귀 가능'
  else if(gunMode)$('tip').textContent=reload?'재장전 중':touch?'사격  ·  총 넣기':'사격  ·  G 총 넣기'
  else if(p.club)$('tip').textContent=touch?'골프채 휘두르기':'좌클릭  스윙    B  골프채 넣기'
  else $('tip').textContent=lobby.found?(touch?'맨손 격투  ·  총 꺼내기':'맨손 격투  ·  G 총 꺼내기'):(touch?'맨손 격투  ·  가드':'맨손 격투  ·  Q 가드')
 }
 else if(selected&&choices.includes(selected))$('tip').textContent=itemName(selected,staff)+' · '+(matchMedia('(pointer:coarse)').matches?'집기':'F 집기　R 바꾸기')
 else if(glazingAhead&&glazingAhead.pane.damage>0)$('tip').textContent='한 번 더 쳐서 유리 깨기'
 else if(nearDoor){
  const prefix=matchMedia('(pointer:coarse),(max-width:720px)').matches?'':'E   '
  $('tip').textContent=nearDoor.obstructed(p.pos)&&(nearDoor.open||nearDoor.damaged)?'한 걸음 더 이동하세요':nearDoor.damaged&&!nearDoor.open&&!glazingAhead?'깨진 쪽 통과 · '+prefix+nearDoor.label:prefix+nearDoor.name+' · '+nearDoor.label+(glazingAhead&&!nearDoor.open?'   |   공격으로 깨기':'')
 }
 else if(glazingAhead)$('tip').textContent=holding?'던져서 유리 깨기':'유리 · 훅 두 번 또는 발차기'
 else if(area==='회의실'||area==='탕비실')$('tip').textContent='복도로 돌아가세요'
 else if(z< -7.65&&!closest())$('tip').textContent=area==='승강기 홀'?
   current===2&&!lobby.found?'승강기 홀의 보안 장비함을 확인하세요':C(yaw)<0?'복도 끝 '+departments[current]:'엘리베이터에 탑승하세요'
   :C(yaw)<0?'직진 · '+departments[current]:'직진 · 엘리베이터'
 else if(!seated&&!rise&&!closest()&&!nearestItem()&&!holding)$('tip').textContent='정면 유리문에 다가가세요'
 }
 notifyStory(touch)
 if(!ended&&p.sip){
  $('sit').textContent='마시는 중'
  $('tip').textContent='커피 마시는 중'
 }else if(!ended&&holding?.coffee&&!holding.empty){
  $('sit').textContent='마시기'
  $('sit').classList.add('interact')
  const gain=min(refill,p.maxHP-p.hp)
  $('tip').textContent=itemName(holding,staff)+'  ·  '+(gain?(touch?'':'E ')+'마시기 +'+gain+' HP':'체력 가득')+(touch?'':'  ·  F 던지기')
 }else if(!ended&&holding){
  $('tip').textContent=itemName(holding,staff)+'  ·  '+(touch?'던지기':'F 던지기')
 }else if(!ended&&selected&&choices.includes(selected)){
  $('grab').textContent=selected.label
  $('tip').textContent=itemName(selected,staff)+'  ·  '+(touch?'집기':'F 집기　R 바꾸기')
 }
 const active=lobby.active&&guards.some(g=>g.hp)&&p.hp&&!ended
 ui.update(active&&lobby.offer(elapsed),(active||gunMode)&&lobby.found&&!!p.hp,gunMode)

 let focus=p.pos.clone();focus.y=1.31
 const framing=glassFraming*.97*(1-lens)
 const side=seated?(camera.aspect<.8?.27:.83):floors.riding?0:camera.aspect<.8?.22+.42*framing+.42*lens+.12*haulLens:.4+.98*framing+1.07*lens+.28*haulLens
 const shoulder=focus.clone()
 shoulder.x+=C(yaw)*side;shoulder.z+=S(yaw)*side
 focus.lerp(shoulder,floors.clip(focus,shoulder))
 const back=new V(-S(yaw),0,C(yaw))
 let range=seated?2.35:3.1-(camera.aspect<.8?.25:.77)*framing-combatPulse*.44-(camera.aspect<.8?.66:1.39)*lens
 if(carZ< -12.4&&carZ> -17.4){range=1.52;focus.y=1.42}
 if(floors.riding){
  focus.y=1.63
  if(camera.aspect<.8)focus.x*=.36
 }
 if(gunMode&&carZ< -16.7)focus.y=1.42
 const eye=focus.clone().addScaledVector(back,range)
 range*=min(floors.clip(focus,eye),lockers.clip(focus,eye))
 if(range<1.29){
  focus.y+=.28*(1-T.MathUtils.smoothstep(range,.72,1.29))
 }
 if(range<.72){
  focus.y=1.59
  camera.position.copy(focus)
  focus.addScaledVector(back,-1)
  focus.y-=Math.tan(pitch)
 }else{
  camera.position.copy(focus).addScaledVector(back,range)
  camera.position.y=T.MathUtils.clamp(camera.position.y+range*Math.tan(floors.riding?.01:pitch)+shake*(Math.random()-.5),.23,gunMode?2.03:3.39)
 }
 if(range>=1.29&&!seated&&!floors.riding){
  const pan=(camera.aspect<.8?.67:1.45)*lens+.17*haulLens+.51*framing
  camera.position.y+=.51*lens
  focus.addScaledVector(back,-1.14*lens)
  focus.x-=C(yaw)*pan;focus.z-=S(yaw)*pan
  focus.y+=.125*haulLens-(.185+.19*T.MathUtils.smoothstep(crashTime,0,.14))*lens
 }
 const target=p.swing?.target
 if(cinema&&target){
 const mid=p.pos.clone().lerp(target.pos,.5);mid.y=p.swing.type==='날아차기'?1.45:p.swing.leg?1.16:1.51
 const a=p.root.rotation.y,r=camera.aspect<1?2.1:p.swing.type==='날아차기'?2.19:p.swing.leg?1.62:1.07,angle=p.swing.side||1
 camera.position.set(mid.x+C(a)*r*.92*angle+S(a)*r*.39,mid.y+.08,mid.z-S(a)*r*.92*angle+C(a)*r*.39);focus.copy(mid)
 camera.position.lerp(focus,1-floors.clip(focus,camera.position))
 }
 camera.lookAt(focus);camera.updateMatrixWorld();if(gunMode)acquire()
 p.root.visible=range>.84
 lockers.view(camera,p,yaw,pitch)
 const sel=nearestItem(),mark=$('pick')
 mark.hidden=true
 if(sel&&!holding&&!lockers.active&&!ended&&!gunMode&& !seated){
  const q=sel.node.position.clone().project(camera)
  if(q.z>0&&q.z<1&&abs(q.x)<.95&&abs(q.y)<.85){
   mark.style.left=(50+q.x*50)+'%';mark.style.top=(50-q.y*50)+'%';mark.hidden=false
  }
 }
 let used=[]
 for(let o of [...npcs].sort((a,b)=>Number(b.time>0&&b.count>0)-Number(a.time>0&&a.count>0)||dist(a)-dist(b))){
 const local=camera.worldToLocal(o.pos.clone())
 if(!officeInView&&o.pos.z> -7.1||floors.riding||o.reinforcement&&floors.ascending&&floors.level!=='3F'){o.tag.hidden=true;o.root.visible=o.floor.visible=false;continue}
 o.floor.visible=true
 const inView=abs(local.x)<Math.max(0,-local.z)/camera.projectionMatrix.elements[0]+1.2
 o.root.visible=(cinema&&target===o)||inView&&local.z<(lockers.active?-.32:-.82)&&(lockers.active||!(local.z>-range+.32&&abs(local.x)<.56));let v=o.pos.clone();v.y=2.02-.43*(o.seatBlend||0);v.project(camera)
 let x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
 const show=o.root.visible&&o.hp&&(o.golf||!story.locked&&(!o.seatBlend||o.time>0))&&floors.clear(p.pos,o.pos)&&v.z<1&&v.z>0&&abs(v.x)<1&&dist(o)<(o.security&&lobby.active?13.2:o.client||o.reinforcement?5.1:4.35)&&!used.some(([a,b])=>abs(a-x)<130&&abs(b-y)<70)
 o.tag.hidden=lockers.active||!!o.down||!show||!!(cinema&&target);if(!show)continue
 used.push([x,y])
 const margin=o.time>0?min(124,innerWidth*.29):52
 o.tag.style.left=max(margin,min(innerWidth-margin,x))+'px';o.tag.style.top=max(o.time>0?110:73,y)+'px'
 let bubble=o.tag.firstChild;bubble.textContent=o.time>0?o.msg:''
 bubble.style.background='white'
 o.tag.lastChild.firstChild.style.width=o.hp/o.maxHP*100+'%'
 o.tag.childNodes[1].nodeValue=o.name+'  '+o.hp
 }
 $('hit').style.top=cinema?'8%':'26%'
 renderer.render(scene,camera)
}
addEventListener('pointerdown',startAudio)
addEventListener('keydown',startAudio)
$('guard').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);guarded=true}
$('guard').onlostpointercapture=()=>guarded=false
const ui=towerUI(floors,{travel,reset:resetInput,orient,draw:toggleGun,decline:chooseFists,hasKit:()=>lobby.found})
onkeydown=e=>{
 if(ui.key(e)||floors.riding)return
 if(!e.repeat&&e.code==='KeyB')takeClub()
 if(!e.repeat&&e.code==='KeyG')toggleGun()
 if(!e.repeat&&e.code==='KeyX')chooseFists()
 keys.add(e.code)
 if(e.code==='KeyQ')guarded=true
 if(e.repeat)return
 if(e.code==='KeyR')cycleItem()
 if(e.code==='KeyF')grab()
 if(e.code==='KeyE')sitKey('use')
 if(e.code==='KeyC')sitKey('seat')
 if(e.code==='KeyV')cinema=!cinema
 if(e.code==='Space'){e.preventDefault();jump()}
}
onkeyup=e=>{if(e.code==="KeyQ")guarded=false;keys.delete(e.code)}
onblur=()=>{guarded=false;keys.clear();joyX=joyY=0;touchRun=false;stick.classList.remove('running');stick.firstChild.style.transform=''}
document.addEventListener('mousemove',e=>{
 // Ignore pointer-lock recenter jumps emitted by some browser/window managers.
 if(!story.waiting&&!floors.riding&&!floors.choosing&&document.pointerLockElement===canvas&&abs(e.movementX)<Math.max(240,innerWidth*.42)&&abs(e.movementY)<Math.max(180,innerHeight*.42)){
  yaw+=e.movementX*.003;pitch=T.MathUtils.clamp(pitch+e.movementY*.002,-.57,.6)}
})
canvas.oncontextmenu=e=>e.preventDefault()
let drag
canvas.onpointerdown=e=>{if(e.pointerType==='mouse'&&!document.pointerLockElement){canvas.requestPointerLock?.()?.catch(()=>{})}
 if(e.pointerType==='mouse'&&canvas.requestPointerLock){attack(e.button===2);return}else canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,b:e.button,m:0}}
canvas.onpointermove=e=>{
 if(document.pointerLockElement||floors.riding||floors.choosing)return
 if(drag?.id!==e.pointerId)return
 let x=e.clientX-drag.x,y=e.clientY-drag.y;drag.m+=abs(x)+abs(y)
 drag.x=e.clientX;drag.y=e.clientY;yaw+=x*.007;pitch=max(-.57,min(.6,pitch+y*.004))
}
canvas.onpointerup=e=>{if(drag?.id===e.pointerId&&(document.pointerLockElement||drag.m<7))attack(drag.b===2);drag=null}
canvas.onpointercancel=()=>drag=null
// Act on contact so holding the movement stick cannot suppress a synthetic tap.
$('sit').onpointerdown=e=>{e.preventDefault();sitKey()}
$('sit').onclick=e=>{if(e.detail===0)sitKey()}
$('view').onclick=()=>{cinema=!cinema;$('view').textContent=cinema?'근접 ON':'근접 OFF'}
let stickControl=null
const stick=$('stick')
function joystick(e){
 let r=stick.getBoundingClientRect(),x=e.clientX-r.left-53,y=e.clientY-r.top-53,k=max(32,hypot(x,y))
 touchRun=hypot(x,y)>=(touchRun?43:49)
 stick.classList.toggle('running',touchRun)
 joyX=x/k;joyY=y/k;stick.firstChild.style.transform='translate('+joyX*32+'px,'+joyY*32+'px)'
}
stick.onpointerdown=e=>{stickControl=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joystick(e)}
stick.onlostpointercapture=()=>{stickControl=null;joyX=joyY=0;touchRun=false;stick.classList.remove('running');stick.firstChild.style.transform=''}
$('tip').onclick=()=>{
 if(holding?.coffee&&!holding.empty)return sip()
 if(selected&&choices.includes(selected))return grab()
 if(ended)return stand()
 if(floors.inCab&&!floors.locked||nearKit()&&!holding)return sitKey()
 if(clubNear()&&!holding)return takeClub()
 if(p.club&&!floors.near(p.pos))return attack(false)
 if(lobby.active&&lobby.found&&!floors.riding&&!lobby.offer(elapsed))return toggleGun()
 if(lockers.active||!seated&&lockers.near(p.pos)&&!holding)return sitKey()
 if(holding)return grab()
 if(!seated&&!ended&&!holding&&floors.glassAt(p.pos,S(yaw),-C(yaw),1.23,1.42,.076)?.pane.damage)return attack(false)
 if(seated||ended||floors.near(p.pos))return sitKey()
 if(!closest()&&nearestItem())return grab()
 if(floors.glassAt(p.pos,S(yaw),-C(yaw),1.23,1.42,.076))return attack(false)
 if(closest())attack(!!air?false:kneeAvailable(closest()))
}
$('clubSwitch').onclick=takeClub
$('next').onpointerdown=cycleItem
$('grab').onpointerdown=grab;$('jump').onpointerdown=jump;$('jab').onpointerdown=()=>attack(false);$('special').onpointerdown=()=>attack(true)
let last=performance.now()
function frame(t){
 let rest=min(.19,(t-last)/1000)*(crashTime>.16?.61:1);last=t
 if(floors.choosing)rest=0
 else if(lobby.offer(elapsed))rest*=.46
 if(floors.choosing&&!$('liftPanel').hidden){requestAnimationFrame(frame);return}
 if(freeze>0)freeze=max(0,freeze-rest)
 else while(!ended&&rest>.00001){
 const dt=min(.034,rest);rest-=dt;shake=max(0,shake-dt*.47);update(dt)
 if(freeze>0||floors.choosing)break
 }
 view();requestAnimationFrame(frame)
}
frame(last)
