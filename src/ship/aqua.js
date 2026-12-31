// Aquariums. The glass is four quads of WATER; everything behind it (fish, weed, sand, light) is drawn in the shader,
// see id 21 in render/lib.js.
import { M } from './geo.js'
import { cushion } from './cushion.js'
import { text } from './signs.js'
import { FISH as N, scape, fishchart, feeding } from './keeper.js'
import { diceFor } from '../lib/chance.js'

const { CERAMIC, STEEL, LAMP, WATER, GLOW, FABRIC, TIMBER } = M
const SHELL = [.95, .95, .92]
const NEAT = { rust: .1, grow: .1 }
const O = { rust: .3, grow: .35 }
export const Y0 = .6
export const Y1 = 2.3

// The glass round x, z in the current frame. ix: half length .5 + ix * .25 (0-11), iz: half depth .3 + iz * .2 (0-4).
// sides: which faces to draw
export function glass(g, x, z, ix, iz, on, sides = 'fblr') {
  const hx = .5 + ix * .25
  const hz = .3 + iz * .2
  const c = g.pt([x, 0, z])
  const a = g.pt([x + 1, 0, z])
  const swap = Math.abs(a[2] - c[2]) > .5
  const was = g.solid
  const uv = p => {
    const q = g.pt(p)
    return [q[0] - c[0] + 10, q[2] - c[2] + 10]
  }
  g.solid = false
  if (on) {
    g.set(WATER, [1, 1, 1], { rust: 0, grow: 0, ex: 132 + ix + 12 * iz + (swap ? 60 : 0) })
  } else {
    g.solid = was
    dry(g, x, z, hx, hz, sides)
    return [hx, hz]
  }
  const F = { f: [[-hx, hz], [hx, hz], [0, 0, 1]], b: [[hx, -hz], [-hx, -hz], [0, 0, -1]],
    r: [[hx, hz], [hx, -hz], [1, 0, 0]], l: [[-hx, -hz], [-hx, hz], [-1, 0, 0]] }
  for (const s of sides) {
    const [p, q, n] = F[s]
    const A = [x + p[0], Y0, z + p[1]]
    const B = [x + q[0], Y0, z + q[1]]
    const C = [x + q[0], Y1, z + q[1]]
    const D = [x + p[0], Y1, z + p[1]]
    g.quad(A, B, C, D, n, [...uv(A), ...uv(B), ...uv(C), ...uv(D)])
  }
  g.solid = was
  return [hx, hz]
}

