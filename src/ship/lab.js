// Laboratories: benches with the instruments still where somebody left them, a fume cupboard, and a tall warm cupboard
// for things that were meant to grow.
// Wall pieces: the wall is z = 0, the room +z. Own dice by place (stream 296), so nothing here moves the rest of the
// room.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, GLOW, LAMP, PAPER, SCREEN } = M
const TAU = Math.PI * 2
const C = { rust: .2, grow: .16, ex: 4 }
const K = { rust: 0, grow: .03, ex: 2 }
const N = { rust: .12, grow: .05 }
const WHITE = [.86, .87, .84]
const RESIN = [.055, .06, .062]
const CHROME = [1.4, 1.4, 1.38]
const BRASS = [1.8, 1.25, .55]
const LIQ = [[.05, .14, .1], [.16, .08, .02], [.03, .06, .17], [.14, .02, .04], [.13, .13, .03]]
const GLASS = [.055, .075, .075]
const G = { rust: 0, grow: 0 }

const at = (g, x, y, z, a, fn) => {
  g.push().move(x, y, z).rotY(a)
  fn()
  g.pop()
}

const flask = (g, r, x, y, z, s = 1) => {
  const t = r.pick(LIQ)
  const h = r.r(.3, .6)
  g.set(GLOW, t, G).lathe(x, y, z, [[0, 0], [.048 * s, 0], [.052 * s, .008], [.052 * s - .036 * s * h, .1 * s * h]], 14)
  g.set(GLOW, GLASS, G).lathe(x, y, z, [[.052 * s - .036 * s * h, .1 * s * h], [.016 * s, .1 * s], [.015 * s, .135 * s],
    [.021 * s, .14 * s], [.013 * s, .14 * s], [.012 * s, .1 * s]], 14)
}

const beaker = (g, r, x, y, z, R = .035, h = .09) => {
  const f = r.r(.15, .7)
  g.set(GLOW, r.pick(LIQ), G).lathe(x, y, z, [[0, 0], [R, 0], [R, h * f], [0, h * f]], 14)
  g.set(GLOW, GLASS, G).lathe(x, y, z, [[R, h * f], [R, h], [R * 1.1, h * 1.03], [R * .94, h], [R * .94, h * f]], 14)
}

const bottle = (g, r, x, y, z) => {
  const w = r.r(.028, .042)
  const h = r.r(.1, .17)
  const t = r.pick([[.1, .035, .01], [.1, .035, .01], [.05, .06, .06], [.02, .05, .03]])
  g.set(GLOW, t, G).lathe(x, y, z, [[0, 0], [w, 0], [w, h * .66], [w * .45, h * .8], [w * .45, h * .92]], 12)
  g.set(CERAMIC, r.pick([[.05, .05, .05], [.7, .1, .06], [.85, .83, .76]]), K).lathe(x, y, z, [[w * .55, h * .88], [
    w * .55,
    h
  ], [0, h]], 10)
  g.set(PAPER, [1, .96, .84], { ...G, ex: 99 }).sheet(5, 1, (u, v) => {
    const a = (u - .5) * 1.7
    return [x + Math.sin(a) * (w + .001), y + h * (.15 + v * .38), z + Math.cos(a) * (w + .001)]
  })
}

