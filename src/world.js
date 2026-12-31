import points from './points.vert?raw'
import spark from './spark.frag?raw'
import screen from './screen.vert?raw'
import blur from './blur.frag?raw'
import night from './night.frag?raw'
import { face } from './forms/face.js'
import { whale, whaleMotion } from './forms/whale.js'
import { tree, treeMotion } from './forms/tree.js'
import { samples } from './trace.js'
import { pack, randomStream, ease } from './math.js'

function program(gl, vert, frag){
  const id=gl.createProgram()
  for (const [type,src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]){
    const s=gl.createShader(type)
    gl.shaderSource(s,src)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(id,s)
    gl.deleteShader(s)
  }
  gl.linkProgram(id)
  if(!gl.getProgramParameter(id,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id))
  const names={}
  for(let i=0;i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);i++){
    const {name,type}=gl.getActiveUniform(id,i)
    names[name]=[gl.getUniformLocation(id,name),type]
  }
  return values=>{
    gl.useProgram(id)
    for(const [name,[loc,type]] of Object.entries(names)){
      const v=values[name]
      if(v==null) continue
      if(type===gl.FLOAT_VEC2) gl.uniform2fv(loc,v)
      else if(type===gl.FLOAT_VEC3) gl.uniform3fv(loc,v)
      else if(type===gl.FLOAT) gl.uniform1f(loc,v)
      else gl.uniform1i(loc,v)
    }
  }
}

export function world(canvas, count){
  const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false, powerPreference:'high-performance'})
  if(!gl) throw Error('WebGL 2')
  const high = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  const light = program(gl,points.replace('// ANATOMY',whaleMotion+treeMotion),spark)
  const down = program(gl,screen,blur), finish = program(gl,screen,night)
  const buffer = (data) => {
    const v=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,v)
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    return v
  }
  function bind(v,index){
    gl.bindBuffer(gl.ARRAY_BUFFER,v)
    for(let j=0;j<2;j++){
      gl.enableVertexAttribArray(index+j)
      gl.vertexAttribPointer(index+j,3,gl.FLOAT,false,24,12*j)
    }
  }
  const forms=[face,whale,tree].map((make,i)=>buffer(pack(make(count,randomStream(5758+972*i)))))
  const rnd=randomStream(97)
  const stars=buffer(Float32Array.from({length:6*3000},()=>rnd()*2-1))
  const trace=gl.createTexture()
  gl.activeTexture(gl.TEXTURE5)
  gl.bindTexture(gl.TEXTURE_2D,trace)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,samples,1)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  const targets=[]
  let width,height
  function resize(w,h){
    if(w===width && h===height) return
    width=canvas.width=w
    height=canvas.height=h
    for(const target of targets){
      gl.deleteTexture(target.tex)
      gl.deleteFramebuffer(target.fb)
    }
    targets.length=0
    for(const fraction of [1,2,4,8,16,32,64]){
      const tex=gl.createTexture(), fb=gl.createFramebuffer()
      const tw=Math.max(1,Math.round(w/fraction)),th=Math.max(1,Math.round(h/fraction))
      gl.bindTexture(gl.TEXTURE_2D,tex)
      gl.texStorage2D(gl.TEXTURE_2D,1,high?gl.RGBA16F:gl.RGBA8,tw,th)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
      targets.push({tex,fb,w:tw,h:th})
    }
  }

  function target(dest) {
    gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fb || null)
    gl.viewport(0,0,dest?.w||width,dest?.h||height)
  }
  function sample(unit,tex){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,tex)
  }
  function render(frame) {
    const {first,last,blend} = frame
    const weights=[0,0,0]
    weights[first]+=1-ease(blend)
    weights[last]+=ease(blend)
    const aspect=width/height
    const minWidth=1.03*weights[0]+1.59*weights[1]+1.43*weights[2]
    const viewHeight=Math.max(1.06,minWidth/aspect)
    const params={...frame,view:[viewHeight*aspect,viewHeight], weights,
      resolution:[width,height],dpi:height/(viewHeight*902), density:246000/count}
    sample(5,trace)
    if(frame.ink) gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,samples,1,gl.RGBA,gl.FLOAT,frame.ink)
    params.stroke=5
    target(targets[0])
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.clearColor(0,0,0,0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    light({...params,layer:1})
    bind(stars,0)
    bind(stars,2)
    gl.drawArrays(gl.POINTS,0,3000)
    light({...params,layer:0})
    bind(forms[first],0)
    bind(forms[last],2)
    gl.drawArrays(gl.POINTS,0,count)
    if(frame.hasInk){
      light({...params,layer:2})
      gl.drawArrays(gl.POINTS,0,3600)
    }
    gl.disable(gl.BLEND)
    for(let i=1;i<targets.length;i++){
      const prev=targets[i-1]
      target(targets[i])
      sample(0,prev.tex)
      down({source:0,stepSize:[1.12/prev.w,1.12/prev.h]})
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
    target()
    ;[0,1,2,4,6].forEach((index,i)=>sample(i,targets[index].tex))
    finish({...params,light:0,nearGlow:1,mist:2,glow:3,horizon:4})
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return {resize,render}
}
