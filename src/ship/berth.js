// Where the crew slept: a welded bunk with a ladder and a rail, and the pegs by the door with coats, a shelf and the
// shoes underneath.
import { M, curve } from './geo.js'
import { PROPS, drape } from './props.js'
import { alone } from './modern.js'
import { bedding } from './bedding.js'
import { shoe } from './home.js'
import { suitcase } from './seats.js'
import { body } from './shops.js'

const { STEEL, CERAMIC, FABRIC, TIMBER, RUBBER, PAPER, LAMP } = M
const C = { rust: .3, grow: .12, ex: 4 }
const N = { rust: .3, grow: .03 }
const NO = { rust: 0, grow: .05 }
const TAU = Math.PI * 2
const CHROME = [1.45, 1.45, 1.42]
const ENAMEL = [[.62, .68, .62], [.74, .7, .58], [.46, .54, .58], [.58, .36, .28], [.8, .79, .73]]
const WOOL = [[.35, .3, .26], [.3, .36, .4], [.5, .25, .18], [.28, .34, .27]]
const COAT = [[.5, .3, .2], [.3, .38, .46], [.62, .5, .26], [.26, .29, .26], [.5, .2, .18], [.7, .66, .56]]

// What hangs on a hook, seen from the front. (0, 0) is the hook, the wall is behind it at -z
// hung by the loop in its collar, so the shoulders have slid down
export function coat(g, r, t, len) {
  const ph = r.r(0, 6)
  const lean = r.r(-.02, .02)
  const S = [[0, .035, .03], [.05, .07, .042], [.12, .125, .05], [.2, .158, .052], [.5, .172, .056], [1, .2, .062]]
  const at = (v, k) => {
    let i = 1
    while (i < S.length - 1 && S[i][0] < v) i++
    const a = S[i - 1]
    const b = S[i]
    const u = Math.min(1, (v - a[0]) / (b[0] - a[0]))
    return a[k] + (b[k] - a[k]) * u
  }
  const F = (u, v) => {
    const a = (.25 - u) * TAU
    const co = Math.cos(a)
    const si = Math.sin(a)
    const w = at(v, 1)
    const d = at(v, 2)
    const f = 1 + (.05 + .1 * v) * Math.sin(co * 9 + ph + v * 1.5) * Math.max(0, Math.abs(si))
    return [co * w + lean * v, -.02 - v * len + .012 * v * Math.sin(co * 7 + ph), .02 + si * d * f]
  }
  const n = g.n
  g.set(FABRIC, t, NO).sheet(40, 16, (u, v) => F(1 - u, v)).weave(n, 2.4, len * 3)
  for (const s of [-1, 1]) {
    const L = Math.min(len - .04, .6)
    g.tube(
      curve([[s * .07, -.1, .015], [s * .145, -.18, .024], [s * .188 + lean * .3, -.3, .035], [s * .196 + lean, -.46,
        .05], [s * .186 + lean, -.06 - L, .056]], 14),
      q => (.05 - q * .011) * Math.min(1, .2 + q * 5),
      10
    )
    g.set(FABRIC, t.map(v => v * .55), NO).cyl([s * .186 + lean, -.062 - L, .056], [s * .186 + lean, -.066 - L, .056],
      .03, .03, 10)
    g.set(FABRIC, t, NO)
  }
  // the collar
  {
    const m = g.n
    const dark = t.map(v => v * .75)
    g.set(FABRIC, dark, NO)
    g.sheet(16, 3, (u, v) => {
      const a = (.25 - (1 - u)) * TAU
      const R = .042 + v * .022
      return [Math.cos(a) * R * 1.15, .012 - v * .055 - .02 * Math.max(0, Math.sin(a)), .022 + Math.sin(a) * R * .95]
    }).weave(m, 1, .3)
  }
  g.set(FABRIC, t.map(v => v * .35), NO).tube([[0, .012, -.012], [0, .02, .02], [.004, -.03, .06], [.01, -.12, .075]],
    .0035, 5)
  g.tube(Array.from({ length: 9 }, (_, i) => {
    const v = .12 + i / 8 * .88
    const p = F(-.012, v)
    return [p[0], p[1], p[2] + .001]
  }), .0032, 5)
  g.set(CERAMIC, r.pick([[.12, .1, .08], [.6, .5, .3], [.75, .72, .62]]), { ...NO, ex: 2 })
  for (let i = 0; i < 5; i++) {
    const p = F(.012, .2 + i * .16)
    g.cyl([p[0], p[1], p[2] - .004], [p[0], p[1], p[2] + .004], .009, .009, 9)
  }
  g.set(FABRIC, t.map(v => v * .86), NO)
  for (const u of [-.07, .14]) {
    const a = F(u, .66)
    const b = F(u - .07, .66)
    g.quad([a[0], a[1] - .05, a[2] + .006], [b[0], b[1] - .05, b[2] + .006], [b[0], b[1], b[2] + .003], [a[0], a[1],
      a[2] + .003], null, [0, 0, .3, 0, .3, .15, 0, .15]).quad([b[0], b[1] - .05, b[2] + .006], [a[0], a[1] - .05,
        a[2] + .006], [a[0], a[1], a[2] + .003], [b[0], b[1], b[2] + .003], null, [0, 0, .3, 0, .3, .15, 0, .15])
  }
}

