import {Vector3,Vector4,Matrix4,Plane,Frustum,Box3,PerspectiveCamera,WebGLRenderTarget,SRGBColorSpace} from 'three'

// The front row of panes, both basins and the stone lobby are each coplanar.
// They cannot all be visible together. Reuse a single colour/depth pair.
const finishes={
 panes:`
   float edgeLight=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight=mix(outgoingLight,planarLight*vec3(.86,.93,.99),(.60+.20*edgeLight)*planarMix);
   diffuseColor.a=min(.94,diffuseColor.a+(.072+.095*edgeLight)*planarMix);`,
 lobby:`
   float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   float polish=smoothstep(.043,.34,diffuseColor.g);
   outgoingLight=mix(outgoingLight,planarLight*vec3(.96,.965,.93),(.105+.21*sheen)*polish*planarMix);`,
 vanity:`
   outgoingLight=mix(outgoingLight,planarLight*vec3(.89,.952,.98)+.027*outgoingLight,.91*planarMix);`
}
function coat(mat,kind,texture,project){
 const weight={value:0}
 const prior=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-planar-'+kind
 mat.onBeforeCompile=function(shader,r){
  prior.call(this,shader,r)
  shader.uniforms.planarImage=texture
  shader.uniforms.planarView=project
  shader.uniforms.planarStrength=weight
  const varDecl='varying vec4 planarPoint;\n'
  shader.vertexShader=varDecl+'uniform mat4 planarView;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   planarPoint=planarView*modelMatrix*vec4(transformed,1.);
   #include <project_vertex>`)
  shader.fragmentShader=varDecl+'uniform sampler2D planarImage; uniform float planarStrength;\n'+
   shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(planarStrength>.001&&planarPoint.w>.0001){
     vec2 reflectionUV=.5+.5*planarPoint.xy/planarPoint.w;
     vec2 boundary=.5-abs(reflectionUV-.5);
     float planarMix=planarStrength*smoothstep(0.,.046,min(boundary.x,boundary.y));
     ${kind==='lobby'?`
     // Anisotropic softness along the polished floor, in target texels.
     vec2 d=vec2(.0029,.009);
     vec3 planarLight=.4*texture2D(planarImage,reflectionUV).rgb+
       .15*(texture2D(planarImage,reflectionUV+d).rgb+texture2D(planarImage,reflectionUV-d).rgb+
            texture2D(planarImage,reflectionUV+vec2(d.x,-d.y)).rgb+texture2D(planarImage,reflectionUV+vec2(-d.x,d.y)).rgb);
     `:'vec3 planarLight=texture2D(planarImage,reflectionUV).rgb;'}
     ${finishes[kind]}
    }
    #include <opaque_fragment>`)
 }
 return weight
}

// Reflect the eye and optical axis, then move the near plane onto the
// reflecting surface. Geometry beyond the glass must never enter the image.
function reflectedView(){
 const view=new PerspectiveCamera(),target=new Vector3(),localPlane=new Plane()
 const clip=new Vector4(),farCorner=new Vector4()
 return function(camera,plane){
  const n=plane.normal
  view.position.copy(camera.position).addScaledVector(n,-2*plane.distanceToPoint(camera.position))
  target.setFromMatrixColumn(camera.matrixWorld,2).negate().reflect(n).add(view.position)
  view.up.setFromMatrixColumn(camera.matrixWorld,1).reflect(n)
  view.lookAt(target)
  view.updateMatrixWorld()
  view.near=camera.near;view.far=camera.far
  const projection=view.projectionMatrix.copy(camera.projectionMatrix),m=projection.elements
  m[8]*=-1
  localPlane.copy(plane).applyMatrix4(view.matrixWorldInverse)
  clip.set(localPlane.normal.x,localPlane.normal.y,localPlane.normal.z,localPlane.constant)
  farCorner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
  const span=clip.dot(farCorner)
  if(span<1e-4)return null
  clip.multiplyScalar(2/span)
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w
  view.projectionMatrixInverse.copy(projection).invert()
  return view
 }
}

