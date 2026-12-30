import * as T from 'three'
import {microfacet,repeatData,texturedFinish} from './surface-relief.js'
import photos from './finishes.js'

// Keep tiny scratches, aggregate and glass wipes in the same place on reload.
function randomSequence(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function mask(size,draw){
 const c=document.createElement('canvas')
 c.width=c.height=size
 draw(c.getContext('2d'),size)
 const map=new T.CanvasTexture(c)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=8
 return map
}

// The monochrome photos fit the colour, roughness and both components
// of the normal slope in a single linear RGBA fetch. Keep the channels in
// a DataTexture so canvas premultiplication cannot destroy the fine grain.
function packSurface(ctx,type,bytes){
 const n=512
 if(type===0){
  // Fine pores in the open grain and a few breaks in the satin seal.
  const rand=randomSequence(112)
  for(let k=0;k<1300;k++){
   const x=n*rand(),y=n*rand(),u=rand(),length=.47+13*u*u*u
   ctx.fillStyle=k%3?'#1b1a142b':'#f1e3c436'
   ctx.fillRect(x,y,.41+.41*rand(),length)
  }
 }
 if(type===2){
  const rand=randomSequence(741)
  for(let k=0;k<2150;k++){
   const x=n*rand(),y=n*rand(),u=rand(),r=.48+2.1*u*u*u*u
   ctx.beginPath()
   for(let j=0;j<5;j++){
    const a=j*1.257+.69*rand(),d=(.5+rand()*.5)*r
    ctx.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))
   }
   ctx.fillStyle=k%3?'#edeadb76':'#2b25247a'
   ctx.fill()
  }
 }
 // Read the red channel in place. Keeping the row offsets in bytes
 // avoids making a separate 256 KiB height field for every surface.
 const pixels=ctx.getImageData(0,0,n,n).data,stride=n*4,wrap=stride-1
 const contrast=[1.53,.55,1.03][type]
 const seal=[119,206,103][type],absorb=[.48,.18,.35][type]
 for(let y=0;y<n;y++){
  const row=y*stride,out=(n-y-1)*stride
  const below=((y+1)&(n-1))*stride,above=((y-1)&(n-1))*stride
  for(let x=0;x<stride;x+=4){
   const i=out+x
   const dx=pixels[row+((x-4)&wrap)]-pixels[row+((x+4)&wrap)]
   const dy=pixels[below+x]-pixels[above+x]
   const grain=pixels[row+x]-128
   // Broader gradients preserve the grain under mip filtering.
   const coarse=pixels[row+((x-16)&wrap)]-pixels[row+((x+16)&wrap)]
   bytes[i]=128+grain*contrast
   bytes[i+1]=seal-grain*absorb+Math.min(27,(Math.abs(dx)+Math.abs(dy))*.24)
   bytes[i+2]=128+.89*dx+.21*coarse
   bytes[i+3]=128+dy
  }
 }
}
const tiles=photos.map((src,type)=>{
 const data=new Uint8ClampedArray(512*512*4)
 data.fill(128)
 const map=repeatData(new Uint8Array(data.buffer),512,512)
 map.anisotropy=8
 const image=new Image()
 image.onload=()=>{
  const c=document.createElement('canvas')
  c.width=c.height=512
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0,512,512)
  packSurface(ctx,type,data)
  map.needsUpdate=true
 }
 image.src=src
 return map
})
export function finish(type,color,u=1,v=1,shine=8){
 const map=tiles[type]
 const mat=new T.MeshStandardMaterial({
  color,map,roughnessMap:map,normalMap:map,
  roughness:type===0?1-.0025*Math.max(0,shine-8):type===2?.95:1
 })
 mat.userData.surface=type
 mat.userData.repeats=new T.Vector2(u,v)
 return mat
}

