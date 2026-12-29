import {roster} from './tenants.js'
import {visitors} from './washroom.js'

// Shuffle complete casts, never split up the couple. Every game includes
// one quiet floor and one with all the events. Re-entry never rerolls.
export function occupancy(random=Math.random){
 const casts=[[],['seat','lip'],['seat','powder','lip','date','partner'],['powder','lip'],['seat','date','partner']]
 for(let i=casts.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[casts[i],casts[j]]=[casts[j],casts[i]]
 }
 const plan=new Map()
 for(let n=1;n<=7;n++){
  const guests=visitors(n).filter(o=>o.role==='clean'||casts[n-2].includes(o.role))
  plan.set(n,roster(n).concat(guests))
 }
 return plan
}
