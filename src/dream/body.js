import { randomStream } from '../math.js'
import { program } from '../program.js'
import vertex from './body.vert?raw'
import fragment from './body.frag?raw'

const { sin, cos, sqrt, PI } = Math
const shell=0, gold=1, glass=2, eye=3, fur=4, wire=5, feather=6, spark=7, heart=8

// The centres of the finer fibres are in body space. Their cross sections
// face the camera so that an antenna stays continuous on a small screen.
function sculpture(){
  const vertices=[], indices=[], random=randomStream(13117)
  const size=()=>vertices.length/9
  function join(a,b){
    indices.push(a,a+1,b,b,a+1,b+1)
  }
  function gem(x,y,z,rx,ry,rz,material,facets=12,tilt=0){
    const start=size(), rings=facets/2+1
    const c=cos(tilt), s=sin(tilt)
    for(let j=0;j<=rings;j++){
      const t=PI*j/rings
      for(let i=0;i<=facets;i++){
        const p=2*PI*i/facets
        const u=sin(t)*sin(p), v=cos(t), w=sin(t)*cos(p)
        vertices.push(x+rx*u*c-ry*v*s,y+ry*v*c+rx*u*s,z+rz*w,
          (u*c-v*s*rx/ry),(v*c*rx/ry+u*s),w*rx/rz,material,0,1)
        if(i<facets && j<rings){
          const a=start+j*(facets+1)+i
          join(a,a+facets+1)
        }
      }
    }
  }
  function strand(material,n,path){
    let prev=path(0), p=prev
    for(let j=0;j<=n;j++){
      const next=j===n?p:path((j+1)/n)
      const x=next[0]-prev[0], y=next[1]-prev[1], z=next[2]-prev[2]
      const a=size()
      const [px,py,pz,r,strength=1]=p
      vertices.push(px,py,pz,x,y,z,material,-r,strength,
                    px,py,pz,x,y,z,material, r,strength)
      if(j) join(a-2,a)
      prev=p
      p=next
    }
  }

  // Overlapping chitin plates connected by a chain of small opals.
  for(let j=0;j<8;j++){
    const s=j/7, r=.054-.037*s**1.65, y=-.075-.047*j, z=.005-.05*s*s
    gem(0,y,z,r,.046-.018*s,r*.88,shell,20)
    gem(0,y+.001,z+.86*r,.009-.005*s,.015-.008*s,.005,glass,10)
    for(const k of [-1,1]){
      strand(wire,24,t=>[
        k*r*.992*sin(1.57*t),
        y-.021+.025*t+.006*sin(PI*t),
        z+r*.88*cos(t*1.57)+.001,
        .0019-.0009*s,.88
      ])
      strand(wire,12,t=>[
        k*r*(.27+.35*sin(PI*t)),y+.023-.042*t,
        z+r*(.78-.052*sin(PI*t)),.0009,.71
      ])
    }
  }
  gem(0,-.439,-.043,.009,.029,.01,gold)
  gem(0,-.456,-.038,.005,.011,.008,spark)

  // Thorax and the small emerald eyes on either side of the head.
  gem(0,.041,.016,.074,.133,.074,shell,40)
  gem(0,.20,.021,.045,.048,.041,shell,24)
  for(const k of [-1,1]){
    gem(.034*k,.202,.035,.023,.031,.022,gold,16,.24*k)
    gem(.036*k,.202,.038,.023,.029,.022,eye,20,.24*k)
    gem(.032*k,.215,.058,.004,.004,.003,spark,8)
    strand(wire,26,t=>[
      k*(.009+.008*sin(PI*t)+.003*t),.213+.049*t,.057-.037*t*t,
      .0023*(1-.89*t)
    ])
  }
  gem(0,.204,.061,.007,.017,.005,glass)

  // A nested drop sits above the chest. A pair of gilded sweeps open
  // around it and return to the joint between the two rear wings.
  const chest=(x,y)=>.017+.074*sqrt(Math.max(0,1-(x/.074)**2-((y-.041)/.133)**2))
  for(const k of [-1,1]){
    for(let i=0;i<3;i++){
      strand(wire,38,t=>{
        const y=.159-.226*t, a=sin(PI*t)
        const x=k*((.042+.012*i)*a**.64+.01*(1-t)+.007*sin(2*PI*t))
        return [x,y,chest(x,y)+.002,.0004+(.0037-.0012*i)*sqrt(a),1-.14*i]
      })
    }
    for(let i=0;i<2;i++){
      strand(wire,22,t=>{
        const a=sin(PI*t)
        const y=.129-.130*t-.038*i, x=k*(.009+.042*a+.024*t)
        return [x,y,chest(x,y)+.003,.0004+.002*a,.8]
      })
    }
    for(let i=0;i<5;i++){
      const y=.088-i*.025, x=k*(.055+.01*sin(i*.8))
      gem(x,y,chest(x,y)+.002,.004,.006,.004,glass,8)
    }
  }
  gem(0,.066,.085,.033,.064,.014,gold,24)
  gem(0,.066,.09,.029,.058,.021,heart,28)
  gem(0,-.013,.085,.007,.012,.008,spark)
  gem(0,.148,.065,.008,.012,.005,spark)

  // A short, velvety ruff. Its roots follow the ellipsoid. Most hairs
  // catch the light only at their tips.
  for(const k of [-1,1]){
    for(let i=0;i<275;i++){
      const a=random()*1.86-1.10, angle=random()*1.65+.13
      const x=.073*cos(a)*sin(angle)
      const y=.041+.131*sin(a), z=.016+.073*cos(a)*cos(angle)
      const len=.016+.023*random(), sheen=.21+random()*.84
      strand(fur,4,t=>[
        k*(x+len*(.58*t-.24*t*t+sin(a)*.27*t)),y-len*t,
        z+len*(.56*t-.47*t*t),.00096*(1-.96*t),sheen*(.11+.89*t)
      ])
    }
  }

  // Each feeler grows a pair of feathered vanes, then folds into a spiral.
  for(const k of [-1,1]){
    const rachis=t=>[
      .019+.12*t+.12*t*t,
      .226+.43*t-.054*t*t,
      .037+.047*sin(PI*t)
    ]
    strand(wire,54,t=>{
      const [x,y,z]=rachis(t)
      return [k*x,y,z,.0038-.0023*t]
    })
    const [x1,y1,z1]=rachis(1)
    strand(wire,54,t=>{
      const theta=5.8*t-.85, r=.045*(1-.84*t)
      return [k*(x1-.045*cos(.85)+r*cos(theta)),y1+.045*sin(.85)+r*sin(theta),
        z1+.034*t,.00175-.0008*t]
    })
    gem(k*(x1-.028),y1+.027,z1+.035,.007,.009,.007,spark)
    for(let j=0;j<34;j++){
      const root=.10+.863*j/34
      const [x,y,z]=rachis(root), a=sin(PI*j/34)**.76
      for(const side of [-1,1]){
        const w=(.015+.053*a)*(side<0 ? .75 : 1)
        const tint=random()*.4+.6
        strand(feather,7,t=>{
          const rise=.035*t+.029*t*t*a
          return [k*(x+w*side*(1.4*t-.4*t*t)+rise*root*.81),y+rise-.046*root*t*side*a,
            z+.017*sin(PI*t),(.00175-.00165*t)*(.4+.6*a),tint*.82]
        })
      }
    }
  }

  return {vertices:new Float32Array(vertices), indices:new Uint16Array(indices)}
}

export function makeBody(gl){
  const enamel=program(gl,vertex,fragment)
  const {vertices,indices}=sculpture()
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  for(const [target,data] of [[gl.ARRAY_BUFFER,vertices],[gl.ELEMENT_ARRAY_BUFFER,indices]]){
    gl.bindBuffer(target,gl.createBuffer())
    gl.bufferData(target,data,gl.STATIC_DRAW)
  }
  for(let i=0;i<3;i++){
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)
    gl.enableVertexAttribArray(i)
  }
  gl.bindVertexArray(null)
  const count=indices.length
  return function drawBody({matrix,time,open=1,energy=0,hue=0,light=1,dpi=1,size=1}){
    if(light<=0) return
    enamel({matrix,time,open,energy,hue,light,dpi:dpi*size})
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.depthFunc(gl.LEQUAL)
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(vao)
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
    gl.bindVertexArray(null)
  }
}
