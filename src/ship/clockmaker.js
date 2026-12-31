// The table in the middle of the clock room, where somebody came to set and mend them: a movement in pieces on green
// baize, every part in its own dish, and a chair pushed back.
// `clocktable` stands anywhere on y = 0, its long side along x, worked at from +z. Own dice (stream 365). Fitting the
// wheels is in src/game/deeds.js.
import { M } from './geo.js'
import { chair } from './household.js'
import { leg } from './turner.js'
import { openbook, banker } from './reading.js'
import { dial } from './clocks.js'
import { diceFor } from '../lib/chance.js'

const { TIMBER, FABRIC, STEEL, CERAMIC, GLOW } = M
const TAU = Math.PI * 2
const W = { rust: 0, grow: .04 }
const N = { rust: .08, grow: .02 }
const C = { rust: 0, grow: .03, ex: 2 }
const SHINE = [CERAMIC, [.8, .5, .14], C]
const GREY = [CERAMIC, [.55, .56, .6], C]
const BLUED = [.12, .2, .55]
const OAK = [.5, .3, .17]

// lies flat: a rim with teeth, five spokes and a hub, all of it seen from above
function cog(g, x, y, z, R, n, t = .003) {
  const at = (a, q, h) => [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q]
  const flat = (a, b, q0, q1) => g.quad(at(b, q0, t), at(a, q0, t), at(a, q1, t), at(b, q1, t), [0, 1, 0])
  const k = 20
  for (let i = 0; i < k; i++) {
    const a = i / k * TAU
    const b = (i + 1) / k * TAU
    flat(a, b, R * .7, R * .9)
    g.quad(at(a, R * .9, 0), at(a, R * .9, t), at(b, R * .9, t), at(b, R * .9, 0), null)
  }
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU
    const w = TAU / n * .27
    flat(a - w, a + w, R * .9, R)
  }
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU
    g.quad(at(a + .5, R * .14, t), at(a - .5, R * .14, t), at(a - .07, R * .72, t), at(a + .07, R * .72, t), [0, 1, 0])
  }
  g.cyl([x, y, z], [x, y + t * 2.6, z], R * .17, R * .15, 10)
}

