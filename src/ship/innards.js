// What a missing wall panel shows, and the little plate beside a door that knows whether it will open (its light:
// game/doorlights.js).
import { made } from './made.js'
import { M, curve } from './geo.js'
import { chanceOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC, CARPET } = M
const LIT = ex => ({ rust: 0, grow: 0, ex })
const TAU = Math.PI * 2

// What is in there suits the room: electronics only where something is run from. Chances for [modules, wiring, coolant,
// water, wool, bare]
// `behind` in src/rooms
const TECH = [.5, .3, .2, 0, 0, 0]
const PLANT = [0, .35, .3, .05, 0, .3]
const WET = [0, .05, .1, .7, .15, 0]
const HOME = [0, .08, 0, .14, .68, .1]
const STORE = [0, .15, .08, .07, .1, .6]
const NAMED = { tech: TECH, plant: PLANT, wet: WET, store: STORE }
const BY = each('behind')

const kindFor = (type, k) => {
  const w = NAMED[BY[type]] || BY[type] || HOME
  let i = 0
  for (; i < 5; i++) {
    if ((k -= w[i]) < 0) break
  }
  return i
}

// Wool between the studs, and the wire to the lamp. The place where people lived
function wool(g, r, x0, x1, y0, y1, T, cond) {
  const w = x1 - x0
  const h = y1 - y0
  const n = w > .8 ? 2 : 1
  const at = i => x0 + .03 + (w - .06) * i / n
  const tint = r.pick([[2.3, 1.7, .62], [2.2, 1.5, 1.05], [1.6, 1.52, 1.3]])
  const dirt = { kept: 1, worn: .8, green: .55, foul: .45 }[cond]
  g.set(PANEL, [.3, .3, .3], { rust: .5, grow: .2 }).slab(x0 + .005, y0, T - .127, x1 - .005, y1, T - .122, 0)
  // some of it has sunk down behind itself
  for (let i = 0; i < n; i++) {
    const a = at(i) + .02
    const b = at(i + 1) - .02
    const top = r.chance(cond === 'kept' ? .2 : .5) ? r.r(.06, .4) * h : 0
    const seed = r.r(0, 9)
    const q = r.r(.88, 1.1) * dirt
    g.set(CARPET, tint.map(v => v * q), { rust: 0, grow: .12 })
    const from = g.pos.length / 3
    g.sheet(9, 14, (u, v) => {
      const e = 4 * u * (1 - u)
      const sag = top * (1 + .1 * Math.sin(u * 5 + seed) + .05 * Math.sin(u * 17 + seed))
      return [a + (b - a) * u, y0 + (h - sag) * v, T - .118 +
        .062 * Math.sqrt(Math.max(0, e)) * (1 + .2 * Math.sin(v * 13 + seed) + .16 * Math.sin(u * 11 + v * 19 + seed)) *
          (top ? 1 - .55 * v ** 6 : 1)]
    })
    g.weave?.(from, 2.4 * (b - a), 2.4 * h)
  }
  g.set(STEEL, [1.5, 1.52, 1.55], { rust: .35, grow: .15 })
  for (let i = 0; i <= n; i++) {
    const x = at(i)
    g.slab(x - .022, y0, T - .12, x - .018, y1, T - .02, 0).slab(x + .018, y0, T - .12, x + .022, y1, T - .02, 0).slab(
      x - .022,
      y0,
      T - .024,
      x + .022,
      y1,
      T - .02,
      0
    )
  }
  if (h < .9) return
  // a box, and the wire up to the lamp
  const x = at(n > 1 ? 1 : r.i(0, 1)) + (n > 1 ? .07 : 0)
  const X = Math.min(x1 - .1, Math.max(x0 + .1, x))
  const y = y0 + h * r.r(.4, .6)
  g.set(CERAMIC, [.62, .6, .55], { rust: .2, grow: .2, ex: 4 }).slab(X - .045, y - .045, T - .05, X + .045, y + .045,
    T - .012, .005)
  g.set(RUBBER, [2.6, 2.5, 2.2], { rust: .1, grow: .2 }).tube(
    curve([[X, y + .04, T - .03], [X + .01, y + (y1 - y) * .5, T - .036], [X - .01, y1, T - .04]], 6),
    .006,
    6
  ).tube(curve([[X + .04, y, T - .03], [X + (x1 - X) * .6, y - .05, T - .03], [x1, y - .03, T - .035]], 6), .006, 6)
}

