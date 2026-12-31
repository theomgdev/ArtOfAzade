import { study } from './mind.js'
import { samples, normalize, resample } from '../trace.js'

export function seed(){
  return normalize(resample(Array.from({length:353},(_,i)=>{
    const t=i*Math.PI/176
    return [Math.sin(t*2+.38)*Math.sin(t),Math.cos(t+1.54)*Math.sin(t*3+.51)]
  })))
}

export function pair(a,b){
  const points=new Float32Array(4*samples)
  for(let i=0;i<samples;i++) points.set([a[i][0],a[i][1],b[i][0],b[i][1]],4*i)
  return points
}

// Describe the *learned* gesture. There is deliberately no random seed.
// At the same scale two similar hands leave related patterns.
export function measure(path){
  let length=0, turn=0, area=0, aspect=0, slope=0, drift=0
  let x=0,y=0
  for(let i=1;i<samples;i++){
    const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b
    area+=a*d-b*c
    length+=Math.hypot(u,v)
    if(i>1) turn+=Math.abs(Math.atan2(x*v-y*u,x*u+y*v))
    aspect+=a*a-b*b
    slope+=a*b
    drift+=a+b
    x=u; y=v
  }
  const [x1,y1]=path[0], [x2,y2]=path.at(-1)
  return Float32Array.from([
    .85*(length-5.5),.28*(turn-6),.38*area,.035*aspect,
    1.3*(Math.hypot(x1-x2,y1-y2)-.8), .059*slope,
    1.42*(x1+y2), .029*drift+1.24*(y1-x2)
  ],Math.tanh)
}

function inlay(ink, echo){
  const canvas=document.createElement('canvas')
  const n=canvas.width=canvas.height=384
  const ctx=canvas.getContext('2d')
  ctx.translate(n/2,n/2)
  ctx.scale(n*.329,n*.329)
  ctx.lineCap='round'
  ctx.lineJoin='round'
  ctx.globalCompositeOperation='lighter'
  function draw(line,width,color){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath()
    for(const [x,y] of line) ctx.lineTo(x,y)
    ctx.stroke()
  }
  draw(echo,.047,'#008900')
  draw(ink,.084,'#461800')
  draw(ink,.039,'#ff0000')
  return canvas
}

export function born(line,step=Infinity){
  const mind=study(line)
  mind.step(step)
  return mind
}
export function fabric(mind) {
  const learned=mind.read(), echo=mind.read(.72)
  const code=measure(learned)
  const hue=.5+.45*Math.tanh(-.65*code[0]+.53*code[1]+.83*code[2]-.59*code[4]+.44*code[7])
  const props={shape:code.subarray(0,4),traits:code.subarray(4),hue}
  return {props,memory:pair(learned,echo),seal:inlay(learned,echo)}
}
