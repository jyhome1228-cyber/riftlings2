import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,MeshStandardMaterial} from 'three'

// Stamp the same low-contrast grain over a larger atlas. Keep lettering,
// posters and architectural edges at their original full resolution.
// This never produces a GPU texture or reads the destination back.
export function stampGrain(target,extent,size,draw){
 const tile=document.createElement('canvas')
 tile.width=tile.height=size
 draw(tile.getContext('2d'),size)
 for(let y=0;y<extent;y+=size)for(let x=0;x<extent;x+=size)target.drawImage(tile,x,y)
}

// One linear mip chain stores the rolled normal (RBA) and microsurface
// roughness (G). The colour photograph, when present, keeps its own sRGB
// transfer function. DataTexture rows run up from the bottom of the tile.
export function repeatData(data,w,h,u=1,v=1){
 const map=new DataTexture(data,w,h)
 map.wrapS=map.wrapT=RepeatWrapping
 map.repeat.set(u,v)
 map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter
 map.magFilter=LinearFilter;map.anisotropy=4
 map.needsUpdate=true
 return map
}

// A wrapped centre difference avoids a false lip on repeating upholstery.
// variation is the change in roughness per unit of albedo. Brighter tips
// catch more light, pits have a larger spread and a dimmer highlight.
export function microfacet(pixels,w,h,u,v,strength,roughness,variation){
 const bytes=new Uint8ClampedArray(w*h*4)
 for(let y=0;y<h;y++){
  const up=(y===0?h-1:y-1)*w,down=(y===h-1?0:y+1)*w,row=y*w
  for(let x=0;x<w;x++){
   const i=4*(row+x),k=4*((h-1-y)*w+x)
   const dx=(pixels[4*(row+(x?x-1:w-1))]-pixels[4*(row+(x===w-1?0:x+1))])*strength/255
   const dy=(pixels[4*(down+x)]-pixels[4*(up+x)])*strength/255
   const gain=127.5/Math.sqrt(1+dx*dx+dy*dy)
   bytes[k]=127.5+gain*dx
   bytes[k+1]=255*roughness+variation*(192-pixels[i])+Math.min(13,150*(dx*dx+dy*dy))
   bytes[k+2]=127.5+gain*dy
   bytes[k+3]=127.5+gain
  }
 }
 return repeatData(new Uint8Array(bytes.buffer),w,h,u,v)
}

export function texturedFinish(params,detail,hook){
 const mat=new MeshStandardMaterial({...params,normalMap:detail,roughnessMap:detail})
 mat.customProgramCacheKey=()=>'microfacet-'+(hook?.toString()||'plain')
 mat.onBeforeCompile=s=>{
  // One fetch in place of the default two map reads and bump derivatives.
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   vec4 reliefSample=texture2D(roughnessMap,vRoughnessMapUv);
   float roughnessFactor=roughness*reliefSample.g;
  `).replace('#include <normal_fragment_maps>',`
   vec3 microNormal=reliefSample.rba*2.-1.;
   microNormal.xy*=normalScale;
   normal=normalize(tbn*microNormal);
  `)
  if(hook)hook(s)
 }
 return mat
}
