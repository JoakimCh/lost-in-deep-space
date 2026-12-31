// The three big machines in the great works: a press, a train of gears by the window, and the head that used to eat
// rock.
// Everything looks towards -z, where he comes from. Dice of their own (stream 299); solid parts are given by hand.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { pipe, gauge } from './props.js'
import { text } from './signs.js'
import { Dice, diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER } = M
const TAU = Math.PI * 2
const P4 = { rust: .5, grow: .16, ex: 4 }
const OIL = { rust: .3, grow: .06 }
const BARE = { rust: .1, grow: .03 }
const IRON = [.62, .6, .57]
const BRIGHT = [1.25, 1.25, 1.22]
const YEL = [1, .68, .12]
const INK = [.09, .09, .085]
const WORN = [.5, .5, .48]
const C = Math.cos
const N = Math.sin
const nut = (g, x, y, z, R, h) =>
  g.cyl([x, y, z], [x, y + h, z], R, R, 6).cyl([x, y + h, z], [x, y + h + .02, z], R * .82, R * .8, 12)

const stripes = (g, x0, x1, y0, y1, z) => {
  const w = .22
  const s = y1 - y0
  for (let x = x0, i = 0; x < x1 - .01; x += w, i++) {
    const e = Math.min(x1, x + w)
    const t = v => Math.min(x1, v + s * .8)
    g.set(CERAMIC, i & 1 ? INK : YEL, P4).quad([t(e), y1, z], [e, y0, z], [x, y0, z], [t(x), y1, z].map((v, k) => v), [
      0,
      0,
      -1
    ])
  }
}

// n teeth of the same size on every wheel, so they fit each other
function wheel(g, x, y, z, n, w, paint, a0) {
  const R = n * .09
  const Ri = R * .8
  const K = TAU / n
  const T = [[-.27, -.115], [-.13, .1], [.13, .1], [.27, -.115]]
  const pts = []
  for (let i = 0; i < n; i++) {
    for (const [a, h] of T) pts.push([a0 + (i + a) * K, R + h])
  }
  const L = pts.length
  const at = ([a, q], zz) => [N(a) * q, C(a) * q, zz]
  g.push().move(x, y, z)
  g.set(CERAMIC, WORN, { ...P4, rust: .4 })
  for (let i = 0; i < L; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % L]
    const b = i === L - 1 ? [q[0] + TAU, q[1]] : q
    const pi = [p[0], Ri]
    const bi = [b[0], Ri]
    g.quad(at(p, -w), at(b, -w), at(bi, -w), at(pi, -w), [0, 0, -1]).quad(at(b, w), at(p, w), at(pi, w), at(bi, w), [0,
      0, 1]).quad(at(b, -w), at(p, -w), at(p, w), at(b, w), null)
    if (i % 2 === 0) {
      const e = pts[(i + 2) % L]
      const ei = [e[0] + (i + 2 >= L ? TAU : 0), Ri]
      g.quad(at(pi, -w), at(ei, -w), at(ei, w), at(pi, w), null)
    }
  }
  g.set(CERAMIC, paint, P4)
  const s = n > 24 ? 6 : 5
  for (let i = 0; i < s; i++) {
    g.push().rotZ(i / s * TAU + a0)
    const a = R * .1
    const b = R * .065
    for (const f of [-1, 1]) {
      const q = [[-a, R * .16, f * w * .5], [a, R * .16, f * w * .5], [b, Ri + .02, f * w * .5], [-b, Ri + .02,
        f * w * .5]]
      g.quad(...(f > 0 ? q : q.reverse()), [0, 0, f])
    }
    for (const f of [-1, 1]) {
      const q = [[f * a, R * .16, w * .5], [f * a, R * .16, -w * .5], [f * b, Ri + .02, -w * .5], [f * b, Ri + .02,
        w * .5]]
      g.quad(...(f > 0 ? q : q.reverse()), null)
    }
    g.slab(-R * .018, R * .18, -w * .95, R * .018, Ri, w * .95, .004)
    g.pop()
  }
  g.push().rotX(-Math.PI / 2)
  g.lathe(0, 0, 0, [[R * .1, -w * 1.5], [R * .22, -w * 1.5], [R * .25, -w * 1.2], [R * .25, w * 1.2], [R * .22,
    w * 1.5], [R * .1, w * 1.5]], 26)
  g.set(CERAMIC, [.66, .66, .64], { ...P4, rust: .25 }).cyl([0, -w * 2.4, 0], [0, w * 2.1, 0], R * .105, R * .105, 22)
  g.pop()
  g.set(CERAMIC, INK, P4).slab(-R * .03, R * .07, -w * 2.1, R * .03, R * .135, -w * 1.4, .003)
  g.pop()
}

