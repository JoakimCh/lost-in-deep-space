// The goods lift: a plank floor, bump boards, quilted pads on a rail to spare the walls, the operator's seat, and a
// dial over the gate whose hand shows the deck (World.deck).
// The cab must be the same on every deck, so everything here comes from the seed of the shaft and nothing from the
// deck.
import { M, plank } from './geo.js'
import { text } from './signs.js'
import { cushion } from './cushion.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC, CERAMIC, TIMBER, PAPER } = M
const NO = { rust: 0, grow: .06 }
const O = { rust: .35, grow: .08 }
const SWEEP = 1.32
export const needle = deck => (1 - 2 * deck / 59) * SWEEP // what the hand is turned by

export function cab({ c, g, W, D, H, T, inWall, seed, accent }) {
  const was = [g.rng, g.solid]
  const r = g.rng = diceFor('cab', seed)
  g.solid = false
  { // the floor: planks from the gate inwards, bolted down, one of them replaced by a plate
    const a = T + .22
    const n = 28
    const w = (W - 2 * a) / n
    const cut = [D * .42, D * .61]
    for (let i = 0; i < n; i++) {
      const x = a + i * w
      const m = cut[i & 1]
      for (const [z0, z1] of [[a, m], [m, D - a]]) {
        const tone = r.r(.62, .86) * (z0 === a ? .92 : 1)
        g.set(TIMBER, plank(r, [tone * 1.02, tone * .84, tone * .64], .94, 1.06), O)
        g.slab(x + .004, 0, z0 + .003, x + w - .004, .012, z1 - .003, .003)
      }
    }
    g.set(STEEL, [.85, .84, .8], O)
    for (const z of [a + .12, cut[0] - .1, cut[1] + .1, D - a - .12]) {
      for (let i = 0; i < n; i++) {
        g.cyl([a + (i + .5) * w, .012, z], [a + (i + .5) * w, .0145, z], .014, .012, 7)
      }
    }
    const x = a + 11 * w
    g.set(STEEL, [1, .98, .92], { rust: .5, grow: .05 }).slab(x, .012, 3.1, x + 3 * w, .017, 4.15, .002)
    for (const u of [.05, 3 * w - .05]) {
      for (const z of [3.16, 3.62, 4.09]) {
        g.cyl([x + u, .017, z], [x + u, .021, z], .015, .012, 8)
      }
    }
    // rings to tie things down
    for (const s of [0, 1]) {
      for (const z of [2, D / 2 + .3, D - 1.4]) {
        const X = s ? W - T - .3 : T + .3
        g.set(STEEL, [.9, .88, .84], O).slab(X - .07, .012, z - .05, X + .07, .02, z + .05, .002)
        g.tube(Array.from({ length: 13 }, (_, i) => {
          const q = i / 12 * 6.2832
          return [X + (s ? -1 : 1) * (.012 + .045 + Math.cos(q) * .045), .03, z + Math.sin(q) * .045]
        }), .008, 6)
      }
    }
  }
  for (const s of ['x0', 'x1', 'z1']) {
    inWall(s, len => {
      for (const y of [.17, .7]) {
        let x = T + .16
        while (x < len - T - .3) {
          const l = Math.min(r.r(2.1, 2.7), len - T - .16 - x)
          const t = r.r(.5, .72)
          g.set(TIMBER, plank(r, [t * 1.05, t * .82, t * .6], .94, 1.06), O)
          g.slab(x, y, T, x + l - .008, y + .17, T + .045, .008)
          g.set(STEEL, [.8, .8, .78], O)
          for (const u of [.12, l - .13]) {
            g.cyl([x + u, y + .085, T + .045], [x + u, y + .085, T + .053], .016, .013, 8)
          }
          x += l
        }
      }
    })
  }
  // the pads: five hooks each. One has come off three of them, and nobody has hung it up again
  inWall('z1', len => {
    const y0 = 2.06
    const z = T + .2
    const x0 = 1.15
    const w = 1.16
    g.set(STEEL, [1, .98, .92], O).cyl([x0 - .15, y0 + .05, z], [x0 + 4 * w + .25, y0 + .05, z], .014, .014, 9)
    for (const x of [x0 - .1, x0 + 2 * w + .05, x0 + 4 * w + .2]) {
      g.tube([[x, y0 + .05, T], [x, y0 + .05, z]], .012, 7)
    }
    for (let k = 0; k < 4; k++) {
      const X = x0 + k * (w + .03)
      const fell = k === 2
      const t = r.pick([[.2, .25, .33], [.23, .27, .3], [.3, .25, .2]])
      const L = r.r(1.62, 1.72)
      const ph = r.r(0, 6)
      const n0 = g.n
      const top = u =>
        fell
          ? y0 - .62 * Math.max(0, u - .28) ** .8 - .05 * Math.sin(Math.min(1, u / .3) * 3.14)
          : y0 - .022 * Math.abs(Math.sin(u * 4 * Math.PI))
      g.set(FABRIC, t, { rust: 0, grow: .1 }).sheet(32, 40, (u, v) => {
        const d = (1 - v) * L
        const q = Math.abs(Math.sin((u * w / .29 + d / .29) * 1.5708) * Math.sin((u * w / .29 - d / .29) * 1.5708))
        const hang = top(u) - d
        const low = Math.max(0, .02 - hang)
        return [X + u * w * (fell ? 1 - .1 * v * u : 1) + .012 * Math.sin(d * 3 + ph), Math.max(.02 + .02 * q, hang),
          z + .012 + .045 * q ** .4 + .028 * Math.sin(u * 7 + ph) * (1 - v) + low * .8 +
          (fell ? .05 * Math.sin(u * 11 + d * 2) * u : 0)]
      })
      for (let i = n0; i < g.n; i++) {
        g.uv[i * 2] *= 4
        g.uv[i * 2 + 1] *= 6
      }
      g.paint(n0, (u, v) => {
        const a = u / 4
        const d = (1 - v / 6) * L
        const q = Math.abs(Math.sin((a * w / .29 + d / .29) * 1.5708) * Math.sin((a * w / .29 - d / .29) * 1.5708))
        const k = .5 + .75 * Math.min(1, q * 3)
        return t.map(z => z * k)
      })
      g.set(FABRIC, t.map(v => v * .45), NO).tube(
        Array.from({ length: 17 }, (_, i) => [X + i / 16 * w, top(i / 16), z + .018]),
        .011,
        6
      )
      g.set(STEEL, [1.4, 1.2, .7], O)
      for (let i = 0; i < 5; i++) {
        const u = .03 + i * .235
        if (fell && i > 1) {
          g.tube(
            Array.from({ length: 8 },
              (_, q) => [X + u * w, y0 + .05 + Math.cos(q * .8) * .02, z + Math.sin(q * .8) * .02]),
            .003,
            5
          )
          continue
        }
        g.tube([[X + u * w, top(u) - .02, z + .03], [X + u * w, y0 + .07, z + .018], [X + u * w, y0 + .068, z - .012]],
          .0035, 5)
      }
    }
  })
  inWall('z0', len => {
    // sixty buttons, the ones people used worn yellow
    g.push().move(3.55, 0, T)
    g.set(PANEL, accent, { rust: .35, grow: .05 }).slab(-.3, .72, 0, .3, 1.98, .08, .02)
    g.set(STEEL, [.7, .7, .68], { rust: .2, grow: 0 }).slab(-.26, .76, .08, .26, 1.94, .086, .004)
    text(g, 'DECK', 0, 1.86, .088, .1, [.02, .025, .02], { ink: 2, width: .36 })
    for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 6; i++) {
        const x = -.2 + i * .08
        const y = .84 + j * .098
        const u = r.f() ** 2
        g.set(STEEL, [.5, .5, .5], NO).cyl([x, y, .086], [x, y, .09], .029, .029, 12)
        g.set(CERAMIC, [.8 - u * .1, .75 - u * .2, .64 - u * .3], { rust: 0, grow: 0, ex: 2 }).cyl([x, y, .09], [x, y,
          .1], .023, .021, 12)
      }
    }
    c.use('lift', [0, 1.35, .2])
    g.pop()
    // a seat that folds down, for whoever drove it
    g.push().move(4.5, 0, T)
    g.set(STEEL, [.9, .88, .84], O).slab(-.05, .3, 0, .05, .95, .02, .004).tube([[0, .34, .02], [0, .36, .1], [0, .47,
      .24]], .014, 8)
    g.cyl([0, .47, .24], [0, .495, .24], .13, .13, 18)
    g.hit(0, .28, .22, .38, .56, .4)
    g.push().move(0, .495, .24)
    g.set(CERAMIC, [.38, .11, .08], { rust: 0, grow: .06, ex: 4 })
    cushion(g, r, .36, .07, .34, { R: .03, sag: .025, split: 1 })
    g.pop()
    g.set(CERAMIC, [.38, .11, .08], { rust: 0, grow: .06, ex: 4 })
    g.push().move(0, .98, .015).rotX(1.5708)
    cushion(g, r, .34, .05, .2, { R: .022, sag: .012 })
    g.pop()
    c.use('seat', [0, .6, .3], { what: 'liftseat', f: [0, 0, 1] })
    g.set(TIMBER, plank(r, [.7, .55, .4], .95, 1.05), NO)
    g.slab(-.3, 1.46, 0, .3, 1.482, .15, .004)
    g.set(STEEL, [.9, .88, .84], O)
    for (const x of [-.24, .24]) g.tube([[x, 1.33, 0], [x, 1.45, .12]], .006, 5)
    g.set(CERAMIC, [.86, .88, .84], { rust: .15, grow: 0, ex: 2 }).lathe(-.16, 1.482, .075, [[0, 0], [.036, 0], [.04,
      .01], [.04, .082], [.037, .082], [.036, .012], [0, .01]], 18)
    g.tube(Array.from({ length: 9 }, (_, i) => [-.12 + Math.sin(i / 8 * 3.14) * .026, 1.5 + i / 8 * .046, .075]), .005,
      6)
    g.set(TIMBER, [.75, .3, .2], NO).slab(.02, 1.482, .02, .15, 1.502, .12, .003)
    g.set(PAPER, [.9, .84, .7], { rust: 0, grow: 0 }).slab(.024, 1.502, .024, .146, 1.514, .116, .002)
    g.pop()
    g.push().move(5.6, 1.6, T + .035)
    g.set(TIMBER, [.6, .44, .3], NO)
    for (const s of [-1, 1]) {
      g.slab(s * .17 - .014, -.23, 0, s * .17 + .014, .23, .02, .004).slab(-.184, s * .216 - .014, 0, .184,
        s * .216 + .014, .02, .004)
    }
    g.set(PAPER, [1, .93, .76], { rust: 0, grow: 0, ex: 1 }).slab(-.158, -.204, 0, .158, .204, .008, 0)
    c.use('look', [0, 0, .1], { what: 'liftcard', label: 'Inspection card' })
    g.pop()
    // the dial
    g.push().move(2, 2.72, T)
    const R = .46
    const at = (a, q, z) => [-Math.sin(a) * q, Math.cos(a) * q, z]
    const arc = (q, z, b = SWEEP + .16) => Array.from({ length: 25 }, (_, i) => at(b - i / 24 * 2 * b, q, z))
    g.set(CERAMIC, [.84, .79, .64], { rust: .2, grow: .03, ex: 4 }).sheet(28, 2,
      (u, v) => at((1 - 2 * u) * (SWEEP + .16), .13 + v * (R - .13), .016))
    g.set(STEEL, [1.5, 1.15, .6], O).tube(arc(R, .016), .017, 8).tube(arc(.13, .016), .012, 7)
    for (const s of [-1, 1]) {
      g.tube([at(s * (SWEEP + .16), .13, .016), at(s * (SWEEP + .16), R, .016)], .012, 7)
    }
    g.set(PANEL, [.05, .05, .05], NO)
    for (let k = 0; k < 60; k++) {
      const ten = k % 10 === 0 || k === 59
      g.push().rotZ(needle(k))
      g.slab(ten ? -.004 : -.0015, ten ? .335 : .37, .017, ten ? .004 : .0015, .395, .0195, 0)
      g.pop()
    }
    for (const k of [0, 10, 20, 30, 40, 50, 59]) {
      const [x, y] = at(needle(k), .285, 0)
      text(g, String(k), x, y, .019, .055, [.56, .52, .41], { ink: 1, pad: 0 })
    }
    c.turning([0, 0, .03], () => {
      g.set(PANEL, [.5, .06, .03], NO).slab(-.006, -.05, .028, .006, .36, .033, .001).slab(-.014, .1, .028, .014, .16,
        .033, .002)
    }, 'z', 'deck')
    g.set(STEEL, [1.5, 1.15, .6], O).cyl([0, 0, 0], [0, 0, .045], .035, .028, 16)
    g.pop()
  })
  // the way out through the roof
  {
    const x = 5
    const z = D - 2.55
    const w = .42
    g.set(STEEL, [.8, .78, .74], O)
    for (const s of [-1, 1]) {
      g.slab(x + s * w - .03, H - .035, z - w - .03, x + s * w + .03, H, z + w + .03, .004).slab(x - w, H - .035,
        z + s * w - .03, x + w, H, z + s * w + .03, .004)
    }
    g.set(PANEL, [.62, .6, .52], O).slab(x - w + .035, H - .018, z - w + .035, x + w - .035, H, z + w - .035, .004)
    g.set(STEEL, [1, .98, .92], O).tube([[x - .08, H - .018, z + .28], [x - .08, H - .06, z + .28], [x + .08, H - .06,
      z + .28], [x + .08, H - .018, z + .28]], .009, 7)
    for (const s of [-1, 1]) {
      g.cyl([x + s * .2, H - .024, z - w + .02], [x + s * .2 + .1, H - .024, z - w + .02], .014, .014, 8)
    }
  }
  g.rng = was[0]
  g.solid = was[1]
}
