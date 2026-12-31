// The reactor: a bundle of rods standing in a cage from the vessel below to the drives above. Brightest low down; some
// of the rods have gone out.
import { made } from './made.js'
import { M } from './geo.js'
import { Dice } from '../lib/chance.js'

const { STEEL, PANEL, RUBBER, CERAMIC, GLOW } = M
const TAU = 6.28318
const CREAM = [.74, .72, .6]
const O = { rust: .55, grow: .08 }
const P = { rust: .42, grow: .06 }
const NO = { rust: .1, grow: 0 }
export function pile(...a) {
  return made('iron', pile_, a)
}

function pile_(c, R, { pipe, copper, yellow, dark }) {
  const { g, r, H } = c
  const was = [g.rng, g.solid]
  const seg = g.low ? 28 : 48
  const y0 = 2.62
  const y1 = H - 2.25
  const top = H - 2.45
  const at = (a, q, y) => [Math.cos(a) * q, y, Math.sin(a) * q]
  const ringAt = (q, y, n = seg) => Array.from({ length: n + 1 }, (_, i) => at(i / n * TAU, q, y))
  g.rng = new Dice(r.i(0, 1e9))
  const own = new Dice(r.i(0, 1e9))
  g.solid = false
  const bolts = (q, y, n, up) => {
    for (let i = 0; i < n; i++) {
      const p = at((i + .5) / n * TAU, q, y)
      g.cyl(p, [p[0], y + up * .035, p[2]], .024, .021, 6)
    }
  }
  // the vessel
  g.set(CERAMIC, [.5, .49, .45], { rust: .3, grow: .1, ex: 4 }).lathe(0, 0, 0, [[R * 1.68, 0], [R * 1.68, .2], [
    R * 1.64,
    .24
  ], [R * 1.42, .26]], seg)
  g.set(PANEL, yellow, P).lathe(0, .262, 0, [[R * 1.62, 0], [R * 1.52, .003]], seg)
  g.set(CERAMIC, CREAM.map(v => v * 1.1), { ...P, ex: 4 }).lathe(0, 0, 0, [[R * 1.4, .25], [R * 1.4, .34], [R * 1.33,
    .36], [R * 1.33, .98], [R * 1.28, 1.08], [R * 1.1, 1.2], [R * 1.05, 1.26], [R * 1.05, 2.12]], seg)
  g.set(STEEL, [.7, .7, .68], O).lathe(0, 0, 0, [[R * 1.05, 2.1], [R * 1.22, 2.12], [R * 1.22, 2.24], [R * 1.05,
    2.245]], seg).lathe(0, 0, 0, [[R * 1.05, 2.262], [R * 1.22, 2.266], [R * 1.22, 2.38], [R * 1.02, 2.4], [R * .92,
      2.52], [R * .92, y0], [R * .2, y0]], seg)
  g.set(STEEL, [1, .98, .92], O)
  bolts(R * 1.15, 2.384, 28, 1)
  bolts(R * 1.365, .35, 24, 1)
  // ribs
  for (let i = 0; i < 12; i++) {
    g.push().rotY((i + .5) / 12 * TAU)
    g.set(PANEL, CREAM.map(v => v * .92), P).slab(-.022, .36, R * 1.3, .022, 1.02, R * 1.45, .006).slab(-.018, 1.26,
      R * 1.03, .018, 2.1, R * 1.13, .005)
    g.pop()
  }
  // the ring main
  {
    const q = R * 1.27
    const y = 1.62
    g.set(PANEL, [.62, .2, .12], P).tube(ringAt(q, y), .075, 10)
    g.set(STEEL, [.8, .8, .76], O)
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + .26
      const p = at(a, q, y)
      const e = at(a + .035, q, y)
      const b = at(a, R * 1.03, y)
      g.cyl(p, e, .1, .1, 14)
      g.cyl(b, p, .04, .04, 10)
      g.cyl(b, at(a, R * 1.08, y), .085, .085, 14)
    }
  }
  {
    g.push().rotY(.05).move(0, .68, R * 1.32)
    g.set(STEEL, [.85, .85, .8], O).cyl([0, 0, 0], [0, 0, .07], .27, .27, 26).cyl([0, 0, .07], [0, 0, .11], .23, .21,
      26)
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU
      g.cyl([Math.cos(a) * .25, Math.sin(a) * .25, .07], [Math.cos(a) * .25, Math.sin(a) * .25, .09], .013, .012, 6)
    }
    g.set(PANEL, yellow, P).tube(
      Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * TAU) * .13, Math.sin(i / 20 * TAU) * .13, .18]),
      .012,
      7
    )
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU
      g.cyl([0, 0, .175], [Math.cos(a) * .13, Math.sin(a) * .13, .18], .009, .009, 6)
    }
    g.cyl([0, 0, .1], [0, 0, .195], .02, .018, 10)
    g.pop()
  }
  // the rods
  const N = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [R * .25, i / 6 * TAU]),
    ...Array.from({ length: 12 }, (_, i) => [R * .49, (i + .5) / 12 * TAU])]
  const hi = y1 - y0
  for (const [q, a] of N) {
    const dead = q && own.chance(.2)
    const [x, , z] = at(a, q, 0)
    const f = own.r(.75, 1)
    const n0 = g.n
    g.set(dead ? STEEL : GLOW, dead ? [.25, .27, .28] : [.3, .6, .7], dead ? O : { ex: 40, rust: 0, grow: 0 }).sheet(
      g.low ? 8 : 12,
      10,
      (u, v) => [x + Math.cos(-u * TAU) * R * .075, y0 + v * hi, z + Math.sin(-u * TAU) * R * .075]
    )
    if (!dead) {
      g.paint(n0, (u, v) => {
        const k = f * (.42 + .58 * Math.exp(-((v - .3) ** 2) * 7))
        return [.05 * k ** 3, .2 * k * k, .25 * k]
      })
    }
  }
  // what keeps them apart
  for (const t of [.02, .27, .52, .77, .98]) {
    const y = y0 + t * hi
    g.set(STEEL, [.5, .52, .52], { rust: .3, grow: 0 }).tube(ringAt(R * .6, y, seg >> 1), .016, 6).tube(
      ringAt(R * .37, y, seg >> 1),
      .01,
      5
    )
    for (let i = 0; i < 6; i++) {
      g.cyl(at(i / 6 * TAU, R * .08, y), at(i / 6 * TAU, R * .6, y), .009, .009, 5)
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + .2
    g.push().rotY(a)
    g.set(PANEL, CREAM, P).slab(-.07, y0 - .1, R * .8, .07, y1 + .1, R * .84, .008).slab(-.07, y0 - .1, R * .95, .07,
      y1 + .1, R * .99, .008).slab(-.014, y0 - .1, R * .82, .014, y1 + .1, R * .97, 0)
    g.pop()
  }
  g.set(STEEL, [.8, .8, .76], O)
  for (const t of [.25, .5, .75]) {
    for (const q of [.985, .81]) g.tube(ringAt(R * q, y0 + t * hi), .018, 7)
  }
  // and the drives above
  g.set(CERAMIC, CREAM.map(v => v * 1.1), { ...P, ex: 4 }).lathe(0, 0, 0, [[R * .2, y1], [R * .95, y1 + .01], [R * 1.02,
    y1 + .06], [R * 1.02, y1 + .8], [R * 1.16, y1 + .92], [R * 1.16, H]], seg)
  g.set(STEEL, [.7, .7, .68], O).lathe(0, 0, 0, [[R * 1.02, y1 + .3], [R * 1.12, y1 + .31], [R * 1.12, y1 + .42], [
    R * 1.02,
    y1 + .43
  ]], seg)
  g.set(STEEL, [1, .98, .92], O)
  bolts(R * 1.07, y1 + .31, 24, -1)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU
    g.set(STEEL, [.6, .6, .6], O).cyl(at(a, R * 1.24, y1 + 1), at(a, R * 1.24, H), .07, .07, 12)
    g.set(PANEL, yellow, P).cyl(at(a, R * 1.24, y1 + .96), at(a, R * 1.24, y1 + 1.04), .085, .085, 12)
  }
  g.hit(0, 1.2, 0, R * 3.3, 2.4, R * 3.3)
  g.solid = true
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + .35
    const q = R * r.r(1.95, 2.25)
    const low = r.chance(.6)
    const y = r.pick([.62, .86, 1.95])
    pipe(c, [at(a, R * (y > 1.2 ? .95 : 1.2), y), at(a, q, y), at(a, q, low ? 0 : H)], r.r(.045, .1),
      r.pick([dark, copper, yellow, [.5, .2, .14]]))
  }
  g.rng = was[0]
  g.solid = was[1]
}

