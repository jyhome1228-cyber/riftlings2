import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {portrait,skinMat} from './human.js'
import {contours} from './expression.js'

test('Closed lips mask teeth and speech opens the jaw without revealing teeth at rest',()=>{
 const anchor=new Group(),express=portrait(anchor,0,skinMat(0xdab19a),0x211d20)
 const get=name=>anchor.getObjectByName(name)
 const teeth=get('Upper teeth'),seam=get('Closed lip crease'),mouth=get('Mouth opening')
 assert.ok(teeth&&seam&&mouth)
 express(.01,0,0,false,0)
 assert.equal(teeth.visible,false);assert.equal(seam.visible,true)
 assert.ok(mouth.scale.y<.03)
 express(.11,0,0,'아',1)
 assert.equal(teeth.visible,true);assert.equal(seam.visible,false)
 assert.ok(mouth.scale.y>.8)
 express(.21,0,0,false,0)
 assert.equal(teeth.visible,false);assert.equal(seam.visible,true)
})
test('Nose, cheeks and chin have a continuous differentiated sculpt across actor profiles',()=>{
 for(let i=0;i<8;i++){
  const head=contours(i,1,false)
  assert.ok(head.at(0,.115)>head.at(.03,.115)+.015)
  assert.ok(head.relief(.05,.126)>head.relief(.05,.093))
  for(let x=0;x<.055;x+=.003)for(let y=.048;y<.215;y+=.003){
   const z=head.at(x,y),near=head.at(x,y+.001)
   assert.ok(Number.isFinite(z)&&Math.abs(near-z)<.008)
  }
 }
})