export const TOOLS = {
  microscope(g, r) { // looks along -z: the eyepieces lean towards the room
    g.set(CERAMIC, [.8, .8, .74], C).slab(-.085, 0, -.12, .085, .035, .1, .014)
    const n0 = g.n
    g.sheet(14, 10, (u, v) => {
      const a = u * TAU
      const p = v
      const y = .03 + p * .3
      const z = -.085 - .035 * Math.sin(p * 3.1) + (p > .75 ? (p - .75) * .3 : 0)
      return [Math.sin(a) * .036, y, z + Math.cos(a) * .03 * (1 + .2 * Math.cos(p * 6))]
    })
    g.slab(-.035, .3, -.12, .035, .36, .045, .014)
    g.set(CERAMIC, [.05, .05, .055], C).slab(-.075, .13, -.07, .075, .145, .08, .003)
    g.set(STEEL, CHROME, N).cyl([0, .245, .015], [0, .305, .015], .026, .034, 14)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + .5
      g.cyl([Math.sin(a) * .013, .25, .015 + Math.cos(a) * .013], [Math.sin(a) * .024, .185 + i * .012,
        .015 + Math.cos(a) * .024], .009, .006, 9)
    }
    for (const s of [-1, 1]) {
      g.set(CERAMIC, [.8, .8, .74], C).cyl([s * .03, .34, .02], [s * .032, .41, .09], .019, .017, 12)
      g.set(CERAMIC, [.04, .04, .045], K).cyl([s * .032, .405, .085], [s * .033, .435, .115], .021, .021, 14)
      g.set(STEEL, CHROME, N).cyl([s * .038, .1, -.09], [s * .06, .1, -.09], .026, .026, 14).cyl([s * .06, .1, -.09], [
        s * .07,
        .1,
        -.09
      ], .014, .014, 10)
    }
    g.set(GLOW, [.35, .4, .42], G).slab(-.035, .1455, -.012, .035, .147, .012, 0)
    g.set(CERAMIC, [.9, .9, .88], K).cyl([0, .035, .012], [0, .06, .012], .03, .026, 14)
  },
  centrifuge(g, r) {
    const o = r.r(.9, 1.5)
    const t = r.pick([WHITE, [.45, .6, .62], [.75, .62, .4]])
    g.set(CERAMIC, t, C).lathe(0, 0, 0, [[.17, 0], [.185, .02], [.185, .16], [.17, .19], [.14, .2], [.135, .19], [.13,
      .11], [0, .1]], 28)
    g.set(STEEL, CHROME, N).lathe(0, .1, 0, [[.1, 0], [.105, .02], [.04, .06], [.02, .075], [0, .08]], 22)
    g.set(CERAMIC, [.08, .2, .35], K)
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8
      g.cyl([Math.cos(a) * .075, .1, Math.sin(a) * .075], [Math.cos(a) * .062, .155, Math.sin(a) * .062], .011, .011, 8)
    }
    g.push().move(0, .19, -.165).rotX(-o)
    g.set(CERAMIC, t, C).lathe(0, 0, .165, [[.18, 0], [.182, .015], [.15, .045], [.06, .06], [0, .062]], 26)
    g.set(CERAMIC, [.12, .12, .12], K).cyl([0, -.001, .165], [0, .001, .165], .13, .13, 22)
    g.pop()
    g.set(CERAMIC, [.06, .06, .06], K).slab(-.075, .04, .17, .075, .12, .195, .008)
    g.set(CERAMIC, [.8, .16, .1], K).cyl([.045, .08, .194], [.045, .08, .205], .014, .013, 12)
  },
  rack(g, r) {
    const t = r.pick([[.75, .77, .72], [.2, .4, .55], [.72, .5, .15]])
    const n = 7
    g.set(CERAMIC, t, K)
    for (const y of [.004, .055, .085]) g.slab(-.15, y, -.04, .15, y + .006, .04, .001)
    for (const x of [-.15, .146]) g.slab(x, 0, -.04, x + .004, .09, .04, .001)
    for (let i = 0; i < n; i++) {
      for (const z of [-.02, .02]) {
        if (r.chance(.75)) {
          const x = -.125 + i * .042
          const f = r.r(.02, .08)
          g.set(GLOW, r.pick(LIQ), G).lathe(x, .01, z, [[0, 0], [.007, .004], [.009, .012], [.009, f]], 8)
          g.set(GLOW, GLASS, G).lathe(x, .01, z, [[.009, f], [.009, .12], [.0105, .123], [.007, .123]], 8)
        }
      }
    }
  },
  stirrer(g, r) {
    g.set(CERAMIC, WHITE, C).slab(-.09, 0, -.1, .09, .07, .13, .012)
    g.set(CERAMIC, [.93, .93, .9], K).slab(-.08, .07, -.09, .08, .08, .07, .004)
    g.set(CERAMIC, [.05, .05, .05], K)
    for (const x of [-.045, .045]) g.cyl([x, .035, .13], [x, .035, .147], .017, .015, 14)
    flask(g, r, 0, .08, -.01, 1.25)
    g.set(STEEL, CHROME, N).cyl([.11, 0, -.08], [.11, .42, -.08], .005, .005, 8).cyl([.11, .3, -.08], [.02, .3, -.02],
      .004, .004, 6)
    g.slab(.07, 0, -.13, .17, .012, -.02, .004)
    g.cyl([.016, .33, -.012], [.004, .11, -.01], .0025, .0025, 6)
  },
  balance(g, r) {
    g.set(CERAMIC, WHITE, C).slab(-.12, 0, -.13, .12, .06, .17, .012)
    g.set(CERAMIC, [.05, .06, .06], K).slab(-.06, .025, .168, .06, .05, .173, .001)
    g.set(STEEL, CHROME, N).lathe(0, .06, -.02, [[.01, 0], [.01, .02], [.055, .022], [.057, .026], [0, .026]], 20)
    for (const x of [-.1, .1]) {
      for (const z of [-.12, .08]) {
        g.slab(x - .004, .06, z - .004, x + .004, .29, z + .004, .001)
      }
    }
    g.slab(-.105, .29, -.125, .105, .298, .085, .001)
    g.set(CERAMIC, [.85, .8, .5], K).blob(.004, .088, -.018, .02, .008, .02, 9, .2)
  },
  burettes(g, r) {
    g.set(CERAMIC, [.9, .89, .84], K).slab(-.12, 0, -.06, .12, .015, .09, .003)
    g.set(STEEL, CHROME, N).cyl([0, .015, -.03], [0, .62, -.03], .0055, .0055, 8)
    for (const s of [-1, 1]) {
      const f = r.r(.3, .52)
      g.set(STEEL, CHROME, N).cyl([0, .42, -.03], [s * .06, .42, 0], .004, .004, 6)
      g.set(GLOW, r.pick(LIQ), G).cyl([s * .06, .2, 0], [s * .06, f, 0], .0075, .0075, 9, false)
      g.set(GLOW, GLASS, G).cyl([s * .06, f, 0], [s * .06, .62, 0], .0075, .0075, 9, false).cyl([s * .06, .13, 0], [
        s * .06,
        .2,
        0
      ], .002, .006, 7, false)
      g.set(CERAMIC, [.75, .7, .6], K).cyl([s * .06 - .018, .2, 0], [s * .06 + .018, .2, 0], .005, .005, 7)
      beaker(g, r, s * .06, .015, 0, .03, .07)
    }
  },
  meter(g, r, on) {
    const t = r.pick([[.6, .64, .6], [.72, .66, .5], [.4, .5, .55]])
    g.set(CERAMIC, t, C).slab(-.19, 0, -.14, .19, .2, .13, .018).slab(-.16, .2, -.1, .16, .212, .02, .005)
    g.set(CERAMIC, [.06, .065, .065], K).slab(-.165, .06, .125, .02, .175, .133, .004)
    g.set(SCREEN, on ? [1, 1, 1] : [.5, .5, .5], { ...G, ex: on ? r.i(1, 15) : 0 }).quad([-.155, .068, .1335], [.01,
      .068, .1335], [.01, .167, .1335], [-.155, .167, .1335], [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
    g.set(CERAMIC, [.05, .05, .05], K).cyl([.065, .13, .13], [.065, .13, .146], .021, .019, 16).cyl([.13, .13, .13], [
      .13,
      .13,
      .146
    ], .021, .019, 16)
    for (let i = 0; i < 4; i++) {
      g.set(CERAMIC, i ? [.85, .84, .78] : [.7, .14, .08], K).slab(.045 + i * .031, .055, .128, .068 + i * .031, .075,
        .138, .003)
    }
  },
  dishes(g, r) {
    for (let k = 0; k < 3; k++) {
      const x = -.11 + k * .11
      const n = r.i(1, 6)
      for (let i = 0; i < n; i++) {
        g.set(GLOW, [.09, .1, .09], G).lathe(x, i * .017, r.r(-.004, .004), [[.044, 0], [.045, .013], [.04, .015], [0,
          .015]], 18)
      }
      const y = n * .017 - .0015
      g.set(CERAMIC, r.pick([[.7, .55, .25], [.55, .6, .45], [.6, .3, .25]]), K).cyl([x, y, 0], [x, y + .0008, 0], .037,
        .037, 16)
      g.set(CERAMIC, [.9, .9, .8], K)
      for (let q = 0; q < 5; q++) {
        const a = r.r(0, 6.3)
        const R = r.r(0, .03)
        g.cyl([x + Math.cos(a) * R, y, Math.sin(a) * R], [x + Math.cos(a) * R, y + .002, Math.sin(a) * R], .004, .003,
          6)
      }
    }
  },
  notes(g, r) {
    g.set(PAPER, [1, .96, .84], { ...G, ex: 99 }).slab(-.15, 0, -.1, -.004, .012, .1, .002).slab(.004, 0, -.1, .15,
      .009, .1, .002)
    g.set(CERAMIC, [.12, .14, .28], K)
    for (let i = 0; i < 11; i++) {
      for (const s of [-1, 1]) {
        if (s < 0 || i < 6) {
          const L = r.r(.05, .115)
          const x = s < 0 ? -.14 : .018
          const y = s < 0 ? .0124 : .0094
          const z = -.08 + i * .015
          g.quad([x, y, z + .0011], [x + L, y, z + .0011], [x + L, y, z - .0011], [x, y, z - .0011], [0, 1, 0])
        }
      }
    }
    g.set(CERAMIC, [.75, .12, .07], K).push().move(.07, .014, .05).rotY(.5).cyl([-.07, 0, 0], [.06, 0, 0], .0042, .0042,
      7).cyl([.06, 0, 0], [.075, 0, 0], .0042, .001, 7).pop()
  }
}

const drawers = (...a) => made('iron', drawers_, a)

const drawers_ = (c, r, g, x0, x1, n) => {
  const t = c.tint2
  g.set(CERAMIC, t.map(v => v * .85), C).slab(x0, .1, .04, x1, .86, .07, .004).slab(x0, .1, .04, x0 + .018, .86, .53,
    .004).slab(x1 - .018, .1, .04, x1, .86, .53, .004).slab(x0, .1, .04, x1, .118, .53, .004)
  g.set(STEEL, [.4, .4, .4], N).slab(x0 + .03, 0, .08, x1 - .03, .1, .48, .004)
  const h = .735 / n
  const w = (x1 - x0) / 2 - .012
  const x = (x0 + x1) / 2
  for (let i = 0; i < n; i++) {
    const y = .12 + i * h
    const o = r.chance(.12) ? r.r(.06, .2) : 0
    const z = .53 + o
    const id = c.part([x, y + h / 2, z], 'slide', () => {
      g.push().move(x, y, z)
      g.set(CERAMIC, t, C).slab(-w, .004, 0, w, h - .004, .02, .005)
      g.set(CERAMIC, t.map(v => v * .7), C).slab(-w + .02, .02, -.42, w - .02, .028, 0, 0).slab(-w + .02, .02, -.42,
        -w + .028, h - .04, 0, 0).slab(w - .028, .02, -.42, w - .02, h - .04, 0, 0).slab(-w + .02, .02, -.42, w - .02,
          h - .04, -.412, 0)
      g.set(STEEL, CHROME, N).slab(-.06, h - .055, .02, .06, h - .045, .042, .003)
      g.set(PAPER, [1, .96, .85], { ...G, ex: 99 }).slab(-.045, h - .1, .02, .045, h - .07, .0212, 0)
      g.pop()
    }, { mv: [0, 0, .32 - o], at: [x, y + h / 2, z + .03], name: 'drawer' })
    c.stash([x, y + .05, .36 + o], id)
  }
}

const swivel = (g, r) => {
  g.set(STEEL, CHROME, N)
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5
    g.tube(
      curve([[0, .1, 0], [Math.cos(a) * .13, .085, Math.sin(a) * .13], [Math.cos(a) * .24, .05, Math.sin(a) * .24]], 6),
      .013,
      7
    ).cyl([Math.cos(a) * .24, .028, Math.sin(a) * .24 - .012], [Math.cos(a) * .24, .028, Math.sin(a) * .24 + .012],
      .027, .027, 10)
  }
  g.cyl([0, .08, 0], [0, .56, 0], .02, .016, 10)
  g.set(CERAMIC, r.pick([[.12, .13, .14], [.4, .12, .08], [.12, .28, .3]]), C).lathe(0, .56, 0, [[.05, 0], [.16, .01], [
    .18,
    .03
  ], [.175, .06], [.15, .075], [0, .065]], 24)
}