// A tank nobody filled again: rippled sand, stones, weed gone to paper, what is left of the fish, and green crusts low
// on glass that is otherwise clear
function dry(g, x, z, hx, hz, sides) {
  const dice = g.rng
  const was = g.solid
  const r = diceFor('swell', Math.round(g.m[12] * 40), Math.round(g.m[14] * 40))
  const ph = [r.r(0, 6), r.r(0, 6), r.r(0, 6)]
  const P = { rust: 0, grow: .05 }
  g.rng = r
  g.solid = false
  const sand = (a, b) =>
    Y0 + .1 + .05 * Math.sin(a * 1.7 + ph[0]) * Math.sin(b * 2.3 + ph[1]) +
    .012 * Math.sin(a * 21 + Math.sin(b * 5 + ph[2]) * 2) + .05 * Math.max(0, Math.abs(a) / hx - .7)
  const at = () => {
    const a = r.r(-.86, .86) * hx
    const b = r.r(-.75, .75) * hz
    return [x + a, sand(a, b), z + b]
  }
  {
    const n0 = g.n
    g.set(CERAMIC, [.62, .53, .38], { rust: .2, grow: .12, ex: 4 }).sheet(Math.round(hx * 22), Math.round(8 + hz * 8),
      (u, v) => {
        const a = (u * 2 - 1) * hx
        const b = (1 - v * 2) * hz
        return [x + a, sand(a, b), z + b]
      }).laid(n0)
  }
  if (!sides.includes('b')) {
    g.set(CERAMIC, [.2, .26, .2], { rust: .3, grow: .5, ex: 4 }).slab(x - hx, Y0, z - hz - .02, x + hx, Y1, z - hz, 0)
  }
  const n = Math.round(4 + hx * hz * 5)
  for (let i = 0; i < n; i++) {
    const p = at()
    const s = r.r(.03, .11)
    g.set(CERAMIC, [.42, .4, .37].map(v => v * r.r(.6, 1.2)), { rust: .2, grow: .2, ex: 4 }).blob(p[0], p[1] + s * .2,
      p[2], s * r.r(.8, 1.4), s * .7, s, 11, .25)
  }
  for (let i = 0; i < n * 2; i++) {
    const p = at()
    const k = r.i(2, 4)
    const h = r.r(.12, .5)
    const t = r.pick([[.75, .6, .3], [.6, .5, .28], [.5, .55, .28]])
    for (let j = 0; j < k; j++) {
      const a = r.r(0, 6.283)
      const up = r.chance(.5) ? 1.6 : .2
      g.set(M.LEAF, t.map(v => v * r.r(.6, 1)), { rust: .8 }).leaf([p[0], p[1] - .01, p[2]], [Math.cos(a), up,
        Math.sin(a)], h, .018, up > 1 ? 1.7 : .3, 6, .5)
    }
  }
  const f = 2 + Math.round(hx * 1.5)
  for (let i = 0; i < f; i++) {
    const p = at()
    const L = r.r(.1, .19)
    const a = r.r(0, 6.283)
    g.push().move(p[0], p[1] + .012, p[2]).rotY(a)
    g.set(CERAMIC, [.85, .8, .66], { rust: 0, grow: 0, ex: 2 }).tube([[-L * .3, .004, 0], [L * .1, .008, .004], [
      L * .45,
      .004,
      0
    ]], .003, 5)
    g.blob(-L * .42, .004, 0, L * .15, .009, L * .09, 10, .1)
    for (let q = 0; q < 7; q++) {
      const u = -L * .22 + q * L * .085
      const w = L * .17 * (1 - q * .11)
      for (const s of [-1, 1]) {
        g.tube([[u, .006, 0], [u + w * .25, .009, s * w * .6], [u + w * .6, .001, s * w]], .0013, 4)
      }
    }
    for (const s of [-1, 0, 1]) {
      g.tube([[L * .45, .004, 0], [L * .6, .003, s * L * .11]], .0014, 4)
    }
    g.pop()
  }
  if (hx > 1.2) scape(g, r, x, z, hx, hz, sand)
  {
    const p = at()
    g.push().move(p[0], p[1] + .05, p[2]).rotY(r.r(0, 6)).rotZ(1.35)
    g.set(CERAMIC, [.75, .42, .26], { rust: 0, grow: .1, ex: 4 }).lathe(0, 0, 0, [[0, 0], [.03, 0], [.065, .06], [.07,
      .12], [.045, .19], [.028, .22], [.04, .25], [.034, .25], [.022, .22], [.035, .19], [0, .1]], 18)
    g.pop()
  }
  const F = { f: [0, 1, hx, hz], b: [0, -1, hx, hz], r: [1, 0, hz, hx], l: [-1, 0, hz, hx] }
  for (const s of sides) {
    const [nx, nz, w, d] = F[s]
    const q = .004
    const on = (a, h) => nx ? [x + nx * (d + q), h, z - nx * a] : [x + nz * a, h, z + nz * (d + q)]
    // the crust
    const from = g.n
    g.set(CERAMIC, [.16, .2, .11], { rust: .2, grow: .35, ex: 4 })
    {
      const m = Math.round(w * (g.low ? 30 : 70))
      const e = [r.r(0, 6), r.r(0, 6)]
      const top = u => {
        const a = u * w
        return .05 + .025 * Math.sin(a * 3 + e[0]) + .014 * Math.sin(a * 11 + e[1]) + .008 * Math.sin(a * 37) +
          .006 * Math.sin(a * 83) + .16 * Math.abs(u) ** 14
      }
      g.sheet(m, 1, (u, v) => {
        const a = u * 2 - 1
        return on(a * w, Y0 + top(a) * v)
      })
    }
    for (let i = Math.round(20 + w * 60); i--;) {
      const far = r.f() ** 2.6
      const edge = r.chance(.25)
      const a = edge ? (r.chance(.5) ? 1 : -1) * w * (1 - r.f() ** 2 * .06) : r.r(-.99, .99) * w
      const h = Y0 + (edge ? r.r(.05, 1.05) : .03 + far * 1)
      const R = r.r(.004, .03) * (1 - far * .7)
      const e = r.r(0, 6)
      if (Math.abs(a) > w - R * 1.4) continue
      g.sheet(11, 1, (u, v) => {
        const t = -u * 6.283
        const k = R * v * (1 + .16 * Math.sin(t * 2 + e) + .1 * Math.sin(t * 5 + e))
        return on(a + Math.cos(t) * k, h + Math.sin(t) * k)
      })
    }
    {
      const a = g.pt([0, 0, 0])
      const b = g.pt([nx, 0, nz])
      for (let i = from; i < g.n; i++) {
        for (let q = 0; q < 3; q++) g.nor[i * 4 + q] = Math.round((b[q] - a[q]) * 127)
      }
    }
    // where the water used to stand
    g.set(CERAMIC, [.5, .5, .42], P)
    {
      const e = r.r(0, 6)
      const W = u => Y0 + 1.08 + .004 * Math.sin(u * 40 + e)
      let u = -1
      while (u < 1) {
        const v = Math.min(1, u + r.r(.03, .22))
        g.quad(on(u * w, W(u)), on(v * w, W(v)), on(v * w, W(v) + r.r(.003, .012)), on(u * w, W(u) + r.r(.003, .012)), [
          nx,
          0,
          nz
        ], [0, 0, 1, 0, 1, 1, 0, 1])
        u = v + r.r(0, .08)
      }
    }
    g.set(M.GLOW, [.16, .18, .17], { rust: 0, grow: 0, ex: 1 })
    for (let i = 0; i < 2; i++) {
      const a = r.r(-.8, .6) * w
      const k = r.r(.1, .3)
      g.quad(on(a, Y0 + .4), on(a + .006, Y0 + .4), on(a + k + .006, Y1 - .1), on(a + k, Y1 - .1), [nx, 0, nz], [0, 0,
        1, 0, 1, 1, 0, 1])
    }
  }
  g.rng = dice
  g.solid = was
}

