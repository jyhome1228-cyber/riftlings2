import * as T from 'three'
import {fitDesk} from './workstation.js'
import {createMinigun} from './minigun.js'
import {Body,Box,Vec3} from 'cannon-es'
import {restoreBody,retrieve} from './rag.js'

// The upper floors share their elevator, corridor and glazing. Only 7F
// trades the open studio (including its physics bodies) for this suite.
export function executiveSuite({scene,mesh,group,batch,blocks,stations,oak,steel,white,windows=[],onDesk}){
 const root=group(scene),weapon=group(root,0,.453,4.38)
 const anchors=windows.map(({anchor})=>[anchor,anchor.parent])
 const fixtures=[]
 let active=false,built=false,challenged=false,desk
 root.visible=false
 function solid(x,z,w,d,h){
  fixtures.push({rect:[x,z,w/2,d/2,h],collider:new Body({
   shape:new Box(new Vec3(w/2,h/2,d/2)),position:new Vec3(x,h/2,z)
  })})
  return fixtures[fixtures.length-1]
 }
 function build(){
  const shell=group(root),furniture=group(root)
  const b=(...args)=>mesh(shell,...args),f=(...args)=>mesh(furniture,...args)
  const brass=0xb68a4e,leather=0x352729,ink=0x1f2836,walnut=0x4c3027
  const glow=new T.MeshBasicMaterial({color:0xffe8bb})
  const rod=new T.CylinderGeometry(.5,.5,1,16)
  const wood=oak.clone()
  wood.color.setHex(0x845d45)
  const stone=new T.MeshPhongMaterial({color:0x988d80,specular:0x594634,shininess:52})
  b(stone,0,-.06,0,14,.12,16)
  for(let i=-6;i<=6;i+=2)b(0x625749,i,.001,0,.009,.001,16)
  for(let i=-6;i<=6;i+=2)b(0x625749,0,.001,i,14,.001,.009)
  b(ink,0,.0025,-.9,9.75,.003,12.84)
  for(const s of [-1,1]){
   for(const offset of [0,.073]){
    b(brass,s*(4.704-offset),.0045,-.9,.018,.001,12.5-offset*2)
    b(brass,0,.0045,-.9+s*(6.25-offset),9.42-offset*2,.001,.018)
   }
   b(wood,s*6.91,1.78,0,.16,3.56,16)
   b(walnut,s*6.8,.11,0,.19,.22,16)
   for(let i=-7;i<=7;i++)b(brass,s*6.82,1.8,i,.021,3.52,.016)
   b(ink,s*6.39,3.38,0,1.02,.34,16)
   b(glow,s*5.88,3.52,0,.04,.035,16)
   for(const z of [-4,0,4]){
    // Framed abstract prints and individual picture lights.
    b(brass,s*6.775,1.93,z,.073,1.92,2.65)
    b(white,s*6.735,1.93,z,.014,1.872,2.6)
    b(z===0?0x374853:0xa04e3a,s*6.717,1.93,z,.021,1.56,2.24)
    for(let i=-4;i<=4;i++){
     const h=.16+1.04*Math.abs(Math.cos(i*.39+z*.3))
     b(brass,s*6.698,1.23+h/2,z+i*.224,.015,h,.125)
    }
    b(brass,s*6.62,3.07,z,.39,.057,1.42)
    b(glow,s*6.475,3.032,z,.085,.026,1.36)
   }
   // Recessed leather benches leave the center free for the fight.
   f(walnut,s*6.28,.19,0,1.01,.34,4.84)
   f(leather,s*6.6,.66,0,.33,.72,4.84)
   for(let i=-2;i<=2;i++)f(leather,s*6.15,.43,i*.956,.83,.16,.94)
   for(const j of [-1,1])f(leather,s*6.22,.53,j*2.43,1,.47,.15)
   solid(s*6.22,0,1.06,5,.83)
   b(ink,s*4.08,3.54,0,.275,.165,15.9)
   for(const z of [-5.3,0,5.3])b(glow,s*4.08,3.446,z,.093,.021,4.85)
  }
  b(0xeee4d5,0,3.61,0,14,.1,16)
  for(const z of [-3.7,.35,4.4]){
   for(const s of [-1,1])b(brass,s*1.44,3.35,z,.017,.42,.017)
   b(brass,0,3.13,z,3.65,.079,.11)
   b(glow,0,3.083,z,3.56,.023,.074)
  }
  b(walnut,0,.345,7.96,14,.69,.117)
  b(brass,0,.71,7.89,14,.045,.235)
  for(let i=-5;i<=5;i++)b(steel,i*1.4,2.14,7.95,.055,2.87,.13)
  // Reverse the plane to read from the office entrance (+Z sightline).
  function plaque(text,subtitle,x,y,z,w,h){
   const cv=document.createElement('canvas')
   cv.width=768;cv.height=256
   const ctx=cv.getContext('2d')
   ctx.fillStyle='#1b2330';ctx.fillRect(0,0,768,256)
   ctx.fillStyle='#e8c180';ctx.textAlign='center'
   ctx.font='bold 116px Arial,sans-serif';ctx.fillText(text,384,139,680)
   ctx.font='bold 36px Arial,sans-serif';ctx.fillText(subtitle,384,207,678)
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
   f(new T.MeshBasicMaterial({map}),x,y,z,w,h,1,new T.PlaneGeometry()).rotation.y=Math.PI
  }
  f(ink,0,2.56,7.79,3.96,1.48,.065)
  f(brass,0,2.56,7.746,3.85,1.35,.023)
  plaque('대표이사실','N I N E    /    E X E C U T I V E    O F F I C E',0,2.56,7.73,3.81,1.3)
  // Executive desk, leather writing pad, name plate and chair.
  const start=furniture.children.length
  f(walnut,0,.382,4.94,3.63,.734,.42)
  for(let i=-24;i<=24;i++)if(Math.abs(i)>10)f(wood,i*.073,.395,4.358,.055,.68,.038)
  f(brass,0,.08,4.35,3.61,.032,.075)
  f(wood,0,.774,4.91,3.85,.11,1.29)
  f(brass,0,.769,4.262,3.83,.015,.01)
  f(leather,0,.833,4.91,1.64,.008,1.16)
  f(brass,-1.22,.922,4.55,.62,.19,.082)
  plaque('차 대표이사','P R E S I D E N T',-1.22,.922,4.506,.6,.17)
  for(let i=0;i<3;i++){
   f(i%2?leather:ink,1.33,.864+i*.067,4.85,.336,.064,.44)
   f(white,1.33,.864+i*.067,4.841,.32,.045,.44)
  }
  const tabletop=furniture.children.slice(start)
  f(steel,0,.105,6.26,.55,.052,.55,rod)
  f(brass,0,.31,6.26,.093,.37,.093,rod)
  f(leather,0,.52,6.26,.75,.16,.66)
  f(leather,0,1.02,6.54,.78,1.03,.215).rotation.x=.126
  for(const s of [-1,1]){
   f(brass,s*.384,.64,6.26,.045,.38,.043)
   f(leather,s*.384,.82,6.26,.095,.066,.5)
  }
  desk=solid(0,4.91,3.85,1.29,.833);solid(0,6.28,.84,.75,1.49)
  // Recessed equipment shelf between the desk pedestals.
  const shelf=furniture.children.length
  f(ink,0,.45,4.697,1.51,.54,.043)
  f(wood,0,.19,4.5,1.54,.058,.47)
  f(glow,0,.691,4.48,1.39,.017,.09)
  for(const j of [-1,1])f(brass,j*.733,.45,4.46,.026,.481,.31)
  tabletop.push(...furniture.children.slice(shelf))
  Object.assign(desk,fitDesk(desk.rect,furniture,tabletop,batch,'suite'),{finish:wood})
  desk.collider.station=desk
  // Never bury the mission pickup under the fallen worktop.
  desk.onBreak=()=>weapon.position.set(0,.26,3.79)
  onDesk?.(desk)
  weapon.add(createMinigun(true))
  for(const g of [shell,furniture,weapon]){
   batch(g)
   g.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=g!==shell}})
  }
  built=true
 }
 function setEnabled(list,enable){
  for(const d of list){
   d.inactive=!enable
   if(enable&&!d.collapsed){
    if(!d.collapsed&&!blocks.includes(d.rect))blocks.push(d.rect)
    restoreBody(d.collider)
   }else{
    const i=blocks.indexOf(d.rect)
    if(i>=0)blocks.splice(i,1)
    retrieve(d.collider)
   }
  }
 }
 function enter(floor,staff){
  if(active===(floor===7))return
  active=floor===7
  if(!built)build()
  setEnabled(stations,!active);setEnabled(fixtures,active)
  for(const [anchor,parent] of anchors)(active?root:parent).add(anchor)
  root.visible=active
  if(!active)return
  challenged=false
  for(const o of staff)if(o.hp){
   // Do not inherit a corridor pursuit when returning to the suite.
   o.pos.copy(o.homePos)
   o.root.rotation.y=Math.PI
  }
 }
 function update(staff,p,now,canSee,found){
  weapon.visible=!found
  if(!active||challenged||!p.hp)return
  const leader=staff.find(o=>o.hp)
  if(!leader)return
  if(!staff.some(o=>o.count)&&!(p.pos.z> -7.4&&canSee(leader.pos,p.pos)))return
  challenged=true
  leader.msg=leader.line
  leader.time=2.94
  // Stagger their approaches. The front pair steps forward first, leaving
  // a brief opening to sidestep the charge or run for the desk.
  let i=0
  for(const o of staff)if(o.hp){
   o.count=Math.max(1,o.count);o.join=true;o.lost=false
   o.quietUntil=now+(o.ceo?2.18:1.1+.69*Math.floor(i++/2))
   o.nextShout=o.quietUntil+3.3;o.nextThrow=Infinity
  }
 }
 function near(pos){
  return active&&Math.hypot(pos.x-weapon.position.x,pos.z-weapon.position.z)<1.26
 }
 function mission(staff,p,found){
  if(!active||!p.hp)return ''
  const alive=staff.filter(o=>o.hp).length
  const broken=desk.level===2
  if(!alive)return found?'승강기로 돌아가 1층 로비로 이동하세요':'대표이사 책상 앞에서 기관총을 챙기세요'
  if(!challenged)return '복도 끝 대표이사실로 들어가세요'
  if(!found&&near(p.pos))return (broken?'책상 잔해 앞':'대표이사 책상 아래')+' · 기관총 챙기기'
  return '이사회  '+alive+'명 남음'+(found?'':broken?'   ·   잔해 앞 기관총':'   ·   창가 책상 아래 기관총')
 }
 return {root,weapon,enter,update,near,mission}
}
