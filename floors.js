import * as T from 'three'
export function buildFloors(scene,mesh,batch,city,steel,white,oak){
 const group=()=>{let g=new T.Group;scene.add(g);return g}
 const hall=group(),lobby=group(),cab=group(),doors=[],solids=[]
 const b=(...a)=>mesh(hall,...a),l=(...a)=>mesh(lobby,...a),c=(...a)=>mesh(cab,...a)
 const light=new T.MeshBasicMaterial({color:0xfff4d6})
 function sign(parent,text,x,y,z,w,h,bg='#132537'){
 const cv=document.createElement('canvas');cv.width=768;cv.height=148
 const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,148);ctx.font='bold 78px Arial';ctx.textAlign='center';ctx.fillStyle='#ffedbf';ctx.fillText(text,384,102,720)
 let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
 return mesh(parent,new T.MeshBasicMaterial({map:tex}),x,y,z,w,h,.025)
 }
 for(const j of [-1,1]){
 b(steel,j*1.33,1.48,-7.92,.12,2.96,.2)
 b(0xacab9e,j*3.76,1.8,-12.98,4.54,3.6,.16)
 b(0x506376,j*6,1.8,-10.5,.12,3.6,5)
 b(steel,j*1.46,1.55,-13,.13,3.1,.26)
 c(0x667581,j*1.56,1.6,-14.7,.08,3.2,3.4)
 c(0xd3c7ae,j*1.48,1,-14.7,.055,.065,3.3)
 for(const z of [-15.6,-14.6,-13.6])c(steel,j*1.515,1.62,z,.016,3.2,.03)
 for(const z of [-13,-16.4]){
 const door=mesh(scene,0x81919d,j*.74,1.56,z,1.48,3.13,.08)
 doors.push({door,j,front:z===-13})
 }
 l(0xb0b7b9,j*4.48,1.8,-16.4,5.9,3.6,.2)
 l(0x526173,j*7.4,1.9,-24,.16,3.8,15.3)
 for(let z of [-19,-24,-29]){
 l(0xb5aa99,j*5,1.85,z,1,3.7,1)
 solids.push([j*5,z,.5,.5])
 l(0x292f39,j*5,.18,z,1.05,.36,1.05)
 }
 l(oak,j*3.8,.51,-22,3,1.02,1.05)
 l(steel,j*3.8,1.06,-22,3.15,.095,1.18)
 solids.push([j*3.8,-22,1.56,.58])
 for(let k=-3;k<=3;k++)l(steel,j*3.8+k*.4,.52,-21.46,.019,1,.02)
 for(let k=-2;k<=2;k++)b(0x7c8585,j*3.78+k*.83,1.6,-12.88,.013,3.2,.019)
 }
 b(steel,0,3.24,-7.94,2.82,.61,.14)
 sign(hall,'ELEVATOR    ↑    3F',0,3.14,-7.83,2.55,.43)
 b(0x7f8483,0,-.04,-10.51,12,.08,5.03)
 b(white,0,3.58,-10.51,12,.08,5.03)
 for(let k=-5;k<=5;k++)b(steel,k,.002,-10.5,.014,.004,5)
 for(let z=-12;z<=-9;z++)b(steel,0,.002,z,12,.004,.012)
 for(let x=-4;x<=4;x+=2)b(light,x,3.5,-10.5,.11,.035,3.9)
 c(steel,0,-.035,-14.7,3.2,.07,3.4);c(steel,0,3.15,-14.7,3.2,.1,3.4)
 c(light,0,3.08,-14.7,1.7,.025,1.4)
 sign(hall,'↓     LOBBY     1F',0,2.95,-12.8,2,.32)
 l(0x9e9990,0,-.05,-24,15,.1,15.2)
 l(0x66737b,0,3.79,-24,15,.1,15.2)
 for(let i=-7;i<=7;i++){l(steel,i,.002,-24,.012,.004,15.2);l(steel,0,.002,-24+i,15,.004,.012);l(0x192634,i,.36,-31.5,.057,6.8,.1)}
 for(let x=-6;x<=6;x+=2)l(light,x,3.72,-24,.064,.05,14)
 sign(lobby,'SECURITY   DESK',0,2.86,-30,4.6,.78)
 l(steel,0,.68,-29,4.1,1.36,.8);solids.push([0,-29,2.05,.4])
 l(oak,0,1.39,-29,4.25,.08,1)
 for(let x of [-1,1])l(0x131825,x,1.66,-29,.68,.43,.075)
 for(let g of [hall,lobby,cab]){batch(g);g.traverse(m=>{if(m.isMesh)m.receiveShadow=true})}
 let state=0,t=0
 function animate(dt,z){
 if(!state&&z< -14.1)state=1
 if(state===1){t+=dt;if(t>=2.65)state=2}
 const close=T.MathUtils.smoothstep(t,0,.6),open=T.MathUtils.smoothstep(t,2,2.65)
 for(const {door,j,front} of doors)door.position.x=j*(.74+1.51*(front?1-close:open))
 lobby.visible=t>1.8;hall.visible=t<1.2||z> -16.5
 }
 function valid(x,z){
 if(z> -7.76)return z<7.53&&Math.abs(x)<5.94
 if(state===1)return false
 if(z> -8.25)return Math.abs(x)<1.08
 if(z> -12.76)return Math.abs(x)<5.67
 if(z> -16.67)return Math.abs(x)<1.27&&(state===2?z< -13.28:z> -16.11)
 return state===2&&z> -31.16&&Math.abs(x)<7.08&&!solids.some(([a,b,w,d])=>Math.abs(a-x)<w+.24&&Math.abs(b-z)<d+.24)
 }
 function clear(a,b){
 for(let t=.015;t<1;t+=.025){
 const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
 if(solids.some(([u,v,w,h])=>Math.abs(u-x)<w&&Math.abs(v-z)<h))return false
 if(z> -16.55&&Math.abs(x)>1.38)return false
 }
 return true
 }
 return {animate,valid,clear,solids,get riding(){return state===1},get arrived(){return state===2},get level(){return t>1.65?'1F':t>.85?'2F':'3F'}}
}
