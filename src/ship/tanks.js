// Pressure tanks: a welded shell on three feet, with a manhole, a level glass, a drain cock and the line that goes away
// through the ceiling.
import { made } from './made.js'
import { M, V } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC } = M
const TAU = Math.PI * 2
const PAINT = [[.36, .42, .27], [.72, .54, .13], [.62, .64, .6], [.28, .38, .44], [.5, .17, .11], [.2, .24, .24]]
const IN = [['WATER', [.1, .22, .2]], ['COOLANT', [.06, .24, .13]], ['BRINE', [.2, .2, .15]], ['OIL', [.16, .09, .03]],
  ['GREY WATER', [.12, .13, .1]], ['FEED', [.2, .15, .05]]]
export function tank(...a) {
  return made('iron', tank_, a)
}

function tank_(c, x, { pipe, valve, gauge, rose }) { // upright, its middle .65 from the wall
  const { g } = c
  const r = diceFor('plant tank', c.seed, ...g.spot([x, 0, 0]))
  const R = r.r(.42, .53)
  const y0 = .3
  const h = Math.min(c.H - .75, 2.35)
  const Z = .65
  const t = r.pick(PAINT)
  const [name, juice] = r.pick(IN)
  const O = { rust: .55, grow: .16, ex: 4 }
  const S = { rust: .5, grow: .1 }
  const at = (a, y, q) => [x + Math.sin(a) * q, y, Z + Math.cos(a) * q]
  c.hold?.('water', x, h / 2 + .1, Z, R * 2, h - .3, R * 2)
  g.own(r)
  const dome = [[0, 0], [.35, .012], [.62, .04], [.82, .085], [.94, .14], [1, .21]]
  g.set(CERAMIC, t, O).lathe(x, 0, Z, [...dome.map(([a, b]) => [a * R, y0 + b]), [R, y0 + .24], [R, h * .55], [R,
    h - .24], ...dome.slice().reverse().map(([a, b]) => [a * R, h - b])], 36)
  // welds
  const hoop = (y, w, q) => g.tube(Array.from({ length: 37 }, (_, i) => at(i / 36 * TAU, y, q)), w, 5)
  g.set(CERAMIC, t.map(v => v * .8), O)
  for (const y of [y0 + .225, h * .52, h - .225]) hoop(y, .009, R + .001)
  g.tube([at(2.3, y0 + .23, R), at(2.3, h - .23, R)], .007, 5)
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + .55
    const p = at(a, 0, R * .84)
    g.set(STEEL, [.42, .42, .42], S).tube([[p[0], 0, p[2]], [p[0], y0 + .2, p[2]]], .038, 8)
    g.slab(p[0] - .075, 0, p[2] - .075, p[0] + .075, .014, p[2] + .075, .003)
    for (const s of [-1, 1]) {
      g.cyl([p[0] + s * .053, .014, p[2] + s * .05], [p[0] + s * .053, .028, p[2] + s * .05], .012, .012, 6)
    }
  }
  // the manhole
  {
    const y = h * .66
    const f = Z + R
    g.set(CERAMIC, t.map(v => v * .9), O).cyl([x, y, f - .07], [x, y, f + .045], .165, .165, 26)
    g.set(CERAMIC, t.map(v => v * .7), O).cyl([x, y, f + .045], [x, y, f + .062], .2, .2, 28).cyl([x, y, f + .066], [x,
      y, f + .084], .2, .195, 28).tube([[x - .06, y - .05, f + .08], [x - .06, y - .05, f + .12], [x + .06, y - .05,
        f + .12], [x + .06, y - .05, f + .08]], .009, 6)
    g.set(STEEL, [.5, .48, .44], S)
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU
      g.cyl([x + Math.cos(a) * .18, y + Math.sin(a) * .18, f + .082], [x + Math.cos(a) * .18, y + Math.sin(a) * .18,
        f + .098], .0125, .0125, 6)
    }
  }
  // how much is left
  {
    const a = .82
    const lo = y0 + .32
    const hi = h * .82
    const lev = lo + (hi - lo) * r.r(.1, .75)
    const p = q => at(a, q, R + .075)
    g.set(STEEL, [1.2, 1.15, 1], { rust: .25 })
    for (const q of [lo, hi]) {
      g.cyl(at(a, q, R - .02), p(q), .014, .014, 8).cyl([p(q)[0], q - .03, p(q)[2]], [p(q)[0], q + .03, p(q)[2]], .021,
        .021, 10)
    }
    g.set(CERAMIC, juice, { rust: 0, grow: 0, ex: 2 }).cyl(p(lo + .02), p(lev), .0125, .0125, 10)
    g.set(CERAMIC, [.5, .53, .5], { rust: 0, grow: 0, ex: 2 }).cyl(p(lev), p(hi - .02), .0125, .0125, 10)
    g.set(STEEL, [.9, .88, .8], { rust: .2 })
    for (const q of [-.02, .02]) {
      const b = at(a + q / R, 0, R + .076)
      g.cyl([b[0], lo, b[2]], [b[0], hi, b[2]], .004, .004, 5, false)
    }
  }
  {
    const f = Z + R
    const y = y0 + .3
    g.set(STEEL, [.7, .68, .64], S).cyl([x, y, f - .04], [x, y, f + .12], .028, .028, 12).cyl([x, y, f + .005], [x, y,
      f + .02], .055, .055, 16).blob(x, y, f + .12, .045, .05, .045, 12, 0).tube([[x, y, f + .12], [x, y - .1, f + .13],
        [x, y - .16, f + .13]], .022, 9)
    g.push().move(x, y + .1, f + .12).rotX(-Math.PI / 2)
    valve({ g }, 0, 0, 0, .07)
    g.pop()
  }
  {
    const from = g.n
    const H = .1
    const o = g.pt([x, 0, Z])
    const z = g.pt([x, 0, Z + 1]).map((v, i) => v - o[i])
    const X = g.pt([x + 1, 0, Z]).map((v, i) => v - o[i])
    const lum = t[0] + t[1] + t[2] > 1.15
    g.push().move(x, h * .4, Z)
    text(g, name, 0, 0, 0, H, t.map(v => v * (lum ? .8 : .3)), { ink: lum ? 1 : 0, pad: .25 })
    g.pop()
    for (let i = from; i < g.n; i++) {
      const p = [0, 1, 2].map(q => g.pos[i * 3 + q] - o[q])
      const a = V.dot(p, X) / R
      for (const q of [0, 2]) {
        g.pos[i * 3 + q] = o[q] + (X[q] * Math.sin(a) + z[q] * Math.cos(a)) * (R + .004)
      }
    }
  }
  {
    const p = at(-.75, h * .8, R + .05)
    g.set(STEEL, [.9, .88, .8], S).cyl(at(-.75, h * .8, R - .02), p, .014, .014, 8).cyl([p[0], p[1], p[2]], [p[0],
      p[1] + .06, p[2]], .012, .012, 8)
    gauge(c, p[0], p[1] + .12, p[2] + .03)
  }
  g.set(STEEL, [.7, .68, .64], S).cyl([x, h - .02, Z], [x, h + .05, Z], .1, .1, 18).cyl([x, h + .055, Z], [x, h + .08,
    Z], .1, .1, 18)
  pipe(c, [[x, h + .05, Z], [x, c.H - .25, Z], [x, c.H - .25, .05]], .06)
  rose(g, x, c.H - .25, .055, .1)
  g.back()
  g.hit(x, 1, Z, R * 1.8, 2.2, R * 1.8)
}
