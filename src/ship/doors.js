// Door leaves. Built in the background like rooms; o is plain data: kind, lock, seed, w, h, a, b (the cells on either
// side), sig (which side is flooded).
import { Geo, M, plank } from './geo.js'
import { LAST } from './names.js'
import { text } from './signs.js'
import { gate } from './tram.js'

const DOOR = each('door')
const kindOf = t => DOOR[t] || 'metal'

// Doors slide into the wall towards +x, so nothing sticks out: a hollow for the fingers, in the edge that is the last
// to go in. A frame round a dark floor, from depth `lo` to `hi`, x0 to x1 from that edge
function grip(g, w, z, lo, hi, t, { x0 = 0, x1 = .1, y = 1.07, h = .15, o = { rust: .25, grow: .05 } } = {}) {
  const a = -w / 2 + x0
  const b = -w / 2 + x1
  const u = (b - a) * .24
  const v = .022
  const q = (x0, y0, x1, y1, d0, d1, e) => g.slab(x0, y0, z > 0 ? d0 : -d1, x1, y1, z > 0 ? d1 : -d0, e)
  const l = lo - .004
  g.set(M.STEEL, t.map(c => c * .3), { ...o, rust: .1 })
  q(a + u - .003, y - h / 2 - .003, b - u + .003, y + h / 2 + .003, l, lo + .002, 0)
  g.set(M.STEEL, t, o)
  q(a, y - h / 2 - v, b, y - h / 2, l, hi, .003)
  q(a, y + h / 2, b, y + h / 2 + v, l, hi, .003)
  q(a, y - h / 2, a + u, y + h / 2, l, hi, .003)
  q(b - u, y - h / 2, b, y + h / 2, l, hi, .003)
}

const LO = 1.07 - .097
const HI = 1.07 + .097 // where the stile makes room for it

// stiles, rails and panels; an office has a pane in it, a cabin a name
function wooden(g, r, k, t) {
  const { w, h } = k
  const wood = r.pick([[1.35, 1.2, 1], [.85, .62, .48], [1.1, .72, .5], [1.2, 2.1, 2.5], [1.9, 2.5, 3]])
  const o = { rust: .1, grow: .3 }
  const pane = 'office library school observation'.includes(t)
  const a = w / 2
  const s = .12
  const ys = r.pick([[.2, .86, 1.0, h - .13], [.2, .7, .82, 1.4, 1.52, h - .13]])
  if (pane) ys.splice(0, 9, .2, .92, 1.06, h - .13)
  g.set(M.TIMBER, wood, o).slab(-a, 0, -.03, a, h, .03, .004)
  for (const z of [-1, 1]) {
    const f = (x0, y0, x1, y1, d = .05, b = .008) => g.slab(x0, y0, z > 0 ? .01 : -d, x1, y1, z > 0 ? d : -.01, b)
    g.set(M.TIMBER, wood.map(v => v * .94), o)
    f(-a, 0, -a + s, LO)
    f(-a, HI, -a + s, h)
    f(a - s, 0, a, h)
    f(-a + s, 0, a - s, ys[0])
    f(-a + s, ys.at(-1), a - s, h)
    for (let i = 1; i < ys.length - 1; i += 2) f(-a + s, ys[i], a - s, ys[i + 1])
    for (let i = 0; i < ys.length; i += 2) {
      if (pane && i) {
        g.set(M.CERAMIC, [.2, .27, .25], { rust: 0, grow: .2, ex: 2 })
        f(-a + s, ys[i], a - s, ys[i + 1], .034, .001)
        g.set(M.TIMBER, wood, o)
        f(-.012, ys[i], .012, ys[i + 1], .045, .003)
      } else {
        g.set(M.TIMBER, plank(r, wood, .95, 1.08), o)
        f(-a + s + .05, ys[i] + .05, a - s - .05, ys[i + 1] - .05, .042, .012)
      }
    }
    grip(g, w, z, .03, .053, [1.7, 1.25, .6], { x1: s })
    if (t === 'quarters') {
      g.push()
      if (z < 0) g.rotY(Math.PI)
      g.set(M.STEEL, [1.7, 1.25, .6], { rust: .1, grow: 0 }).slab(-.17, 1.555, .048, .17, 1.645, .054, .003)
      text(g, r.pick(LAST).toUpperCase().slice(0, 10), 0, 1.6, .0555, .055, [.9, .68, .34], { ink: 1, width: .3 })
      g.pop()
    }
  }
}

