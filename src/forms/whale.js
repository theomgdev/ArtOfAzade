import { cloud, clamp as sat } from '../math.js'

// The keel bends up at both ends. The +z flipper is the one closest to us.
// Distances are in stage units, rather than fractions of each limb.
const spine = [
  // x, y, pitch, depth (half), beam (half), angle of the mouth
  [-1.050,  .110, -.71, .048, .056, 2.05],
  [ -.878, -.008, -.51, .073, .049, 2.05],
  [ -.703, -.072, -.20, .103, .064, 2.05],
  [ -.535, -.086,  .00, .134, .088, 2.05],
  [ -.325, -.067,  .13, .180, .142, 2.05],
  [ -.090, -.032,  .15, .239, .206, 2.05],
  [  .157,  .004,  .16, .296, .267, 2.05],
  [  .405,  .049,  .23, .321, .282, 2.05],
  [  .630,  .111,  .30, .297, .264, 1.99],
  [  .840,  .190,  .40, .253, .223, 1.45],
  [ 1.058,  .302,  .47, .193, .181, 1.16],
  [ 1.220,  .404,  .53, .129, .139, 1.25],
  [ 1.320,  .479,  .54, .085, .093, 1.52],
  [ 1.379,  .522,  .67, .044, .055, 1.59],
  [ 1.402,  .539,  .67,    0,    0, 1.64],
]

// Leading and trailing edges of the two great wings, then their camber.
const flipper = [
  [.514,-.019,.213, .291,-.055,.227,.021],
  [.481,-.091,.291, .257,-.129,.295,.039],
  [.383,-.194,.353, .163,-.182,.347,.051],
  [.264,-.311,.433, .083,-.260,.372,.042],
  [.137,-.423,.472,-.020,-.351,.390,.038],
  [.008,-.531,.498,-.128,-.434,.432,.036],
  [-.162,-.636,.511,-.242,-.527,.473,.022],
  [-.304,-.714,.526,-.363,-.633,.496,.014],
  [-.423,-.766,.525,-.447,-.724,.510,.008],
  [-.506,-.784,.503,-.506,-.784,.503,0],
]
const farFlipper = [
  [.554,-.031,-.194, .314,-.092,-.192,.021],
  [.555,-.192,-.325, .357,-.239,-.323,.041],
  [.544,-.332,-.406, .386,-.348,-.402,.038],
  [.479,-.486,-.466, .347,-.479,-.461,.027],
  [.372,-.638,-.543, .284,-.594,-.540,.018],
  [.275,-.731,-.565, .226,-.688,-.556,.012],
  [.159,-.795,-.542, .159,-.795,-.542,0],
]
const dorsal = [
  [-.202,.125,0, -.572,.030,0,.035],
  [-.304,.131,0, -.514,.049,0,.026],
  [-.358,.151,0, -.479,.066,0,.016],
  [-.401,.184,0, -.463,.112,0,.009],
  [-.469,.202,0, -.489,.170,0,.005],
  [-.509,.202,0, -.509,.202,0,0],
]

const { sin, cos, PI, abs, sqrt, max, min, exp } = Math
const mix = (a,b,t) => a + (b-a)*t
const sq = x => x*x
const bell = x => exp(-x*x)

// Tabulate the varying cross-sections, for many samples per station.
function loft(points) {
  const n = points.length-1
  const rows = []
  for (let k=0; k<=n*512; k++) {
    const i = min(n-1, k>>9)
    const t = k/512-i
    const a=points[max(0,i-1)], b=points[i], c=points[i+1], d=points[min(i+2,n)]
    rows.push(b.map((v,j) => {
      const u = c[j], p = (u-a[j])/2, q = (d[j]-v)/2
      return v + t*(p+t*(3*(u-v)-2*p-q+t*(2*(v-u)+p+q)))
    }))
  }
  return t => rows[Math.floor(t*n*512+.5)]
}

const bodyAt = loft(spine)
const armAt = loft(flipper)
const otherArmAt = loft(farFlipper)
const sailAt = loft(dorsal)

