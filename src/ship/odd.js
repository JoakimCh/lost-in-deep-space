// Rooms that do not belong: found by crawling on through hatches, or behind an ordinary door with nothing on it.
// Each builder gets the kit of buildRoom: { c, g, r, W, D, H, T, room, each, use, spot }. each(fn) runs once per free
// stretch of wall.
import { phone } from './phone.js'
import { M, curve } from './geo.js'
import { manifold, vessel, column } from './manifold.js'
import { PROPS, pipe, valve, gauge, cable } from './props.js'
import { switchboard } from './wait.js'
import { front } from './mainframe.js'
import { wallOf, tall } from './clocks.js'
import { clocktable } from './clockmaker.js'
import { upside } from './over.js'
import { maker, slab as examine } from './maker.js'
import { text } from './signs.js'
import { fireplace, dresser, fireside } from './ingle.js'
import { DECKS } from './core.js'
import { chanceOf } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FLESH, TIMBER, FABRIC, CERAMIC, LAMP, GLOW } = M
const NEAT = { rust: .1, grow: .05 }
const LIT = { rust: 0, grow: 0, ex: 1 }

const spotlight = ({ c, g }, x, y, z, col, range = 8) => {
  g.solid = false
  g.set(STEEL, [.3, .3, .3], NEAT).lathe(x, y, z, [[.16, 0], [.15, .1], [.05, .16], [.02, .3], [0, .3]], 18)
  g.set(LAMP, col, { ex: 1 }).cyl([x, y + .02, z], [x, y + .012, z], .13, .13, 18)
  c.lamp([x, y - .1, z], col, 1, range)
  g.solid = true
}

const clock = (g, x, y, R, h, m, rim) => {
  g.set(STEEL, rim, NEAT).cyl([x, y, 0], [x, y, .05], R, R * .97, 24)
  g.set(CERAMIC, [1.55, 1.5, 1.35], { rust: 0, grow: 0 }).cyl([x, y, .05], [x, y, .053], R * .88, R * .88, 24)
  g.set(RUBBER, [.4, .4, .4], { rust: 0, grow: 0 })
  for (let i = 0; i < 12; i++) {
    const a = i * .5236
    g.cyl([x + Math.sin(a) * R * .72, y + Math.cos(a) * R * .72, .0545], [x + Math.sin(a) * R * .82,
      y + Math.cos(a) * R * .82, .0545], R * .02, R * .02, 4, false)
  }
  for (const [a, l, w] of [[(h + m / 60) * .5236, .45, .035], [m * .10472, .7, .022]]) {
    g.cyl([x, y, .057], [x + Math.sin(a) * R * l, y + Math.cos(a) * R * l, .057], R * w, R * w * .6, 5)
  }
}

