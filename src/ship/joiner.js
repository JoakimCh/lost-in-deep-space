// Bookcases with real books in them, and pews: joiner's work.
import { made } from './made.js'
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { TIMBER, FABRIC, CERAMIC, PAPER, STEEL } = M
const NO = { rust: 0, grow: .08 }
const CLOTH = [[.3, .06, .05], [.07, .11, .2], [.07, .16, .1], [.42, .3, .1], [.2, .11, .06], [.24, .25, .25], [.5, .46,
  .36], [.05, .05, .055], [.12, .24, .26], [.36, .15, .08], [.26, .1, .2]]
const GOLD = [.62, .46, .16]
const CREAM = [.74, .68, .52]
// one volume standing on its lower edge: x from 0 to w, its back towards +z
export function volume(...a) {
  return made('soft', volume_, a)
}

function volume_(g, w, h, d, t, { round, mark, top }) {
  const B = round && !g.low ? w * .24 : 0
  const n = g.low || !round ? 1 : 4
  const id = []
  g.set(FABRIC, t, NO)
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const k = u * 2 - 1
    const a = round ? k * .8 : 0
    for (const y of [0, h]) {
      id.push(g.v([u * w, y, B * (1 - k * k)], [Math.sin(a), 0, Math.cos(a)], u * w * 5, y * 5))
    }
  }
  for (let i = 0; i < n; i++) {
    const a = id[i * 2]
    const b = id[i * 2 + 2]
    g.tri(a, b, b + 1)
    g.tri(a, b + 1, a + 1)
  }
  const U = [0, 0, d * 5, 0, d * 5, h * 5, 0, h * 5]
  g.quad([w, 0, 0], [w, 0, -d], [w, h, -d], [w, h, 0], [1, 0, 0], U)
  g.quad([0, 0, -d], [0, 0, 0], [0, h, 0], [0, h, -d], [-1, 0, 0], U)
  if (top) {
    const q = Math.min(.0025, w * .15)
    g.quad([0, h - .003, 0], [w, h - .003, 0], [w, h - .003, -d], [0, h - .003, -d], [0, 1, 0])
    g.set(CERAMIC, CREAM, { ...NO, ex: 4 }).quad([q, h - .0025, -.004], [w - q, h - .0025, -.004], [w - q, h - .0025,
      -d], [q, h - .0025, -d], [0, 1, 0])
  }
  const Z = B + .0006
  const strip = (y, k, q, e = 0) =>
    g.quad([w * (.5 - q), y - k, Z + e], [w * (.5 + q), y - k, Z + e], [w * (.5 + q), y + k, Z + e], [w * (.5 - q),
      y + k, Z + e], [0, 0, 1])
  if (mark === 1 || mark === 3) {
    g.set(CERAMIC, GOLD, { ...NO, ex: 2 })
    strip(h * .72, h * .055, .3)
    if (!g.low) {
      strip(h * .9, .0012, .4)
      strip(h * .12, .0012, .4)
    }
  } else if (mark === 2) {
    g.set(PAPER, CREAM, { ...NO, ex: 99 })
    strip(h * .78, h * .07, .4)
  }
  if (mark === 3) {
    g.set(FABRIC, t.map(v => v * .35), NO)
    strip(h * .72, h * .04, .24, .0012)
  }
}

