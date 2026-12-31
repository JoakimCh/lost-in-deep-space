// The big machine in the engine rooms and machine halls: a turbine along x. Air in at one end, burner cans in the
// middle, exhaust up through the ceiling at the other.
import { made } from './made.js'
import { M } from './geo.js'
import { Dice } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC } = M
const PAINT = [[.62, .72, .6], [.55, .66, .72], [.95, .78, .36], [.8, .78, .7]]
const BARE = [1, .98, .92]
const DARK = [.5, .5, .52]
const HEAT = [1.15, .82, .6]
export function turbine(...a) {
  return made('iron', turbine_, a)
}

function turbine_(c, L, R, { pipe, valve, gauge, lights, dangling }) {
  const { g, r } = c
  const y = R + .5
  const S = g.low ? 26 : 44
  const H = c.H
  const col = r.pick(PAINT)
  const skin = { rust: .3, grow: .12 }
  const bare = { rust: .22, grow: .08 }
  const X = t => -L / 2 + t * L
  // [radius, along x]
  const round = (x, prof) => {
    g.push().move(x, y, 0).rotZ(-Math.PI / 2).lathe(0, 0, 0, prof, S)
    g.pop()
  }
  const bolts = (x, q, n, s = .026) => {
    const m = g.low ? n >> 1 : n
    for (let i = 0; i < m; i++) {
      const a = (i + .5) / m * 6.283
      g.cyl([x, y + Math.sin(a) * q, Math.cos(a) * q], [x + .035, y + Math.sin(a) * q, Math.cos(a) * q], s, s, 6)
    }
  }
  const flange = (x, q) => {
    g.set(STEEL, BARE, bare)
    round(x - .045, [[q - .05, 0], [q + .085, 0], [q + .095, .012], [q + .095, .078], [q + .085, .09], [q - .05, .09]])
    bolts(x + .043, q + .045, 24)
  }
  const x1 = X(.1)
  const x2 = X(.42)
  const x3 = X(.58)
  const x4 = X(.86)
  const r1 = R * .96
  const r2 = R * .74
  const r3 = R * .84
  const r4 = R * .98
  // every shape throws the dice, and a phone draws fewer bolts
  const dice = g.rng
  g.rng = new Dice(r.i(0, 1e9))
  g.solid = true
  // the bed: two long beams, cross pieces, and a foot under every flange
  g.set(STEEL, DARK, { rust: .45, grow: .12 })
  for (const s of [-1, 1]) {
    g.slab(X(.02), .02, s * R * .62 - .09, X(.98), .06, s * R * .62 + .09, .006)
    g.slab(X(.02), .06, s * R * .62 - .02, X(.98), .26, s * R * .62 + .02, .004)
    g.slab(X(.02), .26, s * R * .62 - .09, X(.98), .3, s * R * .62 + .09, .006)
  }
  for (const [x, q] of [[x1, r1], [x2, r2], [x3, r3], [x4, r4]]) {
    const top = y - Math.sqrt(Math.max(.01, q * q - (R * .5) ** 2))
    g.slab(x - .14, .3, -R * .74, x + .14, .34, R * .74, .006)
    for (const s of [-1, 1]) {
      g.slab(x - .025, .34, s * R * .5 - .2, x + .025, top + .06, s * R * .5 + .2, .006)
      g.slab(x - .12, .34, s * R * .5 - .02, x + .12, top + .02, s * R * .5 + .02, .006)
    }
  }
  // the mouth, with a ring of still blades and a nose behind a coarse net
  g.set(PANEL, col, skin)
  round(X(0), [[r1 * .9, .5], [r1 * .93, .12], [r1 * 1.0, .03], [r1 * 1.07, 0], [r1 * 1.12, .03], [r1 * 1.1, .1], [
    r1 * 1.0,
    .3
  ], [r1, x1 - X(0)]])
  g.set(STEEL, [.09, .09, .1], bare)
  round(X(0) + .5, [[0, 0], [r1 * .92, 0]])
  g.set(STEEL, BARE, bare)
  round(X(0) + .08, [[0, 0], [.07, .015], [.15, .09], [.2, .2], [.22, .42]])
  const B = g.low ? 16 : 28
  for (let i = 0; i < B; i++) {
    g.push().move(X(0) + .3, y, 0).rotX(i / B * 6.283).rotY(.7)
    g.slab(-.005, .18, -.05, .005, r1 * .91, .05, .003)
    g.pop()
  }
  // compressor: stiffening ribs, and it narrows as the air is packed together
  const n = Math.max(5, Math.round((x2 - x1) / .3))
  const P = []
  for (let i = 0; i < n; i++) {
    const t = i / n
    const q = r1 + (r2 - r1) * t
    const a = t * (x2 - x1)
    const w = (x2 - x1) / n
    P.push([q, a + w * .28], [q + .05, a + w * .34], [q + .05, a + w * .62], [q - (r1 - r2) / n * .6, a + w * .68])
  }
  g.set(PANEL, col, skin)
  round(x1, [[r1, 0], ...P, [r2, x2 - x1]])
  // the seam along both sides where the upper half lifts off
  g.set(STEEL, BARE, bare)
  for (const s of [-1, 1]) {
    const m = 9
    for (let i = 0; i < m; i++) {
      const a = x1 + .06 + (x2 - x1 - .12) * i / m
      const b = x1 + .06 + (x2 - x1 - .12) * (i + 1) / m
      const q = r1 + (r2 - r1) * ((i + .5) / m)
      g.slab(a, y - .035, s > 0 ? q - .04 : -q - .12, b - .004, y + .035, s > 0 ? q + .12 : -q + .04, .005)
      g.cyl([(a + b) / 2, y - .06, s * (q + .08)], [(a + b) / 2, y + .06, s * (q + .08)], .02, .02, 6)
    }
  }
  // burners: cans round the waist, each with its own fuel line from the ring pipe
  g.set(PANEL, col.map(v => v * .8), skin)
  round(x2, [[r2, 0], [r3, .16], [r3, x3 - x2]])
  const cans = g.low ? 8 : 10
  const lc = x3 - x2 - .2
  for (let i = 0; i < cans; i++) {
    const a = (i + .5) / cans * 6.283
    const q = r3 + .07
    const Y = y + Math.sin(a) * q
    const Z = Math.cos(a) * q
    const k = [Math.sin(a), Math.cos(a)]
    g.set(PANEL, HEAT, { rust: .15, grow: .05 }).cyl([x2 + .12, Y, Z], [x2 + .12 + lc, Y, Z], .15, .17, 18)
    g.set(STEEL, BARE, bare).cyl([x2 + .09, Y, Z], [x2 + .125, Y, Z], .185, .185, 18)
    g.set(STEEL, [1.5, .85, .5], bare).tube([[x2 + .09, Y, Z], [x2 - .05, Y, Z], [x2 - .12, Y + k[0] * .1,
      Z + k[1] * .1], [x2 - .12, Y + k[0] * .2, Z + k[1] * .2]], .018, 7)
  }
  g.set(STEEL, [1.5, .85, .5], bare)
  {
    const q = r3 + .27
    g.tube(
      Array.from({ length: S + 1 }, (_, i) => [x2 - .12, y + Math.sin(i / S * 6.283) * q, Math.cos(i / S * 6.283) * q]),
      .026,
      7
    )
  }
  // the hot end, wrapped in blankets held by steel straps
  const f = r.r(0, 6)
  const hot = x4 - x3
  const n0 = g.n
  g.set(FABRIC, [.95, .9, .78], { rust: 0, grow: .08 }).sheet(S, 26, (u, v) => {
    const a = -u * 6.283
    const q = r3 + .02 + (r4 - r3) * v + .05 * Math.abs(Math.sin(v * Math.PI * 5)) ** .5 +
      .012 * Math.sin(a * 5 + f + v * 9) + .008 * Math.sin(a * 13 + v * 21)
    return [x3 + hot * v, y + Math.sin(a) * q, Math.cos(a) * q]
  })
  for (let i = n0; i < g.n; i++) {
    g.uv[i * 2] *= R * 6.283 / .8
    g.uv[i * 2 + 1] *= hot / .8
  }
  g.set(STEEL, BARE, bare)
  for (let i = 0; i <= 5; i++) {
    const q = r3 + (r4 - r3) * i / 5 + .035
    round(x3 + hot * i / 5 - .025, [[q - .03, 0], [q, 0], [q, .05], [q - .03, .05]])
    if (i && i < 5) {
      for (const s of [-1, 1]) {
        g.slab(x3 + hot * i / 5 - .035, y + q * .5, s * q * .88 - .035, x3 + hot * i / 5 + .035, y + q * .5 + .06,
          s * q * .88 + .035, .006)
      }
    }
  }
  // exhaust: a box that turns the gas upwards, and a duct through the ceiling
  const e = X(1)
  const d = R * .72
  g.set(PANEL, HEAT.map(v => v * .7), { rust: .5, grow: .08 })
  round(x4, [[r4, 0], [r4, .12], [R * .8, .2]])
  g.slab(x4 + .14, .34, -R * .86, e, y + R, R * .86, .05)
  g.slab(x4 + .22, y + R - .02, -d, e - .08, H, d, .02)
  g.set(STEEL, BARE, bare)
  for (const h of [y + R + .03, y + R + (H - y - R) * .55, H - .09]) {
    g.slab(x4 + .15, h, -d - .07, e - .01, h + .07, d + .07, .008)
  }
  for (const s of [-1, 1]) {
    g.set(PANEL, HEAT.map(v => v * .8), { rust: .4, grow: .08 }).slab(x4 + .28, y - .3, s * R * .86 - .015, e - .14,
      y + .3, s * R * .86 + .015, .008)
    g.set(STEEL, BARE, bare)
    for (const a of [x4 + .33, e - .19]) {
      for (const b of [-.25, .25]) {
        g.cyl([a, y + b, s * R * .86], [a, y + b, s * (R * .86 + .03)], .016, .016, 6)
      }
    }
  }
  for (const [x, q] of [[x1, r1], [x2, r2], [x3, r3], [x4, r4]]) flange(x, q)
  // small pipes: oil out of the bearings to a tank under it, air bled off up to the ceiling
  for (const [t, q] of [[.18, r1 * .93], [.36, r2 * 1.05], [.72, r4]]) {
    const x = X(t)
    const s = r.chance(.5) ? 1 : -1
    const o = s * (R + .3)
    const k = r.r(.045, .08)
    pipe(c, [[x, y + q * .5, s * q * .8], [x, y + q * .5, o], [x, H, o]], k,
      r.pick([DARK, [1.1, .7, .45], [.5, .7, .66]]))
    g.set(STEEL, BARE, bare).cyl([x, H - .03, o], [x, H, o], k * 2.1, k * 2.2, 16)
  }
  g.set(STEEL, [1.4, .85, .5], bare)
  for (const s of [-1, 1]) {
    g.tube([[x1 + .3, y - r1 * .9, s * .2], [x1 + .3, .5, s * .2], [x2, .44, s * .2], [x3 + .4, .44, s * .2], [x3 + .4,
      y - r3 * .95, s * .2]], .028, 8)
  }
  g.set(PANEL, col.map(v => v * .7), skin).slab(x2 - .4, .08, -.42, x2 + .5, .4, .42, .03)
  dangling(c, [X(.5), y + R * .3, R * 1.05], .8, 3)
  valve(c, X(.47), y - .1, R + .3, .18)
  g.set(STEEL, BARE, bare).cyl([X(.47), y - .1, r3], [X(.47), y - .1, R + .21], .045, .045, 12)
  g.set(PANEL, col, skin).slab(X(.3) - .32, y - .22, r1 * .8, X(.3) + .32, y + .3, R + .07, .02)
  for (let i = -1; i <= 1; i++) gauge(c, X(.3) + i * .19, y + .14, R + .11)
  lights(c, X(.3) - .16, y - .06, R + .075, 6, 1, .06, .06)
  g.rng = dice
  g.hit(0, y, 0, L, y * 2, R * 2)
  c.use('machine', [X(.3), 1.2, R + .3], { kind: r.pick(['power', 'heat']) })
}