// Hot, cold and what runs away again
function water(g, r, x0, x1, y0, y1, T) {
  const w = x1 - x0
  const h = y1 - y0
  const COPPER = [.62, .3, .15]
  const m = y0 + h * r.r(.35, .65)
  const side = r.chance(.5) ? 1 : -1
  const cx = (x0 + x1) / 2
  const big = cx - side * w * .27
  const a = cx + side * w * .08
  const b = cx + side * w * .27
  const z = T - .06
  const pipe = (x, R, t, o) => g.set(CERAMIC, t, o).cyl([x, y0, z], [x, y1, z], R, R, 14, false)
  g.set(PANEL, [.15, .16, .17], { rust: .6, grow: .4 }).slab(x0 + .005, y0, T - .127, x1 - .005, y1, T - .122, 0)
  pipe(big, .048, [.6, .59, .54], { rust: .25, grow: .35, ex: 4 })
  for (const y of [y0 + h * .22, y1 - h * .2]) {
    g.cyl([big, y - .035, z], [big, y + .035, z], .057, .057, 14)
  }
  // the tap that shuts the room off
  for (const [x, wheel] of [[a, [.75, .1, .07]], [b, [.1, .25, .6]]]) {
    pipe(x, .014, COPPER, { rust: .12, grow: .3, ex: 4 })
    const y = m + (x === a ? .09 : -.09)
    g.set(CERAMIC, [.66, .44, .16], { rust: .15, ex: 4 }).cyl([x, y - .035, z], [x, y + .035, z], .022, .022, 8).cyl([x,
      y, z], [x, y, z + .035], .009, .009, 8)
    g.set(CERAMIC, wheel, { rust: .4, ex: 4 }).cyl([x, y, z + .035], [x, y, z + .045], .03, .03, 10)
    g.set(STEEL, [1.4, 1.4, 1.4], { rust: .5 })
    for (const y of [y0 + h * .12, y1 - h * .1]) {
      g.slab(x - .03, y - .01, T - .12, x + .03, y + .01, z + .017, .002)
    }
  }
  const e = side > 0 ? x1 : x0
  const y = m - .2
  g.set(CERAMIC, COPPER, { rust: .12, grow: .3, ex: 4 }).cyl([b, y, z], [e, y, z], .012, .012, 10, false).cyl([b,
    y - .022, z], [b, y + .022, z], .02, .02, 8)
}

// Nothing but the ship: ribs with holes cut in them to save weight, and a brace
function ribs(...a) {
  return made('iron', ribs_, a)
}

function ribs_(g, r, x0, x1, y0, y1, T) {
  const w = x1 - x0
  const h = y1 - y0
  const n = Math.max(1, Math.round(w / .6))
  const iron = [.3, .31, .32]
  const o = { rust: .75, grow: .25, ex: 4 }
  g.set(PANEL, [.2, .21, .22], { rust: .8, grow: .3 }).slab(x0 + .005, y0, T - .127, x1 - .005, y1, T - .122, 0)
  g.set(CERAMIC, iron, o)
  for (const y of [y0 + h * .3, y0 + h * .74]) {
    g.slab(x0, y - .035, T - .12, x1, y + .035, T - .085, .003)
  }
  for (let i = 0; i < n; i++) {
    const x = x0 + w * (i + .5) / n
    g.set(CERAMIC, iron.map(v => v * 1.25), o).slab(x - .07, y0, T - .085, x + .07, y1, T - .06, .003).slab(x - .07, y0,
      T - .062, x - .058, y1, T - .03, 0).slab(x + .058, y0, T - .062, x + .07, y1, T - .03, 0)
    g.set(RUBBER, [.12, .12, .12], { rust: 0, grow: 0 })
    for (let y = y0 + .12; y < y1 - .08; y += .24) {
      g.cyl([x, y, T - .061], [x, y, T - .058], .034, .034, 14)
    }
  }
  if (h > .9) {
    const s = r.chance(.5) ? 1 : -1
    const xm = (x0 + x1) / 2
    g.set(CERAMIC, iron, o).cyl([xm - s * w * .46, y0 + .05, T - .04], [xm + s * w * .46, y1 - .05, T - .04], .016,
      .016, 8, false)
  }
}

