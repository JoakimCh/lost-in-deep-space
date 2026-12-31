// The ship from outside, seen once: a stretch of the hull round an open lock. Own dice (stream 345). x along the ship,
// y up, z out into space, the lock at the origin.
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor, numberOf } from '../lib/chance.js'

const { CERAMIC, STEEL, LAMP, GLOW, PANEL, RUBBER } = M
const TAU = Math.PI * 2
const P = { rust: .3, grow: 0, ex: 4 }
const S = { rust: .45, grow: 0 }
export const FLOODS = [[-7.2, 5.4, 1.5], [7.4, 5.2, 1.5]] // working lights on arms, still burning
const swell = y => -y * y / 520 // the side of the ship is a little round

export function hull(g, seed, low) {
  const r = diceFor('hull', seed)
  g.own(r)
  const X = low ? 130 : 210
  const Y = low ? 72 : 108
  const plate = (x0, y0, x1, y1, o) => {
    const a = swell(y0) + o
    const b = swell(y1) + o
    const n = [0, -(b - a), y1 - y0]
    const l = Math.hypot(...n)
    g.quad([x0, y0, a], [x1, y0, a], [x1, y1, b], [x0, y1, b], n.map(v => v / l))
  }
  // what shows between the plates
  g.set(CERAMIC, [.045, .047, .05], P)
  for (let y = -Y; y < Y; y += 6) {
    if (y === -6 || !y) {
      plate(-X, y, -1.3, y + 6, -.09)
      plate(1.3, y, X, y + 6, -.09)
    } else {
      plate(-X, y, X, y + 6, -.09)
    }
  }
  const lit = []
  for (let y = -Y; y < Y - .1; y += 3) {
    let x = -X + r.r(-3, 0)
    const belt = Math.abs((y / 3) % 8) === 3
    while (x < X) {
      const w = belt ? 8 : r.pick([4, 6, 6, 8, 10])
      const x1 = x + w
      const near = x < 2.1 && x1 > -2.1 && y < 1.6 && y + 3 > -1.6
      const win = !near && !belt && r.chance(.2)
      const t = (belt ? [.3, .13, .07] : r.chance(.07) ? [.2, .21, .23] : [.42, .44, .45]).map((v, i, a) =>
        v * a.k || v
      )
      const k = r.r(.8, 1.12)
      const o = r.chance(.1) ? .05 : 0
      g.set(CERAMIC, t.map(v => v * k), P)
      const e = .035
      if (near) {
        x = x1
        continue
      }
      if (win) { // plates round a row of windows
        plate(x + e, y + e, x1 - e, y + .95, o)
        plate(x + e, y + 2.25, x1 - e, y + 3 - e, o)
        const n = Math.max(1, Math.floor(w / 2))
        const on = r.chance(.45)
        for (let i = 0; i <= n; i++) {
          const a = x + e + (w - 2 * e) * i / n
          plate(Math.max(x + e, a - .28), y + .95, Math.min(x1 - e, a + .28), y + 2.25, o)
        }
        const c = r.pick([[.5, .36, .17], [.55, .42, .24], [.3, .42, .5], [.5, .2, .1]])
        for (let i = 0; i < n; i++) {
          const a = x + e + (w - 2 * e) * (i + .5) / n
          const b = on && r.chance(.7)
          g.set(GLOW, b ? c.map(v => v * r.r(.5, 1)) : [.01, .012, .014], { rust: 0, grow: 0 })
          plate(a - w / n / 2 + .28, y + .95, a + w / n / 2 - .28, y + 2.25, -.05)
        }
      } else {
        plate(x + e, y + e, x1 - e, y + 3 - e, o)
      }
      if (!win && !low && Math.abs(x) < 40 && Math.abs(y) < 24 && r.chance(.25)) {
        g.set(CERAMIC, t.map(v => v * .7), P)
        const a = x + r.r(.6, w - 1.4)
        const b = y + r.r(.5, 1.7)
        plate(a, b, a + .8, b + .7, o + .03)
      }
      x = x1
    }
  }
  // the plate the lock sits in
  {
    g.set(CERAMIC, [.42, .44, .45], P)
    const n = 40
    for (let i = 0; i < n; i++) {
      const p = q => {
        const a = q / n * TAU
        const c = Math.cos(a)
        const s = Math.sin(a)
        const k = Math.min(12.2 / Math.max(.001, Math.abs(c)), 3 / Math.max(.001, Math.abs(s)))
        return [[c * 1.4, s * 1.4, .03], [c * k, s * k, swell(s * k) + .03]]
      }
      const [a, A] = p(i)
      const [b, B] = p(i + 1)
      g.quad(a, A, B, b, [0, 0, 1])
    }
  }
  // the lock: collar, a short bright tunnel, and the leaf swung wide open
  g.set(PANEL, [1.3, .85, .15], { rust: .4, grow: 0 }).tube(
    Array.from({ length: 41 }, (_, i) => [Math.cos(i / 40 * TAU) * 1.3, Math.sin(i / 40 * TAU) * 1.3, .1]),
    .13,
    low ? 6 : 10
  )
  {
    g.set(CERAMIC, [.75, .76, .72], P)
    const n = 32
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU
      const b = (i + 1) / n * TAU
      const c = Math.cos(a) * 1.2
      const s = Math.sin(a) * 1.2
      const d = Math.cos(b) * 1.2
      const t = Math.sin(b) * 1.2
      const m = (a + b) / 2
      g.quad([c, s, .1], [d, t, .1], [d, t, -1.6], [c, s, -1.6], [-Math.cos(m), -Math.sin(m), 0])
    }
  }
  g.set(GLOW, [.42, .37, .27], { rust: 0, grow: 0 }).quad([-1.2, -1.2, -1.6], [1.2, -1.2, -1.6], [1.2, 1.2, -1.6], [
    -1.2,
    1.2,
    -1.6
  ], [0, 0, 1])
  g.set(RUBBER, [.3, .3, .3], S)
  for (const x of [-.8, .8]) g.slab(x - .16, -1.1, -1.58, x + .16, .75, -1.45, .02)
  g.set(CERAMIC, [.3, .3, .3], P).slab(-1.2, -1.2, -1.58, 1.2, -.95, -.9, .02)
  g.push().move(-1.42, 0, .2).rotY(-2.1)
  g.set(CERAMIC, [.62, .63, .6], P).cyl([1.3, 0, -.09], [1.3, 0, .09], 1.22, 1.22, 40)
  g.set(STEEL, [.9, .9, .9], S).tube(
    Array.from({ length: 25 }, (_, i) => [1.3 + Math.cos(i / 24 * TAU) * .3, Math.sin(i / 24 * TAU) * .3, .2]),
    .022,
    8
  )
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + .4
    g.cyl([1.3, 0, .16], [1.3 + Math.cos(a) * .3, Math.sin(a) * .3, .2], .014, .014, 6)
  }
  g.cyl([1.3, 0, .08], [1.3, 0, .2], .05, .05, 12)
  for (const y of [-.5, .5]) g.slab(-.12, y - .1, -.06, .3, y + .1, .06, .02)
  g.pop()
  // rungs, going down out of sight
  g.set(STEEL, [1.2, .9, .3], S)
  for (const s of [-1, 1]) {
    g.tube([[s * 2.4 - .35, -1.2, .02], [s * 2.4 - .35, -1.2, .22], [s * 2.4 - .35, 1.2, .22], [s * 2.4 - .35, 1.2,
      .02]], .022, 7)
  }
  for (let y = -13; y < -1.8; y += .42) {
    g.tube([[-.28, y, swell(y)], [-.28, y, swell(y) + .16], [.28, y, swell(y) + .16], [.28, y, swell(y)]], .016, 6)
  }
  const no = String(1 + numberOf('hull number', seed) % 48).padStart(2, '0')
  text(g, 'LOCK ' + no, 0, 1.95, .02, .5, [.42, .44, .45], { ink: 1, pad: .1 })
  for (const [x, y, z] of FLOODS) {
    const s = Math.sign(x)
    g.set(STEEL, [.5, .5, .5], S).tube([[x + s * .6, y + .5, swell(y)], [x + s * .4, y + .5, .8], [x, y, z]], .05, 8)
    g.push().move(x, y, z).rotY(-s * .6).rotX(.7)
    g.set(CERAMIC, [.2, .2, .2], P).slab(-.34, -.2, -.22, .34, .2, 0, .03)
    g.set(LAMP, [.85, .93, 1], { rust: 0, grow: 0, ex: 1 }).slab(-.29, -.15, 0, .29, .15, .012, .003)
    g.pop()
  }
  for (let i = 0; i < (low ? 5 : 10); i++) {
    const x = r.r(-X, X) * .8
    const y = r.r(-Y, Y) * .7
    if (Math.hypot(x, y) < 14) continue
    const z = swell(y)
    g.set(CERAMIC, [.3, .31, .32], P)
    if (r.chance(.5)) {
      const h = r.r(3, 8)
      g.cyl([x, y, z], [x, y, z + h], .12, .05, 8)
      for (let q = 1; q < 4; q++) {
        g.cyl([x - .9 + q * .15, y, z + h * q / 4], [x + .9 - q * .15, y, z + h * q / 4], .03, .03, 5)
      }
    } else {
      g.cyl([x, y, z], [x, y, z + 1.6], .16, .14, 8)
      g.push().move(x, y, z + 1.6).rotX(r.r(.5, 2.2)).rotZ(r.r(-.6, .6))
      g.lathe(0, 0, 0, [[0, 0], [.5, .06], [1, .24], [1.5, .56], [1.52, .6], [1, .3], [.5, .11], [0, .05]], 24)
      g.pop()
    }
  }
  // the frames of the ship
  for (let x = -192; x <= 192; x += 48) {
    if (Math.abs(x) > X) continue
    g.set(CERAMIC, [.24, .25, .26], P)
    for (let y = -Y; y < Y; y += 6) {
      const o = x === 0 ? 20 : 0
      const z = swell(y + 3)
      g.slab(x + o - .5, y, z - .3, x + o + .5, y + 5.94, z + .34, .05)
    }
  }
  g.back()
  return g
}

