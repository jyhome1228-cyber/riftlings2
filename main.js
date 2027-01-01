import {coffeeStation} from './vending-machine.js'
import {skipHiddenBranch,jointShadows} from './actor-render.js'
import {furnitureCamera,furniture} from './furniture-camera.js'
import {sprintCamera} from './sprint-camera.js'
import {runUp,punchTravel,sideTravel} from './run-attack.js'
import {swingCamera} from './swing-camera.js'
import {gripCamera} from './grip-camera.js'
import {kickCamera} from './kick-camera.js'
import {punchCamera} from './punch-camera.js'
import {campaign,startingHP} from './missions.js'
import {contactEffects} from './contact-fx.js'
import {fightHUD} from './fight-hud.js'
import {missionView} from './mission-view.js'
import {punchStyle} from './punch-style.js'
import {bossDefense} from './boss-guard.js'
import {guardContact,releasePressure,counterPunch,isPerfect,returnTime} from './guard-contact.js'
import {dressBoss,duel,casePose,caseGap} from './bosses.js'
import {pauseMenu} from './pause.js'
import {tipRotation} from './play-tips.js'
import {staffGrip} from './collar.js'
import {confrontation} from './confrontation.js'
import {phoneScene} from './phone-scene.js'
import {practice,needsPractice,rememberPractice} from './practice.js'
import {titles as showOpening,chatPing} from './opening-screen.js'
import {planarReflections} from './reflections.js'
import {catchImpact,impactPose,fitWallPose} from './impact-pose.js'
import {contextHUD} from './context-hud.js'
import {homeWalk} from './home-walk.js'
import {executiveSuite} from './executive.js'
import {movementFeel} from './movement-feel.js'
import {heelSweep,kickDirection} from './heel-sweep.js'
import {scatterWitnesses,withdraw,frightenedPose} from './response.js'
import {makeLaptop} from './laptop.js'
import {workstations,deskAhead,fitDesk} from './workstation.js'
import {isRearOpener,flightSpeed} from './attack-path.js'
import {scold} from './advice.js'
import {entrance} from './commute.js'
import {cleanerPose} from './cleaner.js'
import {washroomProps,washroomPose} from './washroom-pose.js'
import {strikeFeedback} from './impact.js'
import {officeReactions} from './office-reactions.js'
import {tryFlyingKick} from './npc-kick.js'
import {fullSwingWeapon,traceWeapon,followThroughEnd,weaponOffset,weaponSwing,nextSwing,swingVictims,traceClub} from './club-combat.js'
import {meleeRack} from './melee-weapons.js'
import {gestures,advanceMove,inLane,evading} from './gestures.js'
import {agilityPose,windup} from './agility.js'
import {reachLane} from './reach-lane.js'
import {isBook,bookStrikePose,bookGap,bookPoint} from './book-strike.js'
import {rearTarget,rearPose,rearContact} from './rear-slap.js'
import {batThrow,canThrowBat} from './bat-throw.js'
import {beginFlyingSide} from './flying-side.js'
import {strikeActive,sweptContact} from './strike-sweep.js'
import {followDamage,followHit,followPose,groundStrike,groundTarget} from './follow-hit.js'
import {beginDive,diveTravel,divePose,landDive,cancelDive} from './dropkick.js'
import {collarHold,collarTarget} from './collar.js'
import {knockdown,tumblePose} from './tumble.js'
import {mountBook} from './contacts.js'
import {myNote} from './nicknames.js'
import {conversation} from './dialogue.js'
import {serving,setFull,sip,reachableCup,swallow,coffeeReserve} from './coffee.js'
import {openingAt,throwLane,startFall,dropView} from './window-fall.js'
import {frameShoulder} from './shoulder.js'
import {makeLens} from './optics.js'
import {windowLight} from './daylight.js'
import {carpetFloor,architecture} from './architecture.js'
import {rally} from './washroom.js'
import {rush} from './sprinter.js'
import {swingAtPlayer} from './staff-bat.js'
import {officeTactics} from './office-tactics.js'
import {opening,riseFromDesk} from './scene-story.js'
import {createGolfClub,restClub,equipClub} from './golf.js'
import {departments,remark,insult,staffBanter} from './tenants.js'
import {uploadQueue,wetRoomVisible} from './initial-upload.js'
import {stageStudio} from './studio.js'
import {setDepartment} from './corridor.js'
import {crowd} from './crowd.js'
import {storeys} from './storeys.js'
import {towerUI} from './tower-ui.js'
import {liftChime,liftLens} from './lift-view.js'
import {provoke,lobbyEncounter} from './encounter.js'
import {pane,strikeGlass} from './glass.js'
import {createSplinters} from './splinters.js'
import {dressStudio} from './studio.js'
import {finish,interior,glazing} from './surfaces.js'
import {doorSound} from './door.js'
import {createPose,carryFrame} from './motion.js'
import {createLockers} from './lockers.js'
import {createPropFX,detailBook} from './props.js'
import {advanceFlight,launch,rushImpulse,propImpulse,swingImpulse,allowWallTravel,wallContact,rebound,staggerToDesk,spillOver,thud} from './impulse.js'
import {WALK_SPEED,RUN_SPEED,candidates,chairInTrack,selectable,bodyContact,breakableAhead,launchVelocity} from './interact.js'
import {buildFloors,liftZ} from './floors.js'
import {routing,insults} from './pursuit.js'
import {approachPlan} from './approach.js'
import seoul from './seoul.js'
import {dressActor} from './tailor.js'
import {strikePoint,contactGap} from './contact.js'
import {registerDesk,itemName,refill} from './desk-items.js'
import {clearRagdolls,prepare,collapse,simulate,toss,retrieve} from './rag.js'
import * as T from 'three'
import {createBatcher,instanceAccessories} from './gpu.js'
import {display,shadowClock} from './display.js'
import {streetScore} from './street-score.js'
import {readStick,lookRate,fitActionRow} from './touch-pad.js'
import {bootProgress} from './boot-progress.js'
function* buildGame(){
yield [15,'그래픽 준비 중',true]
let initialized=false
const $=id=>document.getElementById(id), V=T.Vector3, {sin:S,cos:C,PI,abs,min,max,hypot}=Math
const touchControls=matchMedia('(pointer:coarse),(max-width:720px)')
fitActionRow($,touchControls)
const motionCue=movementFeel(),reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const scene=new T.Scene, camera=new T.PerspectiveCamera(56,1,.047,90), renderer=startRenderer()
function startRenderer(){
 try {return new T.WebGLRenderer({antialias:false,powerPreference:"high-performance"})}
 catch(error){
  document.body.classList.add('gpuUnavailable')
  $('webglNotice').hidden=false
  $('retry').onclick=()=>location.reload()
  throw error
 }
}
const canvas=renderer.domElement
const glInfo=renderer.getContext?.()
const debugGPU=glInfo?.getExtension?.('WEBGL_debug_renderer_info')
const software=debugGPU&&/swiftshader|llvmpipe|software rasterizer/i.test(glInfo.getParameter(debugGPU.UNMASKED_RENDERER_WEBGL))
const compact=!!software||matchMedia('(pointer:coarse)').matches&&globalThis.navigator?.deviceMemory<=4
const touchGPU=matchMedia('(pointer:coarse)').matches
const uploads=uploadQueue(renderer)
const draw=makeLens(renderer,camera,compact)
document.body.prepend(canvas)
const screenLoop=display(renderer,camera,{compact,mobile:touchGPU,reset:()=>initialized&&(document.hidden?clearControls():resetInput()),notice:$('webglNotice'),retry:$('retry')})
onresize=screenLoop.resize
scene.background=new T.Color(0xffedd3)
scene.fog=new T.FogExp2(0xd5e3ee,.012)
scene.add(new T.HemisphereLight(0xfff6f1,0xbacbdf,1.07))
const sun=new T.DirectionalLight(0xffd0a0,4.38)
scene.add(sun)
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
let cityReady=false
const skyline=new T.TextureLoader().load(seoul,()=>{cityReady=true},undefined,()=>{cityReady=true})
yield [21,'디자인실 구성 중']
skyline.colorSpace=T.SRGBColorSpace
const city=new T.MeshBasicMaterial({color:new T.Color(1.26,1.215,1.19),map:skyline,side:T.DoubleSide,fog:false})
const glass=glazing(),windows=[]
const items=[]
const flatPaint=new T.MeshLambertMaterial({vertexColors:true})
const batch=createBatcher(flatPaint)

let holding=null,throwTime=0,reachTime=0,pendingThrow=false,look=0,tilt=0
const room=group(scene),steel=0x354352,white=0xe6e5df
const box=(...a)=>mesh(room,...a)
const stations=[]
box(carpetFloor(stations),0,-.06,0,14,.12,16)
const ceiling=architecture(box)
let streetBackdrop
const wallFinish=interior(finish(1,0xeff1ed,7,2))
for(let side of [-1,1]){
 box(wallFinish,side*7,1.8,0,.1,3.6,16)
 box(steel,side*6.93,.08,0,.06,.16,16)
 const exterior=mesh(scene,city,0,1,side>0?37:-55,98,39,1,new T.PlaneGeometry())
 if(side<0)streetBackdrop=exterior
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
  b.rotation.y=.10
  mesh(b,0x232327,.067,.031,0,.011,.003,.274)
  mesh(b,0xb95b44,.023,.009,.146,.009,.003,.033)
  mesh(b,0xc9ae73,-.021,.03,-.063,.072,.002,.003)
 }
 detailBook(b,mesh,i)
 batch(b);b.children.forEach(m=>{m.castShadow=true;m.receiveShadow=true})
 items.push({node:b,label:flat?'다이어리':'책',diary:flat,title:titles[i],variant:flat?'diary'+i:null})
}
const ceramics=[0x9f4531,0xcedbe0].map(color=>new T.MeshStandardMaterial({color,roughness:.235}))
const coffee=new T.MeshStandardMaterial({color:0x24130f,roughness:.105})
const fileCover=new T.MeshStandardMaterial({color:0x314965,roughness:.52})
// Turned ceramic wall, rounded lip and a recessed meniscus.
const porcelain=new T.LatheGeometry([[.0001,-.0775],[.052,-.0775],[.06,-.074],[.062,-.065],[.069,.073],[.068,.078],[.065,.079],[.063,.077],[.063,.073],[.061,.043],[.0001,.043]].map(v=>new T.Vector2(...v)),36)
const handle=new T.TorusGeometry(1,.183,8,24)
const liquid=new T.CircleGeometry(.0625,36).rotateX(-PI/2)
coffee.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 refl=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
  float highlight=smoothstep(.51,.84,refl.z);
  float strip=1.-smoothstep(.01,.081,abs(refl.x-.27));
  outgoingLight+=vec3(.62,.655,.69)*(.11+.32*strip)*highlight;
  #include <opaque_fragment>`)
}
function desk(x,z){
 const rect=[x,z,1.03,.49]
 const d=rect.station={x,z,rect}
 blocks.push(rect);stations.push(d)
 if((x===-2.17&&(z===2.1||z===-4.8))||(x===2.17&&(z===5.55||z===-1.35))||x===4.25&&z===-4.8){
  const node=makeLaptop()
  node.position.set(x-.059,.788,z+.204)
  scene.add(node)
  items.push({node,label:'노트북',kind:'laptop',bulky:true,halfWidth:.238,halfHeight:.12,halfDepth:.181})
  d.laptop=true
 }
 const file=group(scene,x-.655,.8155,z+.022)
 mesh(file,white,0,0,0,.29,.066,.37)
 mesh(file,fileCover,0,.036,0,.304,.009,.38)
 mesh(file,fileCover,-.148,0,0,.009,.074,.38)
 for(let k=0;k<5;k++)mesh(file,0xc0b7a7,0,k*.011-.022,.185,.275,.0013,.0018)
 mesh(file,0xf3b748,.15,.017,-.098,.027,.006,.056)
 mesh(file,0xf0ece7,0,.042,0,.16,.005,.067)
 items.push({node:file,label:'서류철'})
 for(let i=0;i<4;i++)book(x+.62+.061*i,.918,z-.281,i,false)
 book(x+Math.sign(-x)*.888,.8115,z+.331,Math.abs(Math.round(z*2))%4,true)
 placeCoffee(x+.642,z+.227)
}
function placeCoffee(x,z){
 const cup=group(scene,x,.86,z)
 mesh(cup,ceramics[+(x>0)],0,0,0,1,1,1,porcelain)
 mesh(cup,coffee,0,.056,0,1,1,1,liquid)
 for(let k=0;k<8;k++)oval(cup,0xc29e75,.059*S(k*.13),.0567,.059*C(k*.13),.002+(k%3)*.001,.0008,.003)
 mesh(cup,ceramics[+(x>0)],.076,.008,0,.043,.046,.04,handle)
 cup.rotation.y=.28+.69*S(x*5+z*3)
 items.push({node:cup,label:'커피',kind:'coffee',full:true,coffee:true,empty:false})

}
for(let x of [-4.25,-2.17,2.17,4.25])for(let z of [-4.8,-1.35,2.1,5.55]){
 if(x!==-2.17||z!==5.55)desk(x,z)
}
// A low side table keeps the extra cup within reach without blocking the swing.
const sideStart=room.children.length
mesh(room,oak,-2.18,.757,4.21,.58,.044,.46)
mesh(room,steel,-2.18,.365,4.21,.44,.735,.35)
const sideRect=[-2.18,4.21,.29,.23]
stations.push(fitDesk(sideRect,room,room.children.slice(sideStart),batch,'office'))
blocks.push(sideRect)
placeCoffee(-1.99,4.29)
yield [29,'책상과 소품 배치 중']
yield* dressStudio({room,mesh,oak,items,scene,stations,batch})
const chairs=items.filter(it=>it.kind==='chair')
const obstructingChair=door=>chairInTrack(door,chairs)
const blockedLabel='문턱의 의자를 먼저 치우세요'
for(const it of chairs){
 const v=it.node.position
 if(Math.abs(v.x+2.17)>.01||Math.abs(v.z-3.05)>.02)
  it.node.rotation.y=.217*S(2.92*v.z+v.x*6.71)*C(1.03*v.x*v.z)
 const rect=[v.x,v.z,.25,.24,1.03]
 rect.item=it;it.block=rect;blocks.push(rect)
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
 if(item.kind==='laptop')continue
 if(!item.title)batch(item.node)
 if(item.kind==='coffee')item.liquid=item.surface=item.node.children.filter(m=>m.material===coffee||m.material===flatPaint)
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
yield [36,'사무실 질감 준비 중']
batch(room)
uploads.prepare(room)
uploads.prepare(parked)
const showDrop=dropView(room,mesh,batch,group)
yield [42,'복도와 엘리베이터 구성 중']
const floors=buildFloors(scene,mesh,batch,city,steel,white,oak,oval,group,texture,()=>exitClear())
yield [45,'복도 비품 준비 중']
const vanities=[]
for(const [cosmetic,x,label,color] of [['powder',3.68,'쿠션 팩트',0xeab7ab],['lip',4.67,'립스틱',0xad234b]]){
 const node=group(scene,x+.422,.955,-18.575)
 const round=new T.CylinderGeometry(.5,.5,1,18)
 const w=cosmetic==='lip'?.044:.15
 mesh(node,0x342736,0,0,0,w,.053,w,round)
 mesh(node,0xdcac66,0,.028,0,w,.009,w,round)
 mesh(node,color,0,.052,0,w*.9,.041,w*.9,round)
 const bag=group(scene,x,.66,-21.96)
 const leather=cosmetic==='lip'?0x593e36:0x29354b
 mesh(bag,leather,0,0,0,.42,.31,.19)
 mesh(bag,0xbd9261,0,.03,.10,.077,.057,.018)
 mesh(bag,leather,0,.17,0,.123,.122,.022,new T.TorusGeometry(1,.13,6,16))
 batch(bag)
 const prop={node,label,cosmetic,bag}
 vanities.push(prop);items.push(prop)
}
floors.panes.push(...windows)
const route=floors.route
const shards=createSplinters(scene)
const lockers=createLockers({scene,mesh,batch})
blocks.push(...lockers.blocks)
prepare(blocks,floors.stationary,floors.moving,items,windows)
const pursue=routing(blocks,floors),flanks=approachPlan(),tactics=officeTactics()
const flankFree=(x,z)=>floors.valid(x,z)&&!blocks.some(([a,b,w,h])=>abs(x-a)<w+.24&&abs(z-b)<h+.23)
const tables=workstations({stations,fixtures:floors.stationary,scene,items,blocks,oak,hideSlot,invalidate:()=>pursue.invalidate()})
yield [48,'회의실 구성 중']
const board=executiveSuite({scene,mesh,group,batch,blocks,stations,oak,steel,white,windows,onDesk:tables.register})
const propFX=createPropFX(scene,hideSlot,tables.desks)
renderer.shadowMap.enabled=true
const refreshSun=shadowClock(renderer,touchGPU,compact)
renderer.shadowMap.type=T.PCFShadowMap
sun.castShadow=true
sun.position.set(4.848,2.94,12)
sun.shadow.mapSize.setScalar(compact?768:matchMedia('(pointer:coarse)').matches?1024:1536)
Object.assign(sun.shadow.camera,{left:-10.5,right:10.5,bottom:-5.15,top:6.78,near:.15,far:33})
sun.shadow.normalBias=.006;sun.shadow.bias=-.00015
sun.shadow.radius=compact?1.85:touchGPU?2.42:3.38
sun.shadow.intensity=.90
room.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=!m.material.transparent&&m.material!==ceiling&&m.material.color.getHex()!==white&&m.material!==wallFinish&&!m.material.isMeshBasicMaterial}})
function downlight(col,intensity,z){
 const light=put(scene,new T.SpotLight(col,intensity,8,1.34,.72,1.9),0,3.37,z)
 scene.add(light.target)
 return light
}
const spill=downlight(0xfff7e6,12,-4),keyLight=downlight(0xfff9f4,13,3)
const shadow=new T.MeshBasicMaterial({map:texture(g=>{
 let d=g.createRadialGradient(256,256,0,256,256,256);d.addColorStop(0,'#111a29aa');d.addColorStop(1,'#111a2900');g.fillStyle=d;g.fillRect(0,0,512,512)
}),transparent:true,depthWrite:false})
const patches=group(scene)
for(const rect of blocks){
 if(rect.station?.legs)continue // the carpet follows these desks as they collapse
 const [x,z,w,d]=rect
 if(rect.item){
  rect.item.shadow=mesh(scene,shadow,x,.004,z,.99,1,1.01,new T.PlaneGeometry().rotateX(-PI/2))
 }else mesh(patches,shadow,x,.003,z,w*3.6,1,d*4,new T.PlaneGeometry().rotateX(-PI/2))
}
batch(patches)
let lightRig
const simplePlayerShadow=compact||touchGPU
function actor(i,name,x,z,maxHP,coat,line,role){
 const root=group(scene,x,0,z),body=group(root,0,.91),torso=group(body),head=group(torso,0,.58)
 const {limbs,expression,suit}=dressActor({body,torso,head,mesh,oval,group,coat,i,role})
 root.traverse(n=>{if(n.isGroup)batch(n)})
 lightRig?.(root)
 skipHiddenBranch(root)
 root.traverse(n=>{if(n.isMesh){n.receiveShadow=true;n.castShadow=!i&&!simplePlayerShadow&&n.geometry.attributes.position.count>60}})
 const tag=document.createElement('div');tag.className='tag';document.body.append(tag)
 tag.innerHTML='<span></span>'+name+'<i><em></em></i><small></small>'
 if(!i)tag.hidden=true;const floor=mesh(scene,shadow,x,.009,z,1.13,.75,1,new T.PlaneGeometry());floor.rotation.x=-PI/2
 return {suit,expression,root,body,torso,head,limbs,tag,floor,pos:root.position,name,i,hp:maxHP,maxHP,line,home:z,homePos:root.position.clone(),phase:0,hit:0,cd:0,count:0,fall:0,time:0}
}
yield [50,'박 대리 준비 중']
const p=actor(0,'박 대리',-2.17,3.05,startingHP,0x243958,'')
uploads.prepare(p.root)
const contacts=contactEffects(scene,compact||touchGPU)
lightRig=windowLight(scene,contacts)
const compiling=draw.warm?.(scene,[room,parked,p.root])
let linked=!compiling
compiling?.then(()=>{linked=true},()=>{linked=true})
p.nickname=myNote
const outfit=washroomProps(batch)
const occupants=crowd(actor,p,uniform,(base,o)=>{
 outfit(base,o)
 dressBoss(base,o,mesh,group,oval,batch)
 base.styles??={}
 for(const node of Object.values(base.styles))node.visible=false
 const kind=['partner','powder','lip'].includes(o.role)?'long':null
 if(!kind)return
 if(!base.styles[kind]){
  const hair=base.styles[kind]=group(base.head),tone=0x382622
  oval(hair,tone,0,.113,-.027,.137,.106,.136)
  oval(hair,tone,0,-.039,-.126,.104,.208,.087)
  for(const j of [-1,1])oval(hair,tone,j*.1,.023,-.023,.039,.144,.085)
  batch(hair)
 }
 base.styles[kind].visible=true
},undefined,true)
const initialCount=occupants.population(3)
for(let count=0;count<initialCount;count++){
 yield [54+Math.floor(27*count/initialCount),'직원 준비 중  ·  '+count+' / '+initialCount]
 if(!occupants.prepareOne(3))break
}
occupants.enter(3)
yield [81,'직원 배치 완료  ·  '+initialCount+'명']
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
function syncVanities(){
 for(const item of vanities){
  item.absent=!npcs.some(o=>o.role===item.cosmetic)
  item.bag.visible=!item.absent
  if(item.absent)item.node.visible=false
 }
}
syncVanities()
instanceAccessories(scene,all)
jointShadows(scene,sun,all,simplePlayerShadow)
for(const node of [room,parked,patches,board.root,lockers.root,floors.interiors])skipHiddenBranch(node)
for(const item of items)if(item.slot)skipHiddenBranch(item.node)
const collar=collarHold(p),dispute=confrontation()
const walkHome=homeWalk({scene,p,occupants,sun,mesh,group,batch,oval,exitClear:()=>exitClear()})
const lobby=lobbyEncounter(),missions=campaign(),missionHUD=missionView($)
const battle=fightHUD($,p,reduceMotion)
const exitClear=()=>current===1&&missions.done
function lobbyNotice(shown,touch){
 const panel=$('lobbyCue')
 hide(panel,!shown||elapsed>=explainUntil||!reserve.count)
 if(panel.hidden)return
 hudText($('lobbyCall'),'비상 커피  × '+reserve.count)
 hudText($('lobbyDetail'),(touch?'커피 버튼을 눌러':'T를 눌러')+' 체력 80%까지 회복')
}
// Reception has its own stock. The office mesh pool is recycled by storeys.
const reception=[]
for(const x of [-3.48,3.48]){
 placeCoffee(x,-31.57)
 const cup=items.pop()
 cup.node.position.y=1.19
 cup.node.visible=false
 cup.surface=cup.node.children.slice(1,-1)
 reception.push(cup)
}
function clearReception(){
 for(const cup of reception){
  const i=items.indexOf(cup)
  if(i>=0)items.splice(i,1)
  if(cup.b){retrieve(cup.b);cup.b=null}
  cup.node.visible=false
  if(!cup.full||cup.owner)cup.absent=true
  cup.owner=null
 }
}
const switchFixtures=storeys({items,blocks,floors,hideSlot,shards,propFX})
let current=3,securityNotice=0,guarded=false,mouseGuard=null,chainKick=false
setDepartment(current)
scene.add(sun.target)
const reactions=officeReactions()
let speaker=null
function remarkFrom(o){
 if(o)speaker=o
}
const story=opening(),club=createGolfClub(),clubSpot=new V(-.87,0,5.76)
let clubFloor=3,clubQueued=false,overheadUntil=0
const kim=staff.find(o=>o.golf)
kim.practice=true
kim.root.rotation.y=PI-.36
equipClub(club,kim)
const rack=meleeRack(scene,club,clubSpot)
function weaponSight(a,b,node){
 if(node===club){
  // canSee handles partitions and doors, but deliberately ignores furniture.
  for(let i=1;i<=10;i++){
   const x=a.x+(b.x-a.x)*i/10,z=a.z+(b.z-a.z)*i/10
   if(blocks.some(([u,v,w,d])=>abs(x-u)<w+.035&&abs(z-v)<d+.035))return false
  }
 }
 if(current!==1||a.z>=entrance&&b.z>=entrance)return canSee(a,b)
 return floors.clip(a,b)>.985
}
const nearWeapon=()=>!p.club&&!holding&&!story.locked&&!attackBusy()&&!lockers.active&&!collar.target&&
 !dispute.actor&&!p.flight&&!p.down&&!p.swing&&!p.roll&&!p.dodge&&!air&&!pendingThrow&&rack.closest(p.pos,weaponSight)
const clubNear=()=>!!nearWeapon()
const weaponName=()=>p.club?.name||nearWeapon()?.node.name||'무기'
const freeForTool=(x,z)=>floors.valid(x,z)&&!blocks.some(([a,b,w,h])=>abs(x-a)<w+.045&&abs(z-b)<h+.045)
const tossBat=batThrow({scene,rack,p,npcs,floors,tables,free:freeForTool,clear:canSee,
 hit:(k,projectile)=>damage(p,k,'던지기',projectile),
 desk:aim=>tables.hit(aim,true,audio),
 glass:hit=>hitPane(hit,1.84),
 release:item=>{thud(audio,'swish',1.08);officeNoise('던지기',null,item.node)},
 land:()=>thud(audio,'wood',.5)})
