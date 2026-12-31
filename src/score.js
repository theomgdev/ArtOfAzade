import { clamp, ease } from './math.js'
import soundtrack from './sound/yad.mp3'

export const starts=[0,22,44,68]
export function score(seconds){
  const now=seconds%68
  const first=now<22?0:now<44?1:2
  const end=starts[first+1]
  const blend=clamp((now-end+10)/10)
  const reveal=ease((blend-.18)/.23)*ease((.82-blend)/.23)
  return {first,last:(first+1)%3,blend,reveal,progress:(now-starts[first])/(end-starts[first])}
}

// Decoding starts with a user gesture. The analyser gives the field the
// actual envelope of the strings, even when the listener changes chapters.
export function orchestra(){
  let context, analyser, source, filter, data, envelope=0, offset=0
  let decoded, running=false
  async function start(seconds){
    if(!context){
      context=new AudioContext()
      filter=context.createGain()
      analyser=context.createAnalyser()
      analyser.fftSize=1024
      data=new Uint8Array(analyser.frequencyBinCount)
      filter.connect(analyser).connect(context.destination)
      decoded=fetch(soundtrack).then(r=>r.arrayBuffer()).then(v=>context.decodeAudioData(v))
    }
    const now=context.currentTime
    running=true
    await context.resume()
    const buffer=await decoded
    if(!running) return
    if(source) source.stop()
    source=context.createBufferSource()
    source.buffer=buffer
    source.connect(filter)
    source.loop=true
    offset=seconds-now
    filter.gain.cancelScheduledValues(0)
    filter.gain.setValueAtTime(0,context.currentTime)
    filter.gain.linearRampToValueAtTime(.76,context.currentTime+.55)
    source.start(0,(context.currentTime+offset)%68)
  }
  function stop(){
    if(source){
      const now=context.currentTime
      filter.gain.cancelScheduledValues(now)
      filter.gain.setTargetAtTime(0,now,.035)
      source.stop(now+.24)
      source=null
    }
    running=false
  }
  function energy(){
    if(!source) return 0
    analyser.getByteFrequencyData(data)
    let sum=0
    for(let i=0;i<18;i++) sum+=data[i]
    envelope= .83*envelope+.17*clamp((sum/18-38)/110)
    return envelope
  }
  function clock(){return source && context.state==='running' ? context.currentTime+offset : null}
  return { start,stop,energy,clock }
}
