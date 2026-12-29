import * as T from 'three'
// Marked, open hard case on a slim equipment trolley beside the landing.
export function equipment(scene,group,mesh,batch) {
 const cart=group(scene,1.24,0,-19.72)
 cart.rotation.y=Math.PI
 const ink=0x15212f,rim=0x627180,foam=0x323943,brass=0xdfa553
 const box=(...a)=>mesh(cart,...a)
 for(const j of [-1,1])for(const k of [-1,1]){
  box(ink,j*.318,.42,k*.19,.033,.78,.033)
  box(foam,j*.318,.044,k*.19,.045,.088,.088,new T.CylinderGeometry(.5,.5,1,16)).rotation.z=1.57
 }
 box(rim,0,.185,0,.68,.046,.42)
 box(ink,0,.79,0,.76,.068,.49)
 box(ink,0,.875,0,.664,.111,.412)
 box(foam,0,.932,0,.625,.02,.378)
 for(const j of [-1,1]){
  box(rim,j*.21,.884,.211,.069,.04,.02)
  box(brass,j*.21,.92,.211,.04,.015,.018)
 }
 box(ink,0,1.095,-.228,.674,.39,.063).rotation.x=-.14
 box(foam,0,1.095,-.193,.633,.35,.018).rotation.x=-.14
 for(let i=0;i<8;i++)box(0x454e55,0,.945+i*.04,-.159-i*.006,.594,.014,.015)
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=120
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#142131';ctx.fillRect(0,0,640,120)
 ctx.fillStyle='#ffcb77';ctx.font='bold 59px Arial';ctx.textAlign='center';ctx.fillText('보안 장비  02',320,83)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 box(new T.MeshBasicMaterial({map}),0,1.198,-.178,.53,.105,.015).rotation.x=-.14
 const kit=group(cart,0,.957,.005)
 mesh(kit,0x89949b,.025,0,-.035,.285,.052,.049)
 mesh(kit,0x121c29,.03,0,-.003,.25,.05,.024)
 mesh(kit,ink,-.094,0,.055,.061,.052,.13).rotation.y=-.24
 mesh(kit,brass,-.04,0,.03,.025,.023,.021)
 mesh(kit,rim,.195,0,.036,.042,.036,.149)
 const led=box(new T.MeshBasicMaterial({color:0xffb649}),0,.81,.248,.63,.015,.012)
 batch(cart);batch(kit)
 return {cart,kit,led,block:[1.24,-19.72,.385,.26,.86],
         near(pos){return Math.hypot(pos.x-cart.position.x,pos.z-cart.position.z)<1.86}}
}
