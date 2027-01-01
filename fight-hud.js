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

export function fightHUD($,player,reduceMotion){
 const rival=$('battleRival'),name=$('rivalName'),hp=$('rivalHp'),role=$('rivalRole')
 const self=gauge($('bar'),$('playerLoss'),$('playerMeter'))
 const enemy=gauge($('rivalBar'),$('rivalLoss'),rival)
 const combo=$('streak')
 let target,until=0,bump
 function contact(attacker,victim,time){
  if(!victim||attacker!==player&&victim!==player)return
  const other=attacker===player?victim:attacker
  if(!other?.maxHP)return
  target=other
  until=time+(other.hp?3.2:1.1)
 }
 function count(n){
  combo.dataset.count=n
  bump?.cancel()
  if(!reduceMotion.matches)bump=combo.animate?.([
   {scale:'1.28',rotate:'-7deg'},{scale:'.96',offset:.64},{scale:'1'}
  ],{duration:185,easing:'ease-out'})
 }
 function update(time,foes,near,busy){
  self(player)
  if(busy)target=null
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
