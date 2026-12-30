import {BufferAttribute,BufferGeometry,Mesh,Matrix3,Vector3,FrontSide,InstancedMesh,DynamicDrawUsage} from 'three'

// Shared for the lifetime of this one scene. Damage meshes and morph targets
// have a different lifetime and never enter the static geometry pool.
export function createBatcher(flatPaint){
 const buffers=new Map(),geometries=new Map(),normalMatrix=new Matrix3(),v=new Vector3()
 let serial=0
 const ids=new WeakMap()
 function intern(array,size){
  // The sampled key only selects candidates. Check every component before
  // sharing, including the actual positions, UVs, normals and linear colours.
  const n=array.length
  let key=array.constructor.name+'/'+size+'/'+n
  for(let j=0;j<8;j++)key+='/'+array[Math.floor(j*(n-1)/7)]
  let bucket=buffers.get(key)
  if(!bucket)buffers.set(key,bucket=[])
  for(const entry of bucket){
   const other=entry.array
   let k=0
   while(k<n&&array[k]===other[k])k++
   if(k===n)return entry
  }
  const attr=new BufferAttribute(array,size)
  ids.set(attr,++serial)
  bucket.push(attr)
  return attr
 }
 function combine(parts){
  // Write straight into the final typed arrays. The previous clone + merge
  // path kept every transformed copy and a boxed index list until completion.
  let count=0,total=0,paint=false
  for(const mesh of parts){
   const {attributes:a,index}=mesh.geometry
   count+=a.position.count
   total+=index?index.count:a.position.count
   if(a.color||mesh.material!==parts[0].material)paint=true
  }
  const base=parts[0].material
  const bake=base.isMeshLambertMaterial&&!base.map&&!base.vertexColors&&!base.transparent&&base.side===FrontSide
  const pos=new Float32Array(3*count),nor=new Float32Array(3*count)
  const uv=new Float32Array(2*count),ink=paint||bake?new Float32Array(3*count):null
  const idx=count>=65536?new Uint32Array(total):new Uint16Array(total)
  let offset=0,cursor=0
  for(const mesh of parts){
   const {attributes:a,index}=mesh.geometry,n=a.position.count
   mesh.updateMatrix()
   // Most procedural garments and faces already use joint-local space.
   // Keep the source immutable and copy contiguous floats directly.
   const direct=mesh.position.lengthSq()===0&&mesh.quaternion.w===1&&
    mesh.quaternion.x===0&&mesh.quaternion.y===0&&mesh.quaternion.z===0&&
    mesh.scale.x===1&&mesh.scale.y===1&&mesh.scale.z===1&&
    !a.position.isInterleavedBufferAttribute&&!a.normal.isInterleavedBufferAttribute&&
    a.position.array instanceof Float32Array&&a.normal.array instanceof Float32Array
   if(direct){
    pos.set(a.position.array,3*offset)
    nor.set(a.normal.array,3*offset)
    if(ink&&(bake||!a.color))for(let j=0,k=3*offset;j<n;j++,k+=3)mesh.material.color.toArray(ink,k)
   }else{
   normalMatrix.getNormalMatrix(mesh.matrix)
   for(let j=0,k=3*offset;j<n;j++,k+=3){
    v.fromBufferAttribute(a.position,j).applyMatrix4(mesh.matrix).toArray(pos,k)
    v.fromBufferAttribute(a.normal,j).applyNormalMatrix(normalMatrix).toArray(nor,k)
    if(ink&&(bake||!a.color))mesh.material.color.toArray(ink,k)
   }
   }
   if(a.uv)uv.set(a.uv.array,2*offset)
   if(a.color&&!bake)ink.set(a.color.array,3*offset)
   if(index){
    for(let j=0;j<index.count;j++)idx[cursor++]=index.array[j]+offset
   }else for(let j=0;j<n;j++)idx[cursor++]=offset+j
   offset+=n
  }
  const attrs={position:intern(pos,3),normal:intern(nor,3),uv:intern(uv,2)}
  if(ink)attrs.color=intern(ink,3)
  const index=intern(idx,1)
  const key=[index,...Object.values(attrs)].map(a=>ids.get(a)).join('/')
  let geo=geometries.get(key)
  if(!geo){
   geo=new BufferGeometry()
   for(const [name,a] of Object.entries(attrs))geo.setAttribute(name,a)
   geo.setIndex(index)
   geometries.set(key,geo)
  }
  return geo
 }
 return function batch(root){
  const sets=new Map()
  for(const m of [...root.children]){
   if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||Array.isArray(m.material))continue
   const g=m.geometry
   if(!g.attributes.normal||Object.keys(g.morphAttributes).length||
    Object.keys(g.attributes).some(k=>!['position','normal','uv','color'].includes(k)))continue
   let mat=m.material
   if(mat.isMeshLambertMaterial&&!mat.map&&!mat.vertexColors&&!mat.transparent&&mat.side===FrontSide)mat=flatPaint
   if(!sets.has(mat))sets.set(mat,[])
   sets.get(mat).push(m)
   root.remove(m)
  }
  for(const [mat,parts] of sets){
   const mesh=new Mesh(combine(parts),mat)
   // Rigid pieces move with their parent joints; their local transforms
   // after batching are always identity.
   mesh.matrixAutoUpdate=false
   root.add(mesh)
  }
 }
}

