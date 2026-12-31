import { decode, encode, normalize } from '../trace.js'
import { ease } from '../math.js'
import { pair, born, fabric, seed } from './hand.js'

// In a duet the first line remains the left wing. The visitor answers
// on the right. The URL carries only line samples, never model weights.
export function lines(code) {
  if(code==='ikimiz') return [decode('kalp'),seed()]
  if(!code || code.length>769) return []
  const all=code.split('.').map(decode)
  if(all.length>2 || all.some(x=>!x)) return []
  return all
}
export function token(list){
  return list.map(encode).join('.')
}
export function answer(list,raw){
  const line=decode(encode(normalize(raw)))
  if(!line) return list
  return list.length ? [list[0],line] : [line]
}

const fit=p=>p.map(([x,y])=>[x*.61,y*.61])
function mix(a,b,t){return a.map(([x,y],i)=>[x+(b[i][0]-x)*t,y+(b[i][1]-y)*t])}
export function ritual(stage,material=fabric){
  let active=null, current
  function install(list,learned=null){
    const right=learned||born(list.at(-1)||seed())
    current=right
    const data=material(right)
    stage.setWing(0,list.length===2?material(born(list[0])):data)
    stage.setWing(1,data)
    stage.setLayers(right.layers(),right.width)
  }
  function set(list){
    active=null
    install(list)
  }
  function awaken(list,source=null){
    const target=list.at(-1)||seed()
    active={list,source:source||fit(target),target:fit(target),mind:born(target,0),ready:false}
  }
  function live(source){
    return {light:.14,open:1,trail:{points:pair(source,source),answer:0,scatter:0,fade:1}}
  }
  function progress(age){
    if(!active) return {light:1,open:1}
    const {mind,list,source,target}=active
    const step=Math.min(1,Math.max(0,(age-.25)/1.96))
    const goal=Math.floor(10*step+62*step**4)
    if(goal>mind.steps) mind.step(goal-mind.steps)
    if(!active.ready && mind.steps===mind.budget){
      active.ready=true
      install(list,mind)
    }
    // The pen traces the drawing in amber while the cold thread learns
    // the same coordinates, then finds a second gesture of its own.
    const sketch=mix(source,target,ease(age/.67))
    const dream=ease((age-2.12)/1.02)
    const neural=fit(mind.read(.72*dream))
    const light=.14*(1-ease(age/.71)) + ease((age-2.78)/1.04)
    const open=ease((age-2.77)/1.92)
    const fade=1-ease((age-2.99)/.91)
    const trail=fade>0 ? {points:pair(sketch,neural),answer:ease((age-.28)/.6),
      scatter:ease((age-2.68)/1.35),fade} : null
    if(age>4.7) active=null
    return {light,open,trail}
  }
  return {set,live,awaken,progress,get mind(){return current},get busy(){return !!active}}
}
