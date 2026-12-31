// What people planted round the tree in the garden halls: grass and flowers on the mound, a path of flat stones and
// benches to sit on.
// Own random stream and own numbers, so nothing here moves the tree or what stands along the walls.
import { M } from './geo.js'
import { CELL } from './core.js'
import { doorsOf } from './layout.js'
import { grass } from './giant.js'
import { diceFor, numberOf } from '../lib/chance.js'

const { STEEL, TIMBER, LEAF } = M
const BLOOM = [[2.6, .5, .45], [2.6, 1.9, .5], [1.5, .8, 2.6], [2.6, 2.4, 2.3], [2.6, 1, 1.6]]

function bench(c, g) { // origin on the floor, facing +z
  g.set(TIMBER, [1.5, 1.2, .9], { rust: 0, grow: .3 })
  for (let i = 0; i < 4; i++) {
    g.slab(-.95, .44, -.3 + i * .15, .95, .48, -.17 + i * .15, .012)
  }
  g.push().move(0, .5, -.36).rotX(-.2)
  for (let i = 0; i < 3; i++) {
    g.slab(-.95, .08 + i * .15, -.03, .95, .2 + i * .15, .01, .012)
  }
  g.pop()
  g.set(STEEL, [.7, .7, .72], { rust: .4 })
  for (const x of [-.75, .75]) {
    g.slab(x - .03, 0, -.28, x + .03, .44, .28, .01)
    g.slab(x - .03, .4, -.4, x + .03, .95, -.34, .01)
  }
  g.hit(0, .24, 0, 1.9, .48, .66)
  g.hit(0, .72, -.37, 1.9, .5, .1)
  c.use('seat', [0, .6, 0], { what: 'yard', f: [0, 0, 1] })
}

function flowers(g, r, x, y, z, s, col) { // a clump of one kind
  const n = g.low ? 5 : 9
  for (let i = 0; i < n; i++) {
    const a = r.r(0, 6.283)
    const q = Math.sqrt(r.f()) * s
    const X = x + Math.cos(a) * q
    const Z = z + Math.sin(a) * q
    const h = r.r(.16, .34)
    const t = r.r(-.05, .05)
    g.set(LEAF, [.35, .6, .22], { rust: 0 }).leaf([X, y - .03, Z], [t, 1, t], h + .05, .024, .1, 2, .8)
    for (let k = 0; k < 2; k++) {
      g.leaf([X, y, Z], [Math.cos(a + k * 3), .9, Math.sin(a + k * 3)], h * .6, h * .16, .9, 2, .5)
    }
    g.set(LEAF, col.map(v => v * r.r(.8, 1.15)), { rust: 0 })
    for (let k = 0; k < 5; k++) {
      const b = a + k * 1.257
      g.leaf([X + t * h, y + h, Z + t * h], [Math.cos(b), .45, Math.sin(b)], .065, .045, .5, 2, 1)
    }
  }
}

