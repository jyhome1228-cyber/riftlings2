import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {equipClub,unequipClub} from './golf.js'

const {sin,cos,PI}=Math
const colours={umbrella:'장우산',mop:'대걸레',baseball:'야구 방망이',bat:'나무 몽둥이',timber:'각목'}

// Each tool is assembled once. Floor copies share the two merged meshes
// and their finishes. Their grip centre is the same origin as the iron.
export function createTool(kind){
 const group=new T.Group(),hard=[],soft=[]
 // The timber and the bat have the same reach, grip and contact trace.
 const profiled=kind==='timber'||kind==='baseball'
 group.userData.kind=profiled?'bat':kind
 if(profiled)group.userData.profile=kind
 group.name=colours[kind]
 const add=(list,geo,color,x=0,y=0,z=0)=>{
  if(geo.index)geo=geo.toNonIndexed()
  const c=new T.Color(color),rgb=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  list.push(geo.translate(x,y,z))
 }
 const ring=(list,col,y,h,a,b=a)=>add(list,new T.CylinderGeometry(a,b,h,14),col,0,y)
 function cord(list,colour,points,radius,n=10){
  const line=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  add(list,new T.TubeGeometry(line,n,radius,6,false),colour)
 }
 if(kind==='umbrella'){
  // Bent beech handle, brass ferrule, pleated canopy, strap and snap.
  ring(hard,0xc0c6c9,-.32,1.025,.009)
  ring(soft,0x503021,.012,.327,.017)
  for(const y of [.151,-.138])ring(hard,0xe7ad54,y,.011,.018)
  const curve=Array.from({length:12},(_,k)=>{
   const a=k*PI/11
   return [.056*(1-cos(a)),.165+.058*sin(a),0]
  })
  cord(soft,0x85482b,[...curve,[.112,.124,0]],.014,22)
  add(hard,new T.SphereGeometry(.014,10,6),0xe5b15c,.112,.124,0)
  ring(soft,0x94303c,-.459,.572,.058,.013)
  for(let i=0;i<10;i++){
   const a=2*PI*i/10
   const fold=new T.ConeGeometry(.024,.591,6,1).rotateX(PI).rotateZ(-.054).translate(.027,-.467,0).rotateY(a)
   add(soft,fold,i%2?0xba3841:0xce4746)
   const rim=new T.SphereGeometry(.009,8,4)
   add(hard,rim,0xd99d56,.043*cos(a),-.171,-.043*sin(a))
  }
  ring(soft,0x522230,-.313,.045,.062,.062)
  add(hard,new T.SphereGeometry(.012,8,5),0xf5c881,0,-.314,.059)
  ring(hard,0xddd5b7,-.758,.044,.016,.011)
  ring(soft,0x242d33,-.814,.072,.012,.009)
 }else if(kind==='mop'){
  ring(hard,0xcadbe1,-.397,1.346,.014,.012)
  ring(soft,0x147577,.204,.185,.02,.019)
  ring(soft,0x0f565f,-.097,.163,.018)
  for(const y of [.29,.124,-.172,-.018])ring(hard,0xebce73,y,.01,.021)
  ring(soft,0x17777a,-1.06,.086,.022,.052)
  ring(hard,0x94afac,-1.103,.035,.052,.074)
  // Long cotton cords follow a deterministic helix then curl in towards
  // the binding. The broad striking surface is visible from every side.
  const yarn=[0xece0c5,0xbeced2,0x73adba,0xe5e2d7]
  for(let j=0;j<24;j++){
   const a=j*PI/12,h=1.224+.053*(.5+.5*sin(7.86*j))
   const leg=(d,y,r)=>[sin(a+d)*r,-y,cos(a+d)*r]
   const width=.103+.026*cos(5.81*j)
   cord(soft,yarn[j%4],[leg(0,1.102,.051),leg(.12,1.165,.083),leg(.21,h-.019,width),leg(.35,h,width-.01),leg(.47,h-.037,width*.48),leg(.42,1.119,.042)],.012,9)
  }
 }else if(kind==='timber'){
  // Planed pine, squared end, taped handle and a pair of red paint marks.
  add(hard,new T.BoxGeometry(.07,.91,.094),0xd99a58,0,-.556)
  for(const j of [-1,1]){
   for(let i=0;i<4;i++){
    const x=(i-1.5)*.015
    cord(hard,i%2?0xbc8041:0xf2bd7c,[[x,-.188,j*.047],[x+.006,-.56,j*.047],[x,-1,j*.047]],.0016,7)
   }
   add(hard,new T.BoxGeometry(.003,.88,.061),0xbd8047,.035*j,-.56)
  }
  for(const y of [-.93,-.875])add(soft,new T.BoxGeometry(.076,.027,.102),0x932f22,0,y)
  ring(hard,0xd1965e,.009,.288,.025,.026)
  for(let i=0;i<14;i++)ring(soft,i%2?0x36404c:0x22262a,.114-i*.018,.02,.027)
 }else if(kind==='baseball'){
  // Maple barrel, dark cup, wrapped handle and two lacquer bands.
  const profile=[[.001,-1.007],[.03,-1.017],[.039,-1.016],[.046,-1.002],[.046,-.74],
    [.041,-.58],[.024,-.33],[.016,-.166],[.016,.104],[.031,.12],[.032,.146],[.024,.154],[.001,.154]]
  add(hard,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),20),0xe4b16d)
  ring(hard,0x7c3430,-1.016,.003,.024)
  for(const y of [-.824,-.875])ring(hard,0x9f231f,y,.021,.0466)
  ring(hard,0x4f241a,-.785,.008,.0465)
  for(let i=0;i<16;i++)ring(soft,i%2?0x19222e:0x303948,.1-i*.018,.019,.0195,.019)
  ring(soft,0xd45329,-.182,.019,.019)
 }else if(kind==='bat'){
  // A tapered hardwood training club, wrapped at the grip; two shared materials.
  const profile=[[.025,.16],[.032,.135],[.018,.105],[.018,-.155],[.027,-.33],[.038,-.54],[.052,-.76],[.055,-.955],[.045,-1.002],[.004,-1.02]]
  add(hard,new T.LatheGeometry(profile.slice().reverse().map(v=>new T.Vector2(...v)),20),0xa66b37)
  for(let i=0;i<14;i++)ring(soft,i%2?0x302a23:0x493b30,.106-i*.019,.019,.0205,.020)
  for(let i=0;i<9;i++){
   const a=i*PI*2/9
   cord(hard,i%3?0xbd834e:0x805027,[[-.026*sin(a),-.33,-.026*cos(a)],[-.043*sin(a+.06),-.64,-.043*cos(a+.06)],[-.054*sin(a+.11),-.93,-.054*cos(a+.11)]],.0016,10)
  }
 }else throw new Error('Unknown tool '+kind)
 for(const pieces of [hard,soft]){
  const finish=pieces===hard?
   new T.MeshPhongMaterial({vertexColors:true,specular:group.userData.kind==='bat'?0x4b2919:0xf9f3df,shininess:group.userData.kind==='bat'?12:51}):
   new T.MeshStandardMaterial({vertexColors:true,roughness:kind==='mop'?.92:.76})
  const part=new T.Mesh(mergeGeometries(pieces),finish)
  part.castShadow=part.receiveShadow=true
  group.add(part)
 }
 return group
}