export function gears(...a) {
  return made('iron', gears_, a)
}

function gears_(c, x, z) { // three wheels in line, still in mesh, and the motor that drove them
  // a gap where the other has a tooth
  const { g } = c
  c.g.loose(diceFor('forge', c.seed, 1), (_, r) => {
    const w = .2
    const paint = r.pick([[.34, .5, .42], [.42, .5, .54], [.66, .3, .16]])
    const big = [x, 3.05]
    const hop = (o, n, a) => [o[0] + C(a) * (30 + n) * .09, o[1] + N(a) * (30 + n) * .09]
    const mesh = (n, a) => {
      const t = Math.PI / 2 - a
      const k = (t / (TAU / 30)) % 1
      return t + Math.PI + (.5 + k) * TAU / n
    }
    const A = .36
    const B = Math.PI - .7
    const e = hop(big, 16, A)
    const f = hop(big, 17, B)
    wheel(g, ...big, z, 30, w, paint, 0)
    wheel(g, ...e, z, 16, w * 1.15, paint, mesh(16, A))
    wheel(g, ...f, z, 17, w * 1.15, paint, mesh(17, B))
    g.set(CERAMIC, paint.map(v => v * .7), P4).slab(x - 5, 0, z + .42, x + 7.2, .34, z + 1.25, .03).slab(x - 5.1, 0,
      z - .5, x + 7.3, .09, z + 1.4, .02)
    for (const [a, b, q] of [[...big, .27], [...e, .15], [...f, .16]]) {
      const s = .5 + b * .1
      for (const zz of [z + .5, z + 1.02]) {
        g.set(CERAMIC, paint.map(v => v * .7), P4).quad([a + s, .3, zz], [a - s, .3, zz], [a - .24, b, zz], [a + .24, b,
          zz], [0, 0, -1]).quad([a - s, .3, zz + .1], [a + s, .3, zz + .1], [a + .24, b, zz + .1], [a - .24, b,
            zz + .1], [0, 0, 1])
        for (const k of [-1, 1]) {
          const u = [[a + k * s, .3, zz + .1], [a + k * s, .3, zz], [a + k * .24, b, zz], [a + k * .24, b, zz + .1]]
          g.quad(...(k > 0 ? u : u.reverse()), null)
        }
      }
      for (let y = 1.1; y < b - .4; y += 1.05) {
        g.slab(a - s + (s - .24) * y / b + .02, y, z + .55, a + s - (s - .24) * y / b - .02, y + .09, z + 1.08, .01)
      }
      g.push().move(a, b, z + .82).rotX(Math.PI / 2)
      g.set(CERAMIC, paint, P4).lathe(0, 0, 0, [[0, -.4], [q + .1, -.4], [q + .2, -.36], [q + .2, .36], [q + .1, .4], [
        0,
        .4
      ]], 24)
      g.pop()
      g.set(STEEL, [1.6, 1.2, .55], OIL).cyl([a, b + q + .19, z + .82], [a, b + q + .3, z + .82], .035, .03, 10)
      g.set(STEEL, [.9, .9, .88], OIL)
      for (const s of [-1, 1]) nut(g, a + s * (q + .1), b + q * .9, z + .6, .05, .07)
    }
    {
      const m = e[0] + 2.6
      const y = 1.5
      const zz = z + .8
      g.set(CERAMIC, [.24, .36, .5], P4).slab(m - 1, .34, zz - .5, m + 1, .7, zz + .42, .03)
      g.push().move(m, y, zz).rotZ(-Math.PI / 2)
      g.lathe(0, 0, 0, [[0, -1.12], [.3, -1.12], [.56, -1.02], [.66, -.92], [.66, .82], [.56, .95], [.24, 1.02], [0,
        1.02]], 34)
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU
        if (N(a) * 0 + C(a) < -9) continue
        g.push().rotY(a)
        g.slab(.64, -.86, -.012, .73, .78, .012, 0)
        g.pop()
      }
      g.set(STEEL, BRIGHT, BARE).cyl([0, -1.5, 0], [0, -1.1, 0], .11, .11, 18)
      g.pop()
      g.set(CERAMIC, [.2, .3, .42], P4).slab(m - .25, y + .6, zz - .28, m + .4, y + .95, zz + .22, .02)
      g.set(CERAMIC, INK, P4).slab(m - .3, y - .25, zz - .735, m + .3, y + .12, zz - .69, .006)
      const X = e[0]
      g.set(CERAMIC, YEL, P4)
      g.push().move(X, e[1], z + 1.35).rotX(-Math.PI / 2)
      g.lathe(0, 0, 0, [[0, -.02], [.62, -.02], [.62, .3], [.5, .34], [0, .34]], 28)
      g.pop()
      const p = [[m - 1.4, y, zz], [m - 1.75, y, zz]]
      g.push().move(m - 1.62, y, zz).rotZ(Math.PI / 2)
      g.set(CERAMIC, YEL, P4).lathe(0, 0, 0, [[0, -.16], [.36, -.16], [.4, -.1], [.4, .1], [.36, .16], [0, .16]], 26)
      g.pop()
      g.set(STEEL, BRIGHT, BARE).cyl(p[0], [X, y, zz], .1, .1, 16)
      g.set(CERAMIC, YEL, P4).slab(X - .55, .34, z + 1.05, X + .55, e[1] + .2, z + 1.6, .05)
    }
    g.set(CERAMIC, YEL, P4)
    for (let i = 0; i < 8; i++) {
      const a = x - 5 + i * 12 / 7
      g.cyl([a, 0, z - 1.05], [a, 1.08, z - 1.05], .024, .024, 8).cyl([a, 0, z - 1.05], [a, .015, z - 1.05], .08, .08,
        10)
    }
    for (const y of [.55, 1.08]) {
      g.cyl([x - 5, y, z - 1.05], [x + 7, y, z - 1.05], .022, .022, 8)
    }
    g.slab(x - 5, 0, z - 1.062, x + 7, .12, z - 1.05, 0)
    // old grease
    g.set(CERAMIC, [.03, .025, .02], { rust: 0, grow: 0, ex: 2 })
    for (let i = 0; i < 6; i++) {
      const u = x + r.r(-3.5, 4)
      const v = z - r.r(.1, .4)
      const q = r.r(.12, .4)
      g.cyl([u, .09, v], [u, .0915, v], q, q * .98, 18)
    }
  })
  g.hit(x + 1, .55, z - 1.05, 12.1, 1.15, .08)
  g.hit(x + 1.1, 1.5, z + .5, 12.4, 3, 1.9)
}

