import test from 'node:test'
import assert from 'node:assert/strict'
import { randomStream, pack } from '../src/math.js'
import { face } from '../src/forms/face.js'
import { whale } from '../src/forms/whale.js'
import { tree } from '../src/forms/tree.js'

for(const [i,make] of [face,whale,tree].entries()){
  test(make.name+' can change bodies on both desktop and touch screens',()=>{
    for(const n of [130000,265000]){
      const shape=make(n,randomStream(5758+972*i))
      const v=pack(shape)
      assert.equal(v.length,n*6)
      assert.ok(v.every(Number.isFinite))
      assert.ok(shape.light.every(x=>x>=0))
      assert.ok(shape.position.every(x=>Math.abs(x)<4))
      assert.ok(shape.light.filter(x=>x>.02).length>n*.55)
    }
  })
}
