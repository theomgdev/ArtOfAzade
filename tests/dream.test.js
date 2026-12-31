import test from 'node:test'
import assert from 'node:assert/strict'
import { answer, lines, token, ritual } from '../src/dream/ritual.js'
import { born, seed, measure } from '../src/dream/hand.js'
import { heart, samples, resample } from '../src/trace.js'

test('a reply leaves the first hand intact even when a third gesture arrives',()=>{
  const first=answer([],heart())
  const second=answer(first,seed())
  const third=answer(second,resample([[1,2],[3,4]]))
  assert.equal(token(second).length,769)
  assert.equal(token(first),token(second).split('.')[0])
  assert.deepEqual(lines(token(third)),third)
  assert.deepEqual(first[0],third[0])
  assert.notDeepEqual(second[1],third[1])
  assert.deepEqual(lines('ikimiz'),[heart(),seed()])
  for(const invalid of [undefined,'','.%','kalp.','kalp.kalp.kalp','A'.repeat(384),'a'.repeat(770)]){
    assert.deepEqual(lines(invalid),[])
  }
})

test('the last golden thread is exactly the full prediction at float32 precision',()=>{
  for(const line of lines('ikimiz')){
    const model=born(line),sum=model.layers()
    assert.equal(model.width,51)
    assert.equal(sum.length,4*samples*model.width)
    const prediction=model.read()
    for(let i=0;i<samples;i++){
      const k=4*((model.width-1)*samples+i)
      assert.equal(sum[k],Math.fround(prediction[i][0]))
      assert.equal(sum[k+1],Math.fround(prediction[i][1]))
      for(let j=1;j<model.width;j++){
        const a=4*(samples*j+i)
        const magnitude=Math.hypot(sum[a]-sum[a-4*samples],sum[a+1]-sum[a+1-4*samples])
        assert.ok(Math.abs(magnitude-Math.abs(sum[a+2])*sum[a+3])<4e-7)
      }
    }
  }
})

test('the moving thread follows training and the final two wings survive frame skips',()=>{
  const pair=lines('ikimiz')
  const fold=m=>({code:measure(m.read()),learned:m.read(),echo:m.read(.72)})
  const wings=[]
  let layerData
  const act=ritual({
    setWing(index,data){wings[index]=data},
    setLayers(data){layerData=data}
  },fold)
  act.set([pair[0]])
  assert.deepEqual(wings[0],wings[1])
  const first=wings[0]
  act.awaken(pair)
  assert.equal(act.busy,true)
  const t=1.23, trace=act.progress(t).trail
  const expected=born(pair[1],Math.floor(10*.5+62*.5**4)).read()
  assert.equal(trace.scatter,0)
  for(let i=0;i<samples;i++) for(let axis=0;axis<2;axis++){
    assert.equal(trace.points[4*i+axis+2],Math.fround(expected[i][axis]*.61))
  }
  assert.equal(act.progress(4.9).open,1)
  assert.equal(act.busy,false)
  assert.deepEqual(wings[0],first)
  assert.deepEqual(wings[1],fold(born(pair[1])))
  assert.deepEqual(layerData,act.mind.layers())
  assert.equal(act.mind.steps,72)
  const final=wings.slice()
  act.awaken(pair)
  for(let i=0;i<290;i++) act.progress(i/60)
  assert.deepEqual(wings,final)
})