// Own dice (r). Everything lies between the back of the wall (T - .13) and its face
export function innards(c, r, x0, x1, y0, y1, T, live, cond, free, top = y1, low = y0) {
  const { g } = c
  g.own(r, c)
  const own = r.f()
  const k = kindFor(c.type, r.chance(.72) ? chanceOf('innards kind', c.seed) : own)
  const pw = r.f()
  const on = live || pw < { kept: .85, worn: .5, green: .4, foul: .25 }[cond]
  const w = x1 - x0
  const h = y1 - y0
  if (k > 2) {
    ;(k === 3 ? water : k === 4 ? wool : ribs)(g, r, x0, x1, low, top, T, cond)
  } else if (k === 0) { // blocks that slide into a rack, most of them still thinking
    const n = Math.max(2, Math.round(w / .17))
    const m = Math.max(2, Math.round(h / .22))
    const a = w / n
    const b = h / m
    g.set(PANEL, [.16, .24, .2], { rust: .2, grow: .4 }).slab(x0 + .01, y0 + .01, T - .125, x1 - .01, y1 - .01,
      T - .115, 0)
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const q = r.f()
        const t = r.f()
        const d = r.r(.05, .062)
        const s = r.i(2, 250)
        const e = r.f()
        const X = x0 + (i + .5) * a
        const Y = y0 + (j + .5) * b
        if (q < .16) {
          g.set(STEEL, [1.4, 1.1, .6], LIT(0)).slab(X - a * .3, Y - .03, T - .115, X + a * .3, Y + .03, T - .108, 0)
          continue
        }
        g.set(CERAMIC, t < .62 ? [.8, .81, .79] : t < .85 ? [.13, .14, .15] : [.85, .42, .1], { rust: .3, grow: .4,
          ex: 4 }).slab(X - a * .44, Y - b * .43, T - .115, X + a * .44, Y + b * .43, T - .115 + d, .006)
        g.set(RUBBER, [.12, .12, .12], LIT(0)).slab(X - a * .3, Y - b * .3, T - .115 + d, X + a * .3, Y - b * .22,
          T - .112 + d, 0)
        const lit = on && e < .8
        g.set(lit ? LAMP : RUBBER, lit
          ? [[.4, 1, .55], [1, .62, .2], [.9, .95, 1]][s % 3].map(v => v * .7)
          : [.15, .15, .15], LIT(lit ? s : 0)).slab(X - a * .3, Y + b * .26, T - .115 + d,
            X - a * .3 + (s & 1 ? .016 : .05), Y + b * .26 + .011, T - .112 + d, 0)
      }
    }
  } else if (k === 1) { // wiring: a loom of coloured wires, strapped down, with a terminal strip across it. Some have come loose
    const C = [[4.6, .5, .4], [4.4, 3.5, .5], [.6, 1.5, 4.6], [.7, 3, .9], [4.4, 4.3, 4], [.55, .55, .55], [4.6, 1.9,
      .4], [2.2, 1.3, .8]]
    const W = t => g.set(RUBBER, t, { rust: .1, grow: .25 })
    const ya = y0 + h * r.r(.32, .68)
    const yb = y0 + h * r.r(.3, .7)
    const N = 15
    const X = x0 + w * r.r(.42, .58)
    const at = i => (i / (N - 1) - .5)
    for (let i = 0; i < N; i++) {
      const u = at(i)
      const R = r.r(.0045, .0085)
      const z = T - r.r(.055, .1)
      const s = r.r(.01, .06)
      const P = [[x0 + .01, ya + u * h * .5, z], [x0 + (X - x0) * .5, ya + u * .15 - s, z + .012], [X - .05,
        ya + u * .3, T - .085]]
      const Q = [[X + .05, ya + u * .3, T - .085], [X + (x1 - X) * .5, yb + u * .15 - s, z + .012], [x1 - .01,
        yb + u * h * .55, z]]
      W(C[(i * 5 + r.i(0, 1)) % 8]).tube(curve(P, 8), R, 6)
      if (i % 6 !== 4) g.tube(curve(Q, 8), R, 6)
    }
    g.set(CERAMIC, [.78, .77, .7], { rust: .3, grow: .3, ex: 4 }).slab(X - .055, ya - .19, T - .115, X + .055, ya + .19,
      T - .062, .005)
    for (let i = 0; i < N; i++) {
      for (const e of [-1, 1]) {
        g.set(STEEL, [1.7, 1.45, .8], LIT(0)).cyl([X + e * .03, ya + at(i) * .3, T - .064], [X + e * .03,
          ya + at(i) * .3, T - .058], .006, .006, 7)
      }
    }
    for (const [x, y] of [[x0 + (X - x0) * .5, ya], [X + (x1 - X) * .5, yb]]) {
      g.set(STEEL, [1.2, 1.2, 1.2], { rust: .4 }).slab(x - .012, y - .125, T - .05, x + .012, y + .06, T - .043, .002)
    }
    free([x0 + .05, y0 + .1, T, x1 - .05, y1, T + .2], r => {
      for (let i = 0; i < 5; i++) {
        const x = X + .06 + r.r(0, .3) * (x1 - X)
        const y = ya + r.r(-.12, .12)
        const L = r.r(.2, .5) * Math.min(1.3, h)
        const e = [x + r.r(-.14, .14), Math.max(.06, y - L), T + r.r(.05, .16)]
        const f = [e[0] + r.r(-.015, .015), e[1] - .02, e[2] + r.r(0, .015)]
        const R = r.r(.005, .008)
        W(C[r.i(0, 7)]).tube(
          curve([[x, y, T - .07], [x + .02, y + .03, T + .01], [(x + e[0]) / 2, (y + e[1]) / 2, T + .07], e], 8),
          R,
          6
        )
        g.set(STEEL, [2.6, 1.3, .6], LIT(0))
        for (let q = 0; q < 3; q++) {
          g.cyl(e, [f[0] + (q - 1) * .004, f[1], f[2]], .0016, .001, 4, false)
        }
      }
    })
  } else { // the cold side of something
    const n = w > .9 ? 3 : 2
    for (let i = 0; i < n; i++) {
      const x = x0 + w * (i + .5) / n
      const R = .046
      const z = T - .068
      const m = y0 + h * r.r(.35, .65)
      const q = r.f()
      g.set(CERAMIC, [.86, .88, .88], { rust: .35, grow: .4, ex: 4 }).cyl([x, y0, z], [x, m - .13, z], R, R, 16, false)
        .cyl([x, m + .13, z], [x, y1, z], R, R, 16, false)
      g.set(on ? GLOW : RUBBER, on ? [.2, .52, .5] : [.05, .07, .07], LIT(on ? 1 : 0)).cyl([x, m - .13, z], [x, m + .13,
        z], R * .8, R * .8, 16, false)
      g.set(STEEL, [1.3, 1.32, 1.35], { rust: .3, grow: .3 })
      for (const y of [m - .14, m + .14, y0 + h * .12, y1 - h * .12]) {
        g.cyl([x, y - .016, z], [x, y + .016, z], R * 1.28, R * 1.28, 16)
      }
      for (let j = 0; j < 3; j++) {
        g.cyl([x + Math.cos(j * TAU / 3 + .5) * R, m - .13, z + Math.sin(j * TAU / 3 + .5) * R], [
          x + Math.cos(j * TAU / 3 + .5) * R,
          m + .13,
          z + Math.sin(j * TAU / 3 + .5) * R
        ], .004, .004, 5, false)
      }
      g.set(CERAMIC, q < .5 ? [.9, .45, .08] : [.15, .4, .5], LIT(2)).cyl([x, y0 + h * .2, z], [x, y0 + h * .2 + .05,
        z], R * 1.03, R * 1.03, 16, false)
    }
  }
  g.back()
}

