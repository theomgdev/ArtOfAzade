import { clamp, ease } from '../math.js'
import { samples } from '../trace.js'

const width=51, budget=72
const {sin, cos, PI}=Math
const detune=Float64Array.from({length:width},(_,j)=>.65+.36*cos(j*8.4))
const inPhase=Float64Array.from({length:width},(_,j)=>.44*cos(j))
const quadrature=Float64Array.from({length:width},(_,j)=>.44*sin(j))

// A fresh 1 → 51 → 2 MLP for each drawing. Its only input is distance along
// the stroke, centred on zero. All 206 parameters learn from this one gesture.
export function study(line) {
  const tx=new Float64Array(samples), ty=new Float64Array(samples)
  const x=new Float64Array(samples), y=new Float64Array(samples)
  const waves=new Float64Array(width*samples)
  const slopes=new Float64Array(width*samples)
  const frequency=new Float64Array(width), phase=new Float64Array(width)
  const a=new Float64Array(width), b=new Float64Array(width)
  let bx=0, by=0, steps=0, error=0

  for(let i=0;i<samples;i++){
    tx[i]=line[i][0]
    ty[i]=line[i][1]
  }
  // Slightly detuned cosine modes work for open and closed lines alike.
  // Output weights start at zero, so every drawing grows out of a point.
  for(let j=0;j<width;j++){
    frequency[j]=PI*(j+1)+.18*sin(11.3*j+1)
    phase[j]=PI*(j+2)/2+.13*cos(.831*j+.3)
  }

  function forward(){
    x.fill(bx)
    y.fill(by)
    for(let j=0;j<width;j++){
      // Evaluate sin(w*t+p) and its derivative on a uniform grid by rotating
      // one phasor. The inner loop needs no objects or transcendental calls.
      const delta=frequency[j]/samples
      const start=phase[j]+.5*(delta-frequency[j])
      const c=cos(delta), s=sin(delta)
      let v=sin(start), d=cos(start)
      for(let i=0,k=j*samples;i<samples;i++,k++){
        waves[k]=v
        slopes[k]=d
        x[i]+=v*a[j]
        y[i]+=v*b[j]
        const next=c*v+s*d
        d=c*d-s*v
        v=next
      }
    }
    let sum=0
    for(let i=0;i<samples;i++) sum+=(x[i]-tx[i])**2+(y[i]-ty[i])**2
    error=Math.sqrt(sum/(2*samples))
  }
  forward()

  function step(n=1){
    const end=Math.min(budget,steps+Math.floor(n))
    while(steps<end){
      steps++
      const rate=.26+.54*ease(steps/25)
      let gx=0,gy=0
      for(let i=0;i<samples;i++){
        gx+=x[i]-tx[i]
        gy+=y[i]-ty[i]
      }
      bx-=gx*.5*rate/samples
      by-=gy*.5*rate/samples

      // Full-batch backpropagation. Learn broad gestures first and let the
      // higher frequencies pick up the corners and tremors of the pen later.
      for(let j=0;j<width;j++){
        const lr=rate*ease((steps+5-.84*j)/8)/samples
        if(!lr) break
        let ga=0,gb=0,gw=0,gp=0
        for(let i=0,k=j*samples;i<samples;i++,k++){
          const dx=x[i]-tx[i],dy=y[i]-ty[i]
          ga+=dx*waves[k]
          gb+=dy*waves[k]
          const g=(dx*a[j]+dy*b[j])*slopes[k]
          gp+=g
          gw+=g*((i+.5)/samples-.5)
        }
        a[j]-=lr*ga
        b[j]-=lr*gb
        frequency[j]-=lr*gw*4
        phase[j]-=lr*gp
      }
      forward()
    }
  }

  function read(variation=0) {
    const q=clamp(variation)
    if(!q) return Array.from(x,(u,i)=>[u,y[i]])

    // Let the network hear its own answer. Feed its prediction back into
    // the phases of its hidden neurons. Each one now draws a second harmonic
    // perpendicular to its learned direction, even for a horizontal stroke.
    const out=[]
    for(let i=0;i<samples;i++){
      const theta=2*PI*i/(samples-1)
      const u=x[i]-bx,v=y[i]-by
      const phi=sin(theta*2+q*PI*.86+.36*u)+.48*cos(theta*3-q*PI*.5+.36*v)
      const alpha=q*.77*phi
      const s=sin(alpha),c=cos(alpha)
      const sw=sin(theta+PI*q),cw=cos(theta+PI*q)
      let px=0,py=0
      for(let j=0,k=i;j<width;j++,k+=samples){
        const shift=q*(phi*detune[j]+sw*inPhase[j]+cw*quadrature[j])
        const h=waves[k]*cos(shift)+slopes[k]*sin(shift)
        const g=2*h*h-1
        const damp=1/(1+q*j*j/92)
        px+=(a[j]*h-q*.55*b[j]*g)*damp
        py+=(b[j]*h+q*.55*a[j]*g)*damp
      }
      out.push([bx+c*px-s*py,by+c*py+s*px])
    }

    // If the prediction rejoins itself, let the seam follow it into the dream.
    const gap=Math.hypot(x[0]-x.at(-1), y[0]-y.at(-1))
    const close=1-ease(gap/.3)
    const dx=out.at(-1)[0]-out[0][0]-x.at(-1)+x[0]
    const dy=out.at(-1)[1]-out[0][1]-y.at(-1)+y[0]
    let span=1
    for(let i=0;i<samples;i++) {
      const d=close*(ease(i/(samples-1))-.5)
      out[i][0]-=d*dx
      out[i][1]-=d*dy
      span=Math.max(span,Math.abs(out[i][0]),Math.abs(out[i][1]))
    }
    const divisor=1+(span-1)*ease(q*5)
    for(const point of out){
      point[0]/=divisor
      point[1]/=divisor
    }
    return out
  }

  // Prefix sums give an exact view of what each neuron contributes. The
  // first two channels are the drawing with just the first j+1 neurons.
  function layers(){
    const out=new Float32Array(width*samples*4)
    for(let i=0;i<samples;i++){
      let u=bx,v=by
      for(let j=0,k=i;j<width;j++,k+=samples){
        u+=waves[k]*a[j]
        v+=waves[k]*b[j]
        out[4*k]=u
        out[4*k+1]=v
        out[4*k+2]=waves[k]
        out[4*k+3]=Math.hypot(a[j],b[j])
      }
    }
    return out
  }

  return { step, read, layers, width, budget, get steps(){return steps}, get error(){return error} }
}