export function slabtable(...a) {
  return made('iron', slabtable_, a)
}

// a steel table with a hollow top that runs down to a drain, a block for the head, and a hose
function slabtable_(c) {
  const { g, r } = c
  const a = 1.06
  const b = .4
  const was = g.solid
  g.solid = false
  const box = t => {
    const co = Math.cos(t)
    const si = Math.sin(t)
    const e = (Math.abs(co) ** 9 + Math.abs(si) ** 9) ** (-1 / 9)
    return [co * e, si * e]
  }
  g.set(STEEL, [1.25, 1.27, 1.3], { rust: .15, grow: .04 }).sheet(g.low ? 40 : 60, 9, (u, v) => {
    const [X, Z] = box(u * TAU)
    const k = Math.min(1, v / .8)
    const s = Math.max(0, (v - .8) / .2)
    const q = .06 + .94 * k * (.93 + .07 * s)
    const x = X * a * q * (s ? 1 : .985) + (1 - k) * .72
    const z = Z * b * q
    return [x, .855 + .012 * k * (1 - X * .4) + .07 * Math.sin(s * 1.5708), z]
  }).sheet(g.low ? 40 : 60, 4, (u, v) => {
    const [X, Z] = box(-u * TAU)
    const d = v < .4 ? .008 * Math.sin(v / .4 * 1.5708) : .008
    return [X * (a + d), .937 - (v < .4 ? .008 * (1 - Math.cos(v / .4 * 1.5708)) : .008 + (v - .4) / .6 * .1),
      Z * (b + d)]
  })
  g.set(RUBBER, [.03, .03, .03], NO).cyl([.72, .852, 0], [.72, .8565, 0], .034, .034, 14)
  g.set(STEEL, [1.3, 1.3, 1.3], NO)
  for (let i = -1; i < 2; i++) {
    g.slab(.69, .8565, i * .014 - .002, .75, .859, i * .014 + .002, 0)
  }
  // for the head
  g.set(CERAMIC, [.85, .85, .8], { rust: 0, grow: .06, ex: 4 }).slab(-.86, .868, -.12, -.7, .935, .12, .02)
  g.set(STEEL, [1.4, 1.4, 1.4], NO).tube([[1.0, .8, -.3], [1.0, 1.16, -.3], [.97, 1.22, -.3], [.86, 1.23, -.27], [.82,
    1.19, -.26]], .012, 8)
  g.set(RUBBER, [.45, .16, .12], NO).tube(Array.from({ length: 22 }, (_, i) => {
    const t = i / 21
    return [.82 - .5 * t + .04 * Math.sin(t * 9), t < .15 ? 1.19 - t / .15 * .31 : .879,
      -.26 + .34 * Math.sin(t * 5) * t]
  }), .011, 7)
  g.solid = was
}

