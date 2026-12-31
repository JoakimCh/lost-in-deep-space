// Paperwork: filing cabinets full of folders, the board where the watches were planned, and a typewriter with a sheet
// still in it.
import { M, BLANK, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'
import { MIDDLE } from './middle.js'
import { screen, keys } from './props.js'
import { carton } from './carton.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TIMBER, RUBBER, PAPER, LAMP, FABRIC } = M
const C = { rust: .28, grow: .12, ex: 4 }
const K = { rust: 0, grow: .03, ex: 2 }
const N = { rust: .25, grow: .03 }
const NO = { rust: 0, grow: .04 }
const SHEET = { rust: 0, grow: .03, ex: BLANK }
const TAU = Math.PI * 2
const CHROME = [1.45, 1.45, 1.42]
const BRASS = [1.4, 1.05, .5]
const PAINT = [[.4, .46, .4], [.62, .6, .5], [.36, .42, .47], [.5, .46, .38]]
const CARD = [[.86, .72, .42], [.78, .5, .36], [.5, .66, .56], [.55, .62, .74], [.88, .84, .7]]

const put = (g, x, y, z, yaw, f) => {
  g.push().move(x, y, z).rotY(yaw)
  f()
  g.pop()
}

function folder(g, r, w, h, d, t) { // lying down, papers looking out on one side
  g.set(CERAMIC, t, { ...K, ex: 4 }).slab(-w / 2, 0, -d / 2, w / 2, .0018, d / 2, 0).slab(-w / 2, h - .0018, -d / 2,
    w / 2, h, d / 2, 0).slab(-w / 2 - .001, 0, -d / 2, -w / 2 + .002, h, d / 2, 0)
  g.set(PAPER, [1, .96, .86], SHEET).slab(-w / 2 + .003, .002, -d / 2 + .006, w / 2 - .004 + r.r(-.002, .006), h - .002,
    d / 2 - .006, 0)
}

const pile = (g, r, n) => {
  let y = 0
  for (let i = 0; i < n; i++) {
    const h = r.r(.01, .032)
    g.push().move(r.r(-.01, .01), y, r.r(-.01, .01)).rotY(r.r(-.14, .14))
    folder(g, r, .235, h, .32, r.pick(CARD))
    g.pop()
    y += h
  }
  return y
}

function typewriter(g, r) { // .4 wide, its keys towards +z
  const t = r.pick([[.13, .2, .19], [.08, .08, .09], [.42, .16, .12], [.62, .62, .54]])
  g.set(CERAMIC, t, C)
  // the case, folded out of one plate
  const P = [[-.17, .012], [-.17, .125], [-.13, .152], [-.03, .152], [.02, .128], [.045, .085], [.17, .045], [.182,
    .03], [.182, .012]]
  const W = .185
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b] = P[i]
    const [q, w] = P[i + 1]
    g.quad([-W, w, q], [W, w, q], [W, b, a], [-W, b, a], null)
  }
  for (const s of [-1, 1]) {
    for (let i = 1; i < P.length - 1; i++) {
      const a = [s * W, P[0][1], P[0][0]]
      const b = [s * W, P[i][1], P[i][0]]
      const q = [s * W, P[i + 1][1], P[i + 1][0]]
      g.quad(...(s > 0 ? [a, b, q, q] : [a, q, b, b]), [s, 0, 0])
    }
  }
  // the type bars in their basket
  g.set(CERAMIC, [.03, .03, .03], K).quad([-.075, .1535, -.055], [.075, .1535, -.055], [.075, .1535, -.115], [-.075,
    .1535, -.115], [0, 1, 0])
  g.set(STEEL, CHROME, N)
  for (let i = 0; i < 13; i++) {
    const a = (i - 6) * .16
    g.cyl([Math.sin(a) * .02, .154, -.06 - Math.cos(a) * .02], [Math.sin(a) * .06, .157, -.05 - Math.cos(a) * .058],
      .0012, .0012, 4, false)
  }
  for (const s of [-1, 1]) {
    g.set(CERAMIC, [.05, .05, .05], K).cyl([s * .115, .15, -.08], [s * .115, .16, -.08], .034, .034, 18)
    g.set(STEEL, CHROME, N).cyl([s * .115, .16, -.08], [s * .115, .165, -.08], .008, .008, 8)
  }
  const slope = -Math.atan2(.04, .125)
  const row = (j, n, x0) => {
    for (let i = 0; i < n; i++) {
      const z = .062 + j * .027
      const y = .094 - j * .0088
      const x = x0 + i * .0272
      g.set(STEEL, [.7, .7, .7], N).cyl([x, y - .02, z], [x, y - .001, z], .0025, .0025, 4, false)
      g.set(CERAMIC, [.88, .85, .74], K).cyl([x, y, z], [x, y + .005, z + .0012], .0105, .0098, 10)
    }
  }
  row(0, 11, -.138)
  row(1, 11, -.131)
  row(2, 10, -.122)
  g.set(CERAMIC, [.1, .1, .1], K).slab(-.09, .06, .145, .09, .067, .158, .003)
  g.set(CERAMIC, t.map(v => v * .55), C).quad([-.165, .083, .052], [-.165, .0505, .162], [.165, .0505, .162], [.165,
    .083, .052], [0, .95, .3])
  // the carriage, pushed as far as the last line got
  const X = r.r(-.05, .03)
  g.push().move(X, 0, 0)
  g.set(RUBBER, [.16, .16, .16], NO).cyl([-.19, .178, -.125], [.19, .178, -.125], .021, .021, 18)
  g.set(CERAMIC, [.06, .06, .06], K)
  for (const s of [-1, 1]) {
    g.cyl([s * .19, .178, -.125], [s * .222, .178, -.125], .018, .021, 14)
  }
  g.set(STEEL, CHROME, N).slab(-.2, .155, -.165, .2, .163, -.095, .002).slab(-.19, .2, -.112, .19, .204, -.107, 0).tube(
    curve([[-.2, .17, -.11], [-.225, .175, -.08], [-.24, .185, -.02]], 8),
    .004,
    6
  )
  {
    const n = g.n
    g.set(PAPER, [1, .97, .88], { rust: 0, grow: .02, ex: r.pick([0, 1, 1]) })
    const w = .1
    const F = (u, v) => {
      const a = -.5 + v * 2.2
      return v < .35
        ? [(u - .5) * 2 * w, .178 + Math.sin(-.2 + v * 5) * .0225, -.125 + Math.cos(-.2 + v * 5) * .0225]
        : [(u - .5) * 2 * w, .2 + (v - .35) * .27, -.126 - (v - .35) * .09 - (v - .35) ** 2 * .06]
    }
    g.sheet(4, 12, F)
    const m = g.n
    g.sheet(4, 12, (u, v) => {
      const p = F(1 - u, v)
      return [p[0], p[1], p[2] - .0006]
    })
    for (let i = n; i < g.n; i++) g.uv[i * 2 + 1] = 1 - g.uv[i * 2 + 1]
  }
  g.pop()
}

