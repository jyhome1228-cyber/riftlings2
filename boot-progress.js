// Weights represent completed work, not a prediction of the time left.
// Yield between expensive batches and coalesce cheap steps on fast devices.
export function bootProgress(steps,root,raf=requestAnimationFrame,now=()=>performance.now()){
 if(!root){while(!steps.next().done){}return}
 const meter=root.querySelector('progress'),value=root.querySelector('output'),label=root.querySelector('.loadingStep')
 function advance(){
  try{
   const until=now()+8
   do{
    const part=steps.next()
    if(part.done)return
    const [percent,stage,paint]=part.value
    if(meter.value!==percent){
     meter.value=percent
     value.textContent=percent+'%'
    }
    if(stage!==label.textContent)label.textContent=stage
    if(paint)break
   }while(now()<until)
   raf(advance)
  }catch(error){
   const button=document.createElement('button')
   button.textContent='불러오기 실패 · 다시 시도'
   root.querySelector('#loadingPanel').replaceChildren(button)
   button.onclick=()=>location.reload()
   throw error
  }
 }
 advance()
}
