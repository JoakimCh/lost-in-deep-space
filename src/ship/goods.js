// Things that are only kept: sacks on a pallet, carpets rolled up, tins of paint, and something under a tarpaulin that
// nobody has lifted for a long time.
import { M } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { cushion } from './cushion.js'
import { text } from './signs.js'

const { STEEL, FABRIC, CERAMIC, TIMBER, DIRT } = M
const WOOD = [1.25, .95, .62]
const O = { rust: .3, grow: .15 }
const NO = { rust: 0, grow: .15 }
const TAU = 6.2832

const ss = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function pallet(g, w, z0, z1) {
  g.set(TIMBER, WOOD.map(v => v * .85), O)
  for (const x of [-w / 2 + .05, 0, w / 2 - .05]) {
    g.slab(x - .05, 0, z0, x + .05, .09, z1, .005)
  }
  const n = Math.round((z1 - z0) / .14)
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + .5) * (z1 - z0) / n
    g.slab(-w / 2, .09, z - .05, w / 2, .112, z + .05, .004)
  }
}

Object.assign(PROPS, alone({
  sacks(c) {
    const { g, r } = c
    const [name, seed] = r.pick([['SEED BARLEY', [1.5, 1.1, .5]], ['SEED OATS', [1.5, 1.25, .75]], ['PEAT', [.3, .2,
      .13]], ['BONE MEAL', [1.4, 1.35, 1.2]], ['SALT', [1.7, 1.7, 1.7]]])
    const jute = r.pick([[.72, .56, .36], [.8, .7, .52], [.62, .54, .42]])
    const rows = r.i(2, 4)
    pallet(g, 1.5, .1, 1)
    let y = .11
    const sack = (x, y, z, a, t = 0) => {
      g.push().move(x, y, z).rotY(a).rotX(t)
      g.set(FABRIC, jute.map(v => v * r.r(.85, 1.1)), NO)
      cushion(g, r, .7, .2, .42, { R: .095, crown: .03, sag: r.r(0, .035), nu: 14, nv: 11 })
      for (const s of [-1, 1]) {
        for (const q of [-1, 1]) g.blob(s * .33, .1, q * .17, .045, .03, .03, 7, .1)
      }
      text(g, name, 0, .1, .2125, .055, [.12, .1, .08], { ink: 1, width: .45, pad: 0 })
      c.hold?.('grain', 0, .1, 0, .68, .19, .4)
      g.pop()
    }
    for (let j = 0; j < rows; j++) {
      if (j & 1) {
        for (const x of [-.5, 0, .5]) sack(x, y, .55, 1.5708 + r.r(-.06, .06))
      } else {
        for (const x of [-.37, .37]) {
          for (const z of [.32, .77]) sack(x + r.r(-.02, .02), y, z, r.r(-.06, .06))
        }
      }
      y += .185
    }
    if (r.chance(.6)) { sack(r.r(-.3, .3), y, .5, r.r(-.6, .6)) }
    g.solid = false
    if (r.chance(.6)) {
      const x = r.r(-.5, .5)
      g.set(name === 'PEAT' ? DIRT : CERAMIC, seed.map(v => v * .55), { rust: 0, grow: .1,
        ex: name === 'PEAT' ? 0 : 4 }).lathe(x, .001, 1.14, [[.26, 0], [.17, .035], [.07, .085], [0, .1]], 18)
      for (let i = 0; i < 26; i++) {
        const a = r.r(0, TAU)
        const q = .2 + r.f() ** 2 * .45
        g.blob(x + Math.cos(a) * q, .004, 1.14 + Math.abs(Math.sin(a)) * q * .8, .008, .005, .006, 5, 0)
      }
    }
    g.solid = true
    g.hit(0, y / 2, .55, 1.5, y, .92)
    c.surf([.1, y + .04, .75])
  },
  rolls(c) { // carpets and canvas, stood on end against the wall
    const { g, r } = c
    const n = r.i(5, 8)
    g.set(STEEL, [.9, .88, .82], O).cyl([-1.2, 1.15, .52], [1.2, 1.15, .52], .014, .014, 7)
    for (const x of [-1.2, 1.2]) g.tube([[x, 1.15, 0], [x, 1.15, .52]], .014, 7)
    let x = -1.05
    // the loose edge
    for (let i = 0; i < n && x < 1.05; i++) {
      const R = r.r(.07, .125)
      const h = r.r(1.5, 2.25)
      const z = .2 + R + r.r(0, .06)
      const t = r.pick([[.5, .14, .12], [.2, .3, .42], [.62, .55, .4], [.24, .34, .24], [.5, .38, .2], [.75, .72, .64]])
      x += R
      g.push().move(x, 0, z).rotX(-.075).rotZ(r.r(-.03, .03))
      g.set(M.CARPET, t, NO).cyl([0, 0, 0], [0, h, 0], R, R * 1.02, 22)
      g.slab(R * .55, .005, R * .5, R * .72, h - .005, R * 1.03, .006)
      // and how it was rolled
      g.set(FABRIC, t.map(v => v * .45), NO)
      {
        const m = g.low ? 26 : 52
        const turns = 3.5
        g.tube(Array.from({ length: m + 1 }, (_, q) => {
          const a = q / m * turns * TAU
          const k = R * (.12 + .84 * q / m)
          return [Math.cos(a) * k, h + .002, Math.sin(a) * k]
        }), .0045, 4)
      }
      g.set(FABRIC, [.85, .78, .6], NO)
      for (const y of [h * .25, h * .72]) {
        g.tube(
          Array.from({ length: 19 },
            (_,
              q) => [Math.cos(q / 18 * TAU) * (R * 1.03 + .004), y + .008 * Math.sin(q / 18 * TAU + i),
              Math.sin(q / 18 * TAU) * (R * 1.03 + .004)]),
          .006,
          5
        )
      }
      g.pop()
      x += R + r.r(.01, .06)
    }
    g.hit(0, 1, .27, 2.4, 2, .5)
  },
  tins(c) { // paint for a ship that was painted end to end every eleven years
    const { g, r } = c
    const cols = [[.5, .62, .58], [.86, .66, .24], [.7, .2, .14], [.85, .84, .78], [.3, .42, .52]]
    const tin = (x, y, z, open = 0) => {
      const t = r.pick(cols)
      const a = r.r(0, TAU)
      const R = .085
      g.push().move(x, y, z).rotY(a)
      g.set(STEEL, [1.25, 1.24, 1.2], { rust: .3, grow: .06 }).lathe(0, 0, 0, [[0, 0], [R - .004, 0], [R, .004], [R,
        .006], [R - .003, .01], [R - .003, .188], [R + .001, .192], [R + .001, .2],
        ...open ? [[R - .012, .2], [R - .012, .12], [0, .12]] : [[R - .014, .2], [R - .016, .194], [0, .194]]], 22)
      g.set(CERAMIC, t.map(v => v * 1.1), { rust: 0, grow: .06, ex: 4 }).lathe(0, .03, 0, [[R - .001, 0], [R - .001,
        .13]], 22)
      if (open) g.cyl([0, .121, 0], [0, .123, 0], R - .013, R - .013, 20)
      for (let q = r.i(0, 3); q--;) {
        const b = r.r(-1, 1)
        const l = r.r(.03, .15)
        g.push().rotY(b)
        g.slab(-.006, .198 - l, R - .001, .006, .199, R + .003, .002)
        g.blob(0, .198 - l, R + .001, .008, .011, .004, 7, 0)
        g.pop()
      }
      g.set(STEEL, [1.3, 1.3, 1.3], O).tube(
        Array.from({ length: 11 },
          (_,
            q) => [Math.cos(q / 10 * Math.PI) * (R + .004), .15 - Math.sin(q / 10 * Math.PI) * .1,
            Math.sin(q / 10 * Math.PI) * .03 + R * .55 * Math.sin(q / 10 * Math.PI)]),
        .002,
        4
      )
      g.pop()
    }
    g.set(STEEL, [.7, .72, .7], O)
    for (const x of [-1.05, 0, 1.05]) {
      for (const z of [.07, .5]) g.slab(x - .018, 0, z - .018, x + .018, 1.35, z + .018, .003)
    }
    g.set(TIMBER, WOOD, O)
    for (const y of [.12, .54, .96]) {
      g.slab(-1.08, y, .05, 1.08, y + .028, .52, .005)
      for (let x = -.93; x < .95; x += .205) {
        for (const z of [.16, .385]) {
          if (r.chance(.8)) {
            tin(x + r.r(-.01, .01), y + .028, z)
            if (y < .9 && r.chance(.35)) continue
          }
        }
      }
    }
    for (let i = r.i(1, 3); i--;) tin(r.r(-.9, .9), .001, .72 + r.r(0, .12), 1)
    {
      const x = r.r(-.5, .5)
      g.push().move(x, .012, .82).rotY(r.r(0, 3))
      g.set(TIMBER, [1.4, .95, .5], NO).slab(-.13, 0, -.012, .02, .016, .012, .006)
      g.set(STEEL, [1.2, 1.2, 1.2], O).slab(.02, 0, -.028, .06, .014, .028, .002)
      g.set(FABRIC, r.pick(cols).map(v => v * .7), NO).slab(.06, .001, -.027, .12, .012, .027, .004)
      g.pop()
    }
    g.hit(0, .68, .28, 2.2, 1.36, .5)
    c.surf([.4, .995, .47])
  },
  tarp(c) { // whatever it is, it was worth covering
    const { g, r } = c
    const t = r.pick([[.36, .42, .34], [.3, .38, .46], [.62, .54, .36]])
    const B = [[-.62, r.r(.35, .5), r.r(.7, 1.25)], [r.r(-.1, .15), r.r(.3, .45), r.r(1, 1.65)], [.66, r.r(.3, .42),
      r.r(.5, 1.1)]]
    const ph = [r.r(0, 6), r.r(0, 6), r.r(0, 6)]
    const W = 1.32
    const top = x => {
      let h = 0
      for (const [m, w, y] of B) {
        h = Math.max(h, y * (1 - ss(w * .85, w + .28, Math.abs(x - m)) * .9))
      }
      const e = 1 - ss(W - .32, W - .02, Math.abs(x))
      return Math.max(.012, h * e)
    }
    const slack = x => (top(x - .09) + 2 * top(x) + top(x + .09)) / 4
    const n0 = g.n
    const crease = (x, s) =>
      .016 * (1 - Math.abs(Math.sin(x * 5 + s * 7 + ph[0])) * 1.7) +
      .011 * (1 - Math.abs(Math.sin(x * 9 - s * 11 + ph[1])) * 1.7)
    g.set(FABRIC, t, { rust: 0, grow: .22 }).sheet(64, 34, (u, v) => {
      const x = (1 - u * 2) * W
      const h = slack(x)
      const D = .74 + .08 * Math.sin(x * 2 + ph[0])
      const f = .5 + .5 * Math.sin(x * 9 + ph[1] + Math.sin(x * 4) * 1.4)
      const f2 = Math.sin(x * 23 + ph[2])
      if (v < .42) {
        const s = v / .42
        return [x, h - .02 * Math.sin(s * 3.14) * (.5 + f) + .006 * f2 * s + crease(x, s) * Math.min(1, h * 4),
          .06 + (D - .06) * s]
      }
      const s = (v - .42) / .58
      const y = h * (1 - ss(0, 1, s) * .15 - s * .85)
      const out = s * s * (.1 + .1 * f) + .035 * f * s + .012 * f2 * s
      return [x * (1 + s * .03), Math.max(.008 + .01 * f * (s > .97 ? 1 : 0), y),
        D + .05 * Math.sin(Math.min(1, s * 6) * 1.5708) + out + crease(x, 1 + s) * (1 - s) * .8]
    })
    for (let i = n0; i < g.n; i++) {
      g.uv[i * 2] *= 9
      g.uv[i * 2 + 1] *= 7
    }
    // roped down
    g.set(FABRIC, [.95, .85, .6], NO)
    for (const x of [-.55, .5]) {
      const h = slack(x)
      g.tube([[x, h * .5, .05], [x, h + .012, .1], [x + .01, h + .004, .45], [x, h + .01, .77], [x + .02, h * .72, .86],
        [x, h * .35, .92], [x + .03, .02, 1]], .009, 6)
    }
    const m = Math.max(...B.map(b => b[2]))
    g.hit(0, m * .42, .45, 2.2, m * .84, .84)
    c.use('look', [0, Math.min(1.1, m * .7), .8], { what: 'tarp', label: 'Something under a tarpaulin' })
  }
}))
