import { neuralShader } from './silk.js'
import { program } from '../program.js'
import screen from '../screen.vert?raw'
import blur from '../blur.frag?raw'
import sky from './sky.frag?raw'
import finish from './final.frag?raw'
import wing from './wing.vert?raw'
import fabric from './silk.frag?raw'
import membrane from './wing.glsl?raw'
import pollen from './pollen.vert?raw'
import mote from './pollen.frag?raw'
import anatomy from './inside.vert?raw'
import thread from './thread.vert?raw'
import { makeBody } from './body.js'
import { view,pose } from './pose.js'
import { samples } from '../trace.js'

function mesh(gl, fine) {
  const n=fine?144:80, m=fine?240:144
  const points=new Float32Array((n+1)*(m+1)*2)
  const ids=new Uint16Array(n*m*6)
  let k=0,j=0
  for(let i=0;i<=m;i++){
    for(let l=0;l<=n;l++){
      points[k++]=l/n
      points[k++]=i/m
      if(i<m && l<n){
        const a=i*(n+1)+l
        ids[j++]=a; ids[j++]=a+1; ids[j++]=a+n+1
        ids[j++]=a+n+1; ids[j++]=a+1; ids[j++]=a+n+2
      }
    }
  }
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ids,gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  return ()=>{
    gl.bindVertexArray(vao)
    gl.drawElements(gl.TRIANGLES,ids.length,gl.UNSIGNED_SHORT,0)
    gl.bindVertexArray(null)
  }
}

export function world(canvas,small=false) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',depth:false})
  if(!gl) throw Error('WebGL 2')
  const hdr=gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  const machine=program(gl,screen,neuralShader())
  const moon=program(gl,screen,sky), post=program(gl,screen,finish)
  const shine=program(gl,screen,blur)
  const feather=program(gl,wing.replace('// MEMBRANE',membrane),fabric)
  const dust=program(gl,pollen.replace('// MEMBRANE',membrane),mote)
  const signals=program(gl,anatomy,mote)
  const pen=program(gl,thread,mote)
  const membraneMesh=mesh(gl,!small)
  const body=makeBody(gl)
  function sample(unit,tex) {
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,tex)
  }
  function texture(linear){
    const tex=gl.createTexture()
    sample(0,tex)
    const mode=linear?gl.LINEAR:gl.NEAREST
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mode)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mode)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    return tex
  }
  const depth=gl.createRenderbuffer()
  const surfaces=[]
  let width,height
  function resize(w,h){
    if(w===width && h===height) return
    width=canvas.width=w; height=canvas.height=h
    for(const entry of surfaces){
      gl.deleteTexture(entry.tex)
      gl.deleteFramebuffer(entry.fb)
    }
    surfaces.length=0
    for(let scale=1;scale<=64;scale*=2){
      const tex=texture(true), fb=gl.createFramebuffer()
      const tw=Math.max(1,Math.round(w/scale)),th=Math.max(1,Math.round(h/scale))
      gl.texStorage2D(gl.TEXTURE_2D,1,hdr?gl.RGBA16F:gl.RGBA8,tw,th)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
      if(scale===1){
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
      }
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Framebuffer')
      surfaces.push({fb,w:tw,h:th,tex})
    }
  }
  const sides=[-1,1].map(side=>({side,memory: texture(false),silk:texture(true),seal:texture(true)}))
  const sheet=gl.createFramebuffer()
  const size=small?192:352
  for(const s of sides){
    sample(0,s.silk)
    gl.texStorage2D(gl.TEXTURE_2D,1,hdr?gl.RGBA16F:gl.RGBA8,size,size)
  }
  const path=texture(false), nerves=texture(false)
  let neurons=0
  function setLayers(sums,n) {
    neurons=n
    sample(0,nerves)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,samples,n,0,gl.RGBA,gl.FLOAT,sums)
  }
  function pathTexture(tex,points){
    sample(0,tex)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,samples,1,0,gl.RGBA,gl.FLOAT,points)
  }
  function setWing(index,data){
    const s=sides[index]
    s.props=data.props
    pathTexture(s.memory,data.memory)
    s.updated=-1
    sample(0,s.seal)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data.seal)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  }
  function target(dest){
    gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fb||null)
    gl.viewport(0,0,dest?.w||width,dest?.h||height)
  }
  function wingUniforms(s,params){
    sample(0,s.memory);sample(1,s.silk);sample(2,s.seal)
    return {...params,...s.props,side:s.side,memory:0,silk:1,seal:2}
  }
  function weave(s,frame){
    // Animate a path through the learned field. The motion is gentle enough
    // to sample at a lower cadence on phones. Evaluate anew after a drawing.
    if(frame.time-s.updated<(small ? .09 : .034) && s.updated>=0 && frame.time>=s.updated) return
    s.updated=frame.time
    const {shape,traits}=s.props
    const t=frame.time*.37
    const change=(v,phase)=>v.map((x,i)=>x+.115*Math.sin(phase+t*(1.+i*.13)+1.82*i))
    target({fb:sheet,w:size,h:size})
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,s.silk,0)
    machine({shape:change(shape,0),traits:change(traits,1.)})
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  function render(frame){
    const v=view(width,height)
    const insight=frame.insight??(frame.count?1:0)
    const state=pose(frame,v)
    const params={...frame,...state,view:v,dpi:height/(v[1]*1000),hue:(sides[0].props.hue+sides[1].props.hue)*.5}
    target(surfaces[0])
    gl.bindVertexArray(null)
    gl.depthMask(true)
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    if(insight<1 && frame.light>.0001) for(const s of sides) weave(s,frame)
    target(surfaces[0])
    moon(params)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    dust({...wingUniforms(sides[0],params),layer:0})
    gl.drawArrays(gl.POINTS,0,small?950:2100)
    params.light*=1-insight
    if(params.light>.0001){
      if(frame.perch>.001) for(const s of sides){
        dust({...wingUniforms(s,params),layer:2})
        gl.drawArrays(gl.POINTS,0,12600)
      }
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      for(const s of sides){
        const uniforms=wingUniforms(s,params)
        for (const lower of [1,0]){
          feather({...uniforms,lower})
          membraneMesh()
        }
      }
      body(params)
      gl.bindVertexArray(null)
      gl.disable(gl.CULL_FACE)
      gl.enable(gl.DEPTH_TEST)
      gl.depthMask(false)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE,gl.ONE)
      for(const s of sides){
        dust({...wingUniforms(s,params),layer:1})
        gl.drawArrays(gl.POINTS,0,small?1500:3600)
      }
    }
    gl.disable(gl.DEPTH_TEST)
    if(insight>0){
      sample(0,nerves)
      signals({...params,insight,nerves:0})
      gl.drawArrays(gl.POINTS,0,1200*neurons)
    }
    if(frame.trail){
      const {points,...props}=frame.trail
      pathTexture(path,points)
      pen({...params,...props,stroke:0})
      gl.drawArrays(gl.POINTS,0,7200)
    }
    gl.disable(gl.BLEND)
    for(let i=1;i<surfaces.length;i++){
      const prior=surfaces[i-1]
      target(surfaces[i])
      sample(0,prior.tex)
      shine({source:0,stepSize:[1.29/prior.w,1.29/prior.h]})
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
    target()
    ;[0,1,2,4,6].forEach((index,i)=>sample(i,surfaces[index].tex))
    post({time:frame.time,field:0,soft:1,haze:2,mist:3,farLight:4})
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return {render,resize,setWing,setLayers}
}
