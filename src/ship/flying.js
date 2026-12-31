// The flying hall: two decks high, no weight inside. Children learned to fly here and nobody ever switched it back on.
// Soft walls, rings to go through, ropes to
// pull along, and a shelf under the roof that only somebody weightless can reach. What drifts about in it is
// src/game/drift.js.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { PROPS } from './props.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, TIMBER } = M
const SOFT = { rust: 0, grow: .35 }
const NEAT = { rust: .15, grow: .15 }
const PAD = [[.62, .2, .13], [.75, .52, .16], [.2, .4, .42], [.72, .66, .5], [.3, .42, .25]]
// a stuffed panel, held down by buttons with folds running between them: w by h in the xy plane, d thick, its face
// towards +z. n: how many diamonds across
const VINYL = { rust: .03, grow: .12, ex: 4 }
function quilt(...a) {
  return made('soft', quilt_, a)
}

function quilt_(g, x, y, w, h, d, n, cells, tint, buttons) {
  const fold = a => (1 - Math.abs(Math.sin((a + 1) / 2 * n * Math.PI))) ** 1.6
  const inside = a => Math.abs(a) < 1 - 1 / n ? 1 : 0
  const at = (a, b) => {
    const e = (1 - Math.abs(a) ** 9) * (1 - Math.abs(b) ** 9)
    const p = fold(a) * inside(a)
    const q = fold(b) * inside(b)
    return [x + a * w / 2, y + b * h / 2, d * e * (1 - .3 * Math.max(p, q) - .4 * p * q)]
  }
  // sheet() cuts this down to a number the folds still fit
  if (g.low) cells = n * (n > 3 ? 2 : 3) / .6 - .01
  const from = g.n
  g.sheet(cells, cells, (u, v) => at(u * 2 - 1, v * 2 - 1))
  g.paint(from, (u, v) => {
    const a = u * 2 - 1
    const b = v * 2 - 1
    const e = Math.max(Math.abs(a), Math.abs(b))
    const f = 1 - .5 * Math.max(fold(a) * inside(a) ** 2, fold(b) * inside(b), e > .99 ? 1 : 0)
    return tint.map(t => t * f)
  })
  for (let i = from; i < g.n; i++) {
    g.uv[i * 2] *= w
    g.uv[i * 2 + 1] *= h
  }
  if (buttons && !g.low) {
    for (let i = 1; i < n; i++) {
      for (let j = 1; j < n; j++) {
        const [X, Y, Z] = at(i / n * 2 - 1, j / n * 2 - 1)
        g.sheet(6, 1,
          (u,
            v) => [X + Math.cos(u * 6.2832) * .026 * (1 - v), Y + Math.sin(u * 6.2832) * .026 * (1 - v),
            Z + .006 + .013 * Math.sin(v * 1.57)])
      }
    }
  }
}

