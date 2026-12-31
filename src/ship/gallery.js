// High up in the big halls of the planned ship. Most have a walkway all the way round on every deck, with a ladder down
// (around). Where a crane, a
// screen or a window as high as the hall is in the way, a doorway up there opens onto a balcony with a ladder instead
// (balcony). The great hall is a
// street with trees in it (HALL).
import { placesIn } from '../plan/kiosks.js'
import { kiosk } from './kiosk.js'
import { DECK } from './core.js'
import { M } from './geo.js'
import { elder, grass } from './giant.js'
import { diceFor, numberOf } from '../lib/chance.js'

const { PANEL, STEEL, GRATE, LAMP, DIRT, CERAMIC, TREAD } = M
const YEL = [1.2, .85, .2]
const IRON = [1.1, 1.08, 1.02]
const DARK = [.5, .5, .52]
const O = { rust: .5, grow: .25 }

// A railing from a to b (floor at y): two tubes on posts, a toe board, and something that holds him
export function railing(g, a, b, y) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.round(L / 1.6))
  const s = g.solid
  const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const low = g.low ? 6 : 8
  g.solid = false
  g.set(STEEL, IRON, O)
  for (const h of [.55, 1.05]) {
    g.cyl([a[0], y + h, a[1]], [b[0], y + h, b[1]], h > 1 ? .024 : .015, h > 1 ? .024 : .015, low)
  }
  for (let i = 0; i <= n; i++) {
    const p = at(i / n)
    g.cyl([p[0], y - .02, p[1]], [p[0], y + 1.05, p[1]], .02, .02, low)
  }
  g.set(PANEL, YEL, O).slab(Math.min(a[0], b[0]) - .008, y, Math.min(a[1], b[1]) - .008, Math.max(a[0], b[0]) + .008,
    y + .1, Math.max(a[1], b[1]) + .008, 0)
  g.solid = s
  g.hit((a[0] + b[0]) / 2, y + .55, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) + .05, 1.1, Math.abs(b[1] - a[1]) + .05)
}

// In the frame of a wall: u along it, y up, z out into the hall. A floor hung from brackets
function shelf(g, u0, u1, y, T, deep) {
  g.set(GRATE, [.9, .9, .9], { rust: .6, grow: .2 }).slab(u0, y - .05, T, u1, y, T + deep, .004)
  g.set(STEEL, [.75, .75, .75], { rust: .6 }).slab(u0, y - .2, T + deep - .06, u1, y - .05, T + deep, .01)
  g.hit((u0 + u1) / 2, y - .1, T + deep / 2, u1 - u0, .2, deep)
  const s = g.solid
  g.solid = false
  for (let u = u0 + .3, n = Math.max(1, Math.round((u1 - u0 - .6) / 3)), i = 0; i <= n; i++) {
    const x = u + (u1 - u0 - .6) * i / n
    g.slab(x - .04, y - .2, T, x + .04, y - .05, T + deep, .01)
    g.tube([[x, y - .95, T], [x, y - .2, T + deep - .1]], .032, 7)
  }
  g.solid = s
}

export const DEEP = 1.35