export function clocktable(c, x, z, turn, h, m) {
  const { g } = c
  const r = diceFor('clockmaker', c.seed)
  const A = .62
  const B = .34
  const Y = .745
  g.own(r)
  g.push().move(x, 0, z).rotY(turn)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      g.push().move(s * (A - .06), .74, q * (B - .06)).rotZ(-Math.PI / 2)
      g.set(TIMBER, OAK, W)
      leg(g)
      g.pop()
    }
  }
  g.set(TIMBER, OAK.map(v => v * .85), W).slab(-A + .07, .63, -B + .045, A - .07, .72, -B + .065, .003).slab(-A + .07,
    .63, B - .065, A - .07, .72, B - .045, .003)
  for (const s of [-1, 1]) {
    g.slab(s * (A - .055) - .01, .63, -B + .07, s * (A - .055) + .01, .72, B - .07, .003)
  }
  // a low edge, so that nothing rolls off
  g.set(TIMBER, OAK, W).slab(-A, .72, -B, A, Y, B, .007)
  for (const [a, b, d, e] of [[-A, -B, A, -B + .012], [-A, -B, -A + .012, .1], [A - .012, -B, A, .1]]) {
    g.slab(a, Y, b, d, Y + .028, e, .003)
  }
  g.set(FABRIC, [.12, .34, .2], W).slab(-.33, Y, -.2, .3, Y + .003, .27, .001)
  const y = Y + .003
  // the movement: the lower plate with its pillars, three wheels in place, the upper plate laid beside it
  const px = -.1
  const pz = .02
  g.set(...SHINE).slab(px - .075, y, pz - .095, px + .075, y + .004, pz + .095, .001)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      g.cyl([px + s * .062, y, pz + q * .082], [px + s * .062, y + .04, pz + q * .082], .005, .004, 8)
    }
  }
  cog(g, px - .012, y + .008, pz + .038, .04, 26)
  cog(g, px + .03, y + .015, pz - .012, .03, 20)
  g.set(...GREY)
  cog(g, px - .018, y + .012, pz - .05, .026, 16)
  g.set(...GREY).cyl([px + .035, y + .004, pz + .06], [px + .035, y + .03, pz + .06], .024, .024, 16)
  g.push().move(.14, y, .03).rotY(r.r(-.4, .4))
  g.set(...SHINE).slab(-.075, 0, -.095, .075, .004, .095, .001)
  g.set(CERAMIC, [.03, .03, .03], C)
  for (const [a, b, q] of [[-.012, .038, .006], [.03, -.012, .005], [-.018, -.05, .005], [.035, .06, .007], [.062, .082,
    .004], [-.062, .082, .004], [.062, -.082, .004], [-.062, -.082, .004]])
  {
    g.cyl([a, .004, b], [a, .0046, b], q, q, 8)
  }
  g.pop()
  const on = c.lampState(.8)
  g.push().move(.17, Y, -.245)
  banker(g, on)
  g.pop()
  // four dishes with what is still to go in
  for (let i = 0; i < 4; i++) {
    const X = -.255 + i * .082 + r.r(-.006, .006)
    const Z = -.255
    g.set(CERAMIC, [1.05, 1.03, .95], C).lathe(X, Y, Z, [[.022, 0], [.034, .013], [.032, .014], [.021, .004], [0,
      .004]], 16)
    if (i < 2) {
      g.set(...(i ? GREY : SHINE))
      cog(g, X, Y + .005, Z, .017 - i * .003, 12, .002)
    } else {
      g.set(...(i > 2 ? [CERAMIC, BLUED, C] : SHINE))
      for (let q = 0; q < 7; q++) {
        const a = r.r(0, TAU)
        const d = r.r(0, .014)
        g.cyl([X + Math.cos(a) * d, Y + .005, Z + Math.sin(a) * d], [X + Math.cos(a) * d, Y + .009,
          Z + Math.sin(a) * d], .0028, .0028, 6)
      }
    }
  }
  // screwdrivers in a row, tweezers, a loupe, a bottle of oil with its pin
  for (let i = 0; i < 5; i++) {
    const X = .335 + i * .024
    const L = .05 + i * .012
    const a = r.r(-.08, .08)
    g.push().move(X, Y + .006, .1).rotY(a)
    g.set(...SHINE).cyl([0, 0, .0], [0, 0, .055], .0052, .0052, 8).cyl([0, 0, .055], [0, 0, .062], .0065, .0065, 8)
    g.set(STEEL, [1.2, 1.2, 1.25], N).cyl([0, 0, 0], [0, 0, -L], .0024, .0018, 6)
    g.pop()
  }
  g.set(STEEL, [1.3, 1.3, 1.35], N)
  for (const s of [-1, 1]) {
    g.quad([.055 + s * .001, y + .003, .215], [.055 + s * .006, y + .003, .215], [.17 + s * .004, y + .003, .235], [.17,
      y + .003, .235], [0, 1, 0]).quad([.17, y + .003, .235], [.17 + s * .004, y + .003, .235], [.055 + s * .006,
        y + .003, .215], [.055 + s * .001, y + .003, .215], [0, 1, 0])
  }
  g.set(CERAMIC, [.03, .03, .032], C).lathe(-.24, y, .19, [[.021, 0], [.017, .02], [.013, .034], [.01, .034], [.014,
    .018], [.017, .002]], 16)
  g.set(GLOW, [.03, .04, .045], { rust: 0, grow: 0 }).cyl([-.24, y + .012, .19], [-.24, y + .013, .19], .014, .014, 14)
  g.set(CERAMIC, [.34, .2, .06], C).lathe(-.52, Y, .16, [[.017, 0], [.018, .03], [.008, .04], [.007, .05], [0, .05]],
    14)
  g.set(CERAMIC, [.03, .03, .03], C).cyl([-.52, Y + .05, .16], [-.52, Y + .062, .16], .009, .008, 10)
  // the face and the hands, waiting, and the book where they are all written down
  g.push().move(-.45, Y + .006, -.12).rotX(-Math.PI / 2).rotZ(r.r(-.5, .5))
  dial(g, r, 0, 0, 0, .1, h, m)
  g.pop()
  g.push().move(.445, Y + .002, -.19).rotY(-.1)
  openbook(g, r)
  g.pop()
  g.pop()
  g.back()
  g.push().move(x, 0, z).rotY(turn)
  g.hit(0, .38, 0, A * 2, .76, B * 2)
  c.use('look', [0, .8, .1], { what: 'clocktable', label: 'A clock in pieces' })
  c.surf([.3, Y, .27])
  if (on) c.lamp([.17, 1.32, -.1], [.62, .42, .2], on, 4.5)
  g.push().move(.08, 0, .62).rotY(Math.PI + .35)
  {
    const w = [g.solid, g.rng]
    g.solid = false
    g.rng = r
    chair(g, r, OAK.map(v => v * .9))
    ;[g.solid, g.rng] = w
  }
  g.hit(0, .3, 0, .38, .6, .38)
  g.pop()
  g.pop()
}
