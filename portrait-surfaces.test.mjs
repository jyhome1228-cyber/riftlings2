import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,ShaderLib,NoColorSpace,RepeatWrapping} from 'three'
import {fabric,skinMat,portrait} from './human.js'
import {weave,dermis,strands} from './portrait-surfaces.js'

test('Portrait textures are shared, mipmapped and bounded. Normals are unit length and green roughness varies.',()=>{
 let size=0
 for(const set of [dermis,strands,weave]){
  for(const texture of Object.values(set)){
   const {width,height,data}=texture.image
   assert.equal(width*height*4,data.byteLength)
   assert.ok(texture.generateMipmaps)
   assert.equal(texture.colorSpace,NoColorSpace)
   assert.equal(texture.wrapS,RepeatWrapping)
   assert.equal(texture.wrapT,RepeatWrapping)
   assert.ok(texture.repeat.equals(set.map.repeat))
   size+=data.byteLength
  }
  const n=set.normalMap.image.data,r=set.roughnessMap.image.data
  let low=255,high=0,energy=0
  for(let i=0;i<r.length;i+=4){
   low=Math.min(low,r[i+1]);high=Math.max(high,r[i+1])
  }
  assert.ok(low>80&&high-low>20)
  for(let i=0;i<n.length;i+=4){
   const x=n[i]/127.5-1,y=n[i+1]/127.5-1,z=n[i+2]/127.5-1
   assert.ok(z>0&&Math.abs(x*x+y*y+z*z-1)<.016)
   energy+=x*x+y*y
  }
  assert.ok(energy>100)
 }
 assert.ok(size*4/3<=2.25*1024*1024)
 assert.equal(fabric(0x203060).normalMap,fabric(0x405061).normalMap)
 assert.equal(skinMat(0xf2b083).roughnessMap,skinMat(0xb88976).roughnessMap)
})

test('Close face uses local forehead sheen and a responsive jaw. Distant actors skip the extra texture reads.',()=>{
 const anchor=new Group(),skin=skinMat(0xe2aa88)
 const speak=portrait(anchor,2,skin,0x211d20)
 const [near,far]=anchor.children[0].levels
 assert.ok(far.object.material.isMeshLambertMaterial&&!far.object.material.normalMap)
 const head=near.object.children.find(m=>m.material?.map===dermis.map)
 const shader={...ShaderLib.standard,uniforms:{}}
 head.material.onBeforeCompile(shader)
 assert.ok(shader.vertexShader.includes('skinOil=')&&shader.fragmentShader.includes('roughnessFactor*='))
 assert.ok(head.material.normalMap===skin.normalMap&&head.material.roughnessMap===skin.roughnessMap)
 speak(.1,0,0,true,.95)
 assert.ok(shader.uniforms.speechOpening.value>.9)
 speak(.2,0,0,false)
 assert.ok(shader.uniforms.speechOpening.value<.05)
})