// h: the doorway { u, w, e: decks above the floor }. free: which way along the wall there is room for the ladder, 1 or
// -1
export function balcony(c, h, T, free) {
  const { g } = c
  const y = h.e * DECK
  const w = 1.05
  const a = h.u - free * w
  const b = h.u + free * 1.9
  const u0 = Math.min(a, b)
  const u1 = Math.max(a, b)
  const x = b + free * .02
  const z = T + DEEP / 2
  const R = .24
  shelf(g, u0, u1, y, T, DEEP)
  railing(g, [u0, T + DEEP - .03], [u1, T + DEEP - .03], y)
  railing(g, [a, T], [a, T + DEEP - .03], y)
  // a gap where the ladder is
  for (const q of [T + .02, z + .42]) {
    railing(g, [b, q], [b, q === T + .02 ? z - .42 : T + DEEP - .03], y)
  }
  const s = g.solid
  const P = { rust: .7, grow: .3 }
  const X = x + free * .06
  g.solid = false
  g.set(PANEL, YEL, P)
  for (const q of [-R, R]) {
    g.cyl([X, 0, z + q], [X, y + 1.05, z + q], .024, .024, 9)
    for (let k = 1.5; k < y - .4; k += 2.2) {
      g.set(STEEL, DARK, P).slab(X - .02, k, Math.min(z + q, T), X + .02, k + .05, z + q, .002).set(PANEL, YEL, P)
    }
  }
  for (let k = .3; k < y; k += .3) {
    g.cyl([X, k, z - R], [X, k, z + R], .014, .014, 7, false)
  }
  g.solid = s
  // the way up: from the floor, on the far side of the rungs, and over the edge onto the grating
  const far = X + free * .42
  const line = [[far + free * .1, 0, z], [far, .3, z], [far, y - .1, z], [b - free * .45, y, z]].map(p => g.pt(p))
  c.use('ladder', [X, 1.2, z], { up: 1, down: 0, ups: line, to: h.e })
  c.use('ladder', [X, y + .7, z], { up: 0, down: 1, downs: line, to: 0 })
  // a bar across the gap, so that he does not walk off the edge by mistake
  g.solid = false
  g.set(PANEL, YEL, P).cyl([b, y + .95, z - .42], [b, y + .95, z + .42], .018, .018, 8)
  g.solid = s
  g.hit(b, y + .5, z, .05, 1, .84)
  const on = c.lampState(.8)
  g.solid = false
  g.set(STEEL, DARK, O).slab(h.u - .3, y + 2.5, T, h.u + .3, y + 2.56, T + .2, .01)
  g.set(LAMP, on ? [1, .84, .58] : [.09, .08, .07], { rust: 0, grow: 0, ex: on }).slab(h.u - .26, y + 2.485, T + .04,
    h.u + .26, y + 2.5, T + .17, 0)
  g.solid = s
  if (on) c.lamp([h.u, y + 2.35, T + .5], [3, 2.4, 1.6], on, 9)
  // what has to stay clear at its foot
  return [Math.min(b, far) - .4, 0, T, Math.max(b, far) + .5, 2.2, T + DEEP]
}

// Walkways round a hall on every deck above its floor. inWall(side, fn(len)): work in the frame of that wall. doors:
// all openings, { z0: [{ u }], ... }.
// Each has one gap for a ladder, where no door is on any deck. Hands back the floor that has to stay free at the foot
// of the lowest ladder.
export const RING = new Set(['machinehall', 'reactor', 'cryo', 'datahall', 'garden', 'hold'])

export function around(c, { W, D, T, seed, decks, inWall, doors }) {
  const { g } = c
  const was = g.rng
  const r = g.rng = c.r = diceFor('gallery', seed)
  const I = T + DEEP - .03
  const GAP = 1
  const spots = []
  const len = { z0: W, z1: W, x0: D, x1: D }
  const keep = []
  let last = null
  for (const s of ['z0', 'z1', 'x0', 'x1']) {
    for (let u = T + DEEP + 1.4; u <= len[s] - T - DEEP - 1.4; u += .5) {
      if (!doors[s].some(h => Math.abs(h.u - u) < (h.w || 1.3) / 2 + 1.3)) spots.push([s, u])
    }
  }
  for (let e = 1; e < decks; e++) {
    const y = e * DECK
    const free = spots.filter(q => !last || q[0] !== last[0] || Math.abs(q[1] - last[1]) > 3)
    const at = free.length ? r.pick(free) : null
    last = at
    for (const s of ['z0', 'z1', 'x0', 'x1']) {
      inWall(s, L => {
        const end = s[0] === 'z' ? T : T + DEEP
        const bits = at?.[0] === s ? [[end, at[1] - GAP / 2], [at[1] + GAP / 2, L - end]] : [[end, L - end]]
        for (const [a, b] of bits) {
          shelf(g, a, b, y, T, DEEP)
          const p = Math.max(a, I)
          const q = Math.min(b, L - I)
          if (q > p) railing(g, [p, I], [q, I], y)
        }
        for (let n = Math.max(1, Math.round((L - 4) / 7)), i = 0; i < n; i++) {
          const u = L * (i + .5) / n
          const on = c.lampState(.6)
          if (at?.[0] === s && Math.abs(u - at[1]) < 1.2) continue
          g.solid = false
          g.set(STEEL, DARK, O).slab(u - .42, y - .27, T + .55, u + .42, y - .2, T + .8, .01)
          g.set(LAMP, on ? [1, .88, .66] : [.09, .085, .075], { rust: 0, grow: 0, ex: on }).slab(u - .38, y - .278,
            T + .59, u + .38, y - .27, T + .76, 0)
          g.solid = true
          if (on) c.lamp([u, y - .45, T + .7], [3.2, 2.7, 1.9], on, 9)
        }
        if (at?.[0] !== s) return
        const u = at[1]
        const a = u - GAP / 2
        const b = u + GAP / 2
        const z = T + DEEP / 2
        const X = b - .1
        const R = .24
        const P = { rust: .7, grow: .3 }
        const y0 = y - DECK
        railing(g, [a, T], [a, I], y)
        for (const q of [[T + .02, z - .42], [z + .42, I]]) railing(g, [b, q[0]], [b, q[1]], y)
        g.solid = false
        g.set(PANEL, YEL, P).cyl([b, y + .95, z - .42], [b, y + .95, z + .42], .018, .018, 8)
        for (const q of [-R, R]) g.cyl([X, y0, z + q], [X, y + 1.05, z + q], .024, .024, 9)
        for (let k = .3; k < DECK; k += .3) {
          g.cyl([X, y0 + k, z - R], [X, y0 + k, z + R], .014, .014, 7, false)
        }
        g.solid = true
        g.hit(b, y + .5, z, .05, 1, .84)
        const far = X - .4
        const line = [[far - .1, y0, z], [far, y0 + .3, z], [far, y - .1, z], [b + .45, y, z]].map(p => g.pt(p))
        c.use('ladder', [X, y0 + 1.2, z], { up: 1, down: 0, ups: line, to: e })
        c.use('ladder', [X, y + .7, z], { up: 0, down: 1, downs: line, to: e - 1 })
        if (e === 1) {
          const p = g.pt([a - .5, 0, T])
          const q = g.pt([b + .3, 0, T + DEEP + .3])
          keep.push([Math.min(p[0], q[0]), .1, Math.min(p[2], q[2]), Math.max(p[0], q[0]), 2.2, Math.max(p[2], q[2])])
        }
      })
    }
  }
  g.rng = was
  return keep
}

