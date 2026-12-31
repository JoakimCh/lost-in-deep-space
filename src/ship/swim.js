// What a swimming hall has above the water: flags that tell a backstroke swimmer the wall is near, a board of records,
// a pace clock.
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { CERAMIC, STEEL, TIMBER } = M
const TAU = Math.PI * 2
const N = { rust: .08, grow: .12 }
const C2 = { rust: 0, grow: .08, ex: 2 }
const WHITE = [.95, .95, .9]
const NAMES = ['T. ABARA', 'I. SOLBERG', 'M. ODA', 'K. LIND', 'R. VANCE', 'P. NOVAK', 'E. TANAKA', 'L. QUINN',
  'S. HADDAD', 'J. MORENO']
const PAIRS = [[[.8, .16, .1], [1.1, 1.05, .92]], [[.12, .32, .55], [1.1, .85, .25]], [[.1, .42, .36], [1.1, 1.05,
  .92]]]

// over the water at l, from a pole at -s to one at s
export function flags(g, seed, P, l, s, y0, y1) {
  const r = diceFor('flags', seed, l > 0 ? 1 : 0)
  const col = diceFor('flag colours', seed).pick(PAIRS)
  const sag = .16
  const n = Math.max(6, Math.round(s * 2 / .3))
  const at = t => P(l, y1 - sag * (1 - t * t), t * s)
  g.set(CERAMIC, WHITE, { ...N, ex: 4 })
  for (const q of [-1, 1]) {
    g.set(CERAMIC, WHITE, { ...N, ex: 4 }).cyl(P(l, y0, q * s), P(l, y1 + .04, q * s), .02, .02, 10).cyl(
      P(l, y0, q * s),
      P(l, y0 + .03, q * s),
      .06,
      .05,
      16
    )
    const p = P(l, 0, q * s)
    g.hit(p[0], (y0 + y1) / 2, p[2], .06, y1 - y0, .06)
  }
  g.set(STEEL, [.8, .8, .8], N).tube(Array.from({ length: 13 }, (_, i) => at(i / 6 - 1)), .004, 5)
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n * 1.9 - .95
    const d = .085 / s
    const a = at(t - d)
    const b = at(t + d)
    const m = at(t)
    const sway = r.r(-.03, .03)
    const e = P(l + sway, m[1] - (r.chance(.06) ? .12 : .25), t * s)
    const w = e.map((v, k) => v + (b[k] - a[k]) * .02)
    g.set(CERAMIC, col[i & 1], C2).quad(a, e, w, b, null).quad(b, w, e, a, null)
  }
}

// hangs on a wall, seen from +z, its middle at the origin; 3.7 by 2.1
export function records(g, seed) {
  const r = diceFor('pool sign', seed)
  const w = 1.85
  const h = 1.05
  const bg = r.pick([[.05, .11, .2], [.05, .16, .14], [.2, .07, .06]])
  const who = r.shuffle([...NAMES])
  const t = (lo, hi) => {
    const q = r.r(lo, hi)
    const m = q / 60 | 0
    return `${m}:${(q - m * 60).toFixed(1).padStart(4, '0')}`
  }
  g.set(TIMBER, [.8, .55, .36], N).slab(-w, -h, 0, w, h, .03, .004)
  for (const s of [-1, 1]) {
    g.slab(s * w - .035, -h - .035, 0, s * w + .035, h + .035, .055, .006).slab(-w, s * h - .035, 0, w, s * h + .035,
      .055, .006)
  }
  const row = (a, b, c, y, k, ink) => {
    text(g, ' ', 0, y, .0315, .26, bg, { width: w * 2 - .08, pad: 0, grow: .1 })
    const at = (s, x) => s && text(g, s, x + s.length * k * .26, y, .033, k, bg, { pad: 0, ink, grow: .1 })
    at(a, -w + .14)
    at(b, -.32)
    at(c, w - .14 - c.length * k * .52)
  }
  text(g, ' ', 0, .87, .0315, .3, bg, { width: w * 2 - .08, pad: 0, grow: .1 })
  text(g, 'POOL RECORDS', 0, .86, .033, .2, bg, { pad: 0, grow: .1 })
  const rows = [['50 FREE', who[0], t(26, 31)], ['100 FREE', who[1], t(58, 68)], ['100 BACK', who[2], t(66, 78)], [
    '100 BREAST',
    who[3],
    t(74, 88)
  ], ['400 FREE', who[4], t(270, 330)], ['MOST LENGTHS', r.pick(who), String(r.i(212, 640))], ['ONE BREATH',
    r.pick(['MILA. AGE 9', 'LEV. AGE 8', 'PIA. AGE 10']), r.pick(['TWICE', '2 AND A BIT'])]]
  rows.forEach((q, i) => row(...q, .59 - i * .255, .145))
  g.set(CERAMIC, [.75, .6, .3], C2).slab(-w + .14, .725, .034, w - .14, .732, .036, 0)
  g.hit(0, 0, .08, w * 2 + .1, h * 2 + .1, .16)
}

// one second hand with four ends, each its own colour: four swimmers can start one after the other
export function pace(g, seed) {
  const R = .5
  const r = diceFor('lane ring', seed)
  g.set(CERAMIC, [.12, .13, .14], { ...N, ex: 4 }).cyl([0, 0, 0], [0, 0, .07], R + .04, R + .04, 40)
  g.set(CERAMIC, WHITE, { ...N, ex: 4 }).cyl([0, 0, .07], [0, 0, .074], R, R, 40)
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * TAU
    const big = i % 5 === 0
    const q = R - (big ? .075 : .045)
    const z = .0748
    const c = Math.sin(a)
    const d = Math.cos(a)
    const k = big ? .008 : .003
    const p = (rr, s) => [c * rr + d * k * s, d * rr - c * k * s, z]
    g.set(CERAMIC, [.05, .05, .06], C2).quad(p(q, -1), p(q, 1), p(R - .02, 1), p(R - .02, -1), [0, 0, 1])
  }
  for (let i = 0; i < 12; i++) {
    const a = (i + 1) / 12 * TAU
    text(g, String((i + 1) * 5), Math.sin(a) * .345, Math.cos(a) * .345, .0752, .085, WHITE, { ink: 1, pad: 0,
      grow: .1 })
  }
  g.push().move(0, 0, .082).rotZ(r.r(0, TAU))
  ;[[.8, .12, .08], [.1, .3, .6], [.85, .6, .1], [.12, .42, .18]].forEach((c, i) => {
    g.push().rotZ(i * TAU / 4)
    g.set(CERAMIC, c, C2).slab(-.011, .02, 0, .011, .29, .004, 0)
    g.pop()
  })
  g.set(CERAMIC, [.05, .05, .06], C2).cyl([0, 0, -.006], [0, 0, .012], .03, .026, 20)
  g.pop()
  g.hit(0, 0, .08, R * 2, R * 2, .16)
}
