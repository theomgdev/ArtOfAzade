import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const root=process.argv[2] || pathToFileURL('dist/index.html').href
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'})
const errors=[]
async function open(url, options={}){
  const page=await browser.newPage({locale:'tr-TR',...options})
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,180))})
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    async writeText(value){this.value=value},async readText(){return this.value}
  }}))
  await page.goto(url)
  await page.waitForSelector('body.ready',{timeout:12000})
  return page
}
try{
  const page=await open(root)
  await page.click('#sound')
  await page.waitForTimeout(850)
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  await page.mouse.move(600,300)
  await page.mouse.down()
  await page.mouse.move(800,480,{steps:16})
  await page.mouse.move(460,500,{steps:18})
  await page.mouse.up()
  await page.waitForSelector('body.marked')
  await page.click('#share')
  await page.waitForSelector('#notice.visible')
  const fragment=await page.evaluate(async()=>new URL(await navigator.clipboard.readText()).hash)
  assert.equal(fragment.length,385)
  const saved=await page.evaluate(()=>localStorage.getItem('yad.ink'))
  assert.equal(fragment.slice(1),saved)
  const destination=new URL(await page.getAttribute('#dream','href'),page.url())
  assert.equal(destination.hash,fragment)
  assert.ok(destination.pathname.endsWith('/dus/'))
  await page.goto(root+'#kalp')
  await page.click('#about')
  assert.equal(await page.textContent('#erase'),'Gelen izi kapat')
  await page.click('#erase')
  assert.equal(await page.evaluate(()=>localStorage.getItem('yad.ink')),saved)
  await page.click('#play')
  await page.click('.chapter:nth-child(3)')
  await page.waitForSelector('.chapter:nth-child(3)[aria-current=true]')
  const shot=page.waitForEvent('download')
  await page.click('#photo')
  assert.match((await shot).suggestedFilename(),/^Yad-3-.*\.png$/)
  assert.equal(await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getError()),0)
  await page.close()

  const second=await open(root+fragment,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await second.waitForSelector('body.paused.marked')
  assert.equal(await second.evaluate(()=>localStorage.getItem('yad.ink')),null)
  await second.tap('#about')
  await second.tap('#language')
  assert.equal(await second.textContent('#erase'),'Close shared line')
  await second.tap('#erase')
  await second.waitForSelector('body:not(.marked)')
  await second.tap('#play')
  await second.tap('.chapter:nth-child(2)')
  await second.waitForSelector('.chapter:nth-child(2)[aria-current=true]')
  assert.deepEqual(errors,[])
  console.log('Desktop → touch screen, shared line, local memory, sound, controls and PNG passed.')
}finally{
  await browser.close()
}
