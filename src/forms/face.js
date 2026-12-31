import { cloud, clamp, ease } from '../math.js'

const {sin,cos,sqrt,exp,abs,pow,PI} = Math
const bell = u => exp(-u*u)

// Meridians of the sculpture from chin to crown. Each station specifies
// height, profile, depth at the bridge of the nose, and half breadth.
const latitudes = [
 [-.574, .296,    0, .015], [-.563,.373,   0, .093], [-.539,.421,0,.147],
 [-.50, .448,     0, .198], [-.463, .449,  0, .227], [-.426,.435,0,.267],
 [-.406, .437,    0, .276], [-.379, .481,.012,.297], [-.353,.490,.022,.313],
 [-.337, .488, .017, .326], [-.329, .478,.014,.332], [-.318,.495,.020,.337],
 [-.305, .504, .028, .344], [-.283, .494,.023,.350], [-.250,.475,.009,.363],
 [-.211, .471,    0, .377], [-.188, .478,.011,.384], [-.176,.50,.034,.389],
 [-.160, .555, .085, .397], [-.145, .585, .114,.402], [-.121,.599,.126,.407],
 [-.099, .595, .123, .413], [-.053, .568, .102,.425], [.014,.535,.087,.433],
 [.093,  .504, .070, .442], [.151, .498, .04,.45], [.238,.507,.017,.463],
 [.324,  .503, .009, .475], [.409, .478, 0, .474], [.515,.426,0,.45],
 [.602,  .351,    0, .414], [.708, .205, 0, .302], [.765,.048,0,.176], [.79,-.12,0,.012]
]

function section(y,a) {
  let i=0
  while(i < latitudes.length-2 && y>latitudes[i+1][0]) i++
  const A = latitudes[Math.max(0,i-1)], B = latitudes[i],
    C = latitudes[i+1], D = latitudes[Math.min(i+2,latitudes.length-1)]
  const h = C[0]-B[0], t = clamp((y-B[0])/h)
  for (let k=1;k<4;k++) {
    const d1=(C[k]-A[k])/(C[0]-A[0]), d2=(D[k]-B[k])/(D[0]-B[0])
    a[k] = B[k]+(C[k]-B[k])*ease(t)+h*t*(1-t)*((1-t)*d1-t*d2)
  }
}

function eye(z){
  const k = (z-.208)/.132
  return .047+.025*k*k+.007*k
}

function surface(a,y,z) {
  const u=abs(z), k=clamp(u/a[3]), eyeY=eye(u)
  let x = a[1] - a[2]*(1-bell(u/(.060+.026*bell((y+.14)/.08))))
  x -= (.47 - .095*bell((y+.47)/.15))*(1-sqrt(1-k*k))
  x += .042*bell((y+.136)/.041)*bell((u-.092)/.036)
  x += .044*bell((y+.096)/.118)*bell((u-.254)/.138)
  x -= .068*bell((y-.092)/.077)*bell((u-.223)/.148)
  x += .048*bell((y-eyeY-.032)/.046)*bell((u-.224)/.089)
  x -= .013*bell((y-eyeY)/.007)*bell((u-.230)/.101)
  x += .022*bell((y-.191)/.06)*bell((u-.218)/.14)
  x -= .034*bell((y+.309)/.055)*bell((u-.134)/.052)
  return x
}

