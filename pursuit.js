// Shared distance field from the office to the lift. Sliding tracks are
// planned as open. The pursuer still has to operate a door before crossing it.
export function routing(blocks,floors){
 const step=.2,nx=73,nz=247,size=nx*nz
 const x=k=>((k%nx)-36)*step,z=k=>(Math.floor(k/nx)-208)*step
 const free=new Uint8Array(size),queue=new Int32Array(size)
 const routes=new Map()
 let dirty=true
 function rebuild(){
  for(let k=0;k<size;k++){
   const a=x(k),b=z(k)
   free[k]=floors.valid(a,b,true)&&!blocks.some(([cx,cz,w,h])=>Math.abs(a-cx)<w+.235&&Math.abs(b-cz)<h+.225)
  }
  dirty=false;routes.clear()
 }
 function closest(p){
  const col=Math.round(p.x/step)+36,row=Math.round(p.z/step)+208
  let best=Infinity,found=-1
  for(let r=0;r<=8;r++){
   for(let j=row-r;j<=row+r;j++)for(let i=col-r;i<=col+r;i++){
    if(i<0||i>=nx||j<0||j>=nz||!free[j*nx+i])continue
    const k=j*nx+i,d=(x(k)-p.x)**2+(z(k)-p.z)**2
    if(d<best){best=d;found=k}
   }
   if(found>=0)break
  }
  return found
 }
 function build(end){
  const next=new Int32Array(size).fill(-1)
  next[end]=end;queue[0]=end
  let head=0,tail=1
  while(head<tail){
   const k=queue[head++]
   for(const d of [-nx,1,nx,-1,-nx-1,-nx+1,nx-1,nx+1]){
    const l=k+d
    if(!free[l]||next[l]!==-1||Math.abs(l%nx-k%nx)>1)continue
    if(Math.abs(d)>1&&Math.abs(d)!==nx){
     const row=d<0?-nx:nx
     if(!free[k+row]||!free[l-row])continue
    }
    next[l]=k;queue[tail++]=l
   }
  }
  if(routes.size>=8)routes.delete(routes.keys().next().value)
  routes.set(end,next);return next
 }
 function go(pos,target){
  if(dirty)rebuild()
  const here=closest(pos),end=closest(target)
  const direct=()=>Math.atan2(target.x-pos.x,target.z-pos.z)
  if(here<0||end<0||here===end)return direct()
  const next=routes.get(end)||build(end)
  let k=next[here]
  if(k<0||k===end)return direct()
  // Skip only collinear centres. Cutting diagonally across a desk corner
  // repeatedly makes a chasing actor scrape against its edge.
  const dir=k-here
  for(let j=0;j<3&&next[k]-k===dir;j++)k=next[k]
  return Math.atan2(x(k)-pos.x,z(k)-pos.z)
 }
 go.invalidate=()=>{dirty=true}
 return go
}
export const insults=['거기 안 서냐, 이 자식아!','야! 어딜 튀어!','너 진짜 미쳤구나?','아 씨, 오늘 퇴근 다 했네!','이런 개수작을 봤나!','아오, 빡쳐!','야, 이 돌아이야!','사람 치고 그냥 가냐?','이 새끼가 진짜!','뭐야, 이 개매너는!','야, 너 딱 걸렸어!','아, 씨X! 내 안경!','오늘 끝장을 보자!','어디까지 가나 보자!','이 시X로미, 거기 서!','내가 만만해 보여?']