const cupboard = (...a) => made('iron', cupboard_, a)

// two laminate doors, bottles behind them. Same outline as a stack of drawers
const cupboard_ = (c, r, g, x0, x1, back = .86) => {
  const t = c.tint2
  const m = (x0 + x1) / 2
  const w = m - x0 - .006
  g.set(CERAMIC, t.map(v => v * .85), C).slab(x0, .1, .04, x1, back, .07, .004).slab(x0, .1, .04, x0 + .018, .86, .53,
    .004).slab(x1 - .018, .1, .04, x1, .86, .53, .004).slab(x0, .1, .04, x1, .118, .53, .004).slab(x0 + .018, .46, .07,
      x1 - .018, .476, .5, .002)
  g.set(STEEL, [.4, .4, .4], N).slab(x0 + .03, 0, .08, x1 - .03, .1, .48, .004)
  for (const y of [.118, .476]) {
    for (let x = x0 + .1; x < x1 - .08; x += r.r(.1, .2)) bottle(g, r, x, y, r.r(.25, .42))
  }
  for (const L of [1, 0]) {
    const hx = L ? x0 + .004 : x1 - .004
    const open = r.chance(.1)
    const a = open ? r.r(.3, 1.3) : 0
    const id = c.part([hx, .12, .53], 'door', () => {
      g.push().move(hx, .12, .53)
      if (open) g.rotY(L ? -a : a)
      const b = L ? 0 : -w
      g.set(CERAMIC, t, C).slab(b, 0, 0, b + w, .732, .02, .005)
      g.set(STEEL, CHROME, N)
      const h = L ? w - .05 : -w + .05
      g.slab(h - .006, .52, .02, h + .006, .66, .045, .003)
      g.pop()
    }, { to: open ? (L ? a : -a) : L ? -1.7 : 1.7, open, at: [hx + (L ? w / 2 : -w / 2), .5, .55], name: 'cupboard' })
    c.stash([hx + (L ? w / 2 : -w / 2), .13, .4], id)
  }
}