// The flukes are rolled about the spinal axis to open their crescent to us.
function fluke(side) {
  const wing = [
    // span, leading sweep, trailing sweep, camber
    [.000,-.048,.133,.034],
    [.040,-.038,.174,.038],
    [.104,-.021,.187,.041],
    [.201,-.002,.191,.033],
    [.303, .034,.202,.025],
    [.391, .097,.217,.016],
    [.471, .179,.249,.010],
    [.522, .277,.277,0],
  ]
  return loft(wing.map(([span,a,b,h]) => {
    const k = span * side
    const flex = 1.6*span*span
    const edge = sweep => [
      -1.055 + .43*k - .83*sweep - .01*flex,
       .109 + .65*k + .55*sweep + .08*flex,
       .628*k - .32*flex + .14*sweep,
    ]
    return [...edge(a),...edge(b),h]
  }))
}
const nearFluke = fluke(1)
const farFluke = fluke(-1)

export function whale(count,random) {
  const { position, light, warmth, accent } = cloud(count)
  const noise = () => random()+random()-1
  function set(i,x,y,z,g,t,a=0) {
    position[3*i] = x
    position[3*i+1] = y
    position[3*i+2] = z
    light[i] = min(1.6,g)
    warmth[i] = sat(t)
    accent[i] = a
  }

  function skin(i) {
    // Reject a few samples on the narrow parts, keeping the peduncle legible.
    let s = 14*random()
    for (let attempt=0; attempt<5; attempt++) {
      if (random() <= .25+.75*sat(1.4-abs(s-7.25)*.18)) break
      s = 14*random()
    }
    const [cx,cy,pitch,r,w,mouth] = bodyAt(s/14)
    const side = random() < .80 ? 1 : -1
    const back = side < 0
    const kind = random()
    let theta = PI*random()
    let L=.32, gold=0, detail=0
    const chin = 5.15
    const lip = 8.54
    if (kind < .065) {  // two thin matching brushstrokes along the outer contour
      theta = (random() < .53 ? 0 : PI) + noise()*.05
      L=.59
    } else if (s > lip && kind < .245) {
      theta = mouth + (random() < .42 ? -.095 : .082) + noise()*.031
      gold=.32+.13*sq(sin(3*s))
      L=.66+.25*cos(4*s+theta)
      detail=.7
    } else if (s > chin && kind < .46) {
      // Throat pleats flow from chin into belly and disappear beneath the arm.
      const k = Math.floor(random()*22)
      const spread = .52+.48*sat((s-chin)/3.8)
      theta = PI - (PI-mouth-.144)*spread*(k+.2)/22 + noise()*.008
      L=.38+.68*sat((s-chin)/2.1)*(.38+.62*sin(.78*k)**2)
      detail=.42
    } else if (kind < .68) {
      // Tiny, almost parallel lines in the skin, bending around the shoulder.
      const k = Math.floor(random()*57)
      theta = (k+.4)*PI/57 + .058*sin(k*.43+.79*s) + .053*sin(s*1.9+k*.1) + noise()*.008
      L=.24+.16*sq(sin(1.7*k))
    }
    const ct = cos(theta), st = sin(theta)
    const groove = s>lip ? bell((theta-mouth)*15)*sat((s-lip)*5) : 0
    const rough = .0019*noise()
    let dy = (r+rough)*ct
    if (s>9) dy -= .015*bell((s-10.35)*.94)*max(ct,0)
    const x = cx-dy*sin(pitch), y = cy+dy*cos(pitch)
    let z = (w+rough)*st
    z *= 1 - .063*groove
    const dorsalRim = max(ct,0)**10
    const belly = sat((-ct+.26)*1.3)*sat((s-chin)*.76)
    const veins = .5+.5*cos(7*theta+.6*s+1.22*sin(2.2*s-2*theta))
    // Refracted light in the shallow water above the whale.
    const caustic = max(0,cos(10*s+4*sin(4*theta+cos(s*2.7))) *
      sin(31*theta-2.7*s+sin(s*7)))**4
    L *= 1.03-.36*st+.41*dorsalRim + .11*veins
    L *= 1 - .974*groove

    // Hollow around the eye, a dark seam casting a shadow behind the flipper.
    const socket = sq((x-.756)/.071)+sq((y-.111)/.040)
    L *= 1 - .987*exp(-socket)
    const armShadow = sat((.49-x)*13)*sat((x+.094)*14)*sat((.46*x-y-.135)*18)
    L *= 1 - .94*armShadow
    L *= 1 + 2.2*caustic

    const sun = .34+.29*sin(s*1.84)+.37*sq(cos(s*1.66))
    const color = .088 + .10*veins + .165*belly + gold + (.398+.169*sun)*dorsalRim + caustic*.18
    const glint = random() > .986-.25*caustic
    set(i,x,y,z*side, L*(back ? .24 : 1)*(.68+random()*.59)+(glint ? .26 : 0),
      glint ? .62+random()*.16 : color+.035*noise(),detail)
  }

  function membrane(i,at,arm,base,shade) {
    const t = random() < .43 ? random() : 1-sqrt(random())
    const [ax,ay,az,bx,by,bz,h] = at(t)
    const kind = random()
    const ridge = Math.floor(random()*23)
    let v = random()
    if (kind<.19) v=.007+noise()*.008
    else if (kind<.29) v=.996+noise()*.01
    else if (kind<.60) v=(ridge+.4+noise()*.17)/23
    const arch = sqrt(max(0,4*v*(1-v)))
    const bumps = arm ? (.006+.011*sq(sin(t*7)))*sin(40*t+14*t*t+sin(19*t))**6 : .005*sin(39*t)**6
    const scallop = bumps*(1-v)**5*sat((t-.03)*9)*sat((1-t)*9)
    const x = mix(ax,bx,v)+scallop
    const y = mix(ay,by,v)-scallop*.8+.0012*noise()
    const z = mix(az,bz,v) + h*arch*(random()<.78?1:-1)+.0013*noise()
    const ridgeLight = kind < .29 ? .94 : kind < .60 ? .56 : .32
    const source = sat(.4+.41*sin(t*17+v*3)+.19*cos(t*51-v*2))
    const gilt = !arm && v<.025
    const filigree = t>.65 && (ridge===3 || ridge===6 || ridge===10) && kind<.60 && kind>=.29
    const color = gilt || filigree ? .66+noise()*.026 : base+.15*source+.13*(1-v)**3
    const joint = arm ? .02+.98*sat((t-.055)*3.7) : .38+.62*sat(t*5)
    set(i,x,y,z,joint*shade*ridgeLight*(.50+.6*source)*(.68+.62*random()),color,kind < .29 ? .4 : 0)
  }

  function eye(i) {
    const th = random()*2*PI
    const spark = random()<.022
    const iris = random()<.28
    const r = iris ? .018+noise()*.003 : .026+.047*random()
    const u = spark ? -.005 + noise()*.002 : r*cos(th)
    const v = spark ? .005 + noise()*.002 : r*sin(th)*(iris ? .89 : .45)
    const z = .240+.015*bell(r*39)
    const x = .756+.934*u-.358*v
    const y = .111+.358*u+.934*v
    set(i,x,y,z,spark ? 1.48 : iris ? .93 : .23*random()+.07,iris||spark ? .79 : .48,1)
  }

  function tubercle(i) {
    const row = random()
    const k = Math.floor(random()*11)
    const s = 9.15 + k*.398 + noise()*.083
    const [cx,cy,pitch,r,w,mouth] = bodyAt(s/14)
    const theta = (row<.30 ? .042 : row<.63 ? .716 : mouth+.209)+noise()*.064
    const dy = (r+random()*.012)*cos(theta) - .015*bell((s-10.35)*.94)*max(cos(theta),0)
    const x = cx-dy*sin(pitch)
    const y = cy+dy*cos(pitch)
    const z = (w+.007)*sin(theta)
    set(i,x,y,z,.28+random()*.48,.48+random()*.17,.66)
  }

  // A broken trace of gold, like a constellation carried beneath the skin.
  function gild(i) {
    const fleck = random()<.085
    const line = random()
    const k = Math.floor(14*random())
    const f = random()
    const s = .24+f*8.07
    const [cx,cy,pitch,r,w] = bodyAt(s/14)
    const twist = .25*sin(2.56*s+.37*sin(k))+.16*cos(3.38*s)
    const fan = .18+.82*sq(sin(1.18*s))
    const arc = 1.033+.265*cos(s*.64)+twist
    const theta = arc + (k-5.5)*fan*.05 + noise()*(.009+.43*line**4)
    const dy = r*cos(theta)
    const x = cx-dy*sin(pitch), y = cy+dy*cos(pitch)
    const z = w*sin(theta)+.0028*noise()
    const sparkle = (.11+.89*sq(sin(s*2.28+1.24+k)))*sat((1-f)*6)*sat(f*7)
    const L = fleck ? .83+random()*.63 : (.19+1.13*sq(cos(k*2.7)))*sparkle
    set(i,x,y,z,L,fleck ? .62+noise()*.05 : .43+.36*sq(cos(k*1.05)),.24)
  }

  function exhale(i) {
    const drop = random()<.54
    const k = Math.floor(random()*19)+1
    const rise = drop ? k*.05 : 1-sqrt(random())
    const r = .002+.017*sq(sin(4.873*k))*rise
    const theta = random()*2*PI
    const x = .558-rise*(.069+.245*rise+.21*sq(sin(k*4.17)))+cos(theta)*r+noise()*(drop ? .002 : .103)*rise
    const y = .398+rise*.479+r*sin(theta)
    const z = rise*.127*sin(k*7.67)+r*noise()
    set(i,x,y,z,drop ? .08+.39*sq(sin(theta-.23)) : .95*random(),.33+.34*sq(sin(k*5.18)),.96)
  }

  // Downstream eddies, curling towards the two tips of the flukes.
  function wake(i) {
    const s = random()<.53 ? 1 : -1
    const u = random(), k = Math.floor(random()*21)
    const fan = u*(.012*k+.16*noise()**3)
    const trail = (.17+.39*random())*(1-u)
    const [a,b,c] = (s>0 ? nearFluke : farFluke)(1)
    const x = a-(s>0 ? .653+.103*noise() : .241+.09*noise())*u
    const y = b+(s>0 ? .074*sin(6*u+1.45*u*sin(k))+fan : .112*u-.89*fan+.12*u*sin(6.4*u))
    const z = c+fan
    set(i,x,y,z,trail*(s>0 ? 1 : .53)*(.28+1.6*sq(sin(k*5.12))),.27+.41*sq(sin(k*2.3)),0)
  }

  for(let i=0;i<count;i++){
    const n = random()
    if (n<.126) membrane(i,armAt,true,.22,1.1)
    else if(n<.182) membrane(i,otherArmAt,true,.08,.52)
    else if(n<.244) membrane(i,nearFluke,false,.14,.87)
    else if(n<.296) membrane(i,farFluke,false,.12,.71)
    else if(n<.312) membrane(i,sailAt,false,.15,.78)
    else if(n<.315) eye(i)
    else if(n<.320) tubercle(i)
    else if(n<.365) gild(i)
    else if(n<.375) exhale(i)
    else if(n<.40) wake(i)
    else skin(i)
  }
  return {position,light,warmth,accent}
}