export const AQUA = {
  // one long tank down the middle, from hip to over his head, and seats to look at it from
  aquarium(k) {
    const { c, g, W, D, H, T, room } = k
    const r = diceFor('aquarium', room.seed)
    const along = W >= D
    const L = along ? W : D
    const Q = along ? D : W
    const on = c.lampState(.88) && !c.spilt ? 1 : 0
    const ix = Math.max(2, Math.min(11, Math.floor((L / 2 - T - 1.9 - .5) / .25)))
    const iz = Math.max(0, Math.min(4, Math.floor((Q / 2 - T - 1.75 - .3) / .2)))
    g.push().move(W / 2, 0, D / 2)
    if (!along) g.rotY(Math.PI / 2)
    const [hx, hz] = glass(g, 0, 0, ix, iz, on)
    const E = { ...O, ex: 4 }
    g.set(CERAMIC, SHELL, E).slab(-hx - .09, 0, -hz - .09, hx + .09, .12, hz + .09, .02).slab(-hx - .05, .12, -hz - .05,
      hx + .05, Y0 - .05, hz + .05, .03).slab(-hx - .11, Y0 - .06, -hz - .11, hx + .11, Y0, hz + .11, .025).slab(
        -hx - .11,
        Y1,
        -hz - .11,
        hx + .11,
        Y1 + .09,
        hz + .11,
        .03
      ).slab(-hx - .04, Y1 + .08, -hz - .04, hx + .04, H, hz + .04, .03)
    g.hit(0, 1.2, 0, hx * 2 + .16, 2.4, hz * 2 + .16)
    g.solid = false
    g.set(STEEL, [.5, .52, .52], NEAT)
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        g.slab(a * hx - .014, Y0, b * hz - .014, a * hx + .014, Y1, b * hz + .014, .003)
      }
    }
    g.set(LAMP, on ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, ex: on })
    g.tough = 1
    for (const s of [-1, 1]) {
      g.slab(-hx, Y1 + .02, s * (hz + .108), hx, Y1 + .035, s * (hz + .115), 0)
    }
    g.tough = 0
    if (on) {
      const n = hx > 1.8 ? 2 : 1
      for (const s of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          c.lamp([(i - (n - 1) / 2) * hx, 1.5, s * (hz + .45)], [.28, 1.05, 1.2], 1, 7)
        }
      }
    }
    const a = r.i(0, 4)
    for (const s of [-1, 1]) {
      g.push().rotY(s > 0 ? 0 : Math.PI)
      for (const u of [-1, 1]) {
        const x = u * hx * .55
        g.set(STEEL, [1.5, 1.3, .8], NEAT).slab(x - .2, Y0 - .2, hz + .05, x + .2, Y0 - .09, hz + .058, .002)
        text(g, N[(a + (s + u + 2) / 2 + (u > 0 ? 2 : 0)) % 5], x, Y0 - .145, hz + .06, .055, [.12, .1, .06], {
          ink: 1
        })
      }
      g.pop()
    }
    for (const s of [-1, 1]) {
      c.use('look', [0, 1.45, s * hz], { what: on ? 'aquarium' : 'aquadead', label: 'The fish' })
      const z = s * (hz + 1.15)
      g.solid = true
      g.set(CERAMIC, SHELL, E).slab(-.75, 0, z - .17, .75, .34, z + .17, .07)
      g.set(FABRIC, r.pick([[.12, .28, .34], [.35, .14, .1], [.5, .4, .22]]), O).push().move(0, .335, z)
      cushion(g, r, 1.6, .1, .46, { sag: .03, crown: .015, nu: 20, nv: 10 })
      g.pop()
      g.hit(0, .21, z, 1.6, .42, .46)
      g.solid = false
      if (on) c.use('seat', [0, 1.03, z], { what: 'aquaseat', f: [0, 0, -s] })
    }
    g.pop()
    g.solid = true
    let i = 0
    k.each(() => {
      const q = i++ % 3
      if (i === 3 || i === 6) {
        ;(i === 3 ? fishchart : feeding)(c)
      } else if (q === 1) {
        g.set(CERAMIC, SHELL, E).lathe(0, 0, .34, [[0, 0], [.2, 0], [.27, .1], [.3, .5], [.27, .56], [.24, .5], [0,
          .5]], 26)
        for (let j = 0; j < 3; j++) c.plant([r.r(-.1, .1), .5, .34 + r.r(-.1, .1)], r.r(.5, .95))
        g.hit(0, .3, .34, .55, .6, .55)
      } else {
        const s = c.lampState(.75)
        g.solid = false
        g.set(CERAMIC, SHELL, E).slab(-.32, 1.9, 0, .32, 1.96, .12, .02)
        g.set(LAMP, s ? [1, .75, .45] : [.09, .09, .09], { rust: 0, grow: 0, ex: s }).slab(-.29, 1.885, .03, .29, 1.9,
          .1, 0)
        if (s) c.lamp([0, 1.8, .25], [.9, .6, .34], s, 5)
        g.solid = true
      }
    })
  }
}