export function press(...a) {
  return made('iron', press_, a)
}

function press_(c, x, z, y, t) { // y: how far down the ram has come
  const { g } = c
  const dark = t.map(v => v * .72)
  c.g.loose(diceFor('forge', c.seed, 2), (_, r) => {
    const Y0 = 1.05
    const T = 8.5
    g.set(CERAMIC, dark, P4).slab(x - 3.15, 0, z - 2.35, x + 3.15, .3, z + 2.35, .04)
    g.set(CERAMIC, t, P4).slab(x - 2.95, .3, z - 2.15, x + 2.95, Y0, z + 2.15, .06)
    for (let i = 0; i < 9; i++) {
      const u = x - 2.6 + i * .65
      g.slab(u - .05, .3, z - 2.28, u + .05, .8, z - 2.1, .012)
    }
    stripes(g, x - 2.93, x + 2.93, .84, 1, z - 2.156)
    for (const a of [-2.4, 2.4]) {
      for (const b of [-1.6, 1.6]) {
        g.set(STEEL, BRIGHT, BARE).cyl([x + a, Y0, z + b], [x + a, T + 2.5, z + b], .27, .27, 26)
        g.set(CERAMIC, dark, P4).lathe(x + a, Y0, z + b, [[.46, 0], [.46, .1], [.36, .2], [.31, .22], [.3, .3], [.27,
          .3]], 22)
        g.set(STEEL, IRON, OIL)
        nut(g, x + a, T + 2.12, z + b, .46, .34)
        nut(g, x + a, T - .32, z + b, .46, .3)
        for (let i = 0; i < 4; i++) {
          g.cyl([x + a, T + 2.48 + i * .035, z + b], [x + a, T + 2.5 + i * .035, z + b], .285, .285, 20)
        }
      }
    }
    g.set(CERAMIC, t, P4).slab(x - 3, T, z - 2.15, x + 3, T + 2.1, z + 2.15, .16).slab(x - 3.1, T + 1.85, z - 2.25,
      x + 3.1, T + 2.1, z + 2.25, .04).slab(x - 3.1, T, z - 2.25, x + 3.1, T + .22, z + 2.25, .04)
    for (const s of [-1, 1]) {
      for (const u of [-2.9, -1.75, 1.75, 2.9]) {
        g.slab(x + u - .06, T + .2, z + s * 2.2 - .07, x + u + .06, T + 1.87, z + s * 2.2 + .07, .01)
      }
    }
    g.push().move(x, T + 1.02, z - 2.17).rotY(Math.PI)
    {
      const s = r.pick(['4000 TONNES', 'STAND CLEAR', 'PRESS 2'])
      g.set(M.SIGN, dark, P4)
      text(g, ' ', 0, 0, .012, .95, dark, { ink: 1, pad: 0, width: 3.3 })
      text(g, s, 0, 0, .016, .5, dark, { ink: 2, pad: 0 })
    }
    g.pop()
    // ram, gland and cylinder
    {
      const p = y + 1.25
      g.set(STEEL, BRIGHT, BARE).cyl([x, p, z], [x, T - .5, z], .62, .62, 34)
      g.set(CERAMIC, dark, P4).lathe(x, T - .78, z, [[.63, 0], [1.02, 0], [1.06, .06], [1.06, .3], [1.2, .36], [1.2,
        .8]], 34).lathe(x, T + 2.1, z, [[1.25, 0], [1.25, .3], [.95, .42], [.95, 2.1], [.8, 2.35], [0, 2.4]], 34)
      g.set(STEEL, IRON, OIL)
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU
        nut(g, x + C(a) * 1.1, T + 2.4, z + N(a) * 1.1, .065, .08)
        g.cyl([x + C(a) * .92, T - .84, z + N(a) * .92], [x + C(a) * .92, T - .77, z + N(a) * .92], .055, .055, 6)
      }
      g.set(CERAMIC, t, P4).slab(x - 2.95, y + .25, z - 1.95, x + 2.95, p, z + 1.95, .08)
      g.set(CERAMIC, dark, P4).slab(x - 2.2, y, z - 1.3, x + 2.2, y + .26, z + 1.3, .02).lathe(x, p - .02, z, [[1.1, 0],
        [1.08, .14], [.9, .2], [.63, .2]], 30)
      for (let i = 0; i < 7; i++) {
        const a = -2.1 + i * .7
        if (Math.abs(a) < 2.1) {
          for (const s of [-1, 1]) {
            g.slab(x + a - .05, y + .3, z + s * 2 - .06, x + a + .05, p - .06, z + s * 2 + .06, .01)
          }
        }
      }
      for (const a of [-2.4, 2.4]) {
        for (const b of [-1.6, 1.6]) {
          g.set(CERAMIC, dark, P4).lathe(x + a, y + .1, z + b, [[.29, 0], [.42, 0], [.42, 1.32], [.29, 1.32]], 22)
          g.set(STEEL, [1.6, 1.2, .55], OIL).lathe(x + a, y + .06, z + b, [[.275, 0], [.33, 0], [.33, .05], [.275,
            .05]], 20)
        }
      }
      g.set(STEEL, IRON, OIL).slab(x - 1.5, y - .34, z - 1, x + 1.5, y, z + 1, .02).slab(x - 1.1, y - .5, z - .7,
        x + 1.1, y - .33, z + .7, .08)
      for (const a of [-1.8, 1.8]) {
        for (const b of [-.6, .6]) {
          g.slab(x + a - .16, y - .1, z + b - .1, x + a + .16, y, z + b + .1, .01)
        }
      }
    }
    // the lower die, and in it the last thing it made
    g.set(STEEL, IRON, OIL).slab(x - 1.6, Y0, z - 1.1, x + 1.6, Y0 + .3, z + 1.1, .02)
    for (const s of [-1, 1]) {
      g.slab(x + s * 1.35 - .2, Y0 + .3, z - .95, x + s * 1.35 + .2, Y0 + .5, z + .95, .03).slab(x - 1.2, Y0 + .3,
        z + s * .85 - .12, x + 1.2, Y0 + .5, z + s * .85 + .12, .03)
    }
    {
      const n = g.n
      const F = (u, v, o) => {
        const a = u * 2 - 1
        const b = v * 2 - 1
        const f = (1 - a ** 8) * (1 - b ** 8)
        return [x + a * 1.5, Y0 + .53 - .2 * f * (1 - .5 * Math.exp(-((a * 2) ** 2 + (b * 1.4) ** 2) * 2)) + o,
          z - b * 1.05]
      }
      g.set(STEEL, [1.5, 1.5, 1.5], { rust: .3, grow: 0 }).sheet(22, 16, (u, v) => F(u, v, .012)).sheet(22, 16,
        (u, v) => F(1 - u, v, 0))
      g.weave(n, 2)
    }
    {
      const a = x + 3.35
      const zz = z - 1.2
      const green = [.3, .42, .36]
      g.set(CERAMIC, green, P4).slab(a, 0, zz - .7, a + 1.05, .95, zz + 1.5, .03)
      g.push().move(a + .52, 1.32, zz + .6).rotX(Math.PI / 2)
      g.lathe(0, 0, 0, [[0, -.62], [.26, -.6], [.33, -.5], [.33, .4], [.26, .5], [0, .52]], 26)
      g.pop()
      for (let i = 0; i < 3; i++) {
        g.push().move(a - .002, .6, zz - .4 + i * .3).rotY(-Math.PI / 2)
        gauge(c, 0, 0, 0)
        g.pop()
      }
      gauge(c, a + .3, .65, zz - .72)
      g.push().move(a + .3, .65, zz - .7).rotY(Math.PI)
      gauge(c, 0, 0, 0)
      gauge(c, -.3, 0, 0)
      g.pop()
      // the pump that fed it
      for (const [q, R, col] of [[.3, .075, [.62, .2, .12]], [.62, .055, [.7, .55, .2]]]) {
        pipe(c, [[a + q, .95, zz - .35], [a + q, T + 1, zz - .35], [a + q, T + 3.2 + q, zz - .35], [x + .9, T + 3.2 + q,
          z - .1 + q * .3]], R, col, CERAMIC)
      }
      g.hit(a + .52, .85, zz + .4, 1.05, 1.7, 2.2)
    }
    {
      const a = x - 3.28
      const zz = z + .2
      g.set(CERAMIC, YEL, P4)
      for (const s of [-.23, .23]) g.cyl([a, 0, zz + s], [a, T + 3.1, zz + s], .024, .024, 8)
      for (let h = .3; h < T + 2.1; h += .3) {
        g.cyl([a, h, zz - .23], [a, h, zz + .23], .014, .014, 6, false)
      }
      for (const h of [2.4, 4.6, 6.8, T + .4]) {
        for (const s of [-.23, .23]) {
          if (h > T) g.cyl([a, h, zz + s], [x - 3, h, zz + s], .016, .016, 6)
        }
      }
      for (let i = 0; i < 5; i++) {
        const h = 2.6 + i * 1.35
        g.tube(Array.from({ length: 9 }, (_, q) => {
          const u = q / 8 * Math.PI
          return [a - N(u) * .62, h, zz - C(u) * .3]
        }), .014, 5)
      }
      for (let q = 1; q < 4; q++) {
        const u = q / 4 * Math.PI
        g.cyl([a - N(u) * .62, 2.6, zz - C(u) * .3], [a - N(u) * .62, 8, zz - C(u) * .3], .012, .012, 5, false)
      }
      g.set(CERAMIC, YEL, P4)
      for (const [u0, v0, u1, v1] of [[-2.9, -2.1, 2.9, -2.1], [-2.9, 2.1, 2.9, 2.1], [2.9, -2.1, 2.9, 2.1]]) {
        for (const h of [.55, 1.05]) {
          g.cyl([x + u0, T + 2.1 + h, z + v0], [x + u1, T + 2.1 + h, z + v1], .02, .02, 7)
        }
        for (let i = 0; i <= 4; i++) {
          g.cyl([x + u0 + (u1 - u0) * i / 4, T + 2.1, z + v0 + (v1 - v0) * i / 4], [x + u0 + (u1 - u0) * i / 4,
            T + 3.15, z + v0 + (v1 - v0) * i / 4], .02, .02, 7)
        }
      }
    }
    // both hands, so neither can be under it
    {
      const a = x - 1.9
      const zz = z - 2.95
      g.set(CERAMIC, dark, P4).cyl([a, 0, zz], [a, .9, zz], .06, .06, 12).lathe(a, 0, zz, [[.2, 0], [.2, .015], [.07,
        .05]], 18)
      g.push().move(a, .98, zz).rotX(.5)
      g.slab(-.22, -.1, -.13, .22, .1, .13, .02)
      for (const [u, col, q] of [[-.13, [.1, .45, .18], .035], [.13, [.1, .45, .18], .035], [0, [.75, .08, .05],
        .055]])
      {
        g.set(CERAMIC, col, { ...P4, rust: .1 }).lathe(u, .1, 0, [[q * .7, 0], [q * .7, .025], [q, .03], [q * .9, .05],
          [0, .055]], 16)
      }
      g.pop()
      g.hit(a, .5, zz, .4, 1.05, .3)
    }
  })
  g.hit(x, .52, z, 6.3, 1.05, 4.7)
  for (const a of [-2.4, 2.4]) {
    for (const b of [-1.6, 1.6]) g.hit(x + a, 2.4, z + b, .8, 2.8, .8)
  }
  g.hit(x, y + .4, z, 5.9, 1.7, 3.9)
  c.surf([x + 2.1, 1.07, z - 1.2])
}

