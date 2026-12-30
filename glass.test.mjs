import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {pane,castGlass,strikeGlass} from './glass.js'
import {createSplinters} from './splinters.js'

const make=(params={})=>pane({parent:new T.Group(),material:new T.MeshBasicMaterial(),
 width:1.2,height:2.6,y:1.3,z:-1,rect:[0,-1,.6,.06,2.6],...params})

test('Nearest pane, reverse approach, edge, range and height',()=>{
 const back=make({z:-2}),front=make(),s={x:0,z:0}
 const ray=(x,z,reach,y=1.3)=>castGlass([back,front],s,x,z,reach,y)
 assert.equal(ray(0,-1,2.5).pane,front)
 assert.equal(castGlass([back,front],{x:0,z:-3},0,1,3,1.3).pane,back)
 assert.ok(!ray(0,1,3)&&!ray(0,-1,.95)&&!ray(0,-1,2,3)&&!ray(.9,-1,2))
 front.recessed=true
 assert.equal(ray(0,-1,2.5).pane,back)
})

test('Side partition and a translated parent track the correct world impact',()=>{
 const parent=new T.Group()
 parent.position.set(2,0,-12)
 const side=make({parent,z:0,axis:'z',angle:-Math.PI/2})
 const start={x:1,z:-12.28}
 const hit=castGlass([side],start,1,0,1.1,1.44)
 assert.ok(hit.point.distanceTo(new T.Vector3(2,1.44,-12.28))<1e-5)
 assert.equal(castGlass([side],start,0,-1,1.1,1.4),null)
 parent.position.z-=1.2
 assert.equal(castGlass([side],start,1,0,1.1,1.44),null)
})

test('Only the struck pane breaks and each pane shatters once',()=>{
 const panel=make(),other=make({x:1.2})
 const hit=castGlass([panel,other],{x:.24,z:0},0,-1,1.4,1.3)
 const bursts=[],fx={burst:args=>bursts.push(args)}
 assert.equal(strikeGlass(hit,1.29,fx),true)
 assert.equal(strikeGlass(hit,1.29,fx),false)
 assert.ok(panel.rect.pane.broken&&!panel.sheet.visible&&other.sheet.visible&&!other.broken)
 assert.equal(bursts.length,1)
 assert.equal(bursts[0].hitX,.24)
 assert.equal(castGlass([panel,other],{x:.24,z:0},0,-1,1.4,1.3),null)
})

test('Repeated glass bursts stay bounded, settle and expire',()=>{
 const scene=new T.Scene(),fx=createSplinters(scene)
 const mesh=scene.getObjectByName('Tempered glass fragments')
 for(let i=0;i<6;i++){
  fx.burst({x:0,y:1.36,z:0,width:1.1,height:2.55,axis:i%2?'x':'z',dx:1,dz:-1})
  fx.update(.034)
  assert.ok(mesh.count>60&&mesh.count<=640)
 }
 for(let i=0;i<400;i++)fx.update(1/90)
 assert.ok(mesh.count>0&&mesh.instanceMatrix.array.every(Number.isFinite))
 for(let i=0;i<mesh.count;i++){
  const y=mesh.instanceMatrix.array[16*i+13]
  assert.ok(y>0&&y<.1)
 }
 for(let i=0;i<600;i++)fx.update(1/60)
 assert.ok(!mesh.visible&&mesh.count===0)
 fx.dispose()
 assert.equal(mesh.parent,null)
})

test('Settled chips skip GPU uploads until fading, packing or a fresh impact',()=>{
 const scene=new T.Scene(),fx=createSplinters(scene)
 const panel={x:0,y:1.36,z:0,width:1.1,height:2.55,axis:'x'}
 fx.burst(panel)
 const mesh=scene.getObjectByName('Tempered glass fragments'),film=mesh.geometry.attributes.film
 const version=()=>[mesh.instanceMatrix.version,film.version]
 for(let i=0;i<225;i++)fx.update(1/60)
 const before=version()
 for(let i=0;i<18;i++)fx.update(1/60)
 assert.deepEqual(version(),before)
 const count=mesh.count
 for(let i=0;i<65;i++)fx.update(1/60)
 assert.equal(mesh.instanceMatrix.version,before[0])
 assert.ok(film.version>before[1])
 assert.ok(Array.from({length:count},(_,i)=>film.getZ(i)).some(a=>a<1))
 fx.burst({...panel,x:2.5})
 assert.ok(mesh.instanceMatrix.version>before[0]&&mesh.count>count)
 assert.ok(mesh.instanceMatrix.array[16*count+12]>1.9)
 fx.dispose()
})
