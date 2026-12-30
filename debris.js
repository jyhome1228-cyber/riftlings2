import * as T from 'three'

// The projection follows the receiving surface, including raised desktops.
// Independent of the sun depth map (which is intentionally updated less often).
// One quad per chip near the floor, no shadow-map passes or texture uploads.
export function chipShadows(scene,capacity,name){
 const plane=new T.PlaneGeometry().rotateX(-Math.PI/2)
 const strength=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
 plane.setAttribute('strength',strength.setUsage(T.DynamicDrawUsage))
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float strength;
   varying float shade;
   varying vec2 coords;
   void main(){
    shade=strength;
    coords=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying float shade;
   varying vec2 coords;
   void main(){
    float mask=1.-smoothstep(.02,1.,dot(coords,coords));
    gl_FragColor=vec4(.009,.012,.019,shade*mask*mask);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.InstancedMesh(plane,mat,capacity)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.count=0;mesh.visible=mesh.frustumCulled=false;mesh.name=name
 scene.add(mesh)
 const matrix=new T.Matrix4(),size=new T.Vector3()
 let count=0
 return {
  add(pos,q,scale,height,fade){
   const gap=Math.max(0,pos.y-height-.5*scale.y)
   if(gap>.19||count===capacity||fade<=0)return
   // Flatten the long axis of the tumbling shard onto the support plane.
   const yaw=Math.atan2(2*(q.w*q.y-q.x*q.z),1-2*(q.y*q.y+q.z*q.z))
   const blur=.009+.32*gap
   matrix.makeRotationY(yaw).scale(size.set((scale.x*1.88+blur)*fade,1,(scale.z*1.88+blur)*fade))
   matrix.setPosition(pos.x,height+.005,pos.z)
   mesh.setMatrixAt(count,matrix)
   strength.setX(count++,.53*fade*(1-T.MathUtils.smoothstep(gap,.008,.19)))
  },
  flush(){
   mesh.visible=count>0;mesh.count=count
   if(count)strength.needsUpdate=mesh.instanceMatrix.needsUpdate=true
   count=0
  }
 }
}

export function supported(d,x,z){
 if(!d||d.level===2||d.inactive)return false
 const u=(x-d.x)/d.rect[2],v=(z-d.z)/d.rect[3]
 return d.round?u*u+v*v<=1:Math.abs(u)<=1&&Math.abs(v)<=1
}