// The steel thing in the corner of a cell: a basin over a bowl, one piece, nothing to unscrew
export function lavatory(...a) {
  return made('iron', lavatory_, a)
}

function lavatory_(c, x, open) {
  const { g } = c
  const was = [g.rng, g.solid]
  const q = g.low ? 20 : 30
  const IN = [1.15, 1.17, 1.2]
  const T = { rust: .28, grow: .06 }
  g.rng = new Dice(c.r.i(0, 1e9))
  g.solid = false
  g.push().move(x, 0, .04)
  g.set(STEEL, IN, T).slab(-.17, 0, 0, .17, .82, .2, .02).slab(-.2, .8, 0, .2, .835, .05, .008).slab(-.2, .8, .33, .2,
    .835, .36, .008).slab(-.2, .8, .04, -.17, .835, .34, .008).slab(.17, .8, .04, .2, .835, .34, .008)
  g.sheet(q, 7, (u, v) => {
    const a = u * TAU
    const co = Math.cos(a)
    const si = Math.sin(a)
    const e = (Math.abs(co) ** 5 + Math.abs(si) ** 5) ** -.2
    const k = v ** .6
    return [co * e * .175 * k, .7 + .125 * v ** 2.2, .19 + si * e * .15 * k]
  }).sheet(q, 5, (u, v) => {
    const a = -u * TAU
    const co = Math.cos(a)
    const si = Math.sin(a)
    const e = (Math.abs(co) ** 5 + Math.abs(si) ** 5) ** -.2
    const k = 1 - v * .75
    return [co * e * .19 * k, .815 - .2 * v ** .7, .19 + si * e * .165 * k]
  })
  g.set(RUBBER, [.03, .03, .03], NO).cyl([0, .7, .19], [0, .704, .19], .018, .018, 10)
  g.set(STEEL, [1.4, 1.4, 1.4], NO).tube([[0, .83, .03], [0, .9, .04], [0, .91, .09], [0, .885, .12]], .011, 7).cyl([.1,
    .83, .028], [.1, .85, .028], .016, .014, 10)
  const bowl = (y, k, f) => (u, v) => {
    const a = f * u * TAU
    const co = Math.cos(a)
    const si = Math.sin(a)
    const [Y, w] = y(v)
    return [co * .175 * w, Y, .4 + si * .235 * w * (si > 0 ? 1 : .8) - (1 - w) * .06]
  }
  g.set(STEEL, IN, T).sheet(q, 9, bowl(v => [.4 - .4 * v ** 1.1, 1 - .42 * Math.sin(v * 1.9) ** 1.4], 1, -1)).sheet(q,
    7, bowl(v => [.24 + .17 * v ** 1.6, .15 + .65 * v ** .7], 1, 1)).sheet(q, 3,
      bowl(v => [.41 + .01 * Math.sin(v * 3.14), .8 + .2 * v], 1, 1))
  g.set(RUBBER, [.05, .06, .055], NO).sheet(q, 2, bowl(v => [.262, .02 + .28 * v], 1, 1))
  if (open) {
    c.part([.1, .86, .035], 'flush', null, { mv: [-.1, 0, .355], rim: .41, sea: .2635, wide: .62, back: .11 })
  }
  g.hit(0, .42, .1, .4, .84, .2)
  g.hit(0, .2, .42, .36, .42, .42)
  g.pop()
  g.rng = was[0]
  g.solid = was[1]
}
