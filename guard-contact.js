// Shared by the office and the sparring lesson. Only a fresh guard press
// opens the fast return. Holding it through another blow just absorbs it.
export const perfectTime=.235,returnTime=.64
export const isPerfect=(now,raised)=>now>=raised&&now-raised<=perfectTime

export function guardContact(k,o,type,perfect){
 const heavy=type.endsWith('차기')||type==='니킥'||type==='골프채'||type==='낚시가방'
 k.guardHeavy=heavy
 k.guardSide=-(o.swing?.side||1)
 k.guardImpact=1
 k.guardDistance=(heavy?.159:.087)*(perfect?.62:1)
 k.guardAngle=Math.atan2(k.pos.x-o.pos.x,k.pos.z-o.pos.z)
 k.recoil=0
}
export function releasePressure(o,dt,move){
 if(!(o.guardImpact>0))return
 const before=o.guardImpact
 o.guardImpact=Math.max(0,before-dt/.30)
 // Integrate an ease-out exactly. Collision handling remains with move().
 const length=o.guardDistance*(before**3-o.guardImpact**3)
 if(length>0)move(o,Math.sin(o.guardAngle)*length,Math.cos(o.guardAngle)*length)
}

export function counterPunch(p,target){
 p.guardDistance=0
 p.sprinting=false
 p.root.rotation.y=Math.atan2(target.pos.x-p.pos.x,target.pos.z-p.pos.z)
 p.swing={type:'오른훅',side:-1,target,counter:true,t:0,duration:.31,contact:.40}
}
