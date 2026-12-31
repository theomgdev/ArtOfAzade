import {world} from '../src/dream/world.js'
import {ritual,answer,lines,token} from '../src/dream/ritual.js'
import {view} from '../src/dream/pose.js'
import {clamp,ease} from '../src/math.js'
import {resample} from '../src/trace.js'
import {orchestra} from '../src/orchestra.js'
import soundtrack from '../src/sound/dus.mp3'
import {tr,en} from './words.js'

const $=s=>document.querySelector(s), ui=document.body.classList
const canvas=$('#world'),credits=$('#credits'),music=orchestra(soundtrack,84)
const url='https://cahitkarahan.com/ArtOfAzade/'
const local=location.protocol==='file:'
const small=matchMedia('(pointer: coarse)').matches
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const stored=(key,value)=>{
  try{
    if(value===undefined) return localStorage.getItem(key)
    if(value) localStorage.setItem(key,value)
    else localStorage.removeItem(key)
  }catch{}
}
let lang=stored('yad.lang')||(local||navigator.language.startsWith('tr')?'tr':'en')
let words=lang==='tr'?tr:en
let stage,act,last,dirty=true,paused=reduced,sound=false,looking=false
let at=0,t=0,prev=0,gift=false,list=[],undo=[],down=null,drawing=null
let cursor=[0,0],drift=[0,0],point=[0,0],perch=0,flutter=0
let insight=0,auto=null
let noticeTimer,hideTimer,hintTime=0

function tell(key){
  clearTimeout(noticeTimer)
  $('#notice').textContent=words[key]
  $('#notice').classList.add('visible')
  ui.add('notifying')
  noticeTimer=setTimeout(()=>{
    $('#notice').classList.remove('visible')
    ui.remove('notifying')
  },2600)
}
function wake(ms=6400) {
  ui.remove('idle')
  clearTimeout(hideTimer)
  if(!paused&&!credits.open&&!looking) {
    // Give the invitation to hold a chance to appear, even if the visitor
    // has just switched the music on or lifted the pen.
    const firstHints=12500-1000*(t-hintTime)
    hideTimer=setTimeout(()=>ui.add('idle'),Math.max(ms,firstHints))
  }
}
function hint(){
  const age=t-at
  let key
  if(act.busy && age<4.7) key=age<2.47?'learning':'throb'
  else if(perch>.72) key='follow'
  else if(!paused && (t-hintTime)%17>(list.length?8.3:6.2)) key='perch'
  else if(gift && list.length===1) key='invite'
  else if(list.length===1) key='add'
  else key=list.length===2?'replace':'draw'
  const label=$('#guide span')
  if(label.dataset.copy!==key){
    label.dataset.copy=key
    label.textContent=words[key]
    $('#guide').classList.toggle('taught',key==='throb'||key==='learning'||key==='follow')
  }
}
function captions(){
  words=lang==='tr'?tr:en
  document.documentElement.lang=lang
  $('#language').textContent=lang==='tr'?'English':'Türkçe'
  $('#first').href=local?url:'../'
  $('#sound').dataset.key=$('#sound span').dataset.copy=sound?'mute':'unmute'
  $('#sound').setAttribute('aria-pressed',String(sound))
  $('#play').dataset.key=paused?'play':'pause'
  $('#full').dataset.key=document.fullscreenElement?'exit':'full'
  $('#share').dataset.key=list.length?'shareInk':'share'
  $('#undo').hidden=undo.length===0
  $('#erase').dataset.copy=gift?'back':'erase'
  $('#erase').hidden=!list.length
  $('#inside').dataset.key=$('#inside span').dataset.copy=looking?'outside':'inside'
  $('#inside').setAttribute('aria-pressed',String(looking))
  $('#listening').hidden=!looking
  $('#reading').value=$('#neurons').value+' / 51'
  for(const el of document.querySelectorAll('[data-copy]')) el.textContent=words[el.dataset.copy]
  for(const el of document.querySelectorAll('[data-key]')){
    el.title=words[el.dataset.key]
    el.setAttribute('aria-label',el.title)
  }
  canvas.setAttribute('aria-label',words.label)
  ui.toggle('looking',looking)
  ui.toggle('paused',paused)
  dirty=true
}
function sync(){
  if(sound&&!paused&&!credits.open&&!document.hidden){
    music.start(t).catch(()=>{sound=false;music.stop();tell('issue');captions()})
  }else music.stop()
  prev=0
  captions()
  wake()
}

