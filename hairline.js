// Temple and fringe profile shared by the scalp and portrait pigment.
// Haircuts are original and derive from the actor index to survive reuse.
const {abs,exp,sin,cos,PI}=Math
const bell=(x,w)=>exp(-((x/w)**2))
export function hairStyle(i,elder=false){
 if(elder)return {part:1,level:.218,temple:.012,height:.294,volume:.005,fade:.014}
 const n=i%8
 return [
  {part:-1,level:.205,temple:.011,height:.296,volume:.010,fade:.016},
  {part:1,level:.238,temple:.025,height:.291,volume:.007,fade:.034},
  {part:-1,level:.194,temple:.021,height:.291,volume:.006,fade:.026},
  {part:1,level:.205,temple:.006,height:.296,volume:.003,fade:.01},
  {part:1,level:.223,temple:.04,height:.282,volume:.001,fade:.039},
  {part:-1,level:.211,temple:.018,height:.298,volume:.013,fade:.026},
  {part:1,level:.187,temple:.011,height:.297,volume:.004,fade:.012},
  {part:-1,level:.215,temple:.052,height:.282,volume:.002,fade:.035}
 ][n]
}
export function hairHeight(angle,i,elder=false,style=hairStyle(i,elder)){
 const a=abs(angle),front=bell(a,.89),back=bell(PI-a,1.035)
 // The recession at either temple creates a softer, irregular M-shaped
 // silhouette, alongside the central part and short sideburns.
 const temple=bell(a-.86,.31),burn=bell(a-1.32,.116)
 const part=angle*style.part,cut=i%8
 const swept=elder?0:cut===0?.012*bell(part-.38,.25)-.008*bell(part+.4,.33):
  cut===2?-.009*bell(part+.48,.26)+.012*bell(part-.53,.28):
  cut===5?.014*bell(angle,.17)-.011*bell(a-.44,.28):
  cut===3||cut===6?.014*bell(part-.29,.26):
  .009*bell(part+.21,.39)+.004*sin(3*part)*front
 // Clip over the ear helix, then soften the rear edge above the collar.
 const contour=.017*bell(a-1.6,.185)+back*(.003*cos(7*angle)+.006*sin(i*2.6))
 return .141+(style.level-.141)*front+style.temple*temple-.054*back-.018*burn+swept+contour+
  .007*style.part*sin(2*angle)*front+.007*bell(angle-.53*style.part,.12)+
  .0017*sin(27*angle+i)+.0012*cos(44*angle-2*i)+(elder?.041*back:0)
}
