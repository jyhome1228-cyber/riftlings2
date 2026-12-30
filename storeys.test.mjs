import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {storeys} from './storeys.js'
import {slidingPair} from './door.js'
import {strikeGlass} from './glass.js'
import {createSplinters} from './splinters.js'
import {createPropFX} from './props.js'
import {prepare,retrieve,toss,collapse,clearRagdolls,simulate} from './rag.js'

test('Office props, pane colliders and doors are independent after return trips',()=>{
 const scene=new T.Scene()
 function group(parent,x=0,y=0,z=0){
  const o=new T.Group()
  parent.add(o);o.position.set(x,y,z)
  return o
 }
 const door=slidingPair({parent:scene,mesh:(p,m,x,y,z)=>group(p,x,y,z),
  batch(){},x:0,z:-8,half:1.2})
 const floors={panes:door.panes,portals:[door]}
 const chair={kind:'chair',bulky:true,node:group(scene,1,.6,1),shadow:group(scene),
  halfWidth:.24,halfHeight:.5,halfDepth:.22}
 const block=chair.block=[1,1,.24,.22,1]
 block.item=chair
 const items=[chair],blocks=[block]
 prepare(blocks,[],door.rectangles,items)
 const mount=chair.mount,world=mount.world,initial=world.bodies.length
 const pool=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1)
 chair.node.updateMatrix();pool.setMatrixAt(0,chair.node.matrix)
 chair.slot={pool:[pool],index:0};chair.node.visible=false
 function hideSlot(it){
  pool.setMatrixAt(0,new T.Matrix4().makeScale(0,0,0))
  it.slot=null;it.node.visible=true
 }
 const shards=createSplinters(scene),propFX=createPropFX(scene,hideSlot)
 const change=storeys({items,blocks,floors,hideSlot,shards,propFX})
 const player={x:0,z:-7}
 assert.ok(door.toggle(player))
 door.update(.29,player)
 const before=door.rectangles[0][0]
 const pane=door.panes[0]
 assert.ok(strikeGlass({pane,point:pane.anchor.getWorldPosition(new T.Vector3()),dx:0,dz:-1},1.6,shards))
 hideSlot(chair)
 retrieve(chair.mount);chair.mount=chair.block=null;blocks.pop()
 chair.node.position.set(-3,1,-3)
 const thrown=chair.b=toss(chair.node,new T.Vector3(),chair)
 chair.live=false
 simulate(.017)
 const root=group(scene),body=group(root,0,.91),torso=group(body),head=group(torso,0,.6)
 collapse({root,body,torso,head,limbs:[]},0)
 assert.equal(world.constraints.length,2)
 clearRagdolls()
 assert.equal(world.constraints.length,0)
 for(let i=0;i<3;i++){
  change(3,1)
  assert.equal(items.length,0)
  assert.equal(blocks.length,0)
  assert.ok(!chair.shadow.visible&&!chair.node.visible&&!mount.world&&!thrown.world)
  assert.ok(!scene.getObjectByName('Tempered glass fragments').visible)
  change(1,2)
  assert.equal(world.bodies.length,initial)
  assert.ok(chair.slot&&chair.shadow.visible&&mount.world===world&&!thrown.world)
  assert.equal(pool.instanceMatrix.array[12],1)
  assert.equal(blocks[0],block)
  assert.ok(!door.moving&&!door.damaged&&!pane.broken&&pane.sheet.visible)
  assert.ok(world.bodies.some(b=>b.pane===pane))
  change(2,3)
  assert.ok(door.moving&&door.damaged&&pane.edge&&!pane.sheet.visible)
  assert.equal(door.rectangles[0][0],before)
  assert.equal(pool.instanceMatrix.array[12],0)
  assert.equal(blocks.length,0)
  assert.ok(!chair.slot&&chair.node.visible&&!mount.world&&thrown.world===world)
  assert.equal(chair.node.position.x,-3)
  assert.equal(world.bodies.length,initial-1)
  assert.ok(!world.bodies.some(b=>b.pane===pane))
 }
})

test('A consumed cup stays gone on its own floor only',()=>{
 const cup={coffee:true,kind:'coffee',full:true,node:new T.Group(),shadow:new T.Group()}
 const clear=()=>{}
 const change=storeys({items:[cup],blocks:[],floors:{panes:[],portals:[]},hideSlot:clear,shards:{clear},propFX:{clear}})
 cup.absent=cup.empty=true
 cup.full=cup.node.visible=false
 change(3,2)
 assert.ok(cup.full&&cup.node.visible&&!cup.absent)
 change(2,3)
 assert.ok(!cup.full&&!cup.node.visible&&cup.absent&&!cup.shadow.visible)
 change(3,2)
 assert.ok(cup.full&&cup.node.visible&&!cup.absent)
})
