import { clamp as unit, cloud } from '../math.js'

const TAU = 2 * Math.PI
const { sin, cos, max, min, sqrt } = Math

// The gesture of an old tree, from the buttress to its last few living boughs.
// Each knot is x, y, z and girth radius. Negative z recedes into the shade.
const bole = [
  [-.06,-.53,.02,.14],[-.075,-.411,.02,.109],[.012,-.25,.04,.084],
  [.01,-.115,.026,.10],[-.049,-.012,.008,.084],[.021,.143,.04,.055],
  [.123,.207,.042,.043],[.17,.33,.066,.029],[.14,.426,.09,.021],
  [.089,.509,.096,.012],[.13,.615,.085,.004]
]

const arms = [
  [[.013,-.25,.07,.056],[.105,-.117,.112,.061],[.268,-.069,.155,.046],[.381,.001,.184,.037],[.595,.011,.186,.03],[.745,-.026,.22,.021],[.92,.021,.196,.011],[1.012,.032,.22,.008],[1.069,.107,.253,.004],[1.138,.154,.29,.001]],
  [[.38,0,.17,.03],[.464,.126,.19,.024],[.579,.167,.221,.021],[.664,.148,.234,.015],[.779,.208,.225,.003]],
  [[-.03,.003,-.01,.055],[.123,.094,-.07,.045],[.318,.118,-.121,.038],[.442,.214,-.13,.027],[.541,.241,-.162,.025],[.725,.242,-.21,.022],[.866,.28,-.218,.013],[.971,.342,-.17,.002]],
  [[.125,.201,.045,.03],[.234,.286,-.065,.03],[.341,.391,-.085,.023],[.531,.437,-.09,.016],[.598,.496,-.093,.008],[.684,.529,-.107,.003]],
  [[.01,-.132,-.027,.039],[.148,-.068,-.15,.032],[.275,.042,-.26,.022],[.275,.192,-.33,.011],[.371,.264,-.407,.004]],
  [[.018,-.169,.026,.074],[-.083,-.115,.021,.073],[-.203,-.113,.016,.059],[-.353,-.069,.046,.044],[-.572,-.082,.068,.037],[-.699,-.058,.112,.024],[-.78,.026,.123,.019],[-.927,.04,.119,.013],[-1.03,.103,.12,.007],[-1.117,.1,.106,.004],[-1.164,.171,.114,.001]],
  [[-.357,-.075,.047,.036],[-.432,.041,.079,.029],[-.503,.117,.162,.023],[-.516,.195,.211,.018],[-.656,.232,.278,.009],[-.711,.271,.28,.003]],
  [[-.041,-.011,-.014,.047],[-.181,.024,-.081,.042],[-.268,.128,-.16,.03],[-.476,.17,-.247,.022],[-.619,.255,-.307,.015],[-.796,.286,-.302,.008],[-.916,.346,-.282,.003]],
  [[-.019,.056,.028,.045],[-.102,.181,.051,.039],[-.252,.251,.052,.03],[-.414,.243,.096,.021],[-.47,.361,.127,.015],[-.536,.403,.106,.009],[-.574,.488,.085,.003]],
  [[-.102,.182,.04,.028],[-.166,.299,-.029,.021],[-.155,.413,-.074,.018],[-.255,.467,-.116,.011],[-.312,.595,-.104,.003]],
  [[.164,.348,.066,.021],[.236,.462,.105,.014],[.364,.459,.192,.009],[.423,.525,.221,.003]],
  [[.129,.213,.047,.028],[.183,.259,.204,.02],[.067,.311,.33,.016],[.03,.385,.38,.012],[-.083,.414,.39,.004]],
  [[-.15,-.117,.011,.033],[-.261,-.081,-.108,.024],[-.343,.062,-.179,.014],[-.309,.174,-.252,.004]]
]

function spline(a, b, c, d, t) {
  return b + .5*t*((c-a) + t*((2*a-5*b+4*c-d) + t*(3*(b-c)+d-a)))
}

function normalized(x,y,z) {
  const scale = 1 / (Math.hypot(x,y,z) || 1)
  return {x:x*scale, y:y*scale, z:z*scale}
}

function perpendicular(a,b) {
  return normalized(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x)
}

