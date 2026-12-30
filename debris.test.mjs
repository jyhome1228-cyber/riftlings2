import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {workstations} from './workstation.js'
import {createPropFX} from './props.js'
import {supported} from './debris.js'

function setup(count=1){
 const scene=new T.Scene()
 const stations=Array.from({length:count},(_,i)=>{
  const top=new T.Group()
  top.position.set(3*i,.755,0);scene.add(top)
  return {top,x:3*i,z:0,rect:[3*i,0,1.03,.49]}
 })
 const blocks=stations.map(d=>d.rect)
 const tables=workstations({scene,stations,items:[],blocks,oak:new T.MeshStandardMaterial(),invalidate(){}})
 return {scene,stations,tables}
}
function heights(mesh){
 return Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[i*16+13])
}
function advance(fx,frames){for(let i=0;i<frames;i++)fx.update(1/60)}
function strike(fx,desk,heavy,x=.61,z=-.49){
 return fx.hit({desk,point:new T.Vector3(desk.x+x,.755,z),dx:0,dz:1},heavy)
}

test('Torn surface stays inside a curved tabletop, including corner strikes and floor changes',()=>{
 const {tables,stations:[d]}=setup()
 d.round=true
 assert.equal(strike(tables,d,false,.99,.48),false)
 assert.equal(d.lines.visible,true)
 const attr=d.lines.geometry.attributes.position
 for(let i=0;i<attr.count;i++){
  assert.ok(Math.hypot(attr.getX(i)/d.rect[2],attr.getZ(i)/d.rect[3])<=1.00001)
 }
 const before=attr.array.slice()
 tables.arrive(3,2)
 assert.equal(d.lines.visible,false)
 tables.arrive(2,3)
 assert.equal(d.lines.visible,true)
 assert.deepEqual(d.lines.geometry.attributes.position.array,before)
})

test('Directional breaks reuse a bounded pair of wood and contact batches, then expire',()=>{
 const {scene,stations,tables}=setup(6)
 const initial=scene.children.length
 for(const d of stations)assert.equal(strike(tables,d,true),true)
 advance(tables,22)
 const wood=scene.getObjectByName('Torn wood'),shadow=scene.getObjectByName('Wood contact')
 assert.equal(wood.count,56)
 assert.equal(scene.children.length,initial+stations.length) // one pair of panels per desk
 const d=stations[0]
 assert.ok(d.fragments.position.z>0)
 assert.notEqual(d.fragments.children[0].position.y,d.fragments.children[1].position.y)
 advance(tables,90)
 assert.ok(heights(wood).every(y=>y>0&&y<.03))
 assert.equal(shadow.count,wood.count)
 assert.ok(heights(shadow).every(y=>y>0&&y<.01))
 advance(tables,150)
 assert.equal(wood.visible,false)
 assert.equal(shadow.visible,false)
})

test('Ceramic shards and their contact patches lose support when the desktop breaks',()=>{
 const {scene,stations:[d]}=setup()
 d.rect[2]=d.rect[3]=4
 const fx=createPropFX(scene,()=>{},[d]),node=new T.Group()
 node.position.y=1.09;scene.add(node)
 const pot={kind:'pot',node,size:.5,halfHeight:.309}
 assert.equal(fx.breakProp(pot),true)
 assert.equal(fx.breakProp(pot),false)
 const chips=scene.getObjectByName('Ceramic shards'),shadow=scene.getObjectByName('Prop contact')
 assert.equal(chips.count,25)
 advance(fx,95)
 assert.ok(heights(chips).every(y=>y>.78&&y<.84))
 assert.ok(heights(shadow).every(y=>y>.78&&y<.8))
 d.level=2
 assert.equal(supported(d,0,0),false)
 advance(fx,90)
 assert.ok(heights(chips).every(y=>y>0&&y<.03))
 assert.ok(heights(shadow).every(y=>y>0&&y<.01))
 assert.ok(shadow.count>=chips.count)
 fx.clear()
 assert.equal(chips.visible,false)
 assert.equal(shadow.visible,false)
})
