// Things for the body: weights and running machines for the gym, and what hangs and lies in the freezers.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { cushion } from './cushion.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, PAPER } = M
const IRON = [.13, .13, .14]
const TAU = Math.PI * 2
const HOUSE = { rust: .3, grow: .1, ex: 4 }

// a cast plate, raised at the rim and the hub
const disc = (g, R, w, seg = 28) => {
  const a = R * .74
  const b = R * .3
  const t = w / 2
  g.lathe(0, 0, 0, [[.02, -t * .8], [b * .85, -t * .8], [b, -t * .4], [a, -t * .4], [a + .014, -t], [R - .004, -t], [R,
    -t + .005], [R, t - .005], [R - .004, t], [a + .014, t], [a, t * .4], [b, t * .4], [b * .85, t * .8], [.02,
    t * .8]], seg)
}

// bench, bar on its stand, and a rack of dumbbells of which somebody left one out
export function weights(c) {
  const { g, r } = c
  const y = 1.07
  const x = -.55
  g.set(CERAMIC, [.5, .1, .08], { rust: 0, grow: .1, ex: 4 }).push().move(0, .4, .7)
  cushion(g, r, 1.2, .1, .3, { sag: .015, crown: .012, nu: 18, nv: 9, split: .6, piping: [.12, .1, .1] })
  g.pop()
  g.hit(0, .5, .7, 1.3, 1, 1.5)
  g.solid = false
  g.set(CERAMIC, [.2, .2, .22], HOUSE).slab(-.56, .345, .61, .56, .395, .79, .008)
  for (const u of [-.42, .46]) {
    g.slab(u - .03, .03, .67, u + .03, .35, .73, .006).slab(u - .035, 0, .48, u + .035, .035, .92, .008)
  }
  g.slab(-.42, .1, .68, .46, .15, .72, .006)
  for (const z of [.35, 1.05]) {
    g.set(CERAMIC, [.2, .2, .22], HOUSE).slab(x - .03, 0, z - .03, x + .03, y - .02, z + .03, .006).slab(x - .3, 0,
      z - .035, x + .2, .035, z + .035, .008)
    g.set(STEEL, [.9, .9, .88], { rust: .3 }).tube([[x - .02, y - .06, z], [x + .01, y - .032, z], [x + .06, y - .03,
      z], [x + .075, y + .045, z]], .012, 7)
    for (let i = 0; i < 5; i++) {
      g.set(RUBBER, [.1, .1, .1], { rust: 0, grow: 0 }).slab(x + .029, .5 + i * .09, z - .008, x + .0315,
        .516 + i * .09, z + .008, 0)
    }
  }
  g.set(CERAMIC, [.2, .2, .22], HOUSE).slab(x - .02, .3, .36, x + .02, .34, 1.04, .006)
  g.set(STEEL, [1.6, 1.6, 1.6], { rust: .3 }).cyl([x, y, -.2], [x, y, 1.6], .014, .014, 12)
  for (const s of [-1, 1]) {
    const at = q => .7 + s * q
    g.cyl([x, y, at(.5)], [x, y, at(.9)], .024, .024, 14).cyl([x, y, at(.49)], [x, y, at(.51)], .036, .036, 14)
    let q = .535
    for (const [R, w, t] of [[.215, .05, IRON], [.215, .05, r.pick([IRON, [.42, .07, .05], [.08, .16, .36]])], [.13,
      .032, IRON]])
    {
      g.push().move(x, y, at(q + w / 2)).rotX(Math.PI / 2)
      g.set(CERAMIC, t, HOUSE)
      disc(g, R, w)
      g.pop()
      q += w + .002
    }
    g.set(STEEL, [1.1, 1.1, 1.1], { rust: .3 }).cyl([x, y, at(q + .004)], [x, y, at(q + .03)], .036, .036, 14).cyl([x,
      y + .03, at(q + .017)], [x, y + .062, at(q + .017)], .007, .007, 6)
  }
  const bell = (R, t) => {
    g.set(STEEL, [1.3, 1.3, 1.3], { rust: .25 }).cyl([0, 0, -.07], [0, 0, .07], .015, .015, 10)
    for (const s of [-1, 1]) {
      g.set(CERAMIC, IRON, HOUSE).cyl([0, 0, s * .062], [0, 0, s * (.075 + R)], R, R, 6).cyl([0, 0, s * (.075 + R)], [0,
        0, s * (.081 + R)], R * .9, R * .82, 6)
      g.set(CERAMIC, t, { rust: 0, grow: 0, ex: 4 }).cyl([0, 0, s * (.081 + R)], [0, 0, s * (.083 + R)], R * .5, R * .5,
        14)
    }
  }
  g.set(CERAMIC, [.2, .2, .22], HOUSE)
  for (const u of [.82, 1.6]) {
    g.slab(u - .02, 0, .08, u + .02, .78, .13, .006).slab(u - .025, 0, .06, u + .025, .035, .52, .008)
  }
  for (const [h, z] of [[.3, .32], [.66, .22]]) {
    for (const q of [-.09, .09]) {
      g.slab(.82, h - .03 - q * .2, z + q - .018, 1.6, h - .006 - q * .2, z + q + .018, .004)
    }
    for (const u of [.82, 1.6]) g.slab(u - .015, h - .06, .1, u + .015, h - .02, z + .1, .004)
  }
  const gone = r.i(0, 7)
  for (let i = 0; i < 8; i++) {
    const top = i > 3
    const R = .036 + (i % 4) * .006 + (top ? 0 : .012)
    const t = [[.7, .55, .12], [.12, .3, .5], [.5, .1, .07], [.7, .68, .6]][i % 4]
    g.push()
    if (i === gone) {
      g.move(1.15 + r.r(-.2, .2), R * .87, .85).rotY(r.r(.4, 1.4))
    } else {
      g.move(.93 + (i % 4) * .185, (top ? .66 : .3) + R * .8, top ? .22 : .32)
    }
    bell(R, t)
    g.pop()
  }
  g.solid = true
  g.hit(1.21, .4, .28, .84, .8, .44)
}

