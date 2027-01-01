const {abs,min,max}=Math

// The occupied chair belongs to this pose. All other furniture, including
// the desk in front of it, still blocks a reach from the wrong side.
export function reachLane(p,k,blocks){
 const dx=k.pos.x-p.pos.x,dz=k.pos.z-p.pos.z
 // While a worker is getting out of the chair the hips have already
 // moved sideways. The seat stays at its original desk coordinates.
 const seat=k.seatBlend&&(k.seat||k.pos)
 for(const block of blocks){
  const [x,z,w,h]=block
  if(seat&&block.item?.kind==='chair'&&abs(x-seat.x)<.09&&abs(z-seat.z)<.09)continue
  const a=x-p.pos.x,b=z-p.pos.z
  if(abs(a-dx*.5)>w+abs(dx)*.5||abs(b-dz*.5)>h+abs(dz)*.5)continue
  let lo=0,hi=1
  if(dx){
   const u=(a-w)/dx,v=(a+w)/dx
   lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  }
  if(dz){
   const u=(b-h)/dz,v=(b+h)/dz
   lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  }
  if(lo<hi)return false
 }
 return true
}