export function borer(...a) {
  return made('iron', borer_, a)
}

function borer_(c, x, z) { // it lies along x, its face to +x, its tail to -x
  const { g } = c
  const R = 2.12
  const y = 3.25
  c.g.loose(diceFor('forge', c.seed, 3), (_, r) => {
    const col = r.pick([[.86, .5, .12], [.82, .56, .16], [.7, .26, .1]])
    const sh = { ...P4, rust: .55 }
    g.push().move(x, y, z)
    g.push().rotZ(-Math.PI / 2)
    g.set(CERAMIC, col, sh).lathe(0, 0, 0, [[R - .1, -4.4], [R, -4.34], [R, 2.45], [R - .06, 2.5]], 48)
    g.set(CERAMIC, col.map(v => v * .72), sh)
    for (const u of [-4.34, -2.35, -.35, 1.6]) {
      g.lathe(0, u, 0, [[R, -.1], [R + .09, -.09], [R + .09, .09], [R, .1]], 48)
    }
    // the face
    g.set(CERAMIC, WORN, { ...P4, rust: .6 }).lathe(0, 2.5, 0, [[R - .3, 0], [R + .18, 0], [R + .2, .06], [R + .2, .4],
      [R + .12, .5], [R * .72, .72], [R * .4, .82], [R * .3, 1.02], [0, 1.08]], 44)
    for (let k = 0; k < 6; k++) {
      g.push().rotY(k / 6 * TAU)
      g.set(CERAMIC, INK, P4).quad([.75, .815, .16], [1.95, .56, .3], [1.95, .56, -.3], [.75, .815, -.16].map(v => v),
        null)
      g.pop()
    }
    g.pop()
    // rolling cutters
    for (let i = 0; i < 34; i++) {
      const a = i * 2.39996
      const q = .5 + Math.sqrt((i + .5) / 34) * (R - .42)
      const h = q < .7 ? 3.54 : q < 1.53 ? 3.32 - (q - .85) * .15 : 3.22 - (q - 1.53) * .31
      const Y = C(a) * q
      const Z = N(a) * q
      g.push().move(h + .1, Y, Z).rotX(a)
      g.set(CERAMIC, col.map(v => v * .5), sh).slab(-.1, -.15, -.1, .06, .15, .1, .012)
      g.set(CERAMIC, [.72, .71, .68], { ...P4, rust: .2 }).cyl([.13, 0, -.035], [.13, 0, .035], .15, .15, 18)
      g.pop()
    }
    g.set(STEEL, IRON, OIL)
    for (const u of [-4.34, -2.35, -.35, 1.6]) {
      for (let i = 0; i < 24; i++) {
        const a = (i + .5) / 24 * TAU
        g.cyl([u, C(a) * (R + .085), N(a) * (R + .085)], [u, C(a) * (R + .125), N(a) * (R + .125)], .042, .038, 6)
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 1.7 - .85
      g.set(CERAMIC, i & 1 ? [.2, .3, .42] : [.5, .5, .47], sh).tube([[-4.9, C(a) * (R - .5), N(a) * (R - .5)], [-4.55,
        C(a) * (R + .05), N(a) * (R + .05)], [-4.2, C(a) * (R + .17), N(a) * (R + .17)], [1.9, C(a) * (R + .17),
        N(a) * (R + .17)], [2.35, C(a) * (R + .16), N(a) * (R + .16)], [2.6, C(a) * (R + .28), N(a) * (R + .28)]],
        i & 1 ? .05 : .07, 9)
    }
    // the open tail: eight motors round a hole a man could crawl through
    {
      g.push().move(-4.36, 0, 0).rotY(-Math.PI / 2)
      g.set(CERAMIC, [.42, .44, .43], sh)
      g.push().rotX(Math.PI / 2)
      g.lathe(0, 0, 0, [[R - .1, -.02], [R - .16, .05], [1.86, .05], [1.84, -.3], [.8, -.3], [.78, .12], [.62, .2], [.3,
        .2], [.28, .05], [0, .05]], 40)
      g.pop()
      for (let i = 0; i < 8; i++) {
        const a = (i + .5) / 8 * TAU
        const X = N(a) * 1.32
        const Y = C(a) * 1.32
        const m = [.24, .36, .5]
        g.push().move(X, Y, -.32).rotX(Math.PI / 2)
        g.set(CERAMIC, r.chance(.12) ? [.5, .2, .1] : m, sh).lathe(0, 0, 0, [[.42, 0], [.42, .06], [.32, .08], [.32,
          .72], [.27, .82], [.1, .86], [0, .86]], 20)
        for (let k = 0; k < 10; k++) {
          g.push().rotY(k / 10 * TAU)
          g.slab(.31, .12, -.01, .365, .7, .01, 0)
          g.pop()
        }
        g.pop()
        g.set(RUBBER, [.7, .7, .7], OIL).tube(
          curve([[X * 1.02, Y * 1.02 + .3, .3], [X * 1.1, Y + .42, .55], [X * .7, Y * .6 - .2, .75], [.1 + i * .05 - .2,
            -1.2, .62], [-.6 + i * .09, -y + .4, .75], [-.6 + i * .09, -y + .04, 1.2 + i * .06]], 16),
          .035,
          6
        )
      }
      // the box they are plugged into
      g.set(CERAMIC, [.42, .44, .43], sh).slab(-.8, -y, 1.12, .3, -y + .34, 1.62, .025)
      g.set(CERAMIC, YEL, P4).slab(-.72, -y + .34, 1.2, .22, -y + .355, 1.54, .004)
      g.set(CERAMIC, YEL, P4).tube([[-.45, -.55, .2], [-.45, -.55, .32], [.45, -.55, .32], [.45, -.55, .2]], .02, 7)
      g.pop()
    }
    // saddles
    for (const u of [-3.35, .62]) {
      const K = 12
      const top = i => {
        const a = (i / K - .5) * 2.2
        return [N(a) * (R + .1), -C(a) * (R + .1)]
      }
      for (const s of [-1, 1]) {
        const U = u + s * .32
        g.set(CERAMIC, [.36, .38, .38], sh)
        for (let i = 0; i < K; i++) {
          const a = top(i)
          const b = top(i + 1)
          const za = (i / K * 2 - 1) * 1.75
          const zb = ((i + 1) / K * 2 - 1) * 1.75
          const q = [[U, -y + .1, za], [U, -y + .1, zb], [U, b[1], b[0]], [U, a[1], a[0]]]
          g.quad(...(s > 0 ? q.reverse() : q), [s, 0, 0])
        }
        for (const e of [-1.5, -.75, 0, .75, 1.5]) {
          g.slab(U + (s > 0 ? 0 : -.16), -y + .1, e - .03, U + (s > 0 ? .16 : 0),
            -Math.sqrt(Math.max(0, (R + .12) ** 2 - (e * 1.12) ** 2)) - .06, e + .03, .004)
        }
      }
      for (let i = 0; i < K; i++) {
        const a = top(i)
        const b = top(i + 1)
        g.set(RUBBER, [.5, .5, .5], OIL).quad([u - .42, a[1] + .02, a[0]], [u + .42, a[1] + .02, a[0]],
          [u + .42, b[1] + .02, b[0]].map(v => v), [u - .42, b[1] + .02, b[0]], null).quad([u + .42, a[1] - .05, a[0]],
            [u - .42, a[1] - .05, a[0]], [u - .42, b[1] - .05, b[0]], [u + .42, b[1] - .05, b[0]], null)
      }
      for (const s of [-1, 1]) {
        const e = s > 0 ? top(K) : top(0)
        g.set(CERAMIC, [.36, .38, .38], sh)
        const q = [[u + .32, -y + .1, s * 1.75], [u - .32, -y + .1, s * 1.75], [u - .32, e[1], e[0]], [u + .32, e[1],
          e[0]]]
        g.quad(...(s > 0 ? q.reverse() : q), null)
      }
      g.set(CERAMIC, [.36, .38, .38], sh).slab(u - .62, -y, -1.95, u + .62, -y + .1, 1.95, .012)
      g.set(STEEL, IRON, OIL)
      for (const a of [-.5, .5]) {
        for (const b of [-1.8, -.6, .6, 1.8]) nut(g, u + a, -y + .1, b, .055, .06)
      }
      g.hit(u, 1.2 - y, 0, 1.2, 2.4, 3.6)
    }
    g.push().move(-1.35, .3, -R * .99 - .02).rotY(Math.PI)
    text(g, 'N' + r.i(2, 9), 0, 0, .06, .7, col, { ink: 0, pad: 0 })
    g.pop()
    g.pop()
    // worn cutters, taken out and left
    g.set(STEEL, IRON, { rust: .6, grow: .1 })
    for (let i = 0; i < 3; i++) {
      const a = x + 4.6 + r.r(-.3, .6)
      const b = z - 1 + i * .8 + r.r(-.2, .2)
      g.push().move(a, 0, b).rotY(r.r(0, 6))
      g.cyl([0, 0, 0], [0, .07, 0], .15, .15, 18).cyl([0, .07, 0], [0, .09, 0], .07, .06, 12)
      g.pop()
    }
  })
  g.hit(x - .7, y, z, 7.8, 3.5, 3.6)
  g.hit(x + 3.1, y, z, .9, 3, 3)
  g.hit(x + 2.2, y - 1.4, z, 1, 2, 2.4)
}
