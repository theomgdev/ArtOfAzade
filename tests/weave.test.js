import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawingCodes, field, predict, rms } from '../tools/check-weave.mjs'
import model from '../src/dream/weave.json' with { type:'json' }

test('all four trained layers have complete finite weights and biases',()=>{
  const sizes=[10,32,32,32,4]
  assert.equal(model.layers.length,sizes.length-1)
  for(const [i,{w,b}] of model.layers.entries()){
    assert.equal(b.length,sizes[i+1])
    assert.equal(w.length,sizes[i]*sizes[i+1])
    assert.ok(w.every(Number.isFinite) && b.every(Number.isFinite))
  }
})

test('the independent scalar network reproduces the full-precision PyTorch probe',()=>{
  assert.equal(model.input.length,10)
  assert.equal(model.expected.length,4)
  const actual=predict(model.input)
  // The probe precedes rounding of the weights to six decimal places.
  for(let i=0;i<actual.length;i++) assert.ok(Math.abs(actual[i]-model.expected[i])<.00002)
})

test('learning different lines changes the pigment field at the same coordinates',()=>{
  const codes=drawingCodes()
  for(const code of codes){
    assert.equal(code.length,8)
    assert.ok(code.every(x=>Math.abs(x)<=1))
  }
  const fields=codes.map(field)
  for(const [i,texture] of fields.entries()){
    assert.ok(texture.every(x=>x>=0 && x<=1))
    for(let j=0;j<i;j++) assert.ok(rms(texture,fields[j])>.08)
  }
})