// What it shows whoever is running: time and metres, and a lap of dots. In a frame of its own, facing +z
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 4: 'fgbc', 7: 'abc' }

function readout(g, on) {
  const E = { rust: 0, grow: 0, ex: 2 }
  const dot = (t, x0, y0, x1, y1) =>
    g.set(on ? M.LAMP : CERAMIC, on ? t : [.075, .08, .08], on ? { rust: 0, grow: 0, ex: 1 } : E).slab(x0, y0, .0225,
      x1, y1, .024, 0)
  g.set(CERAMIC, [.8, .8, .76], { rust: .15, grow: .15, ex: 4 }).slab(-.29, -.13, -.03, .29, .15, .018, .022)
  g.set(CERAMIC, [.03, .032, .035], E).slab(-.26, -.1, .012, .26, .12, .0215, .004)
  for (const [word, x, y, t] of [['0714', -.235, .045, [.9, .5, .15]], ['0242', -.235, -.075, [.35, .9, .55]]]) {
    for (let i = 0; i < 4; i++) {
      const a = x + i * .042 + (i > 1 ? .012 : 0)
      const w = .026
      const h = .048
      const q = .005
      const P = { a: [0, h - q, w, h], g: [0, h / 2 - q / 2, w, h / 2 + q / 2], d: [0, 0, w, q], f: [0, h / 2, q, h],
        b: [w - q, h / 2, w, h], e: [0, 0, q, h / 2], c: [w - q, 0, w, h / 2] }
      for (const s of on ? SEG[word[i]] : 'abcdefg') {
        const [x0, y0, x1, y1] = P[s]
        dot(t, a + x0, y + y0, a + x1, y + y1)
      }
    }
  }
  for (let i = 0; i < 22; i++) {
    const b = i / 22 * Math.PI * 2
    const x = .11 + Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** .6 * .115
    const y = .01 + Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** .8 * .075
    if (on && i > 9) {
      g.set(CERAMIC, [.075, .08, .08], E).slab(x - .005, y - .005, .0225, x + .005, y + .005, .024, 0)
    } else {
      dot([.35, .9, .55], x - .005, y - .005, x + .005, y + .005)
    }
  }
}

