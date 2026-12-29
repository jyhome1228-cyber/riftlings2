import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Mesh,MeshStandardMaterial,CanvasTexture,Texture} from 'three'
import {uploadQueue,wetRoomVisible} from './initial-upload.js'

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
test('Closed partitions hide fixtures but thresholds and both moving doors reveal them',()=>{
 const eye={x:0,z:-24},player={x:0,z:-21}
 for(const x of [-3,3]){
  const door={x,cross:true,open:false,moving:false}
  const visible=()=>wetRoomVisible([door],eye,player,false)
  assert.equal(visible(),false)
  door.moving=true
  assert.equal(visible(),true)
  door.moving=false;door.open=true
  assert.equal(visible(),true)
  door.open=false;player.x=x
  assert.equal(visible(),true)
  player.x=0
  assert.ok(wetRoomVisible([door],eye,player,true))
 }
})
