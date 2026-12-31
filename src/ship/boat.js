// The small ship in the dock: plates over a dark hull, a cockpit in the nose, a black belly, wings with a real section
// and three engines. Its own dice (stream 256), so a phone can leave details out.
import { made } from './made.js'
import { M, V } from './geo.js'
import { cable } from './props.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, CERAMIC, RUBBER, TREAD } = M
const SHINE = { rust: .15, grow: .06 }
const O = { rust: .5, grow: .12 }
const DARK = [.45, .45, .45]
const TAU = Math.PI * 2
const B = 7.8
const PROF = [[0, 1.3], [.3, 1.5], [1, 1.72], [2, 1.88], [3, 1.96], [4.5, 2], [9, 2], [10, 1.95], [11, 1.84], [12,
  1.66], [13, 1.4], [13.8, 1.13], [14.5, .83], [15, .55], [15.35, .32], [15.55, .12], [15.6, 0]]

const R = q => {
  let i = 1
  while (i < PROF.length - 1 && PROF[i][0] < q) i++
  const [a, b] = [PROF[i - 1], PROF[i]]
  return b[1] + (a[1] - b[1]) * (b[0] - q) / (b[0] - a[0])
}

const BAYS = [.12, 1.1, 2.2, 2.6, 4.3, 6, 7.7, 9.3, 10.7, 11.1, 12.15, 13.55]
const foil = t => 5 * (.2969 * Math.sqrt(t) - .126 * t - .3516 * t * t + .2843 * t ** 3 - .1015 * t ** 4)
export function boat(...a) {
  return made('iron', boat_, a)
}