function resize(){
  const scale=Math.min(devicePixelRatio,Math.sqrt((small?1900000:5100000)/(innerWidth*innerHeight)))
  stage.resize(Math.max(1,Math.round(innerWidth*scale)),Math.max(1,Math.round(innerHeight*scale)))
  dirty=true
}
function reveal(source){
  looking=false
  insight=0
  at=hintTime=t
  if(paused) act.set(list)
  else act.awaken(list,source)
  captions()
  wake(11700)
}
function receive(){
  drawing=down=null
  ui.remove('drawing')
  const shared=lines(location.hash.slice(1))
  gift=!!shared.length
  list=gift?shared:lines(stored('dus.ink'))
  undo=[]
  hintTime=t
  looking=false
  insight=0
  act.set(list)
  if(gift) tell(list.length===1?'receive':'reply')
  captions()
  wake(13000)
}
function persist(){
  if(!gift) stored('dus.ink',token(list))
  // Gifts are a separate workspace. A reply can be reopened without
  // overwriting an earlier moth on the recipient's device.
  else try {history.replaceState(null,'','#'+token(list))}catch{}
}
function inside(){
  if(act.busy) act.set(list)
  looking=!looking
  auto=looking&&!paused?t:null
  if(paused) insight=Number(looking)
  if(looking){
    $('#neurons').value=paused?51:3
    perch=0
  }
  captions()
  wake()
}
function frame(now){
  requestAnimationFrame(frame)
  if(credits.open||document.hidden) return
  const dt=prev?Math.min(.1,(now-prev)*.001):0
  if(prev && dt<1/75 && !dirty) return
  prev=now
  if(paused&&!dirty) return
  if(!paused){
    t+=dt
    insight=clamp(insight+(looking?dt:-dt)*1.85)
    if(looking && auto!==null){
      const f=clamp((t-auto-.82)/5.1)
      const n=3+Math.floor(48*f**2)
      if(+$('#neurons').value!==n){
        $('#neurons').value=n
        $('#reading').value=n+' / 51'
      }
      if(n===51) auto=null
    }
    flutter*=Math.exp(-dt*2.12)
    const hold=down&&!drawing&&!looking&&t-down.birth>.24
    if(hold){
      if(act.busy) act.set(list)
      down.hold=true
      const [x,y]=view(innerWidth,innerHeight)
      const lift=small?Math.max(.13,78*y/innerHeight):.13
      const edge=Math.max(.32+Math.min(.27,94*y/innerHeight),Math.min(.56,180/innerHeight)*y)
      point=[
        Math.min(1-.45/x,Math.max(-1+.45/x,cursor[0])),
        Math.min(1-edge/y,Math.max(-1+edge/y,cursor[1]+lift/y))-.13/y
      ]
      perch=clamp(perch+dt*.83)
    }else perch=clamp(perch-dt*.72)
    for(let j=0;j<2;j++) drift[j]+=(cursor[j]-drift[j])*(1-Math.exp(-dt*2.2))
  }
  if(paused) insight=Number(looking)
  const current=drawing ? act.live(drawing) : act.progress(t-at)
  last={time:t,drift,energy:music.energy(),point,perch:ease(perch),flutter,
    turn:0,insight:ease(insight),count:insight?Number($('#neurons').value):0,...current}
  stage.render(last)
  hint()
  dirty=false
}

