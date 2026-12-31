// The reading table of a library: oak, two brass lamps with green shades, chairs, and what somebody had out.
// Free-standing, long side along x. Own dice (stream 320).
import { M } from './geo.js'
import { volume } from './joiner.js'
import { chair } from './household.js'
import { leg } from './turner.js'
import { TOOLS } from './lab.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, LAMP, FABRIC, PAPER, TIMBER } = M
const W = { rust: 0, grow: .06 }
const NO = { rust: 0, grow: 0 }
const BRASS = [1.7, 1.2, .5]
const COVERS = [[.3, .06, .05], [.07, .11, .2], [.07, .16, .1], [.42, .3, .1], [.2, .11, .06], [.24, .25, .25]]

export function openbook(g, r, t = r.pick(COVERS)) { // lies open, its foot towards +z
  const y = u => .006 + .022 * Math.sin(Math.min(1, u * 1.25) * Math.PI * .5 + .35) * (1 - .25 * u)
  const w = .155
  const h = .11
  g.set(FABRIC, t, NO).slab(-w - .006, 0, -h - .005, w + .006, .005, h + .005, .001)
  for (const s of [-1, 1]) {
    g.set(PAPER, [1, .95, .8], { ...NO, ex: 99 }).sheet(12, 1, (u, v) => {
      const q = s > 0 ? u : 1 - u
      return [s * q * w, y(q), h - v * 2 * h]
    })
    for (const z of [-h, h]) {
      g.sheet(12, 1, (u, v) => {
        const q = s * z > 0 ? u : 1 - u
        return [s * q * w, .005 + (y(q) - .005) * v, z]
      })
    }
    g.quad(...[[.005, h], [.005, -h], [y(1), -h], [y(1), h]].map(([Y, Z]) => [s * w, Y, Z]), [s, 0, 0])
    g.set(CERAMIC, [.16, .15, .14], { ...NO, ex: 2 })
    const pic = r.chance(.3) ? r.i(2, 6) : 99
    for (let i = 0; i < 13; i++) {
      if (i >= pic && i < pic + 5) continue
      const z = -h + .018 + i * .0145
      const end = r.chance(.2) ? r.r(.4, .8) : .92
      g.sheet(5, 1, (u, v) => {
        const q = .1 + (end - .1) * (s > 0 ? u : 1 - u)
        return [s * q * w, y(q) + .0008, z + .0018 - v * .0036]
      })
    }
    if (pic < 99) {
      g.set(CERAMIC, r.pick([[.3, .4, .42], [.5, .4, .25], [.35, .42, .3]]), { ...NO, ex: 2 }).sheet(5, 1, (u, v) => {
        const q = .16 + .7 * (s > 0 ? u : 1 - u)
        return [s * q * w, y(q) + .0008, -h + .014 + (pic + 4.4) * .0145 - v * .062]
      })
    }
  }
}

const pile = (g, r, n) => {
  let y = 0
  for (let i = 0; i < n; i++) {
    const w = r.r(.022, .045)
    const h = r.r(.2, .27)
    g.push().rotY(r.r(-.25, .25)).move(h / 2, y, .08).rotZ(Math.PI / 2)
    volume(g, w - .001, h, h * .68, r.pick(COVERS), { round: r.chance(.7), mark: r.i(0, 3), top: true })
    g.pop()
    y += w
  }
}