export function meleeRack(scene,club,clubSpot){
 const records=[{node:club,floor:3,spot:clubSpot}]
 // Slatted holders stay at the entrance when their umbrella is taken.
 const holders=[]
 const wire=new T.MeshPhongMaterial({color:0x33444d,shininess:32})
 const rods=[new T.CylinderGeometry(.106,.112,.028,14).toNonIndexed().translate(0,.014,0)]
 for(let j=0;j<10;j++)rods.push(new T.BoxGeometry(.012,.39,.013).translate(.097,.21,0).rotateY(PI*j/5))
 for(const y of [.053,.396])rods.push(new T.TorusGeometry(.097,.009,5,18).toNonIndexed().rotateX(PI/2).translate(0,y,0))
 const stand=mergeGeometries(rods.map(g=>g.index?g.toNonIndexed():g))
 const mop=createTool('mop'),umbrella=createTool('umbrella'),bat=createTool('bat'),baseball=createTool('baseball')
 for(let floor=1;floor<=6;floor++){
  const office=floor>1
  const node=umbrella.clone()
  node.rotation.z=office?-.083:.079
  node.rotation.y=PI*.12
  node.position.set(office?2.35:2.74,.877,office?-7.56:-31.22)
  const holder=new T.Mesh(stand,wire)
  holder.position.copy(node.localToWorld(new T.Vector3(0,-.806,0))).setY(0)
  holders.push({holder,floor});scene.add(holder,node)
  records.push({node,floor,spot:node.position.clone().setY(0)})
  if(!office)continue
  const tool=mop.clone()
  tool.rotation.z=.125
  tool.position.set(-2.54,1.303,-21.95)
  scene.add(tool)
  records.push({node:tool,floor,spot:new T.Vector3(-2.44,0,-21.95)})
  if(floor===3){
   // A second mop by the office window, away from the golf pickup.
   const spare=mop.clone()
   spare.rotation.x=.17
   spare.position.set(-2.32,1.296,7.50)
   scene.add(spare)
   records.push({node:spare,floor,spot:new T.Vector3(-2.26,0,7.1)})
  }
  // Three reachable spots per office: front aisle, rear aisle, side wall.
  for(const [x,z,a] of [[-.82,5.95,.7],[.82,-5.35,-.8],[-5.65,.2,.12]]){
   const stick=(floor===3&&z===5.95?baseball:bat).clone()
   stick.rotation.set(-PI/2,a,0,'YXZ')
   stick.position.set(x+.42*sin(a),.058,z+.42*cos(a))
   scene.add(stick)
   records.push({node:stick,floor,spot:new T.Vector3(x,0,z)})
  }
 }
 const staffModels={bat:baseball}
 let nearby
 // Crowd skeletons are pooled across floors. Park owned props before
 // rebinding them, but leave dropped weapons where the fight ended.
 function leave(staff){
  for(const o of staff)if(o.staffWeapon&&o.club){
   const node=o.club
   unequipClub(node,scene)
   node.visible=false
  }
 }
 function enter(floor,staff=[]){
  for(const o of staff){
   if(!o.staffWeapon||!o.hp||o.record.disarmed||o.club)continue
   let r=records.find(r=>r.carrier===o.record)
   if(!r){
    const model=staffModels[o.staffWeapon]??=createTool(o.staffWeapon)
    const node=model.clone()
    r={node,floor,spot:new T.Vector3(),carrier:o.record}
    records.push(r)
   }
   equipClub(r.node,o)
  }
  for(const h of holders)h.holder.visible=h.floor===floor
  nearby=records.filter(r=>r.floor===floor)
  for(const r of records)if(r.node.parent===scene)r.node.visible=!r.carrier&&r.floor===floor
 }
 enter(3)
 function closest(pos,clear,range=0){
  let best,near=Infinity
  for(const r of nearby){
   if(r.node.parent!==scene||!r.node.visible)continue
   if(r.node===club){
    // The shaft runs from the grip (local origin) to the iron head.
    // Neither a stored floor location nor detaching a moving club is
    // sufficient to make it collectible.
    if(!club.userData.grounded||!club.children.some(m=>m.visible))continue
    r.spot.set(.03,-.47,0).applyQuaternion(club.quaternion).add(club.position)
    if(r.spot.y<0||r.spot.y>.68)continue
    r.spot.y=0
   }
   const d=pos.distanceToSquared(r.spot)
   const reach=r.node===club?Math.min(range||.9,.9):range||1.42
   if(d>=near||d>=reach*reach||!clear(pos,r.spot,r.node))continue
   best=r;near=d
  }
  return best
 }
 function drop(p,floor,yaw,free){
  const node=p.club,r=records.find(i=>i.node===node)
  if(!r)return
  if(r.carrier){r.carrier.disarmed=true;r.carrier=null}
  unequipClub(node,scene)
  r.floor=floor
  const length=node===club||node.userData.kind==='bat'?1.04:node.userData.kind==='mop'?1.29:.86
  // Try laying the tool along the wall before using a centred drop.
  let angle=PI-yaw,start=.1,ok=false
  for(const offset of [.1,-length*.5]){
   for(const turn of [0,.76,-.76,1.57,-1.57,2.36,-2.36,PI]){
    const a=PI-yaw+turn
    if([0,.24,.5,.75,1].every(u=>free(p.pos.x+sin(a)*(offset+u*length),p.pos.z+cos(a)*(offset+u*length)))){
     angle=a;start=offset;ok=true;break
    }
   }
   if(ok)break
  }
  const dx=sin(angle),dz=cos(angle)
  r.spot.set(p.pos.x+dx*(start+length*.47),0,p.pos.z+dz*(start+length*.47))
  const slope=node===club||node.userData.kind==='bat'?0:node.userData.kind==='mop'?.086:.142
  node.rotation.set(-PI/2-slope,angle,0,'YXZ')
  node.position.set(p.pos.x+dx*start,node===club?.036:node.userData.kind==='bat'?.058:.05,p.pos.z+dz*start)
  node.userData.grounded=true
  enter(floor)
  return r
 }
 return {enter,leave,closest,drop}
}
