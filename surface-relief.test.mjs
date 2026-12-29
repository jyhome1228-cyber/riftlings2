import assert from 'node:assert/strict'
import test from 'node:test'
import {ShaderLib,NoColorSpace,RepeatWrapping,LinearMipmapLinearFilter} from 'three'
import {microfacet,texturedFinish} from './surface-relief.js'

function gradient(w,h,sample){
 const data=new Uint8Array(w*h*4)
 for(let i=0;i<w*h;i++)data[i*4]=sample(i%w,Math.floor(i/w))
 return data
}
test('Tiled normals wrap at both ends, preserve handedness and keep roughness independent',()=>{
 const texture=microfacet(gradient(8,8,(x,y)=>120+10*x+y*3),8,8,14,16,1,.68,.3)
 assert.deepEqual(texture.repeat.toArray(),[14,16])
 assert.equal(texture.wrapS,RepeatWrapping)
 assert.equal(texture.wrapT,RepeatWrapping)
 assert.equal(texture.minFilter,LinearMipmapLinearFilter)
 assert.ok(texture.generateMipmaps)
 assert.equal(texture.colorSpace,NoColorSpace)
 const data=texture.image.data
 const sample=(x,y)=>data.slice((y*8+x)*4,(y*8+x+1)*4)
 // Positive height slope along x, negative along texture v after the row flip.
 assert.ok(sample(4,4)[0]<128&&sample(4,4)[2]>128)
 assert.ok(sample(0,4)[0]>128&&sample(7,4)[0]>128)
 assert.ok(sample(4,0)[2]<128&&sample(4,7)[2]<128)
 assert.ok(sample(6,3)[1]<sample(1,3)[1])
 for(let i=0;i<data.length;i+=4){
  const len=Math.hypot(...[0,2,3].map(j=>data[i+j]/127.5-1))
  assert.ok(Math.abs(len-1)<.008)
 }
})
test('The two maps share a single texture sample in the standard lighting pass',()=>{
 const detail=microfacet(gradient(4,4,()=>156),4,4,1,1,.7,.54,.2)
 const mat=texturedFinish({roughness:.71},detail)
 assert.ok(mat.isMeshStandardMaterial)
 assert.equal(mat.roughnessMap,mat.normalMap)
 assert.equal(mat.roughness,.71)
 const shader={...ShaderLib.standard}
 mat.onBeforeCompile(shader)
 assert.ok(shader.fragmentShader.includes('roughness*reliefSample.g'))
 assert.ok(shader.fragmentShader.includes('reliefSample.rba'))
 assert.equal(shader.fragmentShader.match(/texture2D\(roughnessMap/g).length,1)
 assert.ok(!shader.fragmentShader.includes('#include <normal_fragment_maps>'))
})