// A bed with a low wall one can sit on
function bed(k, x0, x1, z0, z1) {
  const { c, g, r } = k
  const h = .48
  const t = .16
  g.set(CERAMIC, [.92, .92, .88], { rust: .1, grow: .35, ex: 4 })
  g.slab(x0, 0, z0, x1, h, z0 + t, .03).slab(x0, 0, z1 - t, x1, h, z1, .03).slab(x0, 0, z0 + t, x0 + t, h, z1 - t, .03)
    .slab(x1 - t, 0, z0 + t, x1, h, z1 - t, .03)
  g.set(DIRT, [.8, .75, .65], { rust: 0, grow: 1 }).slab(x0 + t, .1, z0 + t, x1 - t, h - .08, z1 - t, .03)
  g.hit((x0 + x1) / 2, h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0)
  g.solid = false
  for (let i = Math.round((x1 - x0) * (z1 - z0) * 2.2); i--;) {
    const x = r.r(x0 + .3, x1 - .3)
    const z = r.r(z0 + .3, z1 - .3)
    const s = r.r(.25, .6)
    const q = r.f()
    q < .8 ? grass(k, x, h - .1, z, 11, s) : c.plant([x, h - .1, z], s, r.pick(['fern', 'broad', 'blade']))
  }
  g.solid = true
  for (const s of [-1, 1]) {
    c.use('seat', [(x0 + x1) / 2, h + .12, s < 0 ? z0 + .1 : z1 - .1], { what: 'gardenseat', f: [0, 0, s] })
  }
}

