// What makes a deck a tram stop: the dotted strip along the edge, columns, a clock seen from both ends, light over the
// edge, and on the back wall the machines and the map.
// Called in the frame of the platform: the car is at z = D, the back wall at z = 0. Own stream (294), and nothing here
// depends on the power for how much is drawn.
import { M } from './geo.js'
import { text } from './signs.js'
import { dial } from './clocks.js'
import { Dice, diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TILE, LAMP, PAPER, RUBBER } = M
const N = { rust: .3, grow: .12 }
const C = { rust: .3, grow: .15, ex: 4 }
const K = { rust: 0, grow: .05, ex: 2 }
const CREAM = [.88, .84, .7]
const PALE = [.5, .475, .39]
const INK = [.03, .03, .03]
export const TILES = [[[.9, .88, .8], 2], [[.62, .66, .62], 0], [[.86, .8, .66], 3], [[.8, .84, .84], 1]]

const quiet = (c, r, fn) => {
  const { g } = c
  g.own(r)
  fn()
  g.back()
}

export function stop({ c, seed, H, on, tint, tile }, W, D, T, z) {
  const { g } = c
  const r = diceFor('stop', seed)
  const mid = W / 2
  const e = D - T - 1.28
  const cols = [mid - 7.4, mid - 1.95, mid + 2.1, mid + 5.35]
  quiet(c, r, () => {
    // blunt studs, to be felt through a shoe
    g.set(CERAMIC, [.62, .47, .13], { rust: .1, grow: .06, ex: 4 }).slab(T + .05, 0, e, W - T - .05, .006, e + .36,
      .002)
    const s = .12
    const n = Math.floor((W - 2 * T - .3) / s)
    const m = 3
    const a = .021
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const x = T + .15 + (i + .5) * s
        const q = e + (j + .5) * .36 / m
        const y0 = .006
        const y1 = .0125
        const b = a * .62
        const P = (u, v, w, y) => [x + u * w, y, q + v * w]
        g.quad(P(-1, 1, b, y1), P(1, 1, b, y1), P(1, -1, b, y1), P(-1, -1, b, y1), [0, 1, 0])
        for (const [u, v] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
          const t = [v, -u]
          const c0 = (w, k, y) => [x + (u + t[0] * k) * w, y, q + (v + t[1] * k) * w]
          g.quad(c0(a, -1, y0), c0(a, 1, y0), c0(b, 1, y1), c0(b, -1, y1), null)
        }
      }
    }
    for (const x of cols) {
      g.set(STEEL, [.5, .5, .5], N).lathe(x, 0, z, [[.235, 0], [.235, .03], [.2, .05], [.19, .14], [.17, .16]], 26)
      g.set(TILE, tile, { rust: 0, grow: .2 }).cyl([x, .15, z], [x, 2.12, z], .165, .165, 26, false)
      g.set(CERAMIC, tint, C).lathe(x, 0, z, [[.165, 1.7], [.176, 1.704], [.176, 1.876], [.165, 1.88]], 26)
      g.set(CERAMIC, CREAM, C).lathe(x, 0, z, [[.165, 2.1], [.185, 2.11], [.185, 2.16], [.17, 2.18], [.175, H - .72], [
        .2,
        H - .5
      ], [.27, H - .3], [.42, H - .13], [.56, H - .05], [.56, H]], 30)
    }
    {
      const x = mid + 3.6
      const y = Math.min(2.5, H - .62)
      const R = .235
      g.set(STEEL, [.42, .42, .42], N).cyl([x, y + R, z], [x, H, z], .016, .016, 8).lathe(x, H - .05, z, [[.02, 0], [
        .06,
        .03
      ], [.06, .05]], 12)
      const h = r.i(0, 11)
      const t = r.i(0, 59)
      for (const k of [1, -1]) {
        g.push().move(x, y, z).rotY(k * Math.PI / 2)
        g.push().rotX(Math.PI / 2)
        g.set(CERAMIC, [.12, .13, .13], C).lathe(0, 0, 0, [[R + .035, 0], [R + .035, .05], [R + .02, .075], [R + .002,
          .07], [R, .045]], 36)
        g.pop()
        dial(g, new Dice(7), 0, 0, .05, R, h, t, { face: CREAM.map(v => v * 1.3) })
        g.pop()
      }
    }
    const y = H > 3.4 ? 2.95 : H - .3
    const zl = D - T - .8
    for (let x = 1.6, i = 0; x < W - 2.4; x += 2.45, i++) {
      const lit = on && !r.chance(.2)
      g.set(CERAMIC, CREAM, C).slab(x, y, zl - .11, x + 2.3, y + .07, zl + .11, .012)
      g.set(LAMP, lit ? [1, .86, .62] : [.1, .095, .085], { ex: lit ? 1 : 0 }).slab(x + .06, y - .022, zl - .06,
        x + 2.24, y + .004, zl + .06, .01)
      g.set(STEEL, [.5, .5, .5], N)
      for (const q of [.3, 2]) g.cyl([x + q, y + .07, zl], [x + q, H, zl], .008, .008, 6, false)
    }
    for (const x of [mid - 7.4, mid + 2.1]) {
      const q = z - .44
      g.set(CERAMIC, tint.map(v => v * .8), C).lathe(x, 0, q, [[.17, 0], [.185, .02], [.19, .62], [.2, .63], [.2, .66],
        [.17, .74], [.1, .79], [0, .81]], 24)
      g.set(RUBBER, INK, N).push().move(x, .69, q - .16).rotX(.5).slab(-.1, -.045, -.03, .1, .045, -.018, .006).pop()
    }
  })
  for (const x of cols) g.hit(x, H / 2, z, .34, H, .34)
  for (const x of [mid - 7.4, mid + 2.1]) g.hit(x, .4, z - .44, .38, .8, .38)
  if (on) {
    for (const x of [W * .22, W * .78]) c.lamp([x, 2.7, D - T - .8], [1, .8, .52], 1, 8)
  }
  c.use('look', [mid + 3.6, 2.2, z], { what: 'stopclock', label: 'Platform clock' })
}

