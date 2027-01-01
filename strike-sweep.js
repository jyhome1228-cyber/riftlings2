import {Vector3} from 'three'
import {strikePoint,soleY,soleZ,heelZ} from './contact.js'
import {bookPoint} from './book-strike.js'
import {reachLane} from './reach-lane.js'
import {obstructed} from './follow-hit.js'

const {abs,sin,cos,min,max}=Math
const points=Array.from({length:4},()=>new Vector3())
const local=new Vector3(),v=new Vector3(),diff=new Vector3()
const head=[[0,.134,0,.155]]
const jacket=[[0,.115,0,.177],[0,.317,0,.184],[0,.478,0,.149],
              [-.173,.416,0,.114],[.173,.416,0,.114]]

// The toe remains in front after peak extension. Track the actual boot,
// not the entire distance travelled by the player's centre of mass.
export function strikeActive(s){
 if(s.landed||s.t>(s.contact??.43)&&s.glassAim||s.rear||s.sweeping||s.club||s.bag||s.batThrow||
   !(s.book||s.type==='오른훅'||s.type==='왼훅'||s.type==='니킥'||s.type==='날아차기'||s.type==='발차기'))return false
 const t=(s.t-(s.contact??.43))*s.duration
 return t>=-(s.leg?.065:.049)&&t<=(s.flyingSide||s.dive?.115:s.leg?.094:.079)
}

function samples(o,s){
 if(s.book){
  if(o.haul?.item!==s.book)return 0
  bookPoint(o,points[0]);return 1
 }
 strikePoint(o,s,points[0])
 if(!s.leg||s.type==='니킥')return 1
 let i=1
 for(const l of o.limbs){
  if(l.j!==s.side){
   if(!s.dive)continue
   l.shoe.localToWorld(points[i++].set(0,soleY,soleZ))
  }
  l.shoe.localToWorld(points[i++].set(0,soleY,heelZ+.047))
 }
 return i
}

// Both people can move by a hand's width in a single frame. Sweep in
// the defender's joint space, so a duck or a turn moves the hit volumes
// too. A stored segment never spans a frame occluded by furniture.
function intersects(joint,volumes,last,n,base,pad,reuse){
 let hit=false
 for(let i=0;i<n;i++){
  const index=base+i
  joint.worldToLocal(local.copy(points[i]))
  const prior=last[index]??=new Vector3()
  if(!reuse)prior.copy(local)
  v.subVectors(local,prior)
  const length=v.lengthSq()
  for(const [x,y,z,r] of volumes){
   diff.set(x,y,z).sub(prior)
   const t=length?max(0,min(1,diff.dot(v)/length)):0
   if(diff.addScaledVector(v,-t).lengthSq()<=(r+pad)**2){hit=true;break}
  }
  prior.copy(local)
 }
 return hit
}

export function sweptContact(o,s,actors,clear,blocks){
 if(!strikeActive(s))return null
 const trace=s.sweepTrace??={rigs:new Map(),frame:0}
 const frame=++trace.frame,n=samples(o,s),pad=s.book?.134:s.leg?.107:.091
 if(!n)return null
 const angle=o.root.rotation.y,dx=sin(angle),dz=cos(angle)
 const ready=s.t>=(s.contact??.43)
 let best=null,rank=Infinity
 for(const k of actors){
  if(k===o||!k.hp||k.ally||k.friendly||k.windowFlight||k.settled||k.rest||!k.head||!k.torso)continue
  if((s.dive||s.counter)&&k!==s.target)continue
  const x=k.pos.x-o.pos.x,z=k.pos.z-o.pos.z,d2=x*x+z*z
  if(d2>(s.leg?3.24:2.25)||x*dx+z*dz<.085||abs(x*dz-z*dx)>.94)continue
  const d=Math.sqrt(d2)
  if(s.glassAim&&d>=s.glassAim.distance-.04||!clear(o.pos,k.pos))continue
  if(s.book?!reachLane(o,k,blocks):obstructed(o.pos,x,z,d,blocks))continue
  let record=trace.rigs.get(k)
  if(!record){record={points:[],frame:-1};trace.rigs.set(k,record)}
  const reuse=record.frame===frame-1
  record.frame=frame
  const skull=intersects(k.head,head,record.points,n,0,pad,reuse)
  const suit=intersects(k.torso,jacket,record.points,n,n,pad,reuse)
  // Deliver an early crossing on the authored impact beat. Keep sampling
  // afterwards only if neither the original solver nor this sweep hit.
  record.hit=skull||suit||(reuse&&record.hit)
  if(!ready||!record.hit)continue
  const score=d+(k.down?.21:0)-(k===s.target?.48:0)
  if(score<rank){rank=score;best=k}
 }
 return best
}
