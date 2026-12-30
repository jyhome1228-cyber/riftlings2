import * as T from 'three'
import {fitDesk} from './workstation.js'
import {softPatch} from './surfaces.js'

// A shared atlas keeps the meeting deck, whiteboard, print and menus on one draw.
function graphics(){
 const c=document.createElement('canvas')
 c.width=c.height=1024
 const g=c.getContext('2d')
 const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const text=(color,txt,x,y,size,bold=600)=>{
  g.font=bold+' '+size+'px Arial, sans-serif';g.fillStyle=color;g.fillText(txt,x,y)
 }
 const arc=(color,x,y,r,start=0,end=Math.PI*2)=>{
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,start,end);g.fill()
 }
 const cream='#f1ecdf',ink='#15242c',red='#d85131',blue='#164b68'
 fill(ink,0,0,1024,1024)
 // The same deck appears on the wall and the presenter’s laptop.
 fill(cream,0,0,800,450)
 fill(red,392,0,408,450)
 g.save();g.beginPath();g.rect(392,0,408,450);g.clip()
 for(let i=0;i<8;i++){
  let y=5+i*45,x=465+i*12
  g.beginPath();g.moveTo(x,y);g.lineTo(x+196,y-80);g.lineTo(x+290,y-28);g.lineTo(x+84,y+57)
  g.closePath();g.fillStyle=i%2?'#eab996':ink;g.fill()
 }
 g.restore()
 text(ink,'NINE  DESIGN   STUDIO',35,42,14)
 fill(ink,35,60,320,2)
 text(ink,'Object',30,190,87,700);text(ink,'Studies',30,267,87,700)
 text(ink,'소재와 형태의 관계',36,313,20,500)
 fill(ink,34,388,324,1)
 text(ink,'Q4     Design Review',35,417,14)
 text(ink,'03',335,417,15)
 // Whiteboard written with marker and square swatches pinned up in groups.
 fill('#e6e9e4',0,452,800,376)
 for(let i=0;i<1000;i++)fill('rgba(0,52,70,.024)',i*217%800,456+(i*41%368),i%8+3,1)
 text('#263639','Concept workshop',33,498,24)
 text('#6b797c','STUDIO   03',660,496,15)
 fill('#5d767f',32,511,728,2)
 for(let j=0;j<3;j++){
  const x=38+j*252
  text(blue,['01     Research','02     Form','03     Finish'][j],x,544,16)
  if(j)fill('#89a0a1',x-17,531,1,270)
  for(let i=0;i<6;i++){
   if(j===1&&(i===1||i===3))continue
   g.save();g.translate(x+32+(i%3)*69,595+82*Math.floor(i/3));g.rotate(Math.sin(i*7+j)*.105)
   fill('#bfc7c2',-27,-24,57,56)
   fill(['#f4d385','#f6a38a','#8cc8b7','#ffe09d'][(i+j)%4],-28,-28,56,56)
   for(let k=0;k<4;k++)fill('#666357',-19,-15+k*7,23+Math.sin(k*8+i)*11,1.4)
   g.restore()
  }
  text(blue,['Audience?','Scale  +  rhythm','Test samples'][j],x+21,761,16,400)
  g.strokeStyle=j===1?'#b04230':blue;g.lineWidth=2;g.beginPath()
  g.ellipse(x+94,754,92,24,-.04,0,Math.PI*2);g.stroke()
 }
 // A vertically framed Bauhaus-inspired house print and a chalk menu.
 fill('#f3e5ca',802,0,222,334)
 text(ink,'PAUSE',814,60,53,700)
 for(let i=0;i<4;i++)arc(i%2?ink:red,913,89+42*i,82,0,Math.PI)
 text(ink,'STUDIO   COFFEE   CLUB',817,319,12)
 fill('#182923',802,336,222,287)
 text(cream,'Coffee',817,396,42)
 fill(cream,818,413,191,2)
 ;['Espresso','Americano','Café latte','Flat white','Tea'].forEach((v,i)=>{
  text(cream,v,818,449+30*i,15);text('#dab08e',i===4?'HOT':'H  ·  I',970,449+30*i,12)
 })
 fill('#c75536',803,628,221,199)
 g.save();g.translate(803,628);g.scale(1,.596)
 text(cream,'BREW',15,60,56,700)
 for(let i=0;i<7;i++)arc(i%2?'#c75536':cream,111,196,94-i*13)
 text(cream,'STUDIO   COFFEE   CLUB',17,319,12)
 g.restore()
 fill('#212b2c',0,831,1024,192)
 for(let i=0;i<3;i++){
  const x=i*285
  fill(['#425966','#3e6a5e','#83503e'][i],x,831,280,192)
  text(cream,['종이','플라스틱','일반 쓰레기'][i],x+16,908,34)
  text(cream,['PAPER','PLASTIC','GENERAL'][i],x+18,969,23)
 }
 fill('#182923',858,831,166,192)
 g.save();g.translate(858,831);g.scale(.75,.575)
 text(cream,'BLEND',11,60,54,700)
 for(let j=0;j<3;j++){
  for(let i=0;i<3;i++)arc((i+j)%2?red:cream,51+60*i,126+j*59,30,(i+j)*Math.PI/2,(i+j+2)*Math.PI/2)
 }
 text(cream,'STUDIO   COFFEE   CLUB',17,319,12)
 g.restore()
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return new T.MeshBasicMaterial({map:t})
}