function dropStaffWeapon(o){
 if(o.staffWeapon&&o.club)rack.drop(o,current,PI-o.root.rotation.y,freeForTool)
}
function takeOffClub(){
 if(!p.club)return
 const entry=rack.drop(p,current,yaw,freeForTool)
 if(!entry)return
 if(entry.node===club)clubFloor=current
 clubQueued=false;overheadUntil=0
 thud(audio,entry.node===club?'metal':'wood',.29)
}
function takeClub(){
 if(p.club)return takeOffClub()
 const entry=nearWeapon()
 if(!entry||holding)return
 selected=null;combo=0
 equipClub(entry.node,p)
 thud(audio,entry.node===club?'metal':'wood',.48)
 notice=1.08;$('hit').textContent=entry.node.name+' 장착'
}
// Dedicated equipment action leaves E available for people, doors and chairs.
function weaponKey(){
 if(!p.hp||ended||story.locked||seated||rise||p.swing||p.roll||p.dodge||air||drinking||holding||
    collar.target||floors.riding||floors.choosing||lockers.active||throwTime)return
 takeClub()
}
function occupied(x,z){
 return npcs.some(o=>o.hp&&o.seatBlend&&o.seat&&abs(o.seat.x-x)<.06&&abs(o.seat.z-z)<.06)
}
function intro(dt){
 if(current!==3||!p.hp)return
 const close=!rise&&!seated&&dist(kim)<1.49&&canSee(p.pos,kim.pos)
 const action=story.step(dt,close,dist(kim)<=.91)
 if(action==='notify'){
  mechanism('stop');phone?.notify()
 }else if(action==='approach'){
  guarded=false;crouch=false;air=0;combo=0
  kim.practice=false
  restClub(club,scene,clubSpot.x,clubSpot.z)
  face(kim,p);face(p,kim)
 }
 if(story.waiting&&dist(kim)>.78){
  face(kim,p)
  const step=min(dist(kim)-.78,2.2*dt),a=kim.root.rotation.y
  move(kim,S(a)*step,C(a)*step)
  kim.moving=true
 }
}
function notifyStory(touch){
 const phase=story.phase,active=current===3&&!ended&&!floors.riding&&!floors.choosing&&p.hp
 $('skipKim').hidden=!(active&&story.skippable)
 $('clubMarker').hidden=true
 let title=''
 if(active){
  if(phase==='message')title='김 부장을 찾아가세요'
  if(phase==='message')$('tip').textContent=seated?(touch?'터치해서 일어나기':'C  의자에서 일어나기'):touch?'김 부장에게 다가가세요':'골프 연습 중인 김 부장에게 다가가세요'
  if(story.waiting)$('tip').textContent=''
 }
 const goal=missions.current
 missionHUD.update({elapsed,current,cinematic:!!(sprintShot.active||furnitureShot.active||kickShot.active||gripShot.active||swingShot.active),
  index:missions.index,total:missions.total,floor:goal?.floor,
  department:goal?.department,target:goal?.target,here:goal?.floor===current,done:missions.done,
  hidden:!!(story.locked||ended||!p.hp||floors.choosing||floors.riding||walkHome.active||crossed||lockers.active||roadLoad)})

 const guide=$('counterKeys')
 guide.hidden=!(active&&phase==='counter'&&dist(kim)<3.2&&!collar.target&&!p.swing&&!holding&&!drinking&&!throwTime&&!furnitureShot.active&&!sprintShot.active&&!p.sprinting)
 if(!guide.hidden)guide.dataset.input=touch?'touch':'keys'
 const mode=active&&(!guide.hidden?'counter':title&&phase==='message'?'seek':'')
 const cue=$('objective')
 const key=mode+'|'+title+'|'+touch+'|'+!!p.club
 if(cue.dataset.key!==key){
  cue.dataset.key=key
  cue.dataset.mode=mode||''
  cue.hidden=!mode
  $('objectiveText').textContent=mode==='counter'?'김 부장을 한 대 쳐보세요!':title
  $('objectiveHint').textContent=mode==='seek'?'뒤쪽 창가  ·  '+(touch?'왼쪽 스틱으로 이동':'W A S D 이동'):mode==='counter'?(touch?(p.club?'스윙 버튼을 누르세요':'훅 버튼을 누르세요'):'마우스 왼쪽 클릭'):'위험 감지'
 }
 const tool=cue.hidden&&nearWeapon()
 if(tool){
  const q=tool.spot.clone().setY(tool.node.position.y>.5?tool.node.position.y+.32:.29).project(camera)
  if(q.z>0&&q.z<1&&abs(q.x)<.9&&abs(q.y)<.85){
   const marker=$('clubMarker')
   if(marker.textContent!==tool.node.name)marker.textContent=tool.node.name
   marker.hidden=false;marker.style.left=(50+q.x*50)+'%';marker.style.top=(50-q.y*50)+'%'
  }
 }
}
lightRig(scene)
function orient(floor=current){
 yaw=floor===1?0:PI
 p.root.rotation.y=PI-yaw
 pitch=.16;look=tilt=0
}
function resetInput(keepLine=false){
 if(keepLine===true)chat.pause()
 else chat.stop()
 clearControls()
}
const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'])
function clearControls(keepMovement=false){
 if(drag&&canvas.hasPointerCapture?.(drag.id))canvas.releasePointerCapture(drag.id)
 if(guardPointer!=null&&$('guard').hasPointerCapture?.(guardPointer))$('guard').releasePointerCapture(guardPointer)
 guardPointer=mouseGuard=null;cameraPress=undefined
 counterTarget=null;guardStart=-Infinity
 taps.clear();guarded=false;drag=null
 // A held direction resumes on standing. Leave the live stick captured
 // so releasing it during the fall still cancels movement.
 if(keepMovement===true){
  for(const code of keys)if(!movementKeys.has(code))keys.delete(code)
  return
 }
 keys.clear();joyX=joyY=0;touchRun=false;stick.classList.remove('running')
 stick.firstChild.style.transform=''
 if(stickControl!==null&&stick.hasPointerCapture(stickControl))stick.releasePointerCapture(stickControl)
 stickControl=null
}
let pendingLanding=0,landingArt=null
// Speculative rigs can take more than an entire frame on a phone. Only
// prebuild before play or while the floor selector has stopped the scene.
const nearbyLandings=[2,4]
let warming=false
function warmAdjacent(deadline){
 warming=false
 if(pendingLanding||current!==3||ended||!nearbyLandings.length||(!openingScreen&&!floors.choosing))return
 if(deadline.timeRemaining()>6&&!occupants.prepareOne(nearbyLandings.at(-1)))nearbyLandings.pop()
 queueWarmup()
}
function queueWarmup(){
 if(warming||!nearbyLandings.length||typeof requestIdleCallback!=='function')return
 warming=true
 requestIdleCallback(warmAdjacent)
}
function prepareLanding(deadline){
 if(!pendingLanding)return
 if(pendingLanding===1&&deadline.timeRemaining()>5&&!route.prepare()){
  requestIdleCallback(prepareLanding)
  return
 }
 if(deadline.timeRemaining()>5&&!occupants.prepareOne(pendingLanding)){
  pendingLanding=0
  return
 }
 requestIdleCallback(prepareLanding)
}
function travel(n){
 if(!floors.choosing||!missions.permits(n)||!floors.choose(n))return
 if(typeof requestIdleCallback==='function'){
  pendingLanding=n
  requestIdleCallback(prepareLanding)
 }
 landingArt=stageStudio(n)
 resetInput()
 if(holding)release(p,true)
 clubQueued=false;overheadUntil=0
 for(const o of npcs){
  if(o.holding)release(o,true)
  o.swing=null
 }
 collar.reset()
 cancelDive(p)
 p.roll=p.dodge=p.swing=p.recoil=kneeLock=null;spinQueued=false
 combo=air=notice=0;resetChain()
 crouch=chainKick=queueHook=false;seating=0;seatFrom=null
 p.pos.set(0,0,liftZ-14.7)
 orient(n)
 p.footwork=null
 lobby.leave();securityNotice=0
 $('hit').textContent=''
}
function arrive(floor){
 pendingLanding=0
 landingArt=null
 clearRagdolls()
 setDepartment(floor)
 if(current===1)clearReception()
 switchFixtures(current,floor)
 if(floor===1&&reserve.issue())reserveHintPending=true
 if(floor===1)for(const cup of reception)if(!cup.absent){
  items.push(cup);cup.node.visible=true
 }
 tossBat.reset()
 rack.leave(staff)
 occupants.enter(floor);syncVanities();speaker=null
 rack.enter(floor,staff)
 board.enter(floor,staff)
 tables.arrive(current,floor)
 pursue.invalidate()
 current=floor
 selected=selectionOrigin=null;choices=[]
 p.pos.set(0,0,liftZ-14.7);orient()
}
function witness(victim){
 if(walkHome.active||crossed)return
 if(current!==1||floors.riding||!lobby.alert(victim,guards,p,canSee,elapsed))return
 for(const [i,g] of guards.entries()){
  g.time=2;g.msg=g.boss?g.line:['거기 멈추세요!','고객님, 뒤로 가세요!','무슨 일이야!'][i]
  g.cd=.75+.2*i;g.delay=.13+i*.11
 }
 securityNotice=1.8
}
// All damage sources use the same physical sheet. Release the obstruction
// on the impact frame; the animation of falling pieces continues separately.
function hitPane(hit,power){
 if(!strikeGlass(hit,power,shards,audio))return false
 const broken=hit.pane.broken
 if(broken){pursue.invalidate();officeNoise('유리')}
 const close=hit.point.distanceTo(p.pos)<3.4
 if(close){
  freeze=Math.max(freeze,broken?.032:.019)
 }
 return true
}
function security(o,dt){
 o.moving=false
 if(floors.riding||floors.inCab||crossed||!p.hp||o.swing||o.hit>.12||o.flight||o.down)return
 const d=dist(o),sight=canSee(o.pos,p.pos)
 // The security captain is the only mandatory lobby opponent.
 if(!lobby.active&&o.boss&&d<6&&sight&&!missions.done)witness(o)
 if(!lobby.active||!o.boss&&!o.count){
  if(d<3&&sight){face(o,p);speak(o)}
  return
 }
 o.delay=max(0,(o.delay||0)-dt)
 if(o.delay)return
 if(o.boss)return duel(o,p,dt,elapsed,d,sight,npcs,face,move,navigate)
 if(!sight||d>1.05){navigate(o,p.pos,dt,d>2.2?3.98:2.48);return}
 face(o,p)
 if(o.cd>0)return
 const n=o.turn||0;o.turn=n+1
 const type=n%3===2?(d<.78?'니킥':'발차기'):n%3?'왼훅':'오른훅'
 o.swing={type,target:p,t:0,duration:n%3===2?.68:.53,leg:n%3===2,side:type==='왼훅'?1:-1}
 o.cd=1.58+.13*(o.i%3)
}
function speak(o){
 if(story.locked||story.phase==='counter'&&story.time<1.65||drinking||floors.riding)return
 if(o.time>0||elapsed<(o.nextRemark||0))return
 o.msg=remark(o);o.time=o.client?2.47:1.92
 o.nextRemark=elapsed+(o.client?3.26:4.55)+Math.random()*.67
}
let touchRun=false
let cinema=false,air=0,combo=0,queueHook=false,crouch=false,closeView=false,seatX=-2.17,seatZ=3.05,exitX=-.63,exitZ=3.05,seating=0,seatFrom=null;let seated=true,rise=0,yaw=0,pitch=.175,joyX=0,joyY=0,freeze=0,elapsed=0,notice=0,audio,ended=false,won=false
p.root.rotation.y=PI
const heckles=['찐따가 까부네','맨날 혼자 다니더니 왜 설치는 거야?','너 오늘 회사 그만두냐?','야, 너 지금 선 넘었어','평소엔 눈도 못 마주치더니','뭐야, 갑자기 왜 저래?','일할 때도 그렇게 좀 해봐','아까부터 진짜 거슬리네']
const drawBarb=staffBanter()
let banterCount=0
function staffShout(o,throwing=false){
 if(o.client||o.security||o.unarmedGuard)return insult(o)
 const pool=throwing?heckles:insults
 if(o.golf||o.director||o.role==='clean'||++banterCount%4===0)
  return pool[Math.floor(Math.random()*pool.length)]
 return drawBarb()
}
const chat=conversation()
const score=streetScore()
function toggleMix(){
 chat.mute(elapsed)
 score.mute(!chat.enabled)
}
function startAudio(){
 if($('directory').open||pause.active||document.hidden)return
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!audio&&Audio)try{audio=new Audio()}catch{return}
 chat.unlock(audio,elapsed)
 score.start(audio)
 if(audio?.state==='suspended'||audio?.state==='interrupted')audio.resume().catch(()=>{})
}
const mechanism=type=>type==='arrive'||type==='select'?liftChime(audio,type):doorSound(audio,type)
// Resolve the prompt and the actual action in the same priority order.
// Doors and the lift remain usable without dropping what is in your hand.
function grabCandidate(){
 if(collar.target||selected||p.down||p.swing||p.roll||p.dodge||air||drinking||throwTime||floors.inCab||crossed)return
 const follow=npcs.filter(k=>k.hookUntil>elapsed)
 const comboTarget=follow.length&&collarTarget(p,follow,yaw,blocks,canSee,false,true)
 if(comboTarget)return comboTarget
 // A tool beside the player can still be taken with U, but should not
 // narrow the grab cone when looking straight at an opponent.
 const weapon=nearWeapon()
 const forward=weapon?(weapon.spot.x-p.pos.x)*S(yaw)-(weapon.spot.z-p.pos.z)*C(yaw):0
 const distance=weapon?p.pos.distanceTo(weapon.spot):Infinity
 if(forward>0&&weapon.node===club&&current===3&&story.phase==='counter'&&story.time<.82)return
 const priority=distance<1.1&&forward>distance*.65&&weapon.node.userData.kind!=='bat'||nearestItem()?.kind==='coffee'
 return collarTarget(p,npcs,yaw,blocks,canSee,priority)
}
function confront(k){
 k.count++;k.lost=false;k.search=null
 provoke(k,elapsed,()=> '야! 멱살 놔!')
 k.msg='야! 멱살 놔!';k.time=1.89
 if(k.golf)story.fight()
 witness(k);officeNoise('멱살',k)
 thud(audio,'swish',.42)
}
let roadLoad=null,roadShown=false
function loadingRoad(steps){
 roadLoad={steps,painted:false}
 $('roadLoad').hidden=false
 $('roadArea').textContent=steps?'가온로 상점가':'새봄길'
}
function leaveTower(){
 if(roadLoad||!exitClear()||!walkHome.byExit())return
 resetInput();clearRagdolls();resetChain()
 if(holding)release(p,true)
 if(p.club)takeOffClub()
 lobby.leave();securityNotice=0
 selected=selectionOrigin=speaker=null;choices=[]
 crouch=false;combo=0;notice=0;cancelCombo()
 yaw=0;pitch=.14
 route.animate(false,0,p.pos)
 clearReception()
 loadingRoad(walkHome.prepare())
}
function recordBoss(o){
 dropStaffWeapon(o)
 if(o.ceo&&o.club)o.club.visible=false
 if(!missions.clear(current,o))return
 // A KO by a flying prop or a window throw also resolves the call.
 if(o.golf)story.fight()
 if(missions.done){
  lobby.leave()
  for(const guard of guards)guard.swing=null
  mechanism('arrive')
 }else if(chat.enabled)chatPing(audio)
}
function comeHome(){
 if(!missions.done||ended||!p.hp||!(walkHome.active?walkHome.finish():route.complete))return
 ended=won=true
 resetInput()
 if(document.pointerLockElement)document.exitPointerLock()
 $('homeAddress').textContent=walkHome.active?'솔빛아파트 101동':'새봄빌라 101호'
 $('journey').textContent=(walkHome.active?'거리에서 만난 사람 '+walkHome.met+'명':'무사 귀가')+'  ·  남은 체력 '+p.hp+' HP'
 $('bossCount').textContent='전 층 미션 완료  ·  '+missions.index+' / '+missions.total
 $('homecoming').hidden=false
 $('replay').onclick=()=>location.reload()
}
function interaction(){
 if(ended)return 'retry'
 if(seated)return 'stand'
 if(story.locked||!p.hp||rise||floors.riding||floors.choosing)return ''
 if(dispute.actor)return 'escapeGrip'
 if(collar.target)return 'letGo'
 if(!walkHome.active&&current===1&&route.atDoor(p.pos))return 'frontDoor'
 if(walkHome.active)return walkHome.nearDoor()?'home':walkHome.nearPerson()?'talk':''
 if(exitClear()&&p.pos.z>entrance&&walkHome.byExit())return 'street'
 if(lockers.active)return 'exit'
 if(selected&&choices.includes(selected)&&(!selectionOrigin||p.pos.distanceTo(selectionOrigin)<=.72))return 'pick'
 if(floors.inCab&&!floors.locked)return floors.boarding?'':'lift'
 if(drinking)return ''
 if(atDispenser())return 'vend'
 if(floors.near(p.pos))return 'door'
 if(holding?.coffee&&!holding.empty&&p.hp<p.maxHP)return 'sip'
 if(holding)return 'drop'
 if(p.club)return 'putClub'
 if(grabCandidate())return 'grab'
 const tool=nearWeapon(),item=nearestItem()
 if(tool&&!selected&&(tool.node.userData.kind!=='bat'||!item||p.pos.distanceTo(tool.spot)+.33<Math.hypot(p.pos.x-item.node.position.x,p.pos.z-item.node.position.z)))return 'club'
 if(current!==1&&lockers.near(p.pos))return 'hide'
 // E picks up a cup like any other desk item. Only the next press
 // drinks it, even if the hand has not yet finished reaching.
 if(item)return 'pick'
 return ''
}
function interact(){
 if(dispute.actor){dispute.release(elapsed);return}
 if(windowFallActive())return
 if(floors.choosing||floors.riding)return
 if(ended||seated)return stand()
 if(drinking||p.roll||p.dodge||air||rise||p.swing||throwTime||!p.hp)return
 choices=nearbyItems()
 const action=interaction()
 if(action==='letGo')return collar.release()
 if(action==='grab'){
  const k=grabCandidate()
  if(!k)return
  taps.clear();cancelCombo();combo=0
  return collar.start(k)
 }
 if(action==='frontDoor')return route.unlock(p.pos,mechanism)
 if(action==='street')return leaveTower()
 if(action==='talk')return walkHome.interact()
 if(action==='home')return comeHome()
 if(action==='lift')return floors.request()
 if(action==='sip'||action==='vend')return drinkCoffee()
 if(action==='exit'||action==='hide'){
  if(lockers.toggle(p,audio,(x,z)=>!staff.some(o=>o.hp&&hypot(x-o.pos.x,z-o.pos.z)<.58))){
   crouch=false;guarded=false;combo=0;chainKick=queueHook=false
  }
 }else if(action==='door'){
  const door=floors.near(p.pos)
  if(!door.closing&&obstructingChair(door)){
   $('hit').textContent=blockedLabel;notice=1.25
  }else if(!door.toggle(p.pos,mechanism)){
   $('hit').textContent='문에서 한 걸음 물러나세요';notice=1
  }
 }else if(action==='drop')release(p,true)
 else if(action==='putClub'||action==='club')takeClub()
 else if(action==='pick')pick(p,nearestItem())
}
function stanceReady(){
 return !collar.target&&!ended&&!story.locked&&!floors.riding&&!floors.choosing&&!lockers.active&&!p.roll&&!p.dodge&&!air&&!rise&&!p.swing&&!throwTime&&p.hp&&!holding&&!drinking&&!walkHome.active
}
function seatReady(){return stanceReady()&&!p.club}
function nearbyChair(){
 if(seated||!seatReady())return null
 let best=null,range=1.18
 for(const it of items){
  if(it.kind!=='chair'||!it.block||!selectable(it)||!unoccupied(it)||it.b)continue
  const v=it.node.position,d=hypot(v.x-p.pos.x,v.z-p.pos.z)
  if(d>=range||!canSee(p.pos,v))continue
  // A nearby chair on the other side of a desk should not teleport us.
  const n=Math.ceil(d/.11)
  let clear=true
  for(let i=1;i<n;i++){
   const x=T.MathUtils.lerp(p.pos.x,v.x,i/n),z=T.MathUtils.lerp(p.pos.z,v.z,i/n)
   if(blocks.some(r=>r!==it.block&&abs(x-r[0])<r[2]+.09&&abs(z-r[1])<r[3]+.09)){clear=false;break}
  }
  if(clear){best=it;range=d}
 }
 return best
}
function crouchKey(){
 if(seated)return stand()
 if(stanceReady()){crouch=!crouch;guarded=false}
}
function sitKey(){
 if(collar.target)return
 if(ended||seated)return stand()
 if(!seatReady())return crouchKey()
 const near=nearbyChair()
 if(!near)return crouchKey()
 const chair=near.node
 seatX=chair.position.x;seatZ=chair.position.z
 seatFrom=p.pos.clone()
 exitX=seatFrom.x;exitZ=seatFrom.z
 // Align the chair and its instanced copy with the actor's seated pose.
 chair.rotation.y=0;chair.updateMatrix()
 if(near.slot)for(const mesh of near.slot.pool){mesh.setMatrixAt(near.slot.index,chair.matrix);mesh.instanceMatrix.needsUpdate=true}
 p.root.rotation.y=PI
 seated=true;seating=1;crouch=false;guarded=false;yaw=0
}
// Integrate a short acceleration, steady pan and matching deceleration.
// Incremental turn leaves any manual mouse/stick adjustment intact.
let riseTurn=0
function pan(t){
 const a=.18
 return t<a?t*t/(2*a*(1-a)):t>1-a?1-(1-t)**2/(2*a*(1-a)):(t-a/2)/(1-a)
}
function stand(){
 if(ended){location.reload();return}
 if(!seated||seating>0)return
 seated=false;rise=1
 const bearing=Math.atan2(kim.pos.x+.78-exitX,exitZ-kim.pos.z)
 riseTurn=current===3&&story.locked?Math.atan2(S(bearing-yaw),C(bearing-yaw)):0
}
let fallState=null
function windowFallActive(){return !!fallState&&!ended}
function playerFell(){return !!fallState}
function nearbyOpening(){
 let nearest=null,distance=4
 for(const w of windows){
  if(!w.broken)continue
  const {x,z}=w.anchor.position,d=hypot(p.pos.x-x,p.pos.z-z)
  if(d<=distance&&openingAt(windows,x,current)===w){
   nearest=new V(x,1.42,z);distance=d
  }
 }
 return nearest
}
function carryClear(x,z){
 return floors.valid(x,z)&&!(story.locked&&z< -2.8)&&
  !blocks.some(([a,b,w,h])=>abs(x-a)<w+.21&&abs(z-b)<h+.2)&&
  !all.some(o=>o!==p&&o!==collar.target&&o.hp&&!o.down&&hypot(x-o.pos.x,z-o.pos.z)<.48)
}
function throwPath(){
 return !ended&&!fallState&&!story.locked&&!floors.riding&&collar.latched&&!collar.releasing&&
  throwLane(p,collar.target,windows,current,yaw,blocks,npcs)
}
function canWindowThrow(){return !!throwPath()}
// Recheck the opening at separation. A closed lane or an intact pane
// uses ordinary flight and must never send a victim through the wall.
function finishGrip(k,mode){
 if(mode!=='throw')return damage(p,k,'내동댕이')
 const path=!ended&&!fallState&&!story.locked&&!floors.riding&&throwLane(p,k,windows,current,yaw,blocks,npcs)
 if(!path)return damage(p,k,'메치기')
 if(k.holding)release(k,true)
 k.windowFlight=startFall(k,current,path.slope,true)
 k.hp=0;recordBoss(k);k.record.windowGone=true;k.flight=k.swing=null
 k.floor.visible=false;k.tag.hidden=true;k.msg='';k.time=0
 freeze=max(freeze,.045);crashTime=.34
 thud(audio,'swish',1)
 $('hit').textContent='창밖으로 던지기';notice=.9
 return true
}
function beginFall(){
 resetInput()
 if(document.pointerLockElement)document.exitPointerLock()
 if(holding)release(p,true)
 if(p.club)takeOffClub()
 p.hp=0;p.swing=null;p.moving=p.sprinting=p.floor.visible=false
 fallState=startFall(p,current,0,false)
 $('hp').textContent='0 HP';$('bar').style.width='0%'
 thud(audio,'swish',.91)
}
function move(o,x,z,walking=false){
 const v=o.pos
 // Downed actors are passable. A pair sharing a landing spot must be
 // able to step apart after standing, even before full clearance returns.
 function crowded(x,z){
  return all.some(k=>{
   if(k===o||!k.hp||k.down)return false
   const after=(x-k.pos.x)**2+(z-k.pos.z)**2
   return after<.48**2&&after<=(v.x-k.pos.x)**2+(v.z-k.pos.z)**2
  })
 }
 function valid(x,z){
  if(walkHome.active)return walkHome.valid(x,z)&&!crowded(x,z)
  const sideAisle=o!==p&&current!==1&&!floors.riding&&z> -7.62&&z<7.53&&abs(x)<6.61&&
   (o.flight?.wallTravel||abs(v.x)>=5.94&&abs(x)<=abs(v.x))
  return !(o===p&&story.locked&&z< -2.8)&&(sideAisle||floors.valid(x,z))&&
 !(o!==p&&lockers.active&&hypot(x-lockers.current.x,z-lockers.current.z)<.95)&&(o===p||(current===1?z<liftZ-16.7&&z>entrance+.45:o.reinforcement||z>liftZ-12.7))&&
 !blocks.some(r=>r!==o.flight?.deskImpact?.rect&&abs(x-r[0])<r[2]+.21&&abs(z-r[1])<r[3]+.2)&&!crowded(x,z)}
 // Test short substeps, including sprint starts and lunges at low frame rates.
 const slices=max(1,Math.ceil(hypot(x,z)/.092))
 x/=slices;z/=slices
 for(let i=0;i<slices;i++){
  if(valid(v.x+x,v.z))v.x+=x
  if(valid(v.x,v.z+z))v.z+=z
  // Only a deliberate step over the outer sill can start the fall.
  // Recoil, crowd navigation, combat lunges and locked story beats stop.
  else if(walking&&o===p&&z>0&&v.z+z>=7.53&&!p.swing&&!story.locked&&
    valid(v.x,7.529)&&openingAt(windows,v.x,current)){
   beginFall();return
  }
 }
}
const dist=o=>o.pos.distanceTo(p.pos)
function forwardScore(o){
 return ((o.pos.x-p.pos.x)*S(yaw)-(o.pos.z-p.pos.z)*C(yaw))/max(.01,dist(o))
}
function strikeRank(o,fx,fz){
 const d=dist(o)
 return d-.46*((o.pos.x-p.pos.x)*fx+(o.pos.z-p.pos.z)*fz)/max(.01,d)
}
function closest(){
 // Repeated by the HUD and input handling. Reject distant actors before
 // line-of-sight checks and avoid an array allocation and sort each time.
 let best,rank=Infinity
 const fx=S(yaw),fz=-C(yaw)
 for(const o of npcs){
  if(!o.hp||o.down)continue
  const r2=o.pos.distanceToSquared(p.pos)
  if(r2>=1.38*1.38)continue
  const d=Math.sqrt(r2),forward=((o.pos.x-p.pos.x)*fx+(o.pos.z-p.pos.z)*fz)/max(.01,d)
  if(!p.club&&forward<=.1)continue
  const score=d-.46*forward
  if(score<rank&&canSee(o.pos,p.pos)){best=o;rank=score}
 }
 return best
}
function face(o,k){o.root.rotation.y=Math.atan2(k.pos.x-o.pos.x,k.pos.z-o.pos.z)}
function intent(){
 const x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+joyX
 const y=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-joyY
 return {x,y,moving:hypot(x,y)>.12}
}
const sprintKey=()=>touchRun||keys.has('ShiftLeft')||keys.has('ShiftRight')
const taps=gestures()
const clock=()=>max(last,performance.now())
let nextEvade=0,spinQueued=false
const advancing=()=>intent().y>.38
function canManeuver(){
 return !collar.target&&!p.swing?.dive&&!p.swing?.flyingSide&&!story.locked&&!ended&&p.hp&&!rise&&!seated&&!holding&&!drinking&&!throwTime&&
  !lockers.active&&!floors.riding&&!floors.choosing&&!p.roll&&!p.dodge
}
function evade(side){
 const rolling=!side
 if(!canManeuver()||elapsed<nextEvade||air&&!rolling||p.swing&&!p.swing.done&&!rolling)return
 const heading=PI-yaw
 p.root.rotation.y=heading
 const action={t:0,side,heading,duration:rolling?.76:.36,length:rolling?3.25:1.28}
 if(rolling){
  action.hits=new Set()
  action.windup=windup(p)
  p.roll=action
 }else p.dodge=action
 taps.clear()
 p.swing=null;p.recoil=air=combo=0
 cancelCombo()
 nextEvade=elapsed+(rolling?1.02:.57)
 thud(audio,'swish',.43)
}
function cancelCombo(){
 guarded=crouch=queueHook=chainKick=spinQueued=clubQueued=false
}
function advanceEvade(dt){
 const a=p.roll||p.dodge
 p.root.rotation.y=a.heading
 const dx=a.side?-a.side*C(a.heading):S(a.heading)
 const dz=a.side?a.side*S(a.heading):C(a.heading)
 const step=advanceMove(a,dt)
 if(p.roll){
  for(const k of npcs){
   if(!k.hp||k.down||k.seatBlend||k.riseAt||a.hits.has(k)||!inLane(p.pos,k.pos,dx,dz,step)||!canSee(p.pos,k.pos))continue
   // A desk, intact door or partition between the feet blocks a trip.
   const x=(p.pos.x+k.pos.x)/2,z=(p.pos.z+k.pos.z)/2
   if(blocks.some(([u,v,w,h])=>abs(x-u)<w&&abs(z-v)<h))continue
   a.hits.add(k)
   damage(p,k,'구르기')
  }
 }
 move(p,dx*step,dz*step)
 if(a.t>=1)p.roll=p.dodge=null
}
function jump(){
 if(seated)return stand()
 // Buffer a forward roll during the descent. It can only begin once
 // the landing shoulder has taken the weight, never during impact.
 if(p.swing?.dive&&p.swing.airborne){
  if(p.swing.done&&p.swing.t<.81&&advancing()&&elapsed>=nextEvade&&taps.double('landing',clock()))p.swing.rollOut=true
  return
 }
 if(!canManeuver())return
 const forward=advancing()
 if(forward&&taps.double('forward',clock())&&air&&elapsed>=nextEvade)return evade(0)
 if(!forward)taps.clear()
 if(!air){releaseMouseGuard();p.stationaryJump=!intent().moving;p.jumpedRunning=!p.stationaryJump&&sprintKey();air=.72;queueHook=false;crouch=false;combo=0}
}
function turnStrike(){
 if(!canManeuver()||p.club)return
 taps.clear()
 if(air){if(!p.swing)attack(false,true);return}
 if(p.swing){if(!p.swing.spin)spinQueued=true;return}
 attack(true,true)
}
// A return belongs to the exact opponent who made contact, even when
// another NPC steps between the player and the camera during hit stop.
let counterTarget=null,counterUntil=0
function returnReady(){
 return !!(counterTarget&&elapsed<=counterUntil&&counterTarget.hp&&!counterTarget.down&&!counterTarget.flight&&
  bareHands()&&!air&&!p.swing&&!p.down&&canManeuver()&&dist(counterTarget)<1.74&&
  npcs.includes(counterTarget)&&canSee(p.pos,counterTarget.pos)&&reachLane(p,counterTarget,blocks))
}
function strike(right){
 if(pause.active)return
 if(windowFallActive()||ended)return
 if(collar.target){
  if(collar.releasing||collar.slamming)return
  if(right||canWindowThrow())collar.throw()
  else collar.slam()
  return
 }
 if(counterTarget){
  const target=counterTarget,ready=!right&&returnReady()
  counterTarget=null
  if(ready){
   taps.clear();crouch=false;combo=0;queueHook=chainKick=spinQueued=false;finishTarget=null
   p.combatUntil=elapsed+2.2
   counterPunch(p,target)
   return
  }
 }
 if(p.swing?.dive||p.swing?.batThrow||p.swing?.hardSlap)return
 if(p.swing?.flyingSide){
  if(!right)queueHook=true
  return
 }
 if(p.club&&!air){
  taps.clear()
  return attack(right)
 }
 if(right&&!air&&canManeuver()){
  const spin=taps.double('kick',clock())
  if(spin&&p.swing?.leg&&p.swing.type!=='뒤돌려차기'&&!p.swing.done){
   // Promote the first wind-up before contact. No second damage event.
   const from=windup(p)
   p.swing=null
   attack(true,true)
   if(p.swing)p.swing.windup=from
   return
  }else if(spin&&p.swing){
   spinQueued=true;chainKick=false
   return
  }
  return attack(true,spin)
 }
 taps.clear()
 attack(right)
}
// Keep the displayed move through a short recoil so touch and mouse agree.
let kneeLock=null,kneeUntil=0
function kneeAvailable(target){
 if(!target)return false
 if(dist(target)<.75){kneeLock=target;kneeUntil=elapsed+.24;return true}
 return target===kneeLock&&dist(target)<.86&&elapsed<kneeUntil
}
function clubStyle(right){
 return nextSwing(right,guarded,p.swing?.style||(elapsed<overheadUntil?'sweep':null))
}
function swingClub(style,follow=null){
 if(p.swing){
  if(p.swing.tossNext)return
  if(p.swing.club&&p.club.userData.kind==='bat'&&!guarded&&style!=='outward')
   style=['outward','sweep','overhead','sweep'][p.swing.beat||0]
  clubQueued=style;return
 }
 const fx=S(yaw),fz=-C(yaw)
 const offset=weaponOffset(p.club)
 const pane=floors.glassAt(p.pos,fx,fz,1.88+offset,1.31,.085)
 const item=breakableAhead(items,p.pos,fx,fz,1.88+offset,canSee,.18)
 const surface=item&&(!pane||item.distance<pane.distance)?item:pane
 const forward=o=>(o.pos.x-p.pos.x)*fx+(o.pos.z-p.pos.z)*fz
 // Only the queued return may step after the opponent displaced by the
 // preceding stroke. The club head must still pass the normal hit test.
 const arc=npcs.filter(o=>o.hp&&!o.down&&dist(o)<(o===follow?2.41:2.1)+offset&&canSee(o.pos,p.pos)&&
  forward(o)>dist(o)*.15&&(!surface||forward(o)>dist(o)*.77&&dist(o)<surface.distance-.13))
 const score=o=>dist(o)-.51*forward(o)
 const target=follow&&arc.includes(follow)&&forward(follow)>0?follow:arc.sort((a,b)=>score(a)-score(b))[0]||
  groundTarget(p,{type:'골프채',club:true,style,offset,glassAim:surface},npcs,canSee,blocks,fx,fz)
 if(target)face(p,target)
 else p.root.rotation.y=PI-yaw
 crouch=false;combo=overheadUntil=0
 p.swing={type:'골프채',style,target,following:!!follow&&target===follow,glassAim:target?null:surface,t:0,duration:weaponSwing(p.club,style).duration,leg:false,side:-1,club:true,weapon:p.club,offset}
}
// Light bound items stay in the hand through impact. A second command
// can be buffered during pickup or follow-through without releasing twice.
function bookAttack(right){
 if(throwTime)return
 if(p.swing?.book){
  p.swing.nextBook=right?'throw':'hit'
  return
 }
 if(p.swing)return
 if(reachTime>0){pendingThrow=right?'throw':'hit';return}
 if(right)return throwItem()
 const fx=S(yaw),fz=-C(yaw)
 let target=null,best=Infinity
 for(const o of npcs){
  if(!o.hp||o.down||o.windowFlight||o.friendly||o.ally)continue
  const d=dist(o),near=(o.pos.x-p.pos.x)*fx+(o.pos.z-p.pos.z)*fz
  if(d>1.49||d<.16||near<d*.35||!canSee(p.pos,o.pos))continue
  if(!reachLane(p,o,blocks))continue
  const score=d-.35*near/d
  if(score<best){target=o;best=score}
 }
 if(target)face(p,target)
 else p.root.rotation.y=PI-yaw
 combo=0;cancelCombo();finishTarget=null
 p.swing={book:holding,side:-1,target,type:'책치기',leg:false,t:0,contact:.45,duration:.48}
}
function attack(kick,turnKick=false,queuedStyle=null,follow=null){
 if(p.roll||p.dodge)return
 if(drinking){finishDrink(true)}
 if(lockers.active||floors.choosing||floors.riding)return
 if(seated||ended)return stand()
 if(!p.hp||rise||throwTime||floors.riding||story.locked)return
 p.combatUntil=elapsed+2.2
 if(holding)return isBook(holding)?bookAttack(kick):throwItem()
 if(p.club&&!air&&kick&&canThrowBat(p.club)){
  if(p.swing?.club){p.swing.tossNext=true;clubQueued=false;return}
  if(!p.swing){
   combo=overheadUntil=0;cancelCombo();finishTarget=null
   return tossBat.start(current,PI-yaw,pitch)
  }
  return
 }
 if(p.club&&!air)return swingClub(queuedStyle||clubStyle(kick),follow)
 if(p.swing&&air&&!p.swing.airborne){p.swing=null;cancelCombo()}
 if(p.swing){if(kick&&!p.swing.leg){chainKick=true;queueHook=false}else if(!kick&&p.swing.type?.endsWith('훅')){chainKick=false;queueHook=true};return}
 crouch=false
 const input=intent(),running=!air&&!turnKick&&!follow&&input.moving&&sprintKey(),spin=!!air&&!kick&&(p.stationaryJump||turnKick)
 const flying=!!air&&!spin
 const heading=yaw+((running||flying&&input.moving)?Math.atan2(input.x,input.y):0)
 const fx=S(heading),fz=-C(heading)
 const finish=kick&&!turnKick&&canFinish()&&finishTarget
 const aheadOfPunch=finish&&((finish.pos.x-p.pos.x)*fx+(finish.pos.z-p.pos.z)*fz)>.48*dist(finish)
 const dive=!!aheadOfPunch
 const slap=kick&&!dive&&!running&&!air&&!turnKick&&rearTarget(p,npcs,yaw,blocks,canSee)
 if(slap){
  face(p,slap);taps.clear();cancelCombo();combo=0;finishTarget=null
  p.swing={type:'오른훅',target:slap,rear:true,hardSlap:true,side:-1,t:0,contact:.49,duration:.54}
  return
 }
 const sideKick=!p.club&&!dive&&(running&&kick||flying)
 const leap=dive||sideKick
 const momentum=running&&runUp(p,PI-heading)
 const reach=leap?3.02:spin?1.24:air?2.52:running?(kick?2.06:1.67):kick?1.5:1.24
 let windowHit=floors.glassAt(p.pos,fx,fz,reach,sideKick?1.62:air?1.49:kick?1.14:1.42,.084)
 const surface=breakableAhead(items,p.pos,fx,fz,max(reach,1.4),canSee,.155)
 if(surface&&(!windowHit||surface.distance<windowHit.distance))windowHit=surface
 const table=kick&&!air&&!turnKick?deskAhead(tables.desks,p.pos,fx,fz,1.52,canSee):null
 if(table&&(!windowHit||table.distance<windowHit.distance))windowHit=table
 const type=spin?'되돌려차기':air||sideKick?'날아차기':dive?'발차기':turnKick?'뒤돌려차기':kick?(!running&&!windowHit&&kneeAvailable(closest())?'니킥':'발차기'):combo>0?'왼훅':'오른훅'
 const leg=type.endsWith('차기')||type==='니킥'
 const range=leap?3.34:spin?1.33:air?2.58:running?(leg?2.4:2.06):leg?1.73:1.46
 const target=npcs.filter(o=>{
  if(!o.hp||o.down)return false
  const d=dist(o),ahead=(o.pos.x-p.pos.x)*fx+(o.pos.z-p.pos.z)*fz
  // Only commit to a dropkick inside a clear run-up, never through a desk.
  if(leap){
   if(dive&&o!==finish)return false
   const lateral=Math.abs((o.pos.x-p.pos.x)*fz-(o.pos.z-p.pos.z)*fx)
   if(lateral>1.02||ahead<d*.67||o.seatBlend||o.riseAt)return false
   for(let i=.2;i<d-.22;i+=.119){
    const x=p.pos.x+(o.pos.x-p.pos.x)*i/d,z=p.pos.z+(o.pos.z-p.pos.z)*i/d
    if(blocks.some(([a,b,w,h])=>abs(x-a)<w+.08&&abs(z-b)<h+.08))return false
   }
  }
  return d<range&&(!windowHit||d<windowHit.distance&&ahead>d*.77)&&
   (ahead>d*(running?.54:.1))&&canSee(o.pos,p.pos)
 }).sort((a,b)=>strikeRank(a,fx,fz)-strikeRank(b,fx,fz))[0]||
  (!leap&&!running&&!air&&!turnKick&&groundTarget(p,{type,leg,glassAim:windowHit},npcs,canSee,blocks,fx,fz))
 // A blocked lane cannot turn an unrelated opponent into a finisher.
 if(dive&&!target){finishTarget=null;return attack(kick,turnKick)}
 finishTarget=null
 const glassAim=target?null:windowHit
 if(target)face(p,target)
 else if(glassAim){
  if(glassAim.prop?.kind==='monitor'){
   const {x,z}=glassAim.prop.node.position
   glassAim.point.x=T.MathUtils.clamp(p.pos.x+fx*glassAim.distance,x-.372,x+.372)
   glassAim.point.z=z+Math.sign(p.pos.z-z)*.023
  }
  p.root.rotation.y=Math.atan2(glassAim.point.x-p.pos.x,glassAim.point.z-p.pos.z)
 }else p.root.rotation.y=PI-heading
 if(air&&!leap)air=max(air,spin?.67:.59)
 combo=0
 const rear=type==='오른훅'&&isRearOpener(p,target)
 p.swing={type,target,glassAim,momentum:dive||momentum&&!rear,airborne:!!air,flyingSide:sideKick,linked:!!follow,spin:turnKick&&!air,t:0,rear,
  contact:spin?.58:turnKick?.56:flying?.46:rear?.49:.43,
  duration:spin?.66:turnKick?.76:flying?.64:rear?.49:leg?.56:running?.42:.39,leg,running,side:type==='왼훅'?1:-1}
 if(spin||turnKick){p.swing.sweeping=true;p.swing.struck=0}
 if(flying)p.swing.fast=!!(p.jumpedRunning||sprintKey())
 if(leap){
  taps.clear();cancelCombo()
  if(dive)beginDive(p,air)
  else beginFlyingSide(p,air)
  air=0
 }
}
let selected=null,choices=[],selectionOrigin=null
function nearbyItems(){
 if(seated||rise||p.club||ended||holding||lockers.active||floors.riding||story.locked)return []
 return candidates(items,p.pos,yaw,canSee,unoccupied)
}
function nearestItem(){
 if(selected&&selectionOrigin&&selectionOrigin.distanceTo(p.pos)>.72)selected=null
 if(selected&&!choices.includes(selected))selected=null
 return selected||choices[0]
}
function alternateHere(){
 return clubNear()||!!floors.near(p.pos)||floors.inCab||current!==1&&lockers.near(p.pos)
}
// This path deliberately never dispatches through the nearby door or lift.
function quickItem(){
 if(!p.hp||ended||story.locked||seated||rise||p.swing||p.roll||p.dodge||air||drinking||
    floors.riding||floors.choosing||lockers.active||throwTime||pendingThrow)return
 if(holding)return release(p,true)
 if(p.club)return takeOffClub()
 choices=nearbyItems()
 const item=alternativeItem()
 if(item)pick(p,item)
 else if(clubNear())takeClub()
}
function alternativeItem(){
 const primary=nearestItem()
 if(!selected&&alternateHere()){
  const blocking=obstructingChair(floors.near(p.pos))
  if(blocking&&choices.includes(blocking))return blocking
  return choices.find(it=>it.kind==='chair')||primary
 }
 return primary
}
function cycleItem(){
 choices=nearbyItems()
 if(!choices.length)return
 const options=alternateHere()?[null,...choices.slice().sort((a,b)=>Number(b.kind==='chair')-Number(a.kind==='chair'))]:choices
 selected=options[(options.indexOf(alternateHere()?selected:nearestItem())+1)%options.length]
 selectionOrigin=p.pos.clone()
}
function canSee(a,b){
 if(walkHome.active)return walkHome.clear(a,b)
 if(current===1&&a.z<entrance&&b.z<entrance){
  // Only the frontage and real walls block sight, not street lane boundaries.
  return a.z> -65&&b.z> -65
 }
 if((a.z>=7.97)!==(b.z>=7.97)){
  const x=a.x+(b.x-a.x)*(7.97-a.z)/(b.z-a.z)
  if(!openingAt(windows,x,current))return false
 }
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
// The dedicated coffee button can also drink directly from the desk.
// Return a desk cup to precisely its old transform so it never blocks combat.
let drinking=null,refreshUntil=0
const reserve=coffeeReserve()
let spareCup=null,reserveHintPending=false,explainUntil=0
function drinkReserve(){
 if(!reserve.issued||drinking||ended||!p.hp||p.down||p.flight||story.locked||floors.choosing||
    floors.riding||seated||rise||lockers.active||collar.target||dispute.actor||air||p.roll||p.dodge||roadLoad)return
 if(!reserve.gain(p)||holding||throwTime||p.swing||pendingThrow){
  $('hit').textContent=!reserve.count?'비상 커피를 다 마셨습니다':!reserve.gain(p)?'체력이 80% 미만일 때 마실 수 있습니다':holding?'손에 든 물건을 먼저 놓으세요':'동작이 끝나면 마실 수 있습니다'
  notice=1.35;return
 }
 beginServing()
}
// The public side of each machine faces away from the lift. A narrow
// footprint keeps the adjacent door, locker and the lift sill usable.
function atDispenser(){
 if(holding||drinking||ended||!p.hp||p.down||p.flight||story.locked||floors.choosing||
    floors.riding||floors.inCab||seated||rise||lockers.active||collar.target||dispute.actor||
    air||p.roll||p.dodge||roadLoad||walkHome.active||throwTime||p.swing||pendingThrow)return false
 const {x,z,front}=coffeeStation(current)
 const depth=(p.pos.z-z)*front
 if(depth<=.52||depth>=1.51||abs(p.pos.x-x)>=.79)return false
 // The washroom switch shares the right edge of the office landing.
 if(current===1)return true
 if(p.pos.x>2.7)return false
 return !floors.near(p.pos)||depth<=1.27||C(yaw)>.65
}
function beginServing(machine=null){
 // Reuse a single hand prop. It is never a world pickup or a throwable,
 // even if the player cancels the drink or is knocked out mid-sip.
 if(!spareCup){
  const node=reception[0].node.clone()
  scene.add(node)
  spareCup={node,kind:'coffee',surface:node.children.slice(1,-1)}
 }
 const resume=p.club||null
 if(resume)takeOffClub()
 const cup=spareCup
 setFull(cup,true)
 cup.absent=false
 cup.node.name=machine?'자판기 커피':'비상 커피'
 cup.start=machine?machine.cup.clone():p.torso.localToWorld(new V(-.167,.168,.154))
 cup.rot=p.root.quaternion.clone()
 cup.node.position.copy(cup.start);cup.node.quaternion.copy(cup.rot)
 cup.node.visible=true;cup.owner=p
 holding=cup;selected=null;reachTime=machine?.77:.43
 guarded=false;combo=0;crouch=chainKick=queueHook=false
 drinking={cup,reserve:!machine,vending:!!machine,resume,t:0,settle:reachTime}
 thud(audio,'swish',.34)
}
function coffeeNear(){
 if(collar.target)return null
 if(p.roll||p.dodge||ended||!p.hp||story.locked||seated||rise||lockers.active||air||floors.inCab||
    floors.riding||floors.choosing||p.swing||throwTime||pendingThrow)return null
 if(holding)return holding.kind==='coffee'&&holding.full?holding:null
 // Match the E pickup prompt when two desks are in reach.
 const item=nearestItem()
 if(item?.coffee&&item.full&&!item.b&&selectable(item))return item
 // Lobby cups are above the counter surface, inside its walking footprint.
 if(current===1&&!walkHome.active&&!crossed)return reachableCup(reception,p,selectable,()=>true)
 return reachableCup(items,p,selectable,canSee)
}
function drinkCoffee(){
 if(collar.target)return
 if(drinking)return
 if(atDispenser()&&p.hp<p.maxHP)return beginServing(coffeeStation(current))
 const cup=coffeeNear()
 if(!cup||p.hp>=p.maxHP){
  if(!ended&&!floors.riding&&!floors.choosing){
   $('hit').textContent=p.hp>=p.maxHP?'체력이 가득 찼습니다':'커피가 있는 책상으로 가세요'
   notice=1.1
  }
  return
 }
 const fromDesk=!holding
 const resume=p.club||null
 if(resume)takeOffClub()
 if(fromDesk&&!pick(p,cup))return
 drinking={cup,fromDesk,resume,t:0,settle:reachTime,released:!intent().moving}
 guarded=false;combo=0;chainKick=queueHook=false
}
function finishDrink(restore){
 if(!drinking)return
 const {cup,fromDesk,resume}=drinking
 p.drinkPhase=null;drinking=null
 if(cup===spareCup){
  cup.node.visible=false;cup.owner=null
  if(holding===cup){holding=null;reachTime=0;pendingThrow=false}
 }
 if(restore&&fromDesk&&holding===cup){
  cup.node.position.copy(cup.start);cup.node.quaternion.copy(cup.rot)
  cup.owner=holding=null;reachTime=0;pendingThrow=false
 }
 if(restore&&resume&&!holding&&p.hp&&!p.club){
  // Regrip the same club without overwriting the coffee recovery cue.
  equipClub(resume,p)
  selected=null
 }
}
function advanceDrink(dt){
 if(!drinking)return
 const d=drinking
 if(!p.hp||holding!==d.cup){finishDrink(false);return}
 d.t+=dt
 if(d.t<d.settle)return
 const progress=(d.t-d.settle)/(d.fromDesk?1.29:.94)
 p.drinkPhase=min(1,progress)
 if(progress<.59)return
 const amount=d.reserve?reserve.drink(p):sip(d.cup,p)
 if(amount){
  const cup=d.cup
  cup.owner=holding=null
  cup.absent=true
  cup.node.visible=false
  if(cup.shadow)cup.shadow.visible=false
  reachTime=0;pendingThrow=false
  swallow(audio)
  refreshUntil=elapsed+1.52
  $('healed').textContent=(d.reserve?'비상 커피':d.vending?'자판기 커피':'커피')+'  +'+amount+' HP'
 }
 finishDrink(true)
}
function coffeeUI(touch,action){
 const bag=$('reserveCoffee')
 const shown=reserve.issued&&!ended&&p.hp>0&&!floors.riding&&!floors.choosing&&!seated&&!lockers.active&&!roadLoad
 hide(bag,!shown)
 if(shown){
  if(reserveHintPending){reserveHintPending=false;explainUntil=elapsed+4.6}
  const using=!!drinking?.reserve
  const state=using?'sip':!reserve.count?'empty':reserve.gain(p)?'ready':'full'
  if(bag.dataset.state!==state)bag.dataset.state=state
  hudText($('reserveCount'),'×'+reserve.count)
  hudText($('reserveText'),using?'마시는 중':'비상 커피')
  if(using)bag.style.setProperty?.('--sip',Math.min(1,drinking.t/(drinking.settle+.94*.59)))
 }
 lobbyNotice(shown,touch)

 if(drinking){
  $('sipValue').textContent='마시는 중'
  $('sipHint').textContent='커피'
  $('drink').disabled=true
 }else $('drink').disabled=false
 const vending=action==='vend'
 // The desk uses two presses. At the lift, show the single-step dispenser
 // binding in the field guide as well as on the actual action button.
 const machine=coffeeStation(current)
 const inHall=vending||drinking?.vending||!holding&&abs(p.pos.x)<3&&abs(p.pos.z-machine.z)<5.4
 hudText($('coffeeSource'),inHall?'자판기 커피':'책상 커피')
 hudText($('coffeeKeys'),inHall?'E':'E → E')
 hudText($('coffeeTouch'),inHall?'자판기 · 커피 마시기':'커피 집기 → 마시기')
 floors.vending.update(vending,drinking?.vending,p.hp<p.maxHP)
 const cup=!vending&&!drinking&&p.hp<p.maxHP?coffeeNear():null
 const button=$('drink')
 button.hidden=drinking?!!drinking.reserve:!cup&&!vending
 if(vending){
  const gain=min(serving,p.maxHP-p.hp)
  button.disabled=!gain
  hudText($('sipHint'),touch?'커피 마시기':'자판기 커피')
  hudText($('sipValue'),gain?'+'+gain+' HP':'체력 가득')
 }
 const pickup=cup&&action==='pick'&&nearestItem()===cup
 hide($('sipKey'),!pickup&&action!=='sip'&&!vending)
 hudText($('sipKey'),pickup?'E → E':'E')
 if(cup&&!button.hidden){
  const gain=min(serving,p.maxHP-p.hp)
  $('sipHint').textContent=touch?'커피':'커피 마시기'
  $('sipValue').textContent='+'+gain+' HP'
 }
 const healed=elapsed<refreshUntil&&p.hp&&!floors.choosing&&!drinking
 $('healed').hidden=!healed
 if(healed&&vending)button.hidden=true
 if(drinking)$('tip').textContent='커피 마시는 중'
}
function throwItem(){
 if(reachTime>0){pendingThrow=true;return}
 throwTime=.54
}
function officeNoise(type,victim,prop){
 if(current!==1&&current!==7&&!story.locked&&!floors.riding&&!lockers.active)remarkFrom(reactions.noise(staff,p,elapsed,canSee,type,victim,prop))
}
function smash(it,point,velocity,source=p){
 if(!it||it.broken||it.owner||!['monitor','pot','laptop','chair'].includes(it.kind))return false
 if(!propFX.breakProp(it,point,velocity,audio))return false
 if(source===p&&it.kind==='monitor'&&!story.locked)remarkFrom(reactions.broken(it,staff,elapsed))
 officeNoise()
 if(it.mount&&it.kind==='pot'){retrieve(it.mount);it.mount=null}
 if(it.kind==='pot'||it.absent){retrieve(it.b);it.b=null}
 it.live=false
 if(p.pos.distanceTo(point)<5&&!it.debris){
  freeze=max(freeze,.039)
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
 for(const k of npcs){
  const x=k.pos.x-p.pos.x,z=k.pos.z-p.pos.z,d=x*dx+z*dz
  if(!k.hp||k.down>0||d<.36||d>distance||abs(x*dz-z*dx)>.305+d*.072||!canSee(k.pos,p.pos))continue
  distance=d;target=k.pos.clone().setY(1.25)
 }
 // Lower the aim for a bare tabletop. Existing actor, pane and screen
 // targets retain priority at ordinary throwing angles.
 if(pitch>.23||!target&&pitch>.08){
  const table=deskAhead(tables.desks,p.pos,dx,dz,min(distance,5.4),canSee)
  if(table&&table.distance>.55){
   table.point.x+=dx*.28;table.point.z+=dz*.28
   return table.point
  }
 }
 return pitch<.51&&pitch>-.29?target:null
}
let coffeeAlertUntil=0
function release(o,drop=false){
 if(o===p&&drinking)finishDrink(false)
 const it=o===p?holding:o.holding
 if(!it)return
 const angle=o===p?PI-yaw:o.root.rotation.y
 it.owner=null
 if(o===p){
  if(p.swing?.book)p.swing=null
  holding=null;reachTime=0;pendingThrow=false;if(drop)throwTime=0
 }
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
 if(it.kind==='coffee')setFull(it,false)
 it.live=true;it.debris=false;it.contacts=[];it.thrower=o;it.dropped=drop;it.elapsed=0
 it.velocity=impulse;it.b=toss(it.node,impulse,it);it.impactPlayed=false
 if(o===p&&furniture(it))furnitureShot.release(it,elapsed)
 if(!drop){
  if(o!==p&&it.kind==='coffee'){
   hide($('cupWarning'),false)
   coffeeAlertUntil=elapsed+1.1
  }
  thud(audio,'swish',it.bulky?.95:.58)
  officeNoise('던지기',null,it)
 }
}
function approachItem(o,it,t,dt){
 if(!it||it.kind==='meal'||t<=.56)return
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
function updateItems(dt,moreSteps){
 tables.update(dt,audio)
 propFX.update(dt)
 if(holding){
  attach(p,holding)
  reachTime=max(0,reachTime-dt)
  if(!reachTime&&pendingThrow){
   const cmd=pendingThrow;pendingThrow=false
   if(cmd==='hit'&&isBook(holding))bookAttack(false)
   else throwTime=.54
  }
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
     it.live=false;smash(it,hit.point,loc,it.thrower)
    }
   }
   for(const c of it.contacts){
    if(!it.live)break
    const {panel,prop,station,point,speed}=c
    const impact=tables.thrown(it,c)
    // The collapsing stand will spill this display. It breaks on
    // landing, rather than hanging in the air with a damaged LCD.
    if(prop&&speed>2.15&&!it.dropped&&!(impact&&furniture(it)&&prop.kind==='monitor'))smash(prop,point,loc,it.thrower)
    if(impact){
     if(furniture(it))impact.tool=it.kind
     breakDesk(impact)
    }
    if(panel&&!panel.broken&&!panel.recessed&&speed>2.85&&!it.dropped)
     hitPane({pane:panel,point,dx:loc.x/span,dz:loc.z/span},min(1.52,speed/(it.bulky?3.4:5.5)))
    if(speed>2.03&&!it.dropped)smash(it,point,loc,it.thrower)
    if(!it.impactPlayed&&speed>2.18){
     thud(audio,it.kind==='chair'?'metal':'wood',min(.86,speed*.09));it.impactPlayed=true
     if(!it.dropped&&it.bulky&&speed>3.2&&it.thrower===p){
      const feel=strikeFeedback(audio,'던지기',{bulky:true,projectile:furniture(it)?it.kind:null})
      if(furniture(it)){furnitureShot.contact(it,null,elapsed);hitCue(p,null,feel,false)}
      freeze=max(freeze,feel.stop*.73)
     }
    }
    if(speed>2.85||panel||prop||station)it.live=false
   }
   it.contacts.length=0
   if(!it.b)continue
   if(it.live&&!it.dropped&&!it.debris){
    for(const k of it.thrower===p?npcs:[p]){
     if(!k.hp||k.down>0||k===p&&(lockers.active||floors.riding)||!bodyContact(pos,to,k.pos,it.bulky)||!canSee(k.pos,to))continue
     // Break at the swept contact, not at the previous physics step.
     // Keep the damage cue visible through the first burst of fragments.
     if(furniture(it)){
      pos.copy(to);it.node.quaternion.copy(it.b.quaternion)
      furnitureShot.contact(it,k,elapsed)
      smash(it,to,loc,it.thrower)
     }
     damage(it.thrower,k,'던지기',it)
     it.live=false;v.scale(-.17,v)
     if(!furniture(it))smash(it,to,loc,it.thrower)
     break
    }
   }
   if(it.elapsed>2.9||to.y<.11||v.lengthSquared()<.6)it.live=false
  }
  if(!it.b)continue
  if(to.y< -24){
   retrieve(it.b);it.b=null;it.node.visible=false
   if(it.shadow)it.shadow.visible=false
   continue
  }
  pos.copy(to);it.node.quaternion.copy(it.b.quaternion)
  if(it.shadow){
   it.shadow.visible=to.y<1.45
   it.shadow.position.set(pos.x,.009,pos.z)
  }
 }
 if(moreSteps)return
 choices=nearbyItems()
 nearestItem()
 hide($('next'),choices.length<(alternateHere()?1:2))
}

