// The laundry's folding table: stacks folded in three, a shirt somebody got halfway with, odd socks waiting for the
// other one, and a canvas cart.
import { M } from './geo.js'
import { towel } from './lock.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, FABRIC, TIMBER } = M
const TAU = Math.PI * 2
const C = { rust: .3, grow: .14, ex: 4 }
const N = { rust: .3, grow: .05 }
const NO = { rust: 0, grow: .05 }
const CHROME = [1.35, 1.35, 1.32]
const WASH = [[1.5, 1.46, 1.34], [1.5, 1.46, 1.34], [.8, 1, 1.12], [1.15, .72, .58], [.78, .98, .78], [.42, .5, .68]]

const cloth = (g, t, nu, nv, f, k = 3) => {
  const n = g.n
  g.set(FABRIC, t, NO).sheet(nu, nv, f)
  return g.laid(n, k)
}

// thrown down: a heap of folds, radius R, on y
function crumple(g, r, x, y, z, R, h, t) {
  const p = r.r(0, 6)
  const q = r.r(0, 6)
  const e = r.r(.75, 1)
  const n = r.i(3, 5)
  cloth(g, t, 26, 9, (u, v) => {
    const a = -u * TAU
    const s = 1 - v
    const w = s * (1 + .13 * Math.sin(a * 2 + p) + .07 * Math.sin(a * n + q))
    return [x + Math.cos(a) * w * R, y + h * (1 - s ** 3.5) * (.8 + .2 * Math.sin(a * 2 + q) * s) +
      h * .26 * Math.sin(Math.cos(a) * s * 6 + Math.sin(a) * s * 3 + p) * (1 - s ** 4) +
      h * .13 * Math.sin(Math.sin(a) * s * 13 - Math.cos(a) * s * 5 + q) * (1 - s ** 4), z + Math.sin(a) * w * R * e]
  })
}

function sock(g, r, x, y, z, t) { // flat, toe to the right
  const k = r.r(.92, 1.05)
  const P = v =>
    v < .5
      ? [0, -.13 + v * .4]
      : [Math.sin(Math.min(1, (v - .5) * 3) * 1.45) * .045 + Math.max(0, v - .8) * .55,
        .07 + Math.sin(Math.min(1, (v - .5) * 3) * 1.5708) * .045]
  cloth(g, t, 5, 18, (u, v) => {
    const [a, b] = P(v)
    const [c, d] = P(Math.min(1, v + .01))
    const [e, f] = P(Math.max(0, v - .01))
    const l = Math.hypot(c - e, d - f) || 1
    const w = .042 * (v > .93 ? Math.sqrt(Math.max(.02, 1 - ((v - .93) / .07) ** 2)) : 1)
    const s = (.5 - u) * 2
    return [x + (a - (d - f) / l * -s * w) * k, y + .008 * (1 - Math.abs(s) ** 4), z + (b + (c - e) / l * -s * w) * k]
  }, 5)
}

function shirt(g, r, x, y, z, t) { // on its back, one sleeve folded in already
  const ph = r.r(0, 6)
  const wrinkle = (a, b) => .004 * Math.sin(a * 22 + b * 9 + ph) * Math.sin(b * 17 + ph)
  const arm = (s, len, turn, y0) => {
    const c = Math.cos(turn)
    const d = Math.sin(turn)
    cloth(g, t, 7, 10, (u, v) => {
      const l = v * len
      const w = (.085 - .03 * v) * (u - .5) * 2
      const X = s * (.2 + l * c - w * d * s)
      const Z = -.22 + l * d + w * c * s
      return [x + X, y + y0 + .014 * (1 - Math.abs(u * 2 - 1) ** 5) + wrinkle(X, Z), z + Z]
    }, 4)
  }
  arm(1, .5, .75, 0)
  cloth(g, t, 16, 16, (u, v) => {
    const q = (u - .5) * 2
    const w = .235 - .012 * Math.sin(v * Math.PI)
    const top = Math.abs(q) < .3 ? .02 * (1 - (q / .3) ** 2) : -.05 * (Math.abs(q) - .3)
    const Z = .33 - v * (.63 + top)
    return [x + q * w, y + .02 * (1 - Math.abs(q) ** 8) + wrinkle(q * .3, Z), z + Z]
  }, 4)
  arm(-1, -.36, -.5, .02)
  g.set(FABRIC, t.map(v => v * .8), NO).slab(x - .014, y + .02, z - .26, x + .014, y + .0245, z + .31, .001)
  g.set(CERAMIC, [.95, .93, .86], { ...NO, ex: 2 })
  for (let i = 0; i < 6; i++) {
    g.cyl([x, y + .024, z - .22 + i * .095], [x, y + .0265, z - .22 + i * .095], .0055, .0055, 8)
  }
  g.set(FABRIC, t, NO)
  for (const s of [-1, 1]) {
    g.push().move(x + s * .04, y + .024, z - .275).rotY(s * -.6).slab(-.045, 0, -.022, .045, .008, .022, .004).pop()
  }
}