function shell(g, r, k, t) { // smooth and wiped down, with a porthole to look before entering
  const { w, h } = k
  const a = w / 2
  const c = r.pick([[.98, .97, .92], [.55, .74, .7], [.92, .84, .6], [.8, .42, .3]])
  const o = { rust: 0, grow: .3, ex: 2 }
  const R = r.pick([.17, .2])
  const two = 'kitchen mess galley diner'.includes(t)
  g.set(M.CERAMIC, c, o).slab(-a, 0, -.05, a, h, .05, .02)
  for (const z of [-1, 1]) {
    for (const x of two ? [-.2, .2] : [0]) {
      const q = two ? .13 : R
      g.set(M.STEEL, [1.3, 1.3, 1.3], { rust: .2, grow: .1 }).cyl([x, 1.62, z * .045], [x, 1.62, z * .064], q + .035,
        q + .03, 26)
      g.set(M.CERAMIC, [.05, .075, .075], { rust: 0, grow: 0, ex: 2 }).cyl([x, 1.62, z * .06], [x, 1.62, z * .067], q,
        q, 26)
    }
    g.set(M.STEEL, [1.2, 1.2, 1.2], { rust: .3, grow: .2 }).slab(-a + .03, .04, z * .052 - .004, a - .03, .26,
      z * .052 + .004, .003)
    grip(g, w, z, .05, .064, [1.5, 1.5, 1.5], { x0: .03, x1: .125 })
  }
}

function plate(g, r, k, tint) { // the yard's own: pressed ribs, or a painted lower half
  const { w, h } = k
  const a = w / 2
  g.set(M.PANEL, tint, { rust: .85, grow: .2 }).slab(-a, 0, -.045, a, h, .045, .012)
  const rib = r.chance(.5)
  for (const z of [-1, 1]) {
    if (rib) {
      for (let i = 0; i < 6; i++) {
        const x = -a + .14 + i * (w - .28) / 5
        g.slab(x - .035, .2, z * .05 - .012, x + .035, h - .2, z * .05 + .012, .01)
      }
    } else {
      g.set(M.PANEL, [1.2, .8, .2], { rust: .8 })
      for (let i = 0; i < 5; i++) {
        const x = -a + .08 + i * (w - .16) / 5
        g.quad(
          ...(z > 0
            ? [[x, .12, .047], [x + .1, .12, .047], [x + .22, .5, .047], [x + .12, .5, .047]]
            : [[x + .12, .5, -.047], [x + .22, .5, -.047], [x + .1, .12, -.047], [x, .12, -.047]])
        )
      }
      g.set(M.STEEL, [.8, .8, .8], { rust: .7 }).slab(-a + .1, 1.35, z * .05 - .006, a - .1, 1.5, z * .05 + .006, .006)
    }
    g.set(M.STEEL, [.8, .8, .8], { rust: .8 }).slab(-a, 0, z * .055 - .008, -a + .08, LO, z * .055 + .008, .006).slab(
      -a,
      HI,
      z * .055 - .008,
      -a + .08,
      h,
      z * .055 + .008,
      .006
    ).slab(a - .08, 0, z * .055 - .008, a, h, z * .055 + .008, .006)
    grip(g, w, z, .045, .065, [1, 1, 1])
  }
}

import { roomAt } from './layout.js'
import { blades } from './tunnels.js'
import { lookOf, COND, conditionOf } from './plan.js'
import { Dice } from '../lib/chance.js'
import { each } from '../rooms/index.js'

