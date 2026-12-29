// Route around desk rows using the same clearance as character movement.
export function routing(blocks){
 const step=.21,nx=57,nz=73,free=new Uint8Array(nx*nz)
 const x=k=>(k%nx-28)*step,z=k=>(Math.floor(k/nx)-36)*step
 for(let k=0;k<free.length;k++)free[k]=Math.abs(z(k))<7.52&&!blocks.some(([a,b,w,h])=>Math.abs(x(k)-a)<w+.315&&Math.abs(z(k)-b)<h+.30)
 const closest=p=>{let best=Infinity,idx=0;for(let k=0;k<free.length;k++)if(free[k]){let d=(x(k)-p.x)**2+(z(k)-p.z)**2;if(d<best){best=d;idx=k}}return idx}
 const queue=new Int16Array(free.length),next=new Int16Array(free.length)
 let goal=-1,refresh=0
 return (pos,target,time)=>{
 if(time>refresh){
 refresh=time+.15
 const end=closest(target)
 if(end!==goal){
 goal=end;next.fill(-1);next[end]=end;queue[0]=end
 let head=0,tail=1
 while(head<tail){
 const k=queue[head++]
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
 const l=k+u+v*nx
 if(!free[l]||next[l]!==-1||Math.abs(l%nx-k%nx)>1||!free[k+u]||!free[k+nx*v])continue
 next[l]=k;queue[tail++]=l
 }
 }
 }
 }
 const a=closest(pos),b=next[a]
 if(b<0||b===goal)return Math.atan2(target.x-pos.x,target.z-pos.z)
 return Math.atan2(x(b)-pos.x,z(b)-pos.z)
 }
}
export const insults=['거기 안 서냐, 이 자식아!','야! 어딜 튀어!','너 진짜 미쳤구나?','아 씨, 오늘 퇴근 다 했네!','이런 개수작을 봤나!','아오, 빡쳐!','야, 이 돌아이야!','사람 치고 그냥 가냐?','이 새끼가 진짜!','뭐야, 이 개매너는!','야, 너 딱 걸렸어!','아, 씨X! 내 안경!','오늘 끝장을 보자!','어디까지 가나 보자!','이 시X로미, 거기 서!','내가 만만해 보여?']
