// The wood lathe: cast iron, painted once, with a table leg still between its centres. Free-standing, worked at from
// +z. Own dice (stream 319).
import { made } from './made.js'
import { M, plank } from './geo.js'
import { spin } from './shared.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TIMBER } = M
const TAU = Math.PI * 2
const NO = { rust: 0, grow: 0 }
const BARE = { rust: .22, grow: .03 }
const K = { rust: 0, grow: .03, ex: 2 }
const IRON = [.62, .63, .62]
const BLACK = [.05, .05, .055]

// a casting along x with a round back: rows of [x, half width, height], standing on y
const casting = (g, y, rows, n = 14) => {
  const P = ([x, w, h], v) => {
    const a = .004 + v * (Math.PI - .008)
    const c = Math.cos(a)
    const s = Math.sin(a)
    return [x, y + h * s ** .45, w * Math.sign(c) * Math.abs(c) ** .45]
  }
  const at = u => {
    const q = Math.min(rows.length - 1.0001, u * (rows.length - 1))
    const i = q | 0
    const f = q - i
    return rows[i].map((v, k) => v + (rows[i + 1][k] - v) * f)
  }
  g.sheet(rows.length - 1, n, (u, v) => P(at(u), v))
  for (const e of [0, 1]) {
    const R = rows[e ? rows.length - 1 : 0]
    const m = [R[0], y + R[2] * .4, 0]
    g.sheet(n, 1, (u, v) => {
      const p = P(R, e ? u : 1 - u)
      const k = .02 + v * .98
      return p.map((q, i) => m[i] + (q - m[i]) * k)
    })
  }
}

// round things lying along x: rows of [x, radius]
const round = (g, n, rows) => {
  g.push().rotZ(-Math.PI / 2)
  for (let i = 1; i < rows.length; i++) {
    spin(g, n, [[rows[i - 1][1], rows[i - 1][0]], [rows[i][1], rows[i][0]]])
  }
  g.pop()
}

// a table leg, 0.74 m: square where the rails go in, then a bead, a vase and a long taper
export const leg = g => {
  g.slab(0, -.034, -.034, .15, .034, .034, .003)
  const R = q =>
    q < .06
      ? .02 + .013 * Math.sin(q / .06 * Math.PI)
      : q < .12
      ? .021 + .007 * Math.sin((q - .06) / .06 * Math.PI)
      : q < .46
      ? .021 + .013 * Math.sin(((q - .12) / .34) ** .7 * Math.PI)
      : q < .54
      ? .021 + .009 * Math.sin((q - .46) / .08 * Math.PI)
      : q < .92
      ? .029 - .011 * (q - .54) / .38
      : .018 + .008 * Math.sin((q - .92) / .08 * Math.PI)
  g.sheet(g.low ? 60 : 44, 14, (u, v) => {
    const r = R(u)
    const a = -v * TAU
    return [.15 + u * .59, Math.sin(a) * r, Math.cos(a) * -r]
  }, .59)
}

const wheel = (g, x, y, R) => { // a hand wheel, its axle along x
  g.push().move(x, y, 0)
  g.set(STEEL, IRON, BARE).tube(
    Array.from({ length: 25 }, (_, i) => [.03, Math.sin(i * TAU / 24) * R, Math.cos(i * TAU / 24) * R]),
    .0115,
    8
  ).cyl([-.03, 0, 0], [.042, 0, 0], .022, .02, 14)
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + .4
    g.tube([[.015, Math.sin(a) * .015, Math.cos(a) * .015], [.03, Math.sin(a) * R, Math.cos(a) * R]], .009, 6)
  }
  const a = .4
  g.set(CERAMIC, BLACK, K).push().move(.03, Math.sin(a) * R, Math.cos(a) * R)
  round(g, 12, [[0, .008], [.02, .013], [.055, .015], [.075, .009], [.078, .001]])
  g.pop()
  g.pop()
}

export function turner(...a) {
  return made('iron', turner_, a)
}

