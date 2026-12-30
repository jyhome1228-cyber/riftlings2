import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {fitShield,shieldPose,strikeShield} from './riot-shield.js'
import {coverStep,sidestep} from './intercept.js'
import {manualAim} from './manual-aim.js'

function fixture(){
 const root=new Group(),torso=new Group(),body=new Group(),head=new Group()
 body.position.y=.91;head.position.y=.58
 root.add(body);body.add(torso);torso.add(head)
 root.position.z=-5
 const base={root,torso,body,head,pos:root.position,limbs:[]}
 const officer={...base,police:true,shieldBearer:true,hp:94,cd:0}
 fitShield(base,officer)
 const camera=new PerspectiveCamera(58,1,.05,50)
 camera.position.y=1.29
 const aim=(x=0,world={},muzzleX=x)=>{
  camera.position.x=x
  return manualAim(camera,new Vector3(muzzleX,1.26,-1),[officer],world)
 }
 return {base,officer,aim,camera}
}

test('A shield absorbs exactly ten physical hits. The next shot reaches the wearer',()=>{
 const {officer:o,aim}=fixture()
 for(let i=1;i<=10;i++){
  const hit=aim()
  assert.equal(hit.target,o)
  assert.equal(hit.part,'shield')
  assert.ok(hit.point.z>o.pos.z+.42)
  assert.ok(strikeShield(o,hit.point,i*.06))
  shieldPose(o,i*.06+.03)
  assert.equal(o.shieldHP,10-i)
  assert.equal(o.hp,94)
 }
 assert.equal(aim().part,'torso')
 assert.ok(!strikeShield(o,aim().point,.68))
 shieldPose(o,.76)
 assert.ok(o.shield.children[1].position.x>.2)
 shieldPose(o,1.1)
 assert.equal(o.shield.visible,false)
 assert.equal(o.shieldHP,0)
})

test('The actual rotated panel blocks shots, with no cover through a wall or around its edge',()=>{
 const {officer:o,aim}=fixture()
 assert.equal(aim(.39).part,'shield')
 assert.equal(aim(.58).target,null)
 assert.equal(aim(0,{blocks:[[0,-3,.5,.5,2]]}).target,null)
 assert.equal(aim(0,{blocks:[[.26,-2,.10,.07,2]]},.36).target,null,'barrel obstructed')
 assert.equal(aim(-.36,{},.37).part,'shield','off-centre muzzle path hits the panel')
 o.root.rotation.y=Math.PI/2
 assert.equal(aim().part,'torso')
 o.root.rotation.y=Math.PI
 assert.equal(aim().part,'torso')
 o.root.rotation.y=0
 o.down=1
 shieldPose(o,.5)
 assert.equal(o.shield.visible,false)
 assert.equal(aim().target,null)
})

test('Only newly issued shields reset durability and a civilian never inherits the prop',()=>{
 const {base,officer:o,aim}=fixture()
 strikeShield(o,aim().point,.22)
 shieldPose(o,2.1)
 assert.equal(o.shieldHP,9)
 const civilian={...base,hp:100}
 fitShield(base,civilian)
 assert.equal(o.shield.visible,false)
 assert.equal(civilian.shield,undefined)
 const replacement={...base,police:true,shieldBearer:true,hp:94}
 fitShield(base,replacement)
 assert.equal(replacement.shield,o.shield)
 assert.equal(replacement.shieldHP,10)
 assert.equal(replacement.shield.visible,true)
 assert.equal(replacement.shield.children.length,2)
})

test('Officers step across their firing lane after a shot and respect solid cover',()=>{
 const {officer:o}=fixture()
 const p={pos:new Vector3()}
 const move=(o,x,z)=>{o.pos.x+=x;o.pos.z+=z}
 o.i=1
 coverStep(o,1)
 sidestep(o,p,move,.1,1.1)
 assert.ok(o.pos.x>.24)
 const x=o.pos.x
 coverStep(o,2)
 sidestep(o,p,move,.1,2.1)
 assert.ok(o.pos.x<x)
 coverStep(o,3)
 sidestep(o,p,()=>{},.05,3.1)
 assert.equal(o.strafeUntil,0)
})
