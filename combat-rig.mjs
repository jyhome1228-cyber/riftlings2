import {Group} from 'three'

function part(parent,x=0,y=0){
 const node=new Group()
 parent?.add(node)
 node.position.set(x,y,0)
 return node
}
export function actor(i){
 const root=part(),body=part(root),torso=part(body),head=part(torso,0,.58)
 const limbs=[-1,1].map(j=>{
  const arm=part(torso,j*.218,.505),elbow=part(arm,0,-.31),hand=part(elbow,0,-.29)
  const thigh=part(body,j*.108),knee=part(thigh,0,-.432)
  return {j,arm,elbow,hand,fingers:part(hand,0,-.09),thigh,knee,shoe:part(knee,0,-.417)}
 })
 return {i,root,body,torso,head,limbs,pos:root.position,floor:part(),hp:100,hit:0,expression(){}}
}
