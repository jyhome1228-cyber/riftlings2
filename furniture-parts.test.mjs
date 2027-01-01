import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group,Vector3 as V,Quaternion,Matrix4,Box3,MeshStandardMaterial} from 'three'
import {createPropFX} from './props.js'
import {storeys} from './storeys.js'
import {selectable} from './interact.js'
import {prepare,simulate,retrieve} from './rag.js'
import {workstations} from './workstation.js'

function setup(desks=[]){
 const scene=new Scene(),fx=createPropFX(scene,()=>{},desks)
 const part=name=>scene.getObjectByName('Broken '+name)
 function thrown(kind){
  const node=new Group(),shadow=new Group()
  node.position.set(0,1.4,0)
  const b={position:node.position.clone(),quaternion:new Quaternion(),angularVelocity:new V(-3,.7,0)}
  return {kind,node,shadow,b,bulky:true,thrower:{},halfHeight:kind==='chair'?.558:.332}
 }
 const advance=(seconds,hz=60)=>{for(let j=0;j<Math.round(seconds*hz);j++)fx.update(1/hz)}
 return {scene,fx,part,thrown,advance}
}
function matrix(mesh,i=0){
 const m=new Matrix4()
 mesh.getMatrixAt(i,m)
 assert.ok(m.elements.every(Number.isFinite))
 return m
}
function center(mesh,i){return new V().setFromMatrixPosition(matrix(mesh,i))}
const strike=new V(0,0,9)

test('Chair loses its seat, swivel, arms, back and casters at the physics pose only on a hard throw',()=>{
 const {fx,part,thrown,advance}=setup()
 for(const patch of [{b:null},{dropped:true},{debris:true},{owner:{}},{thrower:null}]){
  const intact=Object.assign(thrown('chair'),patch)
  assert.equal(fx.breakProp(intact,null,strike),false)
  assert.ok(intact.node.visible&&!intact.broken)
 }
 assert.equal(fx.breakProp(thrown('chair'),null,new V(.5,0,0)),false)
 const chair=thrown('chair')
 chair.b.position.x=1.7
 chair.b.quaternion.setFromAxisAngle(new V(0,1,0),1.4)
 assert.equal(fx.breakProp(chair,null,strike),true)
 assert.equal(fx.breakProp(chair,null,strike),false)
 assert.ok(!chair.node.visible&&!chair.shadow.visible&&chair.absent&&chair.broken&&!selectable(chair))
 const back=part('Backrest'),wheels=part('Casters')
 assert.ok(center(back).x>1.85)
 assert.equal(wheels.count,5)
 const shapes=[back,wheels,part('Seat'),part('Armrest 1'),part('Armrest -1'),part('Swivel')]
 const start=shapes.map(m=>center(m))
 advance(.15)
 assert.ok(shapes.every((m,i)=>center(m).distanceTo(start[i])>.05))
 advance(2)
 for(const mesh of shapes)for(let i=0;i<mesh.count;i++){
  const box=new Box3().copy(mesh.geometry.boundingBox).applyMatrix4(matrix(mesh,i))
  assert.ok(box.min.y>=0&&box.min.y<.02,mesh.name+' rests on floor')
 }
})

test('Display seam opens in flight, a loose stand and both panels bounce on the desk then fall when it collapses',()=>{
 const d={x:0,z:0,rect:[0,0,6,6],topY:.755},results=[]
 for(const hz of [30,60]){
  d.level=0
  const {fx,part,thrown,advance}=setup([d])
  const monitor=thrown('monitor')
  assert.ok(fx.breakProp(monitor,null,strike)&&monitor.absent)
  const a=part('Left display'),b=part('Right display'),stand=part('Stand')
  assert.ok(a.visible&&b.visible&&stand.visible)
  const width=center(b).x-center(a).x
  advance(.2,hz)
  assert.ok(center(b).x-center(a).x>width+.4)
  assert.ok(center(stand).z>.1)
  results.push(center(a))
  advance(1.5,hz)
  for(const mesh of [a,b,stand])assert.ok(center(mesh).y>.78&&center(mesh).y<.96)
  d.level=2
  advance(1.5,hz)
  for(const mesh of [a,b,stand])assert.ok(center(mesh).y>.01&&center(mesh).y<.17)
  advance(2,hz)
  assert.ok(!a.visible&&!b.visible&&!stand.visible)
 }
 assert.ok(results[0].distanceTo(results[1])<1e-5)
})