// Count confirmed contacts, never button presses. The camera is not involved.
let lastPulse=-1
const pulseToggle=$('pulseToggle')
if(pulseToggle&&touchGPU&&typeof globalThis.navigator?.vibrate==='function'){
 pulseToggle.hidden=false
 pulseToggle.onclick=()=>{
  const enabled=pulseToggle.getAttribute('aria-pressed')!=='true'
  pulseToggle.setAttribute('aria-pressed',String(enabled))
  pulseToggle.textContent=enabled?'진동 켜짐':'진동 꺼짐'
 }
}
let chainCount=0,chainUntil=0,hitAnimation,finishTarget,finishUntil=0
function canFinish(){
 if(!finishTarget?.hp||finishTarget.down||finishTarget.seatBlend||elapsed>=finishUntil||p.club||holding)return false
 return dist(finishTarget)<3.14&&canSee(p.pos,finishTarget.pos)
}
function resetChain(){
 chainCount=chainUntil=finishUntil=0;finishTarget=null
 $('streak').hidden=true
}
function hitCue(o,k,feel,blocked){
 const label=$('hit'), counter=$('streak')
 battle.contact(o,k,elapsed)
 if(!blocked&&feel.weight>=.5){
  if(!reduceMotion.matches&&touchGPU&&pulseToggle&&!pulseToggle.hidden&&elapsed-lastPulse>.13&&
     pulseToggle.getAttribute?.('aria-pressed')==='true'&&(k===p||o===p)){
   lastPulse=elapsed
   globalThis.navigator?.vibrate?.(feel.weight>=.9?[29,22,16]:feel.weight>.66?25:15)
  }
  const side=feel.kind==='club'||feel.kind==='bat'||feel.kind==='mop'?(o.swing?.style==='outward'?-1:1):feel.kind==='spin'?-.72:feel.kind==='over'?-.68:feel.kind==='upper'?.3:feel.kind==='cross'?.58:0
  score.dip()
  motionCue.impact(feel.weight,side||(feel.kind==='hook'?-.34:0))
 }
 if(k===p&&!blocked)resetChain()
 if(o===p&&k&&!blocked){
  chainCount=elapsed<chainUntil?chainCount+1:1
  chainUntil=elapsed+1.33
  if(chainCount>1){
   counter.textContent=chainCount+' 연속 타격'
   battle.count(chainCount)
   counter.hidden=false
  }
 }
 label.dataset.kind=blocked?'guard':k===p?'received':feel.kind
 if(!reduceMotion.matches){
  hitAnimation?.cancel()
  hitAnimation=label.animate?.([{scale:String(1.03+.22*feel.weight),opacity:.83},{scale:'1',opacity:1}],{duration:158,easing:'ease-out'})
 }
}
const weaponPoint=new V()
function clubContact(k,x,y,z){
 damage(p,k,'골프채',null,null,weaponPoint.set(x,y,z))
}
// One comeback per run, independent of the office floor. Window falls
// remain terminal. Use a reversible pose instead of creating a corpse.
let comebackUsed=false,knockedAt=null,protectedUntil=0
function faint(){
 comebackUsed=true
 knockedAt=elapsed
 chat.stop();clearControls(true);cancelCombo()
 if(dispute.actor)dispute.release(elapsed)
 if(holding)release(p,true)
 if(seated||rise||seating)p.pos.set(exitX,0,exitZ)
 seated=p.moving=p.sprinting=false
 seating=rise=air=combo=throwTime=p.hit=p.recoil=0
 p.roll=p.dodge=p.flight=null
 p.down=1.65;p.tumble='hook'
 $('secondWind').hidden=false
 $('secondWind').dataset.stage='out'
}
function recovery(){
 if(knockedAt===null){
  if(protectedUntil&&elapsed>=protectedUntil){
   protectedUntil=0
   $('secondWind').hidden=true
  }
  return
 }
 const t=elapsed-knockedAt
 // Hold the low part of the knockdown before bracing and rising.
 p.down=1.65-min(t,.72)-max(0,t-2)
 if(t>=2&&$('secondWind').dataset.stage==='out'){
  $('secondWind').dataset.stage='rise'
  mechanism('stop')
 }
 if(p.down>0)return
 p.down=p.fall=0;p.tumble=null
 knockedAt=null
 p.hp=Math.ceil(p.maxHP/2)
 protectedUntil=elapsed+2.5
 $('secondWind').dataset.stage='safe'
 clearControls(true)
}
function guardActive(){
 return guarded&&!p.sprinting&&!p.swing&&!holding&&!story.waiting&&!air&&!seated&&!rise&&!p.down&&!p.roll&&!p.dodge
}
function damage(o,k,type,prop=null,follow=null,sample=null){
 if(!k.hp||k===p&&(elapsed<protectedUntil||lockers.active||floors.riding||evading(p,type)))return
 if(collar.target&&(k===p||k===collar.target))collar.release()
 const projectile=o===p&&type==='던지기'&&furniture(prop)?prop.kind:null
 const cast=o===p&&!prop&&(type==='메치기'||type==='내동댕이')
 const punish=!follow&&o===p&&!prop&&!k.swing&&elapsed<k.openUntil&&(type.endsWith('훅')||type.endsWith('차기')||type==='니킥')
 const hardSlap=o===p&&!prop&&o.swing?.hardSlap&&type==='오른훅'
 const counter=!!(!prop&&o.swing?.counter&&o.swing.target===k)
 const defended=k.boss&&k.boss!=='ridge'?bossDefense(k,o,type,elapsed,!!(o!==p||hardSlap||punish||follow||prop||counter)):
  !counter&&!hardSlap&&!punish&&k!==p&&k.block>.68&&!k.swing&&!k.holding&&type.endsWith('훅')&&k.count>0
 const punch=o===p&&!prop&&type.endsWith('훅')?punchStyle(o.swing):''
 const blocked=defended||k===p&&guardActive()
 const swing=type==='골프채'?weaponSwing(o.swing.weapon,o.swing.style):null
 const rear=o===p&&o.swing?.rear&&type==='오른훅'
 const rearBook=type==='책치기'&&isRearOpener(o,k)
 const opener=o===p&&!prop&&o.swing?.flyingSide&&type==='날아차기'
 const dive=o===p&&o.swing?.dive&&(type==='발차기'||type==='날아차기')&&!prop
 const perfect=blocked&&k===p&&!prop&&o.swing&&isPerfect(elapsed,guardStart)
 if(k===p)counterTarget=null
 if(perfect){
  guardStart=-Infinity
  if(bareHands()){counterTarget=o;counterUntil=elapsed+returnTime}
  o.sequence=null;o.cd=max(o.cd,1.24);o.openUntil=elapsed+1.12
 }
 let amount=perfect?0:blocked?1:hardSlap?38:dive?40:prop?.bulky?(o===p?30:13):o===p?({'책치기':23,'메치기':30,'내동댕이':28,'구르기':10,'뒤돌려차기':30,'오른훅':16,'왼훅':19,'골프채':swing?.damage,'니킥':22,'발차기':24,'날아차기':32,'되돌려차기':34,'던지기':18})[type]+(o.swing?.running&&!prop?4:0):o.swing?.power??(o.security?(o.boss?10:7):o.join?4:5+(o.i%5))
 if(counter&&o===p&&!blocked){amount=32;k.openUntil=0}
 else if(punish){amount+=9;k.openUntil=0}
 if(follow&&!blocked)amount=followDamage(amount,follow.grounded)
 if(follow)k.followAt=elapsed
 if(o===p&&!prop&&type.endsWith('훅')&&!blocked&&!follow&&!rear&&!o.swing?.momentum){
  finishTarget=k;finishUntil=elapsed+.92
 }
 k.hp=max(0,k.hp-amount)
 if(!follow){k.hit=blocked?.12:.34;k.react=type;k.guardedHit=!!blocked}
 k.count++
 if((rear||rearBook)&&!follow){k.react='뒤통수';k.guardedHit=false}
 if(k.routine)k.routine.root.visible=false
 if(k!==p)k.time=2.3
 if(k!==p){
  if(k.seatBlend&&!k.riseAt)k.riseAt=rear?1.32:1.07
  if(k.golf)story.fight()
  if(!k.security)provoke(k,elapsed,insult)
  if(o===p){
   witness(k)
   if(!k.boss&&current>1&&current!==3&&current!==7&&!staff.some(a=>a.join&&a.hp&&!a.lost))rally(staff,k,elapsed)
  }
 }
 const sweep=o===p&&!prop&&o.swing?.sweeping&&o.swing.type===type
 const rush=!follow&&o===p&&!blocked&&!k.seatBlend&&!prop&&o.swing?.momentum&&o.swing.type===type?
  (dive?'dropkick':type.endsWith('훅')?'sprintPunch':null):null
 const a=prop?Math.atan2(prop.velocity.x,prop.velocity.z):sweep?kickDirection(o,k,o.swing):o.root.rotation.y+(swing?.deflection||0)
 if(sweep)o.swing.struck++
 if(o===p&&current!==1&&current!==7&&!blocked&&(rush||cast||sweep||type==='날아차기'||swing||prop?.bulky))
  scatterWitnesses(staff,p,k,elapsed,canSee)
 if(k.flee)k.flee=null
 if(k.sprinter&&!follow){k.runUp=null;k.followKick=0}
 if(k.boss&&!k.golf&&!follow&&!blocked){k.sequence=null;k.feintEnd=0}
 const heavy=rush||cast||type==='낚시가방'||type==='골프채'||type.endsWith('차기')||type==='니킥'||prop?.bulky
 if(!follow)k.pushAngle=a
 k.lost=false;k.search=null
 // Honour a return already buffered at contact. A single full stroke
 // can instead send a standing opponent all the way into the scenery.
 const tool=swing&&o.swing.weapon?.userData.kind
 const drive=o===p&&!blocked&&!k.seatBlend&&swing&&tool!=='umbrella'&&
   !(clubQueued&&k.hp&&o.swing.style==='sweep'&&k.hp>k.maxHP*.5)
 const fall=follow||opener&&k.hp?null:hardSlap&&!k.seatBlend?'hook':rush==='sprintPunch'?'rush':drive?(o.swing.style==='overhead'?'fold':'sweep'):o===p&&!blocked&&(cast?(type==='메치기'?'cast':'slam'):dive?'dive':sweep&&!k.seatBlend?'spin':knockdown(k,type,projectile||o.swing?.style,prop?.bulky,elapsed))
 if(o===p&&!follow)k.hookUntil=!blocked&&type==='오른훅'?elapsed+1.19:0
 const kinetic=!follow&&k!==p&&!k.seatBlend&&!blocked
 if(kinetic){
  if(k.holding)release(k,true)
  if(o===p&&(!prop||projectile))catchImpact(k,a,type,rush||projectile||punch||o.swing?.style,elapsed)
  else k.root.rotation.y=a+PI
  k.swing=null;k.cd=max(k.cd,heavy?.53:.32);k.nextThrow=max(k.nextThrow||0,elapsed+.38)
  if(fall){
   dropStaffWeapon(k)
   k.impactSide=swing?.deflection<0?-1:1
   k.down=1.65;k.tumble=fall;k.block=0;k.cd=1.96;k.recoil=0
  }
  const flight=launch(k,type,a,!!prop?.bulky)
  if(drive)swingImpulse(flight,tool,o.swing.style)
  else if(swing){
   flight.range=fall==='fold'?.54:fall==='sweep'?1.95:.48
   const kind=o.swing.weapon?.userData.kind
   if(kind==='umbrella')flight.range*=.68
   else if(kind==='mop')flight.range*=1.08
   flight.duration=fall==='fold'?.3:fall==='sweep'?.445:.248
  }
  if(fall==='launch'){flight.range*=.73;flight.duration=.453}
  if(sweep){
   flight.range+=o.swing.airborne?.61:.22
   flight.duration+=.062
   k.spinSide=Math.sign(S(a-o.root.rotation.y))||1
  }
  if(projectile)propImpulse(flight,projectile)
  if(prop?.kind==='laptop')flight.range+=.28
  if(hardSlap){flight.range=1.31;flight.duration=.35}
  else if(opener&&k.hp){
   // Catch the blow on the back foot. The front foot can still plant
   // for a punch before the opponent gets across the aisle.
   flight.range=.282;flight.duration=.239;flight.kick=false
   k.cd=max(k.cd,.69)
  }else if(rush)rushImpulse(flight,rush)
  else if(dive){flight.range=3.73;flight.duration=.62}
  else if(o.swing?.running&&!prop)flight.range+=.38
  if(o===p&&!prop&&!rush&&!o.swing?.linked&&type.endsWith('훅')&&!walkHome.active){
   const edge=deskAhead(tables.desks,k.pos,flight.x,flight.z,1.98,canSee)
   staggerToDesk(flight,edge)
  }
  if((flight.kick||flight.tool||type==='메치기')&&!walkHome.active&&current!==1)allowWallTravel(flight,k.pos)
  // A finishing kick keeps its sweep until the wall, pane or floor.
  // Other knockouts can hand off to the joints during initial recoil.
  if(!k.hp&&!flight.kick&&!flight.tool&&!flight.cast&&!dive&&!flight.stagger){
   flight.carry=fall==='fold'?.41:Math.min(2.63,.78+flight.range*.78)
   flight.range*=.37;flight.duration=fall?.183:.148
  }
 }else if(!follow)k.recoil=k.seatBlend?0:heavy?.33:.135
 if(blocked&&!follow)guardContact(k,o,type,perfect)
 else k.guardImpact=0
 if(!blocked&&k===p&&holding&&heavy)release(p,true)
 // The cloth releases now. The floor, desk or window owns the heavy
 // stop and camera impulse later. Award the action only once.
 if(cast)thud(audio,'swish',type==='메치기'?.82:.61)
 const feel=follow?strikeFeedback(audio,type,{blocked,graze:true}):cast?{kind:'throw',weight:.18,stop:0}:strikeFeedback(audio,rear?'뒤통수':type==='낚시가방'?'의자':type,{blocked,dive,rush,tool,drive,projectile,running:o.swing?.running&&!prop,finisher:fall==='hook'||sweep||!k.hp,bulky:prop?.bulky,hardSlap,style:punch||o.swing?.style,received:k===p})
 freeze=max(freeze,sweep&&o.swing.struck>1?.026:feel.stop)
 if(!cast&&!reduceMotion.matches&&(o===p||k===p))
  contacts.strike(o,k,feel,prop,sample,k===p)
 hitCue(o,k,feel,blocked)
 $('hit').textContent=(k===p?'피격':dive?'드롭킥':type==='메치기'?'앞으로 던지기':punch||(o.swing?.running&&!prop?'러닝 '+type:type))+'  −'+amount;notice=.53
 if(sweep&&o.swing.struck>1){
  $('hit').textContent=(o.swing.airborne?'점프 회전킥':'뒤돌려차기')+' · '+o.swing.struck+'명 적중'
  notice=.94
 }
 if(rear)$('hit').textContent=(hardSlap?'뒤통수 강타':'뒤통수 후려치기')+'  −'+amount
 if(type==='책치기')$('hit').textContent=(o.swing.book.label==='책'?'책':o.swing.book.label)+' 후려치기  −'+amount
 if(prop?.kind==='baseball'||prop?.kind==='bat'||prop?.kind==='timber')$('hit').textContent=prop.label+' 적중  −'+amount
 if(perfect){
  $('hit').textContent=counterTarget?'정확한 가드  ·  '+(touchGPU?'반격 버튼':'좌클릭 반격'):'정확한 가드'
  notice=returnTime
 }
 else if(blocked)$('hit').textContent=defended?'상대 가드  −1':'가드  −1'
 else if(counter){$('hit').textContent=(k===p?'상대 반격':'카운터펀치')+'  −'+amount;notice=.87}
 else if(punish){$('hit').textContent='반격  −'+amount;notice=.8}
 if(opener&&!blocked)$('hit').textContent='한 발 날아차기  −'+amount
 if(rush==='sprintPunch')$('hit').textContent='러닝 스트레이트  −'+amount
 if(projectile)$('hit').textContent=prop.label+' 적중  −'+amount
 if(swing&&!blocked){
  $('hit').textContent=swing.label+'  −'+amount
 }
 if(follow&&!blocked)$('hit').textContent=(follow.grounded?'다운 추가타':'스친 타격')+'  −'+amount
 if(o===p&&!blocked)officeNoise(type,k,swing?o.swing.weapon:prop)
 if(k.security||k.unarmedGuard)k.msg='뒤로 물러나세요!'
 if(k===p&&!blocked){$('damage').style.opacity=1;setTimeout(()=>$('damage').style.opacity=0,135)}
 if(!k.hp){
  recordBoss(k)
  k.swing=null
  if(k!==p){
   k.moving=false;k.stride=k.time=k.poseLag=0
   k.flee=k.witness=null
  }
  if(k===p&&!comebackUsed)faint()
  // A final hit can arrive during an earlier knockback. Its existing
  // flight hands over to the ragdoll exactly once, on landing.
  else if(!kinetic&&!k.flight)collapse(k,a)
 }
}
const basePose=createPose({p,dist,state:()=>({seated,seating,rise,crouch,air,guarded,elapsed,look,tilt,seatX,holding,reachTime,throwTime})})
function pose(o,dt){
 basePose(o,dt)
 if(o===p&&o.swing?.link&&o.swing.t<.22){
  const w=1-T.MathUtils.smoothstep(o.swing.t,0,.22),link=o.swing.link
  for(const [joint,q] of link.rotations)joint.quaternion.slerp(q,w)
  for(const [pos,from] of link.shoulders)pos.lerp(from,w)
  o.body.position.lerp(link.hip,w)
 }
 if(o.role==='clean')cleanerPose(o,elapsed,dt)
 if(o.routine){
  if(o===collar.target)o.routine.root.visible=false
  else washroomPose(o,elapsed)
 }
 if(o!==p){reactions.pose(o,elapsed);frightenedPose(o,elapsed)}
 if(o.tumble&&o.down){
  tumblePose(o)
  for(const limb of o.limbs)limb.curl?.()
 }
 if(o===p&&o.swing?.dive)divePose(o)
 else if(o===p){
  agilityPose(o)
  if(o.swing?.hardSlap)rearPose(o)
  else if(o.swing?.book)bookStrikePose(o)
  else if(o.swing)groundStrike(o)
 }
 if(o.street)walkHome.pose(o)
 if(o!==p){impactPose(o,elapsed);followPose(o,elapsed);fitWallPose(o)}
 if(o.caseRig)casePose(o)
 if(o===p&&!holding&&!throwTime)tossBat.recover(o)
}
function directLane(a,b){
 const n=Math.ceil(a.distanceTo(b)/.23)
 for(let i=1;i<=n;i++)if(!flankFree(T.MathUtils.lerp(a.x,b.x,i/n),T.MathUtils.lerp(a.z,b.z,i/n)))return false
 return true
}
function navigate(o,target,dt,speed,flank=false){
 const d=o.pos.distanceTo(target)
 if(d<.19)return
 const a=walkHome.active||flank&&directLane(o.pos,target)?Math.atan2(target.x-o.pos.x,target.z-o.pos.z):pursue(o.pos,target,elapsed)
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
 if(p.swing?.hardSlap&&p.swing.target===o&&!p.swing.done&&!o.swing&&!o.flight&&!o.down){o.moving=false;return}
 if(o.golf&&!o.count){
  if(!story.waiting)o.moving=false
  return
 }
 o.moving=false
 // Give each call a clear one-on-one opening. Other staff can still
 // react to a hit, a broken workstation or a separate scuffle.
 if(o.boss&&!o.count&&missions.current?.floor===current&&!floors.inCab&&
    !floors.riding&&!lockers.active&&p.hp&&dist(o)<6.2&&canSee(o.pos,p.pos)){
  o.count=1;o.lost=false;o.flee=o.witness=null
  o.msg=o.line;o.time=1.7;o.quietUntil=elapsed+.55
  o.nextThrow=Infinity
 }
 if(o.director&&!o.count)return
 const alerted=story.phase==='brawl'&&missions.current?.floor===current&&staff.some(b=>b.boss&&b.count)
 if((o.sprinter||o.staffWeapon&&o.club)&&!o.count&&
    (alerted||o.sprinter==='mz'&&story.phase==='brawl'&&missions.current?.floor===current&&p.pos.z> -18.9)&&!floors.riding&&!floors.inCab&&
    !lockers.active&&p.hp&&p.pos.z< -7.7&&
    dist(o)<(o.sprinter?4.8:2.75)&&canSee(o.pos,p.pos)){
  o.join=true;o.count=1;o.lost=false;o.witness=o.flee=null
  o.quietUntil=elapsed+(o.staffWeapon?.76:.35);o.time=1.3
  o.msg=o.staffWeapon?'거기 서!':o.line
  o.record.incidentActive=true
 }
 if(walkHome.active&&!o.count){
  if(Math.abs(p.pos.z-o.pos.z)<15)walkHome.idle(o,dt,move)
  return
 }
 if(o.role==='clean'){
  const d=dist(o)
  const visible=p.hp&&!crossed&&!floors.riding&&!floors.inCab&&!lockers.active&&d<5.4&&canSee(o.pos,p.pos)
  if(visible){
   const target=Math.atan2(p.pos.x-o.pos.x,p.pos.z-o.pos.z)-o.root.rotation.y
   o.root.rotation.y+=Math.atan2(S(target),C(target))*(1-Math.exp(-dt*6))
   if(scold(o,p,elapsed,holding,air,crouch))remarkFrom(o)
  }else o.pending=null
  return
 }
 if(o.role&&!o.count){
  if(o.startled>elapsed){
   if(!o.seatBlend)face(o,p)
   if(o.holding&&!o.reachTime&&!o.throwTime){
    if(inLadies()&&canSee(o.pos,p.pos))o.throwTime=.54
    else release(o,true)
   }
  }else if(o.holding)release(o,true)
  else if(o.role==='lip'||o.role==='powder'){
   const a=o.root.rotation.y
   o.root.rotation.y-=Math.atan2(S(a),C(a))*(1-Math.exp(-dt*5.5))
  }
  return
 }
 if(withdraw(o,p,elapsed,dt,move)||reactions.react(o,elapsed,dt,move))return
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
   // A quiet approach from behind should not spin an idle colleague
   // around before the rear-strike prompt has a chance to appear.
   if(!o.client&&(p.pos.x-o.pos.x)*S(o.root.rotation.y)+(p.pos.z-o.pos.z)*C(o.root.rotation.y)<-.3*d)return
   speak(o)
   const delta=Math.atan2(p.pos.x-o.pos.x,p.pos.z-o.pos.z)-o.root.rotation.y
   o.root.rotation.y+=Math.atan2(S(delta),C(delta))*(1-Math.exp(-8*dt))
   if(o.client){
    face(o,p)
    if(d>1.56&&o.i===1&&p.pos.z<liftZ-17.6)navigate(o,p.pos,dt,1.12)
    return
   }
  }else if(seated){
   const facing=[0,0,.7,-.94,1.31,1.25,-1.18,-2.31][o.i]??0
   o.root.rotation.y=facing+.14*S(elapsed*.59+o.i)
  }
  if(!seated&&!o.client&&d>1.6){
   const delta=o.home+(o.home===-19.04?.22:o.i===5?.18:.77)*S(elapsed*.7+o.i)-o.pos.z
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
 if(o.street==='courier'&&sight&&d<7&&!o.holding&&!o.throwTime&&!o.mealThrown&&elapsed>=o.nextThrow){
  const node=group(scene)
  o.torso.localToWorld(node.position.set(0,.55,-.31))
  mesh(node,0xfff5da,0,0,0,.25,.104,.184)
  mesh(node,0xc73623,0,.062,0,.26,.024,.19)
  mesh(node,0xffb632,0,.08,0,.13,.015,.096)
  const food={kind:'meal',label:'떡볶이 도시락',node}
  items.push(food)
  if(pick(o,food)){o.mealThrown=true;o.msg='아, 몰라! 떡볶이나 받아라!';o.time=2.4}
 }
 if(o.holding||o.throwTime){
  if(!o.throwTime){
    if(o.reachTime>.28&&o.holding.kind!=='meal'){
    const a=o.holding.start.clone().sub(o.pos)
    o.root.rotation.y=Math.atan2(a.x,a.z)
   }else face(o,p)
   if(!o.reachTime){
    if(sight&&d<9.1){
     if(current>=2&&current<=6&&!o.role&&!tactics.windup(o,elapsed))return
     o.throwTime=.54;o.nextThrow=elapsed+5.2
     if(o.holding.kind!=='meal')o.msg=o.waveCoffee==='carrying'?'박 대리 미친 거 아니에요?!':staffShout(o,true)
     o.time=2.3
     if(o.waveCoffee==='carrying'){o.waveCoffee='done';remarkFrom(o)}
    }else if(d>1.05)navigate(o,p.pos,dt,2.96)
    else release(o,true)
   }
  }
  return
 }
 if(o.sprinter)return rush(o,p,elapsed,dt,sight,move,face,navigate)
 if(o.staffWeapon&&o.club)return swingAtPlayer(o,p,dt,elapsed,d,sight,npcs,face,move,navigate,flanks.target(o,p,flankFree))
 if(o.boss)return duel(o,p,dt,elapsed,d,sight,npcs,face,move,navigate)
 if(o.fetchItem&&o.waveCoffee!=='seek'&&tactics.fetch(o,p,elapsed,dt,canSee,unoccupied,navigate,pick))return
 // A leaping attacker needs a clear take-off lane and a short warning.
 if(o.waveCoffee!=='seek'&&sight&&d<2.84&&!npcs.some(k=>k!==o&&k.swing?.target===p&&k.swing.t<.55)&&
    !blocks.some(([x,z,w,h])=>abs((p.pos.x+o.pos.x)*.5-x)<w+.16&&abs((p.pos.z+o.pos.z)*.5-z)<h+.16)&&
    tryFlyingKick(o,p,elapsed,d,true)){face(o,p);remarkFrom(o);return}
 if(o.time<=0&&elapsed>(o.nextShout||0)&&o.waveCoffee!=='seek'){
  o.msg=staffShout(o);o.time=2.3;o.nextShout=elapsed+3.74
 }
 // The next office wave really fetches and throws a coffee cup. Use
 // the existing pickup rig, ballistic release and breakable prop path.
 if(o.waveCoffee==='seek'){
  if(!o.waveCup||!selectable(o.waveCup)){
   const cups=items.filter(it=>it.kind==='coffee'&&selectable(it)&&it.node.position.distanceToSquared(o.pos)<18)
   cups.sort((a,b)=>a.node.position.distanceToSquared(o.pos)-b.node.position.distanceToSquared(o.pos))
   o.waveCup=cups.find(it=>canSee(o.pos,it.node.position))
  }
  if(o.waveCup){
   const it=o.waveCup,reach=hypot(it.node.position.x-o.pos.x,it.node.position.z-o.pos.z)
   if(reach<=1.12&&pick(o,it)){
    o.waveCoffee='carrying';o.waveCup=null;o.msg='박 대리 미친 거 아니에요?!';o.time=2.3;remarkFrom(o)
    return
   }
   if(!o.waveFetchAt)o.waveFetchAt=elapsed
   if(elapsed-o.waveFetchAt<5){navigate(o,it.node.position,dt,2.84,true);return}
  }
  o.waveCoffee='done';o.waveCup=null
 }
 const flank=sight&&d<8.4&&!o.golf?flanks.target(o,p,flankFree):null
 // Nearby attackers take distinct bearings. One rushing character need
 // not wait for the whole group, but a blocked side will use the main route.
 const spread=flank&&o.pos.distanceTo(flank)>.42
 if(sight&&d<1.22)face(o,p)
 // A clear reserved flank takes precedence over striking from a
 // crowded lane; near enough to reach the assigned sector, engage.
 const flankReady=!flank||!spread||!directLane(o.pos,flank)
 if(sight&&d<1.12&&o.cd<=0&&flankReady){
  const active=npcs.filter(k=>k!==o&&k.swing?.target===p&&k.swing.t<.60)
  const myAngle=Math.atan2(o.pos.x-p.pos.x,o.pos.z-p.pos.z)
  const sameLane=active.some(k=>{
   const delta=Math.atan2(k.pos.x-p.pos.x,k.pos.z-p.pos.z)-myAngle
   return Math.abs(Math.atan2(S(delta),C(delta)))<.69
  })
  if(active.length>=2||sameLane){
   if(spread)navigate(o,flank,dt,1.62,true)
   return
  }
  if(o.join&&npcs.some(k=>k!==o&&k.swing?.target===p&&k.swing.t<.55)){
   if(spread)navigate(o,flank,dt,1.54,true)
   return
  }
  const n=o.turn||0;o.turn=n+1
  const type=n===0&&!o.golf&&!o.join&&!o.security&&!o.reinforcement?['오른훅','왼훅',d<.76?'니킥':'발차기'][o.i%3]:n===0?'오른훅':n%4===2?(d<.76?'니킥':'발차기'):n%2?'왼훅':'오른훅'
  const leg=type==='니킥'||type==='발차기'
  o.swing={type,target:p,t:0,duration:leg?.64:.44,leg,side:type==='왼훅'?1:-1}
  o.cd=n%4===1?.71:1.48
 }else if(spread&&(d<4.8||directLane(o.pos,flank))){
  navigate(o,flank,dt,d>2.4?3.46:1.85,true)
 }else if(flank&&!spread&&flank.distanceTo(p.pos)>1.18){
  face(o,p)
 }else if(sight&&d<1.02&&o.cd>.48){
  const a=o.root.rotation.y,side=dt*.44*(o.i%2?1:-1)
  move(o,C(a)*side,-S(a)*side);o.moving=true
 }else if(!sight||d>.76)navigate(o,p.pos,dt,d>2.24?3.68:1.98)
}

