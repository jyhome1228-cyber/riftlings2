import {MathUtils} from 'three'

const calls=['비켜!','받아라!','간다!','딱 기다려!']
const duration=.94
const rate=4.905*(.758-.155)*duration*duration

// Hermite compression starts at the incoming vertical speed, braking to
// zero at maximum flexion. Reversing it gives a matching take-off push.
export function compression(t,speed){
 const u=MathUtils.clamp(t,0,1)
 return u*u*(3-2*u)+speed*u*(1-u)*(1-u)
}

// Use the actor's own clock, not the player's jump timer. Bend to load the
// standing leg, take off, then absorb the landing before returning to guard.
export function kickHeight(t){
 const {smoothstep:s}=MathUtils
 if(t<.155)return -.095*s(t,0,.081)*compression((.155-t)/.074,rate*.074/.095)
 if(t>.758)return -.109*compression((t-.758)/.08,rate*.08/.109)*(1-s(t,.838,1))
 const sec=(t-.155)*duration
 return 4.905*sec*((.758-.155)*duration-sec)
}

export function tryFlyingKick(o,p,elapsed,dist,runUp=false){
 // Stable subset across visits, with a per-character override for variants.
 const id=o.i??0
 const skilled=o.flying??(id%5===4||o.mz&&id===2||o.responder&&id===7||o.join&&id%5===3)
 if(!skilled||o.client||o.security||o.unarmedGuard||o.golf||o.gun||o.club)return false
 if(!o.count||!o.hp||!p.hp||p.down||o.lost||o.seatBlend||o.riseAt||o.down||o.flight||
    o.holding||o.throwTime||o.swing||o.hit>.08||o.cd>0||elapsed<o.quietUntil||
    elapsed<o.nextFlyingKick||!(dist>=1.54&&dist<=(runUp?2.65:2.16)))return false
 const n=o.flyingCount||0
 o.msg=calls[(id+n)%calls.length]
 o.time=1.13
 o.nextShout=elapsed+2.8
 o.flyingCount=n+1
 o.nextFlyingKick=elapsed+5.9+.57*(id%4)
 o.nextThrow=Math.max(o.nextThrow||0,elapsed+2.34)
 o.cd=1.84
 o.block=0
 o.moving=false
 o.swing={type:'날아차기',leg:true,side:-1,target:p,airborne:true,contact:.43,duration,t:0}
 return true
}