export function bookcase(c) { // against the wall, 2.6 m wide, two bays of five shelves
  const { g } = c
  const r = diceFor('joiner bench', c.seed, ...g.spot())
  const spot = c.r.chance(.4) ? c.r.r(-1, 1) : null
  const w0 = r.pick([[1.05, .92, .74], [.62, .46, .34], [.86, .66, .46]])
  const W = { rust: .3, grow: .12 }
  const lib = c.type === 'library'
  g.own(r)
  g.set(TIMBER, w0.map(v => v * .62), W).slab(-1.28, .06, .012, 1.28, 2.18, .024, 0)
  g.set(TIMBER, w0, W)
  for (const x of [-1.3, 0, 1.3]) g.slab(x - .016, 0, .015, x + .016, 2.19, .36, .003)
  g.slab(-1.34, 2.19, .005, 1.34, 2.222, .385, .006).slab(-1.325, 2.165, .355, 1.325, 2.192, .372, .004)
  g.set(TIMBER, w0.map(v => v * .8), W).slab(-1.284, 0, .32, 1.284, .055, .335, .002)
  g.set(TIMBER, w0, W)
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      g.slab(s < 0 ? -1.284 : .016, .055 + i * .42, .024, s < 0 ? -.016 : 1.284, .08 + i * .42, .352, .003)
    }
  }
  const thick = c.far ? 1.9 : 1
  let no = r.i(1, 60)
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      const y = .08 + i * .42
      const a = s < 0 ? -1.284 : .016
      const b = a + 1.268
      const seen = y < 1.65
      let x = a + .004
      let last = 0
      const full = r.f() < .12 ? r.r(.1, .4) : r.r(.62, 1)
      const end = a + 1.268 * full
      const keep = i === 1 && spot !== null ? [spot - .13, spot + .13] : null
      if (lib) {
        r.apart(() => {
          const n0 = no
          no += r.i(4, 19)
          if (g.low) return
          g.push().move(0, 0, .3535)
          text(g, String(n0).padStart(3, '0') + '-' + String(no).padStart(3, '0'), a + .634, y - .0125, 0, .015, [.75,
            .7, .56], { ink: 1, pad: .2 })
          g.pop()
          g.set(TIMBER, w0, W)
        })
      }
      const put = (w, h, d, t, o, lean = 0) => {
        const wide = lean ? h * Math.sin(lean) + w * Math.cos(lean) : w
        if (x + wide > b - .004) return false
        if (keep && x + wide > keep[0] && x < keep[1]) {
          x = keep[1]
          last = 0
          return true
        }
        g.push().move(lean ? x + h * Math.sin(lean) : x, y, o.z)
        if (lean) g.rotZ(lean)
        volume(g, w - .0008, h, d, t, { ...o, top: seen })
        g.pop()
        x += wide
        last = lean ? 0 : h
        return true
      }
      while (x < end) {
        const f = r.f()
        const look = () => ({ round: r.chance(.7), mark: r.pick([0, 1, 1, 2, 3]), z: .325 + r.r(-.018, .006) })
        // a set
        if (f < .22) {
          const n = r.i(3, 9)
          const w = r.r(.022, .045) * thick
          const h = r.r(.21, .31)
          const d = h * .68
          const t = r.pick(CLOTH)
          const o = look()
          for (let j = 0; j < n && x < end; j++) {
            if (r.chance(.93) && !put(w, h - r.f() * .001, d, t, { ...o, z: o.z + r.r(-.004, .004) })) {
              break
            }
          }
        } // a few lying down
        else if (f < .28 && x + .3 < end && !(keep && x + .3 > keep[0] && x < keep[1])) {
          let Y = y
          for (let j = r.i(2, 5); j--;) {
            const w = r.r(.02, .045)
            const h = r.r(.2, .27)
            const o = look()
            g.push().move(x + h + r.r(0, .015), Y, o.z - .02).rotZ(Math.PI / 2)
            volume(g, w - .001, h, h * .7, r.pick(CLOTH), { ...o, top: true })
            g.pop()
            Y += w
          }
          x += .29
          last = 0
        } else if (f < .33) {
          x += r.r(.04, .22)
          last = 0
        } else {
          const h = r.r(.17, .325)
          const k = r.r(.8, 1.15)
          if (!put(r.r(.012, .05) * thick, h, h * r.r(.6, .72), r.pick(CLOTH).map(v => v * k), look())) {
            break
          }
        }
      }
      // the last ones lean on the rest
      if (last && r.chance(.75)) {
        for (let j = r.i(1, 2), a = r.r(.12, .3); j--; a += .03) {
          const h = Math.min(last, r.r(.18, .3))
          if (!put(r.r(.015, .035) * thick, h, h * .66, r.pick(CLOTH), { round: 1, mark: 1, z: .32 }, a)) {
            break
          }
        }
      } else if (last && x < b - .1 && !(keep && x + .1 > keep[0] && x < keep[1])) {
        g.set(STEEL, [.5, .5, .5], { rust: .3, grow: .05 }).slab(x, y, .14, x + .002, y + .15, .27, 0).slab(x, y, .14,
          x + .09, y + .002, .27, 0)
      }
    }
  }
  g.back()
  g.hit(0, 1.1, .19, 2.6, 2.2, .36)
  c.hold?.('books', 0, 1.1, .19, 2.56, 2.1, .34)
  c.use('book', [0, 1.35, .3])
  if (spot !== null) c.surf([spot, .51, .25])
}

