import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const root=process.argv[2] || pathToFileURL('dist/dus/index.html').href
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'})
const errors=[]

async function visit(options={}){
  // browser.newPage creates a fresh context, including independent local storage.
  const page=await browser.newPage({locale:'tr-TR',...options})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,180))})
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{
      value:{async writeText(text){window.copied=text}}
    })
  })
  await page.goto(root)
  await page.waitForSelector('body.ready')
  return page
}

const memory=page=>page.evaluate(()=>localStorage.getItem('dus.ink'))
async function share(page){
  await page.evaluate(()=>{window.copied=null})
  await page.click('#share')
  await page.waitForFunction(()=>!!window.copied)
  const link=new URL(await page.evaluate(()=>window.copied))
  const here=new URL(page.url())
  if(here.protocol==='file:'){
    assert.equal(link.protocol,'https:')
    assert.match(link.pathname,/\/dus\/$/)
  }else{
    assert.equal(link.origin+link.pathname,here.origin+here.pathname)
  }
  return link.hash.slice(1)
}

async function receive(page,ink){
  // Local builds publish canonical HTTPS links. Reopen the fragment on the
  // build under test so this journey works offline and on preview servers.
  await page.goto(page.url().split('#')[0]+'#'+ink)
  await page.waitForSelector('body.ready #erase[data-copy=back]',{state:'attached'})
  assert.equal(await share(page),ink)
}

async function drawTouch(page,points){
  const touch=await page.context().newCDPSession(page)
  try{
    for(const [i,[x,y]] of points.entries()){
      await touch.send('Input.dispatchTouchEvent',{
        type:i?'touchMove':'touchStart',touchPoints:[{x,y}]
      })
    }
    // Let the finger settle before lifting. A high-velocity release in
    // Chromium consumes the next tap as an attempt to stop a fling.
    await page.waitForTimeout(120)
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }finally{
    await touch.detach()
  }
  await page.waitForSelector('#undo:not([hidden])')
}

async function lookInside(page){
  await page.click('#inside')
  const slider=page.locator('#neurons')
  await slider.waitFor()
  assert.equal(await slider.inputValue(),'3')
  await page.waitForFunction(()=>{
    const n=Number(document.querySelector('#neurons').value)
    return n>3 && n<51
  })
  return slider
}

try{
  const sender=await visit({viewport:{width:1280,height:720}})
  await sender.mouse.move(460,210)
  await sender.mouse.down()
  await sender.mouse.move(460,495,{steps:12})
  await sender.mouse.move(760,495,{steps:12})
  await sender.mouse.up()
  await sender.waitForSelector('#undo:not([hidden])')
  const first=await share(sender)
  assert.match(first,/^[\w-]{384}$/)
  assert.equal(await memory(sender),first)

  const recipient=await visit({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  assert.equal(await memory(recipient),null)
  await drawTouch(recipient,[[90,490],[195,310],[300,490]])
  const own=await share(recipient)
  assert.match(own,/^[\w-]{384}$/)
  assert.notEqual(own,first)
  assert.equal(await memory(recipient),own)

  await receive(recipient,first)
  await drawTouch(recipient,[[90,290],[300,290],[90,500],[300,500]])
  const duet=await share(recipient)
  const [left,right]=duet.split('.')
  assert.equal(left,first)
  assert.match(right,/^[\w-]{384}$/)
  assert(![first,own].includes(right))
  assert.equal(new URL(recipient.url()).hash,'#'+duet)
  assert.equal(await memory(recipient),own)

  await receive(sender,duet)
  await sender.reload()
  await sender.waitForSelector('body.ready')
  assert.equal(await share(sender),duet)
  assert.equal(await memory(sender),first)

  await recipient.tap('#undo')
  assert.equal(await share(recipient),first)
  assert.equal(new URL(recipient.url()).hash,'#'+first)
  await recipient.tap('#about')
  assert.equal(await recipient.textContent('#erase'),'Gelen düşü kapat')
  await recipient.tap('#erase')
  assert.equal(new URL(recipient.url()).hash,'')
  assert.equal(await memory(recipient),own)
  assert.equal(await share(recipient),own)

  const slider=await lookInside(recipient)
  await slider.tap({position:{x:105,y:10}})
  const manual=await slider.inputValue()
  assert(Number(manual)>3 && Number(manual)<51)
  await recipient.waitForTimeout(1200)
  assert.equal(await slider.inputValue(),manual,'Touching the slider should stop autoplay')
  await recipient.tap('#inside')

  await sender.click('#sound')
  await lookInside(sender)
  await sender.waitForFunction(()=>document.querySelector('#neurons').value==='51')
  assert.equal(await sender.textContent('#reading'),'51 / 51')
  assert.equal(await sender.getAttribute('#sound','aria-pressed'),'true')
  await sender.keyboard.press('Escape')
  await sender.waitForSelector('#inside[aria-pressed=false]')
  await sender.click('#play')
  await sender.waitForSelector('body.paused')
  const pending=sender.waitForEvent('download')
  await sender.click('#photo')
  const shot=await pending
  assert.match(shot.suggestedFilename(),/^Dus-\d+\.png$/)
  const png=await readFile(await shot.path())
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[3840,2160])
  for(const page of [sender,recipient]){
    assert.equal(await page.evaluate(()=>document.querySelector('#world').getContext('webgl2').getError()),0)
  }
  assert.deepEqual(errors,[])
  console.log('Düş passed two-way sharing, touch, undo, private memory, neuron playback, sound and PNG export.')
}finally{
  await browser.close()
}
