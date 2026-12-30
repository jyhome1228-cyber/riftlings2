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
 return {frame,renderer,buffer,camera,draw,scene,active:()=>active}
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

test('MSAA pressure and recovery use the original resolve program without recompiling',t=>{
 const {frame}=pipeline(t)
 const {post}=frame()
 const version=post.version,key=JSON.stringify(post.defines)
 for(const limited of [true,true,false,true,false]){
  const pass=frame(limited)
  assert.equal(pass.base.samples,limited?0:2)
  assert.equal(post.uniforms.edgeFilter.value,limited?1:0)
  assert.equal(pass.post,post)
  assert.equal(post.version,version)
  assert.equal(JSON.stringify(post.defines),key)
 }
})

test('Only HDR pipelines include the bright texture reads and glow accumulation',t=>{
 for(const options of [{compact:true},{float:false},{touch:true},{}]){
  const {gather,post}=pipeline(t,options).frame()
  const hdr=!options.compact&&options.float!==false
  assert.equal(!!gather.defines.HAS_BLOOM,hdr)
  assert.equal(!!post.defines.HAS_BLOOM,hdr)
  assert.equal(post.uniforms.edgeFilter.value,options.compact||options.touch?1:0)
 }
})

test('Cold and restored contexts prime scene lights without compiling any mesh or submitting extra passes',t=>{
 const {renderer,frame,camera}=pipeline(t)
 renderer.info={programs:[]}
 renderer.shadowMap={enabled:true}
 let calls=0
 renderer.compile=(group,cam,scene)=>{
  assert.equal(cam,camera)
  assert.ok(scene.isScene)
  assert.ok(group.isGroup)
  assert.equal(group.children.length,0)
  calls++
 }
 frame()
 renderer.info.programs.push({})
 frame()
 frame(true)
 assert.equal(calls,1)
 renderer.info.programs.length=0
 frame()
 assert.equal(calls,2)
})

test('Parallel warmup uses the scene target, preserving ownership and prior target',async t=>{
 const {renderer,frame,draw,scene,camera,active}=pipeline(t)
 const {base}=frame(),prior=new T.WebGLRenderTarget()
 const root=new T.Group(),shown=new T.Mesh(),hidden=new T.Mesh()
 scene.add(root);root.add(shown,hidden);hidden.visible=false
 renderer.getRenderTarget=active
 renderer.setRenderTarget(prior)
 assert.equal(draw.warm(scene,[root]),undefined)
 renderer.extensions.has=()=>true
 renderer.compileAsync=async (group,view,lights)=>{
  assert.equal(active(),base)
  assert.equal(view,camera)
  assert.equal(lights,scene)
  assert.deepEqual(group.children,[shown])
  assert.equal(shown.parent,root)
  return true
 }
 const done=draw.warm(scene,[root])
 assert.equal(active(),prior)
 assert.equal(await done,true)
})
