import {DynamicDrawUsage,InstancedMesh,Matrix4,MeshBasicMaterial,SphereGeometry} from 'three'

// The sun sees this layer in addition to ordinary desks, scenery and weapons.
// The view and mirror cameras never see it. Folds, lashes, articulated fingers
// and shoe stitching stay in the colour/contact pass at full resolution.
const silhouetteLayer=29
const parts=[
 ['body',0,0,.173,.103,.121],
 ['torso',.159,0,.171,.23,.127],
 ['torso',.37,0,.201,.207,.141],
 ['torso',.479,-.006,.221,.077,.112],
 ['torso',.564,0,.061,.096,.063],
 ['head',.151,-.009,.101,.139,.112]
]
const sides=[
 ['arm',-.133,0,.069,.202,.076],
 ['elbow',-.125,0,.053,.178,.057],
 ['hand',-.071,.006,.04,.083,.037],
 ['thigh',-.183,0,.087,.28,.099],
 ['knee',-.185,0,.064,.259,.072],
 ['shoe',-.006,.05,.057,.056,.14]
]
const matrices=rows=>rows.map(([joint,y,z,w,h,d])=>[joint,new Matrix4().makeScale(w,h,d).setPosition(0,y,z)])
const core=matrices(parts),pair=matrices(sides)
const perActor=core.length+2*pair.length

export function jointShadows(scene,sun,actors,includePlayer){
 const volume=new SphereGeometry(1,8,6)
 const mesh=new InstancedMesh(volume,new MeshBasicMaterial(),perActor*48)
 mesh.name='Animated sun silhouettes'
 mesh.layers.set(silhouetteLayer)
 sun.shadow.camera.layers.enable(silhouetteLayer)
 mesh.count=0;mesh.castShadow=true;mesh.frustumCulled=false
 mesh.matrixAutoUpdate=false
 mesh.instanceMatrix.setUsage(DynamicDrawUsage)
 scene.add(mesh)
 const at=new Matrix4()
 let used=0
 function emit(rig,template){
  for(const [key,local] of template){
   const joint=rig[key]
   at.multiplyMatrices(joint.matrixWorld,local)
   mesh.setMatrixAt(used++,at)
  }
 }
 const previous=scene.onBeforeRender
 scene.onBeforeRender=function(renderer,...rest){
  previous.call(this,renderer,...rest)
  if(!renderer?.shadowMap?.needsUpdate&&!renderer?.shadowMap?.autoUpdate)return
  used=0
  for(const actor of actors){
   if(!actor.root.visible||(!includePlayer&&!actor.i))continue
   emit(actor,core)
   for(const side of actor.limbs)emit(side,pair)
  }
  mesh.count=used
  if(used){
   mesh.instanceMatrix.clearUpdateRanges()
   mesh.instanceMatrix.addUpdateRange(0,used*16)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 return mesh
}

// Three normally walks invisible subtrees for transforms. A newly visible
// group must do a complete update even after one or more hidden frames.

// World traversal calls children with force=true even when nothing has
// moved. Keep direct queries (e.g. ragdoll placement) using updateWorldMatrix.
export function skipHiddenBranch(root){
 const update=root.updateMatrixWorld
 let dirty=true
 root.updateMatrixWorld=function(force){
  if(!this.visible){dirty=true;return}
  update.call(this,force||dirty)
  dirty=false
 }
}
