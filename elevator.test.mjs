import test from 'node:test'
import assert from 'node:assert/strict'
import {elevator} from './lift.js'
import {lensForPlate,plate,keyCenter} from './lift-view.js'
import {PerspectiveCamera,Vector3} from 'three'

function board(car){
 const entry=car.floor===1?-15.2:-14.2
 car.step(.02,0,entry)
 assert.ok(car.inCab&&car.boarding&&!car.choosing)
 assert.equal(car.choose(6),false)
 assert.equal(car.request(),false)
 car.step(.20,0,-14.7)
 assert.ok(car.focus>0&&car.focus<1&&!car.choosing)
 car.step(.14,0,-14.7)
 assert.ok(car.choosing&&car.inCab&&car.focus===1)
}


test('Panel activates inside only and can be reopened after dismissal',()=>{
 const car=elevator()
 assert.equal(car.floor,3)
 assert.equal(car.request(),false)
 assert.equal(car.choose(2),false)
 car.step(.02,0,-13.3)
 assert.equal(car.choosing,false)
 car.step(3,0,-13.68)
 assert.ok(!car.choosing&&!car.inCab&&!car.request())
 car.step(.29,0,-14.5)
 assert.ok(car.boarding&&!car.choosing)
 car.step(.06,0,-13.92)
 assert.ok(!car.inCab&&!car.choosing&&!car.boarding&&car.focus===0)
 car.step(.5,0,-14.7,null,false)
 assert.ok(!car.choosing&&!car.boarding&&!car.request())
 board(car)
 for(const n of [0,'2',2.5,3,8,NaN])assert.equal(car.choose(n),false)
 car.dismiss()
 car.step(.04,0,-14.7)
 assert.equal(car.choosing,false)
 assert.ok(car.request()&&car.choosing)
 car.dismiss()
 car.step(.02,0,-12)
 board(car)
})

test('Return trips 3–2–1, 1–7, intermediate offices, lobby and back',()=>{
 const car=elevator()
 for(const to of [2,1,7,6,4,5,3,1,3]){
   const from=car.floor,dir=Math.sign(to-from)
   car.step(.02,0,from===1?-25:-11)
   assert.ok(!car.inCab)
   car.step(.85,0,from===1?-15.71:-13.7)
   assert.ok(!car.inCab&&!car.choosing)
   board(car)
   assert.ok(car.choose(to))
   assert.equal(car.destination,to)
   assert.ok(car.riding&&!car.choosing)
   assert.equal(car.request(),false)
   assert.equal(car.choose(from===1?5:1),false)
   const heard=[],levels=new Set()
   let prev=from
   for(let i=0;i<400&&car.riding;i++){
     car.step(.027,0,-14.7,kind=>heard.push(kind))
     levels.add(car.level)
     assert.ok(car.gap(true)*car.gap(false)===0)
     if(car.floor!==prev){
       assert.equal(car.floor,to)
       assert.equal(car.gap(true)+car.gap(false),0)
       prev=to
     }
   }
   assert.deepEqual([...levels],Array.from({length:1+Math.abs(to-from)},(_,i)=>(from+i*dir)+'F'))
   assert.deepEqual(heard,['close','arrive','open'])
   assert.equal(car.floor,to)
   assert.equal(car.arrived,to===1)
   assert.ok(!car.riding)
   assert.equal(car.gap(true),to===1?0:1)
   assert.equal(car.gap(false),to===1?1:0)
   car.step(.04,0,-14.7)
   assert.equal(car.choosing,false)
 }
})

test('Dispatch waits for the player, ascends to 3F, locks only selection until released',()=>{
 const car=elevator(),heard=[]
 const tick=(dt,z=-10)=>car.step(dt,0,z,s=>heard.push(s))
 assert.ok(car.summon())
 assert.ok(car.waiting&&car.locked&&!car.riding)
 assert.equal(car.summon(),false)
 tick(.28)
 assert.ok(car.gap(true)>0&&car.gap(true)<1)
 tick(80)
 assert.equal(car.level,'1F')
 assert.ok(car.waiting&&!car.arrived)
 assert.equal(car.gap(true),0)
 assert.equal(car.gap(false),0)
 assert.ok(car.approach())
 assert.equal(car.approach(),false)
 const indicators=new Set()
 for(let i=0;i<300;i++){
   tick(.01)
   assert.equal(car.floor,3)
   assert.ok(car.locked&&!car.riding&&!car.waiting&&!car.choosing)
   assert.equal(car.gap(false),0)
   indicators.add(car.level)
   if(i<195)assert.equal(car.gap(true),0)
   if(i<257)assert.ok(car.ascending)
 }
 assert.deepEqual([...indicators],['1F','2F','3F'])
 assert.deepEqual(heard,['close','stop','open'])
 assert.equal(car.gap(true),1)
 assert.ok(!car.ascending)
 tick(.02,-14.7)
 assert.ok(car.inCab&&!car.choosing)
 assert.equal(car.request(),false)
 assert.equal(car.choose(2),false)
 assert.ok(car.release())
 assert.ok(!car.choosing&&!car.locked)
 board(car)
 assert.ok(car.choose(2))
 tick(3,-14)
 assert.equal(car.floor,2)
 assert.equal(car.summon(),false)
})

test('An early approach waits for closure and releasing outside rearms boarding',()=>{
 const car=elevator()
 car.summon()
 assert.ok(car.approach())
 car.step(.66,0,-12)
 assert.equal(car.level,'1F')
 assert.equal(car.gap(true),0)
 car.step(4,0,-12)
 assert.ok(car.locked&&!car.ascending&&car.gap(true)===1)
 car.release()
 assert.equal(car.choosing,false)
 board(car)
 assert.ok(car.choosing&&car.choose(1))
 assert.equal(car.summon(),false)
 car.step(4,0,-14.5)
 assert.ok(car.arrived)
})

test('The live hit regions project onto both 3D keypads at phone and desktop sizes',()=>{
 for(const [w,h] of [[320,640],[360,780],[390,844],[430,932],[667,320],[820,450],[1280,720],[1440,900],[2560,1440],[3840,2160]]){
  const fov=w/h<.82?72:58
  for(const side of [-1,1]){
   const cam=new PerspectiveCamera(fov,w/h,.047,90)
   const {eye,turn,face}=lensForPlate(w,h,fov,side,-10)
   cam.position.copy(eye);cam.quaternion.copy(turn);cam.updateMatrixWorld()
   assert.ok(Math.abs(eye.x)<1.41&&Math.abs(eye.z+24.7)<1.6)
   const m=face.slice(9,-1).split(',').map(Number)
   const centers=Array.from({length:7},(_,i)=>keyCenter(i+1))
   assert.equal(new Set(centers.map(c=>c.x+'/'+c.y)).size,7)
   for(const u of [-plate.w/2,...centers.map(c=>c.x-plate.w/2),plate.w/2])
   for(const v of [-plate.h/2,...centers.map(c=>c.y-plate.h/2),plate.h/2]){
    const actual=new Vector3(side*plate.x,plate.y-v*plate.unit,plate.z-10+side*u*plate.unit).project(cam)
    const k=1+u*m[3]
    const dx=(u*m[0]+m[12])/k,dy=v*m[5]/k
    assert.ok(Math.abs(actual.x)<1&&Math.abs(actual.y)<1&&actual.z>0&&actual.z<1)
    assert.ok(Math.abs(actual.x*w/2-dx)<1e-5&&Math.abs(actual.y*h/2+dy)<1e-5)
   }
  }
 }
})
