// The small air ducts above the ceiling of the corridors, high enough to crawl in. The plan (lofts in src/plan/air.js)
// says through which cells they run and
// where a grating lies in the floor. Light falls up through the gratings. He gets in and out there: a ladder is folded
// up underneath (game/loft.js).
import { M } from './geo.js'
import { CELL } from './core.js'
import { P } from './sections.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, DIRT } = M
const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
// half its width, the heights above the deck, half a grating
export const LOFT = { wide: .4, floor: 3.4, roof: 4.46, hole: .34 }
const cell = (r, i, j) => r.cx + i + P.L * (r.cz + j + P.W * r.cy)

// The gratings over this piece of corridor: [{ x, z, name, dir }], dir: along the duct, away from the middle of the
// cell. Between two beams, clear of lamps and signs
export function gratings(room, W, D) {
  if (!P?.air || room.type !== 'corridor') return []
  const X = room.along === 'x'
  const L = X ? W : D
  const n = L >= 20 ? 2 : L >= 10 ? 1 : 0
  const busy = []
  for (let t = Math.min(L / 2, 2.5); t < L; t += 5) busy.push(t)
  for (let k = 0; k < n; k++) busy.push(L * (n === 1 ? .5 : k ? .74 : .26))
  const out = []
  for (const q of P.air.grilles) {
    if (q.deck !== room.cy || q.x < room.cx || q.x >= room.cx + room.w || q.z < room.cz || q.z >= room.cz + room.d) {
      continue
    }
    const used = P.air.used[q.a]
    const s = ((X ? q.x - room.cx : q.z - room.cz) + .5) * CELL
    const m = ((X ? q.z - room.cz : q.x - room.cx) + .5) * CELL
    for (const k of X ? [1, 0] : [3, 2]) {
      const e = k & 1 ? 1 : -1
      const t = s + e
      if (!(used >> k & 1) || busy.some(b => Math.abs(b - t) < .62)) continue
      out.push({ x: X ? t : m, z: X ? m : t, name: q.name, dir: [NEXT[k][0], NEXT[k][1]] })
      break
    }
  }
  return out
}