export const HALL = { // the places down the middle: placesIn() in src/plan/kiosks.js
  atrium(k) {
    const { c, g, W, D, H, T, room } = k
    const r = c.r = g.rng = diceFor('gallery hall', room.seed)
    const n = Math.round(H / DECK)
    const way = 1.7
    const along = W >= D
    const L = along ? W : D
    const Q = along ? D : W
    g.push()
    if (!along) g.move(0, 0, D).rotY(Math.PI / 2)
    // Walkways
    for (let e = 1; e < n; e++) {
      const y = e * DECK
      g.set(GRATE, [.95, .95, .95], { rust: .5, grow: .25 })
      for (const [x0, z0, x1, z1] of [[T, T, L - T, T + way], [T, Q - T - way, L - T, Q - T], [T, T + way, T + way,
        Q - T - way], [L - T - way, T + way, L - T, Q - T - way]])
      {
        g.set(TREAD, [.9, .9, .88], { rust: .4, grow: .3 }).slab(x0, y - .06, z0, x1, y, z1, .004)
        g.set(PANEL, [1, .98, .9], { rust: .3, grow: .2 }).slab(x0, y - .24, z0, x1, y - .06, z1, .02)
        g.hit((x0 + x1) / 2, y - .12, (z0 + z1) / 2, x1 - x0, .24, z1 - z0)
      }
      const a = T + way - .05
      railing(g, [a, a], [L - a, a], y)
      railing(g, [a, Q - a], [L - a, Q - a], y)
      railing(g, [a, a], [a, Q - a], y)
      railing(g, [L - a, a], [L - a, Q - a], y)
      for (let x = 5; x < L - 3; x += 8) {
        for (const s of [0, 1]) {
          const on = c.lampState(.72)
          const z = s ? Q - T - way / 2 : T + way / 2
          g.solid = false
          g.set(LAMP, on ? [1, .86, .62] : [.09, .085, .075], { rust: 0, grow: 0, ex: on }).slab(x - .5, y - .265,
            z - .06, x + .5, y - .24, z + .06, 0)
          g.solid = true
          if (on && ((x - 5) / 8 + e + s) % 2 === 0) c.lamp([x, y - .4, z], [3.4, 2.8, 1.9], on, 10)
        }
      }
    }
    // posts that carry it all
    for (let x = 8; x < L - 4; x += 8) {
      for (const z of [T + way - .1, Q - T - way + .1]) {
        g.set(PANEL, [1, .98, .92], { rust: .35, grow: .35 }).cyl([x, 0, z], [x, H, z], .13, .13, g.low ? 10 : 16)
        g.hit(x, H / 2, z, .28, H, .28)
      }
    }
    // Beds and trees down the middle, with ways across between them
    const { n: m, step, at } = placesIn(L)
    for (let i = 0; i < m; i++) {
      const x = at[i]
      const w = Math.min(4.2, step / 2 - 1.6)
      const z = Q / 2
      const sold = room.kiosks?.find(q => q.place === i)
      if (sold) {
        kiosk(k, sold.sells, x, z, numberOf('kiosk', room.seed, i))
        continue
      }
      bed(k, x - w, x + w, z - 1.35, z + 1.35)
      g.solid = false
      if (!(i & 1)) {
        elder(k, x, z, Math.min(H - 5, r.r(9, 13)), 0)
        g.hit(x, 1.2, z, .5, 2.4, .5)
      }
      g.solid = true
    }
    for (let i = 0; i <= m; i++) {
      const x = 4 + step * i
      const on = c.lampState(.85)
      if (i === 0 || i === m) continue
      g.set(STEEL, DARK, O).cyl([x, 0, Q / 2], [x, 2.9, Q / 2], .05, .035, 10)
      g.hit(x, 1, Q / 2, .16, 2, .16)
      g.solid = false
      g.lathe(x, 3.32, Q / 2, [[.03, .16], [.26, 0], [.27, .02], [.03, .2]], 16)
      g.set(LAMP, on ? [1, .8, .5] : [.09, .09, .09], { ex: on }).blob(x, 3.12, Q / 2, .15, .19, .15, 14, 0)
      g.solid = true
      if (on) c.lamp([x, 3, Q / 2], [5.2, 4, 2.3], on, 15)
    }
    // Light from above: long fittings under the ceiling
    for (let i = 0; i < m; i++) {
      const x = 4 + step * (i + .5)
      const on = i === m >> 1 ? 1 : c.lampState(.7)
      const y = H - .9
      g.solid = false
      g.set(STEEL, DARK, O)
      for (const a of [-1.6, 1.6]) {
        g.cyl([x + a, y + .1, Q / 2], [x + a, H, Q / 2], .015, .015, 6)
      }
      g.set(PANEL, [1, 1, .95], { rust: .2 }).slab(x - 2.2, y, Q / 2 - .3, x + 2.2, y + .12, Q / 2 + .3, .03)
      g.set(LAMP, on ? [1, .93, .78] : [.09, .09, .085], { rust: 0, grow: 0, ex: on }).slab(x - 2.1, y - .015,
        Q / 2 - .22, x + 2.1, y, Q / 2 + .22, 0)
      g.solid = true
      if (on) c.lamp([x, y - .6, Q / 2], [52, 46, 34], on, 26)
    }
    // Vines from the railings
    for (let i = Math.round(L * .7); i--;) {
      const e = r.i(1, n - 1)
      const s = r.chance(.5)
      const x = r.r(3, L - 3)
      const l = r.r(.5, 2.6)
      if (Math.abs(x % 8) > .4) {
        c.vine([x, e * DECK - .05, s ? T + way + .02 : Q - T - way - .02], l)
      }
    }
    g.pop()
  }
}