// What was not fastened down: goes out with him
export const LOOSE = 7

export function loose(g, i) {
  const O = { rust: 0, grow: 0 }
  g.solid = false
  if (i < 3) {
    g.set(M.PAPER, [1, .97, .88], { ...O, ex: i }).box(0, 0, 0, .21, .004, .29, .001)
  } else if (i === 3) {
    g.set(CERAMIC, [1.6, 1.5, 1.3], { ...O, ex: 2 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [.038, .012], [.04, .09],
      [.037, .092], [.034, .06], [0, .058]], 18)
  } else if (i === 4) {
    g.set(CERAMIC, [1.1, 1.08, .98], { ...O, ex: 4 }).tube([[0, 0, 0], [0, .1, .01], [0, .19, 0]], t =>
      .05 + .012 * Math.sin(t * 3), 12, true).tube([[-.05, .18, 0], [-.07, .24, .02]], .014, 8, true)
  } else if (i === 5) {
    g.set(RUBBER, [.5, .48, .45], O).tube([[0, .26, 0], [0, .1, 0], [0, .03, -.02], [0, .02, -.2]], t =>
      .062 - t * .014, 12, true)
  } else {
    g.set(M.STEEL, [1, 1, 1], O).box(0, 0, 0, .26, .03, .03, .006)
  }
  return g
}
