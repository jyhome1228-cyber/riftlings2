// The fight HUD reads the same contacts and HP as the simulation. A recent
// contact wins over proximity, including during the side camera cut.
function gauge(fill,trail,plate){
 let last,owner
 return fighter=>{
  const value=Math.max(0,Math.min(1,fighter.hp/fighter.maxHP))
  if(owner===fighter&&value===last)return
  const width=100*value+'%'
  // A newly targeted opponent must never inherit the previous one's damage.
  trail.style.transition=owner===fighter&&value<last?'':'none'
  fill.style.width=trail.style.width=width
  plate.dataset.life=value===0?'out':value<=.25?'low':'ok'
  owner=fighter
  last=value
 }
}

export function fightHUD($,player,reduceMotion,point){
 const rival=$('battleRival'),name=$('rivalName'),hp=$('rivalHp'),role=$('rivalRole')
 const self=gauge($('bar'),$('playerLoss'),$('playerMeter'))
 const enemy=gauge($('rivalBar'),$('rivalLoss'),rival)
 const fx=$('contactFx'),combo=$('streak')
 let target,until=0,pending=false,burst,bump
 function contact(attacker,victim,feel,blocked,time){
  if(!victim||attacker!==player&&victim!==player)return
  const other=attacker===player?victim:attacker
  if(!other?.maxHP)return
  target=other
  until=time+(other.hp?3.2:1.1)
  if(reduceMotion.matches||feel.kind==='throw')return
  const a=attacker.pos,v=victim.pos
  const scale=.17/Math.max(.25,Math.hypot(a.x-v.x,a.z-v.z))
  // Hold the contact in world space until this frame's camera is final.
  point.copy(v)
  point.x+=(a.x-v.x)*scale
  point.z+=(a.z-v.z)*scale
  point.y+=(victim.down>0&&victim.down<1.5 ? .66 : feel.kind==='knee'?1.15:1.47)-.43*(victim.seatBlend||0)
  fx.dataset.kind=blocked?'guard':victim===player?'received':'strike'
  pending=feel
 }
 function flash(camera){
  const {kind,weight}=pending
  pending=false
  burst?.cancel()
  point.project(camera)
  if(point.z<0||point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1||reduceMotion.matches)return
  fx.style.left=(point.x+1)*50+'%'
  fx.style.top=(1-point.y)*50+'%'
  const angle=kind==='cross'?33:kind==='upper'?-43:kind==='hook'?-14:12
  const size=.67+.44*weight
  burst=fx.animate?.([
   {transform:'rotate('+angle+'deg) scale(.48)',opacity:1},
   {transform:'rotate('+angle+'deg) scale('+size+')',opacity:1,offset:.32},
   {transform:'rotate('+angle+'deg) scale('+(size*1.24)+')',opacity:0}
  ],{duration:180+weight*50,easing:'ease-out'})
 }
 function count(n){
  combo.dataset.count=n
  bump?.cancel()
  if(!reduceMotion.matches)bump=combo.animate?.([
   {scale:'1.28',rotate:'-7deg'},{scale:'.96',offset:.64},{scale:'1'}
  ],{duration:185,easing:'ease-out'})
 }
 function update(time,camera,foes,near,busy){
  self(player)
  if(busy){target=null;pending=false;burst?.cancel();burst=null}
  if(pending)flash(camera)
  if(target&&(time>=until||!foes.includes(target)||target.record?.windowGone))target=null
  const focus=busy?null:target||near
  if(rival.hidden!==!focus)rival.hidden=!focus
  if(!focus)return
  const title=focus.boss?focus.name:focus.displayName||focus.name
  const life=focus.hp+' HP'
  const tag=!focus.hp?'K.O.':focus.boss||focus.golf?'BOSS':'CPU'
  if(name.textContent!==title)name.textContent=title
  if(hp.textContent!==life)hp.textContent=life
  if(role.textContent!==tag){role.textContent=tag;rival.dataset.role=tag}
  enemy(focus)
 }
 return {contact,count,update}
}
