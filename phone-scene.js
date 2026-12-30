// The first message is modal. Ordinary staff chatter still uses the HUD.
export function phoneScene({reset,stand,ring,resume}){
 const $=id=>document.getElementById(id)
 const box=$('phoneScene'),open=$('phoneOpen'),thread=$('thread'),visit=$('goKim')
 const portrait=$('profile').cloneNode(true)
 portrait.querySelector('#spectacles')?.style.removeProperty('display')
 portrait.removeAttribute('id')
 portrait.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
 thread.firstElementChild.prepend(portrait)
 let step='waiting'
 function stage(s){step=box.dataset.step=s}
 function modal(s){
  reset()
  if(document.pointerLockElement)document.exitPointerLock()
  stage(s)
  box.showModal()
 }
 function finish(next){
  stage(next)
  document.body.dataset.call=next
  box.close()
  reset()
  resume()
 }
 box.oncancel=e=>e.preventDefault()
 open.onclick=()=>{
  if(step!=='alert')return
  stage('chat');open.hidden=true;thread.hidden=false
  visit.focus({preventScroll:true})
 }
 function seek(){
  if(step!=='alert'&&step!=='chat')return
  open.hidden=thread.hidden=true
  finish('seek')
  stand()
 }
 visit.onclick=seek
 return {
  seek,
  get paused(){return box.open},
  notify(){
   if(step!=='waiting')return
   modal('alert')
   ring()
  },
  hud(phase,head,counterVisible=true){
   if(step==='seek'&&phase==='message'){
    const marker=$('markerKim')
    marker.hidden=head.z>1||head.z<0||Math.abs(head.x)>1||Math.abs(head.x)<.56
    marker.style.left=(50+head.x*50)+'%'
    marker.style.top=Math.max(21,50-head.y*50)+'%'
   }else if(phase==='counter'){
    if(step!=='counter')stage('counter')
    if(counterVisible)document.body.dataset.call='counter'
    else delete document.body.dataset.call
   }else if(phase==='brawl'){
    if(step!=='done'){stage('done');delete document.body.dataset.call}
   }else if(step==='seek')delete document.body.dataset.call
  }
 }
}
