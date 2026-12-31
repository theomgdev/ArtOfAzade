import { clamp } from './math.js'

// The path is sampled at equal distances. No timestamps, pressure or screen
// coordinates are needed to send a drawing to another screen.
export const samples = 144
export function resample(path) {
  const distances = [0]
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i], [u,v]=path[i-1]
    distances.push(distances[i-1]+Math.hypot(x-u,y-v))
  }
  const length=distances.at(-1)
  if(length<.022) return null
  let j=1
  return Array.from({length:samples},(_,i)=>{
    const s=length*i/(samples-1)
    while(j<path.length-1 && s>distances[j]) j++
    const u=(s-distances[j-1])/(distances[j]-distances[j-1] || 1)
    return path[j].map((x,k)=>path[j-1][k]*(1-u)+x*u)
  })
}

export function normalize(path) {
  const xs=path.map(p=>p[0]), ys=path.map(p=>p[1])
  const a=Math.min(...xs), b=Math.max(...xs), c=Math.min(...ys), d=Math.max(...ys)
  const span=Math.max(b-a,d-c)
  if(!span) return null
  return path.map(([x,y])=>[(2*x-a-b)/span,(2*y-c-d)/span])
}

export function encode(path) {
  if(!path) return ''
  const bytes=Uint8Array.from(path.flat(),n=>Math.round(255*clamp(.5+.5*n)))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_')
}

// A first gift. It takes exactly the same path through the work as a drawing.
export function heart() {
  const path=Array.from({length:161},(_,i)=>{
    const t=i*Math.PI/80, {sin,cos}=Math
    return [16*sin(t)**3,13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)]
  })
  return normalize(resample(path))
}

export function decode(text) {
  if(text==='kalp') return heart()
  if(!text || text.length!==samples*8/3 || /[^A-Za-z0-9_-]/.test(text)) return null
  const raw=atob(text.replaceAll('-','+').replaceAll('_','/'))
  const n=i=>raw.charCodeAt(i)/127.5-1
  return normalize(Array.from({length:samples},(_,i)=>[n(2*i),n(2*i+1)]))
}

export function paint(path, original, aspect=1) {
  const data=new Float32Array(samples*4)
  if(!path) return data
  for(let i=0;i<samples;i++){
    const [x,y]=path[i]
    const [u,v]=original?.[i] || [x*.68*Math.min(aspect,1),y*.68*Math.min(aspect,1)]
    data.set([x,y,u/aspect,v],4*i)
  }
  return data
}