let crashTime=0,zoom=0
function breakDesk(impact,o=null,f=null){
 if(f?.cast)impact.cast=true
 if(f?.tool)impact.tool=f.tool
 const broken=tables.hit(impact,true,audio)
 if(!broken)return false
 if(o){
  spillOver(f,impact.desk)
  dropStaffWeapon(o)
  catchImpact(o,f.angle,'책상','collision',elapsed)
  o.down=1.65;o.tumble='desk';o.swing=null;o.hit=0;o.block=0;o.cd=2.04
  o.root.rotation.y=f.angle+PI
  const feel=strikeFeedback(audio,'책상',{collision:true,finisher:broken,cast:f.cast,drive:f.tool,rush:f.rush})
  if(f.cast||f.tool)crashTime=.43
  freeze=max(freeze,feel.stop)
  hitCue(p,null,feel,false)
 }
 // A body can break the desk after the last kick connected. Keep the
 // multi-hit count visible while the wood and debris show the break.
 if(notice<=0||!$('hit').textContent.includes('명 적중')){
  $('hit').textContent='책상 파손';notice=.85
 }
 officeNoise('책상')
 return true
}
function surfaceImpact(o,f,surface){
 const type=surface==='wall'?'벽':'유리'
 dropStaffWeapon(o)
 catchImpact(o,f.angle,type,'collision',elapsed)
 o.down=1.65;o.tumble=surface;o.swing=null;o.hit=0;o.time=0;o.block=0;o.cd=2.02
 o.root.rotation.y=f.angle+PI
 const feel=strikeFeedback(audio,type,{collision:true,finisher:true,cast:f.cast,drive:f.tool,rush:f.rush})
 crashTime=.46;freeze=max(freeze,feel.stop)
 hitCue(p,null,feel,false)
 if(notice<=0||!$('hit').textContent.includes('명 적중')){
  $('hit').textContent=(surface==='wall'?'벽 충돌':'유리 파손')+' · 다운';notice=.86
 }
}
const flightRules={
 move(o,dx,dz){
  const f=o.flight
  if(!f.deskImpact&&!f.surface&&!walkHome.active){
   const impact=tables.body(o.pos,dx,dz)
   if(impact&&breakDesk(impact,o,f))return true
   if((f.kick||f.cast||f.tool)&&!f.crashed){
    const wall=wallContact(o.pos,dx,dz,floors.stationary)
    if(wall){
     rebound(f,'wall',wall.nx,wall.nz)
     surfaceImpact(o,f,'wall')
     return true
    }
   }
  }
  move(o,dx,dz)
 },
 glassAt:floors.glassAt,
 atSill:(pos,z)=>z>.19&&pos.z>6.8||z<-.19&&pos.z<entrance+1,
 crash(o,hit,f){
  if(f.rush)hit.rush=f.rush
  if(!hitPane(hit,f.rush?(f.rush==='dropkick'?2:1.87):f.tool?(f.tool==='bat'?1.96:f.tool==='mop'?1.68:1.84):1.4))return false
  if(hit.pane.exterior)rebound(f,'glass',0,-Math.sign(f.z))
  else f.surface='glass'
  surfaceImpact(o,f,'glass')
  return true
 },
 land(o,f){
  if(f.tool&&!f.deskImpact&&!f.surface){
   // A single landing thump follows the weapon crack, including a KO.
   thud(audio,'land',f.rush==='dropkick'?.75:f.stroke==='overhead'?.96:.88)
   f.carry=f.stroke==='overhead'?.31:.68
   if(!o.hp)pose(o,0)
  }
  if(f.cast&&!f.deskImpact&&!f.surface){
   const feel=strikeFeedback(audio,'내동댕이',{cast:true,finisher:o.tumble==='slam'})
   freeze=max(freeze,feel.stop)
   hitCue(p,null,feel,false)
   if(o.tumble==='slam')crashTime=.29
   f.carry=o.tumble==='slam'?.29:.81
   if(!o.hp)pose(o,0)
  }
  if(!o.hp){
   collapse(o,f.nz||f.nx?Math.atan2(f.x,f.z):f.angle,f.carry||(f.crashed?2.18:1.11))
   if(!o.down)o.floorSound=.32
  }
 }
}
function react(o,dt){
 if(o!==p&&!o.hp&&(o.settled||o.rest))return
 if(o.floorSound>0){
  o.floorSound-=dt
  if(o.floorSound<=0)thud(audio,'land',.82)
 }
 if(o.down&&!(o===p&&knockedAt!==null)){
  const was=o.down
  o.down=max(0,o.down-dt)
  if(!o.down)o.tumble=null
  if(o===p&&o.swing?.dive){
   if(was>.782&&o.down<=.782)thud(audio,'land',.74)
  }else if(!(o.flight?.tool&&!o.flight.surface&&!o.flight.deskImpact)&&o.tumble!=='slam'&&o.tumble!=='cast'&&was>1.25&&o.down<=1.25)thud(audio,'land',o.tumble==='dive'||o.tumble==='launch'?.98:o.tumble==='fold'?.89:.72)
 }
 if(o.flight)advanceFlight(o,dt,flightRules)
 if(o.hp&&o.guardImpact>0)releasePressure(o,dt,move)
 if(o.recoil>0&&o.hp){
  const len=min(dt*1.35,o.recoil)
  move(o,S(o.pushAngle)*len,C(o.pushAngle)*len)
  o.recoil-=len
 }
 o.hit=max(0,o.hit-dt);o.cd-=dt;o.time-=dt
 if(o===p&&o.time<=0)o.msg=''
}
const inLadies=()=>current>1&&p.pos.x>3&&p.pos.z< -18&&p.pos.z> -23
let crossed=false,insideWC=false
// The exit is reachable without attacking the visitor. Crossing either way
// must not teleport the player or let an old attack follow him through glass.
function crossExit(){
 if(walkHome.active)return
 const outside=current===1&&p.pos.z<entrance
 if(crossed===outside)return
 crossed=outside
 if(!outside)return
 if(!roadShown){roadShown=true;loadingRoad(null)}
 securityNotice=0;lobby.leave();resetChain()
 for(const o of npcs){
  if(o.swing?.target===p)o.swing=null
  o.count=0;o.time=0;o.join=false
 }
 chat.stop()
}
function roomEvents(){
 if(current===1||current===7||floors.riding){insideWC=false;return}
 const entered=inLadies()&&!insideWC
 insideWC=inLadies()
 for(const door of floors.portals.slice(3)){
  const opened=door.open&&!door.seen
  door.seen=door.open
  if(!opened||Math.abs(p.pos.x-door.x)>2.4||Math.abs(p.pos.z-door.z)>1.9)continue
  for(const o of npcs){
   if(!o.hp||o.count)continue
   if(door.name==='개인 칸'&&o.role==='seat'||door.name==='안쪽 칸'&&['date','partner'].includes(o.role)||door.name==='여자화장실'&&o.role==='powder'){
    o.msg=door.name==='여자화장실'?'잠깐, 아이라인만 마저 그리고…':o.line
    o.time=3.1
    if(o.role==='seat')o.glanceAt=elapsed+.95
    else if(o.role!=='powder')o.startled=elapsed+3.1
   }
  }
 }
 // Let the player see the phone or makeup before the startled pose takes over.
 for(const o of npcs){
  if(!o.hp||o.count)continue
  if(entered&&(o.role==='lip'||o.role==='powder')&&!o.holding&&!o.throwTime){
   o.msg=o.line;o.time=2.95;o.glanceAt=elapsed+.75
  }
  if(!o.glanceAt||elapsed<o.glanceAt)continue
  o.glanceAt=0
  if(o.role==='seat'){o.startled=elapsed+2.2;continue}
  if(!insideWC)continue
  o.startled=elapsed+3
  const it=vanities.find(a=>a.cosmetic===o.role&&!a.absent&&!a.b&&!a.owner)
  if(it&&pick(o,it)&&o.role==='lip')o.reachTime+=.32
 }
}
function update(dt,moreSteps=false){
 for(const o of npcs)if(o.windowFlight&&o.windowFlight.advance(dt)){
  o.windowFlight=null;o.root.visible=false
 }
 if(windowFallActive()){
  elapsed+=dt;shards.update(dt)
  if(fallState.advance(dt)){p.fall=1;ended=true;thud(audio,'land',.94)}
  return
 }
 lockers.update(dt,p)
 if(!walkHome.active)floors.animate(dt,p.pos,mechanism,npcs,!!p.hp&&!collar.target&&!p.roll&&!p.dodge&&!air&&!p.swing&&!p.down&&!drinking&&!throwTime,obstructingChair)
 if(floors.floor!==current)arrive(floors.floor)
 if(!p.hp&&floors.choosing)floors.dismiss()
 if(floors.choosing)return
 crossExit()
 roomEvents()
 intro(dt)
 if(current!==1&&current!==7&&!story.locked&&p.hp&&!seated&&!rise&&!lockers.active&&!floors.riding)remarkFrom(reactions.ambient(staff,p,elapsed,canSee))
 crashTime=max(0,crashTime-dt)
 zoom=T.MathUtils.damp(zoom,closeView?1:0,10,dt)
 shards.update(dt)
 if(!walkHome.active){
 const zLight=p.pos.z
 const evening=T.MathUtils.smoothstep(-zLight,38,48)
 const apartment=T.MathUtils.smoothstep(-zLight,63.7,66.8)
 scene.fog.density=.012+evening*.005
 scene.background.setRGB(1-.085*evening,.847-.215*evening,.65-.136*evening)
 sun.target.position.x=p.pos.x*evening
 sun.position.x=sun.target.position.x+4.848
 sun.position.y=2.94+evening*3.42
 sun.intensity=4.38-evening*2.26-apartment*1.93
 spill.intensity=12-9*evening+apartment*8
 keyLight.intensity=13-10*evening+apartment*11
 keyLight.color.setRGB(1,.947-.3*apartment,.91-.56*apartment)
 spill.color.setRGB(1,.93-.21*apartment,.791-.289*apartment)
 const hallway=T.MathUtils.smoothstep(-zLight,5,11)
 spill.position.z=T.MathUtils.lerp(-4,zLight-3,hallway)
 keyLight.position.z=T.MathUtils.lerp(3,zLight+1.6,hallway)
 spill.position.x=keyLight.position.x=p.pos.x*hallway*(.82+.18*evening)
 for(const l of [spill,keyLight])l.target.position.set(l.position.x,0,l.position.z)
 {
  sun.target.position.z=Math.min(0,zLight+4)
  sun.position.z=sun.target.position.z+12
  sun.target.updateMatrixWorld()
 }

 }
 if(current===1){
  if(!walkHome.active&&route.complete&&route.inside&&p.hp){comeHome();return}
  walkHome.update(dt,elapsed)
 }
 securityNotice=max(0,securityNotice-dt)
 elapsed+=dt;recovery();air=max(0,air-dt);combo=max(0,combo-dt);notice-=dt;if(notice<=0)hudText($('hit'),'')
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 let {x,y}=intent()
 yaw+=axis('ArrowRight','ArrowLeft')*dt*2
 if(seating>0){
  seating=max(0,seating-dt/.48)
  const u=T.MathUtils.smoothstep(1-seating,0,.82)
  p.pos.set(T.MathUtils.lerp(seatFrom.x,seatX,u),0,T.MathUtils.lerp(seatFrom.z,seatZ,u))
 }else if((x||y)&&seated)stand()
 if(rise){
 const previous=1-rise
 rise=max(0,rise-dt/(riseTurn?1.18:1.12))
 const step=T.MathUtils.smoothstep(1-rise,.32,1)
 yaw+=riseTurn*(pan(1-rise)-pan(previous))
 p.pos.x=seatX+(exitX-seatX)*step;p.pos.z=T.MathUtils.lerp(seatZ,exitZ,step)+(seatFrom ? .16 : .31)*S(step*PI)}
 if(story.locked&&!seated&&!rise){
  guarded=false
  if(story.waiting||current===3&&dist(kim)<1.49&&canSee(p.pos,kim.pos)){x=y=0}
 }
 // A held joystick must not instantly cancel the cup selected on touch.
 if(drinking&&drinking.fromDesk){
  if(abs(x)+abs(y)<.18)drinking.released=true
  if(drinking.released&&abs(x)+abs(y)>.28)finishDrink(true)
 }
 advanceDrink(dt)
 collar.step(dt,move,canSee,confront,collar.target?{x,y,moving:hypot(x,y)>.12,fast:sprintKey(),yaw,valid:carryClear}:null,finishGrip)
 dispute.update(staff,p,elapsed,dt,story.phase==='brawl'&&missions.current?.floor===current&&current>=2&&current<=6&&elapsed>=protectedUntil&&p.hp&&!collar.target&&!seated&&!rise&&!air&&!lockers.active&&!floors.riding&&!holding&&!drinking&&!p.club&&!guarded&&!crouch&&!throwTime&&!p.flight&&!ended,
  (a,b)=>canSee(a,b)&&directLane(a,b),navigate,face)
 if(collar.target)guarded=false
 if(mouseGuard!==null&&(!guarded||!bareHands()||p.down||rise||seated))releaseMouseGuard()
 const canMove=p.hp&&!collar.target&&!p.swing?.dive&&!rise&&!seated&&!lockers.active&&!floors.riding&&!drinking
 const sprint=!!(canMove&&!throwTime&&hypot(x,y)>.12&&sprintKey()&&!crouch&&!reachTime&&mouseGuard===null)
 // The body turns into the stride. The camera stays on the player's bearing.
 const direction=PI-yaw-(sprint&&!throwTime?Math.atan2(x,y):0)
 // Once both hands have lifted the object clear, start the pivot towards
 // the aim. A queued throw no longer spends its wind-up facing the desk.
 const goal=reachTime&&holding&&(!furniture(holding)||reachTime>.21)?
  Math.atan2(holding.start.x-p.pos.x,holding.start.z-p.pos.z):direction
 const delta=Math.atan2(S(goal-p.root.rotation.y),C(goal-p.root.rotation.y))
 look=T.MathUtils.damp(look,T.MathUtils.clamp(delta,-1.18,1.18),18,dt)
 tilt=T.MathUtils.damp(tilt,pitch-.15,15,dt)
 if(!dispute.actor&&!collar.target&&!seated&&!p.swing&&!p.roll&&!p.dodge&&p.hp&&!lockers.active)p.root.rotation.y+=delta*(1-Math.exp(-dt*(sprint?18:reachTime?12:9)))
 p.moving=false
 p.pace=T.MathUtils.damp(p.pace||0,sprint?1:0,sprint?23:25,dt)
 if((p.roll||p.dodge)&&canMove)advanceEvade(dt)
 else if(canMove&&!p.swing?.momentum&&(x||y)){
  const a=yaw+Math.atan2(x,y),s=p.swing
  const ox=p.pos.x,oz=p.pos.z
  let speed=(WALK_SPEED+(RUN_SPEED-WALK_SPEED)*p.pace)*dt*min(1,hypot(x,y))
  if(reachTime)speed*=.12
  else if(throwTime)speed*=.22
  else if(s){
   if(s.type==='날아차기'||!s.done&&(s.target||s.glassAim))speed=0
   else if(s.spin||s.type==='되돌려차기')speed=0
   else speed*=s.running?(s.done?.52:.94):.51
  }else if(holding?.bulky)speed*=.69
  else if(crouch)speed*=.44
  else if(mouseGuard!==null)speed*=.68
  if(dispute.actor)speed*=.24
  if(floors.boarding)speed=min(speed,2*dt)*(1-floors.focus)
  move(p,S(a)*speed,-C(a)*speed,true)
  if(windowFallActive())return
  p.moving=hypot(p.pos.x-ox,p.pos.z-oz)>.0001
 }
 p.sprinting=sprint&&(p.moving||!!p.swing?.running)
 if(p.sprinting&&!p.swing)p.combatUntil=0
 tossBat.step(dt)
 for(const o of all)react(o,dt)
 if(current>=2&&current<=6&&p.hp&&!lockers.active&&!floors.riding&&!floors.choosing)
  tactics.update(staff,items,p,elapsed,flankFree,canSee,unoccupied,collar.target)
 flanks.update(p,npcs,elapsed,flankFree)
 for(const o of all){

  if(o===p&&knockedAt!==null){pose(p,dt);continue}
  if(o.street&&!o.count&&o.hp&&Math.abs(o.pos.z-p.pos.z)>21){o.moving=false;continue}
  if(!o.hp){if(o.flight)pose(o,dt);else o.fall=min(1,o.fall+dt*.38);continue}
  if(o===collar.target||o===dispute.actor)o.moving=false
  else if(o.security)security(o,dt)
  else if(o!==p&&!o.closingGrip)chase(o,dt)
  if(o===p){if(!drinking||drinking.t<drinking.settle)approachItem(p,holding,reachTime,dt)}
  else approachItem(o,o.holding,o.reachTime,dt)
  o.stride=T.MathUtils.damp(o.stride||0,o.moving||o.swing?.running&&!o.swing.done?1:0,13,dt)
  o.phase+=dt*(o===p?9+4*p.pace:5)*o.stride
 let posed=false
 const s=o.swing
 if(s?.batThrow){
  tossBat.wind(dt,pose);posed=true
 }else if(s){
 const contact=s.contact||.43
 const fullStroke=s.club&&fullSwingWeapon(s.weapon)&&s.style!=='overhead'
 if(o===p&&s.club&&!s.warned&&(fullStroke?s.t*s.duration>.08:s.t>.12)){s.warned=true;officeNoise('스윙',null,s.weapon)}
 if(!s.whoosh&&s.t>(s.dive?.064:fullStroke?.315:s.club?.235:.12)){
  s.whoosh=true
  thud(audio,'swish',s.club?1.14:s.leg?.88:s.rear?.77:.52)
 }
 const runPunch=o===p&&s.momentum&&!s.dive&&!s.flyingSide
 if(runPunch)punchTravel(o,dt,move)
 if(s.dive)diveTravel(o,dt,move)
 if(s.flyingSide)sideTravel(o,dt,move)
 if(!s.dive&&!s.flyingSide&&!runPunch&&s.glassAim&&s.t<contact){
  const aim=s.glassAim,forward=o.root.rotation.y
  const space=(aim.point.x-o.pos.x)*S(forward)+(aim.point.z-o.pos.z)*C(forward)
  const reach=aim.desk?.83:s.club?1.47+s.offset:s.type==='되돌려차기'?.85:s.leg?.89:.595
  const step=T.MathUtils.clamp(space-reach,-dt*(aim.desk?3.5:2.1),dt*(s.running?6.4:s.leg?5.4:4.6))
  move(o,S(forward)*step,C(forward)*step)
 }
 if(!s.dive&&!s.flyingSide&&o===p&&s.type==='날아차기'&&!s.target&&!s.glassAim){
  const step=flightSpeed(s)*dt
  move(o,S(o.root.rotation.y)*step,C(o.root.rotation.y)*step)
 }
 else if(!s.dive&&!s.flyingSide&&!runPunch&&s.target?.hp&&!s.target.down&&s.t<contact){
  face(o,s.target)
  const d=o.pos.distanceTo(s.target.pos)
  // The head extends about 1.55m at impact. Leave space for the
  // jacket instead of driving the shaft through the opponent's chest.
  const reach=s.book?.82:s.bag?1.4:s.club?1.735+s.offset:s.type==='니킥'?.55:s.type==='되돌려차기'?.985:s.type==='날아차기'?.98:s.leg?.995:s.rear?.655:.695
  if(d<(s.bag?2.14:s.following?2.52+s.offset:s.counter?1.78:s.running?(s.leg?2.48:2.16):s.airborne?2.88:s.club?2.2+s.offset:s.leg?2.2:1.56)){
   const remaining=max(dt,(contact-s.t)*s.duration)
   const step=T.MathUtils.clamp((d-reach)*dt/remaining,-dt*(s.club?3.65:3),dt*(s.counter?7.8:s.running?7.1:s.leg?6:5))
   move(o,S(o.root.rotation.y)*step,C(o.root.rotation.y)*step)
  }
 }
 s.t=min(1,s.t+dt/s.duration)
 const impactFrame=!s.done&&s.t>=contact
 if(impactFrame){s.done=true;s.t=contact}
 let crossing=null
 if(o===p&&strikeActive(s)){
  pose(o,dt);posed=true
  crossing=sweptContact(o,s,npcs,canSee,blocks)
  if(crossing&&s.glassAim)s.glassAim=null
 }
 if(impactFrame){
 if(!posed){pose(o,dt);posed=true}
 if(s.club&&o!==p)traceClub(o,s,[p],canSee,()=>damage(o,p,'골프채'))
 else if(s.club){
  const a=o.root.rotation.y
  const traced=traceWeapon(s.weapon)
  if(traced)traceClub(o,s,npcs,canSee,clubContact)
  const victims=traced||s.glassAim?[]:swingVictims(o,npcs,s.style,canSee)
  if(victims.length)s.contactHandled=true
  for(const victim of victims)damage(p,victim,'골프채')
  if(traced?s.glassAim&&!s.trace?.hits.size:!victims.length){
   const hit=floors.glassAt(o.pos,S(a),C(a),1.88+s.offset,1.31,.085)
   const prop=breakableAhead(items,o.pos,S(a),C(a),1.88+s.offset,canSee,.18)
   if(prop&&(!hit||prop.distance<hit.distance))smash(prop.prop,prop.point,new V(S(a)*8,1,C(a)*8))
   else if(hit)hitPane(hit,1.81)
  }
 }
 if(o===p&&s.glassAim?.desk){
  const aim=s.glassAim
  if(contactGap(o,s)<=.095&&canSee(o.pos,aim.point)){
   const broken=tables.hit(aim,!!s.running,audio)
   const feel=strikeFeedback(audio,'책상',{finisher:broken})
   hitCue(p,null,feel,false)
   freeze=max(freeze,feel.stop)
   $('hit').textContent=broken?'책상 파손':'책상 균열'
   notice=.78;officeNoise('책상')
  }
 }else if(o===p&&!s.target&&!s.club){
  // The contact pose has already updated the hand/foot matrices. Sample
  // that point again so moving glass cannot break from an earlier aim.
  const tip=s.book?bookPoint(o):strikePoint(o,s),dx=tip.x-o.pos.x,dz=tip.z-o.pos.z
  const hit=floors.glassAt(o.pos,dx,dz,hypot(dx,dz)+.098,tip.y,.065)
  const prop=s.glassAim?.prop
  if(hit&&tip.distanceTo(hit.point)<.1)hitPane(hit,s.leg?(s.type==='발차기'?1.29:1.72):.56)
  else if(prop&&selectable(prop)&&canSee(o.pos,prop.node.position)&&contactGap(o,s)<=.095){
   const a=o.root.rotation.y
   smash(prop,tip,new V(S(a)*6,1,C(a)*6))
  }
 }
 let landed=s.hardSlap?rearContact(o,blocks,canSee):!s.club&&s.target?.hp&&!s.target.down&&canSee(o.pos,s.target.pos)&&
  (s.book?bookGap(o,blocks):s.bag?caseGap(o,s):contactGap(o,s))<=(s.book?.125:.065)
 if(landed)damage(o,s.target,s.type)
 else if(crossing){
  s.target=crossing
  landed=true
  damage(o,crossing,s.type,null,crossing.down?{grounded:true}:null)
 }else if(s.book&&s.target?.hp&&!s.target.down&&canSee(o.pos,s.target.pos)&&bookGap(o,blocks)<.34){
  landed=true
  damage(o,s.target,s.type,null,{grounded:false})
 }else if(o===p&&!s.counter&&!s.hardSlap&&!s.sweeping&&!(s.club&&traceWeapon(s.weapon))){
  const follow=followHit(o,s,npcs,canSee,blocks)
  // Someone running into an uncommitted strike may brush the outer
  // volume before reaching the fist or sole. Resolve just one of them.
  if(follow&&!s.target&&!follow.grounded&&strikeActive(s))s.pendingGraze=follow
  else if(follow){damage(o,follow.target,s.type,null,follow);landed=true}
 }
 if(o===p&&!s.club)s.landed=!!landed
 if(s.dive)landDive(o,!!landed)
 }else if(crossing){
  s.pendingGraze=null
  s.target=crossing
  s.landed=true
  damage(o,crossing,s.type,null,crossing.down?{grounded:true}:null)
 }else if(s.pendingGraze&&(s.t-contact)*s.duration>=(s.leg?.075:.044)){
  const follow=s.pendingGraze,k=follow.target
  s.pendingGraze=null
  if(k.hp&&!k.windowFlight&&canSee(o.pos,k.pos)){
   s.landed=true
   damage(o,k,s.type,null,follow)
  }
 }
 if(s.club&&traceWeapon(s.weapon)&&!posed&&s.t>=.268&&s.t<=.63){
  pose(o,dt);posed=true
  if(o===p)traceClub(o,s,npcs,canSee,clubContact)
  else traceClub(o,s,[p],canSee,()=>damage(o,p,'골프채'))
 }
 if(o===p&&s.club&&traceWeapon(s.weapon)&&s.t>=.63&&!s.followChecked){
  s.followChecked=true
  const follow=followHit(o,s,npcs,canSee,blocks)
  if(follow)damage(o,follow.target,s.type,null,follow)
 }
 if(s.sweeping){
  if(!posed){pose(o,dt);posed=true}
  heelSweep(o,s,npcs,canSee,k=>damage(o,k,s.type))
 }
 if(o===p&&s.dive&&s.rollOut&&s.t>=.54){
  cancelDive(p);evade(0)
 }else if(s.t>=1||o===p&&s.done&&s.t>(s.club?followThroughEnd(s.weapon,s.style):s.linkAt||.72)&&(chainKick||queueHook||clubQueued||spinQueued||s.nextBook||s.tossNext)){
 if(s.dive)cancelDive(o)
 else o.swing=null
 if(o===p){
  if(s.club&&s.style==='sweep')overheadUntil=elapsed+.49
  if(s.tossNext&&canThrowBat(p.club)){clubQueued=false;attack(true)}
  else if(s.nextBook&&s.book===holding)bookAttack(s.nextBook==='throw')
  else if(spinQueued){spinQueued=chainKick=clubQueued=queueHook=false;attack(true,true)}
  else if(clubQueued){const style=clubQueued;clubQueued=false;attack(false,false,style,s.target)}
  else if(queueHook&&s.flyingSide){queueHook=false;combo=0;attack(false,false,null,s)}
  else if(queueHook&&s.type?.endsWith('훅')){queueHook=false;combo=s.type==='오른훅'?.5:0;attack(false)}
  else if(chainKick){chainKick=false;attack(true)}
  else if(s.type==='오른훅')combo=.5
  if(p.swing&&p.swing!==s&&!p.swing.dive&&!p.swing.batThrow&&(p.swing.club||p.swing.type?.endsWith('훅'))){
   const beat=p.swing.beat=s.flyingSide?0:((s.beat||0)+1)%4
   p.swing.duration*=[1,.84,.94,1.12][beat]
   p.swing.link=windup(p)
  }
 }
 }
 }
 // Accumulate time only for distant idle rigs. Simulation, hits and throws
 // continue at full rate. Refresh immediately when the camera sees them.
 if(!posed){
  if(o!==p&&o!==collar.target&&!o.root.visible&&!o.count&&!o.down&&!o.flight&&!o.holding&&!o.riseAt&&!o.swing&&!o.hit&&!o.time&&!o.golf&&!o.moving){
   o.poseLag=Math.min(.15,(o.poseLag||0)+dt)
   o.refreshRig=true
   continue
  }
  // During catch-up, animate undisturbed seated staff once per display
  // frame. Preserve elapsed pose time and every combat/physics substep.
  if(o!==p&&o.seatBlend===1&&!o.riseAt&&!o.count&&!o.hit&&!o.swing&&!o.holding&&moreSteps){
   o.poseLag=(o.poseLag||0)+dt
   continue
  }
  // A running pursuer uses position and heading for navigation. Only solve
  // the full skeleton on the last substep, except for contact participants.
  if(moreSteps&&elapsed<crowdUntil&&o!==p&&o.count&&o.moving&&!o.swing&&!o.hit&&!o.down&&!o.flight&&
     !o.holding&&!o.throwTime&&!o.riseAt&&!o.grabbing&&o!==dispute.actor&&o!==collar.target&&
     o!==p.swing?.target&&o.pos.distanceToSquared(p.pos)>4){
   o.poseLag=(o.poseLag||0)+dt
   continue
  }
  const poseTime=dt+(o.poseLag||0)
  if(o!==p&&!o.count&&!o.down&&!o.flight&&!o.holding&&!o.riseAt&&!o.swing&&!o.hit&&!o.time&&!o.golf&&!o.witness&&!o.moving&&dist(o)>5){
   // A distant seated worker does not need a new finger/cloth pose on
   // every substep. Active characters always run the full contact solver.
   o.poseLag=(o.poseLag||0)+dt
   if(o.poseLag<(o.root.visible?(screenLoop.limited?.09:.06):.15))continue
  }
  pose(o,poseTime);o.refreshRig=false;o.poseLag=0
 }
 }
 collar.pose(elapsed)
 if(dispute.actor&&!p.swing&&!dispute.actor.hit)staffGrip(dispute.actor,p,dispute.age)
 motionCue.sample(p,dt,elapsed,audio,reduceMotion.matches,!collar.target&&!air&&!seated&&!rise&&!lockers.active&&!crouch&&!floors.riding)
 chat.update(elapsed,story,p,kim,npcs,dist,canSee,floors.riding||floors.choosing||lockers.active,current)
 simulate(dt);updateItems(dt,moreSteps)
 for(const o of all)if(!o.hp&&!o.flight&&!o.restShadow){
  o.body.getWorldPosition(o.floor.position);o.floor.position.y=.009
  if(o.settled||o.rest)o.restShadow=true
 }
 ended=p.fall===1
 if(ended&&document.pointerLockElement)document.exitPointerLock()
}
function vitals(){
 const count=lobby.active?guards:npcs
 let down=0
 for(const o of count)if(!o.hp)down++
 hudText($('hp'),p.hp+' HP')
 const small=innerWidth<530
 const label=walkHome.active?'행인':lobby.active?'보안팀':current===7?'임원':small?'인원':'층 인원'
 const people=count.length-down
 const total=count.length
 hudText($('score'),label+' '+people+(small?'/':' / ')+total)
}
function actionHints(touch,action,attacking){
 const quick=$('quickItem'),extra=$('extraLabel'),primary=$('primary'),focus=$('primaryLabel')
 const hidden=!!(attackBusy()||attacking||lockers.active||story.locked)
 const item=alternativeItem()
 const altWeapon=!item&&!holding&&action!=='club'&&clubNear()
 const canGrab=altWeapon||action!=='pick'&&item&&!holding&&!p.club
 const canDrop=(p.club||holding)&&!['putClub','drop'].includes(action)
 hide(quick,hidden||!(canGrab||canDrop))
 const spare=(!p.club&&!holding&&action!=='club'&&clubNear())
 hide($('weaponAction'),hidden||!spare||altWeapon)
 if(!$('weaponAction').hidden)hudText($('weaponLabel'),weaponName()+' 집기')
 if(!quick.hidden)hudText(extra,canDrop?(p.club?p.club.name:holding.label)+' 놓기':(altWeapon?weaponName():item.label)+' 집기')
 hide($('switchLoot'),touch||hidden||$('next').hidden)
 hide(primary,touch||hidden||!['club','putClub','pick','drop','door','lift','sip','hide','home','street','talk','frontDoor','grab','letGo','escapeGrip'].includes(action))
 if(!primary.hidden){
  const label=action==='grab'?(grabCandidate()?.name||'직원')+' 멱살 잡기':action==='pick'&&item?itemName(item,staff)+' 집기':action==='drop'?holding.label+' 놓기':
    action==='putClub'?weaponName()+' 놓기':action==='club'?weaponName()+' 집기':action==='door'?floors.near(p.pos).label:$('sit').textContent
  if(focus.textContent!==label)focus.textContent=label
 }
 hide($('turn'),!touch||!canManeuver()||!!(p.club||air&&p.swing))
 hudText($('turn'),air?'점프 회전킥':'뒤돌려차기')
 if(touch){
  const pad=$('actionRow').dataset
  const state=drinking?.cup===spareCup?'drink':air?'air':isBook(holding)?'book':holding?'throw':seated?'seated':lockers.active?'inside':story.locked?'intro':'free'
  if(pad.state!==state)pad.state=state
  const cue=action||'none'
  if(pad.action!==cue)pad.action=cue
  // No object cycling while the player can't actually change pickups.
  if(hidden||holding||p.club||seated||air)$('next').hidden=true
 }
 const back=!hidden&&!p.club&&!holding&&!canFinish()&&rearTarget(p,npcs,yaw,blocks,canSee)
 if(back){
  if(touch)$('special').textContent='뒤통수'
  else $('tip').textContent='K  뒤통수 강타'
 }
 const rear=back&&!touch?'yes':''
 if($('tip').dataset.rear!==rear)$('tip').dataset.rear=rear
 hide($('tip'),action==='vend'||!!drinking?.vending||!primary.hidden&&!back&&!$('tip').textContent.includes('한 걸음')&&$('tip').textContent!==blockedLabel)
 const phase=$('actionProgress'),actionMove=p.swing
 const showPhase=!!(actionMove&&!attackBusy())
 hide(phase,!showPhase)
 if(showPhase){
  const hit=actionMove.contact||.43
  const stage=actionMove.t<hit?'준비':actionMove.t<hit+.13?'타격':'회수'
  hudText($('actionPhase'),stage)
  $('actionFill').style.width=Math.round(actionMove.t*100)+'%'
  if(phase.dataset.phase!==stage)phase.dataset.phase=stage
 }
 const mode=dispute.actor?'escape':collar.target?'grip':drinking?'coffee':isBook(holding)?'book':holding?'carry':air?'air':canThrowBat(p.club)?'bat':p.club?'club':back?'rear':p.swing?.flyingSide?'fly':canFinish()?'finish':p.sprinting?'run':p.swing?'fight':seated?'seat':'walk'
 const bar=$('shortcuts')
 const guardFlag=guardActive()?'on':''
 if($('playerMeter').dataset.guard!==guardFlag)$('playerMeter').dataset.guard=guardFlag
 const airKick=canFinish()?'드롭킥':'날아차기'
 if(mode!==bar.dataset.mode||mode==='air'&&bar.dataset.airKick!==airKick){
  bar.dataset.mode=mode
  const toss=mode==='book'||mode==='bat'||mode==='grip'
  const [actionLabel,button,mobileLabel]=toss?['던지기','우클릭','던지기 버튼으로 던지기']:
    mode==='carry'?['던지기','좌클릭','의자 · 모니터 던지기']:
    mode==='club'?['바깥 스윙','우클릭','스윙 또는 바깥 스윙']:
    mode==='air'?[airKick,p.club?'우클릭':'좌클릭',airKick+' 버튼으로 공격']:
    mode==='rear'?['뒤통수 강타','K','뒤통수 버튼으로 강타']:
    ['가드 유지','우클릭','가드를 누르고 있으면 방어']
  hudText($('contextMove'),actionLabel)
  hudText($('contextButton'),button)
  hudText($('touchMove'),mobileLabel)
  if(mode==='air')bar.dataset.airKick=airKick
  const moves=mode==='escape'?['E','뿌리치기']:mode==='grip'?['좌클릭','내리꽂기','우클릭','던지기','Shift','빠르게 이동','E','내려놓기']:mode==='club'?['좌클릭','양손 풀스윙','Q + 좌클릭','내려찍기','우클릭','바깥 스윙']:
    mode==='book'?['좌클릭','후려치기','우클릭','던지기','F','내려놓기']:mode==='bat'?['좌클릭','휘두르기','우클릭','던지기','Q + 좌클릭','내려찍기']:mode==='rear'?['K','뒤통수 강타','좌클릭','훅','우클릭','가드 유지']:
    mode==='carry'?['좌클릭','던지기','F','내려놓기']:mode==='air'?(p.club?['우클릭','날아차기']:['좌클릭',airKick,'T / Y','점프 회전킥']):
    mode==='fly'?['좌클릭','착지 후 훅']:mode==='finish'?['K','드롭킥','좌클릭','연속 훅','우클릭','가드 유지']:
    mode==='run'?['좌클릭','러닝 스트레이트','Space','점프','Space → 좌클릭','날아차기']:mode==='seat'?['C','일어나기','N','연락처']:
    mode==='coffee'?['좌클릭','마시기 취소']:['Shift','달리기','Space','점프','좌클릭','훅','우클릭','가드 유지','Space → 좌클릭','날아차기']
  for(let i=0;i<5;i++){
   const slot=$('slot'+i)
   slot.hidden=!moves[2*i]
   if(!slot.hidden){$('key'+i).textContent=moves[2*i];$('move'+i).textContent=moves[2*i+1]}
  }
 }
}
function attackBusy(){
 return !p.hp||ended||seated||rise||floors.riding||floors.choosing||drinking||throwTime
}
function controls(touch,area,glazing){
 const action=interaction(),target=closest(),item=nearestItem(),door=floors.near(p.pos)
 const label={escapeGrip:'뿌리치기',grab:'멱살 잡기',letGo:'내려놓기',frontDoor:'문 열기',retry:'다시 시작',stand:'일어나기',hide:'숨기',exit:'나오기',
  street:'건물 밖으로',home:'공동현관 열기',talk:walkHome.active?walkHome.label:'',
  lift:'층 선택',vend:'커피 마시기',sip:'커피 마시기',door:door?.label,drop:'놓기',putClub:p.club?.name+' 놓기',club:action==='club'?weaponName()+' 집기':'',pick:'집기'}[action]
 hudText($('sit'),touch&&action==='pick'&&item?item.label+' 집기':label||'사용')
 $('sit').classList.toggle('interact',!!action&&action!=='vend'&&!drinking)
 hide($('crouch'),!!(seated||rise||floors.riding))
 const chair=nearbyChair()
 hudText($('crouch'),chair?'의자 앉기':crouch?'일어서기':'웅크리기')
 $('crouch').classList.toggle('available',!!chair)
 hide($('seatAction'),touch||(!seated&&!chair)||rise||!!seating)
 hudText($('seatLabel'),seated?'일어나기':'의자 앉기')
 const airKick=canFinish()?'드롭킥':'날아차기'
 const nextPunch=p.swing?.type?.endsWith('훅')?punchStyle({type:'오른훅',beat:((p.swing.beat||0)+1)%4}):''
 if(!collar.target)hudText($('jab'),drinking?.cup===spareCup?'공격':returnReady()?'반격':isBook(holding)?'후려치기':holding?'던지기':air?(p.stationaryJump?'되돌려차기':airKick):p.club?(clubStyle(false)==='overhead'?'내려찍기':'스윙'):nextPunch||(combo?'왼훅':'훅'))
 if(!collar.target)hudText($('special'),holding?'던지기':air?airKick:canThrowBat(p.club)?'던지기':p.club?'바깥 스윙':p.swing?.spin?'뒤돌려차기':p.swing?.dive||canFinish()?'드롭킥':p.sprinting||p.swing?.flyingSide?'날아차기':kneeAvailable(target)?'니킥':'발차기')
 hudText($('jump'),p.swing?.dive&&p.swing.airborne&&p.swing.done&&p.swing.t<.81?'구르기 ×2':air&&advancing()&&elapsed>=nextEvade?'구르기':'점프')
 const prefix=touch?'':'E  '
 function prompt(){
  if(ended)return won?'':playerFell()?'추락 · 다시 출근하기':'체력 소진 · 다시 출근하기'
  if(action==='escapeGrip')return prefix+'뿌리치기'
  if(action==='street'||action==='home'||action==='talk')return prefix+label
  if(walkHome.active)return walkHome.tip
  if(seated)return (touch?'':'C  ')+'의자에서 일어나기'
  if(rise)return '일어나는 중'
  if(floors.riding)return floors.destination+'층 '+departments[floors.destination]+' 이동 중'
  if(action==='grab')return prefix+(grabCandidate()?.name||'')+' 멱살 잡기'
  if(action==='letGo')return collar.releasing?'내려놓는 중':collar.running?(touch?'빠르게 이동 중 · 내려놓기':'빠르게 이동 중 · E 내려놓기'):prefix+collar.target.name+' 내려놓기'
  if(action==='exit'||action==='hide')return prefix+lockers.prompt
  if(action==='lift')return '직진해서 내리기  ·  '+prefix+'층 선택'
  if(floors.boarding)return '탑승 중'
  if(area==='엘리베이터'&&floors.awaitingEntry&&!floors.inCab)return '승강기 안쪽으로 이동하세요'
  if(current===1&&!walkHome.active&&p.pos.z<entrance)return route.prompt(p.pos,touch)
  if(action==='door'){
   if(!door.closing&&obstructingChair(door))return blockedLabel
   if(door.obstructed(p.pos)&&(door.open||door.damaged))return '문에서 한 걸음 물러나세요'
   return prefix+door.name+' · '+door.label+(glazing&&!door.open?'   |   공격으로 깨기':'')
  }
  if(drinking)return '커피 마시는 중'
  if(action==='vend')return p.hp>=p.maxHP?'체력이 가득 찼습니다':prefix+'자판기에서 커피 마시기'
  if(action==='sip')return itemName(holding,staff)+' · '+prefix+'마시기 +'+min(refill,p.maxHP-p.hp)+' HP'
  if(action==='drop'&&isBook(holding))return holding.label+(touch?' · 후려치기 또는 던지기':' · 좌클릭 후려치기　우클릭 던지기')
  if(action==='drop')return itemName(holding,staff)+' · '+(touch?'놓기  /  던지기':'E 놓기　좌클릭 던지기')
  if(floors.inCab&&floors.locked)return '승강기 앞 지원 인력을 제압하세요'
  if(action==='club')return prefix+weaponName()+' 집기'
  if(action==='putClub'&&canThrowBat(p.club))return touch?'휘두르기 · 던지기':'좌클릭 휘두르기　우클릭 던지기'
  if(action==='putClub')return touch?'스윙 두 번 · 내려찍기':'E '+weaponName()+' 놓기　좌클릭 연타 내려찍기　우클릭 바깥 스윙'
  if(action==='pick')return itemName(item,staff)+' · '+prefix+'집기'+(!touch&&!$('next').hidden?'　R 바꾸기':'')
  if(current===1){
   if(exitClear())return route.prompt(p.pos,touch)
   if(securityNotice)return '보안 김 대장  ·  맨손 격투'
   return target?target.name+'  ·  훅':'안내 데스크 뒤쪽으로 이동하세요'
  }
  if(glazing?.pane.damage>0)return '한 번 더 쳐서 유리 깨기'
  if(glazing)return '유리 · 훅 두 번 또는 발차기'
  if(target)return target.name+'　'+(air?airKick:combo?'왼훅':'오른훅')
  if(area==='남자화장실'||area==='여자화장실')return '안쪽 칸이나 출입문 가까이 가세요'
  if(area==='회의실'||area==='탕비실')return '복도로 돌아가세요'
  if(p.pos.z< -7.65&&missions.current?.floor===current)return departments[current]+' 사무실에서 '+missions.current.target+' 찾기'
  if(p.pos.z< -7.65)return area==='승강기 홀'?
   C(yaw)<0?'복도 끝 '+departments[current]:'엘리베이터에 탑승하세요'
   :C(yaw)<0?'직진 · '+departments[current]:'직진 · 엘리베이터'
  return C(yaw)<0?'뒤돌아 복도 출입문으로 이동하세요':'복도 출입문에 다가가세요'
 }
 hudText($('tip'),prompt())
 notifyStory(touch)
 if(!ended&&p.hp){
  if(p.roll)$('tip').textContent='앞구르기'+(p.roll.hits.size?'  ·  '+p.roll.hits.size+'명 다운':'')
  else if(p.dodge)$('tip').textContent=p.dodge.side<0?'왼쪽 회피':'오른쪽 회피'
  else if(p.swing?.batThrow)$('tip').textContent='방망이 던지기'
  else if(p.swing?.book)$('tip').textContent=holding.label+' 후려치기'
  else if(p.swing?.club)$('tip').textContent=weaponSwing(p.club,p.swing.style).label+(clubQueued?'　→　'+weaponSwing(p.club,clubQueued).label:'')
  else if(p.swing?.dive)$('tip').textContent=p.swing.rollOut?'착지 후 앞구르기':p.swing.t>.55?'일어나는 중':p.swing.landed?'드롭킥  ·  동시 다운':'드롭킥'
  else if(p.swing?.flyingSide)$('tip').textContent=queueHook?'착지 후 훅 예약':'한 발 날아차기  ·  '+(touch?'훅':'좌클릭')+'으로 연계'
  else if(p.swing?.spin||p.swing?.type==='날아차기')$('tip').textContent=p.swing.type
 }
 return action
}
// Keep the grip, flight path and landing in frame in the optional side view.
// The bearing follows the player, so a knocked-back target cannot drag the
// camera across the room. If both shoulders are blocked, retain normal view.
const shotFocus=new V(),shotEye=new V(),punchShot=punchCamera(),kickShot=kickCamera(),gripShot=gripCamera(),swingShot=swingCamera(),furnitureShot=furnitureCamera(),sprintShot=sprintCamera()
const shotClear=(from,to)=>walkHome.active?walkHome.clip(from,to):min(floors.clip(from,to),lockers.clip(from,to))
function actionCamera(){
 const s=p.swing,r=p.roll,club=s?.club,high=s?.style==='overhead',fly=s?.type==='날아차기'
 if(floors.riding||floors.choosing||seated||collar.target||drinking||holding||air||dispute.actor)sprintShot.clear()
 else if(sprintShot.apply(camera,p,npcs,elapsed,shotClear,motionCue.view,canSee)){
  punchShot.clear();kickShot.clear();gripShot.clear();swingShot.clear();furnitureShot.clear()
  return true
 }
 if(floors.riding||floors.choosing||seated||collar.target||drinking)furnitureShot.clear()
 else if(furnitureShot.apply(camera,p,holding,reachTime,throwTime,yaw,elapsed,shotClear,motionCue.view)){
  punchShot.clear();kickShot.clear();gripShot.clear();swingShot.clear()
  return true
 }
 if(throwTime||floors.riding||floors.choosing||seated){punchShot.clear();kickShot.clear();gripShot.clear();swingShot.clear()}
 else if(swingShot.apply(camera,p,elapsed,shotClear,motionCue.view)){punchShot.clear();kickShot.clear();gripShot.clear();return true}
 else if(gripShot.apply(camera,p,collar,elapsed,shotClear,motionCue.view)){punchShot.clear();kickShot.clear();return true}
 else if(collar.target){punchShot.clear();kickShot.clear();return false}
 else if(kickShot.apply(camera,p,elapsed,shotClear,motionCue.view)){punchShot.clear();return true}
 else if(punchShot.apply(camera,p,elapsed,shotClear,motionCue.view))return true
 if(s?.type?.endsWith('훅'))return false
 if(!r&&!club&&!fly&&!s?.target&&!s?.dive&&!throwTime)return false
 // Keep the longer backswing in shot without zooming the main view
 // or following the club head frame by frame.
 const wide=club&&s.style!=='overhead'&&fullSwingWeapon(s.weapon)
 const a=p.root.rotation.y,dx=S(a),dz=C(a)
 const tuck=r?T.MathUtils.smoothstep(r.t,.05,.39)*(1-T.MathUtils.smoothstep(r.t,.62,.96)):0
 const arc=high?1-T.MathUtils.smoothstep(s.t,.32,.68):0
 const forward=s?.dive?.44:r?.09:wide?.18:club?(high?.29:.49):fly?.43:throwTime?.23:p.pos.distanceTo(s.target.pos)*.5
 const height=s?.dive?.96-.38*T.MathUtils.smoothstep(s.t,.24,.48)*(1-T.MathUtils.smoothstep(s.t,.64,.92)):r?.912-.41*tuck:high?1.14+.60*arc:club?1.29:fly?1.51:throwTime?1.26:s.leg?1.16:1.51
 const radius=s?.dive?2.39:r?2.11-.62*tuck:wide?2.76:high?2.39+.29*arc:club?2.08:fly?1.88:throwTime?2.16:s.leg?1.62:1.07
 const width=s?.dive?1.55:r?.85:wide?2.12:club?1.38:fly?1.06:.94
 const dist=max(radius,width/(camera.aspect*Math.tan(camera.fov*PI/360)))
 shotFocus.set(p.pos.x+dx*forward,height,p.pos.z+dz*forward)
 for(const side of [s?.side||-1,-(s?.side||-1)]){
  const ahead=dist*(r?.11:club?.22:.39)
  const offset=side*Math.sqrt(dist*dist-ahead*ahead)
  shotEye.set(shotFocus.x+dz*offset+dx*ahead,height+(r?.53:club?.18:.08),shotFocus.z-dx*offset+dz*ahead)
  const clear=shotClear(shotFocus,shotEye)
  if(clear<.76)continue
  camera.position.lerpVectors(shotFocus,shotEye,clear)
  camera.lookAt(shotFocus)
  camera.updateMatrixWorld()
  return true
 }
 return false
}
const beacon=new V()
// Aim at the next reachable doorway. A pointer straight through glass or
// through the side of the lift is especially misleading in the side rooms.
function roomExit(pos){
 const {x,z}=pos
 if(z> -8||z<liftZ-13)return
 if(z> -18){
  if(abs(x)>2.06)return floors.portals[x>0?1:2]
 }else if(abs(x)>3){
  // The inner cubicle and outer washroom doors share a centre line.
  return floors.portals.find(d=>d.cross&&d.z< -18&&Math.sign(d.x)===Math.sign(x)&&
   (abs(x)>5.36?abs(d.x)>5:abs(d.x)<5))
 }
}
function routeHUD(){
 const marker=$('waypoint'),end=$('dayEnd')
 marker.hidden=true;end.hidden=true
 if(walkHome.active||floors.riding||floors.choosing||!p.hp||ended)return
 const {x,z}=p.pos
 if(story.locked||p.swing||p.roll||p.down||collar.target||dispute.actor||lockers.active||furnitureShot.active||sprintShot.active||
    seated||rise||floors.inCab||!$('objective').hidden)return
 const goal=missions.current,here=goal?.floor===current
 if(current!==1){
  const room=roomExit(p.pos)
  const entry=floors.portals[0]
  const door=room||((here?z<entry.z:z>entry.z)?entry:null)
  if(door){
   const near=door.near(p.pos),through=door.open||door.damaged||door.moving&&!door.closing
   const label=room||!here?'복도 출입문':'사무실 출입문'
   if(near&&!through)return waypoint(marker,door.x,door.z,touchControls.matches?'문 열기':'E  문 열기',true)
   if(!near||room)return waypoint(marker,door.x,door.z,near?'복도로 이동':label,true)
  }
  if(!here){
   const floor=(goal?.floor||1)+'층'
   const atLift=z<liftZ-10.5&&abs(x)<1.56
   return waypoint(marker,0,liftZ-14.7,atLift?floor+' · 안으로 이동':floor+'행 엘리베이터',true)
  }
 }
 if(here){
  const target=npcs.find(o=>o.boss&&o.hp)
  if(target&&dist(target)>3.6)waypoint(marker,target.pos.x,target.pos.z,target.name)
  return
 }
 if(z<entrance){
  hudText($('where'),route.region(p.pos))
  $('score').textContent=route.inside?'101호  ·  퇴근 완료':'새봄빌라 101호'
 }
 if(route.inside){
  end.hidden=route.welcome<=0
  return
 }
 if(!exitClear())return
 waypoint(marker,...route.aim(p.pos))
}
function waypoint(marker,gx,gz,label,close=false){
 const {x,z}=p.pos
 const d=hypot(gx-x,gz-z)
 if(!close&&d<1.3)return
 beacon.set(gx,z>entrance?2.19:1.78,gz).project(camera)
 const angle=Math.atan2(gx-x,z-gz)-yaw
 const visible=beacon.z>0&&beacon.z<1&&abs(beacon.x)<.77
 const dir=S(angle)>0?'→':'←'
 hudText(marker,(visible?'':dir+'  ')+label+(d<1.5?'':'  '+Math.round(d)+' m'))
 const left=visible?50+beacon.x*50:S(angle)>0?81:19
 const top=visible?T.MathUtils.clamp(46-beacon.y*50,32,59):39
 marker.style.left='clamp(min(50%, 94px), '+left+'%, max(50%, 100% - 94px))'
 marker.style.top='max('+top+'%, calc(var(--top) + var(--waypoint-clearance)))'
 marker.hidden=false
}
const updateContext=contextHUD($,document.body,()=>{if(ended)location.reload()})
const planar=planarReflections({scene,camera,renderer,glass,windows,compact,mobile:touchGPU,p,npcs})
const visibleOrder=[],markerPoint=new V()
const fieldGuide=$('fieldGuide')
const showPlayTip=tipRotation($('playTip'))
function hide(element,value){
 if(element.hidden!==!!value)element.hidden=!!value
}
function hudText(element,value){
 if(element.textContent!==value)element.textContent=value
}
const tagPosition=new V()
let crowdUntil=-1
function view(){
 vitals()
 score.update(floors.panes,p.pos,yaw,current,floors.riding||floors.inCab||lockers.active,
  current===1&&(walkHome.active||p.pos.z<entrance&&p.pos.z> -65))
 if(elapsed>=coffeeAlertUntil&&!$('cupWarning').hidden)$('cupWarning').hidden=true
 const z=p.pos.z,carZ=z-liftZ,touch=touchControls.matches
 const glazingAhead=!rise&&!seated&&!ended&&floors.glassAt(p.pos,S(yaw),-C(yaw),1.23,1.42,.076)
 const area=floors.zone(p.pos)
 streetBackdrop.visible=current!==1
 showDrop(current,!!fallState||windows.some(w=>w.broken))
 const sealed=floors.riding&&floors.gap(true)===0&&floors.gap(false)===0
 const officeInView=!sealed&&current!==1&&(z> -11.5||C(yaw)<.75||lockers.active)
 room.visible=parked.visible=patches.visible=officeInView&&current!==7
 board.root.visible=officeInView&&current===7
 lockers.root.visible=current!==1
 hudText($('where'),won?'우리 집':walkHome.active?walkHome.area:floors.riding?floors.level+' · 이동 중':floors.floor+'F · '+area)
 if(chainCount&&(elapsed>=chainUntil||ended||floors.riding))resetChain()
 const action=controls(touch,area,glazingAhead)
 const attacking=collar.target||p.sprinting||p.swing||p.roll||p.dodge||air>0||throwTime||(!holding&&furnitureShot.active)||sprintShot.active
 if(!walkHome.active&&!ended&&!story.locked&&attacking&&!holding&&!floors.inCab&&!selected){
  if(!p.roll&&!p.dodge&&!p.swing?.club&&!p.swing?.spin&&p.swing?.type!=='날아차기'&&
     (!action||action==='pick'||action==='club'||action==='putClub'))$('tip').textContent=''
  $('clubMarker').hidden=true
 }
 coffeeUI(touch,action)
 actionHints(touch,action,attacking)
 ui.update()

 const seatMix=seated?1:T.MathUtils.smoothstep(rise,.07,1)
 const turning=rise&&riseTurn&&!reduceMotion.matches?S(PI*rise)**2:0
 const range=frameShoulder(camera,p.pos,yaw,pitch,seatMix,zoom+(1-zoom)*.67*turning,carZ,floors.riding,walkHome.active?walkHome.clip:floors.clip,lockers.clip,motionCue.view)
 if(!cinema||lockers.active){sprintShot.clear();furnitureShot.clear();punchShot.clear();kickShot.clear();gripShot.clear();swingShot.clear()}
 const close=cinema&&!lockers.active&&actionCamera()
 document.body.classList.toggle('sprintShot',close&&sprintShot.active)
 document.body.classList.toggle('furnitureShot',close&&furnitureShot.active)
 document.body.classList.toggle('kickShot',close&&(kickShot.active||gripShot.active||swingShot.active||furnitureShot.active||sprintShot.active))
 if(floors.focus)panelLens.apply(floors.focus,floors.side)
 p.root.visible=floors.focus<.18&&(close||range>.84)
 lockers.view(camera,p,yaw,pitch)
 if(fallState){fallState.frame(camera);p.root.visible=!ended;p.floor.visible=false}
 routeHUD()
 const sel=$('quickItem').hidden?nearestItem():alternativeItem(),mark=$('pick')
 mark.hidden=true
 if(sel&&!attacking&&(action==='pick'||!$('quickItem').hidden)){
  const q=sel.node.position.clone().project(camera)
  if(q.z>0&&q.z<1&&abs(q.x)<.95&&abs(q.y)<.85){
   mark.style.left=(50+q.x*50)+'%';mark.style.top=(50-q.y*50)+'%';mark.hidden=false
  }
 }
 document.body.classList.toggle('talking',!$('notification').hidden)
 // Keep both entrances visible. Expose fixtures before the first opening
 // frame, even if the player is outside or the door reverses mid-slide.
 const wetVisible=wetRoomVisible(floors.portals,camera.position,p.pos,!!fallState)
 floors.interiors.visible=wetVisible
 camera.updateMatrixWorld()
 const currentSpeaker=chat.current?.who
 const hideGuide=!!(touch&&(innerWidth<685||innerHeight<430||!!currentSpeaker||!!attacking||!!chat.current||!$('objective').hidden)||ended||!p.hp||floors.riding||floors.choosing||walkHome.active||lockers.active||phone?.paused||story.phase==='thought')
 const hideDuringDialogue=hideGuide||story.waiting
 if(fieldGuide.hidden!==hideDuringDialogue)fieldGuide.hidden=hideDuringDialogue
 showPlayTip(elapsed,!!(ended||!p.hp||floors.riding||floors.choosing||walkHome.active||lockers.active||
  action==='vend'||drinking||currentSpeaker||attacking||dispute.actor||(!$('objective').hidden&&!($('objective').dataset.mode==='seek'&&innerWidth>=750))||!$('counterKeys').hidden||story.waiting||phone?.paused),touch)
 let used=[]
 let bubbles=0,labels=0
 const cueVisible=!$('objective').hidden
 // Suppress labels at the window instead of drawing names through the warning.
 const edge=ended||fallState||floors.choosing||floors.riding||lockers.active||!p.hp||current===1||z<3.95?null:nearbyOpening()
 const dangerAtEdge=edge&&(collar.target||Math.hypot(edge.x-p.pos.x,edge.z-p.pos.z)<=2.45)
 let threats=0,nearest=null,closest=36
 visibleOrder.length=0
 for(const actor of npcs){
  actor.hudDistanceSq=actor.pos.distanceToSquared(p.pos)
  if(actor.hp&&actor.hudDistanceSq<36&&(actor.count||actor.swing||actor.security&&lobby.active)){
   threats++
   if(actor.hudDistanceSq<closest&&!actor.record.windowGone&&canSee(p.pos,actor.pos)){
    nearest=actor
    closest=actor.hudDistanceSq
   }
  }
  visibleOrder.push(actor)
 }
 battle.update(elapsed,npcs,collar.target||(story.phase==='counter'?kim:nearest),
  ended||!p.hp||story.locked||floors.riding||floors.choosing||!!fallState||lockers.active)
 for(let o of visibleOrder.sort((a,b)=>Number(b===currentSpeaker)-Number(a===currentSpeaker)||Number(b.time>0&&b.count>0)-Number(a.time>0&&a.count>0)||a.hudDistanceSq-b.hudDistanceSq)){
 if(o.street&&!o.count&&Math.abs(o.pos.z-p.pos.z)>21){o.root.visible=o.floor.visible=false;o.tag.hidden=true;continue}
 if(o.record.windowGone){
  o.floor.visible=false;o.tag.hidden=true;o.root.visible=!!o.windowFlight&&!floors.riding
  continue
 }
 // The opaque washroom partitions block all views from the office.
 if(o.pos.z< -18&&o.pos.z> -23&&abs(o.pos.x)>3.55&&!wetVisible){
  o.root.visible=o.floor.visible=false;o.tag.hidden=true;continue
 }
 const local=tagPosition.copy(o.pos).applyMatrix4(camera.matrixWorldInverse)
 if(!officeInView&&o.pos.z> -7.1||floors.riding||o.reinforcement&&floors.ascending&&floors.level!=='3F'){o.tag.hidden=true;o.root.visible=o.floor.visible=false;continue}
 o.floor.visible=true
 const inView=abs(local.x)<Math.max(0,-local.z)/camera.projectionMatrix.elements[0]+1.2
 // The shoulder-view occlusion check uses a different eye distance.
 // Keep the tracked pair visible through the side shot and its follow-through.
 o.root.visible=(close&&(p.swing?.target===o||gripShot.target===o||swingShot.target===o||furnitureShot.target===o||sprintShot.target===o))||inView&&local.z<(lockers.active?-.32:-.82)&&(lockers.active||!(local.z>-range+.32&&abs(local.x)<.56))
 if(o.root.visible&&o.poseLag&&o.hp&&(o.refreshRig||dist(o)<=5||o.count||o.swing)){pose(o,o.poseLag);o.refreshRig=false;o.poseLag=0}
 if(!o.root.visible||close||lockers.active||o.down||!o.hp){if(!o.tag.hidden)o.tag.hidden=true;continue}
 let v=tagPosition.copy(o.pos);v.y=(o===collar.target?2.21:o.role==='clean'?1.86:2.02)-.43*(o.seatBlend||0);v.project(camera)

 let x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
 const speaking=!currentSpeaker&&o.time>0&&o.msg&&bubbles<1
 const brawling=o.count>0||o.security&&lobby.active
 const caption=!currentSpeaker&&!speaking&&o.nickname&&labels<(innerWidth<670?2:3)
 const show=!(touch&&dangerAtEdge&&!collar.target)&&!(touch&&chat.current&&!brawling)&&(o===currentSpeaker||speaking||brawling||caption)&&o.root.visible&&o.hp&&canSee(p.pos,o.pos)&&v.z<1&&v.z>0&&abs(v.x)<.99&&dist(o)<(o.security&&lobby.active?13.2:o.client||o.reinforcement?5.1:5.65)&&v.y<1.01&&v.y>-.96
 hide(o.tag,close||lockers.active||!!o.down||!show)
 if(o.tag.hidden)continue
 const margin=speaking?min(124,innerWidth*.31):caption?min(89,innerWidth*.245):brawling||o.age?86:52
 x=max(margin,min(innerWidth-margin,x))
 const compact=innerHeight<=500
 const narrow=innerWidth<691&&!compact
 const minTag=(!narrow&&abs(x-innerWidth/2)>innerWidth*.27?88:narrow?170:compact?76:116)
 const lower=max(chat.current?minTag:54,$('floorMission').hidden?0:innerWidth<=660?110:touch?64:88)+(speaking?(compact?59:82):caption?49:23)
 if(caption&&!brawling&&(y<lower-21||x<185&&y<202&&p.hp<p.maxHP)){o.tag.hidden=true;continue}
 y=max(lower,y)
 if(touch&&((y>innerHeight-(chat.current?193:118))||y<122&&!!$('hit').textContent&&x<240)){o.tag.hidden=true;continue}
 if(!fieldGuide.hidden&&x+margin>innerWidth-280&&y<296&&o!==currentSpeaker){o.tag.hidden=true;continue}
 if(cueVisible&&abs(x-innerWidth/2)<min(330,innerWidth*.38)+margin&&y<innerHeight*.4+52){o.tag.hidden=true;continue}
 // Keep names and speech out of the optical sight and refill strip.
 if(used.some(([a,b,w])=>abs(a-x)<margin+w&&abs(b-y)<(speaking?94:62))){o.tag.hidden=true;continue}
 used.push([x,y,margin])
 o.tag.style.left=x+'px';o.tag.style.top=y+'px'
 let bubble=o.tag.firstChild;const line=speaking?o.msg:'';if(bubble.textContent!==line)bubble.textContent=line
 if(speaking)bubbles++
 if(caption)labels++
 const note=o.tag.childNodes[3]
 if(note&&note.textContent!==(caption?o.nickname:''))note.textContent=caption?o.nickname:''
 const named=caption?'yes':'no'
 if(o.tag.dataset.named!==named)o.tag.dataset.named=named
 const focus=o===currentSpeaker?'yes':'no'
 if(o.tag.dataset.focus!==focus)o.tag.dataset.focus=focus
 const meter=o.tag.childNodes[2]
 hide(meter,!brawling)
 if(meter.firstChild)meter.firstChild.style.width=o.hp/o.maxHP*100+'%'
 const opening=o.hp&&!o.swing&&o.openUntil>elapsed
 const status=opening?'opening':brawling?'fight':'idle'
 if(o.tag.dataset.status!==status)o.tag.dataset.status=status
 const label=(opening?'빈틈!  ':'')+(o.displayName||o.name)+(brawling?' · '+o.hp+' HP':'')
 if(o.tag.childNodes[1].nodeValue!==label)o.tag.childNodes[1].nodeValue=label
 }
 const falling=windowFallActive()
 const busy=ended||falling||floors.choosing||floors.riding||lockers.active||!p.hp
 updateContext({player:p,level:current,camera,touch,held:collar.target,releasing:collar.releasing,slamming:collar.slamming,throwing:collar.throwing,phase:collar.phase,
  opening:busy?null:edge,
  ready:!!(!collar.slamming&&collar.target&&!collar.releasing&&canWindowThrow()),falling,ended:ended&&!won,fell:playerFell(),busy})
 // Hold the cheaper pass through short gaps between attacks. No target
 // reallocation or shader recompilation when a fighter enters or leaves.
 if(threats>=2)crowdUntil=elapsed+1.25
 const crowded=elapsed<crowdUntil
 refreshSun(elapsed,current,sun.target.position,screenLoop.limited,crowded)
 draw.prepare?.(screenLoop.limited,crowded)
 planar.update(elapsed,current,!busy&&!crowded&&!screenLoop.limited&&!walkHome.active)
 phone?.hud(story.phase,markerPoint.copy(kim.pos).setY(2.13).project(camera),!$('counterKeys').hidden)
 draw(scene,camera)
}
$('voice').onclick=toggleMix
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  pause.show()
  if(!pause.active&&audio?.state==='running')audio.suspend().catch(()=>{})
 }else if(!pause.active&&(audio?.state==='suspended'||audio?.state==='interrupted'))audio.resume().catch(()=>{})
})
let guardPointer=null,guardStart=-Infinity
function raiseGuard(){
 if(!guarded)guardStart=elapsed
 guarded=true
}
$('guard').onpointerdown=e=>{if(guardPointer!==null)return;guardPointer=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);raiseGuard()}
function releaseGuard(e){
 if(e?.pointerId!=null&&guardPointer!==e.pointerId)return
 guardPointer=null;guarded=keys.has('KeyQ')||mouseGuard!==null
}
$('guard').onpointerup=$('guard').onpointercancel=$('guard').onlostpointercapture=releaseGuard
const panelLens=liftLens(camera,liftZ)
const ui=towerUI(floors,{route:missions,travel,reset:resetInput,orient,chime:mechanism,population:occupants.population})
let contactBook
const directory=$('directory'),guide=$('guide')
function help(){
 if(guide.open)return guide.close()
 if(directory.open||floors.choosing||floors.riding)return
 if(document.pointerLockElement)document.exitPointerLock()
 resetInput(true);guide.showModal()
}
$('help').onclick=help
$('closeGuide').onclick=()=>guide.close()
guide.onclose=()=>{
 last=performance.now();$('help').blur?.()
 $('closeGuide').textContent='계속하기 ×'
 $('closeGuide').setAttribute?.('aria-label','닫고 게임 계속하기')
 if(pause.active)$('pauseGuide').focus({preventScroll:true})
}
guide.onclick=e=>{if(e.target===guide)guide.close()}

