import {officeProbe} from './studio-light.js'
import * as T from 'three'

// The studio has four rows and four bays. Keep the same slots across
// floors, including a deliberately empty bay. Each frame reads transforms
// which the desk animation (or an elevator restore) has already updated.
export function deskShadows(stations){
 const heights=new T.Matrix4()
 function update(){
  const cells=heights.elements
  cells.fill(-1)
  for(let i=0;i<stations.length;i++){
   const desk=stations[i]
   if(!desk.legs||desk.inactive)continue
   const column=desk.x<0?(desk.x< -3.21?0:1):(desk.x>3.21?3:2)
   const row=Math.round((desk.z+4.8)/3.45)
   if(row>=0&&row<4)cells[4*column+row]=T.MathUtils.clamp((desk.legs.position.y-.081)/.284,0,1)
  }
 }
 update()
 return {value:heights,update}
}

// The window bank faces +Z. Project the sunlight backwards to the opening
// so the sill, mullions and the individual blind stacks cast a soft pattern
// without a second shadow camera. Walls beyond the studio keep their own fill.
const aperture=`
 vec3 worldEye=cameraPosition-vViewPosition*mat3(viewMatrix);
 vec3 worldN=normal*mat3(viewMatrix);
 float inside=smoothstep(-8.13,-7.84,worldEye.z);
 float run=max(0.,7.96-worldEye.z);
 vec2 hit=worldEye.xy+run*vec2(.404,.245);
 // Keep the profile stable when a projected slat is smaller than a pixel.
 // The PCF kernel and the projected masks soften together into the room.
 float solarWidth=.012+.013*run+min(.027,.49*fwidth(hit.y));
 float blindIndex=clamp(floor((hit.x+7.)/2.8),0.,4.);
 float stack=blindIndex<1.?13.:blindIndex<2.?7.:blindIndex<3.?5.:blindIndex<4.?9.:15.;
 float post=abs(mod(hit.x+.7,1.4)-.7);
 float openPane=smoothstep(.70-solarWidth,.70+solarWidth,hit.y)*
   (1.-smoothstep(3.455-solarWidth,3.455+solarWidth,hit.y))*
   (1.-smoothstep(6.95-solarWidth,6.95+solarWidth,abs(hit.x)));
 float frame=mix(1.,smoothstep(.031-solarWidth,.031+solarWidth,post),clamp(.062/solarWidth,.25,1.));
 float vane=abs(mod(hit.y-3.416+.029,.058)-.029);
 float stripes=mix(.365,smoothstep(.010,.023,vane),
   (1.-smoothstep(.2,3.6,run))*(1.-smoothstep(.014,.041,fwidth(hit.y))));
 float screened=smoothstep(3.387-.058*stack-solarWidth,3.387-.058*stack+solarWidth,hit.y);
 float throughGlass=openPane*frame*mix(1.,stripes,screened);
 vec3 sunFilter=mix(vec3(.47,.655,.91),vec3(.049,.067,.104)+vec3(1.,.975,.916)*throughGlass,inside);
`

const bounce=`
 float windowZone=smoothstep(-3.,7.4,worldEye.z);
 float towardWindow=windowZone*(.58+.42*worldN.z);
 float high=smoothstep(-.04,1.19,worldEye.y);
 float edgeOcclusion=1.-smoothstep(.0,.84,6.96-abs(worldEye.x));
 float gridX=abs(abs(worldEye.x)-3.21);
 float rowOffset=mod(worldEye.z+4.8+1.725,3.45)-1.725;
 float gridZ=abs(rowOffset);
 float ceilingLamp=(1.-smoothstep(.74,2.69,gridX))*(1.-smoothstep(.0,1.925,gridZ));
 vec3 ambient=vec3(.85,1.,1.19)*(.56+.26*high+.29*ceilingLamp-.15*edgeOcclusion);
 ambient+=vec3(.53,.54,.61)*towardWindow;
 ambient+=vec3(.32,.197,.094)*edgeOcclusion*high;
 ambient+=vec3(.57,.35,.175)*(1.-smoothstep(-7.84,-6.44,worldEye.z))*smoothstep(1.01,3.51,worldEye.y);
 ambient+=vec3(.14,.104,.071)*max(-worldN.y,0.);
 // A long diffuse strip model. Return light from the nearest pendant
 // falls on faces and shoulders on either side of the central spotlights.
 // Fade the lateral lobe at the midpoint, where the next bank takes over.
 float topFacing=clamp(.31+.69*worldN.y-.32*worldN.z*rowOffset,0.,1.);
 ambient+=vec3(.47,.445,.39)*ceilingLamp*topFacing;
 // Sky on the lit side, softer light from the brass/oak room behind a
 // backlit subject. This is indirect light only, so the sun stays occluded.
 float returnFacing=max(0.,dot(worldN,vec3(-.377,.51,-.773)));
 ambient+=vec3(.84,.729,.579)*returnFacing*windowZone*(.57+.43*high);
 reflectedLight.indirectDiffuse*=mix(vec3(1.),ambient,inside);
`

// Reuse the world-space daylight normal. A short coloured bounce reaches
// the struck cheek, sleeve and nearby surfaces without another light pass.
const contactBounce=`
 if(officeFlash.w>0.){
  vec3 delta=officeFlash.xyz-worldEye;
  float d2=dot(delta,delta);
  float band=max(0.,1.-5.55*d2);
  float facing=max(0.,dot(worldN,delta)*inversesqrt(d2+.001));
  vec3 pulse=officeTint*officeFlash.w*band*band*(.31+1.4*facing);
  reflectedLight.indirectDiffuse+=pulse*(.085+.87*diffuseColor.rgb);
 }
`

export function windowLight(scene,contacts){
 const handled=new WeakSet(),probe=officeProbe()
 const lights=T.ShaderChunk.lights_fragment_begin
 const directional=lights.lastIndexOf('RE_Direct( directLight')
 if(directional<0)return
 const illuminated=(lights.slice(0,directional)+'directLight.color*=sunFilter;\n'+lights.slice(directional))
  .replace('directionalLightShadow.shadowRadius,','directionalLightShadow.shadowRadius*mix(1.,.57+.51*smoothstep(.8,9.,run),inside),')
 const apply=root=>root.traverse(obj=>{
  const m=obj.material
  if(!m||handled.has(m)||m.transparent||!(m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshStandardMaterial))return
  handled.add(m)
  if(m.isMeshStandardMaterial&&!m.envMap){
   m.envMap=probe
   m.envMapIntensity*=.52
  }
  const existing=m.onBeforeCompile,key=m.customProgramCacheKey()
  // Instancing copies both shader hooks from an already-lit finish.
  if(key.endsWith("-window-02"))return
  m.customProgramCacheKey=()=>key+'-window-02'
  m.onBeforeCompile=function(shader,renderer){
   existing.call(this,shader,renderer)
   if(contacts){
    shader.uniforms.officeFlash={value:contacts.flash}
    shader.uniforms.officeTint={value:contacts.tint}
    shader.fragmentShader='uniform vec4 officeFlash;\nuniform vec3 officeTint;\n'+shader.fragmentShader
   }
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <lights_fragment_begin>',aperture+illuminated)
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+bounce+(contacts?contactBounce:''))
  }
 })
 apply(scene)
 // Reuse the same probe for staff built during idle time or lift travel.
 return apply
}