// Beside the car: every stop on this deck from bow to stern, and the ship from the side with a dot where this one lies.
// Quads and signs only, so it throws no dice.
export function lineboard(g, x, { L, tint, deck, at }) {
  const RED = [.62, .15, .08]
  const T2 = [[.14, .34, .42], [.72, .5, .1], [.25, .42, .22]]
  const q = (a, b, c, d, z, t) =>
    g.set(CERAMIC, t, K).quad([x + a, b, z], [x + c, b, z], [x + c, d, z], [x + a, d, z], [0, 0, 1])
  const disc = (u, y, r, z, t) => {
    g.set(CERAMIC, t, K)
    g.sheet(18, 1,
      (a, v) => [x + u + Math.cos(a * 6.2832) * r * (1.001 - v), y + Math.sin(a * 6.2832) * r * (1.001 - v), z])
  }
  const say = (s, u, y, h, z = .0562) =>
    text(g, s, x + u + s.length * h * .26, y, z, h, PALE, { ink: 1, pad: 0, grow: .08 })
  g.set(CERAMIC, tint.map(v => Math.min(.7, v * .6 + .06)), C).slab(x - .75, .95, 0, x + .75, 1.95, .05, .012)
  text(g, ' ', x, 1.45, .0545, .92, PALE, { ink: 1, width: 1.42, pad: 0, grow: .08 })
  text(g, ' ', x, 1.855, .0552, .11, RED, { width: 1.42, pad: 0, grow: .08 })
  text(g, 'EREBOS TRANSIT', x - .3, 1.855, .0558, .08, RED, { ink: 0, pad: 0, grow: .08 })
  text(g, 'DECK ' + deck, x + .52, 1.855, .0558, .08, RED, { ink: 0, pad: 0, grow: .08 })
  const n = L.length
  const y = i => 1.715 - i * Math.min(.088, .67 / Math.max(1, n - 1))
  const l = -.62
  q(l - .011, y(n - 1), l + .011, y(0), .0555, RED)
  L.forEach(([s, me], i) => {
    if (!me) q(l, y(i) - .003, l + .075, y(i) + .003, .0553, T2[i % 3])
    disc(l, y(i), me ? .033 : .021, .056, INK)
    disc(l, y(i), me ? .024 : .013, .0566, me ? RED : [1, .97, .88])
    if (me) {
      q(l + .06, y(i) - .037, l + .09 + s.length * .0312 + .03, y(i) + .037, .0556, INK)
      text(g, s, x + l + .09 + s.length * .0156, y(i), .0562, .06, INK, { ink: 0, pad: 0, grow: 0 })
    } else {
      say(s, l + .09, y(i), .052)
    }
  })
  const X = u => .1 + u * .54
  const Y = v => 1.3 + v * .16
  const H = [[0, .12], [.06, 0], [.9, .1], [1, .42], [.93, .78], [.7, 1], [.08, 1], [0, .85]]
  const O = H.map(([u, v]) => [x + X(u), Y(v)])
  g.set(CERAMIC, INK, K)
  O.forEach((a, i) => {
    const b = O[(i + 1) % O.length]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    const e = (b[1] - a[1]) / d * .0028
    const f = (b[0] - a[0]) / d * .0028
    g.quad([a[0] + e, a[1] - f, .0555], [b[0] + e, b[1] - f, .0555], [b[0] - e, b[1] + f, .0555], [a[0] - e, a[1] + f,
      .0555], [0, 0, 1])
  })
  q(X(.02), Y(at[1]) - .003, X(.96), Y(at[1]) + .003, .0556, RED)
  disc(X(at[0]), Y(at[1]), .017, .0561, INK)
  disc(X(at[0]), Y(at[1]), .011, .0566, RED)
  say('STERN', .1, 1.24, .034)
  say('BOW', .588, 1.24, .034)
  say('YOU ARE HERE', .19, 1.54, .045)
  q(X(at[0]) - .002, Y(at[1]) + .018, X(at[0]) + .002, 1.51, .0556, INK)
}