// free-standing, facing -z: a hollowed seat, a leaning back, ends sawn to a curve, and a ledge for the books of the row
// behind
export function pew(c) {
  const { g } = c
  const r = diceFor('joiner saw', c.seed, ...g.spot())
  const t = [1.05, .84, .64]
  const W = { rust: .35, grow: .12 }
  const D = { rust: .35, grow: .06 }
  g.own(r)
  const L = 1.36
  const back = y => .155 + (y - .43) * .19
  // seen from the side: front depth and back depth by height
  const side = [[0, -.24, .25], [.06, -.24, .25], [.1, -.2, .23], [.3, -.19, .2], [.44, -.27, .205], [.6, -.285, .23], [
    .655,
    -.27,
    .24
  ], [.68, -.2, .245], [.7, -.05, .25], [.76, .05, .262], [.9, .11, .29], [.98, .15, .305], [1.01, .19, .3]]
  g.set(TIMBER, t.map(v => v * .82), W)
  for (const s of [-1, 1]) {
    const x0 = s * L - .025
    const x1 = s * L + .025
    for (let i = 1; i < side.length; i++) {
      const [y0, a, b] = side[i - 1]
      const [y1, p, q] = side[i]
      const U = [b, y0, a, y0, p, y1, q, y1]
      g.quad([x1, y0, b], [x1, y0, a], [x1, y1, p], [x1, y1, q], [1, 0, 0], U)
      g.quad([x0, y0, a], [x0, y0, b], [x0, y1, q], [x0, y1, p], [-1, 0, 0], [a, y0, b, y0, q, y1, p, y1])
      g.quad([x1, y0, a], [x0, y0, a], [x0, y1, p], [x1, y1, p], null)
      g.quad([x0, y0, b], [x1, y0, b], [x1, y1, q], [x0, y1, q], null)
    }
    g.quad([x0, 1.01, .3], [x1, 1.01, .3], [x1, 1.01, .19], [x0, 1.01, .19], [0, 1, 0])
  }
  const l = L - .025
  g.set(TIMBER, t, D)
  const top = z => .438 - Math.sin(Math.min(1, Math.max(0, (z + .24) / .4)) * Math.PI) * .012
  const Z = [-.255, -.24, -.17, -.09, 0, .08, .16]
  for (let i = 1; i < Z.length; i++) {
    const a = Z[i - 1]
    const b = Z[i]
    const y0 = i === 1 ? .425 : top(a)
    const y1 = top(b)
    g.quad([-l, y0, a], [-l, y1, b], [l, y1, b], [l, y0, a], null, [0, a, 0, b, 2 * l, b, 2 * l, a])
  }
  g.quad([l, .4, -.255], [-l, .4, -.255], [-l, .425, -.255], [l, .425, -.255], [0, 0, -1])
  g.quad([-l, .4, -.255], [l, .4, -.255], [l, .4, .16], [-l, .4, .16], [0, -1, 0])
  // two boards and a rail
  for (const [y0, y1] of [[.5, .7], [.708, .93]]) {
    g.push().move(0, y0, back(y0)).rotX(.19)
    g.slab(-l, 0, 0, l, y1 - y0, .02, .004)
    g.pop()
  }
  g.slab(-l, .925, back(.93) - .02, l, .955, back(.93) + .05, .01)
  g.set(TIMBER, t.map(v => v * .82), W)
  g.slab(-l, .32, -.02, l, .4, .002, .003).slab(-.02, 0, -.17, .02, .4, .17, .004)
  const ly = .72
  const lz = back(ly) + .02
  g.slab(-l, ly, lz, l, ly + .014, lz + .1, .003).slab(-l, ly + .012, lz + .088, l, ly + .045, lz + .1, .002)
  for (let i = 0; i < 6; i++) {
    if (r.chance(.4)) {
      const x = -1.1 + i * .42 + r.r(-.08, .08)
      g.push().move(x, ly + .015, lz + .045).rotX(.08)
      g.rotY(-Math.PI / 2 + r.r(-.03, .03))
      volume(g, .024, .17, .115, r.pick([[.3, .06, .05], [.05, .05, .055], [.07, .11, .2]]), { round: 1, mark: 0,
        top: true })
      g.pop()
    }
  }
  g.back()
  g.hit(0, .45, 0, 2.8, .9, .5)
  if (c.r.chance(.3)) c.surf([c.r.r(-1, 1), .445, -.05])
}
