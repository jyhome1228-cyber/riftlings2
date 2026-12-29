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

// The outer doors sit at x=±3. Keep the far wall and all fixtures when
// viewed from outside a window, across an opening or near either threshold.
export function wetRoomVisible(portals,eye,player,falling){
 if(falling)return true
 if(eye.z> -14&&player.z> -14)return false
 if(Math.abs(eye.x)>2.65||Math.abs(player.x)>2.65)return true
 return portals.some(d=>d.cross&&Math.abs(d.x)===3&&(d.open||d.moving))
}