// Use physical coordinates for the timber, even after narrow wall battens
// and long desktop panels have been merged into the building geometry.
function relief(shader,mat){
 const type=mat.userData.surface
 if(type===undefined)return
 const axis='varying vec3 grainU;\nvarying vec3 grainV;\n'
 shader.uniforms.finishRepeat={value:mat.userData.repeats}
 shader.vertexShader=axis+'uniform vec2 finishRepeat;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  vec3 wn=abs(objectNormal);
  bool horizontal=wn.y>.8;
  vec3 xAxis=vec3(1.,0.,0.),yAxis=vec3(0.,1.,0.),zAxis=vec3(0.,0.,1.);
  vec3 U=wn.x>.8?zAxis:xAxis;
  vec3 V=horizontal?zAxis:yAxis;
  ${type===0?`
   // Stick the grain to each leaf as the desktop is hit and splits.
   // Use the original bay as the seed so both halves keep the same
   // slice of oak through the change from the intact to the broken mesh.
   bool meeting=buildingPos.z< -8. && buildingPos.z> -18. && buildingPos.x>2.;
   if(horizontal&&!meeting){U=zAxis;V=xAxis;}
   vec3 localWood=transformed;
   vec3 pivot=modelMatrix[3].xyz;
   if(abs(pivot.x)>1.55&&abs(pivot.x)<4.85&&pivot.z> -5.5&&pivot.z<6.3){
    localWood.x+=sign(pivot.x)*(abs(pivot.x)<3.21?2.17:4.25);
    localWood.z+=floor((pivot.z+6.525)/3.45)*3.45-4.8;
    localWood.y+=.755;
   }
   vMapUv=vec2(dot(localWood,U),dot(localWood,V))*vec2(1.13,.52);
   vMapUv.x+=dot(localWood,cross(U,V))*.74;
  `:`
   vMapUv=uv*finishRepeat;
  `}
  grainU=normalize(mat3(modelViewMatrix)*U);
  grainV=normalize(mat3(modelViewMatrix)*V);
  #include <project_vertex>`)
 const strength=[.93,.45,.36][type]
 shader.fragmentShader=axis+shader.fragmentShader
  .replace('#include <map_fragment>',`
   vec4 detail=texture2D(map,vMapUv);
   diffuseColor.rgb*=detail.r;
   ${type===0?`
    float warmth=detail.r-.5;
    diffuseColor.rgb*=vec3(1.-.12*warmth,1.+.14*warmth,1.+.40*warmth);
   `:''}`)
  .replace('#include <roughnessmap_fragment>',`
   float roughnessFactor=roughness*detail.g;
   ${type===0?`
    // Worktops are burnished where wrists rest near the rounded front edge.
    float front=abs(mod(buildingPos.z+6.525,3.45)-2.102);
    float contact=(1.-smoothstep(.012,.105,front))*
      smoothstep(.714,.762,buildingPos.y)*step(buildingPos.y,.81);
    roughnessFactor-=contact*.087;
   `:type===2?`
    vec2 gap=abs(fract(buildingPos.xz+.5)-.5);
    roughnessFactor=mix(.86,roughnessFactor,smoothstep(.003,.012,min(gap.x,gap.y)));
   `:''}`)
  .replace('#include <normal_fragment_maps>',`
   vec2 slope=detail.ba-vec2(.50196);
   normal=normalize(normal+${strength}*(slope.x*grainU+slope.y*grainV));`)

}

