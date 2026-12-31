import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, encode, heart, normalize, resample, samples } from '../src/trace.js'
import { study } from '../src/dream/mind.js'

function distance(a,b){
  return Math.sqrt(a.reduce((sum,[x,y],i)=>sum+(x-b[i][0])**2+(y-b[i][1])**2,0)/(2*a.length))
}

const stroke=path=>normalize(resample(path))
const straight=stroke([[0,0],[1,0]])
const corners=stroke([[-1,-1],[-1,1],[1,-1],[1,1]])
const spiral=stroke(Array.from({length:400},(_,i)=>{
  const t=i/399*6*Math.PI
  return [t*Math.sin(t),t*Math.cos(t)]
}))

test('each drawing grows from a point and the measured errors match its visible predictions',()=>{
  for(const line of [heart(),straight,corners,spiral]){
    const net=study(line)
    assert.deepEqual(net.read(),line.map(()=>[0,0]))
    let previous=net.error
    for(const step of [6,16,net.budget]){
      net.step(step-net.steps)
      const prediction=net.read()
      assert.equal(prediction.length,samples)
      assert.ok(net.error<previous)
      assert.ok(Math.abs(distance(prediction,line)-net.error)<1e-10)
      previous=net.error
    }
    assert.ok(net.error<.005)
  }
})

test('learning depends on the gesture, not frame rate, variation history or mutated input',()=>{
  const first=study(heart()), input=heart(), second=study(input)
  input.fill([0,0])
  first.step(first.budget)
  second.step(7)
  second.read(.3)
  second.step(999)
  assert.equal(second.steps,second.budget)
  assert.deepEqual(first.read(),second.read())
  assert.deepEqual(first.read(.81),second.read(.81))
  const other=study(spiral)
  other.step(other.budget)
  assert.ok(distance(first.read(.81),other.read(.81))>.3)
})

test('even a straight line can turn across its learned axis, then return intact',()=>{
  const net=study(straight)
  net.step(net.budget)
  const before=net.read()
  assert.ok(before.every(([x,y])=>y===0))
  assert.ok(net.read(.75).some(([x,y])=>Math.abs(y)>.24))
  assert.deepEqual(net.read(),before)
})

test('dreams open smoothly and survive a trip through the share link',()=>{
  for(const line of [heart(),straight,corners,spiral]){
    const net=study(line), copy=study(decode(encode(line)))
    net.step(net.budget)
    copy.step(copy.budget)
    let previous=net.read()
    for(let i=1;i<=100;i++){
      const dream=net.read(i/100)
      assert.ok(dream.flat().every(v=>Math.abs(v)<1.1))
      assert.ok(distance(dream,previous)<.03)
      assert.ok(distance(dream,copy.read(i/100))<.01)
      previous=dream
    }
    assert.ok(distance(net.read(),previous)>.2)
  }
})