export const FLYING = {
  drift(k) {
    const { c, g, r, W, D, H, T } = k
    const a = r.pick(PAD)
    const b = r.pick(PAD.filter(v => v !== a))
    const X = W >= D
    k.walls((len, free) => { // quilted mats up to the roof, in a pattern somebody was happy with
      const n = Math.round((len - 1) / 1.5)
      const w = (len - .6) / n
      const rows = [[.12, 1.4], [1.44, 2.7], [2.75, 4.15], [4.2, 5.6], [5.65, 7.05], [7.1, 8.5]]
      g.solid = false
      g.push().move(0, 0, T)
      for (let i = 0; i < n; i++) {
        for (const [j, [y0, y1]] of rows.entries()) {
          const x = .3 + (i + .5) * w
          if (y0 < 2.6 && !free(x, w / 2 + .15, y0) || r.chance(.06)) continue
          const t = r.r(1.15, 1.4)
          const q = ((i + j) % 3 === 0 ? b : a).map(v => v * t)
          g.set(CERAMIC, q, VINYL)
          g.push().move(0, 0, .01)
          quilt(g, x, (y0 + y1) / 2, w - .02, y1 - y0, .17, 3, 9, q, y0 < 3)
          g.pop()
        }
      }
      g.set(STEEL, [1.5, 1.3, .9], NEAT)
      for (const y of [1.42, 6.9]) { g.tube([[.4, y, .27], [len / 2, y, .27], [len - .4, y, .27]], .02, 6) }
      g.pop()
      g.solid = true
    })
    const L = X ? W : D
    const Q = X ? D : W
    g.push().move(W / 2, 0, D / 2)
    if (!X) g.rotY(Math.PI / 2)
    g.solid = false
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const t = r.r(.95, 1.1)
        const q = ((i + j) & 1 ? [.24, .4, .44] : [.6, .56, .45]).map(v => v * t)
        g.set(CERAMIC, q, VINYL)
        g.push().move(i * L * .25, .005, j * Q * .25).rotX(-Math.PI / 2)
        quilt(g, 0, 0, L * .245, Q * .245, .1, 5, 10, q, 1)
        g.pop()
      }
    }
    // hoops
    const RG = [[-.27, 3.1, .1, .5], [0, 5, -.12, -.35], [.27, 6.7, .14, .3]]
    for (const [i, [x, y, z, t]] of RG.entries()) {
      g.push().move(x * L, y, z * Q).rotY(Math.PI / 2 + t)
      const p = []
      for (let q = 0; q <= 28; q++) {
        p.push([Math.cos(q * .2244) * .95, Math.sin(q * .2244) * .95, 0])
      }
      g.set(PANEL, [[1.3, .35, .15], [1.3, .95, .2], [.25, .7, .75]][i], NEAT).tube(p, .055, 9)
      g.set(STEEL, [.9, .9, .9], NEAT)
      for (const s of [-1, 1]) {
        g.cyl([s * .67, .67, 0], [s * 1.5, H - y, 0], .008, .008, 5, false).cyl([s * .67, -.67, 0], [s * 1.5, -y, 0],
          .008, .008, 5, false)
      }
      g.pop()
      const on = c.lampState(.75)
      g.set(LAMP, on ? [1, .8, .55] : [.09, .085, .08], { ex: on })
      for (let q = 0; q < 6; q++) {
        const u = q * 1.047
        const co = Math.cos(Math.PI / 2 + t)
        const si = Math.sin(Math.PI / 2 + t)
        const rx = Math.cos(u) * 1.02
        g.blob(x * L + rx * co, y + Math.sin(u) * 1.02, z * Q - rx * si, .03, .03, .03, 8, 0)
      }
      if (on) c.lamp([x * L, y, z * Q], [1.5, 1.1, .65], on, 10)
    }
    // knotted ropes
    for (const [p, q] of [[[-L / 2 + .3, 1.5, -Q * .3], [L / 2 - .3, 6.2, Q * .28]], [[-L * .3, .3, Q / 2 - .3], [
      L * .32,
      8.3,
      -Q / 2 + .3
    ]]]) {
      const m = p.map((v, i) => (v + q[i]) / 2)
      m[0] += .25
      m[2] += .2
      g.set(FABRIC, [1.2, 1, .7], SOFT).tube(curve([p, m, q], 14), .016, 6)
      for (let i = 1; i < 6; i++) {
        const t = i / 6
        g.blob(...p.map((v, j) => v + (q[j] - v) * t + (j === 1 ? 0 : (j ? .2 : .25) * Math.sin(t * Math.PI))), .045,
          .045, .045, 8, .1)
      }
    }
    g.solid = true
    { // the shelf under the roof
      const y = H - 1.75
      const z = -Q / 2 + .62
      g.set(TIMBER, [1.4, 1.1, .75], NEAT).slab(-1.5, y, z - .4, 1.5, y + .05, z + .4, .012)
      g.set(STEEL, [.8, .8, .8], NEAT)
      for (const x of [-1.3, 1.3]) g.cyl([x, y, z + .32], [x, H, z + .32], .015, .015, 6)
      g.set(STEEL, [1.5, 1.3, .9], NEAT).cyl([-1.45, y + .2, z + .38], [1.45, y + .2, z + .38], .014, .014, 6)
      g.hit(0, y + .025, z, 3, .05, .8)
      c.surf([-.9, y + .055, z])
      c.surf([.1, y + .055, z])
      c.surf([.9, y + .055, z])
      c.use('look', [-.3, y + .3, z], { what: 'flyers', label: 'Names on the wall' })
      g.solid = false
      const N = ['DAO  YEAR 9', 'WREN  YEAR 9', 'LEILA  YEAR 14', 'BRAM  YEAR 20', 'NOOR  YEAR 31', 'YUKI  YEAR 31']
        .slice(0, r.i(4, 6))
      N.forEach((s, i) =>
        text(g, s, -.75 + (i % 2) * 1.5, y + 1.25 - (i >> 1) * .27, z - .2, .15, [.8, .76, .62], { ink: 1 })
      )
      text(g, 'THE HIGH SHELF', 0, y + 1.55, z - .2, .12, a.map(v => v * .4), { ink: 0 })
      g.solid = true
    }
    g.pop()
    k.each((u, i) => {
      if (i === 0) {
        g.solid = false
        text(g, 'FLYING HALL', 0, 2.38, .2, .3, b.map(v => v * .5), { ink: 0 })
        text(g, 'SHOES OFF. ONE JUMP AT A TIME.', 0, 2.1, .2, .115, [.75, .72, .62], { ink: 1 })
        g.solid = true
      } else if (i < 3) { PROPS.lockers(c) }
    })
    for (const [x, z] of [[.25, .25], [.75, .75]]) {
      const s = c.lampState(.5)
      g.solid = false
      g.set(STEEL, [.4, .4, .4], NEAT).cyl([W * x, H - .12, D * z], [W * x, H, D * z], .34, .3, 20)
      g.set(LAMP, s ? [.85, .92, 1] : [.08, .085, .09], { ex: s }).cyl([W * x, H - .13, D * z], [W * x, H - .12, D * z],
        .28, .28, 20)
      g.solid = true
      if (s) c.lamp([W * x, H - .5, D * z], [3.2, 3.5, 3.9], s, 14)
    }
  }
}
