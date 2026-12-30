import test from 'node:test'
import assert from 'node:assert/strict'
import {pauseMenu} from './pause.js'

function setup(t,locked){
 const old=Object.getOwnPropertyDescriptor(globalThis,'document')
 t.after(()=>{if(old)Object.defineProperty(globalThis,'document',old);else delete globalThis.document})
 const ids={},events=[]
 const $=id=>ids[id]??={focus(){},showModal(){this.open=true},close(){this.open=false}}
 const canvas={requestPointerLock(){events.push('lock');return Promise.resolve()}}
 const page={body:{classList:new Set()},pointerLockElement:locked?canvas:null,
  exitPointerLock(){events.push('unlock');this.pointerLockElement=null}}
 page.body.classList.remove=page.body.classList.delete
 Object.defineProperty(globalThis,'document',{value:page,configurable:true})
 const audio={state:'running',suspend(){events.push('suspend');return Promise.resolve()},
  resume(){events.push('resume');return Promise.resolve()}}
 const guide=$('guide')
 const pause=pauseMenu({$,canvas,available:()=>!guide.open,guide,audio:()=>audio,
  enabled:()=>true,clearControls:()=>events.push('clear'),resetClock:()=>events.push('reset')})
 const key=(code,options)=>pause.key({code,preventDefault(){},...options})
 return {page,events,pause,key,$,guide}
}

test('Pause suspends once, holds during help and restores the original mouse capture only after explicit resume',t=>{
 const {page,events,pause,key,$,guide}=setup(t,true)
 assert.equal(key('KeyP',{ctrlKey:true}),false)
 key('KeyP');key('KeyP',{repeat:true});pause.show()
 $('pauseGuide').onclick()
 assert.ok(guide.open)
 key('Escape')
 assert.ok(pause.active)
 guide.close()
 page.hidden=true
 $('resumeGame').onclick()
 assert.ok(pause.active)
 assert.deepEqual(events,['clear','unlock','suspend'])
 page.hidden=false
 key('Escape')
 assert.ok(!pause.active)
 assert.deepEqual(events,['clear','unlock','suspend','clear','reset','resume','lock'])
})

test('Cabin pause and native cancel never request mouse capture on a touch session',t=>{
 const {events,pause,$}=setup(t,false)
 $('pauseLift').onclick()
 assert.ok(pause.active)
 $('pauseMenu').oncancel({preventDefault(){}})
 assert.ok(!pause.active)
 assert.deepEqual(events,['clear','suspend','clear','reset','resume'])
})
