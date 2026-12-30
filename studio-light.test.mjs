import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {officeProbe} from './studio-light.js'
import {windowLight,deskShadows} from './daylight.js'

test('Carpet contacts follow the live desk frame and clear empty or inactive bays after a lift trip',()=>{
 const stations=[]
 const shadows=deskShadows(stations),matrix=shadows.value
 assert.ok(matrix.elements.every(v=>v===-1))
 for(const x of [-4.25,-2.17,2.17,4.25])for(const z of [-4.8,-1.35,2.1,5.55]){
  if(x===-2.17&&z===5.55)continue
  stations.push({x,z,legs:{position:{y:.365}}})
 }
 stations.push({x:-2.18,z:4.21}) // side table is not a workstation
 shadows.update()
 assert.equal(matrix.elements[7],-1)
 assert.equal(matrix.elements.filter(v=>v>.9999).length,15)
 const falling=stations.find(d=>d.x===2.17&&d.z===-1.35)
 falling.legs.position.y=.223
 shadows.update()
 assert.ok(Math.abs(matrix.elements[9]-.5)<.0001)
 falling.legs.position.y=.081
 shadows.update()
 assert.equal(matrix.elements[9],0)
 falling.inactive=true
 shadows.update()
 assert.equal(matrix.elements[9],-1)
 falling.inactive=false;falling.legs.position.y=.365
 shadows.update()
 assert.equal(matrix,shadows.value)
 assert.ok(matrix.elements[9]>.9999)
})

test('Projected slats and shadow softness use the same window distance with no additional shadow reads',()=>{
 for(const [material,src] of [[new T.MeshStandardMaterial(),T.ShaderLib.standard],
                              [new T.MeshLambertMaterial(),T.ShaderLib.lambert]]){
  windowLight(new T.Mesh(new T.BoxGeometry(),material))
  const shader={...src}
  material.onBeforeCompile(shader)
  const source=shader.fragmentShader
  assert.match(source,/fwidth\(hit\.y\)/)
  assert.match(source,/directionalLightShadow\.shadowRadius\*mix\([^;]*run\)/)
  assert.equal(source.match(/getShadow\( directionalShadowMap/g)?.length,1)
  assert.ok(source.indexOf('float run=')<source.indexOf('directionalLightShadow.shadowRadius'))
 }
})

test('Office cube has six linear HDR faces and a complete prefiltered mip chain down to 1×1',()=>{
 const probe=officeProbe()
 assert.ok(probe.isPMREMTexture&&probe.isCubeTexture)
 assert.equal(probe.type,T.HalfFloatType)
 assert.equal(probe.generateMipmaps,false)
 assert.equal(probe.minFilter,T.LinearMipmapLinearFilter)
 const levels=[probe,...probe.mipmaps]
 const size=probe.image[0].image.width
 assert.equal(levels.length,1+Math.log2(size))
 let previous=Infinity,bytes=0
 for(const [index,level] of levels.entries()){
  assert.equal(level.image.length,6)
  const side=size>>index
  let peak=0
  for(const face of level.image){
   const {data,width,height}=face.image
   assert.deepEqual([width,height],[side,side])
   assert.equal(data.length,side*side*4)
   bytes+=data.byteLength
   for(let i=0;i<data.length;i+=4){
    for(let ch=0;ch<3;ch++){
     const x=T.DataUtils.fromHalfFloat(data[i+ch])
     assert.ok(Number.isFinite(x)&&x>=0)
     peak=Math.max(x,peak)
    }
    assert.equal(T.DataUtils.fromHalfFloat(data[i+3]),1)
   }
  }
  if(!index)assert.ok(peak>1,'ceiling emitters exceed diffuse white')
  if(side>1)assert.ok(peak<previous,'highlights broaden and weaken as roughness increases')
  previous=peak
 }
 assert.ok(bytes<512*1024,'the shared probe fits in 512 KiB')
})

test('Window fill is cooler than the floor bounce and strongest on the +Z face',()=>{
 const probe=officeProbe()
 const mean=probe.image.map(({image:{data}})=>{
  const rgb=[0,0,0]
  for(let i=0;i<data.length;i+=4)for(let j=0;j<3;j++)rgb[j]+=T.DataUtils.fromHalfFloat(data[i+j])
  return rgb
 })
 const [,,ceiling,floor,window,back]=mean
 assert.ok(window[2]>window[0]&&window[2]>back[2])
 assert.ok(floor[0]>floor[2])
 assert.ok(ceiling[0]>floor[0])
})

test('Daylight shares one probe and preserves existing materials, shader patches and explicit environment maps',()=>{
 const scene=new T.Scene(),geometry=new T.BoxGeometry()
 const shared=new T.MeshStandardMaterial(),wood=new T.MeshStandardMaterial()
 const external=new T.CubeTexture(),custom=new T.MeshStandardMaterial({envMap:external})
 const glass=new T.MeshStandardMaterial({transparent:true})
 const unlit=new T.MeshBasicMaterial(),paint=new T.MeshPhongMaterial()
 let patches=0
 shared.onBeforeCompile=()=>{patches++}
 for(const material of [shared,shared,wood,custom,glass,unlit,paint])scene.add(new T.Mesh(geometry,material))
 windowLight(scene)
 assert.ok(shared.envMap.isPMREMTexture)
 assert.equal(shared.envMap,wood.envMap)
 assert.equal(shared.envMapIntensity,wood.envMapIntensity)
 assert.equal(custom.envMap,external)
 assert.equal(custom.envMapIntensity,1)
 assert.equal(glass.envMap,null)
 assert.equal(unlit.envMap,null)
 assert.equal(paint.envMap,null)
 const shader={...T.ShaderLib.standard}
 shared.onBeforeCompile(shader)
 assert.equal(patches,1)
 assert.equal(shader.fragmentShader.match(/directLight.color\*=sunFilter/g)?.length,1)
 assert.match(shader.fragmentShader,/reflectedLight.indirectDiffuse\*=mix/)
})

test('Idle and instanced rigs get one application of the shared window lighting',()=>{
 const scene=new T.Scene()
 const apply=windowLight(scene)
 const shell=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
 apply(shell)
 const mat=shell.material.clone()
 mat.onBeforeCompile=shell.material.onBeforeCompile
 mat.customProgramCacheKey=shell.material.customProgramCacheKey
 scene.add(shell,new T.InstancedMesh(shell.geometry,mat,4))
 apply(scene)
 const shader={fragmentShader:'#include <lights_fragment_begin>\n#include <lights_fragment_end>'}
 mat.onBeforeCompile(shader)
 assert.equal(mat.envMap,shell.material.envMap)
 assert.equal(shader.fragmentShader.match(/float towardWindow=/g)?.length,1)
})