function lamp(g, on, s) { // brass foot, green glass
  g.set(STEEL, BRASS, N).lathe(0, 0, 0, [[.085, 0], [.085, .01], [.03, .02], [.012, .035], [.009, .2], [.012, .3], [0,
    .31]], 20).tube(curve([[0, .29, 0], [0, .345, .01], [0, .35, .05]], 8), .006, 6)
  g.set(CERAMIC, on ? [.1, .5, .26] : [.05, .26, .15], K)
  const F = (u, v) => {
    const a = -.25 + v * 2.6
    const x = (.5 - u) * .27
    return [x, .315 + Math.sin(a) * .052, .062 - Math.cos(a) * .068]
  }
  g.sheet(4, 9, F).sheet(4, 9, (u, v) => {
    const p = F(1 - u, v)
    return [p[0], p[1] - .002, p[2]]
  })
  g.set(LAMP, on ? [1, .8, .5] : [.1, .1, .08], { ...NO, ex: on }).cyl([-.09, .328, .062], [.09, .328, .062], .011,
    .011, 10)
}

Object.assign(PROPS, alone({
  cooler(c) { // where everybody stood and talked: the water, the paper cups, the bin
    const { g, r } = c
    const x = r.r(-.3, .3)
    const z = .24
    const full = r.chance(.3) ? r.r(.1, .3) : 0
    const t = r.pick([[.82, .8, .72], [.6, .66, .62], [.72, .62, .46]])
    g.solid = false
    g.push().move(x, 0, 0)
    g.set(CERAMIC, t, C).slab(-.16, .03, .06, .16, .98, .4, .014)
    g.set(CERAMIC, t.map(v => v * .4), C).slab(-.14, 0, .08, .14, .03, .37, 0).slab(-.11, .62, .392, .11, .84, .4015,
      .002)
    g.set(STEEL, CHROME, N).slab(-.1, .6, .39, .1, .612, .47, .002)
    for (let i = 0; i < 6; i++) {
      g.slab(-.085 + i * .032, .612, .41, -.075 + i * .032, .614, .462, 0)
    }
    for (const s of [-1, 1]) {
      g.set(STEEL, CHROME, N).cyl([s * .055, .79, .395], [s * .055, .79, .44], .011, .011, 10).cyl([s * .055, .79,
        .434], [s * .055, .76, .434], .009, .008, 10)
      g.set(CERAMIC, s < 0 ? [.12, .3, .62] : [.72, .12, .08], K).slab(s * .055 - .013, .795, .415, s * .055 + .013,
        .815, .452, .003)
    }
    // the bottle upside down in its collar, with rings pressed into it
    const Q = (rows, n = 28) => {
      for (let i = 0; i + 1 < rows.length; i++) {
        const [q0, y0] = rows[i]
        const [q1, y1] = rows[i + 1]
        g.sheet(n, 1, (u, v) => {
          const q = q0 + (q1 - q0) * v
          const a = u * TAU
          return [Math.sin(a) * q, y0 + (y1 - y0) * v, z + Math.cos(a) * q]
        })
      }
    }
    g.set(CERAMIC, t.map(v => v * .85), C)
    Q([[.1, .97], [.1, 1.0], [.07, 1.012], [.045, 1.0]])
    g.set(CERAMIC, [.3, .46, .56], K)
    Q([[.03, 1.0], [.034, 1.045], [.1, 1.09], [.128, 1.13], [.13, 1.19], [.123, 1.2], [.13, 1.21], [.13, 1.28], [.123,
      1.29], [.13, 1.3], [.13, 1.36], [.118, 1.385], [.001, 1.39]])
    if (full) {
      g.set(CERAMIC, [.12, .27, .36], K)
      Q([[.129, 1.13], [.1312, 1.135], [.1312, 1.13 + full * .75]])
    }
    // cups in their tube on its side, two that missed the bin
    g.set(CERAMIC, [.75, .75, .72], C).slab(-.215, .72, .2, -.16, .73, .28, 0)
    g.set(CERAMIC, [.62, .68, .68], K)
    for (const [q, a, b] of [[.036, .72, 1.12]]) {
      const m = [-.2, 0, .24]
      g.sheet(16, 1, (u, v) => {
        const k = .7 + u * 4.9
        return [m[0] + Math.sin(k) * q, a + (b - a) * v, m[2] + Math.cos(k) * q]
      })
    }
    const cup = () => {
      g.set(PAPER, [1, .98, .92], SHEET)
      g.sheet(16, 1, (u, v) => {
        const a = u * TAU
        const q = .022 + .011 * v
        return [Math.sin(a) * q, v * .075, Math.cos(a) * q]
      }).sheet(16, 1, (u, v) => {
        const a = -u * TAU
        const q = .0215 + .011 * v
        return [Math.sin(a) * q, v * .075, Math.cos(a) * q]
      }).sheet(16, 1, (u, v) => {
        const a = u * TAU
        return [Math.sin(a) * .022 * (1 - v), .003, Math.cos(a) * .022 * (1 - v)]
      })
    }
    for (let i = r.i(2, 7); i--;) put(g, -.2, .705 + i * .012, .24, 0, cup)
    g.push().move(.36, 0, .24)
    g.set(CERAMIC, r.pick([[.3, .34, .34], [.5, .3, .2], [.4, .46, .36]]), C)
    const bin = [[.095, .004], [.125, .3], [.119, .3], [.09, .014], [.001, .014]]
    for (let i = 0; i + 1 < bin.length; i++) {
      g.sheet(24, 1, (u, v) => {
        const q = bin[i][0] + (bin[i + 1][0] - bin[i][0]) * v
        const a = u * TAU
        return [Math.sin(a) * q, bin[i][1] + (bin[i + 1][1] - bin[i][1]) * v, Math.cos(a) * q]
      })
    }
    for (let i = r.i(2, 6); i--;) {
      g.push().move(r.r(-.05, .05), .1 + i * .03, r.r(-.05, .05)).rotX(r.r(0, 3)).rotZ(r.r(0, 3))
      cup()
      g.pop()
    }
    g.pop()
    for (let i = r.i(0, 2); i--;) {
      g.push().move(.36 + r.r(-.2, .2), .034, .5 + r.r(0, .2)).rotY(r.r(0, 6)).rotZ(Math.PI / 2)
      cup()
      g.pop()
    }
    g.pop()
    g.solid = true
    g.hit(x, .7, .23, .32, 1.4, .34)
    g.hit(x + .36, .15, .24, .24, .3, .24)
    if (full) c.hold?.('water', x, 1.1 + full / 2, z, .27, full + .1, .27, { full: 1 })
    c.use('look', [x, 1, .42], { what: 'cooler', label: 'The water cooler' })
  },
  filing(c) { // four in a row, four drawers each
    const { g, r } = c
    const t = r.pick(PAINT)
    const n = c.W <= 4 && c.D <= 4 ? 3 : 4
    const B = .47
    const D = .58
    const H = 1.32
    g.solid = false
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * (B + .012)
      const q = r.chance(.2) ? r.pick(PAINT) : t
      const w = B / 2
      g.set(CERAMIC, q, C).slab(x - w, .05, .02, x - w + .014, H, D, .004).slab(x + w - .014, .05, .02, x + w, H, D,
        .004).slab(x - w, H - .016, .02, x + w, H, D, .005).slab(x - w, .05, .02, x + w, .066, D, .003)
      g.set(CERAMIC, q.map(v => v * .45), C).slab(x - w + .01, .06, .022, x + w - .01, H - .01, .03, 0).slab(
        x - w + .02,
        0,
        .05,
        x + w - .02,
        .055,
        D - .04,
        0
      )
      const h = (H - .085) / 4
      for (let i = 0; i < 4; i++) {
        const y = .068 + i * h
        const o = r.chance(.1) ? r.r(.05, .3) : 0
        const deep = D - .05
        const tabs = r.i(5, 9)
        const seed = [r.pick(CARD), r.pick(CARD)]
        const id = c.part([x, y + h / 2, D + o], 'slide', () => {
          g.push().move(x, y, D + o)
          g.set(CERAMIC, q, C).slab(-w + .017, .003, -.018, w - .017, h - .004, .006, .004)
          g.set(CERAMIC, q.map(v => v * .7), C).slab(-w + .03, .008, -deep, w - .03, .014, -.016, 0).slab(-w + .03,
            .008, -deep, -w + .036, .15, -.016, 0).slab(w - .036, .008, -deep, w - .03, .15, -.016, 0).slab(-w + .03,
              .008, -deep, w - .03, .15, -deep + .006, 0)
          for (let j = 0; j < tabs; j++) {
            const z = -.05 - j * (deep - .1) / tabs
            const l = .012 + (j % 3) * .003
            g.set(CERAMIC, seed[j & 1], { ...K, ex: 4 }).slab(-w + .045, .016, z - l, w - .045, .232, z, 0)
            const X = -w + .06 + (j % 4) * .085
            g.set(PAPER, [1, .96, .86], SHEET).quad([X, .232, z], [X + .07, .232, z], [X + .07, .247, z], [X, .247, z],
              [0, 0, 1])
          }
          g.set(STEEL, CHROME, N).slab(-.05, h - .115, .006, .05, h - .108, .012, 0).slab(-.05, h - .068, .006, .05,
            h - .061, .012, 0)
          g.set(PAPER, [1, .95, .8], SHEET).slab(-.048, h - .108, .006, .048, h - .068, .0085, 0)
          g.set(CERAMIC, [.1, .1, .16], K)
          for (let j = 0; j < 2; j++) {
            g.slab(-.038, h - .083 - j * .013, .0086, -.038 + .03 + ((i * 7 + k * 5 + j * 3) % 5) * .009,
              h - .08 - j * .013, .0089, 0)
          }
          g.set(STEEL, CHROME, N).slab(-.055, h - .17, .006, -.046, h - .155, .03, .002).slab(.046, h - .17, .006, .055,
            h - .155, .03, .002).slab(-.055, h - .17, .024, .055, h - .152, .031, .003)
          if (i === 3) g.cyl([w - .055, h - .06, .006], [w - .055, h - .06, .014], .011, .01, 12)
          g.pop()
        }, { mv: [0, 0, .4 - o], at: [x, y + h / 2, D + o + .04], name: 'drawer' })
        if (i === 1 || r.chance(.3)) c.stash([x, y + .05, .4 + o], id)
      }
    }
    // ring binders, or a plant that got out of its pot
    const top = [-.7, -.25, .22, .68].slice(0, n)
    for (const x of top) {
      const f = r.f()
      if (f < .45) {
        put(g, x, H, .3, r.r(-.2, .2) + Math.PI, () => pile(g, r, r.i(2, 6)))
      } else if (f < .65) {
        put(g, x, H, .28, r.r(-.1, .1), () => {
          for (let i = 0; i < 4; i++) {
            const b = r.pick(CARD).map(v => v * .7)
            g.set(CERAMIC, b, C).slab(-.16 + i * .078, 0, -.13, -.088 + i * .078, .31, .13, .003)
            g.set(PAPER, [1, .95, .8], SHEET).slab(-.15 + i * .078, .19, .13, -.098 + i * .078, .26, .1312, 0)
            g.set(STEEL, CHROME, N).cyl([-.124 + i * .078, .07, .13], [-.124 + i * .078, .07, .133], .012, .012, 12)
          }
        })
      } else if (f < .8 && c.plant) c.plant([x, H + .01, .3], .2, 'fern')
    }
    c.front?.(0, D + .03, n * B, .55)
    g.solid = true
    g.hit(0, H / 2, D / 2, n * (B + .012), H, D)
    c.surf([top[n - 1] - .02, H + .005, .46])
    c.use('look', [0, 1, .6], { what: 'filing', label: 'Files' })
  },
  // the watches, week after week: a coloured card in a slot for everybody
  planner(c) {
    c.hold?.('books', 0, 1.5, .03, 1.8, 1, .1)
    const { g, r } = c
    const W = .92
    const Y0 = .98
    const Y1 = 1.92
    const t = r.pick([[.42, .48, .44], [.55, .5, .4], [.36, .42, .5]])
    g.solid = false
    g.set(CERAMIC, t.map(v => v * .55), C).slab(-W, Y0, .015, W, Y1, .028, .002)
    g.set(CERAMIC, t, C).slab(-W - .025, Y0 - .025, .01, W + .025, Y0, .045, .004).slab(-W - .025, Y1, .01, W + .025,
      Y1 + .025, .045, .004).slab(-W - .025, Y0, .01, -W, Y1, .045, .004).slab(W, Y0, .01, W + .025, Y1, .045, .004)
    g.slab(-.4, Y1 + .02, .012, .4, Y1 + .135, .045, .005)
    const cols = 7
    const rows = 13
    const cw = W * 2 / cols
    const rh = (Y1 - Y0 - .1) / rows
    text(g, r.pick(['WATCHES', 'WHO DOES WHAT', 'ROTA']), 0, Y1 + .078, .047, .07, [.72, .68, .56], { ink: 1 })
    for (let i = 0; i < cols; i++) {
      const x0 = -W + i * cw
      g.set(CERAMIC, t.map(v => v * .8), C).slab(x0 + .004, Y0 + .004, .028, x0 + cw - .004, Y1 - .085, .032, 0)
      g.set(CERAMIC, t.map(v => v * 1.25), C)
      for (let j = 0; j < rows; j++) {
        const y = Y0 + .008 + j * rh
        g.quad([x0 + .008, y, .046], [x0 + cw - .008, y, .046], [x0 + cw - .008, y + rh * .42, .041], [x0 + .008,
          y + rh * .42, .041], null).quad([x0 + .008, y, .032], [x0 + cw - .008, y, .032], [x0 + cw - .008, y, .046], [
            x0 + .008,
            y,
            .046
          ], [0, -1, 0])
      }
      g.set(PAPER, [1, .95, .82], SHEET).slab(x0 + .012, Y1 - .075, .028, x0 + cw - .012, Y1 - .015, .0305, 0)
      text(g, i ? 'WATCH ' + i : 'OFF', x0 + cw / 2, Y1 - .045, .031, .03, [.8, .76, .64], { ink: 1, pad: 0 })
      // each name is only a line: whoever they were, it says little now
      let on = i ? r.r(.35, .95) : r.r(.1, .5)
      const tone = r.pick(CARD)
      for (let j = rows - 1; j >= 0; j--) {
        if (!r.chance(on)) continue
        const y = Y0 + .008 + j * rh
        const col = r.chance(.75) ? tone : r.pick(CARD)
        const a = r.chance(.06) ? r.r(-.12, .12) : 0
        g.push().move(x0 + cw / 2, y + rh * .3, .0375).rotZ(a)
        g.set(PAPER, col.map(v => v * 1.15), SHEET).slab(-cw / 2 + .018, 0, 0, cw / 2 - .018, rh * .72, .0016, 0)
        g.set(CERAMIC, [.1, .1, .15], K)
        const L = r.r(.05, .15)
        g.quad([-cw / 2 + .028, rh * .42, .0019], [-cw / 2 + .028 + L, rh * .42, .0019], [-cw / 2 + .028 + L, rh * .5,
          .0019], [-cw / 2 + .028, rh * .5, .0019], [0, 0, 1])
        g.pop()
      }
    }
    g.set(TIMBER, [1.1, .85, .58], { rust: 0, grow: .08 }).slab(-.5, .8, .02, .5, .822, .17, .005)
    for (const s of [-.4, .4]) g.slab(s - .01, .7, .02, s + .01, .8, .14, .002)
    put(g, -.25, .822, .095, .1, () => {
      g.set(CERAMIC, [.5, .36, .22], C).slab(-.13, 0, -.05, .13, .012, .05, .002).slab(-.13, 0, -.05, .13, .07, -.044,
        0).slab(-.13, 0, .044, .13, .055, .05, 0).slab(-.13, 0, -.05, -.124, .06, .05, 0).slab(.124, 0, -.05, .13, .06,
          .05, 0)
      for (let i = 0; i < 7; i++) {
        g.set(PAPER, r.pick(CARD), SHEET).slab(-.115 + i * .03, .012, -.04, -.093 + i * .03, .075 + r.r(0, .012), .04,
          0)
      }
    })
    g.set(CERAMIC, [.75, .14, .08], K).cyl([.1, .828, .08], [.24, .828, .1], .0055, .0055, 8)
    c.front?.(0, .2, 1.2, .6)
    g.solid = true
    g.hit(0, 1.51, .03, W * 2 + .06, 1.12, .05)
    g.hit(0, .81, .09, 1, .03, .16)
    c.surf([.36, .825, .1])
    c.use('look', [0, 1.45, .1], { what: 'planner', label: 'The rota' })
  },
  typist(c) { // a desk somebody wrote at
    const { g, r } = c
    const w = r.pick([[1.1, .85, .6], [.9, .66, .45], [1.3, 1.1, .82]])
    const T = { rust: 0, grow: .06 }
    const W = .8
    const D = .72
    const on = c.lampState(.55)
    const s = r.chance(.5) ? 1 : -1
    g.solid = false
    g.set(TIMBER, w, T).slab(-W, .72, .03, W, .75, .03 + D, .008)
    const p0 = s > 0 ? .36 : -.76
    g.slab(p0, .1, .06, p0 + .4, .72, D - .02, .005)
    g.set(TIMBER, w.map(v => v * .8), T).slab(p0 + .02, .02, .09, p0 + .38, .1, D - .05, 0).slab(-s * .76 - .02, 0, .06,
      -s * .76 + .02, .72, D - .02, .005).slab(-.74, .36, .07, .74, .72, .085, .002)
    for (let i = 0; i < 3; i++) {
      const y = .115 + [0, .24, .44][i]
      const h = [.23, .19, .155][i]
      const x = p0 + .2
      const o = r.chance(.15) ? r.r(.05, .16) : 0
      const z = D - .02 + o
      const id = c.part([x, y + h / 2, z], 'slide', () => {
        g.push().move(x, y, z)
        g.set(TIMBER, w, T).slab(-.188, .003, 0, .188, h - .004, .018, .004)
        g.set(TIMBER, w.map(v => v * .7), T).slab(-.17, .015, -.5, .17, .022, 0, 0).slab(-.17, .015, -.5, -.163,
          h - .05, 0, 0).slab(.163, .015, -.5, .17, h - .05, 0, 0).slab(-.17, .015, -.5, .17, h - .05, -.493, 0)
        g.set(PAPER, [1, .96, .86], SHEET).slab(-.12, .022, -.36, .1, .034, -.06, 0)
        g.set(STEEL, BRASS, N).slab(-.045, h * .55, .018, .045, h * .55 + .012, .036, .003)
        g.pop()
      }, { mv: [0, 0, .32 - o], at: [x, y + h / 2, z + .03], name: 'drawer' })
      if (i !== 2) c.stash([x, y + .05, .4 + o], id)
    }
    put(g, -s * .18, .752, .42, r.r(-.05, .05), () => typewriter(g, r))
    put(g, s * .62, .75, .2, -s * .5, () => lamp(g, on))
    if (on) c.lamp([s * .56, 1.0, .34], [1, .72, .38], on, 3.4)
    // in and out
    put(g, s * .5, .75, .55, r.r(-.12, .12) + (s > 0 ? 0 : Math.PI), () => pile(g, r, r.i(1, 3)))
    put(g, -s * .62, .75, .3, 0, () => {
      g.set(STEEL, [.5, .5, .5], N)
      for (const y of [.012, .1]) {
        g.slab(-.125, y, -.17, .125, y + .004, .17, 0).slab(-.125, y, -.17, -.121, y + .035, .17, 0).slab(.121, y, -.17,
          .125, y + .035, .17, 0).slab(-.125, y, -.17, .125, y + .035, -.166, 0)
        g.set(PAPER, [1, .96, .85], SHEET).slab(-.105, y + .004, -.15, .105, y + .008 + r.r(.002, .02), .15, 0)
        g.set(STEEL, [.5, .5, .5], N)
      }
      for (const x of [-.123, .123]) {
        for (const z of [-.168, .168]) g.cyl([x, 0, z], [x, .1, z], .003, .003, 5, false)
      }
    })
    put(g, s * .3, .75, .24, 0, () => {
      g.set(CERAMIC, r.pick([[.8, .78, .7], [.3, .42, .5], [.62, .3, .2]]), K).lathe(0, 0, 0, [[.03, 0], [.034, .006], [
        .034,
        .09
      ], [.031, .09], [.03, .012], [0, .01]], 18)
      for (let i = 0; i < 4; i++) {
        const a = r.r(0, TAU)
        const q = [.02, .075 + r.r(.05, .09)]
        g.set(CERAMIC, r.pick([[.8, .6, .12], [.75, .14, .08], [.12, .16, .4], [.1, .1, .1]]), K).cyl([
          Math.cos(a) * .006,
          .014,
          Math.sin(a) * .006
        ], [Math.cos(a) * .03, q[1], Math.sin(a) * .03], .0034, .0034, 6)
      }
    })
    // sheets that did not turn out well
    {
      const x = r.r(-.14, .1)
      const z = .69
      g.set(PAPER, [1, .95, .84], SHEET)
      for (let i = 0; i < 3; i++) {
        g.push().move(-s * .18 + r.r(-.3, .3), .004 + i * .0004, 1.25 + r.r(-.25, .15)).rotY(r.r(0, 6))
        g.slab(-.1, 0, -.14, .1, .001, .14, 0)
        g.pop()
      }
    }
    g.solid = true
    g.hit(0, .735, .03 + D / 2, W * 2, .05, D)
    g.hit(p0 + .2, .36, .37, .4, .72, .64)
    g.hit(-s * .76, .36, .37, .04, .72, .64)
    c.surf([s * .15, .755, .62])
    c.use('look', [-s * .18, .95, .5], { what: 'typist', label: 'The typewriter' })
    PROPS.chair(c, -s * .18 + r.r(-.1, .1), 1.12)
  }
}))