// Real light sources shade the props. Soft bounce at architectural edges
// and analytic reflections of the matching ceiling fixtures stay inexpensive.
export function interior(mat,kind='solid'){
 const surface=mat.userData.surface
 mat.customProgramCacheKey=()=> 'interior-'+kind+'-'+surface
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 buildingPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
   buildingPos=(modelMatrix*vec4(transformed,1.0)).xyz;
   #include <project_vertex>`)
  s.fragmentShader='varying vec3 buildingPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 wp=buildingPos;
    vec3 delta=wp-cameraPosition;
    float ax=abs(wp.x);
    float edge=clamp(min(6.96-ax,8.0-abs(wp.z)),0.,1.);
    float edgeY=clamp(min(wp.y,3.58-wp.y),0.,1.);
    float low=smoothstep(-.02,1.35,wp.y);
    if(wp.z>-7.97){
      float daylight=smoothstep(-5.,8.,wp.z);
      float lamp=1.-smoothstep(.14,1.5,length(vec2(mod(wp.x+1.,2.)-1.,mod(wp.z+1.5,3.)-1.5)));
      float sideShade=smoothstep(5.4,7.,ax);
      float fringe=1.-.30*(1.-edgeY)*(1.-edge);
      outgoingLight*=vec3(.91,.96,1.04)*(.88+.10*lamp+.04*low-.16*sideShade)*fringe;
      outgoingLight+=vec3(.02,.014,.01)*daylight*(.45+low);
    }else if(wp.z>-23.02){
      float wide=1.-smoothstep(-18.1,-17.9,wp.z);
      float inSuite=(1.-wide)*smoothstep(1.98,2.14,ax);
      float row=mod(-wp.z-8.,3.)-1.5;
      float nearLamp=length(vec2(mix(ax-1.25,ax-4.5,inSuite),row));
      float glow=1.-smoothstep(.04,2.08,nearLamp);
      float wall=1.-smoothstep(.03,1.44,min(6.94-ax,min(23.+wp.z,-wp.z-8.)));
      float skirting=(1.-smoothstep(.0,.54,wp.y))*wall;
      vec3 tint=mix(vec3(.83,.957,1.04),vec3(1.19,1.01,.84),max(wide,inSuite));
      outgoingLight*=tint*(.76+.26*low+.27*glow-.28*skirting);
      outgoingLight+=vec3(1.,.72,.42)*wall*.071*smoothstep(2.1,3.55,wp.y);
    }
    ${surface===0?`
      float reliefDepth=0.;
      if(wp.z< -7.77&&wp.z> -7.97)reliefDepth=1.-smoothstep(-7.854,-7.80,wp.z);
      if(wp.z< -22.70&&wp.z> -23.&&ax>4.35)reliefDepth=1.-smoothstep(-22.83,-22.745,wp.z);
      outgoingLight*=1.-.39*reliefDepth;
      float lacquer=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.042,.04,.038)*lacquer*lacquer*(1.-reliefDepth);
      if(wp.z> -7.8&&wp.y>.719&&wp.y<.79&&ax<5.45){
       // The seal on a desktop produces a broad anisotropic reflection
       // underneath each bank of fluorescent lamps.
       vec2 reflectedXZ=wp.xz+delta.xz*(2.29/max(.22,-delta.y));
       float stripX=abs(abs(reflectedXZ.x)-3.21);
       float stripZ=abs(mod(reflectedXZ.y+6.525,3.45)-1.725);
       float blur=.092+.69*roughnessFactor;
       float spec=(1.-smoothstep(1.6-blur,1.72+blur,stripX))*(1.-smoothstep(.025,.13+blur,stripZ));
       // Contact under the desk divider and a warm bounce beyond its edge.
       float dz=mod(wp.z+4.8+1.725,3.45)-1.725;
       float base=1.-smoothstep(0.,.148,abs(dz+.453));
       float pores=clamp(.36+detail.r-1.8*abs(detail.b-.5),.16,1.0);
       // Fixed cable grommets and input devices cast a narrow, diffuse shadow.
       float dx=wp.x-sign(wp.x)*mix(2.17,4.25,step(3.21,ax));
       float wire=1.-smoothstep(.041,.086,length(vec2(dx+.184,dz+.35)));
       vec2 key=abs(vec2(dx,dz-.186))-vec2(.222,.07);
       float keys=1.-smoothstep(.003,.034,max(key.x,key.y));
       float mouse=1.-smoothstep(.031,.058,length(vec2(dx-.342,(dz-.207)*.57)));
       outgoingLight*=1.-.41*base-.32*wire-.43*keys-.35*mouse;
       outgoingLight+=vec3(.101,.092,.083)*spec*pores*(.74+lacquer);
       // Broad window return in the satin seal. Project the perturbed
       // normal rather than an unbroken mirror of the skyline.
       vec3 ray=reflect(normalize(delta),normal*mat3(viewMatrix));
       vec2 pane=wp.xy+ray.xy*((7.96-wp.z)/max(.06,ray.z));
       float sky=smoothstep(.11,.37,ray.z)*smoothstep(.49,1.22,pane.y)
        *(1.-smoothstep(2.9,3.93,pane.y))*(1.-smoothstep(6.31,7.3,abs(pane.x)));
       float frameShade=.53+.47*smoothstep(.02,.21,abs(mod(pane.x+.7,1.4)-.7));
       float glaze=clamp(1.15-roughnessFactor,.08,.91)*(.28+lacquer*lacquer);
       outgoingLight+=vec3(.125,.166,.207)*sky*frameShade*glaze*pores;
      }
    `:''}
    ${kind==='tile'?`
      vec2 re=wp.xz+delta.xz*(3.46/max(.2,-delta.y));
      float dist=length(delta);
      float spread=min(.72,.086+.034*dist+.105*abs(detail.b-.5));
      float u=abs(abs(re.x)-1.25);
      float line=(1.-smoothstep(.01,spread,u))*(1.-smoothstep(1.,1.38,abs(mod(-re.y-8.,3.)-1.5)));
      float crossbar=1.-smoothstep(.0,spread,abs(re.y+20.47));
      float mask=smoothstep(-23.,-22.5,re.y)*(1.-smoothstep(-8.3,-7.9,re.y));
      float rail=1.-smoothstep(.0,.25,abs(ax-2.06));
      float facing=clamp(-delta.y/max(dist,.01),0.,1.);
      float glaze=(1.-facing)*(1.-facing);
      float speckle=clamp(.62+.84*detail.r,.54,1.28);
      float bay=1.-smoothstep(17.9,18.4,-wp.z);
      float baseContact=1.-smoothstep(0.,.48,abs(wp.z+18.));
      outgoingLight*=1.-.31*rail*bay-.24*baseContact*smoothstep(1.96,2.32,ax);
      // Reproject the dark base rail onto the floor, diffused by the stone.
      float slopeX=delta.x/max(.05,-delta.y);
      float reflectedRail=1.-smoothstep(.01,.12+.028*dist,abs(abs(wp.x+slopeX*.10)-2.06));
      outgoingLight*=1.-.16*reflectedRail*bay;
      vec2 joint=abs(mod(wp.xz+.5,1.)-.5);
      float grout=1.-smoothstep(.002,.009+.0012*dist,min(joint.x,joint.y));
      float bevel=1.-smoothstep(.001,.011+.001*dist,abs(min(joint.x,joint.y)-.011));
      outgoingLight*=1.-.136*grout+.062*bevel;
      outgoingLight+=mask*speckle*(vec3(.73,.87,1.)*line+vec3(1.,.72,.4)*crossbar)*(.087+.12*glaze);
      outgoingLight+=vec3(.046,.056,.065)*glaze*speckle;
    `:''}
    #include <opaque_fragment>`)
  relief(s,mat)
 }
 return mat
}

