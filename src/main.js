import { world } from './world.js'
import { resample, normalize, paint, encode, decode } from './trace.js'
import { score, orchestra, starts } from './score.js'
import { tr, en } from './words.js'
import { ease } from './math.js'

const $=s=>document.querySelector(s)
const canvas=$('#world'), ui=document.body.classList, credits=$('#credits')
const chapters=[...document.querySelectorAll('.chapter')]
const music=orchestra(), local=location.protocol==='file:'
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const stored = (key, value) => {
  try {
    if(value===undefined) return localStorage.getItem('yad.'+key)
    if(value) localStorage.setItem('yad.'+key,value)
    else localStorage.removeItem('yad.'+key)
  } catch { /* Private tabs may deny storage. The work lives for this visit. */ }
}
let lang=stored('lang') || (local || navigator.language.startsWith('tr')?'tr':'en')
let words=lang==='tr'?tr:en
let stage, paused=reduced, sound=false, previous=0, time=0, seconds=0
let incoming=null, ink=null, drawing=null, line=null, age=10, ripple=10, origin=[0,0], drift=[0,0]
let cursor=[0,0], strength=0, down=null, noticeTimer, quietTimer
let invalid=true, lastFrame=null

function tell(key,ms=2450){
  clearTimeout(noticeTimer)
  $('#notice').textContent=words[key]
  $('#notice').classList.add('visible')
  ui.add('notifying')
  noticeTimer=setTimeout(()=>{
    $('#notice').classList.remove('visible')
    ui.remove('notifying')
  },ms)
}
function wake(ms=5200) {
  ui.remove('idle')
  clearTimeout(quietTimer)
  if(!paused && !credits.open) quietTimer=setTimeout(()=>ui.add('idle'),ms)
}
function captions(){
  words=lang==='tr'?tr:en
  document.documentElement.lang=lang
  $('#dream').href=(local?'https://cahitkarahan.com/ArtOfAzade/dus/':'./dus/')+(line?'#'+encode(line):'')
  $('#dream').dataset.copy=line?'carry':'dream'
  $('#language').textContent=lang==='tr'?'English':'Türkçe'
  $('#sound').dataset.key=$('#sound span').dataset.copy=sound?'mute':'unmute'
  $('#sound').setAttribute('aria-pressed',String(sound))
  $('#play').dataset.key=paused?'play':'pause'
  $('#full').dataset.key=document.fullscreenElement?'exit':'full'
  $('#share').dataset.key=line?'shareInk':'share'
  $('#erase').dataset.copy=incoming?'back':'erase'
  $('#erase').hidden=!line
  for (const el of document.querySelectorAll('[data-copy]')) el.textContent=words[el.dataset.copy]
  for (const el of document.querySelectorAll('[data-key]')){
    el.title=words[el.dataset.key]
    el.setAttribute('aria-label',el.title)
  }
  canvas.setAttribute('aria-label',words.label)
  $('nav').setAttribute('aria-label',words.choose)
  ui.toggle('marked',!!line)
  ui.toggle('paused',paused)
}
function synchronize(){
  if(sound&&!paused&&!credits.open&&!document.hidden){
    music.start(seconds).catch(()=>{sound=false;music.stop();tell('issue');captions()})
  } else music.stop()
  previous=0
  invalid=true
  captions()
  wake()
}
function chapter(i){
  seconds=starts[(i+3)%3]
  synchronize()
}
function clearAddress(){
  if(location.hash) try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
}
function receive(){
  incoming=decode(location.hash.slice(1))
  line=incoming || decode(stored('ink'))
  ink=paint(line,null,innerWidth/innerHeight)
  age=incoming && !paused ? -.8 : 10
  if(incoming) tell('receive',3500)
  captions()
  invalid=true
}
function resize(){
  const limit=matchMedia('(pointer:coarse)').matches?1900000:5000000
  const ratio=Math.min(devicePixelRatio,Math.sqrt(limit/(innerWidth*innerHeight)))
  stage.resize(Math.max(1,Math.round(innerWidth*ratio)),Math.max(1,Math.round(innerHeight*ratio)))
  invalid=true
}
function frame(now){
  requestAnimationFrame(frame)
  if(document.hidden || credits.open) return
  const dt=previous?Math.min(.12,(now-previous)*.001):0
  if(previous && dt<1/75 && !invalid) return
  previous=now
  if(!paused){
    time+=dt
    seconds=music.clock()??(seconds+dt)
    strength*=Math.exp(-dt*(down===null?2.35:.18))
    age+=dt
    ripple+=dt
    for(let i=0;i<2;i++) drift[i]+=(cursor[i]*ease(strength*10)-drift[i])*(1-Math.exp(-dt*2.9))
  }else if(!invalid) return
  const s=score(seconds)
  const stamp=drawing?0:ease((age-.76)/1.74)
  const hasInk=!!(line||drawing)
  lastFrame={...s,time,ink,cursor,origin,ripple,drift,strength,stamp,hasInk,
    energy:music.energy(),motion:paused?0:1,reveal:line&&!drawing?s.reveal*stamp:0}
  stage.render(lastFrame)
  ink=null
  invalid=false
  for(let i=0;i<3;i++){
    const current=i===s.first
    const el=chapters[i]
    if(el.ariaCurrent!==String(current)) el.ariaCurrent=String(current)
    el.style.setProperty('--progress',current?Math.max(.04,s.progress):0)
  }
}
function position(e){return [2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight]}
function addPoint(e){
  const [x,y]=position(e), p=[x*innerWidth/innerHeight,y]
  if(!down.path.length || Math.hypot(p[0]-down.path.at(-1)[0],p[1]-down.path.at(-1)[1])>.003){
    if(down.path.length<4096) down.path.push(p)
  }
}
function updateStroke(){
  const original=resample(down.path)
  if(!original) return
  drawing=normalize(original)
  if(!drawing) return
  ui.add('drawing')
  ink=paint(drawing,original,innerWidth/innerHeight)
  invalid=true
}
function move(e){
  if(!e.isPrimary) return
  cursor=position(e)
  strength=down ? .94 : .46
  if(down?.id===e.pointerId){
    for(const sample of e.getCoalescedEvents?.()||[]) addPoint(sample)
    addPoint(e)
    updateStroke()
  }
}
function end(e){
  if(!down||down.id!==e.pointerId) return
  if(e.type==='pointerup') move(e)
  if(drawing){
    if(e.type==='pointerup'){
      const first=!line
      line=drawing
      incoming=null
      clearAddress()
      stored('ink',encode(line))
      age=paused?10:0
      if(first&&!paused) tell('remembered')
    }else ink=paint(line)
    captions()
  }
  drawing=down=null
  ui.remove('drawing')
  strength=.15
  invalid=true
  wake()
}
function download(blob,name){
  if(!blob) return tell('issue')
  const url=URL.createObjectURL(blob), a=document.createElement('a')
  a.href=url
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function still(){
  if(!lastFrame) return
  const {width,height}=canvas
  const chapterNumber=lastFrame.first+1
  const k=Math.min(3840/Math.max(width,height),Math.sqrt(8400000/width/height))
  try{
    stage.resize(Math.round(k*width),Math.round(k*height))
    stage.render(lastFrame)
    canvas.toBlob(blob=>{
      download(blob,'Yad-'+chapterNumber+'-'+Date.now()+'.png')
      if(blob) tell('saved')
    },'image/png')
  }finally{
    stage.resize(width,height)
    stage.render(lastFrame)
    wake()
  }
}
async function share(){
  const base=local?'https://cahitkarahan.com/ArtOfAzade/':location.href.split(/[?#]/)[0]
  const link=base+(line?'#'+encode(line):'')
  try {
    await navigator.clipboard.writeText(link)
    tell(line?'gifted':'copied')
  }catch {
    window.prompt(words.share,link)
  }
}
function controls(){
  // A tap that wakes the controls belongs to the painting, even on browsers
  // that synthesize a second click after showing the controls.
  let waking=false
  document.addEventListener('pointerdown',e=>{
    waking=e.target===canvas && ui.contains('idle')
  },true)
  document.addEventListener('click',e=>{
    if(waking && e.detail && e.target.closest('button')){
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    waking=false
  },true)
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || down) return
    canvas.setPointerCapture(e.pointerId)
    down={id:e.pointerId,path:[]}
    cursor=origin=position(e)
    ripple=0
    addPoint(e)
  })
  canvas.addEventListener('pointermove',move)
  for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,end)
  window.addEventListener('resize',resize)
  window.addEventListener('hashchange',receive)
  document.addEventListener('visibilitychange',synchronize)
  document.addEventListener('fullscreenchange',captions)
  for(const name of ['pointermove','pointerdown','keydown','focusin']) document.addEventListener(name,()=>wake())
  document.addEventListener('click',e=>{
    if(e.detail && document.activeElement?.closest('button')) document.activeElement.blur()
  })
  $('#sound').onclick=()=>{sound=!sound;if(sound)paused=false;synchronize()}
  $('#play').onclick=()=>{paused=!paused;synchronize()}
  $('#photo').onclick=still
  $('#share').onclick=share
  $('#about').onclick=$('#title').onclick=()=>{credits.showModal();synchronize()}
  $('#close').onclick=()=>credits.close()
  $('#language').onclick=()=>{lang=lang==='tr'?'en':'tr';stored('lang',lang);captions()}
  $('#erase').onclick=()=>{
    clearAddress()
    if(!incoming) stored('ink',null)
    receive()
    credits.close()
  }
  credits.onclose=synchronize
  credits.onclick=e=>{
    const r=credits.getBoundingClientRect()
    if(e.target===credits && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) credits.close()
  }
  $('#full').hidden=!document.fullscreenEnabled
  $('#full').onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {tell('issue')}
  }
  chapters.forEach((el,i)=>el.onclick=()=>chapter(i))
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||credits.open) return
    const key=e.key.toLowerCase()
    if(key===' '&&!e.target.closest('button')){e.preventDefault();$('#play').click()}
    if(key==='m') $('#sound').click()
    if(key==='f'&&!$('#full').hidden) $('#full').click()
    if(key==='s') still()
    if(key==='arrowright') chapter(score(seconds).first+1)
    if(key==='arrowleft') chapter(score(seconds).first-1)
  })
}

function start(){
  try {
    const count=matchMedia('(pointer:coarse)').matches?130000:265000
    stage=world(canvas,count)
    resize()
    controls()
    receive()
    frame(performance.now())
    ui.add('ready')
    wake(11500)
  }catch(error){
    console.error(error)
    ui.add('error')
    $('#loading').textContent=words.error
  }
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ui.add('error');ui.remove('ready')})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
requestAnimationFrame(()=>requestAnimationFrame(start))