function turner_(c) {
  const { g } = c
  const r = diceFor('lathe', c.seed, ...g.spot())
  const t = r.pick([[.2, .33, .27], [.3, .38, .44], [.46, .45, .38], [.36, .14, .1]])
  const P = { rust: .4, grow: .1, ex: 4 }
  const Y = 1.14
  const B = .9
  const x0 = -.72
  const x1 = .36
  g.own(r)
  // two hollow pedestals on feet, a door in the left one with the motor behind its louvres
  for (const [x, w] of [[-.93, .27], [.98, .2]]) {
    g.set(CERAMIC, t, P)
    g.slab(x - w, 0, -.29, x + w, .07, .29, .012)
    g.sheet(16, 5, (u, v) => {
      const a = u * TAU
      const q = 1 - .2 * Math.sin(v * Math.PI) ** 1.4
      const C = Math.cos(a)
      const Z = Math.sin(a)
      return [x + w * .93 * q * Math.sign(C) * Math.abs(C) ** .3, .06 + v * .76,
        -.25 * q * Math.sign(Z) * Math.abs(Z) ** .3]
    })
    g.slab(x - w, .8, -.26, x + w, .84, .26, .01)
  }
  g.set(CERAMIC, t.map(v => v * .8), P)
  for (let i = 0; i < 5; i++) {
    g.push().move(-.93, .3 + i * .035, .212).rotX(-.5).slab(-.13, 0, 0, .13, .022, .004, .001).pop()
  }
  g.set(CERAMIC, [.72, .66, .5], K).slab(-1.02, .6, .215, -.84, .7, .226, .003)
  g.set(CERAMIC, BLACK, K)
  for (let i = 0; i < 4; i++) {
    g.slab(-1.005, .615 + i * .019, .226, -1.005 + r.r(.08, .14), .621 + i * .019, .2266, 0)
  }
  // the bed: two ways with a slot between, ribs under it
  g.set(CERAMIC, t, P)
  for (const z of [-1, 1]) {
    g.slab(-1.2, .8, z * .11 - .045, 1.2, B - .014, z * .11 + .045, .008)
  }
  for (let i = 0; i < 6; i++) {
    g.slab(-.55 + i * .24, .81, -.07, -.53 + i * .24, .87, .07, .002)
  }
  g.set(STEEL, [1.1, 1.1, 1.08], BARE)
  for (const z of [-1, 1]) {
    g.slab(-1.2, B - .014, z * .11 - .042, 1.2, B, z * .11 + .042, .003)
  }
  // headstock, belt cover, spindle, what one touches
  g.set(CERAMIC, t, P)
  casting(g, B, [[-1.2, .15, .36], [-1.17, .172, .385], [-.86, .172, .385], [-.82, .155, .37], [-.8, .12, .33]])
  g.push().move(-1.2, Y - .06, 0)
  round(g, 28, [[-.075, .001], [-.075, .13], [-.06, .148], [0, .15]])
  g.pop()
  g.set(STEEL, IRON, BARE)
  g.push().move(-1.2, Y - .06, 0)
  round(g, 12, [[-.09, .001], [-.09, .014], [-.075, .015]])
  g.pop()
  g.set(CERAMIC, BLACK, K).slab(-1.13, 1.03, .168, -.94, 1.14, .176, .004)
  g.set(CERAMIC, [.1, .4, .14], K).cyl([-1.085, 1.085, .176], [-1.085, 1.085, .19], .017, .016, 16)
  g.set(CERAMIC, [.65, .06, .04], K).cyl([-1.03, 1.085, .176], [-1.03, 1.085, .2], .022, .024, 16)
  g.set(CERAMIC, [.8, .78, .7], K).cyl([-.975, 1.085, .176], [-.975, 1.085, .186], .015, .014, 14)
  g.set(STEEL, IRON, BARE).cyl([-.88, 1.06, .165], [-.88, 1.06, .19], .02, .018, 14).tube([[-.88, 1.06, .185], [-.865,
    1.15, .205]], .0065, 7)
  g.set(CERAMIC, BLACK, K).blob(-.863, 1.16, .207, .015, .015, .015, 10)
  c.turning([x0, Y, 0], () => { // spindle, four jaws, the leg
    g.set(STEEL, IRON, BARE)
    g.push().move(0, Y, 0)
    round(g, 26, [[-.82, .032], [-.775, .032], [-.775, .09], [-.77, .095], [x0 + .003, .095], [x0 + .006, .09], [
      x0 + .006,
      .001
    ]])
    for (let i = 0; i < 4; i++) {
      g.push().rotX(i * TAU / 4)
      g.slab(x0, .036, -.018, x0 + .045, .088, .018, .003).slab(x0, .088, -.014, x0 + .02, .108, .014, .003)
      g.pop()
    }
    g.set(TIMBER, [1.8, 1.25, .74], NO)
    g.push().move(x0 + .012, 0, 0)
    g.basis([1.4, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0])
    leg(g)
    g.pop()
    g.pop()
  }, 'x', 38)
  // tailstock with its centre and wheel
  g.set(CERAMIC, t, P)
  g.slab(x1 + .1, B, -.13, x1 + .42, B + .04, .13, .008)
  casting(g, B + .03, [[x1 + .12, .07, .27], [x1 + .15, .085, .295], [x1 + .36, .085, .295], [x1 + .4, .07, .27]])
  g.set(STEEL, IRON, BARE)
  g.push().move(0, Y, 0)
  round(g, 14, [[x1 - .045, .001], [x1 + .005, .016], [x1 + .005, .026], [x1 + .13, .026]])
  g.pop()
  g.tube([[x1 + .2, B + .3, 0], [x1 + .2, B + .35, .01], [x1 + .17, B + .4, .05]], .0075, 7).tube([[x1 + .3, B + .06,
    .1], [x1 + .3, B + .08, .17], [x1 + .34, B + .16, .21]], .009, 7)
  g.set(CERAMIC, BLACK, K).blob(x1 + .165, B + .41, .057, .016, .016, .016, 10).blob(x1 + .345, B + .17, .213, .018,
    .018, .018, 10)
  wheel(g, x1 + .42, Y, .105)
  // the rest for the tool: a foot across the bed, a post, a long lip
  const rx = r.r(-.32, -.14)
  g.set(CERAMIC, t, P).slab(rx - .035, B, -.12, rx + .035, B + .035, .25, .012).cyl([rx, B + .03, .15], [rx, B + .12,
    .15], .032, .028, 16)
  g.set(STEEL, IRON, BARE).cyl([rx, B + .1, .15], [rx, B + .2, .15], .013, .013, 10).slab(rx - .17, B + .195, .125,
    rx + .17, B + .225, .145, .005).slab(rx - .17, B + .195, .14, rx + .17, B + .203, .165, .003).tube([[rx + .03,
      B + .085, .15], [rx + .075, B + .1, .17], [rx + .1, B + .15, .185]], .006, 6)
  const gouge = (l = .24) => {
    g.set(TIMBER, r.pick([[1.5, .8, .4], [1.2, .95, .6], [.9, .4, .22]]), NO)
    round(g, 12, [[0, .001], [.004, .012], [.05, .016], [.13, .0125], [.2, .0145], [l, .01]])
    g.set(CERAMIC, [.62, .42, .16], K)
    round(g, 12, [[l, .0105], [l + .022, .0095]])
    g.set(STEEL, [1.3, 1.3, 1.3], BARE).slab(l + .02, -.0025, -r.r(.004, .009), l + .2, .0025, r.r(.004, .009), .001)
  }
  // the tray behind, with the tools lying as they were put down
  g.set(TIMBER, [.95, .72, .5], { rust: 0, grow: .1 }).slab(-.62, .915, -.5, .82, .935, -.2, .003).slab(-.62, .935, -.5,
    .82, .965, -.488, .002).slab(-.62, .935, -.212, .82, .965, -.2, .002)
  g.set(STEEL, IRON, BARE)
  for (const x of [-.5, .7]) g.slab(x - .015, .82, -.46, x + .015, .915, -.15, .003)
  for (let i = 0; i < 5; i++) {
    if (r.chance(.85)) {
      g.push().move(-.56 + i * .13 + (i > 2 ? .1 : 0), .95, r.r(-.42, -.28)).rotY(r.r(-.16, .16)), gouge(r.r(.21, .25)),
        g.pop()
    }
  }
  // finished legs on a board between the pedestals, and one blank
  g.set(TIMBER, [.9, .7, .5], { rust: 0, grow: .12 }).slab(-.72, .24, -.2, .84, .265, .2, .004)
  for (let i = 0; i < 4; i++) {
    g.push().move(-.42 + r.r(-.05, .05), .3, -.15 + i * .095).rotY(r.r(-.03, .03))
    g.set(TIMBER, plank(r, [1.75, 1.22, .72], .88, 1.08), NO)
    i < 3 ? leg(g) : g.slab(0, -.034, -.034, .78, .034, .034, .002)
    g.pop()
  }
  // what came off: a heap under the work, curls on the floor round it
  const hx = rx + .05
  const f = r.r(0, 6)
  const up = d => .055 * Math.max(0, 1 - d * d)
  g.set(M.DIRT, [1.3, .9, .5], NO).sheet(26, 6, (u, v) => {
    const a = u * TAU
    const k = v + .001
    const R = .17 * (1 + .16 * Math.sin(a * 3 + f) + .08 * Math.sin(a * 7 + f))
    return [hx + Math.cos(a) * R * k * 1.5, .001 + up(k), .34 + Math.sin(a) * R * k]
  }, .5)
  for (let i = 0; i < 95; i++) { // thick where they fell, fewer further out
    const d = i < 72 ? Math.sqrt(r.f()) * 1.1 : r.r(1.2, 3)
    const q = r.r(0, 6.283)
    const R = r.r(.008, .018)
    const p = r.r(.6, 1.2)
    const w = r.r(.005, .011)
    g.set(TIMBER, plank(r, [1.9, 1.42, .92], .8, 1.15), NO).push().move(hx + Math.cos(q) * d * .28, up(d) - .002,
      .34 + Math.sin(q) * d * .2).rotY(r.r(0, 6)).rotZ(r.r(-.5, .5) * (d < 1.2 ? 1 : 0))
    for (const s of [1, -1]) {
      g.sheet(g.low ? 14 : 11, 1, (u, v) => {
        const a = u * 8 * p
        const k = R * (1 - u * .35)
        const e = s > 0 ? v : 1 - v
        return [Math.cos(a) * k, R + Math.sin(a) * k, u * .045 + e * w]
      })
    }
    g.pop()
  }
  g.back()
  g.hit(-.02, .48, 0, 2.5, .96, .6)
  g.hit(-1, 1.1, 0, .52, .4, .36)
  g.hit(.6, 1.05, 0, .4, .4, .24)
  g.hit(.1, .9, -.36, 1.44, .16, .3)
  c.surf([.55, .937, -.34])
  c.use('look', [0, 1.2, .15], { what: 'lathe', label: 'The lathe' })
}
