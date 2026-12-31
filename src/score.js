import { clamp, ease } from './math.js'
import { orchestra as play } from './orchestra.js'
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
export const orchestra=()=>play(soundtrack,68)
