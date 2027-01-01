export function projectView(camera,aspect){
 camera.aspect=aspect
 camera.fov=aspect<.82?72:58
 camera.updateProjectionMatrix()
}

// Avoid replacing the multisampled drawing buffer on every resize event.
// Keep the HUD at CSS resolution. Shed supersampling on sustained GPU stalls.
export function display(renderer,camera,{reset,notice,retry,compact=false,mobile=false}){
 const canvas=renderer.domElement,gl=renderer.getContext?.()
 let dirty=true,paused=false,first=true,repaint=true,w=0,h=0,ratio=0,pending=[]
 let retryTimer
 let slow=0,previous,overload=false,lastSubmit,stalls=0
 let busy=0,limited=compact,stable=0,restores=0
 const text=notice.querySelector?.('p')
 const resize=()=>{dirty=true;previous=lastSubmit=undefined;stalls=slow=0;overload=false;busy=0;stable=0;restores=0;limited=compact}
 const refresh=()=>{
  dirty=false
  const x=Math.max(1,innerWidth),y=Math.max(1,innerHeight)
  // Bound the pixel workload in both orientations. Keep text at CSS
  // resolution. A lower pixel budget leaves room for the HDR target.
  const cap=overload?(compact?505:mobile?655:855):limited?(compact?784:1010):mobile?1100:1500
  const next=Math.min(limited?1:mobile?1.56:1.72,devicePixelRatio,cap/Math.sqrt(x*y))
  if(x===w&&y===h&&ratio===next)return
  // A pixel-ratio change clears WebGL even at the same CSS size. An idle
  // floor selector must repaint once before it can reuse the frame again.
  repaint=true
  w=x;h=y;ratio=next
  projectView(camera,x/y)
  if(renderer.setDrawingBufferSize){
   renderer.setDrawingBufferSize(x,y,ratio)
   canvas.style.width=x+'px';canvas.style.height=y+'px'
  }else{renderer.setPixelRatio(next);renderer.setSize(x,y)}
 }
 refresh()
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  paused=true;pending=[];reset()
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  if(text)text.textContent='그래픽 연결을 복구하고 있습니다. 현재 진행 상황은 유지됩니다.'
  notice.hidden=false;retry.hidden=true
  document.body.classList.add('gpuUnavailable')
  clearTimeout(retryTimer)
  retryTimer=setTimeout(()=>{
   if(!paused)return
   if(text)text.textContent='그래픽 연결이 끊겼습니다. 다시 열면 처음부터 시작합니다.'
   retry.hidden=false;retry.onclick=()=>location.reload()
  },7000)
 })
 // Three.js rebuilds its GPU state before this listener. Keep the existing
 // physics world and poses, including any unfinished pickup or strike.
 canvas.addEventListener('webglcontextrestored',()=>{
  clearTimeout(retryTimer)
  pending=[];paused=false;first=repaint=dirty=true;stable=0
  renderer.shadowMap.needsUpdate=true
  notice.hidden=true;retry.hidden=false
  document.body.classList.remove('gpuUnavailable')
 })
 document.addEventListener('visibilitychange',()=>{
  first=true
  if(document.hidden)reset()
 })
 function begin(now){
  if(paused||document.hidden)return false
  // Frame intervals catch expensive CPU and synchronous drivers even when
  // the GPU fence queue is empty. Ignore pauses and isolated long frames.
  const interval=now-previous
  previous=now
  if((first&&now!=null)||interval>250){slow=stable=0}
  else if(interval>0){
   if(interval>25)stable=0
   slow=Math.max(0,slow+(interval>36?2:interval>29?1:-2))
   if(slow>=14&&!overload){
    limited=overload=dirty=true
    slow=stable=0
   }
  }
  // Do not keep adding frames while the driver is still busy. Never block
  // the main thread on a GPU wait. Each fence covers one complete render.
  while(pending.length){
   const sync=pending[0]
   if(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED)break
   gl.deleteSync(pending.shift())
  }
  if(pending.length>=(compact?1:2)){
   stable=0
   if(!limited&&(busy+=2)>=18){limited=true;dirty=true}
   return false
  }
  busy=Math.max(0,busy-1)
  // Restore detail after a sustained period without a GPU queue. If
  // that recovery stalls, increase the cooldown rather than oscillate.
  if(limited&&(!compact||overload)&&pending.length===0&&++stable>=540*(1+restores)){
   overload=false;limited=compact;restores++;stable=0;dirty=true
  }
  // RAF still fires on a congested GPU. Count intervals between submitted
  // scene frames too. A single pause or switching tabs never trips this.
  if(now!=null){
   const gap=now-lastSubmit
   lastSubmit=now
   stalls=first||gap>1200?0:gap>52?stalls+1:Math.max(0,stalls-2)
   if(!overload&&stalls>=6){limited=overload=dirty=true;stable=stalls=0}
  }
  if(dirty&&pending.length)return false
  if(dirty)refresh()
  return true
 }
 function end(){
  if(!paused)repaint=false
  if(gl?.fenceSync&&!paused){
   const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(sync)pending.push(sync)
  }
 }
 return {begin,end,resize,get repaint(){return repaint},get limited(){return limited},resetTime(){const value=first;first=false;return value}}
}

// Reuse the sun depth texture between updates. Geometry, contact shadows,
// UI and inputs always run at display rate. Never reuse a different floor
// or a depth map left behind by the moving outdoor light.
export function shadowClock(renderer,mobile,compact){
 let floor,last=-Infinity,x=0,z=0
 return (time,level,target,limited,crowded=false)=>{
  const map=renderer.shadowMap
  map.autoUpdate=false
  const rate=crowded?(compact||limited?8:15):compact||limited?12:mobile?20:24
  if(level!==floor||time<last||time-last>=.98/rate||
     Math.abs(x-target.x)+Math.abs(z-target.z)>.12||map.needsUpdate){
   map.needsUpdate=true
   floor=level;last=time;x=target.x;z=target.z
  }
 }
}