function visitContacts(){
 if(floors.choosing||floors.riding||directory.open)return
 startAudio()
 if(document.pointerLockElement)document.exitPointerLock()
 resetInput(true)
 contactBook??=mountBook($('book'),()=>audio,()=>directory.close())
 directory.showModal()
}
$('contacts').onclick=visitContacts
directory.onclose=()=>{
 contactBook?.stop()
 $('contacts').blur()
 last=performance.now()
}
function skipKimDialogue(){
 if(openingScreen||pause.active||directory.open||guide.open||ended||current!==3||!p.hp)return
 if(!phone?.paused&&!story.skippable||!story.skip())return
 kim.time=kim.voiceUntil=0;kim.msg=''
 if(phone?.paused)phone.seek()
 else resetInput()
}
$('skipPhone').onclick=$('skipKim').onclick=skipKimDialogue
onkeydown=e=>{
 if(roadLoad||openingScreen||pause.key(e))return
 if((e.code==='Enter'||e.code==='NumpadEnter')&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&
    !directory.open&&!guide.open&&(phone?.paused||story.skippable)){
  e.preventDefault()
  if(!e.repeat)skipKimDialogue()
  return
 }
 if(phone?.paused)return
 if(windowFallActive())return
 if(ended){
  if(!e.repeat&&['KeyE','Enter','Space'].includes(e.code)){e.preventDefault();location.reload()}
  return
 }
 if(directory.open||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.code==='KeyI'&&!e.repeat){e.preventDefault();help();return}
 if(guide.open)return
 if(ui.key(e)||floors.riding)return
 if(e.code==='KeyN'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){visitContacts();return}
 const code=e.code
 if(code==='Space')e.preventDefault()
 if(e.repeat||keys.has(code))return
 keys.add(code)
 switch(code){
  case 'KeyX':chooseFists();break
  case 'KeyF':quickItem();break
  case 'KeyU':weaponKey();break
  case 'KeyR':cycleItem();break
  case 'KeyT':if(air||!reserve.issued)turnStrike();else drinkReserve();break
  case 'KeyY':turnStrike();break
  case 'KeyQ':raiseGuard();break
  case 'KeyK':if(bareHands()&&mouseGuard===null)strike(true);break
  case 'KeyE':if(!seated||ended)interact();break
  case 'KeyC':sitKey();break
  case 'KeyZ':crouchKey();break
  case 'KeyV':toggleView();break
  case 'KeyB':if(!e.ctrlKey&&!e.metaKey&&!e.altKey)toggleView(true);break
  case 'KeyH':drinkCoffee();break
  case 'KeyM':toggleMix();break
  case 'Space':jump();break
  case 'KeyA':case 'KeyD':
   if(taps.double(code,clock()))evade(code==='KeyA'?-1:1)
   break
 }
}
onkeyup=e=>{if(e.code==="KeyQ")guarded=guardPointer!==null||mouseGuard!==null;keys.delete(e.code)}
onblur=clearControls
document.addEventListener('mousemove',e=>{
 // A browser can emit the initial cursor displacement after locking.
 if(pause.active||ended||windowFallActive())return
 if(performance.now()-lockAt<110&&hypot(e.movementX,e.movementY)>85)return
 // Ignore pointer-lock recenter jumps emitted by some browser/window managers.
 if(!directory.open&&!floors.riding&&!floors.choosing&&document.pointerLockElement===canvas&&performance.now()-lockAt>48&&abs(e.movementX)<Math.max(240,innerWidth*.42)&&abs(e.movementY)<Math.max(180,innerHeight*.42)){
  yaw+=e.movementX*.003;pitch=T.MathUtils.clamp(pitch+e.movementY*.002,-.57,.6)}
})
canvas.oncontextmenu=e=>e.preventDefault()
// A tap is a strike, not a short camera drag. Ignore jitter until movement
// passes a single threshold; discard the browser's initial recenter event.
let drag,lockAt=-Infinity
function bareHands(){return !p.club&&!holding&&!collar.target}
function mouseStrike(button){
 // Inventory may change while a pointer is captured. Never convert a
 // previous throw into an unarmed kick when the button is released.
 if(button===2){if(!bareHands())strike(true);return}
 if(button===0)strike(!!air&&bareHands())
}
function releaseMouseGuard(e){
 if(mouseGuard===null||e?.pointerId!=null&&e.pointerId!==mouseGuard)return
 mouseGuard=null
 guarded=keys.has('KeyQ')||guardPointer!==null
}
// Pointer events report only the first down and final up of a mouse
// chord. A left press while RMB remains held still needs its own edge.
document.addEventListener('mousedown',e=>{
 if(e.button===0&&(e.buttons&2)&&mouseGuard!==null&&!openingScreen&&
    (e.target===canvas||document.pointerLockElement===canvas))strike(false)
})
// With two buttons held, pointerup only follows the final release.
document.addEventListener('mouseup',e=>{if(e.button===2)releaseMouseGuard()})
document.addEventListener('pointerlockchange',()=>{
 lockAt=performance.now()
 if(pause.active&&document.pointerLockElement===canvas)document.exitPointerLock()
 if(document.pointerLockElement!==canvas)releaseMouseGuard()
 if(!pause.active&&document.pointerLockElement===canvas&&drag?.mouse&&!drag.guard&&drag.m<7)mouseStrike(drag.b)
 drag=null
})
canvas.onpointerdown=e=>{
 if(pause.active||ended||windowFallActive())return
 const mouse=e.pointerType==='mouse'
 if(drag&&drag.id!==e.pointerId)return
 const guard=mouse&&e.button===2&&bareHands()
 if(guard&&!air&&canManeuver()&&!p.down&&!dispute.actor){
  mouseGuard=e.pointerId
  p.sprinting=false
  taps.clear()
  raiseGuard()
 }
 if(mouse&&document.pointerLockElement===canvas){
  if(!guard)mouseStrike(e.button)
  return
 }
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,b:e.button,m:0,mouse,guard,rate:mouse?.007:lookRate(innerWidth)}
 // A press must enable looking even after leaving a menu or elevator.
 // Retain the captured drag in browsers where pointer lock is refused.
 if(mouse)try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function lookDrag(input,e){
 if(pause.active||ended||windowFallActive()||floors.riding||floors.choosing||document.pointerLockElement)return
 if(input?.id!==e.pointerId)return
 const x=e.clientX-input.x,y=e.clientY-input.y
 if(input.m<7&&hypot(x,y)<7)return
 input.m=7;input.x=e.clientX;input.y=e.clientY
 yaw+=x*input.rate;pitch=max(-.57,min(.6,pitch+y*.004))
}
canvas.onpointermove=e=>lookDrag(drag,e)
canvas.onpointerup=e=>{
 releaseMouseGuard(e)
 if(drag?.id!==e.pointerId)return
 if(drag.mouse&&!drag.guard&&drag.m<7)mouseStrike(drag.b)
 drag=null
}
canvas.onpointercancel=e=>{
 releaseMouseGuard(e)
 if(!e||drag?.id===e.pointerId)drag=null
}
// Act on contact so holding the movement stick cannot suppress a synthetic tap.
$('sit').onpointerdown=e=>{e.preventDefault();interact()}
$('sit').onclick=e=>{if(e.detail===0)interact()}
function toggleView(side=false){
 if(side||cinema)cinema=!cinema
 else closeView=!closeView
 $('view').textContent=cinema?'측면 켬':closeView?'기본 시점':'시점'
}
let cameraPress
$('view').onpointerdown=e=>{cameraPress=e.timeStamp}
$('view').onpointercancel=()=>{cameraPress=undefined}
$('view').onclick=e=>{
 toggleView(cameraPress!==undefined&&e?.timeStamp-cameraPress>=450)
 cameraPress=undefined
}
let stickControl=null
const stick=$('stick')
let stickBox
function joystick(e){
 const {left,top,width=106,height=106}=stickBox
 const input=readStick(e.clientX-left-width/2,e.clientY-top-height/2,width,touchRun)
 touchRun=input.run
 stick.classList.toggle('running',touchRun)
 joyX=input.x;joyY=input.y
 stick.firstChild.style.transform='translate('+joyX*input.travel+'px,'+joyY*input.travel+'px)'
}
stick.onpointerdown=e=>{
 if(stickControl!==null&&stickControl!==e.pointerId)return
 stickControl=e.pointerId
 stickBox=stick.getBoundingClientRect()
 stick.setPointerCapture(e.pointerId)
 joystick(e)
}
addEventListener('resize',()=>{if(stickControl!==null)stickBox=stick.getBoundingClientRect()})
stick.onpointermove=e=>{if(stickControl===e.pointerId&&stick.hasPointerCapture(e.pointerId))joystick(e)}
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(e?.pointerId!=null&&stickControl!==e.pointerId)return
 stickControl=null;joyX=joyY=0;touchRun=false;stick.classList.remove('running');stick.firstChild.style.transform=''}