export function face(count, random) {
  const data = cloud(count), a = [0,0,0,0], b = [0,0,0,0]
  const jitter = () => random()+random()+random()-1.5
  let i=0
  function set(x,y,z,l,w,r) {
    // Incline the chin into the light.
    data.position[3*i] = .035+.977*x-.214*y
    data.position[3*i+1] = .038+.214*x+.977*y
    data.position[3*i+2] = z
    data.light[i] = Math.max(.007,l)*(.53+random()*.93)
    data.warmth[i] = clamp(w)
    data.accent[i++] = r
  }

  while(i < count*.465) {
    const y = -.574+1.364*random()
    section(y,a)
    const v = random()
    const z = v < .055 ? jitter()*.008 : sin(random()*1.59-.12)*a[3]
    const u=abs(z), x = surface(a,y,z)
    if(x < -.16+pow(y-.24,2)*.23+jitter()*.06 || y<-.57+.51*(.31-x)) continue
    section(y+.001,b)
    const dx = (surface(b,y+.001,z)-x)*1000
    const dz = (surface(a,y,z+.001)-x)*1000
    const N = 1 / sqrt(1+dx*dx+dz*dz)
    const lit=clamp((.74-dx*.64-dz*.065)*N)
    const rim = bell(u/.057)
    const socket = bell((u-.223)/.128)
    const lip = bell((y+.317)/.052)*bell(u/.136)
    const eyelid = eye(u)
    let l = .016+.42*pow(lit,2.5)+.18*rim
    l *= .1+.9*ease((x+.14)/.43)
    l *= 1-.85*socket*bell((y-.119)/.052)
    l *= 1-.98*bell((y-eyelid)/.015)*socket
    l *= 1-.97*bell((y+.327-.012*bell(u/.036)+.015*bell((u-.09)/.034))/.009)*bell(u/.12)
    l *= 1-.94*bell((y+.153)/.013)*bell((u-.064)/.035)
    const w = .11+.39*lit+.17*rim+.32*lip+.032*jitter()
    set(x+jitter()*.003,y,z,l,w,.5+rim*.5)
  }
  // Eyelids, brows, lashes and the warm edge of the mouth.
  while(i < count*.491) {
    const t = random(), kind=random()
    let z=.094+.24*t, y=eye(z), l=.22, w=.72, dx=0
    if(kind<.31) {
      y+=.005+jitter()*.006 + .022*t**5
      dx=.013
      l=.43
    } else if(kind<.5) {
      z=.102+.239*t
      const s=random()
      y=eye(z)+.003+.021*t**6-s*.024+.030*s*s*t+jitter()*.002
      dx=.01+s*.034
      z+=s*t*.038
      l=.25*(1-s)
    } else if(kind<.84) {
      z=.082+.3*t
      y=.172+.039*sin(PI*t)-.025*t+.024*jitter()*(1-t)
      w=.38+.29*t
      l=.13*(1-t*.7)
    } else {
      z=.145*t
      y= -.33+.01*bell(z/.032)+.017*t*t+jitter()*.004
      l=.2*(1-t)
      w=.92
    }
    section(y,a)
    set(surface(a,y,z)+dx,y,z,l,w,1)
  }
  while(i < count*.584) {
    const t=random(), angle=1.9*random()-.06
    const y=-.193-t*.923, x=-.19+(.35+.15*t+.36*t**7)*cos(angle)
    const z=(.31+.33*t**6)*sin(angle)
    const cord=bell((angle-1.21+.44*t)/.065)
    const l=(.08+.36*cord+.2*cos(angle)**4)*ease((t-.15)*3.6)*(1-ease((t-.62)/.4))
    if(y>-.53 && x>.16) continue
    set(x+jitter()*.012,y,z,l,.19+.26*cos(angle)**3+.2*cord,.36)
  }
  // Long filaments in families. Adjacent hairs share a stream, then part.
  while (i<count) {
    const group=random(), n=group<.36 ? 38:14
    const h=random(), s=random(), wind=random(), g=jitter(), wave=random()*PI*2
    const fine = random()<.14
    const fire = random()<.14
    const side = group<.36
    const strand=1.3+random()*1.23
    const curl=jitter()*.38
    for(let j=0;j<n && i<count;j++) {
      const f=jitter()*.024, depth=jitter()*.033
      const length= 64+Math.floor(random()*124)
      for(let k=0;k<length && i<count;k++) {
        const t=(k+random())/length, q=t*t*(3-2*t)
        const d = .26+.76*h
        let x,y,z
        if(side) {
          x=.20-.82*t-.62*t*t+.055*g + .095*sin(6*t+h*3)
          y=.18+.31*h-d*t+.14*sin(t*7+g)+.11*sin(4*t+h)
          z=.32+.084*s+.08*sin(4*t+h*3)
        } else {
          x= .32-1.79*t-.16*h+.17*t*sin(7*t+wave)*wind
          y= .46+.24*h+.26*sin(4*t+.016)-.84*t-(.79*t-.4)*t*s+
            .341*t*sin(t*7+wave)*wind+.11*g
          z= (.29-.42*h)*s+.17*sin(5*t+wave)*wind
        }
        const wisp=.009*sin(16*t+wave+f*22)+f
        y+=wisp+curl*q+.10*t*sin(10*t+wave+f*8)
        x+=f+.025*sin(8*t+wave)+curl*q*.28-(strand-1.6)*q*.46
        z+=depth+q*g*.35
        let l=(fine?.84:.205)*(.28+.72*sin(6*t+wave)**2)*
              ease(t*6)*(1-ease((t-.7)/.31))*(.43+.57*random())
        if (side) l*=.5
        let w=fire ? .74+.14*sin(wave+5*t) : .06+.28*s+.09*sin(t*6+wave)
        if(!side) w+=.19*h*h
        set(x,y,z,l,w,.05+.23*wind)
      }
    }
  }
  return data
}
