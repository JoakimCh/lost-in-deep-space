// The diner's counter: fluted on the side of the stools, a row of steel cupboards, drawers and shelves on the side
// where the work was done, and the coffee machine.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, PAPER, GLOW } = M
const L4 = { rust: .25, grow: .14, ex: 4 }
const S = { rust: .3, grow: .06 }
const BRIGHT = [1.35, 1.35, 1.3]
const DARK = [.05, .05, .05]

// from a to b along x, .6 deep round z, the stools at -z
export function counter(c, col, a, b, z) {
  const { g } = c
  const r = diceFor('counter', c.seed)
  const w = b - a
  g.own(r)
  g.set(STEEL, [.55, .55, .55], S).slab(a + .03, 0, z - .25, b - .03, .1, z + .22, 0)
  g.set(CERAMIC, col, L4).slab(a, .1, z - .28, b, .98, z - .02, .004).slab(a, .1, z - .28, a + .03, .98, z + .3, .004)
    .slab(b - .03, .1, z - .28, b, .98, z + .3, .004).slab(a, .1, z - .02, b, .125, z + .28, 0)
  const n = Math.round(w / .125)
  const k = g.low ? 3 : 6
  const from = g.n
  g.set(CERAMIC, col, L4)
  {
    const nu = n * k
    const id = (i, j) => {
      const u = i / nu
      const s = Math.abs(Math.sin(u * n * Math.PI))
      return [b - w * u, j ? .9 : .2, z - .283 - .022 * s ** .7]
    }
    for (let i = 0; i < nu; i++) {
      const p = id(i, 0)
      const q = id(i + 1, 0)
      const e = q[2] - p[2]
      const l = Math.hypot(w / nu, e)
      g.quad(p, q, id(i + 1, 1), id(i, 1), [e / l, 0, -(w / nu) / l], [p[0], .2, q[0], .2, q[0], .9, p[0], .9])
    }
  }
  g.set(STEEL, BRIGHT, S).slab(a - .004, .1, z - .312, b + .004, .2, z - .28, .004).slab(a - .004, .9, z - .312,
    b + .004, .98, z - .28, .004)
  g.set(CERAMIC, [.7, .69, .64], { rust: .03, grow: .14, ex: 4 }).slab(a - .1, .985, z - .42, b + .1, 1.043, z + .38,
    .012)
  g.set(STEEL, BRIGHT, S)
  for (const [x0, z0, x1, z1] of [[a - .104, z - .424, b + .104, z - .416], [a - .104, z + .376, b + .104, z + .384], [
    a - .104,
    z - .42,
    a - .096,
    z + .38
  ], [b + .096, z - .42, b + .104, z + .38]]) {
    g.slab(x0, .99, z0, x1, 1.036, z1, .001)
    for (const y of [1.003, 1.013, 1.023]) {
      if (z1 - z0 < .01) g.slab(x0, y - .0016, z0 - .002, x1, y + .0016, z1 + .002, 0)
    }
  }
  // the working side
  const m = Math.max(3, Math.round(w / .92))
  const W = (w - .06) / m
  const f = z + .285
  let last = ''
  for (let i = 0; i < m; i++) {
    const x = a + .03 + i * W
    const X = x + W
    let t
    do t = r.pick(['doors', 'doors', 'drawers', 'shelf', 'shelf', 'cold'])
    while (t === last && t !== 'shelf')
    last = t
    g.set(STEEL, [.9, .9, .88], S).slab(X - .012, .125, z - .02, X, .985, f, 0)
    if (!i) g.slab(x, .125, z - .02, x + .012, .985, f, 0)
    const handle = (x0, y0, x1, y1) =>
      g.set(STEEL, BRIGHT, S).tube([[x0, y0, f + .012], [x0, y0, f + .045], [x1, y1, f + .045], [x1, y1, f + .012]],
        .008, 7)
    if (t === 'doors') {
      for (const s of [0, 1]) {
        const u = x + .02 + s * (W / 2 - .008)
        const v = u + W / 2 - .03
        g.set(STEEL, [1.05, 1.05, 1.02], S).slab(u, .14, f - .02, v, .965, f, .004).slab(u + .05, .19, f, v - .05, .915,
          f + .006, .004)
        const h = s ? u + .025 : v - .025
        handle(h, .62, h, .8)
      }
    } else if (t === 'drawers') {
      let y = .14
      for (const h of [.33, .24, .21]) {
        const out = r.chance(.12) ? r.r(.05, .16) : 0
        g.set(STEEL, [1.05, 1.05, 1.02], S).slab(x + .02, y, f - .02 + out, X - .02, y + h, f + out, .004)
        if (out) {
          g.slab(x + .04, y + .02, f - .2, x + .05, y + h - .04, f + out - .01, 0).slab(X - .05, y + .02, f - .2,
            X - .04, y + h - .04, f + out - .01, 0).slab(x + .04, y + .02, f - .2, X - .04, y + .03, f + out - .01, 0)
        }
        g.push().move(0, 0, out)
        handle(x + W / 2 - .11, y + h - .055, x + W / 2 + .11, y + h - .055)
        g.pop()
        g.set(PAPER, [1, .96, .85], { rust: 0, ex: 99 }).slab(x + .05, y + h - .09, f + out, x + .13, y + h - .045,
          f + out + .002, 0)
        y += h + .012
      }
    } else if (t === 'cold') {
      g.set(CERAMIC, [.86, .86, .82], L4).slab(x + .02, .3, f - .02, X - .02, .965, f + .02, .018)
      g.set(STEEL, [.3, .3, .3], S).slab(x + .02, .14, f - .03, X - .02, .285, f - .015, 0)
      g.set(STEEL, [.8, .8, .8], S)
      for (let q = 0; q < 5; q++) {
        g.slab(x + .04, .155 + q * .026, f - .015, X - .04, .166 + q * .026, f - .006, 0)
      }
      g.set(STEEL, BRIGHT, S).slab(x + .07, .72, f + .02, x + .1, .9, f + .06, .008).slab(x + .06, .78, f + .02,
        x + .13, .84, f + .035, .005)
      g.set(CERAMIC, [.2, .2, .2], L4).slab(X - .17, .885, f + .02, X - .06, .925, f + .024, .001)
    } else {
      g.set(STEEL, [.95, .95, .93], S).slab(x, .54, z - .02, X, .556, f - .02, .001)
      for (const y of [.128, .558]) {
        for (let q = x + .12; q < X - .08; q += .2) {
          const e = r.f()
          const Z = z + .13
          if (e < .32) {
            g.set(CERAMIC, [.9, .88, .8], L4)
            const N = r.i(3, 11)
            g.lathe(q, y, Z, [[.045, 0], [.082, .014], [.086, .014 + N * .011], [.078, .014 + N * .011], [.05,
              .004 + N * .011], [0, .003 + N * .011]], 16)
          } else if (e < .56) {
            for (let j = 0; j < 2; j++) {
              g.set(CERAMIC, r.pick([[.92, .9, .82], [.45, .1, .07]]), L4).lathe(q, y + j * .085, Z, [[0, 0], [.03, 0],
                [.04, .08], [.036, .08], [.028, .01], [0, .01]], 12)
            }
          } else if (e < .7) {
            g.set(STEEL, BRIGHT, S).lathe(q, y, Z, [[0, 0], [.08, 0], [.085, .15], [.09, .155], [.078, .15], [.075,
              .01], [0, .01]], 16)
          } else if (e < .82) {
            g.set(CERAMIC, r.pick([[.6, .1, .06], [.7, .5, .08], [.35, .2, .08]]), L4).lathe(q, y, Z, [[0, 0], [.034,
              0], [.036, .12], [.02, .15], [.012, .19], [0, .19]], 12)
          }
        }
      }
    }
  }
  g.set(STEEL, BRIGHT, S).cyl([a + .1, .2, z - .47], [b - .1, .2, z - .47], .022, .022, 12)
  for (let i = 0, N = Math.max(2, Math.round(w / 1.4)); i <= N; i++) {
    const x = a + .2 + (w - .4) * i / N
    g.tube([[x, .2, z - .47], [x, .2, z - .36], [x, .15, z - .31]], .014, 7).cyl([x, .15, z - .318], [x, .15, z - .31],
      .035, .035, 12)
  }
  g.back()
  g.hit((a + b) / 2, .52, z, w + .2, 1.05, .76)
}