function scarf(g, r, t) { // thrown over the hook, one end longer than the other
  const A = r.r(.5, .7)
  const B = r.r(.35, .5)
  const ph = r.r(0, 6)
  const n = g.n
  const u2 = r.pick([[1.2, 1.1, .9], [.3, .3, .32]])
  const F = (u, v) => {
    const k = (v - .5) * 2
    const a = Math.abs(k)
    const side = Math.sign(k) || 1
    const w = .035 + .045 * Math.min(1, a * 3)
    const L = side > 0 ? A : B
    return [side * (.012 + .03 * a) + (.5 - u) * 2 * w, .02 - a * L,
      .03 + side * .012 + .014 * Math.sin(u * 9 + ph) * Math.min(1, a * 3)]
  }
  g.set(FABRIC, t, NO).sheet(10, 24, F)
  g.paint(n, (u, v) => {
    const a = Math.abs(v - .5) * 2
    return a > .72 && Math.floor(a * 40) % 3 === 0 ? u2 : t
  })
  g.weave(n, .6, 5)
}

function satchel(g, r) { // canvas, on its strap
  const t = r.pick([[.42, .4, .26], [.5, .36, .22], [.3, .36, .4]])
  const h = r.r(.5, .62)
  g.set(FABRIC, t.map(v => v * .7), NO)
  for (const s of [-1, 1]) {
    g.tube(curve([[0, .01, .03], [s * .03, -.03, .03], [s * .13, -h + .02, .05]], 10), .009, 6)
  }
  g.push().move(0, -h - .13, .065)
  g.set(FABRIC, t, NO)
  body(g, 0, -.13, 0, [[0, 0, 0, 0], [0, .15, .035, 0], [.03, .165, .05, .004], [.18, .155, .042, 0], [.26, .14, .02,
    0]], 26)
  g.set(FABRIC, t.map(v => v * 1.15), NO).sheet(12, 8, (u, v) => {
    const x = (.5 - u) * .31
    const e = (u - .5) * 2
    return [x, .135 - v * .17 - (1 - e ** 6) * .0,
      .012 + Math.sin(Math.min(1, v * 3) * 1.57) * .042 * (1 - e ** 8 * .5) + .006]
  })
  g.set(STEEL, [1.4, 1.1, .6], N)
  for (const x of [-.08, .08]) g.slab(x - .012, -.05, .055, x + .012, -.02, .064, .003)
  g.pop()
}