$('tip').onclick=()=>{
 if($('tip').dataset.rear==='yes')return strike(true)
 if(interaction())return interact()
 if(floors.glassAt(p.pos,S(yaw),-C(yaw),1.23,1.42,.076))return strike(false)
 if(closest())strike(!air&&kneeAvailable(closest()))
}
$('crouch').onpointerdown=sitKey
$('seatAction').onpointerdown=sitKey
$('weaponAction').onpointerdown=weaponKey
$('weaponAction').onclick=e=>{if(e.detail===0)weaponKey()}
$('seatAction').onclick=e=>{if(e.detail===0)sitKey()}
$('drink').onpointerdown=e=>{e.preventDefault();drinkCoffee()}
$('reserveCoffee').onpointerdown=e=>{e.preventDefault();e.stopPropagation?.();drinkReserve()}
$('reserveCoffee').onclick=e=>{if(e.detail===0)drinkReserve()}
$('next').onpointerdown=cycleItem
$('turn').onpointerdown=turnStrike
$('quickItem').onpointerdown=quickItem
$('primary').onpointerdown=interact
$('switchLoot').onpointerdown=cycleItem
for(const id of ['drink','quickItem','primary','switchLoot','turn']){
 $(id).onclick=e=>{if(e.detail===0)$(id).onpointerdown(e)}
}
$('evade').onpointerdown=()=>evade(joyX<-.18?-1:1)
$('jump').onpointerdown=jump
canvas.onlostpointercapture=e=>{
 // Entering pointer lock revokes capture while the button is still down.
 if(document.pointerLockElement!==canvas)canvas.onpointercancel(e)
}
$('jab').onpointerdown=()=>strike(false)
$('special').onpointerdown=()=>strike(true)
const phone=document.querySelector?.('#phoneScene')?phoneScene({
 reset:resetInput,stand,ring:()=>{if(chat.enabled)chatPing(audio)},resume:()=>{last=performance.now()}
}):null
const cover=document.querySelector?.('#boot')
let openingScreen=!!cover
function unlockInGame(){if(!openingScreen)startAudio()}
addEventListener('pointerdown',unlockInGame,true)
addEventListener('keydown',unlockInGame)
let last=performance.now(),resuming=false,endPainted=false
const pause=pauseMenu({$,canvas,clearControls,guide,
 available:()=>!openingScreen&&!phone?.paused&&!directory.open&&!guide.open&&!ended&&p.hp>0,
 audio:()=>audio,mix:toggleMix,enabled:()=>chat.enabled,
 resetClock:()=>{resuming=true}
})
function frame(t){
 if(roadLoad){
  if(roadLoad.complete&&roadLoad.rendered){
   $('roadLoad').hidden=true;roadLoad=null
  }else{
   last=t
   if(!roadLoad.painted){roadLoad.painted=true;roadLoad.until=t+650;requestAnimationFrame(frame);return}
   const stop=performance.now()+7
   if(roadLoad.steps)do{
    const part=roadLoad.steps.next()
    if(part.done){roadLoad.steps=null;break}
    $('roadArea').textContent='가온로 · '+part.value
   }while(performance.now()<stop)
   if(roadLoad.steps||t<roadLoad.until){requestAnimationFrame(frame);return}
   roadLoad.complete=true
   resuming=true
  }
 }
 if(pause.active||phone?.paused||directory.open||guide.open){last=t;requestAnimationFrame(frame);return}
 if(!screenLoop.begin(t)){requestAnimationFrame(frame);return}
 const redrawing=screenLoop.resetTime()
 // The completion card is static. Keep the last 3D frame until resize
 // or restoration instead of rendering the entire office behind it.
 if(ended&&endPainted&&!redrawing&&!screenLoop.repaint){requestAnimationFrame(frame);return}
 if(redrawing||resuming){last=t;resuming=false}
 let rest=min(.19,max(0,(t-last)/1000))*(crashTime>.16?.61:1);last=t
 if(floors.choosing){rest=0;if(current===3&&!pendingLanding)queueWarmup()}
 if(floors.choosing&&!$('liftPanel').hidden&&!redrawing&&!screenLoop.repaint&&!panelLens.dirty(floors.side)){requestAnimationFrame(frame);return}
 // The burst keeps travelling during the brief hold on the contact pose.
 contacts.advance(rest,reduceMotion.matches||floors.riding||floors.choosing||ended)
 // Keep only the portion of this frame spent inside the contact pause.
 const held=min(freeze,rest);freeze-=held;rest-=held
 while(!ended&&rest>.00001){
 const dt=min(.034,rest);rest-=dt;update(dt,rest>.00001)
 if(floors.choosing)break
 if(freeze>0){freeze=max(0,freeze-rest);break}
 }
 // Repaint one atlas per closed-door frame, before the floor switches.
 // Fast travel or a suspended tab still finishes both via setDepartment.
 if(pendingLanding===1&&floors.riding&&!floors.gap(true)&&!floors.gap(false))route.prepare()
 if(landingArt&&floors.riding&&!floors.gap(true)&&!floors.gap(false)){
  const map=landingArt()
  if(map)uploads.upload(map)
  else landingArt=null
 }
 view();screenLoop.end();if(roadLoad?.complete)roadLoad.rendered=true;endPainted=ended;if(!openingScreen)requestAnimationFrame(frame)
}
initialized=true
if(cover){
 const deadline=performance.now()+1800
 while(!linked&&performance.now()<deadline)yield [84,'조명 준비 중',true]
 while(!cityReady&&performance.now()<deadline)yield [86,'창밖 풍경 불러오는 중',true]
 yield [88,'조명과 인물 동작 준비 중',true]
}
// Render the seated player, working colleagues and golf practice on the first paint.
chat.update(0,story,p,kim,npcs,dist,canSee,false,current)
for(const o of all)pose(o,0)
if(cover)yield [90,'첫 화면 그리는 중',true]
last=performance.now()
frame(last)
if(cover){
 // A submitted frame may still be compiling on the graphics thread.
 const sync=glInfo?.fenceSync?.(glInfo.SYNC_GPU_COMMANDS_COMPLETE,0)
 if(sync){
  glInfo.flush()
  while(glInfo.clientWaitSync(sync,0,0)===glInfo.TIMEOUT_EXPIRED)yield [96,'화면 출력 준비 중',true]
  glInfo.deleteSync(sync)
 }
 yield [100,'게임 준비 완료',true]
}
queueWarmup()
let readPractice
if(cover)requestAnimationFrame(()=>showOpening(cover,startAudio,()=>{
 openingScreen=false
 resetInput()
 // A slow GPU should not stretch the pause before the phone rings.
 function cue(){
  if(story.phase!=='thought')return
  if(document.hidden||pause.active||guide.open||directory.open){setTimeout(cue,300);return}
  if(story.notify()){
   chat.update(elapsed,story,p,kim,npcs,dist,canSee,false,current)
   phone?.notify()
  }
 }
 setTimeout(cue,1150)
 last=performance.now()
 requestAnimationFrame(frame)
},{guide,closeGuide:$('closeGuide'),mix:toggleMix,enabled:()=>chat.enabled,
 first:needsPractice,decline:rememberPractice,train:done=>readPractice=practice({screenLoop,root:cover,actor,skyline,renderer,contacts,
  cupModel:items.find(it=>it.kind==='coffee').node,monitorModel:items.find(it=>it.kind==='monitor')?.node,audio,reduceMotion,touch:touchGPU,
  done:()=>{readPractice=null;view();done()}})}))