// Parallel transport lets a strand keep winding through an inflection without
// the sudden 180° flip a frame based on curvature would introduce.
function carve(knots, twist, roughness, random, step = .005) {
  const points = []
  const phase = random() * TAU
  let length = 0
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[max(i-1,0)], b = knots[i], c = knots[i+1], d = knots[min(i+2,knots.length-1)]
    const n = max(1, Math.ceil(Math.hypot(c[0]-b[0], c[1]-b[1], c[2]-b[2]) / step))
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j/n
      const k = b.map((v, m) => spline(a[m], v, c[m], d[m], t))
      const u = (i+t) / (knots.length-1)
      const wobble = roughness * sin(u * Math.PI)
      const p = {x:k[0] + wobble*sin(39*u+phase), y:k[1] + wobble*sin(31*u+phase), z:k[2] + wobble*cos(22*u+phase)}
      const prev = points.at(-1)?.p
      if (prev) length += Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)
      points.push({p, r: max(.0003, k[3]), length})
    }
  }
  let side = {x:0,y:0,z:1}
  points.forEach((point,i) => {
    const a = points[max(i-1,0)].p, b = points[min(i+1,points.length-1)].p
    const tangent = {x:b.x-a.x,y:b.y-a.y,z:b.z-a.z}
    point.up = perpendicular(tangent,side)
    point.side = side = perpendicular(point.up,tangent)
    point.u = point.length / length
  })
  return {points, length, twist, phase, weight: length*sqrt(knots[0][3])}
}

function distribute(count, group, emit) {
  const scale = count / group.reduce((sum,item) => sum + item.weight, 0)
  let sent = 0, end = 0
  for (const item of group) {
    end += scale * item.weight
    emit(item, Math.round(end)-sent)
    sent = Math.round(end)
  }
}