// the console on the wall side, the belt running out into the room
export function treadmill(c, x) {
  const { g, r } = c
  const pale = [.74, .73, .68]
  g.set(CERAMIC, [.2, .2, .22], HOUSE).slab(x - .36, .05, .4, x + .36, .14, 1.8, .012)
  g.solid = false
  g.set(CERAMIC, pale, HOUSE).slab(x - .39, .04, .08, x + .39, .27, .5, .06).slab(x - .34, .2, .3, x + .34, .235, .56,
    .015)
  g.set(CERAMIC, [.05, .05, .05], HOUSE)
  for (let i = 0; i < 6; i++) {
    g.slab(x - .2, .272, .18 + i * .035, x + .2, .2735, .192 + i * .035, 0)
  }
  g.set(RUBBER, [.55, .55, .55], { rust: 0, grow: .1 }).slab(x - .25, .14, .5, x + .25, .153, 1.72, .002).cyl([x - .25,
    .105, 1.74], [x + .25, .105, 1.74], .048, .048, 16)
  g.set(CERAMIC, [.75, .75, .7], HOUSE).slab(x - .02, .1535, 1.0, x + .02, .1545, 1.5, 0)
  for (const s of [-1, 1]) {
    const a = x + s * .315
    g.set(CERAMIC, pale, HOUSE).slab(a - .055, .12, .5, a + .055, .172, 1.78, .012)
    g.set(RUBBER, [.35, .35, .35], { rust: 0, grow: .1 })
    for (const q of [-.026, 0, .026]) {
      g.slab(a + q - .008, .172, .56, a + q + .008, .176, 1.7, .001)
    }
    g.set(RUBBER, [.3, .3, .3], { rust: 0 }).cyl([a, 0, 1.68], [a, .06, 1.68], .035, .03, 12).cyl([a, 0, .2], [a, .06,
      .2], .035, .03, 12)
    g.set(STEEL, [1.1, 1.1, 1.1], { rust: .3 }).tube(
      curve([[x + s * .34, .2, .3], [x + s * .34, .75, .22], [x + s * .33, 1.12, .2], [x + s * .3, 1.17, .24]], 12),
      .024,
      10
    )
    g.tube(curve([[x + s * .335, .98, .2], [x + s * .335, 1, .4], [x + s * .335, .97, .82]], 8), .018, 8)
    g.set(RUBBER, [.3, .3, .3], { rust: 0, grow: .1 }).cyl([x + s * .335, 1, .5], [x + s * .335, .968, .83], .026, .026,
      12)
  }
  g.set(CERAMIC, pale, HOUSE).slab(x - .33, 1.05, .14, x + .33, 1.1, .34, .015)
  g.set(CERAMIC, [.6, .06, .04], { rust: 0, grow: 0, ex: 4 }).cyl([x, 1.1, .29], [x, 1.115, .29], .022, .02, 14).tube([[
    x,
    1.112,
    .29
  ], [x + .05, .98, .36], [x + .09, .8, .33], [x + .1, .72, .3]], .003, 4)
  const on = r.chance(.35)
  g.push().move(x, 1.24, .2).rotX(-.3)
  readout(g, on)
  g.pop()
  if (on) c.lamp([x, 1.25, .4], [.12, .3, .16], 1, 2)
  g.solid = true
  g.hit(x, .1, .95, .8, .2, 1.7)
  g.hit(x, .6, .2, .7, 1.2, .14)
}

// A side of meat on its hook at the origin, 1.35 m long, sewn into muslin and tied; without the cloth where the cold
// has gone
const SIDE = [[0, .012, .012], [.03, .045, .035], [.09, .075, .055], [.22, .19, .13], [.33, .195, .14], [.46, .135,
  .11], [.6, .17, .135], [.76, .185, .14], [.88, .13, .105], [.95, .085, .07], [.985, .05, .04], [1, .004, .004]]

