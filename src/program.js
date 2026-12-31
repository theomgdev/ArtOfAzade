export function program(gl, vert, frag){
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
      if(type===gl.FLOAT_MAT4) gl.uniformMatrix4fv(loc,false,v)
      else if(type===gl.FLOAT_VEC4) gl.uniform4fv(loc,v)
      else if(type===gl.FLOAT_VEC2) gl.uniform2fv(loc,v)
      else if(type===gl.FLOAT_VEC3) gl.uniform3fv(loc,v)
      else if(type===gl.FLOAT) gl.uniform1f(loc,v)
      else gl.uniform1i(loc,v)
    }
  }
}