export function tree(count, random) {
  const {position, light, warmth, accent} = cloud(count)
  let n = 0
  const put = (x,y,z,l,w,a=0) => {
    position[3*n] = x - .23*Math.sign(x)*max(0,Math.abs(x)-.68)
    position[3*n+1] = y > .44 ? .44 + (y-.44)*.83 : y
    position[3*n+2] = z
    const seedDistance = (x+.016)**2 + (y-.26)**2
    const clearing = a===1 ? 1 : unit((seedDistance-.0041)*105)
    light[n] = l*(.035+.965*clearing)
    warmth[n] = unit(w)
    accent[n++] = a
  }
  const jitter = () => random() * 2 - 1
  const trunk = carve(bole,4.8,.003,random)
  const limbs = arms.map(arm => carve(arm,1.5+jitter(),.011,random))
  const roots = [], twigs = [], buds = [], pendants = []

  // Radial, exposed roots. The distant ones dissolve into blue.
  for (let i = 0; i < 16; i++) {
    const a = TAU*(i+.28*jitter())/16
    const span = .53 + .31*random() + .17*cos(2*a)
    const drop = .17 + .135*jitter()
    const path = []
    for (let j = 0; j <= 9; j++) {
      const f = j/9, theta = a + .33*sin(7*f + i) + jitter()*.114
      const r = .052+span*f
      const x = -.055 + cos(theta)*r
      const y = -.363 - .197*(1-Math.exp(-6*f)) - drop*f*f + (.017+.044*f)*jitter()
      const z = .023 + .57*r*sin(theta)
      path.push([x,y,z,.063*(1-f)**1.75 + .001])
    }
    roots.push(carve(path,2.5,.011,random))
    for (let j = 2; j <= 6; j++) {
      const [x,y,z,r] = path[j]
      const dx = (cos(a)+.64*jitter())*.16
      roots.push(carve([[x,y,z,r*.52],[x+dx*.7,y-.055,z+.05*jitter(),r*.27],
        [x+dx,y-.085+ .032*jitter(),z+.076*jitter(),r*.13],
        [x+1.36*dx,y-.125-.071*random(),z+.071*jitter(),.0005]],1,.005,random))
    }
  }

  function fork(p, azimuth, reach, height, order) {
    const dx = cos(azimuth)*reach, dz = sin(azimuth)*reach*.83
    const r = .0021 + order*.0027
    const q = {x:p.x+dx, y:p.y+height, z:p.z+dz}
    const path = [
      [p.x,p.y,p.z,r],
      [p.x+dx*.42+jitter()*reach*.19,p.y+height*(.41+jitter()*.3),p.z+dz*.44,r*.69],
      [p.x+dx*.93,p.y+height*.69,p.z+dz*.79,r*.43],
      [q.x,q.y,q.z,r*.19]
    ]
    // Keep only control points here. Each tiny branch gets a few dozen motes,
    // so it can use a coarse frame and release it before carving the next one.
    twigs.push({path, weight:Math.hypot(dx,dz,height)*sqrt(r)})
    if (order > 0) {
      for (let k = -1; k <= 1; k++) {
        const [x,y,z] = path[k<0 ? 1 : 2]
        const start = k ? {x,y,z} : q
        fork(start, azimuth + k*(1+.73*random()) + .4*jitter(), reach*(.45+.43*random()), (.025+.057*random())*order, order-1)
      }
    } else {
      buds.push({p:q, weight:.24+random(), size:.033+.044*random(), hue:.077*jitter(), angle:.32*jitter()})
    }
  }
  for (const branch of [trunk,...limbs]) {
    const shoots = Math.round(branch.length*13)
    for (let j = 0; j < shoots; j++) {
      const t = branch===trunk ? .72 : .46
      const p = branch.points[Math.floor((t+(1-t)*j/(shoots-1))*(branch.points.length-1))].p
      const azimuth = 2.4*j + 1.6*jitter()
      fork(p,azimuth,.052+.116*random(),.068+.112*random(),2)
      if (p.y < .16 && Math.abs(p.x)>.5) fork(p,azimuth,.07+.14*random(),.021*random(),1)
      if (p.y < .124 && Math.abs(p.x)>.35) pendants.push({p, weight:.76+.48*sin(p.x*22+p.z)})
    }
  }

  function bark({points,twist,phase}, amount, root=false) {
    const strands = max(2,Math.round(sqrt(amount*.17)))
    for (let s = 0; s < strands; s++) {
      const size = Math.floor((s+1)*amount/strands)-Math.floor(s*amount/strands)
      const theta = (s+jitter()*.33)*TAU/strands + phase
      const relief = .89 + .12*jitter() + .11*cos(7*theta)
      const thread = random() < .15
      const value = thread ? 1.32 : .37 + random()*.59
      for (let j = 0; j < size; j++) {
        const k = (j+random())*(points.length-1)/size
        const {p,r,side,up,u} = points[Math.floor(k)]
        const axis = points[Math.floor(k)+1].p
        const t = k%1
        const angle = theta + twist*u + .19*sin(8*u+phase) + .088*sin(22*u+theta*6) + .062*jitter()
        const a = cos(angle), b = sin(angle)
        const d = r*(relief+.067*sin(25*u+theta*7) + (thread ? .014 : .077)*jitter())
        const x = p.x+(axis.x-p.x)*t + d*(side.x*a+up.x*b)
        const y = p.y+(axis.y-p.y)*t + d*(side.y*a+up.y*b)
        const facing = side.z*a+up.z*b
        const z = p.z+(axis.z-p.z)*t + d*facing
        const lit = unit(.35+.42*facing+.24*b+z*.57)
        const gold = thread || lit>.52
        const w = gold ? .625+.094*(1-lit) : .12+lit*.376
        const taper = (.35+.79*unit((1-u)*2)) * (.58+.42*unit(u*6))
        const brightness = (.145+.62*lit)*value*(.79+random()*.49)*taper
        put(x,y,z,root ? brightness*.84 : brightness, root && !thread ? w*.54 : w, thread ? .7 : .07)
      }
    }
  }
  const trunkCount = Math.round(count*.076), rootCount = Math.round(count*.14)
  bark(trunk,trunkCount)
  distribute(rootCount,roots,(root,total) => bark(root,total,true))
  distribute(Math.round(count*.16),limbs,bark)
  distribute(Math.round(count*.19),twigs,({path},total) => {
    if (total) bark(carve(path,1,.004,random,.018),total)
  })

  // New buds drooping from the boughs make the wind visible in their bells.
  distribute(Math.round(count*.036),pendants,({p,weight},amount) => {
    const phase = TAU * random()
    for (let i = 0; i < amount; i++) {
      const f = random(), x = p.x + .042*jitter()
      const a = phase + Math.round(x*72)*2.1
      const y = p.y - (.084+.11*weight+.075*sin(a))*f
      const z = p.z + .018*cos(a+f*4)
      const dx = .006*jitter() + .023*sin(f*3+a) + .022*f
      const bell = f > .96
      put(x+dx,y,z,bell ? .51 : (.19+.67*random())*(1-f*.6),bell ? .6 : .74+.17*sin(a)+jitter()*.052,.37)
    }
  })

  // One seed is still climbing the trunk, wound from a thread of sun.
  const filament = carve([[-.395,-.671,.117,.001],[-.313,-.571,.094,.005],
    [-.247,-.573,.09,.004],[-.153,-.478,.126,.005],[.032,-.37,.055,.004],
    [.074,-.289,.018,.003],[-.047,-.18,.018,.005],[-.053,-.088,.119,.003],
    [.026,.048,.117,.004],[-.011,.124,.096,.002],[-.016,.246,.087,.001]],3,.002,random)
  const filaments = Math.round(count*.008)
  for (let i = 0; i < filaments; i++) {
    const {p,r,side,up,u} = filament.points[i%filament.points.length]
    const a = u*55 + jitter()
    const d = r*(1.2+jitter()) + max(0,u-.857)*.14
    const dx = d*cos(a), dy = d*sin(a)
    put(p.x+dx*side.x+dy*up.x,p.y+dx*side.y+dy*up.y,p.z+dx*side.z+dy*up.z,.44+.57*random(),.55+.09*random(),.86)
  }
  // Leave the centre of the seed free for the drawing, even in a dense crown.
  const seedCount = Math.round(count*.0027)
  for (let i = 0; i < seedCount; i++) {
    const a = TAU * random(), b = jitter()
    const r = .069 + .004*sin(4*a+b*4) + .014*b*b
    put(-.016+r*cos(a),.26+r*sin(a),.087+.036*b,.29+.48*random(),.55+.13*random(),1)
  }

  distribute(count-n,buds,({p,size,angle,hue}, amount) => {
    const sun = unit(.22+.54*p.y+.84*p.z + .14*sin(p.x*15 + p.y*11))
    for (let i = 0; i < amount; i++) {
      const phi = random()*TAU
      const d = size * sqrt(random()) * (i%11 ? 1 : 1.84)
      const dx = d*cos(phi), dy = d*sin(phi)*.54
      const x = p.x+dx, y=p.y+dy+angle*dx+.012*jitter(), z=p.z+.62*size*jitter()
      const spark = random() < .058
      const w = spark ? .56+.11*random() : .941 - .293*sun + hue + jitter()*.04 - dy*2.59
      put(x,y,z,(.28+.66*sun)*(.32+random()*.69)+(spark ? .67 : 0),w,spark ? .75 : 0)
    }
  })
  return {position, light, warmth, accent}
}