export function carcass(g, r, tint, cloth, O) {
  // cut down the middle, so one side is flat
  const L = r.r(1.2, 1.42)
  const ph = r.r(0, 6)
  const bend = r.r(-.05, .05)
  const fat = r.r(.88, 1.1)
  const at = (u, v, o = 0) => {
    let i = 1
    while (i < SIDE.length - 1 && SIDE[i][0] < v) i++
    const [a, b] = [SIDE[i - 1], SIDE[i]]
    const q = (v - a[0]) / (b[0] - a[0])
    const e = q * q * (3 - 2 * q)
    const t = u * TAU
    const tie = cloth
      ? Math.exp(-(((v - .1) / .02) ** 2)) + .6 * Math.exp(-(((v - .46) / .018) ** 2)) +
        Math.exp(-(((v - .93) / .018) ** 2))
      : 0
    const fold = cloth
      ? .007 * Math.cos(t * 9 + v * 7 + ph) *
        (Math.exp(-(((v - .1) / .09) ** 2)) + Math.exp(-(((v - .93) / .09) ** 2)) + .35)
      : .006 * Math.sin(t * 3 + v * 21 + ph)
    const R = (a[1] + (b[1] - a[1]) * e) * fat * (1 - .1 * tie) + fold + o
    const Z = (a[2] + (b[2] - a[2]) * e) * fat * (1 - .1 * tie) + fold + o
    return [Math.cos(t) * R + bend * Math.sin(v * 3.1), -v * L, Math.sin(t) * Z * (Math.sin(t) < 0 ? .62 : 1)]
  }
  const from = g.n
  g.set(cloth ? FABRIC : M.FLESH, tint, O).sheet(cloth ? 30 : 20, 30, (u, v) => at(u, v), 3.2)
  if (cloth) {
    g.weave(from, 2.2)
    g.set(FABRIC, [.55, .4, .24], O)
    for (const v of [.1, .46, .93]) {
      g.tube(Array.from({ length: 17 }, (_, i) => at(i / 16, v, .004)), .005, 5)
    }
  }
}

export function frozen(...a) {
  return made('card', frozen_, a)
}

