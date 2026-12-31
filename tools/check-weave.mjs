import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import model from '../src/dream/weave.json' with { type:'json' }
import { neuralShader } from '../src/dream/silk.js'
import { born, measure, seed } from '../src/dream/hand.js'
import { heart, normalize, resample } from '../src/trace.js'

// Scalar, row-major reference independent of GLSL generation and packing.
// Return the raw potentials used by Loom.forward, before texture encoding.
export function predict(input) {
  let x=input
  for(const [k,{w,b}] of model.layers.entries()){
    const y=b.slice()
    for(let i=0;i<y.length;i++){
      for(let j=0;j<x.length;j++) y[i]+=w[i*x.length+j]*x[j]
      if(k!==model.layers.length-1) y[i]=Math.sin(y[i])
    }
    x=y
  }
  return x
}

export function drawingCodes(){
  const line=normalize(resample([[-1,0],[1,0]]))
  return [seed(),heart(),line].map(points=>Array.from(measure(born(points).read())))
}

// Pixel centres (13,6) in a 25 × 10 texture land on the PyTorch probe.
const width=25, height=10
export function field(code) {
  const pixels=[]
  for(let j=0;j<height;j++){
    for(let i=0;i<width;i++){
      const values=predict([(i+.5)/width,(j+.5)/height,...code])
      for(const x of values) pixels.push(Math.min(1,Math.max(0,.5+.5*x)))
    }
  }
  return pixels
}

export function rms(a,b){
  return Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])**2,0)/a.length)
}

async function checkGPU(){
  const { chromium }=await import('playwright')
  const vert=await readFile(new URL('../src/screen.vert',import.meta.url),'utf8')
  const program=await readFile(new URL('../src/program.js',import.meta.url))
  const codes=[model.input.slice(2),...drawingCodes()]
  const reference=codes.map(field)
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'})
  try{
    const page=await browser.newPage()
    const {renderer,results}=await page.evaluate(async ({width,height,vert,frag,module,codes})=>{
      const {program}=await import(module)
      const gl=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'})
      if(!gl) throw Error('WebGL 2 unavailable')
      const info=gl.getExtension('WEBGL_debug_renderer_info')
      const renderer=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
      const run=program(gl,vert,frag)
      const results={}
      const formats=gl.getExtension('EXT_color_buffer_float')?['RGBA32F','RGBA16F','RGBA8']:['RGBA8']
      gl.disable(gl.DITHER)
      gl.viewport(0,0,width,height)
      gl.bindFramebuffer(gl.FRAMEBUFFER,gl.createFramebuffer())
      for(const format of formats){
        const byte=format==='RGBA8'
        const tex=gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D,tex)
        gl.texStorage2D(gl.TEXTURE_2D,1,gl[format],width,height)
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error(format)
        results[format]=codes.map(code=>{
          run({shape:code.slice(0,4),traits:code.slice(4)})
          gl.drawArrays(gl.TRIANGLES,0,3)
          const pixels=new (byte?Uint8Array:Float32Array)(width*height*4)
          gl.readPixels(0,0,width,height,gl.RGBA,byte?gl.UNSIGNED_BYTE:gl.FLOAT,pixels)
          const error=gl.getError()
          if(error!==gl.NO_ERROR) throw Error('WebGL '+error+' in '+format)
          return Array.from(pixels,x=>byte?x/255:x)
        })
      }
      return {renderer,results}
    },{width,height,vert,frag:neuralShader(),module:'data:text/javascript;base64,'+program.toString('base64'),codes})

    console.log(renderer)
    for(const [format,textures] of Object.entries(results)){
      const [probe,seed,heart,line]=textures
      // One stored step of a normalised byte or half float. The floating
      // reference also allows for differences in the shader's sine intrinsic.
      const tolerance={RGBA32F:.0001,RGBA16F:2**-11+.0001,RGBA8:1/255}[format]
      const maxError=Math.max(...textures.flatMap((pixels,i)=>pixels.map((p,j)=>Math.abs(p-reference[i][j]))))
      const deltas=[rms(seed,heart),rms(seed,line),rms(heart,line)]
      const offset=4*(6*width+13)
      const probeError=Math.max(...model.expected.map((x,j)=>Math.abs(probe[offset+j]-(.5+.5*x))))
      const fieldError=rms(textures.flat(),reference.flat())
      console.log(format,{maxError,fieldError,probeError,pairwiseRms:deltas})
      assert.ok(fieldError<tolerance*.5,format+' average field error exceeds half a step')
      assert.ok(maxError<tolerance,format+' shader differs from the scalar reference')
      assert.ok(probeError<tolerance,format+' differs from the PyTorch probe')
      assert.ok(Math.min(...deltas)>.08,'Expected distinct pigment fields for seed, heart and line')
    }
  }finally{
    await browser.close()
  }
}

// Optional independent check of the exported weights on fresh coordinates.
// Run with --torch in the Python environment used for tools/weave.py.
function checkFit(){
  const result=spawnSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'),['-B','-c',`
import json, torch
from tools.weave import OUTPUT, Loom, inputs, etch
torch.manual_seed(45127)
model = json.loads(OUTPUT.read_text())
net = Loom()
with torch.no_grad():
    for layer, params in zip(net.layers, model['layers'], strict=True):
        layer.weight.copy_(torch.tensor(params['w']).reshape_as(layer.weight))
        layer.bias.copy_(torch.tensor(params['b']))
    points = inputs(16384, 'cpu')
    target = etch(points)
    error = (net(points)-target).square().mean(0)
    baseline = (target-target.mean(0)).square().mean(0)
    points[:,2:] = 0
    blind = (net(points)-target).square().mean()
    print(dict(mse=error.mean().item(), constant=baseline.mean().item(), zeroCode=blind.item(), r2=(1-error/baseline).tolist()))
    assert (error < .12*baseline).all() and error.mean() < .1*blind
`],{cwd:new URL('../',import.meta.url),stdio:'inherit'})
  if(result.error) throw result.error
  assert.equal(result.status,0,'PyTorch validation failed')
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--torch')) checkFit()
  await checkGPU()
}