export function cart(c, r) { // canvas in a steel frame, on castors
  const { g } = c
  const t = r.pick([[.95, .9, .74], [.5, .62, .7], [.66, .7, .52]])
  const w = .4
  const d = .28
  const e = v => Math.sign(v) * Math.abs(v) ** .55
  const n0 = g.n
  g.set(FABRIC, t, { rust: .2, grow: .08 }).sheet(36, 9, (u, v) => {
    const a = -u * TAU
    const k = .86 + .14 * v + .035 * Math.sin(v * Math.PI) * (1 + .5 * Math.sin(a * 5))
    return [e(Math.cos(a)) * w * k, .2 + v * .6, e(Math.sin(a)) * d * k]
  })
  g.weave(n0, 7, 2.4)
  // and its inside
  {
    const n = g.n
    g.sheet(36, 3, (u, v) => {
      const a = u * TAU
      const k = .94 + .05 * v
      return [e(Math.cos(a)) * w * k, .56 + v * .24, e(Math.sin(a)) * d * k]
    })
    g.weave(n, 7, 1)
  }
  const rim = Array.from({ length: 29 }, (_, i) => {
    const a = i / 28 * TAU
    return [e(Math.cos(a)) * (w + .008), .8, e(Math.sin(a)) * (d + .008)]
  })
  g.set(STEEL, CHROME, N).tube(rim, .013, 7)
  g.slab(-w * .86, .165, -d * .86, w * .86, .2, d * .86, .01)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      const x = s * w * .8
      const z = q * d * .8
      g.set(STEEL, CHROME, N).cyl([x, .1, z], [x, .17, z], .01, .01, 7).slab(x - .02, .05, z - .024, x + .02, .105,
        z - .02, .001).slab(x - .02, .05, z + .02, x + .02, .105, z + .024, .001)
      g.set(RUBBER, [.25, .25, .26], NO).cyl([x, .045, z - .015], [x, .045, z + .015], .045, .045, 14)
    }
  }
  text(g, 'LAUNDRY', 0, .55, d * 1.045, .075, [.5, .48, .42], { ink: 1, pad: .02 })
  const heap = r.i(3, 5)
  crumple(g, r, 0, .62, 0, .36, .1, r.pick(WASH))
  for (let i = 0; i < heap; i++) {
    crumple(g, r, r.r(-.17, .17), .68 + i * .022, r.r(-.08, .08), r.r(.15, .21), r.r(.08, .13), r.pick(WASH))
  }
  // one that did not go all the way in
  const x = r.r(-.18, .12)
  const k = r.pick(WASH)
  const ph = r.r(0, 6)
  const hangs = (u, v) => {
    const s = Math.min(1, v * 2.2)
    const q = Math.max(0, v - .4545) / .5455
    return [x + (u - .5) * .24 + .012 * Math.sin(v * 7 + ph), .775 + .045 * Math.sin(s * 2.4) - q * .3,
      .1 + s * (d - .075) + .012 * Math.sin(u * 14 + ph) * q + .02 * Math.sin(q * 1.6)]
  }
  {
    const n = g.n
    g.set(FABRIC, k, NO).sheet(12, 14, (u, v) => hangs(1 - u, v))
    g.weave(n, .8, 1.6)
  }
  g.hit(0, .42, 0, .86, .84, .62)
}

