import {form} from './detail.js'
import {prepare,collapse,simulate} from './rag.js'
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
 g.fillStyle='#727c87';g.fillRect(0,0,512,512)
 for(let i=0;i<60000;i++){g.fillStyle=Math.random()<.5?'#16233222':'#ffffff20';g.fillRect(Math.random()*512,Math.random()*512,1,5)}
 g.strokeStyle='#23344355';g.strokeRect(0,0,512,512)
})
carpet.wrapS=carpet.wrapT=T.RepeatWrapping;carpet.repeat.set(14,16)
const screen=new T.MeshBasicMaterial({map:texture(g=>{
 g.fillStyle='#eff4f5';g.fillRect(0,0,512,512);g.fillStyle='#1c6554';g.fillRect(0,0,512,60)
 g.font='bold 24px Arial';g.fillStyle='white';g.fillText('Q4   /   DESIGN REPORT',22,39)
 for(let j=0;j<16;j++)for(let i=0;i<6;i++){g.strokeStyle='#acbac6';g.strokeRect(15+80*i,84+j*25,80,25);g.fillStyle='#697989';g.fillRect(23+i*80,95+j*25,15+Math.random()*40,5)}
 for(let i=0;i<7;i++){g.fillStyle=i%2?'#397490':'#f4ab5b';g.fillRect(270+i*30,420,20,-Math.random()*170)}
})})
const room=group(scene),steel=0x354352,white=0xe6e5df,wood=0xc09971
const box=(...a)=>mesh(room,...a)
box(new T.MeshLambertMaterial({map:carpet}),0,-.06,0,14,.12,16)
box(white,0,3.63,0,14,.12,16)
for(let side of [-1,1]){
 box(0xb4baba,side*7,1.8,0,.1,3.6,16)
 box(steel,side*6.93,.08,0,.06,.16,16)
 box(0x858783,0,.35,side*8,14,.7,.1)
 for(let x=-7;x<=7;x+=1.4)box(steel,x,2,side*8,.06,3.3,.08)
 for(let j=0;j<7;j++)box(white,0,3.52-j*.085,side*7.93,14,.038,.11)
 for(let x=-16;x<=16;x+=2){
 let h=2+Math.random()*8,z=side*(15+Math.random()*8)
 box(0x8d9caa,x,h/2-4,z,1.92,h,2)
 for(let y=-2;y<h-4;y+=.54)box(0x526877,x,y,z-side*1.01,1.78,.32,.03)
 }
}
for(let x=-6;x<=6;x+=2){
 box(0x949995,x,3.555,0,.025,.025,16)
 for(let z=-6;z<=6;z+=3)box(new T.MeshBasicMaterial({color:0xfffdf4}),x,3.54,z,1.25,.045,.48)
}
for(let z=-7;z<=7;z++)box(0x949995,0,3.555,z,14,.025,.02)
const blocks=[]
function chair(x,z){
 box(steel,x,.48,z,.5,.09,.46);box(steel,x,.79,z+.21,.49,.62,.069)
 for(let j=0;j<9;j++)box(0x596475,x,.63+.05*j,z+.249,.41,.022,.01)
 box(steel,x,.25,z,.07,.43,.07)
 for(let i of [-1,1]){box(steel,x+i*.27,.67,z,.045,.04,.34);box(steel,x+i*.26,.56,z,.03,.2,.05);box(steel,x,.07,z,.64,.045,.075).rotation.y=i*.8}
}
function desk(x,z){
 blocks.push([x,z,1.03,.49])
 box(wood,x,.755,z,2.06,.055,.98)
 for(let i of [-1,1])box(white,x+i*.94,.37,z,.06,.74,.88)
 box(0x537080,x,.97,z-.47,2.04,.51,.05)
 box(steel,x,.8,z-.18,.32,.03,.22);box(steel,x,.95,z-.2,.055,.31,.06)
 box(0x202730,x,1.21,z-.2,.85,.515,.055);box(screen,x,1.21,z-.169,.81,.475,.01)
 box(steel,x,.801,z+.21,.53,.03,.188)
 for(let j=0;j<5;j++)box(0x687583,x,.818,z+.14+j*.034,.5,.006,.024)
 oval(room,steel,x+.38,.805,z+.23,.08,.05,.12)
 box(white,x-.68,.82,z+.07,.33,.075,.4)
 for(let i=0;i<4;i++)box([0xd79d55,steel,0x638c81,white][i],x+.62+.075*i,.96,z-.29,.068,.35,.24)
 mesh(room,0xa45136,x+.68,.86,z+.21,.14,.155,.14,new T.CylinderGeometry(.5,.4,1,16))
 oval(room,0x392619,x+.68,.938,z+.21,.114,.008,.114)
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
prepare(blocks)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
sun.castShadow=true
sun.position.set(-4,7,-5)
sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:1536)
Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:28})
sun.shadow.normalBias=.012;sun.shadow.bias=-.00025
room.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=m.material.color.getHex()!==white&&m.material.color.getHex()!==0xb4baba&&!m.material.isMeshBasicMaterial}})
for(let z of [-4,3])scene.add(put(scene,new T.PointLight(0xffeed3,6,7),0,3.29,z))
scene.children.find(l=>l.isHemisphereLight).intensity=1.26
const shadow=new T.MeshBasicMaterial({map:texture(g=>{
 let d=g.createRadialGradient(256,256,0,256,256,256);d.addColorStop(0,'#111a29aa');d.addColorStop(1,'#111a2900');g.fillStyle=d;g.fillRect(0,0,512,512)
}),transparent:true,depthWrite:false})
for(let [x,z,w,d] of blocks)mesh(scene,shadow,x,.003,z,w*3.6,1,d*4,new T.PlaneGeometry().rotateX(-PI/2)).scale.set(w*3.6,d*4,1)
function actor(i,name,x,z,maxHP,coat,line){
 const root=group(scene,x,0,z),body=group(root,0,.91),torso=group(body),head=group(torso,0,.58)
 const skin=[0xe2aa88,0xcc9576,0xeabc9f][i%3],hair=[0x211d20,0x443c39,0x322521][i%3],pants=i?0x303845:0x162337
 const blob=(...a)=>oval(torso,...a)
 blob(pants,0,.015,0,.39,.23,.273)
 form(torso,coat,[[-.068,.202,.148],[.06,.206,.151],[.19,.181,.137],[.41,.222,.153],[.515,.245,.133],[.57,.177,.093],[.58,.074,.076]])
 for(const j of [-1,1]){
 mesh(torso,coat,j*.144,.113,.107,.111,.033,.013).rotation.y=j*.49
 mesh(torso,0x202834,j*.139,.134,.111,.105,.006,.011).rotation.y=j*.49
 mesh(torso,0x1a2232,j*.077,.419,.145,.007,.32,.011).rotation.z=-j*.39
 }
 mesh(torso,0xd2d9df,.143,.426,.121,.093,.018,.014).rotation.y=.48
 mesh(torso,0x202736,0,.267,-.144,.003,.48,.004)
 blob(coat,0,.51,0,.53,.152,.27)
 blob(white,0,.457,.118,.19,.233,.065)
 mesh(torso,i%2?0x623033:0x304564,0,.41,.157,.042,.27,.019).rotation.x=.1
 for(let j of [-1,1]){
 mesh(torso,coat,j*.077,.405,.143,.064,.313,.022).rotation.z=-j*.34
 mesh(torso,white,j*.045,.551,.137,.068,.071,.025).rotation.z=j*.5
 }
 for(let j=0;j<2;j++)blob(0x1d2632,0,.17+j*.085,.135,.019,.019,.012)
 mesh(torso,white,-.14,.326,.123,.09,.115,.012)
 mesh(torso,0x377399,-.14,.364,.131,.09,.024,.01)
 oval(head,skin,0,.019,0,.163,.218,.158)
 head.scale.set(.83,.83,.85)
 form(head,skin,[[.028,.023,.028,.08],[.045,.06,.069,.061],[.08,.093,.095,.033],[.127,.107,.119,.015],[.167,.12,.129,.008],[.2,.12,.122,.011],[.23,.122,.128,.01],[.285,.119,.115,.004],[.34,.08,.084],[.36,.001,.001]])
 form(head,skin,[[.133,.014,.01,.145],[.147,.025,.02,.149],[.163,.019,.022,.15],[.22,.01,.011,.13]])
 for(let j of [-1,1]){
 oval(head,0xf0e2d4,.049*j,.187,.127,.052,.021,.014)
 oval(head,0x44332a,.047*j,.187,.134,.017,.019,.007)
 oval(head,0x130f0e,.047*j,.187,.138,.01,.012,.004)
 oval(head,white,.047*j+.003,.19,.14,.004,.004,.002)
 oval(head,0x855344,.049*j,.198,.131,.052,.004,.006)
 oval(head,0x854a3d,.016*j,.144,.159,.012,.006,.007)
 }
 for(let k=0;k<21;k++){
 const t=k/20-.5
 oval(head,hair,t*.225,.312-.074*abs(t)+.01*S(i),.092-.082*t*t*2,.035,.104+.025*C(k*.37),.059).rotation.z=i%2?.86:-.71
 }
 oval(head,hair,0,.238,-.032,.28,.291,.249)
 oval(head,hair,0,.31,.024,.283,.132,.26)
 if(i===3||i===6)oval(head,hair,0,.12,-.116,.24,.37,.15)
 for(let j of [-1,1]){
 oval(head,skin,.12*j,.178,0,.047,.082,.051)
 oval(head,hair,.115*j,.24,-.007,.045,.114,.14)
 oval(head,hair,j*.05,.21,.132,.057,.012,.012).rotation.z=j*.11
 if(i%2)mesh(head,steel,j*.051,.186,.143,.047,.033,.006,new T.TorusGeometry(.93,.082,5,20))
 }
 if(i%2)mesh(head,steel,0,.19,.146,.022,.006,.007)
 oval(head,0x87463f,0,.099,.131,.078,.009,.008)
 let limbs=[]
 for(let j of [-1,1]){
 let arm=group(torso,j*.241,.505,0),elbow=group(arm,0,-.31),hand=group(elbow,0,-.29)
 let thigh=group(body,j*.108,0),knee=group(thigh,0,-.432)
 for(let [node,color,length,width] of [[arm,coat,.31,.154],[elbow,coat,.279,.125],[thigh,pants,.43,.196],[knee,pants,.41,.151]]){
 mesh(node,color,0,-length/2,0,width,length,width,new T.CylinderGeometry(.51,.412,1,12))
 oval(node,color,0,0,0,width,width,width)
 }
 mesh(elbow,white,0,-.277,0,.106,.035,.106)
 oval(hand,skin,0,-.06,0,.077,.147,.106)
 for(let f=0;f<4;f++){
 const z=(f-1.5)*.022,length=[.079,.089,.082,.064][f]
 oval(hand,skin,0,-.106,z,.024,.054,.022)
 oval(hand,skin,-j*.007,-.105-length*.53,z,.021,length*.7,.019).rotation.z=-j*.24
 }
 for(let f=0;f<3;f++)oval(elbow,0x202534,j*.058,-.248+f*.021,0,.009,.014,.014)
 mesh(knee,pants,0,-.195,.068,.004,.34,.009).rotation.x=.03
 oval(hand,skin,-j*.028,-.064,.049,.047,.093,.04)
 oval(knee,0x191d24,0,-.417,.065,.16,.115,.305)
 limbs.push({j,arm,elbow,hand,thigh,knee})
 }
 root.traverse(n=>{if(n.isGroup)batch(n)})
 root.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true});const tag=document.createElement('div');tag.className='tag';document.body.append(tag)
 tag.innerHTML='<span></span>'+name+'<i><em></em></i>'
 if(!i)tag.hidden=true;const floor=mesh(scene,shadow,x,.009,z,1.13,.75,1,new T.PlaneGeometry());floor.rotation.x=-PI/2
 return {root,body,torso,head,limbs,tag,floor,pos:root.position,name,i,hp:maxHP,maxHP,line,home:z,phase:0,hit:0,cd:0,count:0,fall:0,time:0,warn:0}
}
const p=actor(0,'박 대리',-2.17,3.05,100,0x243958,'')
const npcs=['김 부장','이 사원','최 과장','한 대리','정 차장','윤 사원','오 팀장'].map((n,i)=>actor(i+1,n,[0,.4,-3.3,3.4,-5.1,5.2,.1][i],[1.23,-3.3,.22,.23,-3,-3,5.1][i],[120,60,100,80,110,70,100][i],[0x505760,0x93aabb,0x735b50,0x60817b,0x4b5064,0xac8b72,0x495a6a][i],['박 대리, 오늘 야근 가능하지?','저 먼저 갈게요!','최종본 다시 주세요.','점심값 보내셨죠?','보고서 어디까지 됐어요?','단톡 봤어요?','회의 딱 5분만!'][i]))
const all=[p,...npcs],keys=new Set
let crouch=false,cinema=false,seatX=-2.17,seatZ=3.05,exitX=-.63;let seated=true,rise=0,yaw=0,pitch=.19,joyX=0,joyY=0,freeze=0,shake=0,elapsed=0,notice=0,audio,ended=false
p.root.rotation.y=PI
function sitKey(){
 if(seated||ended)return stand()
 if(rise||p.swing)return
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
 function valid(x,z){return abs(x)<5.94&&abs(z)<7.53&&!blocks.some(([a,b,w,h])=>abs(x-a)<w+.21&&abs(z-b)<h+.2)&&!all.some(k=>k!==o&&k.hp&&hypot(x-k.pos.x,z-k.pos.z)<.48)}
 if(valid(v.x+x,v.z))v.x+=x
 if(valid(v.x,v.z+z))v.z+=z
}
const dist=o=>o.pos.distanceTo(p.pos)
function closest(){return npcs.filter(o=>o.hp&&dist(o)<1.38).sort((a,b)=>dist(a)-dist(b))[0]}
function face(o,k){o.root.rotation.y=Math.atan2(k.pos.x-o.pos.x,k.pos.z-o.pos.z)}
function kind(o){
 const a=o.root.rotation.y
 return (p.pos.x-o.pos.x)*S(a)+(p.pos.z-o.pos.z)*C(a)<-.25?'뒤통수':dist(o)<.72?'니킥':'귀싸대기'
}
function attack(special){
 if(seated||ended)return stand()
 if(!p.hp||p.swing||rise||p.hit>.21)return
 crouch=false;let o=closest()
 if(o)face(p,o)
 let type=special&&o?kind(o):'주먹'
 p.swing={type,target:o,t:0,duration:type==='주먹'?.33:.52}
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
 const amount=o===p?({'주먹':14,'귀싸대기':21,'뒤통수':27,'니킥':25})[type]:5+o.i
 k.hp=max(0,k.hp-amount);k.hit=.34;k.react=type;k.count++;k.time=2.3
 k.msg=k.count===1?'아! 뭐야?':k.count===2?'지금 뭐 하는 거야!':'그만해!'
 if([2,3,6].includes(k.i))k.msg=['이 시X로미!','아, 뭐야 진짜!','야, 돌았냐?'][(k.count-1)%3]
 const a=o.root.rotation.y
 k.pushAngle=a;k.recoil=.13
 shake=.052;freeze=.054;impact(type==='니킥')
 $('hit').textContent=(k===p?'피격':type)+'  −'+amount;notice=.53
 if(k===p){$('damage').style.opacity=1;setTimeout(()=>$('damage').style.opacity=0,135)}
 if(!k.hp){k.warn=0;k.swing=null;collapse(k,a)}
}
function pose(o,dt){
 const {root,body,head,torso,limbs,swing}=o
 const seat=o===p?(seated?1:rise):0, walk=o.moving?S(o.phase):0,r=S(PI*Math.pow(1-o.hit/.34,.49))
 const squat=o===p&&crouch?1:0;const f=o.fall,tw=swing?.t||0, power=swing?min(1,tw/.43,(1-tw)/.57):0
 const knee=swing?.type==='니킥',slap=swing?.type==='귀싸대기',back=swing?.type==='뒤통수'
 body.position.y=.91-.29*squat-.36*seat+.023*abs(walk)+.004*S(elapsed*3+o.i)-.75*f
 body.rotation.x=-1.56*f
 torso.rotation.set(.31*squat+.06*seat+(o.react==='니킥'?.56:-.19)*r+.07*power,.4*power-.31*o.warn,0)
 head.rotation.set((o.react==='뒤통수'?.56:-.27)*r,.83*r,.28*r)
 for(let {j,arm,elbow,hand,thigh,knee:shin} of limbs){
 const strike=j===1?power*power*(3-2*power):0
 const wind=swing?S(PI*min(1,tw/.34)):0
 torso.rotation.y+=j===1?-.46*wind:0
 thigh.rotation.x=-.87*squat-seat*1.53+j*walk*.54-(knee?strike*1.99:0)
 shin.rotation.x=1.7*squat+seat*1.53+max(0,-j*walk)*.63+(knee?strike*1.84:0)
 arm.rotation.set(-(j===-1?power*.79:wind*.55)-.39*seat-j*walk*.4-.14-o.warn*1.6,0,j*(.115+wind*.6))
 elbow.rotation.set(-.16-seat*1.24-o.warn*1.7,0,0)
 hand.rotation.set(0,0,0)
 if(strike&&!knee){
 // Solve both arm links in shoulder-local space. Sweep across the cheek or down to the crown.
 const target=swing.target
 const aim=target?target.head.localToWorld(new V(slap?.105:0,back?.25:.16,back?-.132:.126)):new V(0,0,0)
 torso.worldToLocal(aim).sub(arm.position)
 if(!target)aim.set(0,0,.76)
 aim.x+=slap?( .43-tw)*1.5:0;aim.y+=back?(.43-tw)*1.25:0
 const length=min(.738,max(.2,aim.length())),bend=Math.acos(T.MathUtils.clamp((length**2-.31**2-.43**2)/(.62*.43),-1,1))
 arm.rotation.order='YXZ'
 arm.rotation.y=Math.atan2(aim.x,aim.z)*strike
 arm.rotation.z=(.12+.93*wind)*(1-strike)
 arm.rotation.x=-(PI/2+Math.atan2(aim.y,hypot(aim.x,aim.z))-Math.atan2(.43*S(bend),.31+.43*C(bend)))*strike
 elbow.rotation.x=-bend*strike-.74*wind
 hand.rotation.y=(slap?0:PI/2)*strike
 }
 }
 o.floor.position.set(o.pos.x,.009,o.pos.z)
}
function update(dt){
 elapsed+=dt;notice-=dt;if(notice<=0)$('hit').textContent=''
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 let x=axis('KeyD','KeyA')+joyX,y=axis('KeyW','KeyS')-joyY
 yaw+=axis('ArrowRight','ArrowLeft')*dt*2
 if((x||y)&&seated)stand()
 if(rise){rise=max(0,rise-dt*2);p.pos.x=exitX+(seatX-exitX)*rise;p.pos.z=seatZ+.54*S(rise*PI)}
 p.moving=false
 if(p.hp&&!rise&&!seated&&!p.swing&&(x||y)){
 let a=yaw+Math.atan2(x,y),speed=(keys.has('ShiftLeft')?4.4:2.52)*dt*min(1,hypot(x,y))
 p.root.rotation.y=PI-a;move(p,S(a)*speed,-C(a)*speed);p.moving=true
 }
 for(const o of all){
 if(o.recoil>0&&o.hp){let len=min(dt*.96,o.recoil);move(o,S(o.pushAngle)*len,C(o.pushAngle)*len);o.recoil-=len}o.hit=max(0,o.hit-dt);o.cd-=dt;o.time-=dt
}
 for(const o of all){
  if(!o.hp){o.fall=min(1,o.fall+dt*.38);continue}
 if(o!==p&&o.hp){
 let d=dist(o);o.moving=false
 if(!o.count&&d<2.85){o.msg=o.line;o.time=1}
 if(!seated&&!o.count&&d>1.6){
 let delta=o.home+.87*S(elapsed*.7+o.i)-o.pos.z
 if(abs(delta)>.045){o.root.rotation.y=delta>0?0:PI;move(o,0,Math.sign(delta)*dt*.49);o.moving=true}
 }
 if(o.count&&o.hit<.16)face(o,p)
 if(o.count>=2&&!o.swing){
 if(o.warn>0){o.warn=max(0,o.warn-dt);if(!o.warn){o.swing={type:'주먹',target:p,t:0,duration:.38};o.cd=1.12}}
 else if(d<1.04&&o.cd<0)o.warn=.62
 else if(d>.76&&!o.hit){move(o,S(o.root.rotation.y)*dt*1.54,C(o.root.rotation.y)*dt*1.54);o.moving=true}
 }
 }
 if(o.moving)o.phase+=dt*10
 const s=o.swing
 if(s){
 if(s.t<.43&&s.target?.hp){
 face(o,s.target)
 let d=o.pos.distanceTo(s.target.pos),reach=s.type==='니킥'?.51:.68
 if(d>reach&&d<1.41){let step=min(dt*4.8,d-reach);move(o,S(o.root.rotation.y)*step,C(o.root.rotation.y)*step)}
 }
 s.t=min(1,s.t+dt/s.duration)
 if(!s.done&&s.t>=.43){
 s.done=true;s.t=.43
 if(s.target?.hp&&dist(o===p?s.target:o)<(s.type==='니킥'?.77:.99))damage(o,s.target,s.type)
 }
 if(s.t>=1)o.swing=null
 }
 pose(o,dt)
 }
 simulate(dt);for(const o of all)if(!o.hp){o.body.getWorldPosition(o.floor.position);o.floor.position.y=.009}
 let down=npcs.filter(o=>!o.hp).length
 $('hp').textContent=p.hp+' HP';$('bar').style.width=p.hp+'%';$('score').textContent='DOWN　'+down+' / 7'
 ended=p.fall===1||npcs.every(o=>o.fall===1)
 if(ended&&document.pointerLockElement)document.exitPointerLock();let target=closest(),touch=matchMedia('(pointer:coarse),(max-width:720px)').matches
 $('tip').textContent=ended?(p.hp?'전원 다운':'체력 소진')+' · 다시 출근하기':seated?(touch?'터치':'E')+'　의자에서 일어나기':npcs.some(o=>o.warn)?'반격! 뒤로 피하세요':target?(touch?'특수':'우클릭')+'　'+kind(target):'직원에게 다가가세요'
}
function view(){
 let focus=p.pos.clone();focus.y=1.31
 const side=seated?.83:.4
 focus.x+=C(yaw)*side;focus.z+=S(yaw)*side
 let back=new V(-S(yaw),0,C(yaw)),range=seated?2.35:3.1
 for(let [key,bound] of [['x',6.82],['z',7.82]])if(abs(back[key])>.001)range=min(range,(bound-Math.sign(back[key])*focus[key])/abs(back[key]))
 range=max(.36,range)
 camera.position.copy(focus).addScaledVector(back,range)
 camera.position.y+=range*Math.tan(pitch)+shake*(Math.random()-.5)
 const target=p.swing?.target
 if(cinema&&target){
 const mid=p.pos.clone().lerp(target.pos,.5);mid.y=p.swing.type==='니킥'?1.12:1.43
 const a=p.root.rotation.y,r=camera.aspect<1?2.1:1.36
 camera.position.set(mid.x+C(a)*r,mid.y+.12,mid.z-S(a)*r);focus.copy(mid)
 }
 camera.lookAt(focus);camera.updateMatrixWorld()
 p.root.visible=range>.84
 let used=[]
 for(let o of [...npcs].sort((a,b)=>dist(a)-dist(b))){
 const local=camera.worldToLocal(o.pos.clone());o.root.visible=(cinema&&target===o)||local.z<-.95&&!(local.z>-range+.32&&abs(local.x)<.65);let v=o.pos.clone();v.y=2.02;v.project(camera)
 let x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
 const show=o.root.visible&&o.hp&&v.z<1&&v.z>0&&abs(v.x)<1&&dist(o)<4.7&&!used.some(([a,b])=>abs(a-x)<130&&abs(b-y)<70)
 o.tag.hidden=!show||!!(cinema&&target);if(!show)continue
 used.push([x,y])
 o.tag.style.left=max(77,min(innerWidth-77,x))+'px';o.tag.style.top=max(80,y)+'px'
 let bubble=o.tag.firstChild;bubble.textContent=o.warn?'반격 준비!':o.time>0?o.msg:''
 bubble.style.background=o.warn?'#ff9268':'white'
 o.tag.lastChild.firstChild.style.width=o.hp/o.maxHP*100+'%'
 o.tag.childNodes[1].nodeValue=o.name+'  '+o.hp
 }
 $('hit').style.top=cinema?'8%':'26%'
 renderer.render(scene,camera)
}
addEventListener('pointerdown',()=>{audio??=new AudioContext();audio.resume()})
onkeydown=e=>{keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)sitKey();if(e.code==='KeyV'&&!e.repeat)cinema=!cinema;if(e.code==='Space')attack(true)}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();joyX=joyY=0}
canvas.oncontextmenu=e=>e.preventDefault()
let drag
canvas.onpointerdown=e=>{if(e.pointerType==='mouse'&&!document.pointerLockElement){canvas.requestPointerLock?.()?.catch(()=>{})}
 if(e.pointerType==='mouse'&&canvas.requestPointerLock){attack(e.button===2);return}else canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,b:e.button,m:0}}
canvas.onpointermove=e=>{
 if(document.pointerLockElement){yaw+=e.movementX*.003;pitch=max(-.14,min(.49,pitch+e.movementY*.002));return}
 if(drag?.id!==e.pointerId)return
 let x=e.clientX-drag.x,y=e.clientY-drag.y;drag.m+=abs(x)+abs(y)
 drag.x=e.clientX;drag.y=e.clientY;yaw+=x*.007;pitch=max(-.14,min(.49,pitch+y*.004))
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
$('jab').onpointerdown=()=>attack(false);$('special').onpointerdown=()=>attack(true)
let last=performance.now()
function frame(t){
 const dt=min(.066,(t-last)/1000);last=t
 if(freeze>0)freeze-=dt
 else if(!ended){shake=max(0,shake-dt*.47);update(dt)}
 view();requestAnimationFrame(frame)
}
frame(last)
