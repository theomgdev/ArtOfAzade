import weights from './weave.json' with { type:'json' }

// Pack adjacent neurons into vectors. This is the actual dense forward
// pass. The trained coefficients are constants and visibility is local.
export function neuralShader(){
  const source=[`#version 300 es
precision highp float;
uniform vec4 shape,traits;
in vec2 uv;
out vec4 pixel;
void main(){`]
  let ins=['vec4(uv,shape.xy)','vec4(shape.zw,traits.xy)','vec4(traits.zw,0.,0.)']
  for(const [k,{w,b}] of weights.layers.entries()){
    const cols=w.length/b.length, out=[]
    for(let i=0;i<b.length;i+=4) {
      const name='layer'+k+'_'+i
      const terms=['vec4('+b.slice(i,i+4).join(',')+')']
      for(let j=0;j<cols;j+=4){
        const block=Array.from({length:16},(_,q)=>{
          const col=j+(q>>2)
          return col>=cols?0:w[(i+(q%4))*cols+col]
        })
        terms.push('mat4('+block.join(',')+')*'+ins[j>>2])
      }
      const sum=terms.join('+')
      const active=k<weights.layers.length-1?'sin('+sum+')':sum
      source.push('vec4 '+name+'='+active+';')
      out.push(name)
    }
    ins=out
  }
  source.push('pixel=clamp(0.5+0.5*'+ins[0]+',0.,1.);','}')
  return source.join('\n')
}