export function folding(c, a) { // the table lies along x, a = half its length
  const { g } = c
  const r = diceFor('folding table', c.seed)
  const Y = .9
  const D = .48
  g.own(r, c)
  g.set(CERAMIC, r.pick([[.88, .87, .8], [.62, .74, .74], [.86, .8, .64]]), C).slab(-a, Y - .032, -D, a, Y, D, .008)
  g.set(STEEL, CHROME, N)
  for (const z of [-D, D]) {
    g.slab(-a + .004, Y - .028, z - .004, a - .004, Y - .006, z + .004, .002)
  }
  for (const x of [-a, a]) {
    g.slab(x - .004, Y - .028, -D + .004, x + .004, Y - .006, D - .004, .002)
  }
  const X = a - .1
  const Z = D - .07
  g.set(CERAMIC, [.5, .54, .55], C)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      g.slab(s * X - .02, .02, q * Z - .02, s * X + .02, Y - .032, q * Z + .02, .005)
    }
  }
  for (const q of [-1, 1]) {
    g.slab(-X, Y - .085, q * Z - .012, X, Y - .032, q * Z + .012, .003).slab(-X, .2, q * Z - .012, X, .235,
      q * Z + .012, .003)
  }
  for (const s of [-1, 1]) {
    g.slab(s * X - .012, Y - .085, -Z, s * X + .012, Y - .032, Z, .003).slab(s * X - .012, .2, -Z, s * X + .012, .235,
      Z, .003)
  }
  g.set(RUBBER, [.25, .25, .25], NO)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) g.cyl([s * X, 0, q * Z], [s * X, .022, q * Z], .026, .022, 10)
  }
  g.set(TIMBER, [1.35, 1.08, .74], { rust: .1, grow: .08 })
  for (let i = 0; i < 7; i++) {
    const z = -Z + .05 + i * (Z * 2 - .1) / 6
    g.slab(-X - .01, .235, z - .045, X + .01, .253, z + .045, .003)
  }
  const stack = (x, y, z, n, w = .27, d = .36) => {
    const t = r.pick(WASH)
    const back = r.chance(.5)
    g.push().move(x, y, z).rotY((back ? Math.PI : 0) + r.r(-.07, .07))
    for (let i = 0; i < n; i++) {
      const k = r.chance(.75) ? t : r.pick(WASH)
      towel(g, r, 0, i * .062, 0, w, d, k)
      g.slab(-w / 2 + .012, i * .062 + .005, -d / 2 - .003, w / 2 - .012, i * .062 + .055, -d / 2 + .03, .008)
    }
    g.pop()
  }
  // along the table: finished at one end, the work in the middle, what is left over at the other
  const f = r.chance(.5) ? 1 : -1
  const end = a - .26
  stack(f * end, Y, -.2, r.i(3, 6))
  stack(f * end, Y, .21, r.i(1, 4))
  if (a > 1.2) stack(f * (end - .36), Y, -.2, r.i(1, 4))
  g.push().move(f * (a > 1.2 ? .22 : .1), Y + .001, .08).rotY(r.r(-.12, .12))
  shirt(g, r, 0, 0, 0, r.pick([[.42, .6, .85], [.9, .42, .32], [.5, .68, .48]]))
  g.pop()
  const odd = r.i(3, a > 1.2 ? 5 : 3)
  for (let i = 0; i < odd; i++) {
    g.push().move(-f * (a - .15 - i * .175), Y + .001, .27).rotY(r.r(-.1, .1))
    sock(g, r, 0, 0, 0, r.pick([[.5, .52, .58], [.9, .3, .22], [.2, .22, .3], [.32, .5, .42], [.95, .75, .3]]))
    g.pop()
  }
  crumple(g, r, -f * (a - .36), Y, -.2, .24, .1, r.pick(WASH))
  crumple(g, r, -f * (a - .46), Y + .03, -.14, .16, .09, r.pick(WASH))
  stack(-X + .3, .253, 0, r.i(3, 6), .34, .5)
  stack(X - .3, .253, 0, r.i(2, 5), .34, .5)
  {
    const t = r.pick([[.2, .42, .62], [.75, .24, .14], [.24, .5, .34]])
    g.push().move(r.r(-.12, .12), .253, .1).rotY(r.r(-.4, .4))
    g.set(CERAMIC, t, { rust: .1, grow: .06, ex: 4 }).slab(-.1, 0, -.055, .1, .27, .055, .004)
    for (const q of [0, Math.PI]) {
      g.push().rotY(q)
      text(g, 'SOAP', 0, .17, .0565, .07, t, { ink: 2, pad: .01 })
      g.pop()
    }
    g.pop()
  }
  g.back()
  g.hit(0, Y / 2, 0, a * 2, Y, D * 2)
  c.surf([-f * .1, Y + .01, -.3])
  c.use('look', [-f * (a - .35), Y + .05, .3], { what: 'folding', label: 'The folding table' })
}