// A narrow window at eye height: a screwed frame and wired glass, too scratched and dark to see through
function lookThrough(g, r, w, h, z) {
  r.f()
  const was = g.rng
  const a = Math.min(w * .3, .34)
  const y0 = h * .66
  const y1 = h * .78
  const f = .045
  const box = (x0, u, x1, v, d0, d1, b = 0) => g.slab(x0, u, z > 0 ? d0 : -d1, x1, v, z > 0 ? d1 : -d0, b)
  g.rng = new Dice(5)
  const E = { rust: .35, grow: .1 }
  g.set(M.STEEL, [1.15, 1.15, 1.12], E)
  box(-a, y1, a, y1 + f, .046, .064, .004)
  box(-a, y0 - f, a, y0, .046, .064, .004)
  box(-a - f, y0 - f, -a, y1 + f, .046, .064, .004)
  box(a, y0 - f, a + f, y1 + f, .046, .064, .004)
  g.set(M.CERAMIC, [.04, .058, .058], { rust: 0, grow: 0, ex: 2 })
  box(-a, y0, a, y1, .046, .053)
  if (!g.low) {
    g.set(M.CERAMIC, [.15, .18, .175], { rust: 0, grow: 0, ex: 2 })
    for (let x = -a + .05; x < a - .02; x += .05) {
      box(x - .001, y0, x + .001, y1, .053, .0534)
    }
    for (let y = y0 + .05; y < y1 - .01; y += .05) {
      box(-a, y - .001, a, y + .001, .053, .0534)
    }
    g.set(M.STEEL, [.7, .7, .68], E)
    for (const x of [-a - f / 2, 0, a + f / 2]) {
      for (const y of [y0 - f / 2, y1 + f / 2]) {
        g.cyl([x, y, z * .064], [x, y, z * .068], .008, .007, 6)
      }
    }
  }
  g.rng = was
}

// The heavy leaf between two stretches of corridor, and of some rooms: one solid plate, stiffened in one of three ways.
// It slides, so nothing on it is thicker than its edges
function leaf(g, r, k, tint, col) {
  const { w, h } = k
  const a = w / 2
  const F = .036
  const kind = r.pick(['fields', 'braced', 'smooth'])
  const S = [.8, .8, .8]
  const f = [.02, .024, .034][g.low || 0]
  const P = o => g.set(M.PANEL, tint, { rust: .85, grow: .2, ...o })
  g.slab(-a, 0, -F, a, h, F, .012)
  for (const z of [-1, 1]) {
    g.push()
    if (z < 0) g.rotY(Math.PI)
    const x0 = -a + .16
    const x1 = a - .16
    const field = (y0, y1, u = x0, v = x1) => g.press(u, y0, v, y1, F + .011, f, F - .001, { c: .07, k: .45 })
    // two pressed fields, the upper one round the window
    if (kind === 'fields') {
      P()
      field(.36, .9)
      field(1.42, h - .14)
    } // crossed stiffeners below
    else if (kind === 'braced') {
      P()
      field(1.42, h - .14)
      const X = x1 - x0
      const Y = .86
      const L = Math.hypot(X, Y)
      for (const s of [1, -1]) {
        g.push().move(0, .36 + Y / 2, s > 0 ? 0 : .0015).rotZ(s * Math.atan2(Y, X))
        g.press(-L / 2, -.045, L / 2, .045, F + .011, .018, F - .001, { k: .45 })
        g.pop()
      }
    } // plain, with the stripe of the corridor running on across it
    else {g.set(M.PANEL, col, { rust: .7, grow: .2 }).press(-a + .1, 1.24, a - .1, 1.36, F + .004, .008, F - .001, {
        k: .8
      })}
    g.set(M.STEEL, S, { rust: .5, grow: .2 }).slab(x0 - .04, .05, F - .004, x1 + .04, .28, F + .005, .003).set(M.STEEL,
      S, { rust: .8 }).slab(-a, 0, F - .002, -a + .1, LO, .064, .006).slab(-a, HI, F - .002, -a + .1, h, .064, .006)
      .slab(a - .1, 0, F - .002, a, h, .064, .006)
    g.set(M.PAPER, [1, .9, .7], { ex: 4 + r.i(0, 3), rust: .4 }).slab(-.17, .98, F - .002, .17, 1.3,
      F + (kind === 'smooth' ? .007 : kind === 'braced' ? .014 : .003), .001)
    g.pop()
    lookThrough(g, r, w, h, z)
    grip(g, w, z, F, .065, [1, 1, 1])
  }
}