// Read-only route diagnostics. No simulation or drawing controls.
if(globalThis.location?.search?.includes('playtest=1'))window.inspectRun=()=>({
 training:readPractice?.(),
 mission:missions.index,goal:missions.current,done:missions.done,maxHP:p.maxHP,
 coffees:reserve.count,emergencySip:!!drinking?.reserve,vending:!!drinking?.vending,collapsed:tables.desks.filter(d=>d.collapsed&&!d.inactive).length,
 tool:p.club?.userData.profile||p.club?.userData.kind||'',stroke:p.swing?.style||'',strokeT:p.swing?.t||0,toolHits:p.swing?.trace?.hits.size||0,
 sprint:p.sprinting,pace:p.pace||0,stride:p.stride,runView:sprintShot.active,momentum:!!p.swing?.momentum,
 guarded,cover:p.block||0,guardImpact:p.guardImpact||0,counter:!!p.swing?.counter,canCounter:returnReady(),
 bossState:npcs.filter(k=>k.boss).map(k=>[k.name,k.boss,k.block||0,k.coverUntil>elapsed,k.answerAt>0,!!k.swing?.counter,k.guardImpact||0,k.swing?.type||'',k.swing?.t||0]),
 impactLight:contacts.flash.w,particles:contacts.mesh.geometry.drawRange.count,bookStrike:!!p.swing?.book,batFlight:tossBat.active,hardSlap:!!p.swing?.hardSlap,dive:!!p.swing?.dive,flyingSide:!!p.swing?.flyingSide,finish:!!canFinish(),runT:p.swing?.t||0,runLanded:!!p.swing?.landed,runImpact:kim.flight?.rush||'',
 hips:p.body.position.y,carrying:holding?.kind||holding?.label||'',reachTime,throwTime,furnitureView:furnitureShot.active,
 wreckage:items.filter(it=>it.absent&&it.broken&&furniture(it)).map(it=>it.kind),
 thrownByPlayer:items.find(it=>it.thrower===p&&it.live&&!it.dropped&&furniture(it))?.kind||'',
 toolView:swingShot.active,toolPrompt:nearWeapon()?.node?.name||'',kimVisible:kim.root.visible,
 grip:collar.phase,held:collar.target?.name||'',gripProgress:collar.progress,tumble:kim.tumble||'',
 brokenWindows:windows.filter(w=>w.broken).length,impact:kim.flight?.surface||'',sideView:cinema,
 settled:npcs.filter(o=>!o.hp&&(o.settled||o.rest)).length,
 attackers:staff.filter(o=>o.hp&&o.count).map(o=>[o.name,o.fetchItem?.label,o.holding?.label,o.swing?.type,o.passes||0]),
 thrown:items.filter(it=>it.thrower&&!it.dropped&&!it.debris).map(it=>[it.thrower.name,it.label,it.elapsed]),
 swing:p.swing?.type||'',punch:punchStyle(p.swing),down:!!p.down,busy:!!(p.roll||p.dodge||air),
 x:p.pos.x,z:p.pos.z,yaw,pitch,t:elapsed,hp:p.hp,phase:story.phase,floor:current,action:interaction(),
 choosing:floors.choosing,riding:floors.riding,drinking:!!drinking,
 npcs:npcs.filter(o=>o.hp).map(o=>[o.name,o.pos.x,o.pos.z,o.hp,!!o.security]),street:walkHome.active,won,ended})

// End of game setup
}
bootProgress(buildGame(),document.querySelector?.('#boot'))
