import test from 'node:test'
import assert from 'node:assert/strict'
import { tree } from '../src/forms/tree.js'
import { randomStream } from '../src/math.js'

test('the seed leaves room for a visitor’s mark at both particle budgets', () => {
  for (const count of [100_000, 300_000]) {
    const { position, light, accent } = tree(count, randomStream(7702))
    const sectors = new Set()
    for (let i = 0; i < count; i++) {
      const dx = position[i*3] + .016
      const dy = position[i*3+1] - .26
      const radius = Math.hypot(dx, dy)
      if (accent[i] === 1) {
        assert.ok(radius >= .064 && radius < .09)
        sectors.add(Math.floor(Math.atan2(dy, dx) * 8 / Math.PI))
      } else if (radius < .06) {
        assert.ok(light[i] < .06)
      }
    }
    assert.equal(sectors.size, 16)
  }
})
