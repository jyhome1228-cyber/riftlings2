import {officeProbe} from './studio-light.js'
import * as T from 'three'

// The window bank faces +Z. Project the sunlight backwards to the opening
// so the sill, mullions and the individual blind stacks cast a soft pattern
// without a second shadow camera. Walls beyond the studio keep their own fill.
const aperture=`
 vec3 worldEye=cameraPosition-vViewPosition*mat3(viewMatrix);
 vec3 worldN=normal*mat3(viewMatrix);
 float inside=smoothstep(-8.13,-7.84,worldEye.z);
 float run=max(0.,7.96-worldEye.z);
 vec2 hit=worldEye.xy+run*vec2(.404,.245);
 float solarWidth=.014+.016*run;
 float blindIndex=clamp(floor((hit.x+7.)/2.8),0.,4.);
 float stack=blindIndex<1.?13.:blindIndex<2.?7.:blindIndex<3.?5.:blindIndex<4.?9.:15.;
 float post=abs(mod(hit.x+.7,1.4)-.7);
 float openPane=smoothstep(.70-solarWidth,.70+solarWidth,hit.y)*
   (1.-smoothstep(3.455-solarWidth,3.455+solarWidth,hit.y))*
   (1.-smoothstep(6.95-solarWidth,6.95+solarWidth,abs(hit.x)));
 float frame=mix(1.,smoothstep(.031-solarWidth,.031+solarWidth,post),clamp(.062/solarWidth,.25,1.));
 float vane=abs(mod(hit.y-3.416+.029,.058)-.029);
 float stripes=mix(.29,smoothstep(.010,.023,vane),1.-smoothstep(.2,3.6,run));
 float screened=smoothstep(3.387-.058*stack-solarWidth,3.387-.058*stack+solarWidth,hit.y);
 float throughGlass=openPane*frame*mix(1.,stripes,screened);
 vec3 sunFilter=mix(vec3(.47,.655,.91),vec3(.049,.067,.104)+vec3(1.,.975,.916)*throughGlass,inside);
`

const bounce=`
 float towardWindow=smoothstep(-3.,8.,worldEye.z)*(.58+.42*worldN.z);
 float high=smoothstep(-.04,1.19,worldEye.y);
 float edgeOcclusion=1.-smoothstep(.0,.84,6.96-abs(worldEye.x));
 float gridX=abs(abs(worldEye.x)-3.21);
 float gridZ=abs(mod(worldEye.z+4.8+1.725,3.45)-1.725);
 float ceilingLamp=(1.-smoothstep(.74,2.69,gridX))*(1.-smoothstep(.0,1.925,gridZ));
 vec3 ambient=vec3(.85,1.,1.19)*(.56+.26*high+.29*ceilingLamp-.15*edgeOcclusion);
 ambient+=vec3(.53,.54,.61)*towardWindow;
 ambient+=vec3(.32,.197,.094)*edgeOcclusion*high;
 ambient+=vec3(.57,.35,.175)*(1.-smoothstep(-7.84,-6.44,worldEye.z))*smoothstep(1.01,3.51,worldEye.y);
 ambient+=vec3(.14,.104,.071)*max(-worldN.y,0.);
 reflectedLight.indirectDiffuse*=mix(vec3(1.),ambient,inside);
`

export function windowLight(scene){
 const handled=new WeakSet(),probe=officeProbe()
 const lights=T.ShaderChunk.lights_fragment_begin
 const directional=lights.lastIndexOf('RE_Direct( directLight')
 if(directional<0)return
 const illuminated=lights.slice(0,directional)+'directLight.color*=sunFilter;\n'+lights.slice(directional)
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
  if(key.endsWith("-window-01"))return
  m.customProgramCacheKey=()=>key+'-window-01'
  m.onBeforeCompile=function(shader,renderer){
   existing.call(this,shader,renderer)
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <lights_fragment_begin>',aperture+illuminated)
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+bounce)
  }
 })
 apply(scene)
 // Reuse the same probe for staff built during idle time or lift travel.
 return apply
}