// The view in the hearth: painted on glass in thin layers with a lamp behind, by somebody who had only read about it.
// Far things pale and blue, near ones dark and warm.
function meadow(g, r, w, y0, y1) {
  const H = y1 - y0
  const sx = .42
  const sy = .6
  const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
  const ss = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const SKY = [[.6, .33, .16], [.47, .36, .25], [.31, .37, .4], [.15, .27, .4]]
  const ph = Array.from({ length: 8 }, () => r.r(0, 6.283))
  const sky = (x, v) => {
    const t = Math.max(0, Math.min(2.999, (v - .3) / .7 * 3))
    const i = t | 0
    const d = Math.hypot((x - sx) * w * 1.0, (v - sy) * H)
    const c = mixc(SKY[i], SKY[i + 1], t - i)
    const band =
      ss(.1, .9, Math.sin(v * 21 + Math.sin(x * 2.1 + ph[0]) * 1.3 + x * .8) * Math.sin(x * 1.7 + v * 6 + ph[1])) *
      ss(.45, .7, v)
    return mixc(mixc(c, [.56, .39, .29], band * .5), [1.15, .85, .45],
      Math.min(1, .3 * Math.exp(-d * d * 30) + 1 - ss(.07, .1, d)))
  }
  let n0 = g.n
  g.set(GLOW, [1, 1, 1], LIT).sheet(56, 44, (u, v) => [-w + 2 * w * u, y0 + H * v, .012]).paint(n0,
    (u, v) => sky(u * 2 - 1, v))
  const hill = (z, base, amp, f, p, top, foot) => {
    const ridge = x =>
      base +
      amp * (Math.sin(x * f + p) * .6 + Math.sin(x * f * 2.3 + p * 2) * .28 + Math.sin(x * f * 6.1 + p * 3) * .08)
    n0 = g.n
    g.set(GLOW, top, LIT).sheet(44, 7, (u, v) => {
      const x = u * 2 - 1
      return [x * w, y0 + H * ridge(x) * v, z]
    }).paint(n0, (u, v) => mixc(foot, mixc(top, [.8, .58, .3], .3 * Math.exp(-((u * 2 - 1 - sx) ** 2) * 6)), v ** 3))
    return ridge
  }
  hill(.016, .47, .07, 2.3, ph[2], [.36, .38, .4], [.44, .42, .37])
  hill(.021, .4, .06, 2.9, ph[3], [.23, .31, .27], [.33, .37, .27])
  const mid = hill(.027, .31, .05, 2.1, ph[4], [.16, .26, .12], [.25, .33, .13])
  // a stream that finds its way down to the front, with the sky in it
  n0 = g.n
  g.set(GLOW, [1, 1, 1], LIT).sheet(4, 22, (u, v) => {
    const t = v
    const cx = .3 + .22 * Math.sin(t * 5 + ph[5]) * (1 - t * .7)
    const q = .006 + .1 * (1 - t) ** 2
    return [(cx + (u - .5) * 2 * q) * w, y0 + H * mid(cx) * t * .94, .0285]
  }).paint(n0, (u, v) => mixc([.42, .46, .44], [.8, .6, .34], v))
  const blot = (x, y, z, q, n, w = 0) =>
    g.sheet(n, 1, (u, v) => {
      const a = -u * 6.283
      const e = q * v * (1 + w * Math.sin(a * 7 + x * 40) + w * .7 * Math.sin(a * 11 + y * 50))
      return [x + Math.cos(a) * e, y + Math.sin(a) * e, z]
    })
  const tree = (x, y, s, z, dark) => {
    const lit = Math.sign(sx - x)
    const leaf = [.1, .17, .07].map(v => v * dark)
    g.set(GLOW, [.09, .06, .035], LIT).slab(x * w - s * .035, y, z - .001, x * w + s * .035, y + s * .5, z, 0)
    const N = s > .3 ? 22 : 8
    for (let i = 0; i < N; i++) {
      const a = i * 2.4
      const q = Math.sqrt(i / N) * .33
      const l = i / N * (s > .3 ? 2 : 1)
      g.set(GLOW, mixc(leaf, [.45, .34, .1], .2 * dark * Math.max(0, Math.cos(a) * lit + Math.sin(a) * .6)), LIT)
      blot(x * w + Math.cos(a) * q * s, y + s * (.68 + Math.sin(a) * q * .85), z + .0002 * i, s * (.2 - l * .05),
        s > .3 ? 40 : 14, .07)
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -.95 + i * .3 + r.r(-.1, .1)
    if (Math.abs(x - .3) < .16) continue
    tree(x, y0 + H * mid(x) * .9, r.r(.07, .12), .03, 1.9)
  }
  tree(-.6 + r.r(-.1, .1), y0 + H * .12, r.r(.5, .62), .034, .9)
  hill(.04, .13, .02, 3.3, ph[6], [.17, .24, .06], [.08, .12, .035])
  g.set(GLOW, [.12, .19, .05], LIT)
  for (let i = 0; i < 110; i++) {
    const x = r.r(-1, 1) * w
    const h = r.r(.04, .11)
    const b = r.r(-.02, .02)
    const y = y0 + r.r(0, .1)
    if (!g.low || i % 3 === 0) {
      g.quad([x - .003, y, .043], [x + .003, y, .043], [x + b + .001, y + h, .043], [x + b, y + h, .043], [0, 0, 1], [0,
        0, 1, 0, 1, 1, 0, 1])
    }
  }
  for (let i = 0; i < 26; i++) {
    g.set(GLOW, r.pick([[1.3, .35, .2], [1.4, 1.1, .35], [1.2, 1.2, 1.1]]), LIT),
      blot(r.r(-.93, .93), y0 + r.r(.05, .17), .045, .007, 6)
  }
}

export const ODD = {
  hearth(k) { // somebody's idea of a living room, with a window onto a place none of them had seen
    const { c, g, r, W, D, T, each } = k
    let fire = null
    each((u, i, side) => {
      if (i === 0) { // the window
        g.solid = false
        const w = .95
        const y0 = 1
        const y1 = 2.2
        meadow(g, r, w, y0, y1)
        g.set(TIMBER, [1.7, 1.2, .8], NEAT)
        for (const [a, b, e, f] of [[-w - .07, y0 - .07, w + .07, y0], [-w - .07, y1, w + .07, y1 + .07], [-w - .07, y0,
          -w, y1], [w, y0, w + .07, y1], [-.02, y0, .02, y1], [-w, 1.58, w, 1.62]])
        {
          g.slab(a, b, 0, e, f, .08, .008)
        }
        g.slab(-w - .14, y0 - .11, 0, w + .14, y0 - .06, .2, .01)
        g.set(FABRIC, [.55, .4, .25], NEAT)
        for (const s of [-1, 1]) {
          for (let q = 0; q < 6; q++) {
            g.cyl([s * (w + .02 + q * .06), .75, .12 + (q & 1) * .03], [s * (w + .02 + q * .06), y1 + .16, .1], .045,
              .035, 8)
          }
        }
        g.set(STEEL, [.9, .7, .4], NEAT).cyl([-w - .45, y1 + .17, .1], [w + .45, y1 + .17, .1], .014, .014, 8)
        g.solid = true
        c.lamp([0, 1.6, .4], [1, .6, .3], 1, 6)
        c.use('look', [0, 1.6, .2], { what: 'meadow', label: 'Look out' })
        c.surf([.6, .95, .12])
      } else if (i === 1) {
        fire = [side, u]
        fireplace(c)
      } else if (i === 2) {
        dresser(c)
      } else if (i < 6) PROPS.bookshelf(c)
    })
    // the seats are drawn up to the fire, wherever that came to stand
    const [q, u] = fire || ['z1', W / 2]
    const X = q[0] === 'x'
    const P = Math.max(2.3, Math.min((X ? D : W) - 2.3, X ? q[1] === '0' ? D - u : u : q[1] === '0' ? u : W - u))
    const A = Math.min(2.85, (X ? W : D) / 2)
    g.push().move(X ? q[1] === '0' ? A : W - A : P, 0, X ? P : q[1] === '0' ? A : D - A).rotY(
      { x0: -1, x1: 1, z0: 2, z1: 0 }[q] * Math.PI / 2
    )
    fireside(c, () => PROPS.sofa(c))
    g.pop()
  },
  // the ship on a table, true to scale and lying the way the ship lies, with a red light where it stands
  modelroom(k) {
    const { c, g, r, W, D, H, room } = k
    const S = 3.3 / 8000
    const x = W / 2
    const z = D / 2
    const Y = 1.06
    const hz = 336 * S * 1.5
    const dy = 1.7
    g.push().move(x, 0, z)
    g.set(TIMBER, [1.2, .85, .6], NEAT).slab(-1.95, .82, -.72, 1.95, .9, .72, .02)
    g.set(FABRIC, [.05, .12, .1], NEAT).slab(-1.88, .895, -.65, 1.88, .905, .65, .004)
    g.set(STEEL, [.4, .4, .4], NEAT)
    for (const a of [-1.6, 1.6]) g.slab(a - .1, 0, -.45, a + .1, .82, .45, .02)
    g.hit(0, .45, 0, 3.9, .9, 1.44)
    g.solid = false
    // blunt aft, drawn out to a narrow bow
    const h = 270 * S * dy
    const H2 = h / 2
    const L0 = -1.6
    const L1 = 1.7
    const F = t => Math.min(1, .6 + t * 9) * (t < .62 ? 1 : 1 - .82 * ((t - .62) / .38) ** 1.7)
    const IV = { rust: .02, grow: 0, ex: 4 }
    const X0 = t => L0 + (L1 - L0) * t
    const cut = (u, k) => {
      const q = u * 6.28319
      const c1 = Math.cos(q)
      const s1 = Math.sin(q)
      const p = 5
      const d = (Math.abs(c1) ** p + Math.abs(s1) ** p) ** (-1 / p)
      return [Math.max(-.93, Math.min(.93, c1 * d)) * k, Math.max(-.86, Math.min(.86, s1 * d)) / .86 * k]
    }
    const skin = (t, u, k = 1) => {
      const f = F(t) * k
      const [a, b] = cut(u, 1)
      return [X0(t), Y + b * H2 * (.35 + .65 * f), a * hz * f]
    }
    g.set(CERAMIC, [.27, .28, .28], IV).sheet(56, 48, (u, v) => skin(v, -u))
    for (const [t, sg] of [[0, 1], [1, -1]]) {
      g.sheet(28, 2, (u, v) => skin(t, -sg * u, Math.max(.001, v)))
    }
    g.set(CERAMIC, [.09, .1, .105], { ...IV, ex: 2 })
    for (let i = 1; i < 26; i++) {
      const t = i / 26
      g.tube(Array.from({ length: 33 }, (_, j) => skin(t, j / 32, 1.0015)), i % 5 ? .0011 : .0032, 4)
    }
    for (const u of [.02, .045, .455, .48, .52, .545, .955, .98]) {
      g.tube(Array.from({ length: 30 }, (_, j) => skin(.03 + j / 31, u, 1.0015)), .0009, 4)
    }
    // the long back with its housings
    g.set(CERAMIC, [.19, .2, .205], IV)
    for (let i = 0; i < 9; i++) {
      const t = .1 + i * .075
      const w = .05 + (i % 3) * .018
      const y = Y + H2 * (.35 + .65 * F(t))
      g.slab(X0(t) - .09, y - .004, -hz * w * 2.2, X0(t) + .09, y + .012 + (i % 4 === 1 ? .016 : 0), hz * w * 2.2, .004)
        .slab(X0(t) - .07, Y - H2 * (.35 + .65 * F(t)) - .012, -hz * w * 2, X0(t) + .07,
          Y - H2 * (.35 + .65 * F(t)) + .004, hz * w * 2, .004)
    }
    // the docks
    for (const s of [-1, 1]) {
      for (const [t, w] of [[.16, .09], [.3, .055], [.42, .09]]) {
        const z = s * hz * F(t)
        g.set(CERAMIC, [.04, .045, .05], { ...NEAT, ex: 2 }).slab(X0(t) - w, Y - H2 * .62, z - .002, X0(t) + w,
          Y - H2 * .1, z + .002, .001)
        g.set(CERAMIC, [.78, .5, .14], { ...NEAT, ex: 2 })
        for (const y of [Y - H2 * .64, Y - H2 * .08]) {
          g.slab(X0(t) - w - .004, y - .002, z - .003, X0(t) + w + .004, y + .002, z + .003, .0005)
        }
        g.set(GLOW, [.9, .72, .42], LIT).slab(X0(t) - w * .8, Y - H2 * .16, z - .0028, X0(t) + w * .8, Y - H2 * .145,
          z + .0028, 0)
      }
    }
    // engine bells
    g.set(STEEL, [.55, .56, .58], NEAT)
    for (const s of [-.6, 0, .6]) {
      for (const q of [-.42, .42]) {
        const y = Y + q * h * .82
        const z = s * hz
        g.cyl([L0 - .06, y, z], [L0 + .04, y, z], .026, .03, 20)
        g.push().move(L0 - .05, y, z).rotZ(Math.PI / 2)
        g.set(STEEL, [.4, .38, .36], NEAT).lathe(0, 0, 0, [[.018, 0], [.024, .03], [.036, .075], [.043, .12], [.04,
          .12], [.032, .07], [.012, .02], [0, .02]], 24)
        g.pop()
        g.set(STEEL, [.55, .56, .58], NEAT)
      }
    }
    // radiators, masts
    g.set(CERAMIC, [.075, .08, .09], { ...NEAT, ex: 2 })
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        g.push().move(L0 + .16 + i * .13, Y + H2 * .5, s * hz * .98).rotX(s * .5).slab(-.05, -.001, s > 0 ? 0 : -.09,
          .05, .001, s > 0 ? .09 : 0, .0004).pop()
      }
    }
    g.set(STEEL, [1.2, 1.2, 1.2], NEAT)
    for (const [t, l] of [[.72, .09], [.78, .06], [.9, .05]]) {
      const y = Y + H2 * (.35 + .65 * F(t))
      g.cyl([X0(t), y, 0], [X0(t), y + l, 0], .0016, .0008, 5)
    }
    // decks of windows
    for (const s of [-1, 1]) {
      for (let q = 0; q < 9; q++) {
        for (let i = 0; i < 74; i++) {
          if (r.chance(.62)) continue
          const t = .06 + i * .0112
          const y = Y + (q / 8 - .5) * h * .62 * (.35 + .65 * F(t))
          if (y < Y - H2 * .06 && (t < .22 || t > .25 && t < .36 || t > .37 && t < .48)) continue
          g.set(GLOW, r.chance(.85) ? [.85, .64, .34] : [.3, .55, .65], LIT).box(X0(t), y, s * (hz * F(t) + .0012),
            .0042, .0022, .0016, 0)
        }
      }
    }
    g.set(STEEL, [1.9, 1.45, .7], NEAT)
    for (const t of [.24, .72]) {
      const x = X0(t)
      const y = Y - H2 * (.35 + .65 * F(t))
      g.cyl([x, .905, 0], [x, .915, 0], .07, .065, 24).cyl([x, .91, 0], [x, y - .02, 0], .012, .012, 12).tube(
        curve([[x, y + .03, -hz * .55], [x, y - .012, -hz * .3], [x, y - .02, 0], [x, y - .012, hz * .3], [x, y + .03,
          hz * .55]], 14),
        .008,
        8
      )
    }
    g.set(STEEL, [1.9, 1.45, .7], NEAT).slab(-.3, .906, .5, .3, .955, .515, .003)
    text(g, 'SCALE 1:2400', 0, .93, .517, .032, [1.6, 1.2, .6], { ink: 1, pad: 0 })
    const X = room.cx * 4 * S
    const yy = Y + ((room.cy + .5) / DECKS - .5) * h
    const zz = (room.cz * 4 / 336) * hz
    const out = zz < 0 ? -hz - .03 : hz + .03
    g.set(GLOW, [1.4, .06, .03], LIT).blob(X, yy, out, .014, .014, .014, 10, 0).cyl([X, yy, out], [X, Y + h / 2 + .14,
      out], .0016, .0016, 5).cyl([X, Y + h / 2 + .14, zz], [X, Y + h / 2 + .14, out], .0016, .0016, 5).cyl([X,
        Y + h / 2 + .01, zz], [X, Y + h / 2 + .14, zz], .0016, .0016, 5)
    g.solid = true
    for (const [s, a, b, ry] of [['BOW', 1.96, 0, 1.5708], ['STERN', -1.96, 0, -1.5708], ['STARBOARD', 0, .73, 0], [
      'PORT',
      0,
      -.73,
      Math.PI
    ]]) {
      g.push().move(a, .86, b).rotY(ry)
      text(g, s, 0, 0, .004, .065, [.12, .09, .05])
      g.pop()
    }
    c.use('look', [0, Y, .4], { what: 'model', label: 'The ship, to scale' })
    c.use('look', [0, Y, -.4], { what: 'model', label: 'The ship, to scale' })
    g.pop()
    for (const a of [-1.1, 1.1]) spotlight(k, x + a, H - .7, z, [.62, .51, .37], 7)
    let n = 0
    k.each(() => {
      n++ < 4 && [maker, PROPS.terminal, PROPS.bookshelf, PROPS.shelf][n - 1](c)
    })
  },
  clockroom(k) { // every clock that was ever taken off a wall; all but one agree
    const { c, g, r, W, D, H, room } = k
    const h = r.i(0, 11)
    const m = r.i(0, 59)
    let first = 1
    let n = 0
    k.each(() => {
      if (n === 1) {
        g.push().move(0, 0, .02)
        tall(c, h, m)
        g.pop()
      }
      const odd = n === 1 ? null : wallOf(c, 1.4, H, h, m, first, n)
      n++
      if (odd) {
        first = 0
        c.use('look', [odd[0], odd[1], .15], { what: 'clock', label: 'The clock that is wrong' })
      }
      c.use('look', [r.r(-.5, .5), 1.4, .15], { what: 'clocks', label: 'Clocks' })
    })
    clocktable(c, W / 2, D / 2, D > W ? Math.PI / 2 : 0, h, m)
    spotlight(k, W / 2, H - .4, D / 2, [1, .78, .5], 10)
  },
  quiet(k) { // a chamber that swallows sound; the ship stops when the hatch closes
    const { c, g, r, W, D, H, T } = k
    const s = .44
    const d = .3
    g.solid = false
    const tone = i =>
      g.set(FABRIC, [.2, .195, .23].map(v => v * (.85 + .3 * chanceOf('curtain', k.room.seed, i))), { rust: 0,
        grow: .05 })
    let q = 0
    // a block of foam, two ridges along a. a, b and n are right-handed, o the middle, h half its width
    const wedges = (o, a, b, n, h) => {
      tone(q++)
      const P = (x, y, z) => o.map((v, i) => v + a[i] * x + b[i] * y + n[i] * z)
      const tri = (N, ...p) => {
        const i = p.map((v, j) => g.v(v, N, j === 1 ? h : 0, j === 2 ? h : 0))
        g.tri(...i)
      }
      // the slab it is cut from closes the seams
      for (const y of [-h, 0]) {
        g.quad(P(-h, y, 0), P(h, y, 0), P(h, y + h / 2, d), P(-h, y + h / 2, d)).quad(P(h, y + h, 0), P(-h, y + h, 0),
          P(-h, y + h / 2, d), P(h, y + h / 2, d))
        tri(a.map(v => -v), P(-h, y, 0), P(-h, y + h / 2, d), P(-h, y + h, 0))
        tri(a, P(h, y, 0), P(h, y + h, 0), P(h, y + h / 2, d))
      }
      const e = h + .03
      g.quad(P(-e, -e, .012), P(e, -e, .012), P(e, e, .012), P(-e, e, .012))
    }
    k.walls((len, free) => {
      const n = Math.round((len - T * 2) / s)
      const m = Math.floor((H - .06) / s)
      const e = (len - T * 2) / n
      const h = Math.min(e, (H - .04) / m) / 2
      const f = (H - .02) / m
      const put = (u, y, h, t) =>
        wedges([u, y, T + .035], t ? [1, 0, 0] : [0, 1, 0], t ? [0, 1, 0] : [-1, 0, 0], [0, 0, 1], h)
      const ok = (u, y, h) => free(u, h + .14, y - h + .1)
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          const u = T + (i + .5) * e
          const y = (j + .5) * f
          if (ok(u, y, h)) {
            put(u, y, h, (i + j) & 1)
          } else {
            for (const x of [-1, 1]) {
              for (const z of [-1, 1]) {
                if (ok(u + x * h / 2, y + z * h / 2, h / 2)) {
                  put(u + x * h / 2, y + z * h / 2, h / 2, (i + j) & 1)
                }
              }
            }
          }
        }
      }
    })
    {
      const n = Math.round((W - T * 2) / s)
      const m = Math.round((D - T * 2) / s)
      const e = (W - T * 2) / n
      const f = (D - T * 2) / m
      const h = Math.min(e, f) / 2
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          const x = T + (i + .5) * e
          const z = T + (j + .5) * f
          if (Math.hypot(x - W / 2, z - D / 2) > .4) {
            wedges([x, H - .004, z], (i + j) & 1 ? [1, 0, 0] : [0, 0, 1], (i + j) & 1 ? [0, 0, 1] : [-1, 0, 0], [0, -1,
              0], h)
          }
        }
      }
    }
    g.solid = true
    g.push().move(W / 2, 0, D / 2)
    PROPS.chair(c, 0, 0)
    g.set(STEEL, [.4, .4, .4], NEAT).cyl([.7, 0, .1], [.7, 1.25, .1], .012, .012, 8).cyl([.7, 0, .1], [.7, .02, .1],
      .13, .13, 18)
    g.set(STEEL, [.7, .7, .7], NEAT).cyl([.7, 1.25, .1], [.55, 1.33, .05], .025, .03, 12)
    c.use('look', [.6, 1.3, .1], { what: 'mic', label: 'Microphone' })
    g.pop()
    spotlight(k, W / 2, H - .75, D / 2, [.85, .9, 1], 7)
  },
  specimens(k) { // tall jars, still lit
    const { c, g, r, H } = k
    let n = 0
    k.each(() => {
      const col = r.pick([[.2, .75, .4], [.25, .7, .65], [.7, .6, .2]])
      g.set(STEEL, [.35, .37, .36], { rust: .3, grow: .2 }).slab(-1.35, 0, .02, 1.35, .5, .62, .02).slab(-1.35, 2, .02,
        1.35, 2.14, .62, .02)
      g.hit(0, 1.05, .32, 2.7, 2.1, .6)
      // the light sits in the foot of the jar; higher up the water has gone thick, and it does not reach the lid any
      // more
      for (let i = -1; i <= 1; i++) {
        const x = i * .88
        const dark = r.chance(.2)
        const q = dark ? [.03, .04, .035] : col
        g.set(STEEL, [.8, .8, .75], NEAT).cyl([x, .5, .32], [x, .58, .32], .3, .29, 24).cyl([x, 1.92, .32], [x, 2, .32],
          .29, .3, 24)
        g.solid = false
        const full = r.r(.86, .97)
        {
          const n0 = g.n
          const sway = r.r(0, 6)
          g.set(GLOW, q, LIT).sheet(g.low ? 9 : 14, g.low ? 9 : 14, (u, v) => {
            const p = Math.PI * (.9 + u * 1.2)
            return [x + Math.cos(p) * .27, .58 + v * 1.34, .32 + Math.sin(p) * .27]
          }).paint(n0, (u, v) => {
            const side = Math.abs(u - .5) * 2
            const mud = .5 + .5 * Math.sin(u * 7 + sway + Math.sin(v * 5 + sway) * 1.6)
            const l = v > full
              ? .05
              : (.2 + 1.15 * Math.exp(-v * 3.1) + .1 * Math.exp(-(((v - full) / .02) ** 2))) * (1 - .55 * side * side) *
                (1 - .3 * mud * v)
            const e = v > full ? 0 : v * .35
            return [q[0] * l * (.75 + e), q[1] * l, q[2] * l * (1 - e * .6)]
          })
        }
        // what shows that there is glass
        g.set(GLOW, dark ? [.03, .035, .03] : col.map(v => .06 + v * .14), LIT)
        for (const [a, b] of [[-.92, .011], [-.8, .004], [.98, .006]]) {
          g.quad([x + Math.sin(a) * .288, .6, .32 + Math.cos(a) * .288], [x + Math.sin(a + b * 4) * .288, .6,
            .32 + Math.cos(a + b * 4) * .288], [x + Math.sin(a + b * 4) * .288, 1.9, .32 + Math.cos(a + b * 4) * .288],
            [x + Math.sin(a) * .288, 1.9, .32 + Math.cos(a) * .288], [Math.sin(a), 0, Math.cos(a)], [0, 0, 1, 0, 1, 1,
            0, 1])
        }
        if (!dark) {
          for (let j = 0; j < 6; j++) {
            const a = r.r(-1.2, 1.2)
            const p = r.r(.12, .24)
            g.set(GLOW, col.map(v => .12 + v * .55), LIT).blob(x + Math.sin(a) * p, r.r(.64, .58 + 1.34 * full),
              .32 + Math.cos(a) * p, r.r(.003, .008), r.r(.003, .008), .005, 6, 0)
          }
        }
        const w = r.i(0, 3)
        const f = r.pick([[1.3, .9, .75], [.8, .85, .7], [1.1, .6, .6]])
        g.set(FLESH, f, { rust: 0, grow: 0 })
        if (w === 0) {
          g.blob(x, 1.3, .32, .13, .19, .12, 14, .18)
          for (let j = 0; j < 6; j++) {
            const a = j * 1.05
            g.tube([[x, 1.2, .32], [x + Math.cos(a) * .1, 1.02, .32 + Math.sin(a) * .1], [x + Math.cos(a) * .15, .8,
              .32 + Math.sin(a) * .13], [x + Math.cos(a) * .07, .66, .32 + Math.sin(a) * .08]], t => .022 * (1.15 - t),
              6)
          }
        } else if (w === 1) {
          const P = []
          for (let j = 0; j < 40; j++) {
            P.push([x + Math.cos(j * .42) * .14, .7 + j * .026, .32 + Math.sin(j * .42) * .13])
          }
          g.tube(P, t => .032 * Math.sin(.15 + t * 2.8) + .006, 8)
        } else if (w === 2) {
          for (let j = 0; j < 9; j++) {
            g.blob(x + r.r(-.14, .14), .7 + j * .12, .32 + r.r(-.1, .1), .06, .075, .06, 9, .08)
          }
        } else {
          g.set(M.LEAF, [.7, .9, .6], { rust: .3 })
          for (let j = 0; j < 16; j++) {
            const a = j * 2.4
            g.leaf([x, .62 + j * .07, .32], [Math.cos(a), .9, Math.sin(a)], .2, .05, 1, 3, .5)
          }
        }
        if (!dark && i === 0) c.lamp([x, 1.4, .75], col.map(v => v * .7), 1, 5)
        g.solid = true
        text(g, 'S ' + r.i(100, 999), x, .3, .624, .08, [.06, .07, .06])
      }
      if (n++ < 4) c.use('look', [0, 1.3, .7], { what: 'jar', n, label: 'Specimens' })
      c.surf([-.44, .52, .55])
    })
    examine(k, spotlight)
    if (!n) spotlight(k, k.W / 2, H - .4, k.D / 2, [.5, .9, .7])
  },
  upside: k => upside(k, PROPS), // furnished with great care, on the ceiling
  phones(k) { // an exchange with nobody at it
    const { c, g, r, W, D, H, T } = k
    let n = 0
    const mine = r.i(0, 5)
    k.each(() => {
      g.set(TIMBER, [1.3, .85, .6], { rust: .1, grow: .1 }).slab(-1.3, .85, 0, 1.3, 2.05, .06, .012)
      g.solid = false
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 4; i++) {
          const x = -.96 + i * .64
          const y = 1.68 - j * .56
          const off = r.chance(.24) && j > 0
          const hot = !off && n === 0 && i === 1 && j === 0
          phone(c, x, y, .06, { hot, off })
          if (hot) c.use('phone', [x, y, .2])
        }
      }
      g.solid = true
      if (n++ % 2 === 0) c.lamp([0, 2.35, .7], [1, .8, .5], 1, 6)
      text(g, 'EXCHANGE ' + r.i(2, 9), 0, 2.2, .02, .13, [.05, .06, .05], { lamp: 1, ink: 2 })
      c.surf([.9, .02, .5])
    })
    spotlight(k, W / 2, H - .4, D / 2, [1, .75, .45], 9)
    if (W >= 7 && D >= 7) switchboard({ c, g, r }, W, D)
  },
  tank(k) { // a column of lit water, and what has grown round it
    const { c, H } = k
    column(k)
    let n = 0
    k.each(() => {
      n++ < 2 ? PROPS.console(c) : pipe(c, [[0, 0, .15], [0, H, .15]], .09)
    })
  },
  valves(k) { // plant room: where the pipes of a section meet, and a hatch behind them
    const { c, g, r, W, D, H } = k
    const kit = { pipe, valve, gauge }
    let n = 0
    k.each(() => {
      manifold(c, H, n, kit)
      if (n++ < 3) c.use('look', [0, 1.3, .5], { what: 'valve', n, label: 'Turn a valve' })
    })
    if (W >= 8 && D >= 8) {
      g.push().move(W / 2, 0, D / 2)
      vessel(c, H, kit)
      g.pop()
    }
    spotlight(k, Math.min(W / 2 + 1.2, W - .8), H - .4, D / 2, r.pick([[1, .5, .2], [1, .75, .4], [.6, 1, .7]]), 9)
  },
  // two decks of memory: aisles of cabinets, reels that stopped in the middle of something
  datahall(k) {
    // every hall is laid out and painted its own way
    const { c, g, r, W, D, H } = k
    const X = Math.abs(W - D) < 5 ? r.chance(.5) : W >= D
    const L = X ? W : D
    const Q = X ? D : W
    const rows = Math.max(1, Math.floor((Q - 4.4) / 3))
    const n = Math.floor((L - 5) / 1.25)
    const hh = r.pick([3.1, 3.1, 2.35, 2.7])
    const tapes = r.pick([.12, .45, .45, .85])
    const missing = r.pick([.04, .08, .25])
    const island = n > 4 && r.chance(.45)
    const [paint, odd] = r.pick([[[.72, .7, .6], [.55, .24, .12]], [[.5, .62, .66], [.8, .78, .7]], [[.34, .36, .38], [
      .7,
      .3,
      .1
    ]], [[.62, .68, .5], [.3, .34, .3]]])
    let turned = 0
    g.push()
    if (!X) g.move(W, 0, 0).rotY(-Math.PI / 2)
    for (let j = 0; j < rows; j++) {
      const z = Q / 2 + (j - (rows - 1) / 2) * 3
      if (island && j === rows >> 1) {
        g.push().move(L / 2, 0, z)
        PROPS.table(c)
        g.pop()
      }
      for (let i = 0; i < n; i++) {
        const x = L / 2 + (i - (n - 1) / 2) * 1.25
        const gone = r.chance(missing)
        if (gone || island && j === rows >> 1 && Math.abs(i - (n - 1) / 2) < 1.6) continue
        g.hit(x, hh / 2, z, 1.25, hh, 1.04)
        const body = i % 4 === 3 ? odd : paint
        g.set(PANEL, [.16, .16, .17], NEAT).slab(x - .56, 0, z - .46, x + .56, .1, z + .46, .01)
        g.set(PANEL, body, { rust: .35, grow: .5 }).slab(x - .6, .1, z - .5, x + .6, hh, z + .5, .03)
        g.solid = false
        g.set(PANEL, i % 4 === 3 ? paint : odd, { rust: .3, grow: .3 }).slab(x - .605, hh - .34, z - .505, x + .605,
          hh - .1, z + .505, .008)
        g.set(STEEL, [.5, .5, .5], NEAT)
        for (const q of [-.3, 0, .3]) {
          g.slab(x + q - .11, hh, z - .3, x + q + .11, hh + .035, z + .3, .008)
        }
        for (const s of [-1, 1]) {
          g.push().move(x, 0, z).rotY(s < 0 ? Math.PI : 0).move(0, 0, .5)
          const kind = r.f()
          const live = c.lampState(.75)
          text(g, 'ABCDEFGH'[(j * 2 + (s < 0 ? 1 : 0)) % 8] + String(i + 1).padStart(2, '0'), -.42, hh - .22, .007, .13,
            (i % 4 === 3 ? paint : odd).map(v => v * .55), { ink: 0, pad: .1 })
          g.set(LAMP, live ? [.45, .85, 1] : [.05, .07, .08], { ex: live, grow: 0 }).slab(.02, hh - .235, .006, .52,
            hh - .205, .012, .002)
          front(c, i, j, s, { live, tape: kind < tapes, body,
            spin: kind < tapes && live && turned < 2 && (turned += 1) })
          g.set(PANEL, body.map(v => v * .8), { rust: .4 }).slab(-.5, .22, 0, .5, .98, .015, .004)
          g.set(PANEL, [.07, .07, .075], NEAT)
          for (let y = 0; y < 7; y++) {
            g.slab(-.4, .32 + y * .066, .0145, .4, .32 + y * .066 + .03, .017, 0)
          }
          g.set(STEEL, [1.4, 1.4, 1.35], NEAT).slab(.4, .8, .015, .43, .93, .04, .005)
          g.pop()
        }
        g.solid = true
      }
      for (let q = 0; q < 3; q++) {
        cable(c, [L / 2 - n * .6, hh, z + r.r(-.3, .3)], [L / 2 + n * .6, hh, z + r.r(-.3, .3)], -r.r(.1, .4), .04)
      }
      g.set(STEEL, [.6, .6, .6], { rust: .6 }).slab(L / 2 - n * .62, hh + .8, z - .35, L / 2 + n * .62, hh + .85,
        z + .35, .01)
    }
    for (let i = 0; i < Math.ceil(L / 5); i++) {
      for (let j = 0; j <= rows; j++) {
        const x = (i + .5) * L / Math.ceil(L / 5)
        const z = Q / 2 + (j - rows / 2) * 3
        const s = c.lampState(.8)
        const q = r.pick([[.55, .85, 1], [.55, .85, 1], [.4, 1, .6]])
        g.solid = false
        g.set(STEEL, [.5, .5, .5]).cyl([x, 4.3, z], [x, H, z], .01, .01, 5, false)
        g.set(LAMP, s ? q : [.09, .09, .09], { ex: s }).slab(x - .6, 4.24, z - .06, x + .6, 4.3, z + .06, .01)
        g.solid = true
        if (s) c.lamp([x, 4.1, z], q, s, 11)
      }
    }
    g.pop()
    let m = 0
    k.each(() => {
      const f = [PROPS.console, PROPS.terminal, PROPS.rack, PROPS.breaker, PROPS.rack][m++ % 5]
      if (r.chance(.75) || m < 3) f(c)
    })
  }
}

// How strange a room may be at each step further in, and which need an open floor.
export const DEPTH = [['hearth', 'modelroom', 'clockroom'], ['specimens', 'phones', 'quiet', 'tank', 'clockroom'], [
  'upside',
  'quiet',
  'hearth',
  'tank',
  'upside'
]]

export const ROOMY = ['modelroom', 'tank', 'hearth']