// in the frame of the wall itself, u along it
export function backwall({ c, seed, on, tint, free, names, here }, W, T) {
  const { g } = c
  const r = diceFor('stop walls', seed)
  const used = []
  const spot = (w, y) => {
    for (let t = 0; t < 60; t++) {
      const u = r.r(w + .5, W - w - .5)
      if (free(u, w + .25, y) && !used.some(([a, b]) => Math.abs(a - u) < b + w + .3)) {
        used.push([u, w])
        return u
      }
    }
  }
  const A = spot(1.5, 2.5)
  const B = spot(.95, 2.1)
  const F = spot(.5, 2.3)
  quiet(c, r, () => {
    g.push().move(0, 0, T)
    // the line with its stops, and what crosses it
    if (A) {
      const y0 = 1.02
      const y1 = 2.02
      g.push().move(A, 0, 0)
      g.set(STEEL, [.5, .5, .5], N).slab(-1.46, y0 - .04, 0, 1.46, y1 + .04, .035, .008)
      g.set(CERAMIC, CREAM, C).slab(-1.42, y0, .03, 1.42, y1, .0415, .003)
      text(g, ' ', 0, (y0 + y1) / 2, .0422, y1 - y0, PALE, { ink: 1, width: 2.84, pad: 0 })
      const L = (x0, a, x1, b, w, t, k) => {
        const d = Math.hypot(x1 - x0, b - a)
        const X = (b - a) / d * w
        const Y = (x1 - x0) / d * w
        const Z = .0425 + k * .0006
        g.set(CERAMIC, t, K).quad([x0 + X, a - Y, Z], [x1 + X, b - Y, Z], [x1 - X, b + Y, Z], [x0 - X, a + Y, Z], [0, 0,
          1])
      }
      const yl = 1.5
      const n = names.length
      const X = i => -1.22 + i * 2.44 / (n - 1)
      const T2 = [[.14, .34, .42], [.72, .5, .1], [.25, .42, .22]]
      for (let i = 0; i < n - 1; i++) {
        const x = (X(i) + X(i + 1)) / 2 + r.r(-.03, .03)
        const s = r.chance(.5) ? 1 : -1
        const t = T2[i % 3]
        L(x, yl - .4 * s, x, yl + .2 * s, .007, t, 0)
        L(x, yl + .2 * s, x + .09, yl + .3 * s, .007, t, 0)
        L(x + .09, yl + .3 * s, x + .09, yl + .38 * s, .007, t, 0)
      }
      L(-1.36, yl, 1.36, yl, .014, [.62, .15, .08], 1)
      names.forEach((s, i) => {
        const me = i === here
        g.set(CERAMIC, INK, K).cyl([X(i), yl, .043], [X(i), yl, .0455], me ? .036 : .024, me ? .036 : .024, 16)
        g.set(CERAMIC, me ? [.62, .15, .08] : [1, .97, .88], K).cyl([X(i), yl, .0455], [X(i), yl, .0465],
          me ? .026 : .015, me ? .026 : .015, 16)
        if (s) text(g, s, X(i), yl + (i % 2 ? .085 : -.085), .0475, .04, PALE, { ink: 1, pad: 0 })
      })
      text(g, 'EREBOS TRANSIT', -.98, y1 - .09, .0475, .075, PALE, { ink: 1, pad: 0 })
      g.pop()
    }
    // two machines: a white housing, a small window, coins, a tray
    if (B) {
      for (const k of [-1, 1]) {
        const t = tint.map(v => Math.min(.8, v * .7 + .1))
        const lit = on && r.chance(.6)
        g.push().move(B + k * .47, 0, 0)
        g.set(CERAMIC, [.86, .85, .8], C).slab(-.38, .1, 0, .38, 1.86, .4, .035)
        g.set(STEEL, [.3, .3, .3], N).slab(-.35, 0, .02, .35, .11, .36, .004)
        g.set(CERAMIC, t, C).slab(-.385, 1.66, .02, .385, 1.875, .425, .03)
        text(g, ' ', 0, 1.768, .4258, .15, t, { lamp: 1, ink: on ? 2 : 0, width: .7, pad: 0 })
        text(g, 'TICKETS', 0, 1.765, .4265, .11, t, { lamp: 1, ink: on ? 2 : 0, pad: 0 })
        g.set(CERAMIC, [.05, .055, .055], K).slab(-.29, 1.3, .395, .1, 1.58, .404, .006)
        g.set(M.SCREEN, lit ? [1, 1, 1] : [.5, .5, .5], { ex: lit ? 3 : 0, rust: 0, grow: 0 }).quad([-.27, 1.32, .4045],
          [.08, 1.32, .4045], [.08, 1.56, .4045], [-.27, 1.56, .4045], [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
        g.set(STEEL, [1.3, 1.3, 1.25], N).slab(.16, 1.28, .395, .3, 1.58, .406, .004).slab(-.3, .72, .395, .3, .98, .41,
          .006)
        g.set(CERAMIC, [.02, .02, .02], K).slab(.2, 1.5, .4, .26, 1.506, .408, 0).slab(-.24, .76, .4, .24, .94, .412,
          .012)
        for (let i = 0; i < 12; i++) {
          g.set(CERAMIC, i % 6 ? CREAM : t, K).slab(-.27 + i % 6 * .064, 1.2 - (i / 6 | 0) * .064, .395,
            -.225 + i % 6 * .064, 1.244 - (i / 6 | 0) * .064, .409, .004)
        }
        g.set(CERAMIC, INK, K).cyl([.23, 1.15, .39], [.23, 1.15, .403], .03, .03, 14)
        if (r.chance(.6)) {
          g.set(PAPER, [1, .94, .78], { rust: 0, grow: 0, ex: 99 }).push().move(r.r(-.12, .12), .775, .418).rotX(-.5)
            .box(0, 0, 0, .06, .1, .001, 0).pop()
        }
        g.pop()
      }
    }
    if (F) {
      g.push().move(F, 1.5, 0)
      g.set(STEEL, [.7, .68, .62], N).slab(-.44, -.58, 0, .44, .58, .03, .008)
      g.set(PAPER, [1, .95, .8], { rust: 0, grow: 0, ex: 99 }).slab(-.4, -.54, .028, .4, .54, .032, 0)
      text(g, 'WEEKDAYS', 0, .46, .0325, .07, [1, .95, .8], { ink: 1, pad: 0 })
      const w = r.i(5, 14)
      for (let q = 0; q < 4; q++) {
        for (let i = 0; i < 17; i++) {
          const t = 300 + (q * 17 + i) * w + q * 40
          text(g, String(t / 60 | 0).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), -.29 + q * .195,
            .36 - i * .052, .0325, .032, [1, .95, .8], { ink: 1, pad: 0 })
        }
      }
      g.pop()
    }
    g.pop()
  })
  if (A) {
    g.hit(A, 1.52, T + .02, 2.9, 1.1, .04)
    c.use('look', [A, 1.5, T + .1], { what: 'linemap', label: 'Line map' })
  }
  if (B) {
    g.hit(B, .95, T + .2, 1.76, 1.9, .42)
    c.use('look', [B, 1.3, T + .45], { what: 'tickets', label: 'Ticket machines' })
  }
  if (F) g.hit(F, 1.5, T + .02, .9, 1.2, .04)
}