function position(e){return [e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight]}
function move(e){
  if(!e.isPrimary) return
  cursor=position(e)
  if(!down || e.pointerId!==down.id || looking || down.hold) return
  if(!drawing && t-down.birth>.26){
    down.hold=true
    return
  }
  const [x,y]=position(e)
  const p=[x*down.v[0],y*down.v[1]]
  const q=down.points.at(-1)
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<.003 || down.points.length>=4096) return
  down.points.push(p)
  if(!drawing && Math.hypot(x-down.start[0],y-down.start[1])<.024) return
  insight=0
  drawing=resample(down.points)
  ui.toggle('drawing',!!drawing)
  dirty=true
}
function end(e){
  if(down?.id!==e.pointerId) return
  if(e.type==='pointerup'){
    move(e)
    if(drawing){
      undo.push(list)
      if(undo.length>10) undo.shift()
      list=answer(list,drawing)
      persist()
      reveal(drawing)
    }else if(!looking && perch===0) flutter=1
  }
  cursor=[0,0]
  drawing=down=null
  ui.remove('drawing')
  dirty=true
  wake(12100)
}
function still(){
  if(!last) return
  const {width,height}=canvas
  const k=Math.min(3840/Math.max(width,height),Math.sqrt(8400000/width/height))
  try{
    stage.resize(Math.round(k*width),Math.round(k*height))
    stage.render(last)
    canvas.toBlob(blob=>{
      if(!blob) return tell('issue')
      const link=URL.createObjectURL(blob),a=document.createElement('a')
      a.href=link
      a.download='Dus-'+Date.now()+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(link),30000)
      tell('saved')
    })
  }finally{
    stage.resize(width,height)
    stage.render(last)
  }
}
async function share(){
  const base=local?url+'dus/':location.href.split(/[?#]/)[0]
  const link=base+(list.length?'#'+token(list):'')
  try {
    await navigator.clipboard.writeText(link)
    tell(list.length?'gifted':'copied')
  }catch {window.prompt(words.share,link)}
}
function controls(){
  let waking=false
  document.addEventListener('pointerdown',e=>{waking=e.target===canvas&&ui.contains('idle')},true)
  document.addEventListener('click',e=>{
    if(waking&&e.detail&&e.target.closest('button')){
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    waking=false
  },true)
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || down) return
    canvas.setPointerCapture(e.pointerId)
    const v=view(innerWidth,innerHeight)
    cursor=position(e)
    down={birth:t,id:e.pointerId,start:cursor,v,points:[[cursor[0]*v[0],cursor[1]*v[1]]]}
  })
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,end)
  window.addEventListener('resize',resize)
  window.addEventListener('hashchange',receive)
  document.addEventListener('visibilitychange',sync)
  document.addEventListener('fullscreenchange',captions)
  for(const name of ['pointermove','pointerdown','keydown','focusin']) document.addEventListener(name,()=>wake())
  document.addEventListener('click',e=>{
    if(e.detail && document.activeElement?.closest('button')) document.activeElement.blur()
  })
  $('#sound').onclick=()=>{sound=!sound;if(sound) paused=false;sync()}
  $('#play').onclick=()=>{paused=!paused;sync()}
  $('#inside').onclick=inside
  $('#neurons').onpointerdown=()=>{auto=null}
  $('#neurons').oninput=()=>{auto=null;dirty=true;$('#reading').value=$('#neurons').value+' / 51'}
  $('#replay').onclick=()=>{if(paused){paused=false;sync()}reveal()}
  $('#undo').onclick=()=>{if(undo.length){list=undo.pop();persist();act.set(list);hintTime=t;captions()}}
  $('#photo').onclick=still
  $('#share').onclick=share
  $('#about').onclick=$('#title').onclick=()=>{credits.showModal();sync()}
  $('#language').onclick=()=>{lang=lang==='tr'?'en':'tr';stored('yad.lang',lang);captions()}
  $('#close').onclick=()=>credits.close()
  $('#erase').onclick=()=>{
    if(gift){try{history.replaceState(null,'',location.href.split('#')[0])}catch{location.hash=''}}
    else stored('dus.ink',null)
    receive()
    credits.close()
  }
  credits.onclose=sync
  credits.onclick=e=>{
    const r=credits.getBoundingClientRect()
    if(e.target===credits&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) credits.close()
  }
  $('#full').hidden=!document.fullscreenEnabled
  $('#full').onclick=async()=>{
    try{
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{tell('issue')}
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||credits.open) return
    const key=e.key.toLowerCase()
    if(key===' '&&!e.target.closest('button,input')){e.preventDefault();$('#play').click()}
    if(key==='m') $('#sound').click()
    if(key==='f'&&!$('#full').hidden) $('#full').click()
    if(key==='s') still()
    if(key==='i'||(looking&&key==='escape')) inside()
    if(key==='r') $('#replay').click()
  })
}
function start(){
  try {
    stage=world(canvas,small)
    act=ritual(stage)
    resize()
    controls()
    receive()
    frame(performance.now())
    ui.add('ready')
  }catch(error){
    console.error(error)
    ui.add('error')
    $('#loading').textContent=words.error
  }
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ui.add('error');ui.remove('ready')})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
requestAnimationFrame(()=>requestAnimationFrame(start))
