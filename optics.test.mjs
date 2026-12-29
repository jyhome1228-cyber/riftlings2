import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makeLens} from './optics.js'

function pipeline(t,{touch=false,compact=false,float=true}={}){
 const previous=globalThis.matchMedia
 t.after(()=>{
  if(previous)globalThis.matchMedia=previous
  else delete globalThis.matchMedia
 })
 globalThis.matchMedia=q=>({matches:touch&&q==='(pointer:coarse)'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.07,152)
 const buffer=new T.Vector2(1381,777)
 const passes=[]
 let active
 const renderer={
  extensions:{has:name=>float&&name==='EXT_color_buffer_float'},
  getDrawingBufferSize:out=>out.copy(buffer),
  setRenderTarget:target=>{active=target},
  render:(node,view)=>passes.push({node,view,target:active})
 }
 const draw=makeLens(renderer,camera,compact)
 function frame(limited=false){
  passes.length=0
  draw.prepare(limited)
  draw(scene,camera)
  assert.equal(passes.length,3)
  const [base,lights,display]=passes
  assert.equal(base.node,scene)
  assert.equal(base.view,camera)
  assert.ok(lights.view.isOrthographicCamera)
  assert.equal(lights.view,display.view)
  assert.equal(display.target,null)
  return {base:base.target,mask:lights.target,gather:lights.node.material,post:display.node.material}
 }
 return {frame,renderer,buffer,camera}
}

test('HDR lighting stays in linear half float until the final ACES output',t=>{
 const {renderer,frame}=pipeline(t)
 const {base,mask,gather,post}=frame()
 assert.equal(renderer.toneMapping,T.ACESFilmicToneMapping)
 assert.ok(renderer.toneMappingExposure>0)
 assert.equal(base.texture.type,T.HalfFloatType)
 assert.equal(base.texture.colorSpace,T.LinearSRGBColorSpace)
 assert.equal(base.samples,2)
 assert.ok(base.depthTexture.isDepthTexture)
 assert.equal(mask.depthBuffer,false)
 assert.deepEqual([mask.width,mask.height],[691,389])
 assert.equal(gather.toneMapped,false)
 assert.doesNotMatch(gather.fragmentShader,/tonemapping_fragment|colorspace_fragment/)
 assert.equal(post.toneMapped,true)
 const source=post.fragmentShader
 assert.equal(source.match(/#include <tonemapping_fragment>/g)?.length,1)
 assert.ok(source.indexOf('<tonemapping_fragment>')<source.indexOf('<colorspace_fragment>'))
 for(const pass of [gather,post]){
  assert.equal(pass.uniforms.image.value,base.texture)
  assert.equal(pass.uniforms.depthImage.value,base.depthTexture)
  assert.equal(pass.uniforms.hdr.value,1)
  assert.equal(pass.uniforms.economy.value,0)
  assert.equal(pass.depthWrite,false)
 }
 assert.equal(post.uniforms.mask.value,mask.texture)
})

for(const [label,options,hdr,economy,divisor] of [
 ['touch',{touch:true},true,true,2],
 ['compact',{compact:true},false,true,3],
 ['compact touch',{touch:true,compact:true},false,true,3],
 ['no floating point render target',{float:false},false,false,2]
])test(label+' selects compatible lighting targets and sample budget',t=>{
 const {frame,renderer}=pipeline(t,options)
 const {base,mask,post}=frame()
 assert.equal(base.texture.type,hdr?T.HalfFloatType:T.UnsignedByteType)
 assert.equal(base.texture.colorSpace,hdr?T.LinearSRGBColorSpace:T.SRGBColorSpace)
 assert.equal(base.samples,economy?0:2)
 assert.equal(!!post.defines.EDGE_FILTER,economy)
 assert.equal(post.uniforms.hdr.value,Number(hdr))
 assert.equal(post.uniforms.economy.value,Number(economy))
 assert.equal(mask.width,Math.ceil(base.width/divisor))
 assert.equal(mask.height,Math.ceil(base.height/divisor))
 assert.equal(renderer.toneMapping,T.ACESFilmicToneMapping)
})

test('Pressure drops samples without reallocating every frame, resize updates mask and projection',t=>{
 const {frame,buffer,camera}=pipeline(t)
 const a=frame()
 const b=frame(true)
 assert.equal(b.base,a.base)
 assert.equal(b.mask,a.mask)
 assert.equal(b.post.uniforms.economy.value,1)
 buffer.set(719,1281)
 camera.aspect=719/1281;camera.updateProjectionMatrix()
 const c=frame()
 assert.equal(c.post.uniforms.economy.value,0)
 assert.deepEqual(c.post.uniforms.size.value.toArray(),[719,1281])
 assert.deepEqual([c.mask.width,c.mask.height],[360,641])
 assert.deepEqual(c.post.uniforms.tanHalf.value.toArray(),[1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]])
})

test('Bloom excludes ordinary white text in HDR and does not duplicate shapes in LDR',t=>{
 const {frame}=pipeline(t)
 const {gather,post}=frame()
 assert.match(gather.fragmentShader,/hdr\*smoothstep\(1\.04,1\.60,y\)/)
 assert.match(gather.fragmentShader,/\.40\*bright\(uv\)/)
 assert.match(post.fragmentShader,/glow\/=glowWeight/)
 assert.doesNotMatch(post.fragmentShader,/vUv[+-]span|outer\*\.25/)
})