export function furnishSuites({hall,mesh,oak,solid,batch}){
 const ink=0x20292a,metal=0x9ca6a7,pale=0xdedcd2,timber=0x896148,green=0x426250
 const matte=new T.MeshPhongMaterial({vertexColors:true,specular:0x101217,shininess:14})
 const alloy=new T.MeshPhongMaterial({vertexColors:true,specular:0x90949a,shininess:38})
 const lights=new T.MeshBasicMaterial({vertexColors:true})
 const art=graphics(),cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16)
 const thin=new T.CylinderGeometry(.5,.5,1,8)
 const ring=new T.TorusGeometry(.5,.075,5,14)
 const drop=new T.SphereGeometry(.5,8,6)
 const shadow=softPatch(0x0a0f16,.55)
 const patch=new T.PlaneGeometry().rotateX(-Math.PI/2)
 const contact=(x,y,z,w,d)=>mesh(hall,shadow,x,y+.001,z,w,1,d,patch)
 // Rounded upholstery with smooth normals across the panel corners.
 const cushion=new T.BoxGeometry(1,1,1,3,3,3)
 const p=cushion.attributes.position,n=cushion.attributes.normal
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i)
  const base=v.clone().clampScalar(-1/6,1/6)
  v.sub(base).normalize()
  n.setXYZ(i,v.x,v.y,v.z)
  v.multiplyScalar(.086).addScaledVector(base,2.484)
  p.setXYZ(i,v.x,v.y,v.z)
 }
 const cache=new Map()
 // Baking tints and lower-edge occlusion into reusable indexed primitives
 // allows the hallway batch to collapse all solid props to three materials.
 function part(color,x,y,z,w,h,d,shape=cube,mat=matte){
  const key=shape.id+'-'+color
  if(!cache.has(key)){
   const geo=shape.clone(),pos=geo.getAttribute('position')
   const colors=new Float32Array(pos.count*3),tint=new T.Color(color)
   for(let i=0;i<pos.count;i++){
    const l=mat===lights?1:.85+.30*pos.getY(i)
    colors[i*3]=tint.r*l;colors[i*3+1]=tint.g*l;colors[i*3+2]=tint.b*l
   }
   geo.setAttribute('color',new T.BufferAttribute(colors,3));cache.set(key,geo)
  }
  return mesh(hall,mat,x,y,z,w,h,d,cache.get(key))
 }
 const wood=(x,y,z,w,h,d)=>mesh(hall,oak,x,y,z,w,h,d)
 const cyl=(c,x,y,z,w,h,s=round,m=matte)=>part(c,x,y,z,w,h,w,s,m)
 const rod=(c,x,y,z,w,h)=>cyl(c,x,y,z,w,h,thin,alloy)
 const lit=(c,x,y,z,w,h,d)=>part(c,x,y,z,w,h,d,cube,lights)
 const graphic=(rect,x,y,z,w,h,angle=0)=>{
  const [u,v,s,t]=rect,plane=new T.PlaneGeometry(),uv=plane.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(u+uv.getX(i)*s)/1024,1-(v+(1-uv.getY(i))*t)/1024)
  const m=mesh(hall,art,x,y,z,w,h,1,plane);m.rotation.y=angle;return m
 }
 function cup(x,y,z,col=pale){
  contact(x,y,z,.214,.167)
  cyl(col,x,y+.047,z,.08,.094)
  cyl(0x3b251b,x,y+.094,z,.071,.002)
  part(col,x+.043,y+.05,z,.051,.058,.067,ring)
 }
 function planter(x,z){
  solid(x,z,.245,.245,1.45)
  cyl(0xcebd9c,x,.276,z,.462,.547,new T.CylinderGeometry(.5,.379,1,22))
  cyl(0x5a4236,x,.552,z,.428,.015)
  for(let i=0;i<19;i++){
   const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),rise=.33+i*.034,r=.308-i*.01
   const len=Math.hypot(r,rise)
   const stem=rod(0x3c5034,x+r*dx*.5,.548+rise*.5,z+r*dz*.5,.013,len)
   stem.rotation.set(Math.atan2(r,rise),a,0,'YXZ')
   const leaf=part([0x37593e,0x587348,0x344e33,0x466842][i%4],x+r*dx, .55+rise,z+r*dz,.108,.411,.038,drop)
   leaf.rotation.set(.39+1.23*r,a,.31*Math.cos(a),'YXZ')
  }
 }
 // RIGHT · Design review room
 const cx=4.63,cz=-13
 const deck=[3,3,794,444]
 part(ink,cx,1.81,-17.84,2.90,1.67,.093)
 graphic(deck,cx,1.81,-17.79,2.84,1.598)
 part(ink,cx,.876,-17.804,1.08,.075,.094)
 lit(0x75cee0,cx+.45,.876,-17.755,.015,.007,.003)
 // Small video-conferencing camera above the display.
 part(ink,cx,2.684,-17.83,.242,.074,.08)
 cyl(0x4e6072,cx,2.684,-17.784,.054,.04).rotation.x=Math.PI/2
 cyl(0x102134,cx,2.684,-17.761,.036,.011).rotation.x=Math.PI/2
 // End wall acoustic battens. Gaps reveal their recessed dark backing.
 for(const z of [-17.9,-8.12]){
  part(0x422f28,cx,1.77,z,4.54,3.51,.036)
  const face=z<-12?1:-1
  for(let i=-24;i<=24;i++){
   const color=[0x987456,0x936b4a,0x876345][Math.abs(i)%3]
   const batten=(y,h)=>part(color,cx+i*.092,y,z+.035*face,.062,h,.03)
   if(z<-12&&Math.abs(i)<16){
    batten(.52,.994);batten(3.06,.91)
   }else batten(1.77,3.49)
  }
 }
 planter(6.343,-17.165)
 part(0x242f32,6.89,1.7,-12.78,.073,1.55,3.32)
 graphic([4,456,790,368],6.85,1.7,-12.78,3.25,1.485,-Math.PI/2)
 part(metal,6.827,.935,-12.78,.132,.023,3.31,cube,alloy)
 for(let j=0;j<3;j++)part([ink,0x3e648a,0xb74032][j],6.805,.96,-12.4+j*.19,.019,.019,.138)
 // One leaf, shadow reveal, four angled legs and two flush power hatches.
 const meeting=solid(cx,cz,.62,2.18,.76),meetingStart=hall.children.length
 wood(cx,.727,cz,1.24,.064,4.36)
 part(0x44382c,cx,.684,cz,1.19,.03,4.29)
 part(ink,cx,.608,cz,.22,.095,3.47)
 for(const side of [-1,1]){
  const z=cz+side*1.62
  part(ink,cx,.647,z,1.06,.061,.09)
  for(const j of [-1,1]){
   part(ink,cx+j*.46,.325,z,.07,.655,.078).rotation.z=.22*j
   part(0x12171b,cx+j*.53,.023,z,.088,.045,.094)
  }
  part(ink,cx,.761,cz+side*1.19,.13,.008,.47)
  part(metal,cx,.766,cz+side*1.19,.12,.004,.422,cube,alloy)
 }
 const board=hall.children.slice(meetingStart)
 // Upholstered meeting chairs on five-star bases.
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const z=cz-1.59+1.06*i,x=cx+side*(.808+.022*Math.cos(i*13+side))
  solid(x,z,.255,.274,1.02)
  const leather=i===3?0x3b5552:0x344949
  rod(metal,x,.25,z,.048,.359)
  rod(ink,x,.175,z,.075,.198)
  for(let j=0;j<5;j++){
   const a=j*Math.PI*.4+.19*i,dx=Math.sin(a),dz=Math.cos(a)
   part(0x566461,x+.124*dx,.091,z+.124*dz,.032,.036,.248,cube,alloy).rotation.y=a
   part(ink,x+.239*dx,.045,z+.239*dz,.062,.085,.054,drop)
  }
  part(ink,x,.417,z,.415,.048,.436)
  part(leather,x,.472,z,.458,.077,.486,cushion)
  part(ink,x+.237*side,.715,z,.045,.55,.379,cushion).rotation.z=-.165*side
  part(leather,x+.208*side,.802,z,.064,.473,.456,cushion).rotation.z=-.165*side
  for(let k=0;k<5;k++){
   part(0x2b3d3e,x+side*(.147+.014*k),.638+.084*k,z,.007,.006,.39)
  }
  for(const j of [-1,1]){
   part(ink,x+.042*side,.557,z+j*.248,.041,.197,.033)
   part(0x22302f,x,.669,z+j*.248,.259,.045,.049,cushion)
  }
 }
 // Suspended task light over the centre line.
 for(const j of [-1,1])rod(ink,cx,3.05,cz+j*1.21,.008,.997)
 part(ink,cx,2.545,cz,.125,.093,3.33)
 lit(0xffefc8,cx,2.491,cz,.104,.017,3.298)
 const accessories=hall.children.length
 // Speakerphone, enamel cups, sketch pads, loose swatches and laptop.
 contact(cx,.759,cz,.407,.409)
 cyl(ink,cx,.782,cz,.238,.046)
 cyl(0x4eabba,cx,.807,cz,.192,.005,round,lights)
 cyl(0x243137,cx,.811,cz,.181,.006)
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7
  cyl(0x121f20,cx+.071*Math.cos(a),.815,cz+.071*Math.sin(a),.012,.005,thin)
 }
 for(const [s,j] of [[-1,-1],[1,1],[-1,2]]){
  const x=cx+.383*s,z=cz+.94*j-.361
  contact(x,.759,z,.445,.339)
  part(0x123f54,x,.77,z,.288,.022,.228).rotation.y=.12*j
  part(0xf8efe2,x,.783,z,.269,.008,.218).rotation.y=.12*j
  part(ink,x,.792,z,.008,.009,.168).rotation.y=.28
  cup(x-.19*s,.76,z+.206,j===1?0xba6742:pale)
 }
 const lx=cx-.277,lz=cz+.03
 contact(lx,.759,lz,.423,.51)
 part(metal,lx,.768,lz,.231,.018,.36,cube,alloy)
 part(ink,lx+.019,.779,lz,.118,.007,.341)
 part(0x757d7f,lx-.075,.778,lz,.07,.003,.135)
 for(let k=0;k<6;k++)for(let i=0;i<16;i++)part(0x505658,lx-.03+k*.018,.784,lz-.15+i*.02,.014,.004,.016)
 part(ink,lx+.126,.89,lz,.016,.223,.363).rotation.z=-.18
 const laptop=graphic(deck,lx+.112,.89,lz,.345,.194,-Math.PI/2)
 laptop.rotation.set(0,-Math.PI/2,-.18,'ZYX')
 board.push(...hall.children.slice(accessories))
 fitDesk(meeting,hall,board,batch,'hall')
 // LEFT · Coffee lounge
 const kx=-4.06
 solid(kx,-17.52,1.873,.36,.934)
 part(0x363733,kx,.435,-17.56,3.735,.865,.587)
 part(0xd8cec0,kx,.905,-17.53,3.75,.06,.75)
 for(let i=0;i<6;i++){
  const x=kx-1.55+.62*i
  wood(x,.478,-17.24,.612,.779,.049)
  part(ink,x,.786,-17.206,.212,.021,.025)
  wood(x,2.174,-17.654,.61,.791,.425)
  part(0x513924,x,1.767,-17.65,.614,.023,.43)
 }
 lit(0xffe3aa,kx,1.747,-17.52,3.68,.022,.071)
 // Staggered glazed tiles, bright along the strip lighting.
 part(0x8e9488,kx,1.349,-17.884,3.73,.827,.031)
 for(let j=0;j<6;j++)for(let i=0;i<14;i++){
  const width=(i===13||i===0)?.132:.263
  const x=kx+(i-6.5)*.27+(i===0?.066:i===13?-.066:0)
  part([0xb7beaf,0xc5c2ae,0xb4bbac,0xcaccbd,0xd3d3bd,0xe0dbc2][j],x,1.009+j*.135,-17.851,width,.127,.033)
 }
 // Refrigerator with recessed seam and water dispenser.
 solid(-6.4,-17.484,.438,.405,2.17)
 part(0x484b4d,-6.4,1.084,-17.5,.896,2.15,.784)
 part(metal,-6.4,.391,-17.071,.887,.681,.091,cube,alloy)
 for(const j of [-1,1]){
  part(0xa5aba8,-6.4+j*.224,1.454,-17.071,.437,1.389,.093,cube,alloy)
  part(ink,-6.4+j*.049,1.31,-17.006,.027,.532,.038)
 }
 part(0x323f45,-6.633,1.416,-17.011,.248,.401,.032)
 lit(0x82dbe1,-6.633,1.567,-16.99,.169,.016,.012)
 // Sink, tap and washing-up bottle.
 part(metal,-5.365,.939,-17.507,.727,.016,.424,cube,alloy)
 part(0x394749,-5.365,.948,-17.507,.654,.005,.365)
 cyl(0x8b9ca0,-5.365,.953,-17.486,.081,.004)
 rod(metal,-5.365,1.111,-17.747,.036,.356)
 rod(metal,-5.365,1.274,-17.63,.036,.261).rotation.x=Math.PI/2
 rod(metal,-5.365,1.241,-17.507,.044,.076)
 cyl(0x778e70,-4.892,1.028,-17.719,.084,.186)
 rod(ink,-4.892,1.134,-17.719,.031,.057)
 part(ink,-4.892,1.162,-17.707,.022,.013,.054)
 // Group head, pressure gauge, portafilter and ribbed drip tray.
 const ex=-3.45
 contact(ex,.935,-17.502,1.151,.68)
 contact(-3.976,.935,-17.61,.407,.473)
 contact(-4.892,.935,-17.715,.188,.199)
 part(ink,ex,1.185,-17.614,.643,.488,.344)
 part(0x5e7375,ex,1.428,-17.549,.697,.184,.483,cube,alloy)
 part(0x162323,ex,1.434,-17.299,.608,.137,.019)
 for(const s of [-1,1]){
  const x=ex+.14*s
  cyl(metal,x,1.315,-17.397,.113,.063,round,alloy)
  rod(ink,x+.036*s,1.304,-17.302,.034,.18).rotation.set(Math.PI/2,.355*s,0,'YXZ')
  rod(metal,x,1.254,-17.397,.034,.068)
  for(let i=-1;i<=1;i++)lit(i?0xcbbda5:0x8fdac8,x+.05*i,1.433,-17.282,.031,.021,.016)
  cup(x,1.01,-17.384)
 }
 part(metal,ex,.97,-17.495,.686,.067,.513,cube,alloy)
 for(let i=0;i<22;i++)part(ink,ex-.315+i*.03,1.005,-17.36,.009,.005,.201)
 for(let i=0;i<3;i++)cup(ex+i*.137-.18,1.521,-17.545)
 part(ink,-3.976,1.078,-17.61,.212,.286,.271)
 cyl(0x3c2b24,-3.976,1.34,-17.629,.179,.247)
 cyl(ink,-3.976,1.465,-17.629,.204,.021)
 for(let j=0;j<3;j++){
  const x=-2.91+j*.232
  contact(x,.935,-17.574,.294,.262)
  cyl(j===1?0xb27249:0xdfd7c6,x,1.064,-17.574,.166,.261)
  cyl(0x705443,x,1.204,-17.574,.171,.036)
  part(ink,x,1.066,-17.489,.093,.051,.007)
 }
 part(timber,-4.505,1.352,-17.732,.532,.708,.048)
 graphic([805,338,215,281],-4.505,1.352,-17.705,.486,.653)
 // Soft banquette, turned pedestal tables, slatted backing and cone pendants.
 solid(-6.49,-12.93,.399,2.53,1.125)
 part(timber,-6.533,.209,-12.93,.705,.397,5.043)
 part(green,-6.488,.456,-12.93,.813,.119,5.039)
 part(0x2c4435,-6.786,.814,-12.93,.157,.675,5.036)
 for(let j=0;j<36;j++)part(green,-6.699,.811,-15.38+.14*j,.088,.676,.128,cushion).rotation.z=.11
 for(let j=0;j<3;j++){
  const z=-14.689+1.76*j,x=-5.741
  const cafe=solid(x,z,.426,.426,.76),start=hall.children.length
  cyl(ink,x,.035,z,.526,.07)
  rod(ink,x,.39,z,.074,.69)
  cyl(0x815937,x,.715,z,.873,.051)
  cyl(0xe6d7c0,x,.751,z,.868,.022)
  cup(x-.164,.764,z+.132,j===1?0x526c56:pale)
  if(j!==1){
   contact(x+.102,.763,z-.081,.398,.289)
   part(0x975939,x+.102,.776,z-.081,.238,.026,.182).rotation.y=.39
  }
  fitDesk(cafe,hall,hall.children.slice(start),batch,'hall').round=true
  rod(ink,x,3.078,z,.012,.941)
  cyl(ink,x,3.522,z,.148,.053)
  cyl(0xaa8050,x,2.615,z,.092,.141,round,alloy)
  cyl(0x203b35,x,2.454,z,.492,.213,new T.CylinderGeometry(.113,.5,1,26))
  cyl(0xffd69b,x,2.344,z,.468,.016,round,lights)
  part(ink,-6.886,2.04,z,.061,1.222,.844)
  graphic([[804,3,217,326],[805,631,217,193],[860,833,161,187]][j],-6.85,2.04,z,.779,1.156,Math.PI/2)
 }
 // Sorting station on the return wall.
 solid(-5.96,-8.443,.819,.303,.954)
 for(let i=0;i<3;i++){
  const x=-6.483+i*.524
  part(0x999e98,x,.46,-8.442,.506,.909,.541,cube,alloy)
  part(ink,x,.929,-8.442,.514,.057,.556)
  part(0x141b1c,x,.81,-8.715,.286,.122,.013)
  graphic([i*285+2,835,276,184],x,.531,-8.716,.368,.257,Math.PI)
 }
 // A cork pinboard and the wall clock above the staff notices.
 planter(-2.848,-8.703)
 part(ink,-4.611,1.692,-8.109,1.882,1.057,.068)
 part(0xab7e55,-4.611,1.692,-8.151,1.83,1.004,.031)
 for(let i=0;i<6;i++){
  const x=-5.16+i%3*.552,z=-8.178,y=1.471+.427*(i>2)+.032*Math.sin(4*i)
  part([pale,0xe6ce92,0xe3d7c5][i%3],x,y,z,.265,.354,.014).rotation.z=.052*Math.cos(i)
  part(0x415257,x,y+.111,z-.011,.181,.022,.004)
  for(let k=0;k<6;k++){
   const line=.179+Math.cos(i*23+k*8)*.036
   part(0x716554,x-.093+line*.5,y+.065-.035*k,z-.011,line,.007,.004)
  }
  part(0xb93e27,x,y+.149,z-.021,.022,.022,.023,drop)
 }
 const clockX=-3.165,clockY=2.064
 cyl(ink,clockX,clockY,-8.142,.432,.074,round).rotation.x=Math.PI/2
 cyl(pale,clockX,clockY,-8.183,.391,.019,round).rotation.x=Math.PI/2
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  part(ink,clockX+.167*Math.sin(a),clockY+.167*Math.cos(a),-8.195,.009,.029,.006).rotation.z=-a
 }
 part(ink,clockX+.013,clockY+.071,-8.203,.009,.146,.007).rotation.z=-.176
 part(ink,clockX+.003,clockY-.048,-8.206,.017,.117,.007).rotation.z=.027
}
