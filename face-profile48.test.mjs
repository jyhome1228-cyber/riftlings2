import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,ShaderLib} from 'three'
import {features} from './expression.js'
import {skinMat,neckMat} from './human.js'

test('Face proportions vary by person and the exposed eye and lip surfaces stay on the face',()=>{
 const shapes=new Set(),skin=skinMat(0xdab19a)
 for(let i=0;i<=8;i++){
  const head=new Group()
  const animate=features(head,i,1,skin,0x211d20,i===8)
  animate(0)
  const bounds=mesh=>{
   mesh.geometry.computeBoundingBox()
   return mesh.geometry.boundingBox
  }
  const skull=bounds(head.children[0])
  const eye=head.getObjectByName('Eye aperture')
  const aperture=bounds(eye.children[0]),upper=bounds(head.getObjectByName('Upper lip').children[0])
  const lower=bounds(head.getObjectByName('Lower lip').children[0])
  const height=aperture.max.y-aperture.min.y
  const lips=upper.max.y-lower.min.y
  assert.ok(height>.006&&height<.014&&lips>.007&&lips<.017)
  assert.ok(skull.min.y>.022&&skull.min.y<lower.min.y-.03)
  assert.ok(aperture.min.y+eye.position.y>upper.max.y+.045)
  shapes.add([height,lips,eye.position.x].map(x=>x.toFixed(4)).join('/'))
  // A hit still compresses the lids. Releasing the expression must not
  // leave an elevated mouth or expose teeth between spoken lines.
  animate(.10,0,1)
  animate(.18,0,1)
  assert.ok(eye.scale.y<.25)
  animate(.28);animate(.38)
  assert.ok(eye.scale.y>.9)
  assert.ok(!head.getObjectByName('Upper teeth').visible)
 }
 assert.equal(shapes.size,9)
})

test('Jaw contact shade shares skin textures but leaves hand and face shader state alone',()=>{
 const skin=skinMat(0xe0bda8),neck=neckMat(skin)
 assert.equal(neckMat(skin),neck)
 assert.notEqual(neck,skin)
 for(const map of ['map','normalMap','roughnessMap'])assert.equal(neck[map],skin[map])
 assert.notEqual(neck.customProgramCacheKey(),skin.customProgramCacheKey())
 const shader={...ShaderLib.standard,uniforms:{}}
 neck.onBeforeCompile(shader)
 assert.match(shader.vertexShader,/jawShadow=/)
 assert.match(shader.fragmentShader,/jawShadow\*/)
})