// the bench in the middle, worked at from both sides: a sink at one end, taps and bottles down the spine
export function island(c, a) {
  // the sink
  const { g } = c
  let seats = []
  c.g.loose(diceFor('laboratory', c.seed, 3, ...c.g.spot()), (_, r) => {
    const n = Math.max(2, Math.round(2 * a / .86))
    const w = 2 * a / n
    const on = c.lampState ? r.chance(.7) : 0
    const s0 = a - .6
    const s1 = a - .12
    for (const side of [0, 1]) {
      g.push().rotY(side * Math.PI)
      for (let i = 0; i < n; i++) {
        const x0 = -a + i * w
        const x1 = x0 + w
        const sink = side ? !i : i === n - 1
        const knee = !sink && (i + side) % 3 === 1
        if (sink) {
          cupboard(c, r, g, x0, x1, .64)
        } else if (!knee) {
          r.chance(.68) ? drawers(c, r, g, x0, x1, r.i(3, 4)) : cupboard(c, r, g, x0, x1)
        } else {
          g.set(CERAMIC, c.tint2.map(v => v * .8), C).slab(x0, .1, .03, x1, .86, .05, .003)
          seats.push([(x0 + x1) / 2, side])
        }
      }
      for (let x = -a + w * .5, i = 0; x < a - .8; x += w, i++) {
        const X = side ? -x : x
        const k = r.pick(['microscope', 'centrifuge', 'rack', 'stirrer', 'balance', 'burettes', 'meter', 'dishes',
          'notes', 'notes'])
        if (r.chance(.78)) {
          at(g, X + r.r(-.1, .1), .895, r.r(.34, .4), r.r(-.25, .25), () => TOOLS[k](g, r, on))
        }
      }
      g.pop()
    }
    g.set(CERAMIC, c.tint2, C)
    for (const x of [-a - .018, a]) g.slab(x, .1, -.55, x + .018, .86, .55, .004)
    g.set(STEEL, [.4, .4, .4], N)
    for (const x of [-a - .004, a - .01]) g.slab(x, 0, -.48, x + .014, .1, .48, .003)
    // four pieces round the hole
    g.set(CERAMIC, RESIN, C).slab(-a - .04, .86, -.62, s0, .895, .62, .008).slab(s1, .86, -.62, a + .04, .895, .62,
      .008).slab(s0, .86, -.62, s1, .895, -.2, .004).slab(s0, .86, .2, s1, .895, .62, .004)
    {
      const q = [[s0, -.2], [s1, -.2], [s1, .2], [s0, .2]]
      const d = .66
      const N1 = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]]
      g.set(CERAMIC, [.3, .31, .31], C)
      for (let i = 0; i < 4; i++) {
        const [A, B] = [q[i], q[(i + 1) % 4]]
        g.quad([A[0], d, A[1]], [B[0], d, B[1]], [B[0], .89, B[1]], [A[0], .89, A[1]], N1[i])
      }
      g.quad([s0, d, .2], [s1, d, .2], [s1, d, -.2], [s0, d, -.2], [0, 1, 0])
      g.set(STEEL, CHROME, N).lathe((s0 + s1) / 2, d, 0, [[.034, 0], [.034, .004], [.02, .002], [0, .001]], 16)
    }
    // the spine: gas, sockets, two shelves
    g.set(CERAMIC, WHITE, C).slab(-a + .1, .895, -.06, s0 - .08, .985, .06, .006)
    for (const side of [0, 1]) {
      g.push().rotY(side * Math.PI)
      for (let x = -a + .45; x < s0 - .3; x += .8) {
        const X = side ? -x : x
        g.set(CERAMIC, RESIN, K)
        for (const q of [-.035, .035]) {
          g.cyl([X + q, .94, .06], [X + q, .94, .063], .017, .017, 12)
        }
        g.set(STEEL, BRASS, N).cyl([X + .3, .94, .06], [X + .3, .94, .1], .013, .011, 10).cyl([X + .3, .94, .095], [
          X + .3,
          .925,
          .15
        ], .009, .006, 8)
        g.set(CERAMIC, [.8, .6, .1], K).slab(X + .275, .955, .078, X + .325, .967, .09, .003)
      }
      g.pop()
    }
    const e0 = -a + .2
    const e1 = s0 - .18
    for (let i = 0, m = Math.max(1, Math.round((e1 - e0) / 1.3)); i <= m; i++) {
      const x = e0 + (e1 - e0) * i / m
      g.set(STEEL, CHROME, N).cyl([x, .985, 0], [x, 1.62, 0], .011, .011, 10)
    }
    for (const y of [1.24, 1.52]) {
      g.set(CERAMIC, [.78, .8, .78], C).slab(e0 - .06, y, -.13, e1 + .06, y + .016, .13, .003)
      g.set(STEEL, CHROME, N)
      for (const z of [-.125, .125]) {
        g.cyl([e0 - .06, y + .05, z], [e1 + .06, y + .05, z], .004, .004, 6)
      }
      for (const z of [-.065, .065]) {
        for (let x = e0; x < e1; x += r.r(.1, .24)) {
          if (r.chance(y < 1.4 ? .7 : .45)) {
            const k = r.f()
            k < .75
              ? bottle(g, r, x, y + .016, z)
              : k < .88
              ? flask(g, r, x, y + .016, z, .85)
              : beaker(g, r, x, y + .016, z)
          }
        }
      }
    }
    for (const z of [-1, 1]) {
      const x = (s0 + s1) / 2 + z * .1
      g.set(STEEL, CHROME, N).cyl([x, .895, z * .27], [x, .92, z * .27], .022, .018, 14).tube(
        curve([[x, .9, z * .27], [x, 1.17, z * .27], [x, 1.23, z * .2], [x, 1.2, z * .12], [x, 1.13, z * .11]], 12),
        .0095,
        8
      ).cyl([x, .93, z * .27], [x + .06, .945, z * .27], .006, .005, 7)
    }
    seats = seats.filter((_, i) => i < 4 && r.chance(.8)).map((
      [x, side]
    ) => [side ? -x + r.r(-.15, .15) : x + r.r(-.15, .15), (side ? -1 : 1) * r.r(.76, .98)])
    for (const [x, z] of seats) at(g, x, 0, z, r.r(0, 6), () => swivel(g, r))
  })
  g.hit(0, .45, 0, a * 2 + .06, .9, 1.24)
  g.hit((-a + a - .78) / 2, 1.25, 0, 2 * a - .9, .7, .28)
  for (const [x, z] of seats) g.hit(x, .3, z, .34, .6, .34)
}

