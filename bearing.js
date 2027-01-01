// Calm office animation is layered before the shoe IK. It never changes a
// collision position, and a guard, hit or carry takes the whole rig back.
import {Vector3,MathUtils} from 'three'
import {bend} from './combat.js'
import {clavicle} from './kinetics.js'
const {sin,cos,abs,PI}=Math
const {smoothstep:ss}=MathUtils
const handGoal=new Vector3(),elbowPole=new Vector3()

// Slow uneven pauses keep a glance or a weight transfer from swinging
// like a pendulum. The gaze moves first, the sternum follows a beat later.
function glance(t){
 const u=t-Math.floor(t)
 return ss(u,.08,.16)*(1-ss(u,.38,.53))
}
export function bearing(o,w,m,elapsed,rest,walk,talk){
 const {body,torso,head}=o
 const t=elapsed/m.watch+m.offset
 const look=m.lead*(glance(t)-.68*glance(t*.73+.47))*(1-talk)
 const follow=m.lead*glance(t-.052)*(1-talk)
 const air=sin(elapsed*m.breath+m.phase)
 const shift=m.lead*(.049-.078*glance(.53*t+.26))
 const weight=shift*rest
 body.position.x+=weight
 body.position.y-=rest*(.018+.005*m.curl-.003*air)
 body.rotation.z+=weight*.63
 body.rotation.y-=rest*m.tilt*.71
 torso.rotation.z-=weight*1.42
 torso.rotation.y+=rest*(1.65*m.tilt+.092*follow)
 torso.rotation.x+=(rest+walk)*(m.lean-.009*air)
 head.rotation.z+=rest*(.31*m.tilt+.37*shift)
 head.rotation.x+=(rest+walk)*(.041-.68*m.lean+.017*air)
 head.rotation.y+=rest*(.327*look-.072*follow-.82*m.tilt)
 // In a turn the eyes lead the pelvis and the upper body carries through.
 const turn=w.pivot*rest
 head.rotation.y+=.235*turn
 torso.rotation.y+=.113*turn
 body.position.y-=.022*abs(turn)
 if(!walk)return
 // Match the torso to this employee's step length. A measured walk has
 // a shorter arm arc and a smaller rise than a brisk stride.
 const a=w.phase,forward=cos(a),lateral=sin(a)
 const bounce=.5-.5*cos(2*a)
 const swing=m.sway*w.length
 body.position.y+=walk*(1-w.length)*(.032-.035*bounce)
 body.position.x+=walk*.022*(m.sway-1)*lateral
 body.rotation.y+=walk*(.092*forward-.121*swing*cos(a+.22))
 torso.rotation.y+=walk*(.215*swing*cos(a-.15)-.15*forward)
 torso.rotation.z+=walk*(.034*forward-.021*m.sway*lateral)
 head.rotation.y+=walk*(.031*forward-.075*swing*cos(a-.31))
 head.rotation.z-=walk*.029*forward
}

// Three low hand placements plus loose arms. Keep the grip forward of the
// jacket, with the wrist below the elbow and fingers curved, never clenched.
export function officeArm(l,w,m,elapsed,rest,walk,pump,talk){
 const {arm,elbow,hand,fingers,j}=l
 const lead=j===m.lead
 const drive=j*cos(w.phase+.09)*w.dz,lag=j*sin(w.phase-.12)*w.dz
 const breath=sin(elapsed*m.breath+m.phase)
 const reach=.411*m.reach*w.length*(lead?1.06:.94)
 clavicle(l,rest*(.004*breath-.007*j*m.lead)+walk*.007*lag,
   rest*(m.lean*.16+.003*breath)-walk*.028*drive)
 arm.rotation.x+=rest*(.18+.049*breath+(lead?.077:0))+walk*(drive*reach-pump+.061)
 arm.rotation.z+=j*(rest*(.036*m.curl-.012*breath)+walk*(.023+.025*lag))
 elbow.rotation.x-=rest*(m.flex+.018*breath)+walk*(m.flex-.19-.115*drive-.089*lag)
 hand.rotation.x-=walk*.087*lag
 hand.rotation.y-=j*(.15*rest+walk*(.174+.093*drive))
 fingers.rotation.z-=j*(rest+walk)*(.11+.28*m.curl)
 const place=rest*(1-talk)
 if(!place||!m.rest||(!lead&&m.rest!==2))return
 if(m.rest===1)handGoal.set(j*.189,-.034,.094)
 if(m.rest===2)handGoal.set(j*.063,lead?.14:.108,.213+.008*breath)
 if(m.rest===3)handGoal.set(j*.145,.072,.156+.011*breath)
 elbowPole.set(j*(m.rest===3?.99:.58),-1,-.34)
 bend(arm,elbow,handGoal,elbowPole,.31,.29,-1,place)
 hand.rotation.y-=j*place*(m.rest===2?.82:.38)
 fingers.rotation.z-=j*place*.16
}
