import {timing,knuckles,support} from './combat.js'
import {buildFloors} from './floors.js'
import {routing,insults} from './pursuit.js'
import seoul from './seoul.js'
import {portrait,skinMat,fabric} from './human.js'
import {form,panel} from './detail.js'
import {prepare,collapse,simulate,toss,retrieve} from './rag.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id), V=T.Vector3, {sin:S,cos:C,PI,abs,min,max,hypot}=Math
const scene=new T.Scene, camera=new T.PerspectiveCamera(58,1,.04,90), renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement
document.body.prepend(canvas)
function resize(){
 camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(1.45,devicePixelRatio,1100/Math.sqrt(innerWidth*innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
}
resize();onresize=resize
scene.background=new T.Color(0xffedd3)
scene.fog=new T.FogExp2(0xffedd3,.023)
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
const screen=new T.MeshBasicMaterial({map:texture(g=>{
 g.fillStyle='#eff4f5';g.fillRect(0,0,512,512);g.fillStyle='#1c6554';g.fillRect(0,0,512,60)
 g.font='bold 24px Arial';g.fillStyle='white';g.fillText('Q4   /   DESIGN REPORT',22,39)
 for(let j=0;j<16;j++)for(let i=0;i<6;i++){g.strokeStyle='#acbac6';g.strokeRect(15+80*i,84+j*25,80,25);g.fillStyle='#697989';g.fillRect(23+i*80,95+j*25,15+Math.random()*40,5)}
 for(let i=0;i<7;i++){g.fillStyle=i%2?'#397490':'#f4ab5b';g.fillRect(270+i*30,420,20,-Math.random()*170)}
})})
const skyline=new T.TextureLoader().load(seoul)
skyline.colorSpace=T.SRGBColorSpace
const city=new T.MeshBasicMaterial({map:skyline,side:T.DoubleSide,fog:false})
const glass=new T.MeshPhysicalMaterial({color:0xb9dcec,transparent:true,opacity:.074,depthWrite:false,roughness:.14})
const items=[]
let holding=null,throwTime=0,reachTime=0,pendingThrow=false,look=0,tilt=0
const room=group(scene),steel=0x354352,white=0xe6e5df,wood=0xc09971
const box=(...a)=>mesh(room,...a)
box(new T.MeshStandardMaterial({map:carpet,bumpMap:carpet,bumpScale:.003,roughness:.94}),0,-.06,0,14,.12,16)
const plaster=texture(g=>{
 g.fillStyle='#deded9';g.fillRect(0,0,512,512)
 for(let j=0;j<9600;j++){g.fillStyle=j%2?'#34353645':'#ffffff69';g.fillRect(512*Math.random(),512*Math.random(),1+Math.random()*3,1.8)}
 for(let j=0;j<2;j++){g.strokeStyle='#918e88';g.lineWidth=2;g.strokeRect(0,256*j,512,256)}
})
plaster.wrapS=plaster.wrapT=T.RepeatWrapping;plaster.repeat.set(7,8)
const ceiling=new T.MeshStandardMaterial({map:plaster,bumpMap:plaster,bumpScale:.0015})
box(ceiling,0,3.63,0,14,.12,16)
for(let side of [-1,1]){
 box(0xb4baba,side*7,1.8,0,.1,3.6,16)
 box(steel,side*6.93,.08,0,.06,.16,16)
 if(side>0)box(0x858783,0,.35,side*8,14,.7,.1);else for(let k of [-1,1])box(steel,k*4.2,.35,-8,5.6,.7,.1)
 for(let x=-7;x<=7;x+=1.4)if(side>0||abs(x)>1)box(steel,x,2,side*8,.06,3.3,.08)
 for(let j=0;j<7;j++)box(white,0,3.52-j*.085,side*7.93,14,.038,.11)
 const exterior=mesh(scene,city,0,1,side*37,98,39,1,new T.PlaneGeometry())
 exterior.rotation.y=side>0?PI:0
 mesh(scene,glass,0,1.96,side*7.97,13.95,2.72,1,new T.PlaneGeometry()).rotation.y=exterior.rotation.y
 if(side>0)for(let i=-4;i<=4;i++){
 const x=i*5.3+1.4,base=-5-3*C(i*4),z=side*(21+S(i*6)*6)
 box(0x596572,x,base-5,z,3.5,10,3.7)
 box(0x84909a,x+.56,base+.35,z,1.2,.69,1.2)
 for(let y=0;y<9;y++)box(0x273a51,x,base-.55-y*.85,z-side*1.86,3.38,.61,.03)
 }
}
const veneer=texture(g=>{
 g.fillStyle='#c29f79';g.fillRect(0,0,512,512)
 for(let i=0;i<1800;i++){g.fillStyle=i%2?'#74462617':'#fff1cc18';g.fillRect(Math.random()*512-140,Math.random()*512,Math.random()*370,1)}
})
const oak=new T.MeshStandardMaterial({map:veneer,roughness:.59})
for(let x=-6;x<=6;x+=2){
 box(0x949995,x,3.555,0,.025,.025,16)
 for(let z=-6;z<=6;z+=3){
 box(steel,x,3.546,z,1.32,.048,.53)
 box(white,x,3.522,z,1.29,.025,.51)
 for(let u of [-1,1])box(new T.MeshBasicMaterial({color:0xfffdf4}),x,3.503,z+.116*u,1.2,.018,.193)
 }
 if(x%4===0)for(let z of [-4,2]){
 box(0x858b91,x+.8,3.53,z,.9,.05,.59)
 for(let j=0;j<15;j++)box(white,x+.8,3.494,z-.25+j*.036,.82,.028,.017)
 }
}
for(let z=-7;z<=7;z++)box(0x949995,0,3.555,z,14,.025,.02)
const blocks=[]
function chair(x,z){
 box(steel,x,.48,z,.5,.09,.46);box(steel,x,.79,z+.21,.49,.62,.069)
 for(let j=0;j<9;j++)box(0x596475,x,.63+.05*j,z+.249,.41,.022,.01)
 box(steel,x,.25,z,.07,.43,.07)
 for(let i of [-1,1]){box(steel,x+i*.27,.67,z,.045,.04,.34);box(steel,x+i*.26,.56,z,.03,.2,.05);box(steel,x,.07,z,.64,.045,.075).rotation.y=i*.8}
}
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
 if(!flat){b.rotation.set(-PI/2,PI/2,0,'YXZ');b.rotation.z=PI/2}
 else b.rotation.y=.22
 batch(b);b.children.forEach(m=>{m.castShadow=true;m.receiveShadow=true})
 items.push({node:b,label:'책',title:titles[i]})
}
function desk(x,z){
 blocks.push([x,z,1.03,.49])
 box(oak,x,.755,z,2.06,.055,.98)
 box(0x845e42,x,.734,z+.49,2.06,.009,.008)
 box(steel,x,.677,z-.26,1.87,.071,.26)
 for(let k=0;k<3;k++){
 box(0xd4d4cd,x+.65,.156+.204*k,z+.109,.46,.195,.69)
 box(steel,x+.65,.197+.204*k,z+.46,.16,.024,.014)
 }
 box(0x202b37,x,.812,z+.21,.546,.018,.198)
 for(let j=0;j<5;j++)for(let k=0;k<15;k++)box(0x465361,x-.245+k*.035,.826,z+.139+j*.035,.031,.012,.03)

 for(let i of [-1,1])box(white,x+i*.94,.37,z,.06,.74,.88)
 box(0x537080,x,.97,z-.47,2.04,.51,.05)
 box(steel,x,.8,z-.18,.32,.03,.22);box(steel,x,.95,z-.2,.055,.31,.06)
 box(0x202730,x,1.21,z-.2,.85,.515,.055);box(screen,x,1.21,z-.169,.81,.475,.01)
 box(steel,x,.801,z+.21,.53,.03,.188)
 for(let j=0;j<5;j++)box(0x687583,x,.818,z+.14+j*.034,.5,.006,.024)
 oval(room,steel,x+.38,.805,z+.23,.08,.05,.12)
 const file=group(scene,x-.68,.825,z+.07)
 mesh(file,white,0,0,0,.29,.066,.37)
 mesh(file,0x314965,0,.036,0,.304,.009,.38)
 mesh(file,0xf0ece7,0,.042,0,.16,.005,.067)
 items.push({node:file,label:'서류철'})
 for(let j=0;j<3;j++)box([0xffdb70,0xb9ddd0,0xf3ab8d][j],x-.7+j*.137,1.06,z-.435,.116,.117,.009).rotation.z=.095*S(j+x)


 for(let i=0;i<4;i++)book(x+.62+.061*i,.916,z-.281,i,false)
 book(x+Math.sign(-x)*.866,.814,z+.307,Math.abs(Math.round(z*2))%4,true)
 const cup=group(scene,x+.68,.86,z+.21)
 mesh(cup,x>0?0xcedbe0:0x9f4531,0,0,0,.14,.155,.14,new T.CylinderGeometry(.5,.44,1,20))
 oval(cup,0x392619,0,.078,0,.124,.005,.124)
 mesh(cup,x>0?0xcedbe0:0x9f4531,.076,.008,0,.043,.046,.04,new T.TorusGeometry(1,.21,7,18))
 items.push({node:cup,label:'머그컵'})

}
for(let x of [-4.25,-2.17,2.17,4.25])for(let z of [-4.8,-1.35,2.1,5.55]){
 desk(x,z);chair(x,z+.95);blocks.push([x,z+.95,.25,.24])
}
for(let side of [-1,1]){
 for(let j=-3;j<=3;j++){
 let z=j*1.15;box(white,6.65*side,.66,z,.58,1.32,1.13)
 for(let k of [-1,1]){box(0xc3c7c7,6.35*side,.66,z+k*.28,.025,1.27,.54);box(steel,6.32*side,.89,z+k*.08,.025,.15,.025)}
 }
 for(let z of [-6,0,6]){
 let x=6.15*side,y=z===0?1.32:0
 box(white,x,y+.24,z,.42,.48,.42)
 for(let j=0;j<16;j++)oval(room,j%2?0x296048:0x517945,x+.18*S(j*4),y+.74+j*.026,z+.18*C(j*4),.13,.76,.17).rotation.z=S(j*4)*.84
 }
}
// Batch fixed geometry and each rigid limb separately.
function batch(root){
 const sets=new Map
 for(const m of [...root.children])if(m.isMesh){
 m.updateMatrix();let geo=m.geometry.clone().applyMatrix4(m.matrix)
 if(!sets.has(m.material))sets.set(m.material,[])
 sets.get(m.material).push(geo);root.remove(m)
 }
 for(const [mat,gs] of sets)root.add(new T.Mesh(mergeGeometries(gs),mat))
}
batch(room)
const floors=buildFloors(scene,mesh,batch,city,steel,white,oak)
prepare(blocks,floors.solids)
const pursue=routing(blocks)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
sun.castShadow=true
sun.position.set(-4,7,-5)
sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:1536)
Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:28})
sun.shadow.normalBias=.012;sun.shadow.bias=-.00025
room.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=m.material!==ceiling&&m.material.color.getHex()!==white&&m.material.color.getHex()!==0xb4baba&&!m.material.isMeshBasicMaterial}})
for(let z of [-4,3])scene.add(put(scene,new T.PointLight(0xffeed3,6,7),0,3.29,z))
scene.children.find(l=>l.isHemisphereLight).intensity=1.26
const shadow=new T.MeshBasicMaterial({map:texture(g=>{
 let d=g.createRadialGradient(256,256,0,256,256,256);d.addColorStop(0,'#111a29aa');d.addColorStop(1,'#111a2900');g.fillStyle=d;g.fillRect(0,0,512,512)
}),transparent:true,depthWrite:false})
for(let [x,z,w,d] of blocks)mesh(scene,shadow,x,.003,z,w*3.6,1,d*4,new T.PlaneGeometry().rotateX(-PI/2)).scale.set(w*3.6,d*4,1)
function actor(i,name,x,z,maxHP,coat,line){
 const root=group(scene,x,0,z),body=group(root,0,.91),torso=group(body),head=group(torso,0,.58)
 coat=fabric(coat);const skin=skinMat([0xe2aa88,0xcc9576,0xeabc9f][i%3]),hair=[0x211d20,0x443c39,0x322521][i%3],pants=fabric(i?0x303845:0x162337)
 const blob=(...a)=>oval(torso,...a)
 blob(pants,0,.015,0,.39,.23,.273)
 form(torso,coat,[[-.068,.202,.148],[.06,.206,.151],[.19,.181,.137],[.41,.222,.153],[.515,.245,.133],[.57,.177,.093],[.58,.074,.076]])
 for(const j of [-1,1]){
 mesh(torso,coat,j*.144,.113,.107,.111,.033,.013).rotation.y=j*.49
 mesh(torso,0x202834,j*.139,.134,.111,.105,.006,.011).rotation.y=j*.49

 }
 mesh(torso,0xd2d9df,.143,.426,.121,.093,.018,.014).rotation.y=.48
 mesh(torso,0x202736,0,.267,-.144,.003,.48,.004)
 blob(coat,0,.51,0,.49,.132,.256)
 const shirt=fabric(0xece9e3),tie=fabric(i%2?0x662d35:0x283451)
 oval(torso,skin,0,.59,-.012,.131,.189,.129)
 form(torso,shirt,[[.527,.093,.088],[.578,.079,.082],[.599,.075,.077]])
 panel(torso,shirt,[[[-.087,.565,.095],[.087,.565,.095]],[[-.085,.495,.146],[.085,.495,.146]],[[-.057,.42,.157],[.057,.42,.157]],[[-.003,.282,.156],[.003,.282,.156]]])
 panel(torso,tie,[[[-.027,.555,.112],[.027,.555,.112]],[[-.012,.518,.149],[.012,.518,.149]],[[-.023,.411,.164],[.023,.411,.164]],[[-.014,.307,.16],[.014,.307,.16]]])
 for(let j of [-1,1]){
 const strip=(mat,rows)=>panel(torso,mat,rows.map(([y,x1,z1,x2,z2])=>[[x1*j,y,z1],[x2*j,y,z2]]))
 strip(shirt,[[.593,.006,.078,.066,.054],[.556,.017,.119,.096,.087],[.49,.049,.157,.052,.156]])
 strip(coat,[[.581,.066,.065,.075,.058],[.518,.071,.144,.154,.113],[.495,.064,.15,.109,.135],[.488,.061,.154,.153,.122],[.38,.028,.163,.09,.149],[.234,-.01,.15,-.007,.15]])
 }
 for(let j=0;j<2;j++)blob(0x1d2632,0,.154+j*.078,.142,.019,.019,.012)
 oval(head,skin,0,.026,-.013,.12,.132,.121)
 const expression=portrait(head,i,skin,hair)
 let limbs=[]
 for(let j of [-1,1]){
 let arm=group(torso,j*.218,.505,0),elbow=group(arm,0,-.31),hand=group(elbow,0,-.29)
 let thigh=group(body,j*.108,0),knee=group(thigh,0,-.432)
 for(let [node,color,length,width] of [[arm,coat,.31,.154],[elbow,coat,.279,.125],[thigh,pants,.43,.196],[knee,pants,.41,.151]]){
 mesh(node,color,0,-length/2,0,width,length,width,new T.CylinderGeometry(.51,.412,1,12))
 oval(node,color,0,0,0,width,width,width)
 }
 mesh(elbow,white,0,-.277,0,.102,.027,.102,new T.CylinderGeometry(.5,.47,1,16))
 oval(hand,skin,0,-.05,0,.062,.122,.092);const fingers=group(hand,0,-.09,0)
 for(let f=0;f<4;f++){
 const z=(f-1.5)*.022,length=[.079,.089,.082,.064][f]
 oval(fingers,skin,0,-.016,z,.024,.054,.022)
 oval(fingers,skin,-j*.007,-.015-length*.53,z,.021,length*.7,.019).rotation.z=-j*.24
 }
 for(let f=0;f<3;f++)oval(elbow,0x202534,j*.058,-.248+f*.021,0,.009,.014,.014)
 mesh(knee,pants,0,-.195,.068,.004,.34,.009).rotation.x=.03
 oval(hand,skin,-j*.028,-.064,.049,.047,.093,.04)
 const shoe=group(knee,0,-.417,0)
 oval(shoe,0x191d24,0,0,.065,.15,.115,.285)
 oval(shoe,0x0f1218,0,-.039,.064,.154,.041,.288)
 oval(elbow,coat,0,-.012,0,.138,.135,.135)
 oval(knee,pants,0,.012,0,.174,.15,.174)
 limbs.push({shoe,j,arm,elbow,hand,fingers,thigh,knee})
 }
 root.traverse(n=>{if(n.isGroup)batch(n)})
 root.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true});const tag=document.createElement('div');tag.className='tag';document.body.append(tag)
 tag.innerHTML='<span></span>'+name+'<i><em></em></i>'
 if(!i)tag.hidden=true;const floor=mesh(scene,shadow,x,.009,z,1.13,.75,1,new T.PlaneGeometry());floor.rotation.x=-PI/2
 return {expression,root,body,torso,head,limbs,tag,floor,pos:root.position,name,i,hp:maxHP,maxHP,line,home:z,phase:0,hit:0,cd:0,count:0,fall:0,time:0}
}
const p=actor(0,'박 대리',-2.17,3.05,100,0x243958,'')
const npcs=['김 부장','이 사원','최 과장','한 대리','정 차장','윤 사원','오 팀장'].map((n,i)=>actor(i+1,n,[0,.4,-3.3,3.4,-5.1,5.2,.1][i],[1.23,-3.3,.22,.23,-3,-3,5.1][i],[120,60,100,80,110,70,100][i],[0x505760,0x93aabb,0x735b50,0x60817b,0x4b5064,0xac8b72,0x495a6a][i],['박 대리, 오늘 야근 가능하지?','저 먼저 갈게요!','최종본 다시 주세요.','점심값 보내셨죠?','보고서 어디까지 됐어요?','단톡 봤어요?','회의 딱 5분만!'][i]))
const staff=npcs.slice(),guards=[]
let guarded=false,engaged=false,gunMode=false,fireWait=0,chainKick=false,rounds=12,reload=0
const all=[p,...npcs],keys=new Set
function pistol(o){
 const hand=o.limbs[0].hand
 o.gun=group(hand,0,-.083,0)
 mesh(o.gun,0x232b36,0,-.079,0,.047,.222,.062)
 mesh(o.gun,0x141c24,0,-.018,.053,.04,.062,.134).rotation.x=-.18
 mesh(o.gun,0xc3ced6,0,-.175,-.03,.015,.03,.007)
 o.muzzle=group(o.gun,0,-.206,0)
}
function armLobby(){
 gunMode=true;pistol(p);holding=null
 // Once the car leaves, the office is unreachable. Release unique GPU geometry.
 for(const obj of [room,...staff.map(o=>o.root),...items.map(it=>it.node)]){
 obj.visible=false
 obj.traverse(m=>{if(m.geometry&&m.geometry!==cube&&m.geometry!==ball)m.geometry.dispose()})
 }
 sun.position.z=-27;sun.target.position.z=-22;scene.add(sun.target)
 renderer.renderLists.dispose()
 for(const [i,x,z] of [[1,-1.34,-23],[2,1.54,-25.1],[3,.05,-27.6]]){
 let o=actor(i,'보안 '+i+'팀',x,z,75,0x1f3345,'')
 pistol(o);o.security=true;o.cd=1.3+i*.65;o.tag.hidden=true
 guards.push(o);npcs.push(o);all.push(o)
 }
}
const traces=[]
function fire(from,to){
 const start=from.muzzle.getWorldPosition(new V()),end=to?to.pos.clone().setY(1.35):start.clone().addScaledVector(new V(S(yaw),.14-pitch,-C(yaw)),15)
 const line=new T.Line(new T.BufferGeometry().setFromPoints([start,end]),new T.LineBasicMaterial({color:0xffcf73}))
 scene.add(line);traces.push({line,time:.088});from.kickback=.14;impact(true)
 if(to&&to.hp&&floors.clear(from.pos,to.pos))damage(from,to,'사격')
}
let aimTarget=null
function acquire(){
 const valid=guards.filter(o=>o.hp&&floors.clear(p.pos,o.pos)).map(o=>{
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
 if(o.swing)return
 face(o,p)
 const d=dist(o),clear=floors.clear(o.pos,p.pos)
 o.moving=false
 if(clear&&o.cd<0&&p.hp&&engaged){
 fire(o,p);o.cd=2.3+.17*o.i;o.msg=['','멈춰!','여기다!','지원 요청!'][o.i];o.time=.91
 }
 if(d>5&&p.pos.z< -16.5){
 const a=o.root.rotation.y
 move(o,S(a)*dt*.86,C(a)*dt*.86);o.moving=true
 }
}
let air=0,combo=0,queueHook=false,crouch=false,cinema=false,seatX=-2.17,seatZ=3.05,exitX=-.63;let seated=true,rise=0,yaw=0,pitch=.19,joyX=0,joyY=0,freeze=0,shake=0,elapsed=0,notice=0,audio,ended=false
p.root.rotation.y=PI
function sitKey(){
 if(floors.riding)return
 if(seated||ended)return stand()
 if(air||rise||p.swing||holding||throwTime)return
 let near=blocks.filter(b=>b[2]===.25).find(([x,z])=>hypot(x-p.pos.x,z-p.pos.z)<1.18)
 if(!near){crouch=!crouch;return}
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
 function valid(x,z){return floors.valid(x,z)&&(o===p||o.security||z> -7.5)&&(!o.security||z< -16.7)&&!blocks.some(([a,b,w,h])=>abs(x-a)<w+.21&&abs(z-b)<h+.2)&&!all.some(k=>k!==o&&k.hp&&hypot(x-k.pos.x,z-k.pos.z)<.48)}
 if(valid(v.x+x,v.z))v.x+=x
 if(valid(v.x,v.z+z))v.z+=z
}
const dist=o=>o.pos.distanceTo(p.pos)
function closest(){return npcs.filter(o=>o.hp&&dist(o)<1.38).sort((a,b)=>dist(a)-dist(b))[0]}
function face(o,k){o.root.rotation.y=Math.atan2(k.pos.x-o.pos.x,k.pos.z-o.pos.z)}
function jump(){
 if(seated)return stand()
 if(!air&&!rise&&p.hp){air=.72;queueHook=false;crouch=false;combo=0}
}
// Keep the displayed move through a short recoil so touch and mouse agree.
let kneeLock=null,kneeUntil=0
function kneeAvailable(target){
 if(!target)return false
 if(dist(target)<.75){kneeLock=target;kneeUntil=elapsed+.24;return true}
 return target===kneeLock&&dist(target)<.86&&elapsed<kneeUntil
}
function attack(kick){
 if(seated||ended)return stand()
 if(!p.hp||rise||throwTime||floors.riding)return
 p.combatUntil=elapsed+2.2
 if(gunMode&&!kick&&!air)return shoot()
 if(holding&&!kick){grab();return}
 if(p.swing&&air&&!kick&&!p.swing.leg){p.swing=null;queueHook=false}
 if(p.swing){if(kick&&!p.swing.leg)chainKick=true;else if(!kick&&p.swing.type==='오른훅')queueHook=true;return}
 crouch=false
 const type=air?'날아차기':kick?(kneeAvailable(closest())?'니킥':'발차기'):combo>0?'왼훅':'오른훅'
 const leg=type.endsWith('차기')||type==='니킥'
 const target=npcs.filter(o=>o.hp&&dist(o)<(air?2.18:leg?1.64:1.35)).sort((a,b)=>dist(a)-dist(b))[0]
 if(target)face(p,target)
 else p.root.rotation.y=PI-yaw
 if(air)air=Math.max(air,.48)
 combo=0
 p.swing={type,target,t:0,duration:leg?.56:.39,leg,side:type==='왼훅'?1:-1}
}
function nearestItem(){
 return items.filter(it=>!it.b||it.b.velocity.length()<.5).map(it=>[it,it.node.position.distanceTo(p.pos.clone().setY(.78))]).filter(([,d])=>d<1.6).sort((a,b)=>a[1]-b[1])[0]?.[0]
}
function grab(){
 if(seated||rise||p.swing||throwTime||!p.hp)return
 if(holding){if(reachTime>0){pendingThrow=true;return}throwTime=.54;return}
 const it=nearestItem()
 if(!it){$('hit').textContent='물건에 더 가까이 가세요';notice=.85;return}
 if(it.b)retrieve(it.b)
 it.b=null;holding=it;reachTime=.78
 it.start=it.node.position.clone();it.rot=it.node.quaternion.clone()
}
function updateItems(dt){
 if(holding){
 const hand=p.limbs[0].hand
 reachTime=max(0,reachTime-dt)
 const lift=T.MathUtils.smoothstep(.78-reachTime,.31,.64)
 const dest=hand.localToWorld(new V(.03,-.065,holding.title?.054:0))
 holding.node.position.lerpVectors(holding.start,dest,lift)
 holding.node.position.y+=.103*S(lift*PI)
 const rot=new T.Quaternion().setFromEuler(new T.Euler(holding.title?-.29:0,p.root.rotation.y,holding.title?-.1:0,'YXZ'))
 holding.node.quaternion.slerpQuaternions(holding.rot,rot,lift)
 if(!reachTime&&pendingThrow){pendingThrow=false;throwTime=.54}
 throwTime=max(0,throwTime-dt)
 if(!p.hp||throwTime>0&&throwTime<.23){
 const dir=new V(S(yaw),.19-pitch*.6,-C(yaw)).normalize()
 holding.b=toss(holding.node,dir.multiplyScalar(p.hp?10:0))
 holding.live=true;holding=null;pendingThrow=false;reachTime=0
 }
 }else throwTime=max(0,throwTime-dt)
 for(let it of items){
 if(!it.b)continue
 const pos=it.node.position
 pos.copy(it.b.position);it.node.quaternion.copy(it.b.quaternion)
 if(!it.live)continue
 if(pos.y<.27||it.b.velocity.length()<2){it.live=false;continue}
 for(const npc of npcs)if(npc.hp&&pos.y<1.91&&hypot(npc.pos.x-pos.x,npc.pos.z-pos.z)<.43){
 damage(p,npc,'던지기');it.b.velocity.scale(-.21,it.b.velocity);it.live=false;break
 }
 }
 $('grab').textContent=holding?'던지기':nearestItem()?.label||'집기'
}
function impact(low){
 if(!audio)return
 const n=audio.createBuffer(1,9600,48000),data=n.getChannelData(0)
 for(let j=0;j<data.length;j++){
 let t=j/48000
 data[j]=.6*S(2*PI*(low?94:144)*t/(1+6*t))*Math.exp(-21*t)+(Math.random()-.5)*Math.exp(-(low?85:49)*t)
 }
 const src=audio.createBufferSource();src.buffer=n;src.connect(audio.destination);src.start()
}
function damage(o,k,type){
 const defended=k!==p&&k.block>.68&&!k.swing&&type.endsWith('훅')&&k.count>0
 const blocked=defended||type!=='사격'&&k===p&&guarded&&!p.swing
 const amount=blocked?1:o===p?({'오른훅':16,'왼훅':19,'니킥':22,'발차기':24,'날아차기':32,'던지기':18,'사격':26})[type]:5+o.i
 k.hp=max(0,k.hp-amount);k.hit=blocked?.12:.34;k.react=type;k.count++;k.time=2.3
 const lines=[
 ['이 자식아, 지금 뭐 해!','야, 이게 미쳤나!','인사팀 불러!','아오, 허리야!'],
 ['이 시X로미!','아 씨, 개아프잖아!','와 미친, 또 때려?','야, 너 퇴사하냐?!','진짜 개빡치네!'],
 ['아, 씨X! 깜짝이야!','미쳤냐고!','너 오늘 끝났어!','하… 돌겠네, 진짜.'],
 ['아오, 이 또라이야!','야! 안경 날아가잖아!','그만해, 이 자식아!','경비실이죠?!'],
 ['야, 이 양반아!','뭐 하는 짓이야!','아, 젠장!','책상 다 부서지겠다!'],
 ['아, 뭐야 이 미친놈아!','개황당하네, 진짜!','너 단톡방에 뜬다!','야, 이 시X로미!'],
 ['박 대리, 돌았어?!','씨익… 한 번 더 해 봐!','아, 이 자식이!','회의 취소야!']]
 const choices=lines[k.i-1]||lines[0]
 k.msg=choices[(k.count-1)%choices.length]
 if(type==='날아차기')k.msg='뭐야, 이 미친놈이 날아오네!'
 const a=o.root.rotation.y
 k.pushAngle=a;k.recoil=type==='사격'?.012:blocked?.036:type.endsWith('차기')?.33:type==='니킥'?.23:.11
 shake=blocked?.014:.044;freeze=blocked?.026:type.endsWith('차기')?.072:.048;impact(type.endsWith('차기')||type==='니킥')
 $('hit').textContent=(k===p?'피격':type)+'  −'+amount;notice=.53
 if(blocked)$('hit').textContent='가드  −1'
 if(k.security)k.msg=k.hp>30?'접근 금지!':'지원 요청!'
 if(k===p){$('damage').style.opacity=1;setTimeout(()=>$('damage').style.opacity=0,135)}
 if(!k.hp){k.swing=null;collapse(k,a)}
}
function pose(o,dt){
 const {root,body,head,torso,limbs,swing}=o
 const seat=o===p?(seated?1:T.MathUtils.smoothstep(rise,.52,.92)):0, walk=(o.stride||0)*S(o.phase),r=S(PI*Math.pow(1-o.hit/.34,.49))
 const squat=o===p&&crouch?1:0;const f=o.fall,tw=swing?.t||0, power=swing?min(1,tw/.43,(1-tw)/.57):0
 const kneeStrike=swing?.type==='니킥',leg=swing?.leg,side=swing?.side??-1,fly=swing?.type==='날아차기'
 const lift=o===p?Math.max(0,air*(.72-air)*4.75):0
 const wind=swing?S(PI*min(1,tw/.34)):0
 const gait=o.stride||0
 const effort=timing(tw)
 const stanceTarget=!seat&&!rise&&!lift&&!o.security&&!gunMode&&!holding&&(swing||guarded||o.count&&dist(o)<2.3||o===p&&elapsed<(p.combatUntil||0))
 o.stance=T.MathUtils.damp(o.stance||0,stanceTarget?1:0,10,dt)
 const base=o.stance*(1-gait*.94)
 const weightShift=leg?-side*effort:side*(wind*.65-effort*.36)
 const sway=o.stance*S(elapsed*4.6+o.i)
 const recoil=o.react==='왼훅'?-1:1
 body.position.y=.91-.29*squat-.36*seat+.019*abs(walk)+.004*S(elapsed*3+o.i)+lift
 body.position.y-=base*(.048+.016*wind+.007*sway)+.031*r
 body.position.x=.024*gait*C(o.phase)+.086*weightShift+.018*sway
 body.rotation.set(0,-walk*.096-side*.19*effort+side*.12*wind,.035*gait*C(o.phase)-.064*weightShift)
 torso.rotation.set(.31*squat+.06*seat+(['발차기','니킥'].includes(o.react)?.49:-.19)*r+(leg?(kneeStrike?-.08:-.34):.11)*effort+.08*gait,-side*(.47*effort-.45*wind)+walk*.19,-.12*side*effort)
 head.rotation.set(-.23*r+.08*effort,.85*r*recoil-torso.rotation.y*.58,.28*r*recoil)
 torso.rotation.y+=.13*base+.19*r*recoil
 torso.rotation.z+=.14*r*recoil
 torso.rotation.x+=.13*base+.035*sway
 head.rotation.x+=.085*base
 if(o===p){
 const weight=1-effort,stretch=S(PI*reachTime/.78)
 torso.rotation.y+=look*.29*weight
 torso.rotation.x+=stretch*.51+.4*S(PI*min(1,(1-rise)/.53))
 if(rise){torso.rotation.y+=Math.sign(seatX)*.47*S(PI*rise);body.position.y+=.023*abs(S(4*PI*rise))}
 if(throwTime)torso.rotation.y+=.42*S(2*PI*throwTime/.54)
 head.rotation.y+=look*.65*weight
 head.rotation.x+=tilt*.8*weight+stretch*.27
 }
 const guard=(o===p?guarded&&!p.swing&&!holding&&!gunMode:o.count>0&&!swing&&!o.security&&o.cd>.42)&&!seat
 o.block=T.MathUtils.damp(o.block||0,guard?1:0,18,dt)
 body.position.z=effort*(kneeStrike?.07:leg?0:.038)-.024*wind-.028*r
 if(o.gun)o.gun.visible=!o.swing
 o.kickback=max(0,(o.kickback||0)-dt)
 o.expression(elapsed,power,r,o.time>0)
 for(let {shoe,j,arm,elbow,hand,fingers,thigh,knee:shin} of limbs){
 const strike=j===side?effort:0
 const bend=max(0,-j*C(o.phase))*gait
 thigh.rotation.x=-.87*squat-seat*1.53+j*walk*.46-.13*bend-(leg?strike*(kneeStrike?2.02:fly?1.68:1.91)+(j===side?wind:0)*.92:0)-(lift&&(!leg||j!==side)?lift*.75:0)
 thigh.rotation.z=j*(.017+.1*strike)
 shin.rotation.x=1.7*squat+seat*1.53+bend*.79+(leg?strike*(kneeStrike?1.92:.26)+(j===side?wind:0)*1.26:0)+(lift&&j!==side?lift*1.46:0)
 if(o===p&&rise&&rise<.6){
 const step=S(PI*rise/.6),swingLeg=S(4*PI*rise)*j
 thigh.rotation.z+=.26*step*swingLeg;shin.rotation.x+=max(0,swingLeg)*step*.71
 thigh.rotation.x-=max(0,swingLeg)*step*.36
 }
 shoe.rotation.set(0,0,0)
 if(!leg||j!==side)support(thigh,shin,shoe,body,base,j,leg?effort:0)
 else shoe.rotation.x=kneeStrike?-.35*effort:.25*effort
 arm.rotation.set(-.39*seat-j*walk*.36-.16-(kneeStrike?.26:.58)*effort,0,j*(.108+.31*effort+.49*lift),'YXZ')
 elbow.rotation.set(-.2-seat*1.24-effort*(kneeStrike?1.6:.9)-gait*.22,0,0)
 if(o===p&&j===-1&&(holding||throwTime)){
 const stretch=S(PI*reachTime/.78)
 const prep=T.MathUtils.smoothstep(.54-throwTime,0,.21),release=T.MathUtils.smoothstep(.54-throwTime,.20,.33),settle=T.MathUtils.smoothstep(throwTime,0,.21)
 arm.rotation.x=throwTime?-.16+settle*(-.37-1.98*prep+.91*release):-.53-stretch*.89
 arm.rotation.z=-.12-stretch*.19
 elbow.rotation.x=throwTime?-.2-settle*(.95+.38*prep-1.22*release):-1.15+.99*stretch
 }
 hand.rotation.set(0,0,0)
 fingers.rotation.z=-j*(.16+1.92*min(1,effort*2+wind))
 if(o===p&&holding&&j===-1){
 fingers.rotation.z=.18+.84*T.MathUtils.smoothstep(.78-reachTime,.24,.39)
 const aim=torso.worldToLocal(holding.start.clone()).sub(arm.position)
 const blend=T.MathUtils.smoothstep(.78-reachTime,0,.31)*T.MathUtils.smoothstep(reachTime,0,.47)
 arm.rotation.y+=Math.atan2(aim.x,aim.z)*blend
 arm.rotation.x+=(-Math.acos(T.MathUtils.clamp(-aim.y/Math.max(.01,aim.length()),-1,1))-arm.rotation.x)*blend
 arm.rotation.z*=1-blend
 }
 if((o.block>.01||o.stance>.01)&&!o.gun&&!(holding&&o===p)){
 const v=max(o.block,o.stance*.89)*(1-.5*strike)
 arm.rotation.x+=(-.6-arm.rotation.x)*v;arm.rotation.z=j*(.21+.07*S(o.phase))*v
 elbow.rotation.x+=(-2.38-elbow.rotation.x)*v;arm.rotation.y=-j*.24*v
 fingers.rotation.z=-j*1.96*v
 }
 if(o.gun&&!swing){
 arm.rotation.x=-1.31-o.kickback*.84;arm.rotation.z=-j*.31
 elbow.rotation.x=-.34;hand.rotation.x=.07;fingers.rotation.z=-j*1.76
 }
 if(strike&&!leg){
 const target=swing.target
 const goal=target?target.head.localToWorld(new V(-j*.065,.123,.064)):torso.localToWorld(new V(j*.12,.66,.62))
 const lateral=j*(.16*wind-.082*T.MathUtils.smoothstep(tw,.41,.68))
 goal.x+=C(root.rotation.y)*lateral;goal.z-=S(root.rotation.y)*lateral
 knuckles(torso,arm,elbow,hand,goal,j,tw,strike)
 fingers.rotation.z=-j*2.25

 }
 }
 o.floor.position.set(o.pos.x,.009,o.pos.z)
}
function update(dt){
 floors.animate(dt,p.pos.z)
 if(floors.arrived&&!gunMode)armLobby()
 if(gunMode&&p.pos.z< -18.25)engaged=true
 fireWait-=dt
 if(reload>0){reload=max(0,reload-dt);if(!reload)rounds=12}
 for(let i=traces.length-1;i>=0;i--){
 const t=traces[i];t.time-=dt;if(t.time<=0){scene.remove(t.line);t.line.geometry.dispose();t.line.material.dispose();traces.splice(i,1)}
 }
 elapsed+=dt;air=max(0,air-dt);combo=max(0,combo-dt);notice-=dt;if(notice<=0)$('hit').textContent=''
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 let x=axis('KeyD','KeyA')+joyX,y=axis('KeyW','KeyS')-joyY
 yaw+=axis('ArrowRight','ArrowLeft')*dt*2
 if((x||y)&&seated)stand()
 if(rise){rise=max(0,rise-dt/1.12);const step=T.MathUtils.smoothstep(1-rise,.39,1)
 p.pos.x=seatX+(exitX-seatX)*step;p.pos.z=seatZ+.31*S(step*PI)}
 const direction=PI-yaw
 const goal=reachTime&&holding?Math.atan2(holding.start.x-p.pos.x,holding.start.z-p.pos.z):direction
 const delta=Math.atan2(S(goal-p.root.rotation.y),C(goal-p.root.rotation.y))
 look=T.MathUtils.damp(look,T.MathUtils.clamp(delta,-1.18,1.18),18,dt)
 tilt=T.MathUtils.damp(tilt,pitch-.15,15,dt)
 if(!seated&&!p.swing&&p.hp)p.root.rotation.y+=delta*(1-Math.exp(-dt*(reachTime?12:7)))
 p.moving=false
 if(p.hp&&!rise&&!seated&&(x||y)){
 let a=yaw+Math.atan2(x,y),speed=(keys.has('ShiftLeft')?4.4:2.52)*dt*min(1,hypot(x,y))
 speed*=reachTime?.26:p.swing?.6:1;move(p,S(a)*speed,-C(a)*speed);p.moving=true
 }
 for(const o of all){
 if(o.recoil>0&&o.hp){let len=min(dt*.96,o.recoil);move(o,S(o.pushAngle)*len,C(o.pushAngle)*len);o.recoil-=len}o.hit=max(0,o.hit-dt);o.cd-=dt;o.time-=dt
}
 for(const o of all){
  if(gunMode&&o!==p&&!o.security)continue
  if(!o.hp){o.fall=min(1,o.fall+dt*.38);continue}
 if(o.security)security(o,dt)
 else if(o!==p&&o.hp){
 let d=dist(o);o.moving=false
 if(!o.count&&d<2.85){o.msg=o.line;o.time=1}
 if(!seated&&!o.count&&d>1.6){
 let delta=o.home+.87*S(elapsed*.7+o.i)-o.pos.z
 if(abs(delta)>.045){o.root.rotation.y=delta>0?0:PI;move(o,0,Math.sign(delta)*dt*.49);o.moving=true}
 }
 if(o.count&&o.hit<.16)face(o,p)
 if(o.count&&!o.swing&&p.hp&&p.pos.z> -8&&o.hit<.14){
 if(o.time<=0&&elapsed>(o.nextShout||0)){
 o.shouts=(o.shouts||0)+1;o.msg=insults[(o.i*3+o.shouts*7)%insults.length];o.time=1.63;o.nextShout=elapsed+2.45+Math.random()*.94
 }
 if(d<1.12&&o.cd<=0){
 const n=o.turn||0;o.turn=n+1
 const type=n===0?'오른훅':n%4===2?(d<.76?'니킥':'발차기'):n%2?'왼훅':'오른훅'
 const leg=type==='니킥'||type==='발차기'
 o.swing={type,target:p,t:0,duration:leg?.61:.41,leg,side:type==='왼훅'?1:-1};o.cd=n%4===1?.61:1.38
 }else if(d<1.02&&o.cd>.48){
 const a=o.root.rotation.y;let sidestep=dt*.44*(o.i%2?1:-1)
 move(o,C(a)*sidestep,-S(a)*sidestep);o.moving=true
 }
 else if(d>.68){
 const a=d<1.15?Math.atan2(p.pos.x-o.pos.x,p.pos.z-o.pos.z):pursue(o.pos,p.pos,elapsed)
 o.root.rotation.y=a
 const step=min(d-.68,dt*(d>2.3?2.82:1.86)),old=o.pos.clone()
 move(o,S(a)*step,C(a)*step)
 if(o.pos.distanceTo(old)<.002)move(o,C(a)*step*(o.i%2?1:-1),-S(a)*step*(o.i%2?1:-1))
 o.moving=true
 }
 }
 }
 o.stride=T.MathUtils.damp(o.stride||0,o.moving?1:0,13,dt);o.phase+=dt*(o===p?keys.has("ShiftLeft")?13:9:5)*o.stride
 const s=o.swing
 if(s){
 if(s.type==="날아차기"&&!s.target&&s.t<.43)move(o,S(o.root.rotation.y)*3*dt,C(o.root.rotation.y)*3*dt)
 if(s.t<.43&&s.target?.hp){
 face(o,s.target)
 let d=o.pos.distanceTo(s.target.pos),reach=s.type==='니킥'?.53:s.leg?1.035:.64
 if(s.leg&&d<reach){const back=max(-dt*3,d-reach);move(o,S(o.root.rotation.y)*back,C(o.root.rotation.y)*back)}
 if(d>reach&&d<(s.leg?2.2:1.41)){let step=min(dt*(s.leg?6:5),d-reach);move(o,S(o.root.rotation.y)*step,C(o.root.rotation.y)*step)}
 }
 s.t=min(1,s.t+dt/s.duration)
 if(!s.done&&s.t>=.43){
 s.done=true;s.t=.43
 if(s.target?.hp&&dist(o===p?s.target:o)<(s.type==='니킥'?.82:s.leg?1.19:.92))damage(o,s.target,s.type)
 }
 if(s.t>=1||o===p&&s.done&&s.t>.72&&(chainKick||queueHook)){
 o.swing=null
 if(o===p&&queueHook&&s.type==='오른훅'){queueHook=false;combo=.5;attack(false)}else if(o===p&&chainKick){chainKick=false;attack(true)}else if(o===p&&s.type==='오른훅')combo=.5
 }
 }
 pose(o,dt)
 }
 simulate(dt);updateItems(dt);for(const o of all)if(!o.hp){o.body.getWorldPosition(o.floor.position);o.floor.position.y=.009}
 let down=(gunMode?guards:staff).filter(o=>!o.hp).length
 $('hp').textContent=p.hp+' HP';$('bar').style.width=p.hp+'%';$('score').textContent=gunMode?'보안팀 '+down+'/3 · '+(reload?'재장전':rounds+' / 12'):'DOWN　'+down+' / 7'
 ended=p.fall===1||gunMode&&guards.every(o=>o.fall===1)
 if(ended&&document.pointerLockElement)document.exitPointerLock();let target=closest(),touch=matchMedia('(pointer:coarse),(max-width:720px)').matches
 $('special').textContent=kneeAvailable(target)?'니킥':'발차기'
 $('tip').textContent=ended?(p.hp?'전원 다운':'체력 소진')+' · 다시 출근하기':seated?(touch?'터치':'E')+'　의자에서 일어나기':rise?'일어나는 중':holding?holding.label+' · '+(touch?'던지기':'F 던지기'):target?target.name+'　'+(air?'날아차기':combo?'왼훅':'오른훅'):nearestItem()?(touch?'집기':'F')+'　'+nearestItem().label:'직원에게 다가가세요'
}
function view(){
 const z=p.pos.z
 room.visible=!gunMode
 if(gunMode){
 for(const item of items)item.node.visible=false
 for(const o of staff)o.floor.visible=false
 }
 $('where').textContent=floors.riding?floors.level+' · 이동 중':gunMode?'1F · 보안 로비':z< -8?'3F · 엘리베이터':'3F · 디자인팀'
 $('jab').textContent=gunMode?'사격':'훅'
 $('aim').hidden=!gunMode||ended
 if(!ended){
 if(floors.riding)$('tip').textContent='1층으로 이동 중'
 else if(gunMode)$('tip').textContent=!engaged?'앞으로 이동해 로비 진입':reload?'재장전 중':'보안팀 · '+rounds+'발'
 else if(z< -7.65)$('tip').textContent='정면 엘리베이터에 탑승하세요'
 else if(!seated&&!rise&&!closest()&&!nearestItem()&&!holding)$('tip').textContent='정면 복도 · 엘리베이터로 이동'
 }else if(p.hp)$('tip').textContent='보안팀 제압 · 다시 시작'

 let focus=p.pos.clone();focus.y=1.31
 const side=seated?.83:.4
 focus.x+=C(yaw)*side;focus.z+=S(yaw)*side
 let back=new V(-S(yaw),0,C(yaw)),range=seated?2.35:3.1
 if(z< -12.4&&z> -17.4){range=1.52;focus.y=1.42}
 for(let [key,bound] of [['x',z< -16.6?7.2:6.82],['z',back.z<0?31.2:7.82]])if(abs(back[key])>.001)range=min(range,(bound-Math.sign(back[key])*focus[key])/abs(back[key]))
 range=max(.36,range)
 camera.position.copy(focus).addScaledVector(back,range)
 if(z< -13&&z> -16.7){
 camera.position.z=T.MathUtils.clamp(camera.position.z,-16.22,-13.14)
 camera.position.x=T.MathUtils.clamp(camera.position.x,-1.37,1.37)
 }else if(z<=-16.7)camera.position.z=min(-16.61,camera.position.z)
 range=min(range,camera.position.distanceTo(focus))
 camera.position.y=T.MathUtils.clamp(camera.position.y+range*Math.tan(pitch)+shake*(Math.random()-.5),.23,3.39)
 if(gunMode&&z< -16.7){focus.y=1.42;camera.position.y=min(2.03,camera.position.y)}
 const target=p.swing?.target
 if(cinema&&target){
 const mid=p.pos.clone().lerp(target.pos,.5);mid.y=p.swing.type==='날아차기'?1.45:p.swing.leg?1.16:1.51
 const a=p.root.rotation.y,r=camera.aspect<1?2.1:p.swing.type==='날아차기'?2.19:p.swing.leg?1.62:1.07,angle=p.swing.side||1
 camera.position.set(mid.x+C(a)*r*.92*angle+S(a)*r*.39,mid.y+.08,mid.z-S(a)*r*.92*angle+C(a)*r*.39);focus.copy(mid)
 }
 camera.lookAt(focus);camera.updateMatrixWorld();if(gunMode)acquire()
 p.root.visible=range>.84
 let used=[]
 for(let o of [...npcs].sort((a,b)=>dist(a)-dist(b))){
 const local=camera.worldToLocal(o.pos.clone());o.root.visible=(cinema&&target===o)||(!gunMode||o.security)&&local.z<-.95&&!(local.z>-range+.32&&abs(local.x)<.65);let v=o.pos.clone();v.y=2.02;v.project(camera)
 let x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
 const show=o.root.visible&&o.hp&&v.z<1&&v.z>0&&abs(v.x)<1&&dist(o)<(o.security?14:4.7)&&!used.some(([a,b])=>abs(a-x)<130&&abs(b-y)<70)
 o.tag.hidden=!show||!!(cinema&&target);if(!show)continue
 used.push([x,y])
 o.tag.style.left=max(77,min(innerWidth-77,x))+'px';o.tag.style.top=max(80,y)+'px'
 let bubble=o.tag.firstChild;bubble.textContent=o.time>0?o.msg:''
 bubble.style.background='white'
 o.tag.lastChild.firstChild.style.width=o.hp/o.maxHP*100+'%'
 o.tag.childNodes[1].nodeValue=o.name+'  '+o.hp
 }
 $('hit').style.top=cinema?'8%':'26%'
 renderer.render(scene,camera)
}
addEventListener('pointerdown',()=>{audio??=new AudioContext();audio.resume()})
$('guard').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);guarded=true}
$('guard').onlostpointercapture=()=>guarded=false
onkeydown=e=>{if(e.code==='KeyQ')guarded=true;keys.add(e.code);if(e.code==='KeyF'&&!e.repeat)grab();if(e.code==='KeyE'&&!e.repeat)sitKey();if(e.code==='KeyV'&&!e.repeat)cinema=!cinema;if(e.code==='Space'&&!e.repeat){e.preventDefault();jump()}}
onkeyup=e=>{if(e.code==="KeyQ")guarded=false;keys.delete(e.code)}
onblur=()=>{guarded=false;keys.clear();joyX=joyY=0}
document.addEventListener('mousemove',e=>{
 if(document.pointerLockElement===canvas){yaw+=e.movementX*.003;pitch=T.MathUtils.clamp(pitch+e.movementY*.002,-.57,.6)}
})
canvas.oncontextmenu=e=>e.preventDefault()
let drag
canvas.onpointerdown=e=>{if(e.pointerType==='mouse'&&!document.pointerLockElement){canvas.requestPointerLock?.()?.catch(()=>{})}
 if(e.pointerType==='mouse'&&canvas.requestPointerLock){attack(e.button===2);return}else canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,b:e.button,m:0}}