// A shared wipe mask follows each moving leaf instead of sliding over it.
// Only a few dry specks and hand-height smudges catch light at close range.
let wipeMask
function glassMarks(){
 const rand=randomSequence(42)
 return mask(512,(g,n)=>{
  g.fillStyle='#000';g.fillRect(0,0,n,n)
  for(let j=0;j<16;j++){
   const x=rand()*n,y=rand()*n,angle=rand()*6.28,r=80+rand()*210
   for(let i=0;i<28;i++){
    g.strokeStyle='rgba(255,255,255,'+(.016+.042*rand())+')'
    g.lineWidth=.36+rand()*1.4
    g.beginPath();g.arc(x,y,r+rand()*14,angle+rand()*.18,angle+.25+rand()*.54);g.stroke()
   }
  }
  for(let k=0;k<740;k++){
   g.fillStyle=k%4?'#ffffff38':'#ffffff99'
   g.fillRect(rand()*n,rand()*n,.43+rand()*.91,.29+rand()*.54)
  }
  for(const x of [54,458]){
   for(let k=0;k<6;k++){
    const a=x+rand()*27-13,b=279+rand()*67
    g.save();g.translate(a,b);g.rotate(-.46+rand()*.8);g.scale(.71,1)
    const spot=g.createRadialGradient(0,0,1,0,0,10)
    spot.addColorStop(0,'#ffffff40');spot.addColorStop(1,'#ffffff00')
    g.fillStyle=spot;g.fillRect(-11,-11,22,22);g.restore()
   }
  }
 })
}
export function glazing(frost=false,sky=null){
 const mat=new T.MeshPhongMaterial({color:frost?0xafc7c6:0x85a6ac,side:T.DoubleSide,transparent:true,opacity:frost?.44:.086,specular:0x424d4f,shininess:frost?12:76,depthWrite:false})
 mat.forceSinglePass=true
 mat.customProgramCacheKey=()=>frost?'etch':sky?'skyglass':'glass'
 mat.onBeforeCompile=s=>{
  if(sky){
   s.uniforms.horizonTexture={value:sky}
   s.fragmentShader='uniform sampler2D horizonTexture;\n'+s.fragmentShader
  }
  if(!frost){
   s.uniforms.wipes={value:wipeMask??=glassMarks()}
   s.vertexShader='varying vec2 paneUv;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n paneUv=uv;')
   s.fragmentShader='varying vec2 paneUv; uniform sampler2D wipes;\n'+s.fragmentShader
  }
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 dir=normalize(vViewPosition);
   float incidence=1.-abs(dot(normal,dir));
   float angle=incidence*incidence*incidence;
   vec3 r=inverseTransformDirection(reflect(-dir,normal),viewMatrix);
   vec3 wp=cameraPosition-inverseTransformDirection(dir,viewMatrix)*length(vViewPosition);
   vec2 projected=wp.xz+r.xz*((3.48-wp.y)/max(.01,r.y));
   vec2 rect=abs(mod(projected+vec2(1.,1.5),vec2(2.,3.))-vec2(1.,1.5));
   vec2 stripHit=wp.xz+r.xz*((3.05-wp.y)/max(.01,r.y));
   float studio=(1.-smoothstep(1.74,1.95,abs(abs(stripHit.x)-3.21)))*
    (1.-smoothstep(.11,.239,abs(mod(stripHit.y+6.525,3.45)-1.725)))*
    smoothstep(-7.,-4.8,stripHit.y)*(1.-smoothstep(5.7,6.1,stripHit.y));
   float led=(1.-smoothstep(.025,.139,abs(abs(projected.x)-1.25)))*
    (1.-smoothstep(1.1,1.33,abs(mod(-projected.y-8.,3.)-1.5)))*
    (1.-smoothstep(-8.1,-7.7,projected.y))*smoothstep(-23.,-22.5,projected.y);
   float reflected=(studio+led)*smoothstep(.11,.47,r.y);
   outgoingLight+=vec3(.31,.40,.45)*angle+vec3(.57,.61,.63)*reflected;
   diffuseColor.a+=.42*angle+.23*reflected;
   ${frost?'outgoingLight=mix(outgoingLight,vec3(.52,.61,.62),.27);':`
    float fade=1.-smoothstep(1.4,5.8,length(vViewPosition));
    float wipe=texture2D(wipes,paneUv).r*fade;
    // Reflect the actual rear window grid at z=7.98 on the studio doors.
    // Two displaced layers suggest the thickness of the laminated sheet.
    vec2 rear=wp.xy+r.xy*((7.98-wp.z)/max(r.z,.025));
    float outside=smoothstep(.5,.89,rear.y)*(1.-smoothstep(3.33,3.57,rear.y))*
       smoothstep(.16,.36,r.z)*(1.-smoothstep(6.84,7.04,abs(rear.x)));
    float mull=abs(mod(rear.x+.7,1.4)-.7);
    float bars=smoothstep(.024,.064,mull);
    float horizonLight=outside*bars*smoothstep(.94,2.66,rear.y);
    float paneEdge=outside*(1.-smoothstep(.015,.14,mull));
    float ghost=outside*(1.-smoothstep(.01,.033,abs(mull-.069)));
    outgoingLight+=vec3(.17,.235,.285)*horizonLight+vec3(.2,.31,.32)*ghost;
    outgoingLight*=1.-.62*paneEdge;
    diffuseColor.a+=.086*horizonLight+.064*paneEdge;

    vec2 margins=min(paneUv,1.-paneUv);
    float edge=1.-smoothstep(.001,.013,min(margins.x,margins.y*2.));
    float horizon=1.-smoothstep(.03,.37,abs(r.y-.084));
    outgoingLight+=vec3(.68,.72,.74)*wipe+vec3(.095,.13,.16)*horizon;
    outgoingLight=mix(outgoingLight,vec3(.052,.205,.19),.41*edge);
    float bevel=1.-smoothstep(.0006,.0039,abs(min(margins.x,margins.y*2.)-.01));
    outgoingLight+=vec3(.47,.63,.61)*bevel;
    diffuseColor.a+=wipe*.37+.22*edge+.039*horizon+.064*bevel;
   `}
   ${sky?`
    // Parallax re-projection onto the distant skyline. The mask clips the
    // reflection to the rear window wall, even as a glass door is sliding.
    float travel=(7.97-wp.z)/max(.01,r.z);
    vec2 panel=wp.xy+r.xy*travel;
    vec2 viewHit=wp.xy+r.xy*((37.-wp.z)/max(.01,r.z));
    vec2 coord=vec2(.5-viewHit.x/98.,.5+(viewHit.y-1.)/39.);
    float opening=smoothstep(.12,.35,r.z)*smoothstep(.65,.81,panel.y)*(1.-smoothstep(2.82,3.45,panel.y))*(1.-smoothstep(6.85,7.,abs(panel.x)));
    opening*=smoothstep(.018,.065,abs(mod(panel.x+.7,1.4)-.7));
    vec3 skyColor=texture2D(horizonTexture,coord).rgb;
    outgoingLight+=skyColor*opening*(.62+angle);
    diffuseColor.a+=.118*opening;
   `:''}
   diffuseColor.a=min(.94,diffuseColor.a);
   #include <opaque_fragment>`)
 }
 return mat
}