export function planarReflections({scene,camera,renderer,glass,windows=[],compact,mobile,p,npcs=[]}){
 // Keep precomputed lighting, smudges and room projections on mobile and
 // software renderers. No extra sampler, scene traversal or target allocation.
 if(compact||mobile||!renderer?.getRenderTarget||!renderer.setRenderTarget)return {update(){},dispose(){}}
 const capture=reflectedView(),frustum=new Frustum(),matrix=new Matrix4()
 const project={value:new Matrix4()},texture={value:null}
 const surfaces=[],actors=[]
 function add(mat,kind,plane,min,max,refresh){
  if(!mat||surfaces.some(s=>s.mat===mat))return
  surfaces.push({mat,kind,plane,refresh,bounds:new Box3(new Vector3(...min),new Vector3(...max)),
   weight:coat(mat,kind,texture,project)})
 }
 add(glass,'panes',new Plane(new Vector3(0,0,-1),7.97),[-6.975,.70,7.97],[6.975,3.58,7.97],.112)
 scene.traverse(m=>{
  const mat=m.material,kind=mat?.userData?.planar
  if(kind==='lobby')add(mat,kind,new Plane(new Vector3(0,1,0),0),[-7.5,0,-41.6],[7.5,0,-26.4],.105)
  if(kind==='vanity')add(mat,kind,new Plane(new Vector3(0,0,-1),-18.17),[-5.12,1.19,-18.17],[5.12,2.26,-18.17],.066)
 })
 let buffer,active=null,last=-1,lastFrame=0,slow=0,pausedUntil=0,storey,deferred=false
 function update(now,floor,enabled=true){
  if(active)active.weight.value=0
  const dt=now-lastFrame;lastFrame=now
  if(dt>0)slow=Math.max(0,Math.min(9,slow+(dt>.036?1:-1)))
  if(slow>=8){pausedUntil=now+3;slow=0}
  if(!enabled||now<.32||now<pausedUntil){active=null;return}
  const pos=camera.position
  const kind=floor===1&&pos.z< -24&&pos.z> -43?'lobby':
    floor>1&&pos.z< -18.25&&pos.z> -23.3&&Math.abs(pos.x)>2.91?'vanity':
    floor>1&&pos.z>1.35&&pos.z<7.86?'panes':null
  if(!kind){active=null;return}
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  let next
  for(const s of surfaces)if(s.kind===kind&&s.plane.distanceToPoint(pos)>.04&&frustum.intersectsBox(s.bounds))next=s
  if(!next){active=null;return}
  if(kind==='panes'){
   let intact=false
   for(const pane of windows)if(!pane.broken){intact=true;break}
   if(!intact){active=null;return}
  }
  if(active===next&&floor===storey&&now>=last){
   if(now-last<next.refresh){active.weight.value=1;return}
   // The depth map and reflected scene are the two extra geometry passes.
   // Reproject the last good capture for one frame to stagger their cost.
   // Never delay a newly visible surface, floor change or overdue refresh.
   if(!deferred&&renderer.shadowMap.needsUpdate&&!renderer.shadowMap.autoUpdate&&
      dt>0&&dt<.034&&now-last<next.refresh+.034){
    deferred=true;active.weight.value=1;return
   }
  }
  deferred=false
  const view=capture(camera,next.plane)
  if(!view){active=null;return}
  if(!buffer){
   buffer=new WebGLRenderTarget(448,256,{colorSpace:SRGBColorSpace,depthBuffer:true})
   texture.value=buffer.texture
  }
  // Restore visibility and the previous render target even if the GPU resets.
  // In particular, never sample this target while it is bound for writing.
  const prior=renderer.getRenderTarget(),shadow=renderer.shadowMap
  const auto=shadow.autoUpdate,dirty=shadow.needsUpdate
  try{
   shadow.autoUpdate=shadow.needsUpdate=false
   for(const s of surfaces){s.visible=s.mat.visible;s.mat.visible=false}
   if(p?.root&&!p.root.visible){actors.push(p.root);p.root.visible=true}
   if(kind==='vanity')for(const o of npcs){
    if(o.root.visible||!o.hp||Math.abs(o.pos.x-pos.x)>2.8||Math.abs(o.pos.z-pos.z)>4.7)continue
    actors.push(o.root);o.root.visible=true
   }
   renderer.setRenderTarget(buffer)
   renderer.state?.buffers?.depth?.setMask(true)
   if(renderer.autoClear===false)renderer.clear()
   renderer.render(scene,view)
   project.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
   active=next;storey=floor;last=now;next.weight.value=1
  }finally{
   shadow.autoUpdate=auto;shadow.needsUpdate=dirty
   for(const s of surfaces)s.mat.visible=s.visible
   for(const root of actors)root.visible=false
   actors.length=0
   renderer.setRenderTarget(prior)
  }
 }
 return {update,dispose(){buffer?.dispose();buffer=null;texture.value=null;if(active)active.weight.value=0;active=null}}
}
