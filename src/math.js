export function randomStream(seed) {
  let x = seed >>> 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return x / 4294967296
  }
}

export const clamp = x => Math.max(0, Math.min(1, x))
export const ease = x => (x = clamp(x), x * x * (3 - 2 * x))

export function cloud(count) {
  return { position: new Float32Array(3 * count), light: new Float32Array(count),
    warmth: new Float32Array(count), accent: new Float32Array(count) }
}

// Each row is one point, including its radiance and temperature.
export function pack(form) {
  const n = form.light.length, data = new Float32Array(n * 6)
  // Match related neighbourhoods during the dissolves, like combing fibres.
  const order=Uint32Array.from({length:n},(_,i)=>i)
  const keys=form.light.map((_,i)=>Math.floor(form.position[i*3]*32)*8 + form.position[i*3+1])
  order.sort((a,b)=>keys[a]-keys[b])
  for (let j = 0; j < n; j++) {
    const i=order[j]
    data[6*j] = form.position[3*i]
    data[6*j+1] = form.position[3*i+1]
    data[6*j+2] = form.position[3*i+2]
    data[6*j+3] = form.light[i]
    data[6*j+4] = form.warmth[i]
    data[6*j+5] = form.accent[i]
  }
  return data
}