const NAMES = ['M. ODA', 'R. VANCE', 'I. SOLBERG', 'T. ABARA', 'L. QUINN', 'J. MORENO', 'K. LIND', 'S. HADDAD',
  'P. NOVAK', 'E. TANAKA']

function tray(g, r) {
  for (const y of [.012, .1]) {
    g.set(STEEL, [.5, .5, .5], N).slab(-.125, y, -.17, .125, y + .004, .17, 0).slab(-.125, y, -.17, -.121, y + .035,
      .17, 0).slab(.121, y, -.17, .125, y + .035, .17, 0).slab(-.125, y, -.17, .125, y + .035, -.166, 0)
    g.set(PAPER, [1, .96, .85], SHEET).slab(-.105, y + .004, -.15, .105, y + .008 + r.r(.002, .02), .15, 0)
  }
  g.set(STEEL, [.5, .5, .5], N)
  for (const x of [-.123, .123]) {
    for (const z of [-.168, .168]) g.cyl([x, 0, z], [x, .1, z], .003, .003, 5, false)
  }
}

function pens(g, r) {
  g.set(CERAMIC, r.pick([[.8, .78, .7], [.3, .42, .5], [.62, .3, .2]]), K).lathe(0, 0, 0, [[.03, 0], [.034, .006], [
    .034,
    .09
  ], [.031, .09], [.03, .012], [0, .01]], 18)
  for (let i = 0; i < 4; i++) {
    const a = r.r(0, TAU)
    g.set(CERAMIC, r.pick([[.8, .6, .12], [.75, .14, .08], [.12, .16, .4], [.1, .1, .1]]), K).cyl([Math.cos(a) * .006,
      .014, Math.sin(a) * .006], [Math.cos(a) * .03, r.r(.125, .165), Math.sin(a) * .03], .0034, .0034, 6)
  }
}

