// What lies on a bed: a mattress somebody has worn a hollow into, a pillow with a dent in it, and a blanket left the
// way it was left.
// Drawn in the bed's own frame: long along x, the wall at the back (small z), the front edge towards the room.
import { M, V } from './geo.js'

const { FABRIC } = M
const TAU = Math.PI * 2

const ss = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const WOOL = [[.35, .3, .26], [.3, .36, .4], [.5, .25, .18], [.28, .34, .27], [.46, .4, .3]]
const TICK = [[.75, .7, .62], [.68, .7, .7], [.78, .72, .58]]

// creases: sharp on top, round between
const ripple = r => {
  const W = Array.from({ length: 5 }, (_, i) => {
    const a = r.r(0, TAU)
    const f = 4 + i * 4.3
    return [Math.cos(a) * f, Math.sin(a) * f, r.r(0, TAU), 1 / (1 + i * .8)]
  })
  return (x, z) => {
    let s = 0
    for (const [a, b, p, v] of W) s += v * (1 - Math.abs(Math.sin(a * x + b * z + p)) * 1.6)
    return s * .45
  }
}

// lies on something: no underside
export function pillow(g, r, x, y, z, yaw = 0, w = .56, d = .38, h = .13) {
  const a = r.r(-.25, .25)
  const b = r.r(-.2, .2)
  const dent = r.r(.2, .55)
  const q = ripple(r)
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  g.sheet(16, 12, (u, v) => {
    const X = 1 - 2 * u
    const Z = 2 * v - 1
    const px = X * w / 2 * (1 - .09 * (1 - Z ** 4))
    const pz = Z * d / 2 * (1 - .1 * (1 - X ** 4))
    const up = Math.pow(Math.max(0, (1 - X ** 4) * (1 - Z ** 4)), .55)
    const hy = h * up * (1 - dent * Math.exp(-((X - a) ** 2 * 5 + (Z - b) ** 2 * 5))) + q(px, pz) * .012 * up
    return [x + c * px + s * pz, y + .004 + hy, z + c * pz - s * px]
  })
}

// The mattress: [x0, x1] by [z0, z1], y is what it lies on, h how thick. Returns the height of its top at a place
export function mattress(g, r, x0, x1, y, h, z0, z1, wear = .5) {
  const cx = (x0 + x1) / 2 + r.r(-.15, .15)
  const cz = (z0 + z1) / 2
  const L = (x1 - x0) / 2
  const D = (z1 - z0) / 2
  const q = ripple(r)
  const top = (x, z) =>
    y + h - wear * .045 * Math.exp(-(((x - cx) / L) ** 2 * 3 + ((z - cz) / D) ** 2 * 2.5)) + q(x, z) * .004
  const R = .045
  // from the middle of the top out over a round edge and down to the bed
  g.set(FABRIC, r.pick(TICK), { grow: .3 })
  const rim = (u, v) => {
    const a = u * TAU
    const c = Math.cos(a)
    const s = Math.sin(a)
    const k = Math.max(Math.abs(c), Math.abs(s))
    const ex = c / k
    const ez = s / k
    const t = Math.min(1, v / .7)
    const e = Math.max(0, (v - .7) / .3)
    const out = e < .5 ? Math.sin(e * Math.PI) * R : R
    const dn = e < .5 ? (1 - Math.cos(e * Math.PI)) * R : R + (e - .5) * 2 * (h - R)
    const X = (x0 + x1) / 2 + ex * ((L - R) * t + out)
    const Z = cz + ez * ((D - R) * t + out)
    return [X, Math.max(y, top(X, Z) - dn), Z]
  }
  {
    const n0 = g.n
    g.sheet(48, 12, rim).laid(n0)
    const O = g.pt(rim(0, 0))
    const up = V.sub(g.pt([0, 1, 0]), g.pt([0, 0, 0]))
    for (let i = n0; i < g.n; i++) {
      if (Math.hypot(g.pos[i * 3] - O[0], g.pos[i * 3 + 2] - O[2]) < .002) {
        for (let j = 0; j < 3; j++) g.nor[i * 4 + j] = up[j] * 127
      }
    }
  } /* the middle point belongs to every wedge and has no slope of its own */
  g.set(FABRIC, [.42, .38, .34], { grow: .3 })
  for (const [a, b] of [[[x0, z1], [x1, z1]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]]]) {
    g.cyl([a[0], y + h - .05, a[1]], [b[0], y + h - .05, b[1]], .006, .006, 5, false)
  }
  return top
}