export function aquawall(c) { // a smaller one in its cabinet, against a wall
  const { g } = c
  const r = diceFor('fish tank', c.seed)
  const on = c.lampState(.75) && !c.spilt ? 1 : 0
  const ix = 2
  const z = .36
  const E = { ...O, ex: 4 }
  const [hx, hz] = glass(g, 0, z, ix, 0, on, 'flr')
  g.set(CERAMIC, SHELL, E).slab(-hx - .06, 0, .02, hx + .06, Y0, z + hz + .04, .035).slab(-hx - .06, Y1, .02, hx + .06,
    Y1 + .16, z + hz + .04, .035)
  g.hit(0, 1.2, .35, hx * 2 + .12, 2.4, .7)
  g.solid = false
  g.set(STEEL, [.5, .52, .52], NEAT)
  for (const s of [-1, 1]) {
    g.slab(s * hx - .012, Y0, z + hz - .012, s * hx + .012, Y1, z + hz + .012, .003)
    const x = s * hx * .5
    g.set(CERAMIC, [.8, .8, .77], E).slab(x - hx * .47, .08, z + hz + .04, x + hx * .47, Y0 - .06, z + hz + .052, .006)
    g.set(STEEL, [.5, .52, .52], NEAT)
  }
  g.tough = 1 /* the light of a tank is in its water: this strip never goes out alone */
  g.set(LAMP, on ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, ex: on }).slab(-hx, Y1 - .012, z + hz + .01, hx,
    Y1, z + hz + .03, 0)
  g.tough = 0
  g.solid = true
  if (on) c.lamp([0, 1.4, z + hz + .4], [.24, .9, 1.02], 1, 5.5)
  c.use('look', [0, 1.45, z + hz], { what: on ? 'aquarium' : 'aquadead', label: 'The fish' })
  r.f()
}