export function doorGeo(k, low) {
  if (k.lock) return lockGeo(k, low)
  if (k.tram) {
    const g = new Geo(new Dice(7))
    g.low = low
    gate(g, k)
    return g.finish()
  }
  const { w, h } = k
  const r = new Dice(k.seed)
  const g = new Geo(r)
  const ra = roomAt(...k.a)
  const rb = roomAt(...k.b)
  const rm = rb?.type === 'corridor' || !rb ? ra : rb
  const ds = lookOf(rm)
  const tint = r.pick([ds.walls[0], ds.walls[1], ds.col.map(v => .15 + v * 2)])
  g.low = low
  g.place([ra, rb].filter(Boolean).map(q => COND[conditionOf(q)]).sort((a, b) => a.grime - b.grime)[0])
  g.set(M.PANEL, tint, { rust: .85, grow: .2 })
  if (k.kind === 'fan') {
    blades(g, r, k.w > 2)
    return g.finish()
  }
  if (k.kind === 'door') {
    const t = rm.type
    const q = kindOf(t)
    if (q === 'wood') {
      wooden(g, r, k, t)
      return g.finish()
    }
    if (q === 'shell') {
      shell(g, r, k, t)
      return g.finish()
    }
    if (r.chance(.6)) {
      plate(g, r, k, tint)
      return g.finish()
    }
  }
  if (k.kind === 'vent') { // louvred cover on a rail
    for (const [a, b, c, d] of [[-w / 2, 0, w / 2, .09], [-w / 2, h - .09, w / 2, h], [-w / 2, .09, -w / 2 + .09,
      h - .09], [w / 2 - .09, .09, w / 2, h - .09]])
    {
      g.slab(a, b, -.035, c, d, .035, .01)
    }
    g.set(M.STEEL, [.7, .7, .7], { rust: .8 })
    for (let y = .13; y < h - .1; y += .085) {
      g.push().move(0, y, 0).rotX(.6)
      g.box(0, 0, 0, w - .18, .012, .085, .003)
      g.pop()
    }
    for (const z of [-1, 1]) {
      grip(g, w, z, .035, .05, [1, 1, 1], { x0: .004, x1: .086, y: h / 2, h: .13 })
    }
  } else {
    leaf(g, r, k, tint, ds.col.map(v => .12 + v * 1.7))
  }
  return g.finish()
}

// watertight door: a ribbed slab, a hand wheel, and a lamp that tells what stands behind it
function lockGeo(o, low) {
  const { w, h } = o
  const r = new Dice(o.seed)
  const g = new Geo(r)
  g.low = low
  const S = M.STEEL
  const P = M.PANEL
  g.place(COND.worn)
  g.set(P, [.62, .66, .62], { rust: .9 }).slab(-w / 2, 0, -.075, w / 2, h, .075, .03)
  g.solid = false
  for (const z of [-1, 1]) {
    const f = (a, b, c, d, t) => g.slab(a, b, z > 0 ? .06 : -.075 - t, c, d, z > 0 ? .075 + t : -.06, .008)
    g.set(S, [.85, .85, .82], { rust: .8 })
    for (const y of [.35, .95, 1.75, 2.15]) {
      f(-w / 2 + .06, y - .04, w / 2 - .06, y + .04, .04)
    }
    for (const x of [-w / 2 + .09, w / 2 - .09]) f(x - .05, .05, x + .05, h - .05, .045)
    g.set(P, [1.35, .85, .15], { rust: .6 })
    const R = .24
    const y = 1.34
    const Z = z * .17
    const ring = []
    for (let i = 0; i <= 24; i++) {
      ring.push([Math.cos(i * .2618) * R, y + Math.sin(i * .2618) * R, Z])
    }
    g.tube(ring, .02, 8)
    g.set(S, [1, 1, 1], { rust: .6 }).cyl([0, y, z * .07], [0, y, Z], .035, .035, 12)
    for (let i = 0; i < 3; i++) {
      const a = i * 1.047
      g.cyl([Math.cos(a) * R, y + Math.sin(a) * R, Z], [-Math.cos(a) * R, y - Math.sin(a) * R, Z], .012, .012, 7)
    }
    const wet = o.sig[z > 0 ? 0 : 1] === '1'
    g.set(S, [.4, .4, .4]).cyl([0, 1.95, z * .07], [0, 1.95, z * .13], .085, .085, 18)
    g.set(M.GLOW, wet ? [1, .16, .03] : [.1, .9, .3], { ex: 1, rust: 0, grow: 0 }).blob(0, 1.95, z * .13, .062, .062,
      .04, 14, 0)
  }
  return g.finish()
}