// Accent also identifies a moving part. The seed is 1, the hanging blossoms
// are .37, and foliage is 0 with occasional highlights at .75.
export const treeMotion = /* glsl */ `
vec3 moveTree(vec3 p, float t, float accent) {
  float crown = smoothstep(-0.24, 0.78, p.y);
  float wave = sin(t * 0.89 - p.x * 2.65 + p.z * 1.7);
  float breeze = sin(t * 1.43 - p.x * 6.3 + p.y * 4.7);
  if (accent > .95) {
    p.xy += (p.xy - vec2(-.016,.26)) * .057 * sin(t * 1.74);
    p.y += .006 * breeze;
  } else if (accent > .36 && accent < .38) {
    p.x += .088 * smoothstep(.17, .47, .16-p.y) * wave;
    p.y += .013 * breeze;
  } else if (accent < .01 || abs(accent-.75) < .01) {
    float flutter = sin(t * 3.2 - p.x * 19. + p.z * 27. + p.y * 13.);
    p.y += .008 * flutter;
    p.x += .011 * breeze + .013 * flutter;
  }
  p.x += crown * (0.027 * wave + 0.022 * sin(t * 0.52));
  p.y += crown * (0.014 * breeze + 0.012 * wave);
  p.z += crown * 0.032 * breeze;
  p.x += smoothstep(0.42, 0.97, -p.y) * 0.025 * sin(t * 0.64 + p.x * 4.1);
  return p;
}
`