export function loft({ g, room, cond, H, c }, holes) {
  if (!P?.air || room.type !== 'corridor') return
  const { wide: w, floor: y0, roof: y1, hole: h } = LOFT
  const r = diceFor('loft', room.seed)
  const was = [g.rng, g.solid]
  const rust = { kept: .05, worn: .3, green: .35, foul: .7 }[cond]
  const ZINC = [1.02, 1.05, 1.07]
  const O = { rust, grow: rust * .3 }
  g.rng = r
  for (let i = 0; i < room.w; i++) {
    for (let j = 0; j < room.d; j++) {
      const bits = P.air.used[cell(room, i, j)]
      if (!bits) continue
      const x = (i + .5) * CELL
      const z = (j + .5) * CELL
      // a length of duct along x (ax 0) or z, from a to b seen from the middle. side: which of its walls stand
      const box = (ax, a, b, side) => {
        const Q = (u0, y, v0, u1, yy, v1, e = .004) =>
          ax ? g.slab(x + v0, y, z + u0, x + v1, yy, z + u1, e) : g.slab(x + u0, y, z + v0, x + u1, yy, z + v1, e)
        const hit = (u0, y, v0, u1, yy, v1) =>
          ax
            ? g.hit(x + (v0 + v1) / 2, (y + yy) / 2, z + (u0 + u1) / 2, v1 - v0, yy - y, u1 - u0)
            : g.hit(x + (u0 + u1) / 2, (y + yy) / 2, z + (v0 + v1) / 2, u1 - u0, yy - y, v1 - v0)
        const q = holes.find(o =>
          ax
            ? Math.abs(o.x - x) < .1 && o.z - z > a && o.z - z < b
            : Math.abs(o.z - z) < .1 && o.x - x > a && o.x - x < b
        )
        const m = q && (ax ? q.z - z : q.x - x)
        g.solid = false
        const t = ZINC.map(v => v * r.r(.9, 1.04))
        g.set(STEEL, t, O)
        if (q) {
          Q(a, y0 - .03, -w, m - h, y0, w)
          Q(m + h, y0 - .03, -w, b, y0, w)
          for (const s of [-1, 1]) {
            Q(m - h, y0 - .03, Math.min(s * h, s * w), m + h, y0, Math.max(s * h, s * w))
          }
        } else {
          Q(a, y0 - .03, -w, b, y0, w)
        }
        Q(a - .02, y1, -w - .03, b + .02, y1 + .02, w + .03)
        for (const s of [0, 1]) {
          if (side[s]) Q(a, y0 - .03, s ? w : -w - .02, b, y1 + .015, s ? w + .02 : -w)
        }
        hit(a, y0 - .04, -w, b, y0, w)
        hit(a, y1, -w, b, y1 + .2, w)
        for (const s of [0, 1]) {
          if (side[s]) hit(a, y0, s ? w : -w - .06, b, y1, s ? w + .06 : -w)
        }
        // the flanges between its lengths
        if (b - a > .9) {
          g.set(STEEL, ZINC.map(v => v * .7), { rust: Math.min(1, rust * 1.5), grow: 0 })
          for (let u = a + .5; u < b; u += 1) {
            if (q && Math.abs(u - m) < h + .06) continue
            Q(u - .02, y0, -w, u + .02, y0 + .012, w, .003)
            Q(u - .02, y1 - .012, -w, u + .02, y1, w, .003)
            for (const s of [-1, 1]) {
              Q(u - .02, y0, Math.min(s * w, s * (w - .012)), u + .02, y1, Math.max(s * w, s * (w - .012)), .003)
            }
          }
        }
        // dust that has rolled itself up
        if (b - a > .9) {
          for (let n = r.i(0, 3); n--;) {
            const u = r.r(a, b)
            const v = r.r(-w + .06, w - .06)
            const d = r.r(.05, .16)
            if (q && Math.abs(u - m) < h + .2) continue
            g.set(DIRT, [.7, .68, .64], { grow: 0, rust: 0 }).blob(ax ? x + v : x + u, y0, ax ? z + u : z + v, d, .012,
              d * .7, 8, .3)
          }
        }
      }
      const on = k => bits >> k & 1
      box(0, -w, w, [0, 0])
      for (let k = 0; k < 4; k++) {
        const ax = k >> 1
        const s = k & 1 ? 1 : -1
        if (on(k)) {
          box(ax, s > 0 ? w : -CELL / 2, s > 0 ? CELL / 2 : -w, [1, 1])
        } else {
          g.solid = false
          g.set(STEEL, ZINC, O)
          const a = Math.min(s * w, s * (w + .02))
          const b = Math.max(s * w, s * (w + .02))
          ax
            ? g.slab(x - w - .02, y0 - .03, z + a, x + w + .02, y1 + .015, z + b, .004)
            : g.slab(x + a, y0 - .03, z - w - .02, x + b, y1 + .015, z + w + .02, .004)
          ax
            ? g.hit(x, (y0 + y1) / 2, z + s * (w + .03), 2 * w, y1 - y0, .06)
            : g.hit(x + s * (w + .03), (y0 + y1) / 2, z, .06, y1 - y0, 2 * w)
        }
      }
    }
  }
  for (const o of holes) { // the frame, up through the ceiling
    g.solid = false
    g.set(CERAMIC, [.88, .88, .85], { rust: rust * .4, grow: rust * .3, ex: 2 })
    for (const s of [-1, 1]) {
      const a = Math.min(s * h, s * (h + .05))
      const b = Math.max(s * h, s * (h + .05))
      g.slab(o.x + a, H - .03, o.z - h - .05, o.x + b, y0, o.z + h + .05, .008).slab(o.x - h, H - .03, o.z + a, o.x + h,
        y0, o.z + b, .008)
    }
  }
  ;[g.rng, g.solid] = was
}