test('Repeated furniture hits keep four throws in fixed render batches and clear on floor changes',()=>{
 const {scene,fx,part,thrown}=setup()
 const count=scene.children.length
 for(let j=0;j<12;j++)fx.breakProp(thrown('chair'),null,strike)
 assert.equal(scene.children.length,count)
 assert.equal(part('Seat').count,4)
 assert.equal(part('Casters').count,20)
 fx.clear()
 assert.ok(scene.children.every(m=>!m.visible))
})

test('A shattered chair or monitor stays absent only on its own floor',()=>{
 const {fx,thrown,part}=setup()
 for(const kind of ['chair','monitor']){
  const it=thrown(kind),clear=()=>{}
  const change=storeys({items:[it],blocks:[],floors:{panes:[],portals:[]},hideSlot:clear,shards:{clear},propFX:fx})
  fx.breakProp(it,null,strike)
  it.b=null
  change(3,2)
  assert.ok(it.node.visible&&!it.absent&&selectable(it))
  assert.ok(!part('Left display').visible&&!part('Backrest').visible)
  change(2,3)
  assert.ok(it.broken&&it.absent&&!it.node.visible&&!it.shadow.visible&&!selectable(it))
 }
})

test('A monitor on a struck desk clears the books and spins before breaking on the floor',()=>{
 const scene=new Scene(),blocks=[],items=[],stations=[]
 const prop=(kind,x,y,z)=>{
  const node=new Group()
  node.position.set(x,y,z);scene.add(node)
  return {kind,node,bulky:kind==='monitor',halfWidth:.404,halfHeight:.332,halfDepth:.125}
 }
 for(const x of [-2,2]){
  const top=new Group(),rect=[x,0,1.03,.49]
  const d={x,z:0,top,rect}
  rect.station=d;top.position.set(x,.755,0);scene.add(top)
  stations.push(d);blocks.push(rect)
  items.push(prop('monitor',x,1.114,-.2),prop('book',x,.811,-.22))
 }
 prepare(blocks,[],[],items)
 const tables=workstations({scene,stations,items,blocks,oak:new MeshStandardMaterial(),hideSlot(){},invalidate(){}})
 const fx=createPropFX(scene,()=>{},tables.desks)
 for(const [i,desk] of stations.entries()){
  const tool=i===0?'chair':'monitor'
  const point=new V(desk.x-.62,.78,-.1)
  assert.ok(tables.hit({desk,point,dx:Math.sign(desk.x),dz:0,tool},true))
  const screen=items[i*2]
  assert.ok(!screen.mount&&screen.b?.dislodged&&screen.debris)
  assert.ok(screen.b.angularVelocity.length()>5)
 }
 for(let j=0;j<52;j++){
  simulate(1/60);tables.update(1/60)
  for(const screen of [items[0],items[2]]){
   if(screen.absent)continue
   if(j===12)assert.ok(screen.b.position.y>1.29&&!screen.contacts.length)
   const strike=screen.contacts.find(c=>c.speed>2.03)
   if(!strike)continue
   assert.ok(j>21&&strike.point.y<.08)
   assert.ok(fx.breakProp(screen,strike.point,screen.velocity))
   retrieve(screen.b);screen.b=null
  }
 }
 assert.ok(items[0].absent&&items[2].absent)
 assert.equal(scene.getObjectByName('Broken Stand').count,2)
})