// .8 wide on the counter, worked from +z, its back to the customers
export function coffee(c, x, y, z, name) {
  const { g } = c
  const r = diceFor('till', c.seed)
  const cream = [.8, .76, .64]
  g.own(r)
  for (const u of [-.34, .34]) {
    for (const v of [-.14, .16]) {
      g.set(RUBBER, [.3, .3, .3], { rust: 0 }).cyl([x + u, y, z + v], [x + u, y + .03, z + v], .025, .022, 10)
    }
  }
  g.set(STEEL, BRIGHT, S).slab(x - .4, y + .03, z - .2, x + .4, y + .1, z + .26, .012)
  g.set(CERAMIC, cream, L4).slab(x - .4, y + .1, z - .2, x + .4, y + .5, z + .05, .045).slab(x - .4, y + .34, z, x + .4,
    y + .5, z + .22, .04)
  g.set(STEEL, BRIGHT, S).slab(x - .385, y + .5, z - .185, x + .385, y + .512, z + .2, .004)
  for (const s of [-1, 1]) {
    g.tube([[x + s * .375, y + .51, z - .17], [x + s * .375, y + .56, z - .17], [x + s * .375, y + .56, z + .18], [
      x + s * .375,
      y + .51,
      z + .18
    ]], .006, 6)
  }
  g.tube([[x - .375, y + .56, z - .17], [x + .375, y + .56, z - .17]], .006, 6)
  g.set(STEEL, [.35, .35, .35], S)
  for (let i = 0; i < 15; i++) {
    g.slab(x - .36 + i * .05, y + .1, z + .07, x - .335 + i * .05, y + .108, z + .25, 0)
  }
  for (const u of [-.17, .1]) {
    g.set(STEEL, BRIGHT, S).cyl([x + u, y + .35, z + .13], [x + u, y + .29, z + .13], .045, .045, 20).cyl([x + u,
      y + .29, z + .13], [x + u, y + .262, z + .13], .037, .034, 20).tube([[x + u, y + .262, z + .13], [x + u, y + .235,
        z + .13]], .009, 7).cyl([x + u, y + .277, z + .165], [x + u, y + .27, z + .2], .009, .009, 8)
    g.set(CERAMIC, DARK, L4).cyl([x + u, y + .27, z + .2], [x + u, y + .245, z + .32], .013, .017, 10)
  }
  g.set(STEEL, BRIGHT, S).tube(
    curve([[x + .32, y + .36, z + .2], [x + .33, y + .3, z + .25], [x + .34, y + .14, z + .24]], 9),
    .006,
    7
  )
  g.set(CERAMIC, DARK, L4).cyl([x + .32, y + .42, z + .22], [x + .32, y + .42, z + .255], .028, .024, 12)
  g.set(STEEL, BRIGHT, S).cyl([x - .32, y + .42, z + .22], [x - .32, y + .42, z + .232], .042, .042, 18)
  g.set(PAPER, [1, 1, .95], { rust: 0, ex: 3 }).cyl([x - .32, y + .42, z + .232], [x - .32, y + .42, z + .234], .036,
    .036, 18)
  for (let i = 0; i < 4; i++) {
    g.set(GLOW, [[.2, .03, .01], [.02, .12, .04], [.14, .08, .01], [.05, .05, .05]][i], { ex: 0, rust: 0, grow: 0 })
      .cyl([x - .17 + i * .09, y + .43, z + .22], [x - .17 + i * .09, y + .43, z + .232], .014, .013, 12)
  }
  g.push().move(x, y + .33, z - .203).rotY(Math.PI)
  text(g, name, 0, 0, 0, .075, [.42, .06, .04], { pad: .5 })
  g.set(STEEL, BRIGHT, S).slab(-.37, -.13, 0, .37, -.118, .006, .001).slab(-.37, .12, 0, .37, .132, .006, .001)
  g.pop()
  for (let i = 0; i < 7; i++) {
    if (r.chance(.75)) {
      g.set(CERAMIC, r.pick([[.92, .9, .82], [.45, .1, .07]]), L4).lathe(x - .3 + i * .1, y + .512,
        z - .08 + (i % 2) * .13, [[0, .07], [.025, .07], [.036, 0], [.031, 0], [.022, .06], [0, .06]], 12)
    }
  }
  g.back()
  g.hit(x, y + .28, z, .8, .56, .46)
}

