import { world } from './world.js'
const stage = world(document.querySelector('canvas'),265000)
function resize(){stage.resize(innerWidth,innerHeight)}
resize()
window.onresize=resize
window.draw = function draw(first=0,time=3,blend=0){
  stage.render({first,last:(first+1)%3,time,blend,drift:[0,0],cursor:[0,0],
    strength:0,motion:1,energy:.15,reveal:0,stamp:0})
}
window.draw()