// Each visible part still uses its original joint. Only the drawing is
// grouped. The scene hook runs after animation/world transforms and BEFORE
// the directional shadow pass, so depth and colour see the same matrices.
export function instanceAccessories(scene,actors){
 const tracked=new WeakSet(),buckets=new Map(),previous=scene.onBeforeRender
 const capacity=48 // two of each part on 24 rigs; extras keep regular draws
 function add(m){
  if(!m.isMesh||!m.visible||m.isSkinnedMesh||m.morphTargetInfluences||m.isInstancedMesh||m.children.length||m.matrixAutoUpdate)return
  const mat=m.material
  if(mat.transparent||!mat.color||mat.isShaderMaterial)return
  // The batching stage already matched every geometry attribute. Check
  // the finish independently because shirt cuffs and hands vary in tint.
  const key=[m.geometry.id,m.castShadow,m.receiveShadow,mat.type,mat.side,
   mat.vertexColors,mat.map?.id,mat.bumpMap?.id,mat.bumpScale,mat.shininess,
   mat.normalMap?.id,mat.normalMapType,mat.normalScale?.x,mat.normalScale?.y,mat.roughness,
   mat.roughnessMap?.id,mat.metalness,mat.metalnessMap?.id,mat.envMapIntensity,
   mat.envMap?.id,mat.aoMap?.id,mat.lightMap?.id,mat.emissive?.getHex(),mat.emissiveMap?.id,mat.emissiveIntensity,mat.specular?.getHex(),mat.customProgramCacheKey()].join('/')
  let b=buckets.get(key)
  if(!b)buckets.set(key,b={parts:[]})
  if(b.parts.length>=capacity)return
  b.parts.push(m)
  if(b.parts.length===4){
   const finish=mat.clone()
   finish.onBeforeCompile=mat.onBeforeCompile
   finish.customProgramCacheKey=mat.customProgramCacheKey
   finish.color.set(0xffffff)
   const pool=b.pool=new InstancedMesh(m.geometry,finish,capacity)
   pool.count=0
   pool.matrixAutoUpdate=false
   pool.frustumCulled=false
   pool.castShadow=m.castShadow
   pool.receiveShadow=m.receiveShadow
   pool.instanceMatrix.setUsage(DynamicDrawUsage)
   for(const item of b.parts)item.visible=false
   scene.add(pool)
  }
  if(b.pool)m.visible=false
 }
 function register(o){
  if(tracked.has(o.root))return
  tracked.add(o.root)
  // Only the fixed, batched shell directly on each joint can be shared.
  // Keep the facial LOD, deformable pieces and held items on their own rig.
  for(const m of o.torso?.children??[])if(m.isMesh)add(m)
  for(const l of o.limbs){
   for(const node of [l.arm,l.thigh,l.knee])if(node){
    for(const m of node.children)if(m.isMesh)add(m)
   }
   l.hand.traverse(add)
   l.shoe.traverse(add)
   for(const m of l.elbow.children)if(m.isMesh)add(m)
  }
 }
 for(const o of actors)register(o)
 const seen=new WeakMap()
 let frame=0
 function shown(node){
  if(node===scene)return true
  if(!node||!node.visible)return false
  const stamp=seen.get(node)
  if(Math.abs(stamp)===frame)return stamp>0
  const visible=shown(node.parent)
  seen.set(node,visible?frame:-frame)
  return visible
 }
 function sync(){
  frame++
  for(const o of actors)register(o)
  for(const {parts,pool} of buckets.values()){
   if(!pool)continue
   let count=0,colors=false,firstChanged=-1
   for(const part of parts){
    if(!shown(part.parent))continue
    // A reflection and the main pass can see the exact same animated
    // transforms. Reuse the uploaded prefix. Once a joint differs, write
    // the rest without comparing every float on moving characters.
    if(firstChanged<0){
     const values=part.matrixWorld.elements,stored=pool.instanceMatrix.array
     for(let k=0,i=count*16;k<16;k++){
      if(stored[i+k]!==Math.fround(values[k])){firstChanged=count;break}
     }
    }
    if(firstChanged>=0)pool.setMatrixAt(count,part.matrixWorld)
    const c=part.material.color,a=pool.instanceColor?.array,i=count*3
    if(!a||a[i]!==Math.fround(c.r)||a[i+1]!==Math.fround(c.g)||a[i+2]!==Math.fround(c.b)){
     pool.setColorAt(count,c)
     colors=true
    }
    count++
   }
   pool.visible=count>0;pool.count=count
   if(firstChanged>=0){
    const attr=pool.instanceMatrix
    // If a hidden or culled pool hasn't been uploaded yet, include the
    // previous dirty range, even when fewer actors are now visible.
    const pending=attr.updateRanges[0]
    const start=Math.min(firstChanged*16,pending?.start??Infinity)
    const end=Math.max(count*16,pending?pending.start+pending.count:0)
    attr.clearUpdateRanges()
    attr.addUpdateRange(start,end-start)
    attr.needsUpdate=true
   }
   if(colors)pool.instanceColor.needsUpdate=true
  }
 }
 scene.onBeforeRender=function(...args){
  previous.apply(this,args)
  sync()
 }
 return sync
}