Object.assign(PROPS, alone({
  bunk(c) { // two beds in one frame, heads at -x
    const { g, r } = c
    const paint = r.pick(ENAMEL)
    const usable = r.chance(.75)
    const wool = r.pick(WOOL)
    const Z0 = .05
    const Z1 = 1
    const HI = 1.98
    g.solid = false
    const bend = (x, y, R) => {
      const P = [[x, 0, Z0]]
      for (let i = 0; i <= 5; i++) {
        const a = i / 5 * Math.PI / 2
        P.push([x, y - R + Math.sin(a) * R, Z0 + R - Math.cos(a) * R])
      }
      for (let i = 0; i <= 5; i++) {
        const a = i / 5 * Math.PI / 2
        P.push([x, y - R + Math.cos(a) * R, Z1 - R + Math.sin(a) * R])
      }
      P.push([x, 0, Z1])
      return P
    }
    for (const x of [-1.06, 1.06]) { // the ends, each one tube bent over the top
      g.set(CERAMIC, paint, C).tube(bend(x, HI, .13), .021, 10)
      for (const y of [.62, 1.72]) g.cyl([x, y, Z0], [x, y, Z1], .012, .012, 8, false)
      for (const z of [.29, .525, .76]) {
        for (const [a, b] of [[.31, .62], [1.41, 1.72]]) {
          g.cyl([x, a, z], [x, b, z], .008, .008, 6, false)
        }
      }
      g.set(RUBBER, [.4, .38, .36], NO)
      for (const z of [Z0, Z1]) g.cyl([x, 0, z], [x, .045, z], .03, .027, 10)
    }
    for (const [i, y] of [.35, 1.45].entries()) {
      g.set(CERAMIC, paint, C)
      for (const z of [Z0 + .005, Z1 - .005]) {
        g.slab(-1.05, y - .115, z - .012, 1.05, y - .045, z + .012, .008)
      }
      g.slab(-1.05, y - .1, Z0, -1.026, y - .05, Z1, .006).slab(1.026, y - .1, Z0, 1.05, y - .05, Z1, .006)
      // the sheet the mattress lies on
      g.set(CERAMIC, paint.map(v => v * .8), C).slab(-1.03, y - .062, Z0, 1.03, y - .052, Z1, 0)
      // straps, what the one below lay looking at
      if (i && !g.low) {
        g.set(STEEL, [.9, .9, .88], N)
        for (let k = 0; k < 9; k++) {
          const x = -.92 + k * .23
          const Y = y - .068
          g.quad([x, Y, Z0 + .02], [x + .04, Y, Z0 + .02], [x + .04, Y, Z1 - .02], [x, Y, Z1 - .02], [0, -1, 0])
        }
      }
      bedding(g, r, -1.01, 1.01, y - .05, .165, .085, .965, { state: usable ? undefined : r.pick(['bare', 'slept']),
        drop: i ? r.r(.06, .1) : r.r(.1, .22), colour: wool })
    }
    // so that nobody rolls out
    g.set(CERAMIC, paint, C).tube(
      curve([[-1.0, 1.4, Z1 + .012], [-1.0, 1.66, Z1 + .012], [-.9, 1.76, Z1 + .012], [-.2, 1.77, Z1 + .012], [.32,
        1.76, Z1 + .012], [.42, 1.66, Z1 + .012], [.42, 1.4, Z1 + .012]], 26),
      .014,
      8
    )
    for (const x of [-.52, -.05]) {
      g.cyl([x, 1.4, Z1 + .012], [x, 1.768, Z1 + .012], .009, .009, 7, false)
    }
    {
      const A = .6
      const B = .96
      for (const x of [A, B]) {
        g.tube(
          curve([[x, .02, 1.16], [x, .8, 1.1], [x, 1.5, 1.045], [x, 1.86, 1.04], [x, 1.93, 1.0], [x, 1.9, .955]], 16),
          .014,
          8
        )
      }
      g.set(STEEL, CHROME, N)
      for (const y of [.3, .6, .9, 1.2]) {
        const z = 1.157 - y * .078
        g.cyl([A, y, z], [B, y, z], .013, .013, 8, false)
      }
      g.set(RUBBER, [.4, .38, .36], NO)
      for (const x of [A, B]) g.cyl([x, 0, 1.16], [x, .05, 1.157], .021, .019, 9)
    }
    // a lamp to read by, on a short neck
    for (const [y, on] of [[.98, c.lampState(.4)], [1.88, 0]]) {
      g.set(CERAMIC, [.86, .84, .76], C).cyl([-.86, y, .02], [-.86, y, .045], .034, .034, 14)
      g.set(STEEL, CHROME, N).tube(curve([[-.86, y, .045], [-.86, y + .03, .1], [-.82, y + .01, .15]], 8), .006, 6)
      g.push().move(-.8, y - .03, .165).rotZ(.35)
      g.set(CERAMIC, [.86, .84, .76], C).lathe(0, 0, 0, [[.052, -.045], [.048, -.02], [.03, .03], [.016, .045], [0,
        .047]], 16)
      g.set(LAMP, on ? [1, .8, .52] : [.1, .095, .08], { ex: on }).blob(0, -.03, 0, .026, .02, .026, 10, 0)
      g.pop()
      if (on) c.lamp([-.76, y - .12, .22], [.8, .52, .26], on, 2.6)
    }
    // small pictures, where he could see them lying down
    for (let i = r.i(1, 3), x = -.42; i--; x += r.r(.17, .24)) {
      const w = r.r(.045, .065)
      const y = r.r(.9, 1.0)
      const t = r.r(-.05, .05)
      g.set(PAPER, [1, .94, .82], { rust: 0, ex: r.i(8, 15) }).push().move(x, y, .022).rotZ(t)
      g.quad([-w, -w * 1.4, 0], [w, -w * 1.4, 0], [w, w * 1.4, 0], [-w, w * 1.4, 0], [0, 0, 1], [0, 1, 1, 1, 1, 0, 0,
        0])
      g.pop()
    }
    // a curtain, for a little time to himself
    if (r.chance(.6)) {
      const t = r.pick([[.5, .42, .28], [.34, .42, .36], [.55, .3, .22], [.36, .42, .5]])
      g.set(STEEL, CHROME, N).cyl([-1.05, 1.31, Z1 + .03], [.55, 1.31, Z1 + .03], .006, .006, 6, false)
      drape(g, -1.03, -1.03 + r.r(.26, .42), 1.3, .4, Z1 + .03, r, t, false, 5)
    }
    // a towel over the end
    if (r.chance(.55)) {
      const t = r.pick([[1.4, 1.35, 1.2], [.7, .9, .95], [1.1, .7, .5]])
      const a = r.r(.34, .5)
      const w = r.r(.2, .28)
      const n = g.n
      g.set(FABRIC, t, NO)
      const F = (u, v) => {
        const s = (v - .5) * 2
        const k = Math.abs(s)
        return [1.06 + Math.sign(s) * (.02 + .006 * Math.sin(u * 8)) * Math.min(1, k * 8),
          1.74 - k * .34 * (s > 0 ? 1 : .8) + (k < .06 ? .003 : 0), a + u * w + .006 * Math.sin(k * 7)]
      }
      g.sheet(8, 16, F).sheet(8, 16, (u, v) => {
        const p = F(1 - u, v)
        return [p[0] * .9995, p[1] - .002, p[2]]
      }).weave(n, 1, 2.4)
    }
    if (r.chance(.6)) {
      const t = r.pick([[.2, .15, .1], [.12, .12, .13], [.3, .2, .12]])
      const z = r.r(1.12, 1.2)
      shoe(g, .12, 0, z, t, r.r(-.3, .3))
      shoe(g, .25, 0, z + r.r(-.03, .03), t, r.r(-.3, .3))
    }
    g.solid = true
    g.hit(0, .25, .52, 2.16, .5, 1)
    g.hit(0, 1.55, .52, 2.16, .4, 1)
    if (usable) {
      c.use('bed', [0, .55, .6])
      c.use('search', [.78, .45, .95], { what: 'bunk' })
    }
    if (r.chance(.4)) c.surf([.7, .51, .6])
  },
  pegs(c) { // a board of hooks, a shelf over it and a bench to sit on while tying a lace
    const { g, r } = c
    const W = .86
    const wood = r.pick([[1.2, .95, .68], [.95, .7, .48], [1.35, 1.15, .85]])
    const T = { rust: .1, grow: .08 }
    g.solid = false
    g.set(TIMBER, wood, T).slab(-W, 1.56, .02, W, 1.7, .042, .006).slab(-W, 1.84, .02, W, 1.866, .3, .006).slab(-W, .42,
      .04, W, .452, .4, .01).slab(-W + .04, .13, .06, W - .04, .15, .36, .005)
    for (const x of [-W + .05, 0, W - .05]) {
      g.slab(x - .014, 0, .06, x + .014, .42, .36, .004)
      g.set(STEEL, [.7, .7, .7], N).tube([[x, 1.62, .046], [x, 1.8, .06], [x, 1.838, .24]], .007, 6)
      g.set(TIMBER, wood, T)
    }
    const X = [-.7, -.42, -.14, .14, .42, .7]
    for (const x of X) {
      g.set(STEEL, [1.5, 1.15, .6], N).slab(x - .013, 1.59, .042, x + .013, 1.67, .047, .002)
      for (const [y, l, up] of [[1.605, .055, .03], [1.65, .08, .045]]) {
        g.tube(curve([[x, y, .046], [x, y - .008, .046 + l * .6], [x, y + .004, .046 + l], [x, y + up, .05 + l]], 8),
          .0048, 6).blob(x, y + up, .05 + l, .008, .008, .008, 8, 0)
      }
    }
    const take = r.shuffle(X.slice(1, 5)).slice(0, r.i(2, 3))
    take.forEach((x, i) => {
      if (take.some((o, j) => j < i && Math.abs(o - x) < .3) && r.chance(.6)) return
      const t = r.pick(COAT).map(v => v * r.r(.9, 1.15))
      g.push().move(x, 1.6, .1).rotZ(r.r(-.03, .03))
      coat(g, r, t, r.r(.62, .9))
      g.pop()
    })
    if (r.chance(.6)) {
      g.push().move(-.7, 1.6, .06)
      scarf(g, r, r.pick([[.7, .25, .2], [.3, .42, .5], [.8, .62, .25], [.35, .45, .32]]))
      g.pop()
    }
    if (r.chance(.55)) {
      g.push().move(.7, 1.6, .06)
      satchel(g, r)
      g.pop()
    }
    // a cap
    if (r.chance(.6)) {
      const x = r.r(-.6, -.2)
      const t = r.pick([[.24, .3, .34], [.4, .33, .2], [.3, .22, .18]])
      g.set(FABRIC, t, NO)
      body(g, x, 1.866, .17, [[0, .1, .1, 0], [.012, .108, .11, 0], [.05, .1, .1, 0], [.085, .085, .088, 0], [.1, .05,
        .055, 0], [.102, 0, 0, 0]], 20)
      body(g, x, 1.868, .17, [[0, 0, 0, .06], [0, .075, .055, .085], [.012, .07, .05, .083], [.014, 0, 0, .06]], 16)
    }
    if (r.chance(.7)) {
      g.push().move(.42, 1.867, .165)
      suitcase(g, r, r.r(.42, .52), .16, .24, r.pick([[.42, .26, .15], [.3, .33, .28], [.5, .42, .3]]))
      g.pop()
    }
    for (const x of [-.62, -.32, .22, .52]) {
      if (r.chance(.65)) {
        const t = r.pick([[.2, .15, .1], [.12, .12, .13], [.34, .22, .13], [.4, .4, .38]])
        const y = r.chance(.6) ? .15 : 0
        for (const s of [-.06, .06]) shoe(g, x + s, y, .22 + r.r(-.012, .012), t, r.r(-.06, .06))
      }
    }
    g.solid = true
    g.hit(0, .22, .22, W * 2, .44, .38)
    g.hit(0, 1.35, .13, W * 2, 1.05, .22)
    if (r.chance(.5)) c.surf([r.r(-.5, .5), .455, .22])
    c.use('look', [0, 1.5, .2], { what: 'pegs', label: 'Coats' })
  }
}))