export const LAB = {
  labbench(c) { // two stacks of drawers, a place to sit between them, a shelf of bottles over it
    const { g } = c
    c.g.loose(diceFor('laboratory', c.seed, 0, ...c.g.spot()), (_, r) => {
      const s = r.chance(.5) ? 1 : -1
      const on = c.lampState ? r.chance(.7) : 0
      drawers(c, r, g, -1.2, -.62, r.i(3, 4))
      drawers(c, r, g, .62, 1.2, r.i(3, 4))
      g.set(CERAMIC, RESIN, C).slab(-1.23, .86, .02, 1.23, .895, .62, .008).slab(-1.23, .895, .02, 1.23, 1, .045, .004)
      g.set(CERAMIC, c.tint2.map(v => v * .85), C).slab(-.62, .74, .05, .62, .86, .07, .003)
      for (const x of [-1.05, 0, 1.05]) {
        g.set(STEEL, CHROME, N).slab(x - .012, 1, .03, x + .012, 1.72, .05, .002).slab(x - .008, 1.37, .05, x + .008,
          1.4, .21, .001).slab(x - .008, 1.65, .05, x + .008, 1.68, .21, .001)
      }
      for (const y of [1.4, 1.68]) {
        g.set(CERAMIC, [.78, .8, .78], C).slab(-1.18, y, .04, 1.18, y + .018, .23, .003)
        g.set(STEEL, CHROME, N).cyl([-1.18, y + .05, .225], [1.18, y + .05, .225], .004, .004, 6)
        for (let x = -1.1; x < 1.1; x += r.r(.08, .17)) {
          if (r.chance(y < 1.5 ? .8 : .55)) {
            const k = r.f()
            const z = r.r(.11, .16)
            k < .72
              ? bottle(g, r, x, y + .018, z)
              : k < .87
              ? flask(g, r, x, y + .018, z, .85)
              : beaker(g, r, x, y + .018, z)
          }
        }
      }
      for (const x of [-.55, .3, .95]) {
        g.set(CERAMIC, WHITE, C).slab(x - .07, .92, .044, x + .07, .985, .055, .003)
        g.set(CERAMIC, RESIN, K)
        for (const q of [-.035, .035]) {
          g.cyl([x + q, .952, .054], [x + q, .952, .057], .017, .017, 12)
        }
      }
      for (const x of [-.9, -.05]) {
        g.set(STEEL, BRASS, N).cyl([x, .895, .13], [x, .99, .13], .013, .011, 10).cyl([x, .98, .13], [x, .965, .2],
          .009, .006, 8)
        g.set(CERAMIC, r.pick([[.8, .6, .1], [.15, .35, .6]]), K).slab(x - .025, .99, .124, x + .025, 1.002, .136, .003)
      }
      const kinds = r.shuffle(['microscope', 'centrifuge', 'rack', 'stirrer', 'balance', 'burettes', 'meter', 'dishes'])
      ;[-.88, -.42, .42, .88].forEach((x, i) =>
        at(g, x + r.r(-.05, .05), .895, r.r(.31, .36), r.r(-.22, .22), () => TOOLS[kinds[i]](g, r, on))
      )
      at(g, r.r(-.04, .04), .895, .45, r.r(-.25, .25), () => TOOLS.notes(g, r))
      at(g, s * 1.12, .895, .5, 0, () => beaker(g, r, 0, 0, 0))
      at(g, r.r(-.2, .2), 0, r.r(.72, .95), r.r(0, 6), () => swivel(g, r))
    })
    g.hit(-.91, .47, .32, .6, .94, .62)
    g.hit(.91, .47, .32, .6, .94, .62)
    g.hit(0, .86, .32, 1.3, .12, .62)
    g.hit(0, 1.55, .13, 2.36, .36, .22)
    g.hit(0, .3, .84, .34, .6, .34)
    c.surf([.2, .9, .5])
    c.use('look', [0, 1.05, .6], { what: 'labbench', label: 'The bench' })
  },
  // the glass is up as far as an elbow. A lamp inside, and a pipe to somewhere that is not here
  fumehood(c) {
    const { g, H } = c
    const on = c.lampState(.75)
    c.g.loose(diceFor('laboratory', c.seed, 1, ...c.g.spot()), (_, r) => {
      const t = [.8, .81, .77]
      const W = .8
      drawers(c, r, g, -W, -.02, 2)
      drawers(c, r, g, .02, W, 2)
      g.set(CERAMIC, RESIN, C).slab(-W - .03, .86, .02, W + .03, .9, .78, .006)
      g.set(CERAMIC, t, C)
      for (const s of [-1, 1]) {
        g.slab(s * W - (s > 0 ? .13 : 0), .9, .02, s * W + (s > 0 ? 0 : .13), 2.15, .74, .01)
      }
      g.slab(-W, 1.86, .02, W, 2.35, .74, .012).slab(-W + .13, .9, .02, W - .13, 1.86, .04, .002)
      g.set(CERAMIC, t.map(v => v * .7), C)
      for (const y of [.98, 1.27, 1.56]) g.slab(-W + .15, y, .09, W - .15, y + .24, .1, .002)
      g.set(LAMP, on ? [.85, .95, 1] : [.1, .1, .1], { ...G, ex: on }).slab(-.5, 1.83, .3, .5, 1.858, .4, .006)
      const y = r.r(1.3, 1.5)
      g.set(STEEL, CHROME, N).slab(-W + .13, y, .7, W - .13, y + .03, .725, .004).slab(-W + .13, 1.84, .7, W - .13,
        1.86, .725, .002)
      for (const x of [-W + .13, -.012, W - .154]) g.slab(x, y, .7, x + .024, 1.86, .72, .002)
      g.set(CERAMIC, [.05, .05, .05], K).slab(-.12, y - .012, .725, .12, y + .012, .745, .005)
      g.set(STEEL, [.9, .9, .88], N).cyl([0, 2.35, .36], [0, H, .36], .15, .15, 24, false).lathe(0, 2.35, .36, [[.24,
        0], [.22, .03], [.15, .09]], 24).lathe(0, (2.35 + H) / 2, .36, [[.15, -.02], [.165, -.015], [.165, .015], [.15,
          .02]], 24)
      text(g, 'FUMES', 0, 2.1, .7525, .09, t, { ink: 1, pad: 0 })
      for (const [x, q] of [[-.735, [.15, .35, .6]], [.735, [.75, .55, .1]]]) {
        for (const v of [1.1, 1.22]) {
          g.set(STEEL, CHROME, N).cyl([x, v, .74], [x, v, .765], .014, .012, 10)
          g.set(CERAMIC, q, K).lathe(x, v - .009, .775, [[0, 0], [.026, 0], [.028, .009], [.026, .018], [0, .018]], 10)
        }
      }
      g.set(CERAMIC, on ? [.1, .5, .2] : [.05, .12, .07], K).cyl([.735, 1.4, .74], [.735, 1.4, .752], .016, .014, 12)
      at(g, -.38, .9, .36, .2, () => TOOLS.stirrer(g, r))
      at(g, .36, .9, .34, -.2, () => TOOLS.burettes(g, r))
      at(g, .02, .9, .42, .1, () => {
        flask(g, r, 0, 0, 0, 1.6)
        beaker(g, r, .13, 0, .08)
      })
      g.set(CERAMIC, [.2, .1, .03], K)
      for (let i = 0; i < 5; i++) {
        const x = r.r(-.2, .25)
        const z = r.r(.3, .6)
        const R = r.r(.02, .06)
        g.cyl([x, .9, z], [x, .9012, z], R, R, 14)
      }
    })
    if (on) c.lamp([0, 1.6, .85], [.55, .66, .7], on, 4)
    g.hit(0, .45, .39, 1.66, .9, .78)
    g.hit(0, 1.65, .37, 1.62, 1.5, .72)
    c.use('look', [0, 1.2, .8], { what: 'fumehood', label: 'Fume cupboard' })
  },
  incubator(c) { // still warm where there is power
    const { g } = c
    const on = c.lampState(.7)
    c.g.loose(diceFor('laboratory', c.seed, 2, ...c.g.spot()), (_, r) => {
      const t = r.pick([WHITE, [.62, .72, .7], [.8, .74, .6]])
      const W = .44
      const x0 = -W
      const open = r.chance(.75)
      const a = open ? r.r(.7, 1.9) : 0
      g.set(CERAMIC, t, C).slab(-W, .08, .02, W, .12, .6, .01).slab(-W, 1.78, .02, W, 2, .62, .02).slab(-W, .12, .02,
        -W + .05, 1.78, .6, .008).slab(W - .05, .12, .02, W, 1.78, .6, .008)
      g.set(STEEL, [1.1, 1.1, 1.08], N).slab(-W + .05, .12, .02, W - .05, 1.78, .06, 0)
      g.set(STEEL, [.4, .4, .4], N).slab(-W + .03, 0, .06, W - .03, .08, .56, .004)
      g.set(CERAMIC, [.05, .06, .06], K).slab(-.3, 1.84, .615, -.02, 1.94, .625, .003)
      text(g, on ? '37.0' : '--.-', -.16, 1.89, .6255, .075, [.02, .025, .02], { lamp: 1, ink: on ? 2 : 0, pad: 0 })
      g.set(CERAMIC, [.06, .06, .06], K).cyl([.12, 1.89, .62], [.12, 1.89, .64], .025, .022, 16).cyl([.24, 1.89, .62], [
        .24,
        1.89,
        .64
      ], .025, .022, 16)
      g.set(LAMP, on ? [1, .62, .3] : [.1, .09, .08], { ...G, ex: on }).slab(-.3, 1.755, .3, .3, 1.775, .36, .004)
      for (const y of [.42, .78, 1.12, 1.44]) {
        g.set(STEEL, CHROME, N)
        for (let i = 0; i < 9; i++) {
          g.cyl([-W + .05, y, .1 + i * .055], [W - .05, y, .1 + i * .055], .0035, .0035, 5, false)
        }
        for (let i = 0; i < 3; i++) {
          if (r.chance(.85)) {
            at(g, -.24 + i * .24, y + .004, .3, 0, () => {
              const k = r.f()
              if (k < .45) {
                g.push().basis([.7, 0, 0], [0, .9, 0], [0, 0, .9])
                TOOLS.dishes(g, r)
                g.pop()
              } else if (k < .7) {
                flask(g, r, 0, 0, 0, 1.1)
              } else {
                g.push().basis([.66, 0, 0], [0, 1, 0], [0, 0, 1])
                TOOLS.rack(g, r)
                g.pop()
              }
            })
          }
        }
      }
      g.set(CERAMIC, [.35, .45, .25], K)
      for (let i = 0; i < 6; i++) {
        g.blob(r.r(-.3, .3), .13, r.r(.15, .5), r.r(.03, .08), r.r(.008, .02), r.r(.03, .08), 9, .3)
      }
      const id = c.part([x0, .12, .61], 'door', () => {
        g.push().move(x0, .12, .61)
        if (open) g.rotY(-a)
        g.set(CERAMIC, t, C).slab(0, 0, 0, W * 2, 1.65, .055, .016)
        g.set(CERAMIC, [.13, .13, .13], K).slab(.03, .03, -.008, W * 2 - .03, 1.62, .004, .003)
        g.set(CERAMIC, [.8, .8, .75], C).slab(.06, .06, -.02, W * 2 - .06, 1.59, 0, .008).slab(.12, .14, -.028,
          W * 2 - .12, 1.51, -.01, .01)
        g.set(STEEL, CHROME, N).tube([[W * 2 - .07, .7, .055], [W * 2 - .07, .7, .1], [W * 2 - .07, 1.05, .1], [
          W * 2 - .07,
          1.05,
          .055
        ]], .01, 8)
        g.set(PAPER, [1, .96, .82], { ...G, ex: 99 }).slab(.22, 1.1, .055, .48, 1.42, .0565, 0)
        g.pop()
      }, { to: open ? a : -1.7, open, at: [0, 1, .64], name: 'cupboard' })
    })
    if (on) c.lamp([0, 1.1, .8], [.6, .36, .16], on, 3.5)
    g.hit(0, 1, .31, .9, 2, .6)
    c.use('look', [.2, 1.6, .7], { what: 'incubator', label: 'Warm cupboard' })
  }
}