// On the frame of a door, z towards whoever is about to press it. Returns where its light belongs
export function doorPlate(g, x, z, key) {
  const was = g.solid
  g.solid = false
  g.tough = true
  g.set(CERAMIC, [.9, .9, .87], { rust: .4, grow: .4, ex: 4 }).slab(x - .062, 1.1, z, x + .062, 1.36, z + .022, .008)
  g.set(CERAMIC, [.03, .032, .036], LIT(2)).slab(x - .048, 1.125, z + .02, x + .048, 1.335, z + .025, .003)
  g.solid = was
  g.tough = false
  const p = g.pt([x, 1.23, z + .027])
  const e = g.pt([x, 1.23, z + 1.027])
  return { p, n: [e[0] - p[0], e[2] - p[2]], key }
}

// Beside the door, on the side the handle is. A rocker he can press (game/parts.js, kind 'switch')
export function lightSwitch(c, x, z) {
  const { g } = c
  const was = g.solid
  g.solid = false
  g.tough = true
  g.set(CERAMIC, [.92, .91, .86], { rust: .3, grow: .4, ex: 4 }).slab(x - .038, 1.17, z, x + .038, 1.29, z + .012, .004)
  g.set(CERAMIC, [.98, .97, .92], LIT(2)).push().move(x, 1.23, z + .012).rotX(.12).slab(-.017, -.034, -.004, .017, .034,
    .009, .003).pop()
  g.set(LAMP, [.3, .5, .36], LIT(1)).slab(x - .004, 1.276, z + .011, x + .004, 1.28, z + .0135, 0)
  g.solid = was
  g.tough = false
  c.part([x, 1.23, z + .02], 'switch')
}
