import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decode,encode,normalize,paint,resample,samples } from '../src/trace.js'

test('a tap sends a wave and never overwrites the last line', ()=>{
  assert.equal(resample([[1,1],[1.001,1]]),null)
  assert.equal(resample([[0,0]]),null)
})
test('a path keeps its shape across input speeds and screen ratios', ()=>{
  const path=resample([[3,3],[3,3],[4,3],[7,3],[7,3]])
  const line=normalize(path)
  const encoded=encode(line)
  assert.match(encoded,/^[a-zA-Z0-9_-]{384}$/)
  const decoded=decode(encoded)
  const wide=paint(decoded,null,2)
  const tall=paint(decoded,null,.5)
  for(let i=0;i<samples;i++){
    assert.ok(Math.abs(line[i][0]-(i/(samples-1)*2-1))<.00001)
    assert.ok(Math.abs(decoded[i][0]-line[i][0])<.004)
    assert.equal(wide[4*i],tall[4*i])
    assert.equal(wide[4*i+1],tall[4*i+1])
    assert.ok(Math.abs(tall[4*i+2])<1)
  }
})
test('a shared heart can be passed on through a regular link', ()=>{
  const shape=decode('kalp')
  assert.deepEqual(decode(encode(decode(encode(shape)))),decode(encode(shape)))
})
test('invalid or degenerate fragments have no effect', ()=>{
  for(const s of ['','a','%'.repeat(384),'A'.repeat(384),'0'.repeat(64000),null]) assert.equal(decode(s),null)
})