canvas.onpointermove=e=>{
 if(document.pointerLockElement)return
 if(drag?.id!==e.pointerId)return
 let x=e.clientX-drag.x,y=e.clientY-drag.y;drag.m+=abs(x)+abs(y)
 drag.x=e.clientX;drag.y=e.clientY;yaw+=x*.007;pitch=max(-.57,min(.6,pitch+y*.004))
}
canvas.onpointerup=e=>{if(drag?.id===e.pointerId&&(document.pointerLockElement||drag.m<7))attack(drag.b===2);drag=null}
canvas.onpointercancel=()=>drag=null
$('sit').onclick=sitKey;$('view').onclick=()=>{cinema=!cinema;$('view').textContent=cinema?'근접 ON':'근접 OFF'}
const stick=$('stick')
function joystick(e){
 let r=stick.getBoundingClientRect(),x=e.clientX-r.left-53,y=e.clientY-r.top-53,k=max(32,hypot(x,y))
 joyX=x/k;joyY=y/k;stick.firstChild.style.transform='translate('+joyX*32+'px,'+joyY*32+'px)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joystick(e)}
stick.onlostpointercapture=()=>{joyX=joyY=0;stick.firstChild.style.transform=''}
$('tip').onclick=()=>seated||ended?stand():attack(true)
$('grab').onpointerdown=grab;$('jump').onpointerdown=jump;$('jab').onpointerdown=()=>attack(false);$('special').onpointerdown=()=>attack(true)
let last=performance.now()
function frame(t){
 let rest=min(.19,(t-last)/1000);last=t
 if(freeze>0)freeze=max(0,freeze-rest)
 else while(!ended&&rest>.00001){
 const dt=min(.034,rest);rest-=dt;shake=max(0,shake-dt*.47);update(dt)
 if(freeze>0)break
 }
 view();requestAnimationFrame(frame)
}
frame(last)
