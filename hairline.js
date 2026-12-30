// Temple and fringe profile shared by the scalp and portrait pigment.
// Haircuts are original and derive from the actor index to survive reuse.
const {abs,exp,sin,cos,PI}=Math
const bell=(x,w)=>exp(-((x/w)**2))
export function hairStyle(i,elder=false){
 if(elder)return {part:1,level:.218,temple:.012,height:.294,volume:.005,fade:.014}
 const n=i%8
 return [
  {part:-1,level:.205,temple:.011,height:.296,volume:.010,fade:.016},
  {part:1,level:.229,temple:.029,height:.287,volume:.005,fade:.034},
  {part:-1,level:.19,temple:.027,height:.288,volume:.006,fade:.026},
  {part:1,level:.205,temple:.006,height:.296,volume:.003,fade:.01},
  {part:1,level:.218,temple:.044,height:.283,volume:.001,fade:.039},
  {part:-1,level:.197,temple:.018,height:.293,volume:.006,fade:.026},
  {part:1,level:.187,temple:.011,height:.297,volume:.004,fade:.012},
  {part:-1,level:.215,temple:.052,height:.282,volume:.002,fade:.035}
 ][n]
}
export function hairHeight(angle,i,elder=false,style=hairStyle(i,elder)){
 const a=abs(angle),front=bell(a,.89),back=bell(PI-a,1.035)
 // The recession at either temple creates a softer, irregular M-shaped
 // silhouette, alongside the central part and short sideburns.
 const temple=bell(a-.86,.31),burn=bell(a-1.32,.116)
 const swept=i===0&&!elder?.008*bell(angle+.42,.29)-.006*bell(angle-.41,.34):0
 return .141+(style.level-.141)*front+style.temple*temple-.054*back-.021*burn+swept+
  .007*style.part*sin(2*angle)*front+.007*bell(angle-.53*style.part,.12)+
  .0017*sin(27*angle+i)+.0012*cos(44*angle-2*i)+(elder?.041*back:0)
}