export function banker(g, on) { // the shade is a length of green glass with round shoulders
  g.set(STEEL, BRASS, { rust: .12, grow: .02 }).lathe(0, 0, 0, [[0, 0], [.085, 0], [.088, .008], [.08, .016], [.03,
    .024], [.012, .036], [0, .036]], 26).cyl([0, .03, 0], [0, .33, 0], .0075, .0065, 12).lathe(0, .2, 0, [[.007, 0], [
      .014,
      .008
    ], [.007, .016]], 14)
  for (const s of [-1, 1]) {
    g.tube([[0, .32, 0], [s * .1, .335, 0], [s * .122, .37, 0]], .005, 6)
  }
  g.cyl([.03, .3, 0], [.03, .235, 0], .0012, .0012, 4).blob(.03, .232, 0, .005, .007, .005, 8)
  const S = (u, v, k) => {
    const a = -.25 + v * (Math.PI + .5)
    const x = (u - .5) * 2
    const q = (1 - Math.abs(x) ** 8 * .55) * k
    return [x * .145, .342 + Math.sin(a) * .062 * q, Math.cos(a) * .072 * q]
  }
  // shot out as one thing
  g.set(CERAMIC, on ? [.05, .5, .2] : [.03, .2, .09], { ...NO, ex: 2 }).sheet(18, 14, (u, v) => S(u, v, 1))
  const i0 = g.ni
  const n0 = g.n
  const was = g.tough
  g.tough = on || was
  g.set(LAMP, on ? [1, .8, .5] : [.1, .1, .09], { ex: on }).cyl([-.09, .36, 0], [.09, .36, 0], .012, .012, 10)
  g.set(on ? LAMP : CERAMIC, on ? [1, .8, .5] : [.55, .55, .5], on ? { ex: .35 * on } : { ...NO, ex: 2 }).sheet(18, 14,
    (u, v) => S(1 - u, v, .95))
  g.tough = was
  if (on) g.lit(LAMP, i0, n0)
}

export function reading(c) {
  const { g } = c
  const r = diceFor('reading chair', c.seed, ...g.spot())
  const on = c.lampState(.85)
  const t = r.pick([[1.2, .82, .5], [.85, .55, .33], [1.35, 1, .66]])
  const A = 1.15
  const B = .48
  const seats = []
  g.own(r)
  g.set(TIMBER, t, W).slab(-A, .725, -B, A, .752, B, .007)
  g.set(FABRIC, r.pick([[.07, .16, .1], [.2, .06, .05], [.09, .1, .15]]), W)
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      g.slab(x * .56 - .4, .7515, z * .26 - .15, x * .56 + .4, .7535, z * .26 + .15, 0)
    }
  }
  g.set(TIMBER, t.map(v => v * .85), W)
  for (const z of [-1, 1]) {
    g.slab(-A + .09, .64, z * (B - .075) - .01, A - .09, .725, z * (B - .075) + .01, .002)
  }
  for (const x of [-1, 1]) {
    g.slab(x * (A - .075) - .01, .64, -B + .09, x * (A - .075) + .01, .725, B - .09, .002)
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      g.push().move(x * (A - .08), .727, z * (B - .08)).rotZ(-Math.PI / 2)
      leg(g)
      g.pop()
    }
  }
  for (const x of [-.56, .56]) {
    g.push().move(x, .752, 0)
    banker(g, on)
    g.pop()
  }
  if (on) c.lamp([0, 1.62, 0], [1.5, 1.05, .6], on, 6.5)
  for (const s of [-1, 1]) {
    for (const x of [-.56, .56]) {
      const f = r.f()
      const z = s * .27
      const turn = fn => {
        g.push().move(x + r.r(-.05, .05), .754, z).rotY((s < 0 ? Math.PI : 0) + r.r(-.12, .12))
        fn()
        g.pop()
      }
      if (f < .5) {
        turn(() => openbook(g, r))
      } else if (f < .72) turn(() => TOOLS.notes(g, r))
      if (r.chance(.45)) {
        g.push().move(x + r.pick([-1, 1]) * .37, .754, s * .2)
        pile(g, r, r.i(1, 5))
        g.pop()
      }
      if (r.chance(.85)) {
        const out = r.chance(.3) ? r.r(.3, .5) : r.r(.05, .14)
        const a = r.r(-.1, .1) + (out > .2 ? r.r(-.5, .5) : 0)
        seats.push([x, s * (B + out)])
        g.push().move(x, 0, s * (B + out)).rotY((s < 0 ? Math.PI : 0) + a)
        chair(g, r, t)
        g.pop()
      }
    }
  }
  g.back()
  g.hit(0, .38, 0, A * 2, .76, B * 2)
  for (const [x, z] of seats) g.hit(x, .45, z, .42, .9, .42)
  c.surf([0, .755, .1])
  c.use('look', [0, .95, 0], { what: 'reading', label: 'The table' })
}
