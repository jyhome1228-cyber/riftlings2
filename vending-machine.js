import * as T from 'three'

// All office floors share a hall. The lobby faces the other side of the car.
// Keep positions, collision and the mug handoff in the same world frame.
const nozzleX=-.11, trayY=.725, cupZ=.26
function station(x,z,front){
 return {x,z,front,cup:new T.Vector3(x+front*nozzleX,trayY+.078,z+front*cupZ)}
}
const office=station(2.47,-22.39,1), ground=station(-2.43,-26.98,-1)
export function coffeeStation(floor){return floor===1?ground:office}

// The backlit poster is drawn once, including the enamel cup and foil type.
function coffeePoster(){
 const cv=document.createElement('canvas')
 cv.width=512;cv.height=384
 const g=cv.getContext('2d'), ink='#342023', cream='#fff5d4'
 const paper=g.createLinearGradient(0,0,0,384)
 paper.addColorStop(0,'#efb253');paper.addColorStop(.25,'#ffcf74');paper.addColorStop(1,'#ed8d32')
 g.fillStyle=paper;g.fillRect(0,0,512,384)
 function oval(color,x,y,rx,ry){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()
 }
 function type(text,color,x,y,size){
  g.fillStyle=color;g.font='900 '+size+'px Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif'
  g.fillText(text,x,y)
 }
 oval('#ffe7a5',413,136,145,145)
 oval('#c26527',380,310,117,14)
 oval(cream,369,286,126,28)
 oval('#eeb173',369,282,98,19)
 g.strokeStyle='#a22b25';g.lineWidth=23
 g.beginPath();g.arc(435,213,45,-Math.PI*.65,Math.PI*.63);g.stroke()
 const enamel=g.createLinearGradient(261,0,451,0)
 enamel.addColorStop(0,'#a7281d');enamel.addColorStop(.25,'#ed4823');enamel.addColorStop(1,'#922325')
 g.fillStyle=enamel;g.beginPath();g.moveTo(261,157)
 g.bezierCurveTo(264,261,284,293,356,293)
 g.bezierCurveTo(428,293,448,261,451,157);g.fill()
 oval(cream,356,157,95,27);oval(ink,356,158,85,20);oval('#7d3722',350,155,66,14)
 g.lineCap='round';g.lineWidth=9;g.strokeStyle=cream
 for(const x of [326,356,386]){
  g.beginPath();g.moveTo(x,122);g.bezierCurveTo(x+22,97,x-20,83,x,56);g.stroke()
 }
 type('N I N E   T O W E R',ink,32,69,20)
 g.fillStyle=ink;g.fillRect(33,89,192,3)
 type('커피',ink,22,210,112)
 g.fillStyle=ink;g.fillRect(30,245,195,65)
 g.textAlign='center';type('사내 무료',cream,128,291,39)
 g.fillStyle=ink;g.fillRect(0,346,512,38)
 type('C O F F E E     B R E A K',cream,256,371,16)
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}

export function vendingMachines({hall,lobby,mesh,batch,liftZ,softPatch}){
 const root=new T.Group(), plane=new T.PlaneGeometry(1,1)
 const disk=new T.CylinderGeometry(.5,.5,1,24).rotateX(Math.PI/2)
 const spout=new T.CylinderGeometry(.5,.5,1,16)
 const led=new T.MeshBasicMaterial({color:0xffc35a})
 const part=(...args)=>mesh(root,...args)
 const shell=0x25303b, black=0x10141e, trim=0x89959e, brass=0xe9913f
 // Leave an open recess on the front. The same mug used at office desks
 // can slide straight off the tray without passing through a cabinet face.
 part(shell,0,1.06,-.115,.88,2,.51)
 part(shell,0,.38,.25,.88,.64,.22)
 part(shell,0,1.65,.25,.88,.82,.22)
 part(shell,-.391,.97,.25,.098,.54,.22)
 part(shell,.281,.97,.25,.318,.54,.22)
 part(black,nozzleX,.97,.145,.464,.54,.01)
 part(black,0,.045,0,.79,.09,.63)
 part(black,0,2.07,0,.856,.02,.714)
 for(const side of [-1,1]){
  part(trim,side*.423,1.06,.363,.009,1.98,.011)
  part(black,side*.441,1.06,.275,.004,1.956,.011)
  for(let j=0;j<6;j++)part(black,side*.441,.22+j*.033,-.075,.004,.015,.384)
 }
 part(black,0,1.651,.365,.824,.664,.018)
 part(coffeePoster(),0,1.651,.375,.792,.594,1,plane)
 part(brass,0,1.273,.364,.83,.017,.012)
 // Mechanical nozzle, drip grate, illuminated push switch and status strip.
 part(black,nozzleX,1.216,cupZ,.17,.048,.17,spout)
 part(trim,nozzleX,1.166,cupZ,.047,.055,.047,spout)
 part(trim,nozzleX,trayY-.013,.271,.46,.026,.25)
 for(let i=-5;i<=5;i++)part(black,nozzleX+i*.038,trayY,.27,.019,.003,.18)
 part(black,.267,.97,.364,.226,.505,.013)
 part(trim,.267,1.037,.372,.186,.186,.009,disk)
 part(led,.267,1.037,.381,.168,.168,.014,disk)
 part(black,.267,1.037,.392,.125,.125,.013,disk)
 part(led,.267,1.037,.4,.054,.054,.003,disk)
 part(led,nozzleX,1.226,.358,.396,.014,.023)
 for(let i=-1;i<=1;i++)part(led,.267+i*.046,.842,.375,.032,.012,.01)
 part(black,0,.667,.363,.83,.015,.01)
 part(brass,0,.62,.365,.83,.023,.014)
 for(let i=0;i<5;i++)part(black,0,.175+i*.037,.364,.692,.021,.011)
 if(softPatch)part(softPatch(0x090b13,.78),0,.012,.07,1.66,1.43,1,plane).rotation.x=-Math.PI/2
 batch(root)

 // Only one landing is visible at a time. Share buffers, poster and LED state.
 const other=root.clone()
 root.position.set(office.x,0,office.z);hall.add(root)
 other.position.set(ground.x,0,ground.z-liftZ);other.rotation.y=Math.PI;lobby.add(other)
 const rects=[office,ground].map(({x,z})=>[x,z,.445,.405,2.08])
 function update(near,dispensing,available=true){
  led.color.setHex(dispensing?0xff7133:!available?0x545967:near?0x68ffb6:0xffc35a)
 }
 return {rects,update}
}
