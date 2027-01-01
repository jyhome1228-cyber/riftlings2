import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {contextHUD} from './context-hud.js'

test('A broken bay warns on approach, offers throw only with a clear lane and clears touch controls after release',()=>{
 const els={},state={}
 const $=k=>els[k]??={style:{},dataset:{}}
 let restart=0
 const render=contextHUD($,{classList:{toggle:(k,v)=>state[k]=v}},()=>restart++)
 const camera=new PerspectiveCamera(58,1.6,.04,45)
 const scene={camera,level:4,player:{pos:new Vector3(),hp:60},touch:true}
 render(scene)
 assert.ok($('edgeHint').hidden&&$('endCard').hidden&&$('grip').hidden)
 const opening=new Vector3(.32,.8,-2)
 render({...scene,opening})
 assert.equal($('edgeText').textContent,'추락 주의')
 assert.equal($('edgeHint').dataset.side,'center')
 assert.equal($('edgeRange').textContent,'2.0 m')
 const held={name:'고 대리'}
 render({...scene,opening,held})
 assert.ok(!$('jab').disabled&&state.gripping)
 assert.equal($('jab').textContent,'내리꽂기')
 assert.equal($('special').textContent,'던지기')
 assert.ok($('gripKey').hidden&&$('gripThrow').hidden)
 render({...scene,held,touch:false})
 assert.ok(!$('gripThrow').hidden&&!$('gripKey').hidden)
 render({...scene,held,slamming:true,throwing:true})
 assert.ok($('jab').disabled&&$('special').disabled)
 assert.equal($('gripMove').textContent,'던지는 중')
 assert.equal($('gripName').textContent,held.name)
 render({...scene,opening,held,ready:true,touch:false})
 assert.equal($('gripKey').textContent,'좌클릭')
 assert.ok(!$('jab').disabled&&state.throwReady)
 render(scene)
 assert.ok(!state.gripping&&!state.throwReady&&!$('jab').disabled&&$('edgeHint').hidden)
 render({...scene,falling:true,busy:true})
 assert.ok(state.falling&&!state.finished)
 render({...scene,ended:true,busy:true,fell:true})
 assert.ok(!state.falling&&state.finished&&!$('endCard').hidden)
 assert.match($('resultTitle').textContent,/추락/)
 $('restart').onclick()
 assert.equal(restart,1)
})