function frozen_(g, r, x, y, w, h, cold) { // one thing on a freezer shelf, between z .1 and .48
  const O = { rust: cold ? .02 : .5, grow: cold ? 0 : .15, ex: 4 }
  const kind = r.weighted({ carton: 5, tub: 2.4, parcel: 2.4, bag: 2 })
  const was = g.solid
  let top = h
  g.solid = false
  if (kind === 'tub') {
    const R = Math.min(w, .15)
    const H = top = Math.min(h, .3)
    const t = r.pick([[.86, .86, .82], [.3, .45, .6], [.75, .68, .45]])
    g.set(CERAMIC, t, O).lathe(x, y, .28, [[0, 0], [R * .84, 0], [R * .86, .01], [R * .96, H - .04], [0, H - .04]], 22)
    g.set(CERAMIC, r.pick([[.6, .12, .09], [.14, .28, .5], [.8, .8, .76]]), O).lathe(x, y + H - .045, .28, [[R * .97,
      0], [R * 1.03, 0], [R * 1.03, .03], [R * .98, .038], [R * .9, .03], [0, .03]], 22)
    g.set(PAPER, [1, .97, .88], { rust: 0, ex: r.i(0, 7) % 3 }).sheet(5, 1, (u, v) => {
      const a = 1.5708 + (.5 - u) * .9
      const q = R * .93
      return [x + Math.cos(a) * (q + .003), y + H * .28 + v * H * .38, .28 + Math.sin(a) * (q + .003)]
    })
  } else if (kind === 'bag') {
    const n = Math.max(1, Math.round(h / .13))
    const t = r.pick([[.3, .5, .3], [.75, .72, .62], [.62, .3, .2]])
    top = n * .085 + .015
    for (let i = 0; i < n; i++) {
      const yaw = r.r(-.14, .14)
      const ph = r.r(0, 6)
      const c = Math.cos(yaw)
      const s = Math.sin(yaw)
      const ox = x + r.r(-.012, .012)
      g.set(CERAMIC, t.map(v => v * r.r(.85, 1.1)), O).sheet(12, 10, (u, v) => {
        const X = 1 - 2 * u
        const Z = 2 * v - 1
        const e = Math.max(0, 1 - X ** 4) * Math.max(0, 1 - Z ** 4)
        const h = .1 * e ** .45 + .006 * Math.sin(X * 7 + ph) * Math.sin(Z * 8 + ph * 2) * e
        const a = X * w * (1 - .1 * Z * Z)
        const b = Z * .175
        return [ox + a * c - b * s, y + i * .085 + .004 + h, .28 + a * s + b * c]
      })
    }
  } else if (kind === 'parcel') {
    const H = top = Math.min(h, .22)
    const t = [.62, .5, .34]
    g.push().move(x, y, .28).rotY(r.r(-.1, .1))
    g.set(CERAMIC, t, O).slab(-w * .95, 0, -.16, w * .95, H, .16, .03)
    g.set(FABRIC, [.75, .65, .5], { rust: 0, grow: 0 })
    for (const u of [-.3, .3]) g.box(u * w, H / 2, 0, .006, H + .006, .326, 0)
    g.box(0, H / 2, 0, w * 1.9 + .006, H + .006, .006, 0)
    g.set(PAPER, [1, .97, .88], { rust: 0, ex: r.i(0, 7) % 3 }).slab(-w * .6, H * .3, .16, -w * .6 + .1, H * .3 + .07,
      .163, 0)
    g.pop()
  } else {
    const t = r.pick([[.56, .42, .27], [.6, .47, .31], [.74, .74, .7], [.35, .46, .55]])
    g.push().move(x, y, .28).rotY(r.r(-.05, .05))
    g.set(CERAMIC, t, O).slab(-w, 0, -.18, w, h, .18, .006)
    g.set(CERAMIC, [.72, .62, .42], O).slab(-.025, h - .001, -.181, .025, h + .0015, .181, 0).slab(-.025, h * .7, .18,
      .025, h, .1815, 0)
    g.set(CERAMIC, t.map(v => v * .55), O).slab(-w, h * .93, .18, -.03, h * .938, .1808, 0).slab(.03, h * .93, .18, w,
      h * .938, .1808, 0)
    g.set(PAPER, r.pick([[1, .97, .88], [1, .97, .88], [.9, .4, .3]]), { rust: 0, ex: r.i(0, 7) % 3 }).slab(-w * .72,
      h * .2, .18, -w * .72 + .11, h * .2 + .08, .1825, 0)
    g.pop()
  }
  g.solid = was
  return top // how high it came
}

// painted lines, worn where people ran most. a, b: half length and half width of the field
export function court(g, r, a, b) {
  const W = .025
  const line = (p, q) => {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .45))
    const L = Math.hypot(q[0] - p[0], q[1] - p[1])
    const ex = (q[0] - p[0]) / L
    const ez = (q[1] - p[1]) / L
    for (let i = 0; i < n; i++) {
      if (r.chance(.09)) continue
      const A = i / n * L + (r.chance(.12) ? .1 : 0)
      const B = (i + 1) / n * L
      const P = (k, s) => [p[0] + ex * k - ez * s, .004, p[1] + ez * k + ex * s]
      g.quad(P(A, -W), P(A, W), P(B, W), P(B, -W), [0, 1, 0])
    }
  }
  const was = g.solid
  g.solid = false
  g.set(CERAMIC, [.62, .6, .54], { rust: .3, grow: .12, ex: 4 })
  line([-a, -b], [a, -b])
  line([a, -b], [a, b])
  line([a, b], [-a, b])
  line([-a, b], [-a, -b])
  line([0, -b], [0, b])
  g.set(CERAMIC, [.6, .42, .07], { rust: .3, grow: .12, ex: 4 })
  const R = Math.min(b * .8, 1.8)
  const pt = i => [Math.cos(i * TAU / 28) * R, Math.sin(i * TAU / 28) * R]
  for (let i = 0; i < 28; i++) {
    if (r.chance(.93)) line(pt(i), pt(i + 1))
  }
  g.solid = was
}