export const whaleMotion = `
vec3 moveWhale(vec3 p, float t, float accent) {
  float x = p.x;
  float cycle = .96*t;
  if (accent>.9 && p.y>.38) {
    float rise = clamp(2.23*(p.y-.398),0.,1.);
    float air = .8+.2*sin(1.46*t-2.3*rise);
    p.xy = mix(vec2(.558,.398),p.xy,air);
    p.x += rise*.086*sin(1.21*t-2.9*rise);
    p.z += rise*.060*cos(.76*t+4.*rise);
  }
  float wave = sin(cycle+2.7*x-abs(p.z)*.61);
  float tail = 1.-smoothstep(-1.26,-.06,x);
  // Each pectoral rotates from its shoulder; the distal tip lags a little.
  float side = sign(p.z);
  float fin = smoothstep(.24,.42,abs(p.z))*smoothstep(.05,.29,-p.y)
              *smoothstep(-.63,-.51,x);
  float pull = .88*cycle+.74*side+.91*p.y;
  float angle = -.105*fin*sin(pull);
  float ca = cos(angle), sa = sin(angle);
  vec3 shoulder = vec3(.405,-.05,.236*side);
  vec3 v = p-shoulder;
  v.xy = mat2(ca,sa,-sa,ca)*v.xy;
  angle = -.143*fin*side*cos(pull);
  ca=cos(angle); sa=sin(angle);
  v.yz = mat2(ca,sa,-sa,ca)*v.yz;
  p = v+shoulder;
  p.y += wave * (.017 + tail*.146) + .027*sin(t*.52);
  p.x += tail*.048*wave;
  p.z += .043*cos(cycle*.64+1.6*x);
  return p;
}
`
