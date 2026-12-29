import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Mesh,MeshStandardMaterial,CanvasTexture,Texture} from 'three'
import {uploadQueue,frontFirst} from './initial-upload.js'

test('Upload only ready static maps, once per texture version',()=>{
 const calls=[],queue=uploadQueue({initTexture:t=>calls.push(t)})
 const room=new Group(),map=new CanvasTexture({}),late=new Texture()
 const mat=new MeshStandardMaterial({map,roughnessMap:map,normalMap:late})
 room.add(new Mesh(undefined,mat),new Mesh(undefined,mat))
 queue.prepare(room)
 queue.prepare(room)
 assert.deepEqual(calls,[map])
 map.needsUpdate=true
 queue.upload(map)
 queue.prepare(room)
 assert.deepEqual(calls,[map,map])
})
test('Explicit layers have priority over depth sorting',()=>{
 const a={groupOrder:0,renderOrder:2,z:.91},b={...a,z:.22}
 assert.ok(frontFirst(a,b)>0)
 a.renderOrder=1
 assert.ok(frontFirst(a,b)<0)
 a.groupOrder=1
 assert.ok(frontFirst(a,b)>0)
})
