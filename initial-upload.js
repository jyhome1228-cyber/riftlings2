// Queue static texture transfers before CPU work on the corridor and rigs.
// Three records each texture version; the normal render still handles new
// versions, asynchronous images, context restores and dynamic materials.
export function uploadQueue(renderer){
 const seen=new WeakMap()
 function upload(texture){
  if(!renderer.initTexture||!texture?.version||texture.isRenderTargetTexture||
    !texture.isCanvasTexture&&!texture.isDataTexture||seen.get(texture)===texture.version)return
  renderer.initTexture(texture)
  seen.set(texture,texture.version)
 }
 function prepare(root){
  if(!renderer.initTexture)return
  const materials=new Set()
  root.traverseVisible(m=>{
   if(!m.isMesh||!m.material.visible||materials.has(m.material))return
   materials.add(m.material)
   for(const key of ['map','roughnessMap','normalMap','bumpMap','aoMap','emissiveMap'])upload(m.material[key])
  })
 }
 return {prepare,upload}
}

// On tile and software renderers, reject opaque surfaces behind nearer
// geometry before evaluating their PBR fragment shaders. Keep explicit
// layering, ties and all transparent draws in the original order.
export function frontFirst(a,b){
 return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
  a.z-b.z||a.material.id-b.material.id||a.materialVariant-b.materialVariant||a.id-b.id
}
