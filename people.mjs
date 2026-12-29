// Run with Node to build a portable, audio-enabled contact sheet.
import {buildSync} from 'esbuild'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const js=buildSync({stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:`
 import {mountBook} from './contacts.js'
 let audio
 mountBook(document.getElementById('people'),()=>{
  const Audio=window.AudioContext||window.webkitAudioContext
  return audio??=new Audio()
 })
`},bundle:true,minify:true,write:false}).outputFiles[0].text
const html=`<!doctype html><html lang="ko"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RIFTLINGS · 박 대리의 연락처</title>
<style>body{margin:0;background:#edf1f6}#people{height:100vh;height:100dvh;max-width:1150px;margin:0 auto;box-shadow:0 0 48px #19253910}</style>
<div id="people"></div><script>${js}</script></html>`
writeFileSync(process.argv[2]||'Riftlings-People.html',html)