// whoever worked here sat at +z; the back edge is at z = .05
function desk(c, r, kind, top, paint, name) {
  const { g } = c
  const s = r.chance(.5) ? 1 : -1
  const W = .8
  const D = .8
  const Y = .74
  const p0 = s > 0 ? .34 : -.76
  const on = kind < 1 ? c.lampState(.4) : 0
  g.solid = false
  // the top with its dark edge, and the sheet that hides one's knees
  g.set(CERAMIC, top, C).slab(-W, Y - .03, .05, W, Y, D, .008)
  g.set(CERAMIC, [.2, .2, .19], C).slab(-W - .002, Y - .024, D - .003, W + .002, Y - .006, D + .003, .002)
  g.set(CERAMIC, paint, C).slab(-W + .03, .3, .08, W - .03, Y - .03, .095, .003)
  g.set(STEEL, [.62, .62, .62], N).slab(-s * .74 - .02, .02, .1, -s * .74 + .02, Y - .03, .14, .004).slab(
    -s * .74 - .02,
    .02,
    D - .1,
    -s * .74 + .02,
    Y - .03,
    D - .06,
    .004
  ).slab(-s * .74 - .018, .06, .12, -s * .74 + .018, .1, D - .08, .003)
  g.set(CERAMIC, paint, C).slab(p0, .05, .08, p0 + .014, Y - .03, D - .05, .002).slab(p0 + .406, .05, .08, p0 + .42,
    Y - .03, D - .05, .002).slab(p0, .05, .08, p0 + .42, .065, D - .05, .002).slab(p0, .05, .08, p0 + .42, Y - .03,
      .095, .002)
  g.set(CERAMIC, paint.map(v => v * .4), C).slab(p0 + .02, 0, .12, p0 + .4, .05, D - .09, 0)
  for (let i = 0; i < 3; i++) {
    const y = .07 + [0, .26, .45][i]
    const h = [.255, .185, .185][i]
    const x = p0 + .21
    const o = r.chance(.12) ? r.r(.05, .16) : 0
    const z = D - .05 + o
    const id = c.part([x, y + h / 2, z], 'slide', () => {
      g.push().move(x, y, z)
      g.set(CERAMIC, paint, C).slab(-.204, .003, -.004, .204, h - .003, .014, .004)
      g.set(CERAMIC, paint.map(v => v * .7), C).slab(-.185, .012, -.55, .185, .018, 0, 0).slab(-.185, .012, -.55, -.179,
        h - .05, 0, 0).slab(.179, .012, -.55, .185, h - .05, 0, 0).slab(-.185, .012, -.55, .185, h - .05, -.544, 0)
      if (i) {
        g.set(PAPER, [1, .96, .86], SHEET).slab(-.13, .018, -.4, .1, .03, -.06, 0)
      } else {
        for (let j = 0; j < 5; j++) {
          g.set(CERAMIC, r.pick(CARD), { ...K, ex: 4 }).slab(-.16, .018, -.1 - j * .07, .16, .2, -.096 - j * .07, 0)
        }
      }
      g.set(STEEL, CHROME, N).slab(-.06, h - .055, .014, .06, h - .043, .034, .003)
      g.pop()
    }, { mv: [0, 0, .36 - o], at: [x, y + h / 2, z + .03], name: 'drawer' })
    if (i !== 2) c.stash([x, y + .05, .42 + o], id)
  }
  const X = -s * .2
  g.set(RUBBER, r.pick([[.16, .26, .2], [.3, .16, .12], [.18, .18, .2]]), NO).slab(X - .29, Y, .36, X + .29, Y + .003,
    .76, .001)
  if (kind === 0) {
    screen(c, X, Y + .24, .43, .36, .27, r.chance(.35), -.06)
    keys(c, X, Y + .003, .66, .4, .14)
  } else if (kind === 1) {
    put(g, X, Y + .003, .5, r.r(-.05, .05), () => typewriter(g, r))
  } else if (kind === 2) {
    put(g, X + r.r(-.03, .03), Y + .004, .56, r.r(-.15, .15), () => {
      folder(g, r, .24, .012, .32, r.pick(CARD))
      g.set(PAPER, [1, .97, .88], { rust: 0, grow: .02, ex: r.pick([0, 1, 5]) }).slab(-.1, .0125, -.14, .1, .0135, .14,
        0)
    })
    put(g, X - s * .16, Y + .004, .6, -.5, () =>
      g.set(CERAMIC, [.12, .16, .4], K).cyl([-.07, .004, 0], [.07, .004, 0], .004, .004, 7))
  } // everything that was his, in one box
  else {put(g, X, Y + .003, .46, r.r(-.3, .3), () => {
      carton(g, r, .42, .27, .32, '', true)
      g.set(CERAMIC, r.pick([[.8, .45, .3], [.4, .6, .62]]), K).lathe(.12, .2, .04, [[0, 0], [.036, 0], [.038, .1], [
        .034,
        .1
      ], [0, .09]], 16)
      for (let i = 0; i < 3; i++) {
        g.set(CERAMIC, r.pick(CARD).map(v => v * .6), C).slab(-.17 + i * .045, .1, -.1, -.132 + i * .045,
          .33 + r.r(-.02, .02), .1, .003)
      }
      g.set(TIMBER, [.9, .62, .4], NO).slab(-.02, .14, -.11, .17, .36, -.095, .003)
      g.set(PAPER, [.75, .8, .8], SHEET).slab(0, .16, -.095, .15, .34, -.094, 0)
    })}
  if (kind < 3) {
    put(g, s * .6, Y, .28, s > 0 ? .1 : -.1, () => tray(g, r))
    put(g, s * .36, Y, .2, 0, () => pens(g, r))
    if (r.chance(.6)) put(g, -s * .66, Y, .3, s * .5, () => lamp(g, on))
    if (r.chance(.6)) put(g, s * .5, Y, .62, r.r(-.2, .2), () => pile(g, r, r.i(1, 4)))
  }
  put(g, s * .05, Y, .12, 0, () => {
    g.set(TIMBER, [.8, .52, .32], NO).slab(-.12, 0, -.02, .12, .05, .02, .006)
    for (const q of [0, Math.PI]) {
      g.push().rotY(q)
      text(g, name, 0, .025, .0206, .028, [.9, .82, .55], { ink: 1, pad: .004 })
      g.pop()
    }
  })
  g.hit(0, Y - .02, .425, W * 2, .05, D - .05)
  g.hit(p0 + .21, .35, .42, .42, .7, .66)
  g.hit(0, .5, .09, W * 2, .4, .03)
  c.surf([s * .1, Y + .005, .62])
}

