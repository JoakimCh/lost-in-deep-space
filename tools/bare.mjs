// How long is the longest bare stretch of wall? Per room type, walls with 5 m or more of nothing (flat things without a
// collider are not seen).
//   node tools/bare.mjs
import { layout, doorsOf } from '../src/ship/layout.js'
import { buildRoom } from '../src/ship/rooms.js'

const Q = [[0, 25, 2], [0, 25, 3], [1, 25, 2], [0, 24, 2], [1, 24, 2], [0, 26, 2], [0, 23, 2], [1, 25, 6], [0, 24, 6], [
  -1,
  26,
  6
], [0, 24, 4], [4, 38, -7], [2, 20, 3], [-3, 33, -4]]

const T = {}

for (const r of Q.flatMap(q => layout(...q).rooms)) {
  if (r.height > 2 ||
    ['corridor', 'ladder', 'lift', 'duct', 'bridge', 'drift', 'tram', 'arbor', 'overlook', 'station', 'fanroom']
      .includes(r.type))
  {
    continue
  }
  const d = buildRoom(r)
  const C = d.colliders
  const [W, , D] = d.size
  const nd = doorsOf(r)
  for (const s of ['x0', 'x1', 'z0', 'z1']) {
    const L = s[0] === 'x' ? D : W
    const busy = new Uint8Array(L * 10)
    for (let i = 0; i < C.length; i += 6) {
      if (C[i + 4] < .4 || C[i + 1] > 1.6) continue
      const [a0, a1, b0, b1] = s[0] === 'x'
        ? [C[i], C[i + 3], C[i + 2], C[i + 5]]
        : [C[i + 2], C[i + 5], C[i], C[i + 3]]
      const lim = s[0] === 'x' ? W : D
      const lo = s[1] === '0' ? .21 : lim - .75
      const hi = s[1] === '0' ? .75 : lim - .21
      if (a1 > lo && a0 < hi && !(b1 - b0 > L - .5)) {
        for (let k = Math.max(0, Math.floor(b0 * 10)); k < Math.min(L * 10, b1 * 10); k++) busy[k] = 1
      }
    }
    // doors
    for (const q of nd) {
      const ina = q.from[0] >= r.cx && q.from[0] < r.cx + r.width && q.from[2] >= r.cz && q.from[2] < r.cz + r.depth
      const me = ina ? q.from : q.to
      const ot = ina ? q.to : q.from
      const side = ot[0] > me[0] ? 'x1' : ot[0] < me[0] ? 'x0' : ot[2] > me[2] ? 'z1' : 'z0'
      if (side !== s || ot[1] !== me[1]) continue
      const m = s[0] === 'x' ? (me[2] - r.cz + .5) * 4 : (me[0] - r.cx + .5) * 4
      for (let k = Math.max(0, (m - .9) * 10 | 0); k < Math.min(L * 10, (m + .9) * 10); k++) busy[k] = 1
    }
    let run = 0
    let best = 0
    let at = 0
    for (let k = 2; k < L * 10 - 2; k++) {
      run = busy[k] ? 0 : run + 1
      if (run > best) {
        best = run
        at = k
      }
    }
    ;(T[r.type] ||= []).push([best / 10, r.id, s, (at / 10).toFixed(1)])
  }
}

const rows = Object.entries(T).map(([t, v]) => {
  const b = v.filter(q => q[0] >= 5).sort((a, b) => b[0] - a[0])
  return [t, v.length, b.length, b[0]]
}).filter(q => q[2]).sort((a, b) => b[2] / b[1] - a[2] / a[1])

for (const q of rows) {
  console.log(q[0].padEnd(12), `${q[2]} of ${q[1]} walls bare for 5 m or more, longest ${q[3][0]} m`,
    q[3].slice(1).join(' '))
}