// Subtle directional scratches break up the broad bands of reflected
// ceiling, glazing and floor across the curved pulls and brushed trim.
let striations,brushing
export function brushedMetal(tint=0xced0c9){
 const rand=randomSequence(1771)
 striations??=mask(256,(g,n)=>{
  g.fillStyle='#dedede';g.fillRect(0,0,n,n)
  for(let i=0;i<1450;i++){
   g.fillStyle=i%2?'#ffffff4f':'#494e5456'
   g.fillRect(rand()*n-53,rand()*n,10+rand()*134,.23+rand()*.79)
  }
 })
 brushing??=microfacet(striations.image.getContext('2d').getImageData(0,0,256,256).data,256,256,1,1,.21,.398,.34)
 const mat=texturedFinish({color:tint,map:striations,metalness:.64},brushing,s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 view=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-view,normal),viewMatrix);
   float rise=smoothstep(-.34,.61,ray.y);
   vec3 room=mix(vec3(.15,.13,.117),vec3(.97,.982,1.),rise);
   float band=abs(ray.x*.71+ray.z*.34+ray.y*.13);
   float bright=1.-smoothstep(.013,.094,abs(band-.42));
   float dark=1.-smoothstep(.028,.193,abs(band-.27));
   float rim=1.-abs(dot(view,normal));
   room=room*(1.-.64*dark)+vec3(.94,.96,.99)*bright;
   outgoingLight=outgoingLight*.74+diffuseColor.rgb*room*.62+vec3(.115)*rim*rim;
   #include <opaque_fragment>`)
 })
 mat.customProgramCacheKey=()=>'satin-steel'
 return mat
}

// A shared mask for contact shadows, pooled light, and the underside of casework.
let contactMask
function contactTexture(){
 const cv=document.createElement('canvas')
 cv.width=cv.height=128
 const g=cv.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64)
 gr.addColorStop(0,'#fff');gr.addColorStop(.45,'#ffffff83');gr.addColorStop(1,'#ffffff00')
 g.fillStyle=gr;g.fillRect(0,0,128,128)
 return new T.CanvasTexture(cv)
}
export function softPatch(color,opacity,add=false){
 contactMask??=contactTexture()
 return new T.MeshBasicMaterial({map:contactMask,color,transparent:true,opacity,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending})
}