// the one somebody brought from home: a narrow tank in a walnut cabinet, the same water as the big ones
export function fishbowl(c) {
  const { g } = c
  const on = c.lampState(.75) && !c.spilt ? 1 : 0
  const z = .38
  const W = [.62, .36, .2]
  const P = { rust: 0, grow: .2 }
  const B = [2, 1.5, .62]
  const [hx, hz] = glass(g, 0, z, 0, 0, on, 'flr')
  const Z = z + hz
  const a = hx + .035
  g.set(TIMBER, W, P).slab(-a, .07, .04, a, Y0 - .04, Z + .03, .008).slab(-a - .025, Y0 - .045, .03, a + .025, Y0,
    Z + .055, .01).slab(-a - .025, Y1, .03, a + .025, Y1 + .03, Z + .055, .008).slab(-a, Y1 + .03, .04, a, Y1 + .15,
      Z + .03, .012)
  g.hit(0, 1.2, .37, a * 2, 2.4, .7)
  g.solid = false
  // two doors, and a post at each corner
  g.set(TIMBER, W.map(v => v * .5), P).slab(-a + .04, 0, .06, a - .04, .08, Z - .02, .003)
  for (const s of [-1, 1]) {
    g.set(TIMBER, W.map(v => v * 1.1), P).slab(s * a / 2 - a / 2 + .02, .1, Z + .028, s * a / 2 + a / 2 - .02, Y0 - .07,
      Z + .042, .006)
    g.set(STEEL, B, { rust: 0, grow: 0 }).cyl([s * .045, .34, Z + .04], [s * .045, .34, Z + .062], .008, .013, 12)
    g.set(TIMBER, W, P).slab(s * (hx + .012) - .014, Y0, Z - .016, s * (hx + .012) + .014, Y1, Z + .014, .004)
  }
  g.set(LAMP, on ? [.5, .95, 1] : [.5, .5, .46], { rust: 0, grow: 0, ex: on }).slab(-hx + .03, Y1 - .012, Z + .016,
    hx - .03, Y1, Z + .034, 0)
  g.solid = true
  if (on) c.lamp([0, 1.4, Z + .4], [.2, .75, .85], 1, 5)
  c.use('look', [0, 1.4, Z], { what: on ? 'bowl' : 'aquadead', label: 'Fish tank', f: [0, 0, -1] })
}