// The blanket, over [x0, x1], tucked in at the wall; drop: how far it hangs over the front
export function blanket(g, r, top, x0, x1, z0, z1, { drop = .22, heap = 0, colour = r.pick(WOOL) } = {}) {
  const q = ripple(r)
  const n = r.r(5, 8)
  const ph = r.r(0, TAU)
  const ph2 = r.r(0, TAU)
  const D = z1 - z0
  const len = D + drop
  const slack = r.r(.35, 1)
  const lean = r.r(-.05, .05)
  g.set(FABRIC, colour, { grow: .25 })
  const F = (u, v) => {
    // hp: thrown together
    const x = x1 + (x0 - x1) * u + lean * v * (1 - u)
    const s = v * len
    const e = .035
    const edge = .5 + .5 * Math.sin(x * n * 2.3 + ph) * Math.sin(x * n + ph2)
    const hp = heap * ss(.0, .25, u) * ss(1.02, .72, u)
    const cr = q(x, Math.min(s, D))
    if (s < D) {
      return [x, top(x, z0 + s) + .013 + (.009 + hp * .05) * Math.max(-.6, cr) +
        hp * (.06 + .05 * Math.sin(u * 16 + ph + s * 3)) * ss(0, .1, s) * ss(D + .02, D - .16, s), z0 + s]
    }
    const f = s - D
    const o = Math.min(1, f / e)
    const Y = top(x, z1) + .013
    return [x + Math.sin(x * n * 3 + ph) * .012 * f / drop, Y - f * (1 - .16 * slack * edge * f / drop),
      z1 + .012 + Math.sin(o * Math.PI / 2) * .02 + (edge * .05 * slack) * ss(0, drop, f)]
  }
  g.sheet(34, 22, F)
  // the sheet turned down over it
  if (!heap) {
    g.set(FABRIC, [.84, .82, .76], { grow: .2 })
    const t = r.r(.12, .17)
    g.sheet(6, 20, (u, v) => {
      const x = x0 + .01 + t * (1 - u)
      const s = v * (D + drop * .3)
      const z = Math.min(z1 + .034, z0 + s)
      return [x, (s < D ? top(x, z) : top(x, z1) - (s - D)) + .024 + Math.sin(u * Math.PI) * .012,
        z + (s > D ? .012 : 0)]
    })
  }
  return F
}

// squared off, the way they taught it
export function folded(g, r, x, y, z, w = .44, d = .36, colour = r.pick(WOOL)) {
  g.push().move(x, y, z).rotY(r.r(-.12, .12))
  for (let i = 0; i < 4; i++) {
    const k = r.r(-.008, .008)
    g.set(FABRIC, colour.map(v => v * r.r(.93, 1.05)), { grow: .2 }).slab(-w / 2 + k, i * .026, -d / 2, w / 2 + k,
      i * .026 + .029, d / 2 - (i % 2) * .008, .013)
  }
  g.pop()
}

// A whole bed. state: made, slept in, or stripped and left ready for somebody
export function bedding(g, r, x0, x1, y, h, z0, z1,
  { state = r.weighted({ made: 4, slept: 4, bare: 2 }), drop = .2, colour = r.pick(WOOL) } = {})
{
  const top = mattress(g, r, x0, x1, y, h, z0, z1, state === 'made' ? .4 : r.r(.5, 1))
  const cz = (z0 + z1) / 2
  const white = r.pick([[1, .96, .88], [.88, .9, .88], [.92, .86, .72]])
  const on = (x, z) => top(x, z)
  if (state === 'bare') {
    const s = r.r(.26, .34)
    folded(g, r, x1 - s, on(x1 - s, cz) - .01, cz, .44, .36, colour)
    g.set(FABRIC, white, { grow: .25 })
    pillow(g, r, x1 - s, on(x1 - s, cz) + .1, cz, r.r(-.2, .2))
    return
  }
  g.set(FABRIC, white, { grow: .25 })
  pillow(g, r, x0 + .27, on(x0 + .27, cz) - .012, cz, Math.PI / 2 + (state === 'made' ? r.r(-.06, .06) : r.r(-.5, .5)),
    Math.min(.58, z1 - z0 - .1))
  if (state === 'made') {
    blanket(g, r, top, x0 + .52, x1 + .005, z0, z1, { drop, colour })
  } else {
    const a = r.r(.35, .8)
    blanket(g, r, top, x0 + .5 + a, x1 - .02, z0 + .02, z1, { drop: drop * r.r(.7, 1.5), heap: r.r(.6, 1), colour })
  }
}

// One towel or sheet folded in three, all in one surface, the round edge to the front, .06 high
export function towel(g, r, x, y, z, w, d, t) {
  const n = g.n
  const a = r.r(-.03, .03)
  const h = .06
  const x0 = x - w / 2 + r.r(-.008, .008)
  const k = r.r(-.012, .012)
  const zf = z + d / 2 + k
  const zb = z - d / 2
  g.set(FABRIC, t.map(v => v * r.r(.92, 1.06)), { rust: 0, grow: 0 })
  const P = v =>
    v < .12
      ? [0, zb + (d - .02) * v / .12]
      : v > .88
      ? [h, zb + (d - .02) * (1 - v) / .12]
      : (q => [h * q, zf - .02 + .02 * Math.abs(Math.sin(q * 9.4248)) ** .6 * (1 - .25 * Math.abs(q * 2 - 1))])(
        (v - .12) / .76
      )
  g.sheet(3, 20, (u, v) => {
    const [b, c] = P(v)
    return [x0 + w * u, y + b + .004 * Math.sin(u * 3 + a * 90) * (b > .03 ? 1 : 0), c + a * (u - .5)]
  })
  for (let i = n; i < g.n; i++) {
    const [b, c] = P(g.uv[i * 2 + 1])
    g.uv[i * 2] *= w * 3
    g.uv[i * 2 + 1] = (b + c) * 3
  }
  for (const e of [0, 1]) {
    const X = x0 + w * e
    const q = [[X, y, zb], [X, y, zf - .012], [X, y + h, zf - .012], [X, y + h, zb]]
    if (!e) q.reverse()
    g.quad(...(e ? [q[1], q[0], q[3], q[2]] : [q[3], q[2], q[1], q[0]]), [e ? 1 : -1, 0, 0])
  }
}