export function pie(g, x, y, z, r) { // on its stand since the last shift
  const was = g.solid
  g.solid = false
  g.set(CERAMIC, [.92, .9, .82], L4).lathe(x, y, z, [[.1, 0], [.1, .008], [.02, .025], [.018, .1], [.03, .112], [.17,
    .118], [.178, .13], [.165, .126], [0, .124]], 26)
  const crust = [.42, .24, .09]
  const N = 24
  const cut = r.r(.7, 1.5)
  const P = (u, v) => {
    const a = cut / 2 + u * (Math.PI * 2 - cut)
    const q = v < .3 ? .11 + v / .3 * .035 : .145 * (1 - (v - .3) / .7) + (v < .4 ? .006 * Math.cos(a * 26) : 0)
    const h = v < .3 ? v / .3 * .04 : .04 + .012 * Math.sin((v - .3) / .7 * 2.2) + .002 * Math.sin(a * 9 + v * 11)
    return [x + Math.cos(a) * q, y + .126 + h, z - Math.sin(a) * q]
  }
  g.set(CERAMIC, crust, { rust: 0, grow: .1, ex: 4 }).sheet(g.low ? N : N * 3, 9, P, 1)
  g.set(CERAMIC, [.2, .03, .04], { rust: 0, grow: .1, ex: 4 })
  for (const s of [0, 1]) {
    const e = P(s, .3)
    const t = P(s, 1)
    g.quad([x, y + .126, z], [e[0], y + .126, e[2]], e, t, null)
    g.quad(t, e, [e[0], y + .126, e[2]], [x, y + .126, z], null)
  }
  g.solid = was
}
