// The fronts of the cabinets in the data halls: registers with a lamp for every bit, drives with their packs of discs,
// shelves of plug-in cards, and reels of tape.
// The current frame has the cabinet's face at z = 0; the opening runs from x -.5 to .5 and from y 1.1 to 2.2.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, LAMP } = M
const N = { rust: .1, grow: .05 }
const C = { rust: .12, grow: .08, ex: 4 }
const OFF = [.13, .075, .05]
const TAU = Math.PI * 2
const SAY = ['ADDRESS', 'CONTENTS', 'COUNTER', 'STEP', 'CHANNEL', 'PARITY', 'STORE', 'INDEX']
const NEON = [[1, .32, .08], [1, .32, .08], [1, .62, .2], [.3, 1, .5]]

const dot = (g, r, x, y, z, w, h, col, on, ex) =>
  g.set(LAMP, on ? col : OFF, { rust: 0, grow: 0, ex: on ? ex ?? r.pick([1, 1, r.i(2, 250), r.i(2, 250)]) : 0 }).quad([
    x - w,
    y - h,
    z
  ], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], [0, 0, 1])

const plate = (g, x0, y0, x1, y1, z, t, o = C) => g.set(CERAMIC, t, o).slab(x0, y0, 0, x1, y1, z, .003)

// four words of sixteen bits, and the row of switches that set them
function registers(c, g, r, live) {
  const face = r.pick([[.07, .075, .08], [.3, .3, .28], [.09, .12, .15]])
  const neon = r.pick(NEON)
  const dark = face[0] < .2
  const ink = dark ? 0 : 1
  const words = r.shuffle(SAY.slice())
  plate(g, -.49, 1.11, .49, 2.19, .014, face)
  for (let j = 0; j < 4; j++) {
    const y = 2.06 - j * .175
    text(g, words[j], -.33, y + .05, .0148, .03, face.map(v => dark ? v * .55 : v * .9), { ink, pad: 0 })
    g.set(CERAMIC, face.map(v => v * .35), C)
    for (let q = 0; q < 4; q++) {
      g.quad([-.455 + q * .232, y - .034, .0148], [-.255 + q * .232, y - .034, .0148], [-.255 + q * .232, y + .024,
        .0148], [-.455 + q * .232, y + .024, .0148], [0, 0, 1])
    }
    const busy = r.f()
    for (let i = 0; i < 16; i++) {
      dot(g, r, -.427 + (i >> 2) * .232 + (i & 3) * .048, y - .005, .0156, .0095, .0125, neon,
        live && r.chance(.25 + busy * .4))
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = -.427 + (i >> 2) * .232 + (i & 3) * .048
    const up = r.chance(.3)
    g.set(CERAMIC, (i >> 2) % 2 ? [.62, .6, .54] : [.42, .13, .07], C).push().move(x, 1.36, .016).rotX(up ? .35 : -.35)
    g.slab(-.016, -.034, -.006, .016, .034, .012, 0)
    g.pop()
  }
  for (const [x, col] of [[-.4, [.2, 1, .3]], [-.32, [1, .2, .08]]]) {
    dot(g, r, x, 1.2, .0156, .016, .016, col, live && (col[0] < .5 || r.chance(.2)), 1)
  }
  for (const x of [.12, .25]) {
    g.set(CERAMIC, [.05, .05, .055], C).cyl([x, 1.2, .014], [x, 1.2, .042], .032, .027, 16)
    const a = r.r(-2, 2)
    g.set(CERAMIC, [.8, .78, .7], C).push().move(x, 1.2, .0428).rotZ(a).quad([-.003, .004, 0], [.003, .004, 0], [.003,
      .025, 0], [-.003, .025, 0], [0, 0, 1]).pop()
  }
  g.set(STEEL, [1.4, 1.35, 1.2], N).cyl([.4, 1.2, .014], [.4, 1.2, .026], .024, .022, 14)
  g.set(STEEL, [.2, .2, .2], N).quad([.396, 1.186, .0265], [.404, 1.186, .0265], [.404, 1.214, .0265], [.396, 1.214,
    .0265], [0, 0, 1])
}

// two drawers; behind the smoked window the discs, one above the other
function drives(c, g, r, live, body) {
  for (let j = 0; j < 2; j++) {
    const y = 1.13 + j * .54
    const on = live && r.chance(.75)
    const P = r.pick([body, [.6, .58, .52]])
    g.set(CERAMIC, P, { rust: .25, grow: .15, ex: 4 })
    for (const [a, b, d, e] of [[-.49, 0, .49, .1], [-.49, .43, .49, .51], [-.49, .1, -.43, .43], [.17, .1, .49,
      .43]])
    {
      g.slab(a, y + b, 0, d, y + e, .045, .005)
    }
    g.set(CERAMIC, [.012, .013, .016], C).quad([-.43, y + .1, .004], [.17, y + .1, .004], [.17, y + .43, .004], [-.43,
      y + .43, .004], [0, 0, 1])
    // the platters
    const n0 = g.n
    const k = 5
    g.set(STEEL, [1, 1, 1], { rust: .06, grow: 0 }).sheet(g.low ? 16 : 10, k * 4, (u, v) => {
      const a = (u - .5) * 3
      const t = v * k % 1
      const R = t < .5 ? .25 : .2
      return [-.13 + Math.sin(a) * R, y + .15 + v * .22, .006 + Math.cos(a) * R * .11]
    })
    if (!g.low) g.paint(n0, (u, v) => v * k % 1 < .5 ? [1.1, .75, .45] : [.12, .12, .13])
    g.set(STEEL, [1.2, 1.2, 1.15], N).slab(-.2, y + .045, .045, .2, y + .065, .07, .005)
    text(g, 'DISC ' + (j + 1 + r.i(0, 3) * 2), .33, y + .37, .0455, .036, P, { ink: 1, pad: .1 })
    for (const [i, col] of [[0, [.25, 1, .4]], [1, [1, .7, .2]], [2, [1, .22, .08]]]) {
      const x = .24 + i * .088
      plate(g, x - .034, y + .235, x + .034, y + .3, .056, [.1, .1, .1])
      dot(g, r, x, y + .267, .0566, .026, .024, col, on && (i === 0 || i === 1 && r.chance(.7)), i ? undefined : 1)
    }
    g.set(CERAMIC, [.05, .05, .055], C).cyl([.33, y + .165, .045], [.33, y + .165, .07], .03, .026, 14)
  }
}

// three shelves of boards, each on its own little lever; somebody has borrowed a few
function cards(c, g, r, live) {
  g.set(CERAMIC, [.02, .02, .022], C).quad([-.5, 1.1, .0125], [.5, 1.1, .0125], [.5, 2.2, .0125], [-.5, 2.2, .0125], [0,
    0, 1])
  const T = r.pick([[.34, .35, .33], [.12, .2, .16], [.27, .29, .31]])
  const mark = r.pick([[.5, .12, .06], [.55, .42, .1], [.1, .25, .35]])
  for (let j = 0; j < 3; j++) {
    const y = 1.13 + j * .355
    g.set(STEEL, [.9, .9, .88], N)
    for (const v of [y, y + .31]) g.slab(-.49, v, .012, .49, v + .018, .034, .002)
    let x = -.47
    while (x < .43) {
      const w = r.chance(.2) ? .092 : .043
      if (x + w > .475) break
      const X1 = x + w - .004
      const gone = r.chance(.09)
      const out = r.chance(.05) ? .09 : 0
      const a = y + .022
      const b = y + .306
      if (!gone) {
        const z = .026 + out
        const col = r.chance(.12) ? mark : T
        g.set(CERAMIC, col, C)
        if (out) {
          g.slab(x, a, .012, X1, b, z, 0)
        } else {
          g.quad([x, a, z], [X1, a, z], [X1, b, z], [x, b, z], [0, 0, 1])
        }
        g.set(CERAMIC, [.62, .6, .54], C).quad([x + .008, b - .05, z + .006], [X1 - .008, b - .05, z + .006], [
          X1 - .008,
          b - .012,
          z + .001
        ], [x + .008, b - .012, z + .001], null).quad([x + .008, b - .05, z], [X1 - .008, b - .05, z], [X1 - .008,
          b - .05, z + .006], [x + .008, b - .05, z + .006], [0, -1, 0])
        const m = (x + X1) / 2
        const k = r.i(1, 3)
        for (let q = 0; q < k; q++) {
          dot(g, r, m, a + .03 + q * .026, z + .0007, .005, .007, r.pick([[.25, 1, .4], [.25, 1, .4], [1, .6, .15]]),
            live && !out && r.chance(.6))
        }
        if (w > .06) {
          for (let q = 0; q < 4; q++) {
            g.set(STEEL, [1.5, 1.2, .6], N).quad([m - .008, a + .13 + q * .025, z + .0008], [m + .008,
              a + .13 + q * .025, z + .0008], [m + .008, a + .142 + q * .025, z + .0008], [m - .008,
              a + .142 + q * .025, z + .0008], [0, 0, 1])
          }
        }
      }
      x += w
    }
  }
}

// two reels, the tape down into its two loops and past the head
function reels(c, g, r, live, body, spin) {
  const full = r.r(.35, .95)
  const Y = 1.86
  plate(g, -.49, 1.11, .49, 2.19, .012, [.16, .165, .17])
  // the flange is three wide spokes and a rim, the tape shows between them
  for (const q of [-.245, .245]) {
    const pack = .08 + .115 * (q < 0 ? full : 1.15 - full)
    const a0 = r.r(0, 6)
    const draw = () => {
      g.push().move(q, Y, 0)
      g.set(RUBBER, [.7, .4, .25], { rust: 0, grow: 0 }).cyl([0, 0, .022], [0, 0, .038], pack, pack, g.low ? 20 : 26)
      g.set(CERAMIC, [.5, .5, .48], { rust: .15, grow: .04, ex: 4 })
      const ring = (R0, R1, z, a, b, n) => {
        for (let i = 0; i < n; i++) {
          const s = a + (b - a) * i / n
          const e = a + (b - a) * (i + 1) / n
          g.quad([Math.cos(s) * R0, Math.sin(s) * R0, z], [Math.cos(s) * R1, Math.sin(s) * R1, z], [Math.cos(e) * R1,
            Math.sin(e) * R1, z], [Math.cos(e) * R0, Math.sin(e) * R0, z], [0, 0, 1], [s, 0, s, .1, e, .1, e, 0])
        }
      }
      ring(.188, .218, .045, 0, TAU, 30)
      ring(.0, .085, .045, 0, TAU, 15)
      for (let i = 0; i < 3; i++) {
        ring(.08, .19, .045, a0 + i * TAU / 3, a0 + i * TAU / 3 + .75, 4)
      }
      g.cyl([0, 0, .0135], [0, 0, .02], .218, .218, 30)
      g.set(CERAMIC, [.05, .05, .055], C).cyl([0, 0, .044], [0, 0, .062], .042, .038, 16)
      g.set(CERAMIC, r.pick([[.5, .12, .06], [.6, .45, .1], [.12, .3, .4]]), C)
      ring(.05, .07, .0458, a0 + 1, a0 + 1.8, 4)
      g.pop()
    }
    if (spin && live) {
      c.turning([q, Y, .03], draw, 'z', q < 0 ? 13 : 17)
    } else {
      draw()
    }
  }
  g.set(CERAMIC, [.62, .6, .55], C).slab(-.13, 1.37, .012, .13, 1.55, .055, .012)
  g.set(STEEL, [1.4, 1.4, 1.4], N).slab(-.05, 1.4, .055, .05, 1.52, .062, .003)
  for (const [x, y] of [[-.42, 1.62], [.42, 1.62], [-.2, 1.44], [.2, 1.44]]) {
    g.cyl([x, y, .012], [x, y, .055], .017, .017, 12)
  }
  // vacuum columns
  for (const s of [-1, 1]) {
    g.set(CERAMIC, [.015, .016, .018], C).quad([s * .31 - .075, 1.13, .0128], [s * .31 + .075, 1.13, .0128], [
      s * .31 + .075,
      1.6,
      .0128
    ], [s * .31 - .075, 1.6, .0128], [0, 0, 1])
    g.set(STEEL, [1.1, 1.1, 1.1], N)
    for (const e of [-.08, .076]) {
      g.slab(s * .31 + e, 1.13, .012, s * .31 + e + .004, 1.6, .04, 0)
    }
    const low = r.r(1.17, 1.36)
    g.set(CERAMIC, [.13, .08, .05], { rust: 0, grow: 0, ex: 2 }).tube(
      curve([[s * .437, 1.8, .034], [s * .437, 1.62, .034], [s * .378, 1.56, .034], [s * .372, low + .06, .034], [
        s * .31,
        low,
        .034
      ], [s * .248, low + .06, .034], [s * .235, 1.44, .034], [s * .2, 1.427, .034], [s * .12, 1.46, .05], [0, 1.46,
        .065]], 18),
      .0035,
      4
    )
  }
  for (let i = 0; i < 4; i++) {
    dot(g, r, -.1 + i * .066, 1.24, .0128, .022, .014, [[.25, 1, .4], [1, .7, .2], [1, .7, .2], [1, .22, .08]][i],
      live && (i === 0 || i < 3 && r.chance(.4)), 1)
  }
  text(g, 'TAPE ' + r.i(1, 9), 0, 1.175, .0126, .034, [.06, .062, .065], { ink: 0, pad: .2 })
}

export function front(...a) {
  return made('iron', front_, a)
}

function front_(c, i, j, s, { live, tape, body, spin }) {
  const { g } = c
  const r = diceFor('mainframe', c.seed, i, j, s)
  const was = g.rng
  g.rng = r
  g.set(STEEL, [1.1, 1.1, 1.1], N)
  for (const [a, b, e, h] of [[-.53, 1.07, .53, 1.1], [-.53, 2.2, .53, 2.23], [-.53, 1.1, -.5, 2.2], [.5, 1.1, .53,
    2.2]])
  {
    g.slab(a, b, 0, e, h, .035, .006)
  }
  ;(tape
    ? reels
    : r.weighted
    ? { registers, drives, cards }[r.weighted({ registers: 3, drives: 2, cards: 3 })]
    : registers)(c, g, r, live, body, spin)
  g.rng = was
}