// state: whole, or stripped to the frames amidships. x runs from the engines (-7.8) to the nose (7.8)
function boat_(k, col, name, state, stripe) {
  const { c, g } = k
  const r = diceFor('boat', k.room.seed)
  const was = g.rng
  const y = 3.9
  const whole = state === 'whole'
  const paint = { rust: r.r(.15, .5), grow: .1, ex: 4 }
  const at = (q, a, o = 0) => [q - B, y + Math.cos(a) * (R(q) + o), Math.sin(a) * (R(q) + o)]
  const patch = (q0, q1, a0, a1, o, nu = 2, nv = 4) =>
    g.sheet(nu, nv, (u, v) => at(q0 + (q1 - q0) * u, a1 + (a0 - a1) * v, o), 1.5)
  const ring = (q, o, w) => g.tube(Array.from({ length: 41 }, (_, i) => at(q, i / 40 * TAU, o)), w, 6)
  const shell = (a, b) => {
    const P = PROF.filter(p => p[0] > a && p[0] < b)
    g.push().move(-B, y, 0).rotZ(-Math.PI / 2)
    g.lathe(0, 0, 0, [[0, a], [R(a), a], ...P.map(p => [p[1], p[0]]), [R(b), b], [0, b]], 48)
    g.pop()
  }
  g.rng = r
  g.solid = false
  g.set(CERAMIC, [.07, .07, .075], { rust: .3, grow: .05, ex: 4 })
  if (whole) {
    shell(0, 13.7)
  } else {
    shell(0, 2.62)
    shell(10.68, 13.7)
  }
  // plates, each a little different from the next, black tiles underneath
  for (let i = 0; i < BAYS.length - 1; i++) {
    const a = BAYS[i] + .012
    const b = BAYS[i + 1] - .012
    const band = b - a < .5
    const front = i === BAYS.length - 2
    if (!whole && a > 2.6 && b < 10.7) continue
    const n = band ? 8 : 12
    const off = band ? 0 : (i % 2) * .5
    for (let j = 0; j < n; j++) {
      const w = TAU / n
      const a0 = (j + off) * w + .007
      const a1 = (j + 1 + off) * w - .007
      const mid = ((a0 + a1) / 2 + Math.PI) % TAU - Math.PI
      const belly = Math.abs(mid) > 2.1
      if (front && Math.abs(mid) < 1.4) continue
      const s = r.r(.86, 1.06)
      const odd = !band && !belly && r.chance(.06)
      g.set(CERAMIC, (band ? stripe : belly ? [.17, .17, .18] : odd ? [.8, .78, .72] : col).map(v => v * s), paint)
      patch(a, b, a0, a1, i ? .014 : .024, i ? band ? 1 : 3 : 8, band ? 8 : 5)
      if (!g.low && !band && !belly && r.chance(.22)) {
        const q = a + r.r(.25, .6) * (b - a)
        const m = (a0 + a1) / 2
        g.set(CERAMIC, [.1, .1, .1], paint)
        patch(q - .17, q + .17, m - .1, m + .1, .017, 1, 2)
        g.set(CERAMIC, col.map(v => v * .8), paint)
        patch(q - .155, q + .155, m - .092, m + .092, .021, 1, 2)
      }
    }
  }
  // the nose: a frame with seven panes, then the heat shield
  const N = 7
  const A = 1.36
  const q0 = 12.3
  const q1 = 13.42
  g.set(CERAMIC, [.16, .16, .16], paint)
  patch(12.16, 13.55, -1.45, 1.45, .012, 4, 16)
  g.set(CERAMIC, [.03, .042, .05], { rust: 0, grow: 0 })
  for (let i = 0; i < N; i++) {
    const w = 2 * A / N
    patch(q0, q1, -A + i * w + .02, -A + (i + 1) * w - .02, .02, 3, 3)
  }
  g.set(CERAMIC, [.62, .6, .55], paint)
  for (let i = 0; i <= N; i++) {
    const a = -A + i * 2 * A / N
    g.tube([at(q0, a, .02), at((q0 + q1) / 2, a, .026), at(q1, a, .02)], .026, 6)
  }
  for (const q of [q0, q1]) {
    g.tube(Array.from({ length: 21 }, (_, i) => at(q, -A + i / 20 * 2 * A, .02)), .026, 6)
  }
  g.push().move(-B, y, 0).rotZ(-Math.PI / 2)
  g.set(CERAMIC, [.15, .145, .14], { rust: .1, grow: .05, ex: 4 }).lathe(0, 0, 0, [[R(13.56) + .012, 13.56],
    ...PROF.filter(p => p[0] > 13.6).map(p => [p[1] ? p[1] + .012 : 0, p[0]])], 40)
  g.pop()
  g.set(CERAMIC, [.02, .02, .02], { rust: 0, grow: 0 })
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const p = at(11.4 + i * .24, s * 1.75, .01)
      const d = V.norm([0, p[1] - y, p[2]])
      g.cyl(p, V.add(p, d.map(v => v * .014)), .07, .07, 12)
    }
  }
  if (!whole) {
    g.set(STEEL, [1, .98, .9], O)
    for (let q = 3; q < 10.5; q += .92) ring(q, -.1, .05)
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10
      g.cyl(at(2.6, a, -.1), at(4.5, a, -.1), .035, .035, 6).cyl(at(4.5, a, -.1), at(9, a, -.1), .035, .035, 6).cyl(
        at(9, a, -.1),
        at(10.7, a, -.1),
        .035,
        .035,
        6
      )
    }
    g.set(TREAD, [.8, .8, .8], O).slab(2.6 - B, y - .9, -1.5, 10.7 - B, y - .82, 1.5, .02)
    for (let i = 0; i < 7; i++) {
      cable(c, [r.r(-5, 2), y + 1.7, r.r(-.8, .8)], [r.r(-5, 2), y - .8, r.r(-1.2, 1.2)], r.r(-.3, .4), r.r(.015, .04),
        r.pick([[1, 1, 1], [5, 1, .7], [1, 2, 4]]))
    }
    for (let i = 0; i < 3; i++) {
      const x = -4.6 + i * 2
      const h = r.r(.5, 1)
      g.set(PANEL, r.pick([[.42, .58, .66], [.9, .42, .14], [.95, .78, .25]]), O).slab(x, y - .82, -.6, x + 1.2,
        y - .82 + h, .5, .05)
      g.set(STEEL, DARK, O).tube([[x + .3, y - .84 + h, 0], [x + .3, y - .7 + h, 0], [x + .9, y - .7 + h, 0], [x + .9,
        y - .84 + h, 0]], .03, 6)
    }
    // plates taken off, leaning in a row against a rail
    g.set(CERAMIC, col, paint)
    for (let i = 0; i < 4; i++) {
      g.push().move(-4 + i * 1.9, 0, 3.1).rotX(-.28)
      g.sheet(2, 6, (u, v) => [-.8 + u * 1.6, v * 1.7, .16 * Math.sin(v * Math.PI)], 1.5).sheet(2, 6,
        (u, v) => [.8 - u * 1.6, v * 1.7, .16 * Math.sin(v * Math.PI) - .012], 1.5)
      g.pop()
    }
    g.set(PANEL, [.95, .72, .16], O).cyl([-5, 1.2, 2.72], [2.7, 1.2, 2.72], .03, .03, 10)
    for (const x of [-4.95, -1.15, 2.65]) {
      g.cyl([x, 1.2, 2.72], [x, .02, 2.95], .025, .025, 8).cyl([x, 1.2, 2.72], [x, .02, 2.3], .025, .025, 8).cyl([x, .3,
        2.9], [x, .3, 2.4], .016, .016, 6)
    }
  }
  // wings and fin
  const wing = (sg, lead, chord, s0, s1, th, up) => {
    const n = g.low ? 6 : 10
    const L = s => lead[0] + (lead[1] - lead[0]) * s
    const C = s => chord[0] + (chord[1] - chord[0]) * s
    const P = (s, t, f,
      o = 0) => [L(s) - C(s) * t, up * s + f * ((th * (1 - s * .55)) * foil(t) + o), sg * (s0 + (s1 - s0) * s)]
    for (const f of [1, -1]) {
      for (const [a, b, t] of [[0, .84, col], [.84, 1, stripe]]) {
        g.set(CERAMIC, f < 0 && sg && up < .5 && t === col ? [.13, .13, .14] : t, paint)
        g.sheet(f * sg > 0 ? 4 : 4, n, (u, v) => P(a + (b - a) * (f * sg > 0 ? 1 - u : u), v * v, f), 2)
      }
    }
    g.set(CERAMIC, stripe, paint)
    g.tube([P(1, .01, 0), P(1, .3, 0), P(1, .7, 0), P(1, .99, 0)], th * .24, 8)
    g.set(CERAMIC, [.04, .04, .04], { rust: 0, grow: 0 })
    for (const f of [1, -1]) {
      g.tube([P(.08, .76, f, .001), P(.9, .76, f, .001)], .01, 4)
      for (const s of [.08, .5, .9]) g.tube([P(s, .76, f, .001), P(s, .97, f, .003)], .008, 4)
    }
  }
  for (const s of [-1, 1]) {
    g.push().move(0, y - .8, 0)
    wing(s, [-1.5, -4.1], [4.2, 1.7], 1.5, 5.7, .4, .22)
    g.set(CERAMIC, s > 0 ? [.05, .5, .16] : [.7, .06, .04], { rust: 0, grow: 0 }).blob(-4.3, .24, s * 5.78, .1, .06,
      .06, 12, 0)
    g.pop()
  }
  g.push().move(0, y, 0).rotX(-Math.PI / 2)
  wing(1, [-3.9, -6.5], [3.3, 1.4], 1.7, 4.4, .34, 0)
  g.pop()
  // engines: three bells with cooling rings, and two small pods above
  g.set(STEEL, [.4, .39, .37], O)
  ring(.06, .02, .06)
  for (const [a, b] of whole ? [[.4, -.85], [.4, .85], [-.65, 0]] : [[.4, -.85], [-.65, 0]]) {
    g.push().move(-7.7, y + a, b).rotZ(-Math.PI / 2)
    g.set(STEEL, [.5, .48, .46], O).lathe(0, -1.5, 0, [[.62, 0], [.56, .02], [.44, .5], [.34, 1], [.3, 1.5], [.36, 1.5],
      [.4, 1], [.5, .5], [.66, 0], [.62, 0]], 28)
    for (const [h, w] of [[.12, .64], [.4, .53], [.7, .465], [1, .41]]) {
      g.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * TAU) * w, h - 1.5, Math.sin(i / 24 * TAU) * w]),
        .02, 5)
    }
    g.set(STEEL, [.9, .5, .28], SHINE).tube([[.42, -.2, 0], [.6, -.45, .1], [.52, -.9, .14], [.45, -1, .1]], .035, 7)
    g.pop()
  }
  for (const s of [-1, 1]) {
    const p = at(1.9, s * .72, .05)
    g.set(CERAMIC, col, paint).blob(p[0], p[1], p[2], 1.5, .42, .42, 20, 0)
    g.set(STEEL, DARK, O).cyl([p[0] - 1.7, p[1], p[2]], [p[0] - 1.35, p[1], p[2]], .2, .1, 16)
  }
  // legs: a polished strut in a sleeve, a scissor link, a broad foot, and the flaps of the bay they fold into
  for (const [x, z] of [[4.2, 0], [-3.6, -1.7], [-3.6, 1.7]]) {
    const top = [x, y - 1.2, z * .7]
    const p = t => [x, .12 + (top[1] - .12) * t, z + (top[2] - z) * t]
    const b = y - Math.sqrt(R(x + B) ** 2 - top[2] ** 2)
    g.set(STEEL, [1.2, 1.2, 1.2], SHINE).cyl(p(0), p(.5), .075, .075, 14)
    g.set(CERAMIC, [.75, .74, .7], paint).cyl(p(.42), p(1), .13, .14, 16)
    g.set(STEEL, DARK, O).cyl(p(.4), p(.44), .15, .15, 16).tube([p(.12), [x - .34, p(.28)[1], p(.28)[2]], p(.44)], .035,
      7).tube([p(.55), [x + 1, b + .12, top[2]]], .05, 8)
    g.set(STEEL, [.62, .6, .56], O).lathe(x, 0, z, [[.44, 0], [.44, .035], [.3, .07], [.14, .16], [0, .17]], 24)
    for (let i = 0; i < 8; i++) {
      g.cyl([x + Math.cos(i * TAU / 8) * .36, .04, z + Math.sin(i * TAU / 8) * .36], [x + Math.cos(i * TAU / 8) * .36,
        .07, z + Math.sin(i * TAU / 8) * .36], .025, .025, 6)
    }
    g.set(CERAMIC, [.13, .13, .14], paint)
    for (const s of [-1, 1]) {
      g.push().move(x + .1, b + .06, top[2] + s * .34).rotX(s * -.2)
      g.slab(-.6, -.62, -.015, .6, 0, .015, .01)
      g.pop()
    }
  }
  // without its plates one sees what the hind legs hang from: a riveted box in green primer under the deck, tied to the
  // frames
  if (!whole) {
    for (const s of [-1, 1]) {
      const x = -3.5
      const z = s * 1.19
      const b = y - 1.55
      const t = y - .9
      g.set(CERAMIC, [.34, .4, .17], paint).slab(x - .64, b, z - .38, x + .64, t, z + .38, .012)
      g.set(CERAMIC, [.28, .33, .14], paint)
      for (const u of [-.42, 0, .42]) {
        for (const f of [-1, 1]) {
          g.slab(x + u - .025, b + .02, z + f * .395 - .02, x + u + .025, t, z + f * .395 + .02, 0)
        }
      }
      for (const f of [-1, 1]) {
        g.slab(x - .68, b, z + f * .39 - .03, x + .68, b + .05, z + f * .39 + .03, 0)
      }
      if (!g.low) {
        g.set(STEEL, [1, .98, .9], O)
        for (let i = 0; i < 9; i++) {
          for (const f of [-1, 1]) {
            g.cyl([x - .56 + i * .14, b + .025, z + f * .42], [x - .56 + i * .14, b + .025, z + f * .428], .009, .007,
              6)
          }
        }
      }
      g.set(CERAMIC, [.34, .4, .17], paint).slab(x - .06, t - .16, Math.min(0, z), x + .06, t - .04, Math.max(0, z),
        .004)
      for (const u of [-.55, .55]) {
        g.tube([[x + u, b + .1, z + s * .38], [x + u, b + .32, s * 1.68]], .03, 6)
      }
    }
  }
  if (whole) { // the door, the name, the ladder
    const x = 1.4 + B
    const d = -Math.PI / 2
    g.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: .05 })
    patch(x - .54, x + .54, d - .5, d + .5, .018, 2, 8)
    g.set(CERAMIC, stripe, paint)
    patch(x - .5, x + .5, d - .475, d + .475, .034, 2, 8)
    g.set(STEEL, [.62, .6, .56], O).tube([
      ...Array.from({ length: 9 }, (_, i) => at(x - .53, d - .49 + i / 8 * .98, .025)),
      ...Array.from({ length: 9 }, (_, i) => at(x + .53, d + .49 - i / 8 * .98, .025)),
      at(x - .53, d - .49, .025)
    ], .022, 6)
    {
      const p = at(x, d + .2, .02)
      const n = V.norm([0, p[1] - y, p[2]])
      const e = o => V.add(p, n.map(v => v * o))
      g.set(STEEL, [.8, .78, .74], O).cyl(e(0), e(.045), .16, .15, 20)
      g.set(CERAMIC, [.03, .042, .05], { rust: 0, grow: 0 }).cyl(e(.04), e(.05), .115, .115, 20)
    }
    g.set(STEEL, [.9, .88, .84], SHINE).tube([at(x + .34, d - .1, .03), at(x + .34, d - .1, .09),
      at(x + .34, d + .05, .09), at(x + .34, d + .05, .03)], .014, 6)
    for (const a of [-.3, .3]) {
      g.cyl(at(x - .54, d + a - .05, .045), at(x - .54, d + a + .05, .045), .03, .03, 10)
    }
    const ink = (col[0] + col[1] + col[2]) / 3 > .5 ? 1 : 0
    for (const s of [-1, 1]) {
      g.push().move(-.95, y + .45, 0)
      if (s < 0) g.rotY(Math.PI)
      const from = g.n
      const o = g.pt([0, -.45, 0])
      const f = V.sub(g.pt([0, -.45, 1]), o)
      text(g, name, 0, 0, 0, .54, col.map(v => v * .47), { ink, pad: .12 })
      for (let i = from; i < g.n; i++) {
        const h = g.pos[i * 3 + 1] - o[1]
        const z = Math.sqrt(2.045 ** 2 - h * h)
        g.pos[i * 3] += f[0] * z
        g.pos[i * 3 + 2] += f[2] * z
      }
      g.pop()
    }
    const foot = -3.35
    const head = -1.86
    const h = y - .92
    g.set(STEEL, [.9, .9, .88], O)
    for (const u of [1, 1.8]) {
      g.tube([[u, .03, foot], [u, h, head - .12], [u, h + .1, head - .04], [u, h + .1, head + .12]], .028, 8)
      g.set(RUBBER, [.12, .12, .12], { rust: 0, grow: .1 }).slab(u - .05, 0, foot - .07, u + .05, .05, foot + .07, .01)
      g.set(STEEL, [.9, .9, .88], O)
    }
    for (let i = 1; i < 11; i++) {
      const t = i / 10.4
      g.cyl([1, h * t, foot + (head - .12 - foot) * t], [1.8, h * t, foot + (head - .12 - foot) * t], .02, .02, 7,
        false)
    }
    g.push().move(-5.6, 0, 3)
    g.set(PANEL, [.95, .72, .16], O).slab(-.5, .16, -.32, .5, .78, .32, .04)
    g.set(RUBBER, [.12, .12, .12], { rust: 0, grow: .1 })
    for (const u of [-.36, .36]) {
      for (const v of [-.3, .3]) g.cyl([u, .11, v - .04], [u, .11, v + .04], .11, .11, 16)
    }
    g.set(STEEL, DARK, O).slab(-.4, .79, -.22, .1, .82, .22, .005).tube([[.5, .5, -.2], [.8, .85, -.2], [.8, .85, .2], [
      .5,
      .5,
      .2
    ]], .018, 7)
    g.set(CERAMIC, [.85, .84, .8], O).cyl([.3, .77, 0], [.3, .8, 0], .08, .08, 18)
    g.pop()
    g.set(RUBBER, [.3, .3, .3], { rust: 0, grow: .1 }).tube([[-5.8, .5, 2.7], [-5.8, .4, 2.35], [-5.75, .06, 2], [-5.5,
      .05, 1.2], [-5.2, .3, .7], [-5.1, 1.4, .45], [-5.1, y - 1.88, .4]], .045, 9)
    g.set(STEEL, DARK, O).cyl([-5.1, y - 2.02, .4], [-5.1, y - 1.8, .4], .09, .09, 14)
  }
  g.solid = true
  g.rng = was
  for (const [x, z] of [[4.2, 0], [-3.6, -1.7], [-3.6, 1.7]]) g.hit(x, 1, z, .5, 2, .5)
  g.hit(0, y, 0, 15, 3.9, 3.6)
  if (whole) g.hit(-5.6, .45, 3, 1, .9, .7)
}