export function yard(c, g, room, x, z, W, D) {
  const ways = doorsOf(room).map(({ a, b }) => {
    const i = [0, 2].every(k => a[k] >= [room.cx, 0, room.cz][k] && a[k] < [room.cx + room.w, 0, room.cz + room.d][k])
    const p = i ? a : b
    const q = i ? b : a
    return [(p[0] - room.cx + .5 + (q[0] - p[0]) * .5) * CELL, (p[2] - room.cz + .5 + (q[2] - p[2]) * .5) * CELL]
  })
  const r = diceFor('yard', room.seed)
  const R = Math.min(W, D) * .32
  const k = { g, room }
  const top = q => .5 * Math.sqrt(Math.max(0, 1 - (q / R) ** 2)) - .04
  g.own(r, c)
  for (let i = Math.round(R * R * 5); i--;) {
    const a = r.r(0, 6.283)
    const q = Math.sqrt(r.r(.06, .92)) * R
    grass(k, x + Math.cos(a) * q, top(q), z + Math.sin(a) * q, 7, r.r(.16, .34))
  }
  for (let i = Math.round(R * 3.6); i--;) {
    const a = r.r(0, 6.283)
    const q = r.r(.4, .9) * R
    const b = r.r(.2, .45)
    const c = r.pick(BLOOM)
    r.apart(() => flowers(g, r, x + Math.cos(a) * q, top(q), z + Math.sin(a) * q, b, c))
  }
  // flagstones, no two alike, sunk in the grass and worn hollow where people stepped
  const P = R + .62
  const n = Math.round(P * 6.283 / .78)
  for (let i = 0; i < n; i++) {
    if (r.chance(.08)) continue
    const a = i / n * 6.283
    const p = P + r.r(-.09, .09)
    const X = x + Math.cos(a) * p
    const Z = z + Math.sin(a) * p
    if (X < .9 || Z < .9 || X > W - .9 || Z > D - .9) continue
    g.push().move(X, 0, Z).rotY(-a + r.r(-.35, .35)).rotX(r.r(-.03, .03))
    const t = r.pick([[2.3, 2.25, 2.1], [2.1, 2.2, 2.25], [2.5, 2.3, 1.95]]).map(v => v * r.r(.8, 1.15))
    const m = r.i(5, 8)
    const K = Array.from({ length: m }, (_, q) => [(q + r.r(-.28, .28)) / m * 6.283, r.r(.82, 1.08)])
    const h = r.r(.035, .055)
    const edge = u => {
      let q = 0
      const w = ((u % 6.283) + 6.283) % 6.283
      while (q < m && K[q][0] < w) q++
      const [a1, r1] = K[(q + m - 1) % m]
      const [a2, r2] = K[q % m]
      const A = [Math.cos(a1) * r1, Math.sin(a1) * r1]
      const B = [Math.cos(a2) * r2, Math.sin(a2) * r2]
      const dx = Math.cos(w)
      const dz = Math.sin(w)
      const ex = B[0] - A[0]
      const ez = B[1] - A[1]
      const den = dx * ez - dz * ex
      return Math.abs(den) < 1e-4 ? r1 : Math.min(1.1, Math.abs((A[0] * ez - A[1] * ex) / den))
    }
    {
      const n0 = g.n
      g.set(M.PANEL, t.map(v => v * .24), { rust: 0, grow: .14 }).sheet(28, 7, (u, v) => {
        const w = u * 6.283
        const e = edge(w)
        const q = v < .7 ? Math.max(.004, v / .7 * .93) : .93 + (v - .7) / .3 * .07
        const y = v < .7 ? h - .012 * (1 - (v / .7) ** 2) : h - ((v - .7) / .3) ** 2 * (h + .03)
        return [Math.cos(w) * e * q * .43, y, Math.sin(w) * e * q * .34]
      }).laid(n0)
    }
    g.pop()
  }
  // across a corner, out of the way of the doors
  g.solid = true
  const off = r.i(0, 1)
  let n2 = 0
  for (const j of [off, off + 2, off + 1, off + 3]) {
    if (n2 > 1) break
    const a = .785 + j * 1.571
    const q = P + 1.05
    const X = x + Math.cos(a) * q
    const Z = z + Math.sin(a) * q
    if (X < 1.7 || Z < 1.7 || X > W - 1.7 || Z > D - 1.7 || ways.some(p => Math.hypot(p[0] - X, p[1] - Z) < 3.2)) {
      continue
    }
    g.push().move(X, 0, Z).rotY(-a - Math.PI / 2)
    bench(c, g)
    g.pop()
    n2++
  }
  // at the edge of the grass, for whoever knows
  for (let i = 0; i < 2; i++) {
    const a = .5 + i * 2.6 + numberOf('yard stone', room.seed, i) % 100 / 60
    const q = R * .88
    c.use('plot', [x + Math.cos(a) * q, top(q) + .03, z + Math.sin(a) * q], { wild: i ? 'radish' : 'strawberry' })
  }
  g.back()
}