// desks in pairs, face to face, with a low screen of cloth between them
MIDDLE.office = (k, A) => {
  const { c, g } = k
  const r = diceFor('office', c.seed)
  const n = A > 2.5 ? 2 : 1
  const top = r.pick([[.8, .74, .6], [.62, .66, .64], [.72, .54, .38]])
  const paint = r.pick(PAINT)
  const cloth = r.pick([[.5, .28, .22], [.3, .42, .42], [.55, .48, .32], [.32, .36, .46]])
  const who = r.shuffle([...NAMES])
  g.own(r, c)
  for (let i = 0; i < n; i++) {
    g.push().move(n > 1 ? (i ? 1 : -1) * 1.3 : 0, 0, 0)
    g.set(STEEL, [.7, .7, .7], N)
    for (const x of [-.86, .86]) {
      g.slab(x - .018, .02, -.022, x + .018, 1.22, .022, .004).slab(x - .022, 0, -.2, x + .022, .025, .2, .006)
    }
    g.slab(-.86, 1.2, -.02, .86, 1.225, .02, .004).slab(-.86, .5, -.02, .86, .52, .02, .004)
    {
      const m = g.n
      g.set(FABRIC, cloth, NO).slab(-.845, .52, -.016, .845, 1.2, .016, .003)
    }
    for (const s of [-1, 1]) {
      for (let j = r.i(3, 6); j--;) {
        const w = r.r(.09, .16)
        const h = r.r(.1, .2)
        const x = -.62 + j * .24
        const y = r.r(.88, 1.02)
        g.push().rotY(s > 0 ? 0 : Math.PI).move(x, y, .0165).rotZ(r.r(-.07, .07))
        g.set(PAPER, r.pick([[1, .96, .84], [1, .96, .84], [.95, .85, .45], [.7, .85, .9]]),
          r.chance(.3) ? { rust: 0, grow: .02, ex: r.i(0, 1) } : SHEET).slab(-w / 2, -h / 2, 0, w / 2, h / 2, .0008, 0)
        g.set(CERAMIC, r.pick([[.8, .14, .08], [.1, .3, .6], [.85, .65, .1]]), K).cyl([0, h / 2 - .012, 0], [0,
          h / 2 - .012, .008], .005, .004, 8)
        g.pop()
      }
    }
    g.hit(0, .62, 0, 1.76, 1.22, .05)
    for (const s of [0, 1]) {
      g.push().rotY(s * Math.PI)
      desk(c, r, r.weighted({ 0: 3, 1: 1, 2: 2, 3: .7 }) | 0, top, paint, who.pop())
      g.solid = true
      PROPS.chair(c, r.r(-.35, .25), 1.12 + r.r(-.05, .12))
      g.solid = false
      g.pop()
    }
    g.pop()
  }
  g.back()
}
