// A sitting room for people who live on the ceiling. The walls, the floorboards and the furniture are turned over (flip
// in walls.js); only the door knows better.
import { M, curve } from './geo.js'
import { cushion } from './cushion.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TIMBER, FABRIC, LAMP, PAPER, CARPET } = M
const TAU = Math.PI * 2
const W = { rust: 0, grow: .03 }
const C = { rust: 0, grow: .03, ex: 4 }
const BRASS = [2, 1.4, .6]

// turned legs, a stuffed seat, a back with three slats; its back is at its own +z
function chair(g, r, x, z, yaw, wood, seat) {
  g.push().move(x, 0, z).rotY(yaw)
  g.set(TIMBER, wood, W)
  for (const a of [-.18, .18]) {
    g.lathe(a, 0, -.17, [[.011, 0], [.016, .05], [.012, .1], [.02, .28], [.02, .43]], 10)
    g.tube(curve([[a, 0, .2], [a, .43, .175], [a * .97, .7, .195], [a * .94, .93, .245]], 10), .015, 7)
  }
  g.slab(-.2, .4, -.195, .2, .435, .2, .01)
  for (const y of [.18]) {
    g.cyl([-.18, y, -.17], [-.18, y, .19], .008, .008, 6).cyl([.18, y, -.17], [.18, y, .19], .008, .008, 6)
  }
  for (const y of [.62, .74, .88]) {
    g.sheet(8, 2, (u, v) => {
      const a = (u - .5) * .35
      return [a, y + (v - .5) * -.06 + .012 * Math.cos(a * 9), .185 + (y - .6) * .17 + .03 * Math.cos(a * 8) - .012]
    }).sheet(8, 2, (u, v) => {
      const a = (.5 - u) * .35
      return [a, y + (v - .5) * -.06 + .012 * Math.cos(a * 9), .185 + (y - .6) * .17 + .03 * Math.cos(a * 8)]
    })
  }
  g.set(FABRIC, seat, W).push().move(0, .434, 0)
  cushion(g, r, .39, .045, .38, { sag: .008, crown: .012, nu: 10, nv: 10 })
  g.pop()
  g.pop()
}

const lathe = (g, t, o, x, y, z, p, n = 20) => g.set(CERAMIC, t, o).lathe(x, y, z, p, n)

function laid(g, r, wood) { // for two, with the good cups
  g.set(TIMBER, wood, W).lathe(0, 0, 0, [[.26, 0], [.27, .02], [.1, .06], [.045, .12], [.06, .35], [.04, .6], [.12, .7],
    [.12, .72]], 20)
  const lin = r.pick([[.9, .87, .78], [.62, .2, .14], [.4, .55, .52]])
  g.set(TIMBER, wood, W).cyl([0, .72, 0], [0, .742, 0], .455, .455, 36)
  let n0 = g.n
  g.set(FABRIC, lin, W).sheet(48, 10, (u, v) => {
    const a = u * TAU
    const e = Math.max(0, (v - .55) / .45)
    const R = v < .55 ? .512 * v / .55 : .512 + .012 * Math.sin(a * 9) * e + .02 * e
    const sq = 1 + .25 * Math.abs(Math.cos(a * 2))
    return [Math.cos(a) * R, .746 - .2 * e * sq, Math.sin(a) * R]
  }).laid(n0, 3)
  for (const s of [-1, 1]) {
    const z = s * .3
    const y = .748
    const glaze = { rust: 0, grow: 0, ex: 2 }
    lathe(g, [1, .97, .88], glaze, 0, y, z, [[.06, .002], [.12, .014], [.122, .016], [.075, .007], [0, .006]], 28)
    g.set(CERAMIC, [.12, .22, .42], glaze).tube(
      Array.from({ length: 25 },
        (_, i) => [Math.cos(i * TAU / 24) * .113, y + .0135, z + Math.sin(i * TAU / 24) * .113]),
      .0016,
      4
    )
    lathe(g, [1, .97, .88], glaze, s * .2, y, z - s * .06, [[.04, .002], [.066, .01], [.04, .006], [0, .005]], 20)
    lathe(g, [1, .97, .88], glaze, s * .2, y + .006, z - s * .06, [[.018, 0], [.022, .006], [.036, .05], [.034, .05], [
      .02,
      .01
    ], [0, .008]], 18)
    lathe(g, [.16, .07, .03], glaze, s * .2, y + .046, z - s * .06, [[.032, 0], [0, 0]].reverse(), 16)
    g.set(STEEL, [1.6, 1.6, 1.55], { rust: .05, grow: 0 })
    for (const [x, w] of [[-.155, .012], [.15, .008]]) {
      g.slab(x * s - w / 2, y, z - .08, x * s + w / 2, y + .004, z + .08, .0015)
    }
  }
  g.set(STEEL, BRASS, W).lathe(-.05, .748, 0, [[.045, 0], [.045, .008], [.012, .015], [.01, .09], [.02, .1]], 16)
  lathe(g, [1.1, 1, .8], C, -.05, .845, 0, [[.011, 0], [.011, .13], [0, .133]], 10)
  lathe(g, [.2, .36, .42], { rust: 0, grow: 0, ex: 2 }, .1, .748, .02, [[.03, 0], [.045, .03], [.04, .08], [.018, .11],
    [.022, .125]], 18)
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + .4
    const p = [.1 + Math.cos(a) * .07, 1.02 + (i % 2) * .05, .02 + Math.sin(a) * .07]
    g.set(FABRIC, [.12, .24, .08], W).tube(
      curve([[.1, .85, .02], [.1 + Math.cos(a) * .02, .95, .02 + Math.sin(a) * .02], p], 6),
      .003,
      4
    )
    g.set(FABRIC, r.pick([[.9, .75, .2], [.85, .8, .7], [.7, .2, .15]]), W).blob(...p, .024, .016, .024, 10, .1)
  }
}

function sideboard(g, r, wood) {
  g.set(TIMBER, wood, W).slab(-.75, .12, .02, .75, .8, .46, .008).slab(-.79, .8, 0, .79, .835, .5, .01)
  for (const x of [-.68, .68]) {
    for (const z of [.08, .4]) g.cyl([x, 0, z], [x, .12, z], .016, .026, 9)
  }
  for (let i = 0; i < 3; i++) {
    const x = -.49 + i * .49
    g.set(TIMBER, wood.map(v => v * r.r(.86, 1.05)), W).slab(x - .23, .58, .46, x + .23, .77, .475, .005).slab(x - .23,
      .15, .46, x + .23, .56, .475, .005)
    g.set(STEEL, BRASS, W).cyl([x, .675, .475], [x, .675, .5], .013, .016, 10).cyl([x + .18, .38, .475], [x + .18, .38,
      .5], .01, .013, 10)
  }
}

let left = [] // no picture hangs there twice before all have been up

const another = r => {
  if (!left.length) left = [9, 10, 13, 15, 8, 11, 12, 14]
  return left.splice(Math.floor(r.f() * left.length), 1)[0]
}

const picture = (g, r, x, y, w, h) => {
  const t = r.pick([[1.6, 1.1, .5], [.5, .3, .18], [.12, .1, .09]])
  const f = .035
  g.set(TIMBER, t, W).slab(x - w / 2, y - h / 2, 0, x + w / 2, y - h / 2 + f, .025, .005).slab(x - w / 2, y + h / 2 - f,
    0, x + w / 2, y + h / 2, .025, .005).slab(x - w / 2, y - h / 2, 0, x - w / 2 + f, y + h / 2, .025, .005).slab(
      x + w / 2 - f,
      y - h / 2,
      0,
      x + w / 2,
      y + h / 2,
      .025,
      .005
    )
  g.set(PAPER, [1, .95, .82], { rust: 0, grow: 0, ex: another(r) }).slab(x - w / 2 + f, y - h / 2 + f, 0, x + w / 2 - f,
    y + h / 2 - f, .008, 0)
}

export function upside(k, PROPS) {
  left = []
  const { c, g, W: w, D: d, H } = k
  const r = diceFor('overgrown', c.seed)
  const q = { ...c, r, use() {}, surf() {}, lamp() {}, stash() {}, part(p, kind, draw) {
    draw()
  } }
  const Y = H - .1
  const x = w / 2
  const z = d / 2
  const wood = r.pick([[.62, .36, .19], [.36, .19, .1], [.85, .56, .3]])
  const seat = r.pick([[.6, .16, .1], [.16, .32, .28], [.55, .42, .15]])
  g.own(r)
  g.push().move(x, Y, z).rotZ(Math.PI)
  const rug = r.pick([[.5, .13, .09], [.12, .22, .32]])
  const n0 = g.n
  g.set(FABRIC, rug, W).sheet(40, 2, (u, v) => {
    const a = u * TAU
    return [Math.cos(a) * v * 1.3, .004, Math.sin(a) * v * 1.3]
  }).laid(n0, 3)
  g.set(FABRIC, [.75, .62, .38], W)
  for (const R of [1.18, .8]) {
    const a0 = g.n
    g.sheet(40, 1, (u, v) => {
      const a = u * TAU
      const e = R + (v - .5) * .05
      return [Math.cos(a) * e, .0065, Math.sin(a) * e]
    }).laid(a0, 3)
  }
  // one of them pushed back, as if somebody had got up
  laid(g, r, wood)
  chair(g, r, .03, -.8, Math.PI + .1, wood, seat)
  const out = r.r(.15, .45)
  chair(g, r, .1 + out * .4, .82 + out * .3, out, wood, seat)
  // the way he went
  g.set(CARPET, [.13, .1, .08], W)
  for (let i = 0; i < 7; i++) {
    const s = i % 2 ? 1 : -1
    const p = [.45 + i * .3 * Math.min(1, x / 3), 1.15 - i * .05]
    if (p[0] > x - .5) break
    g.push().move(p[0], .009, p[1] + s * .08).rotY(-1.4 + r.r(-.1, .1))
    for (const [a, b, e] of [[.045, .085, -.05], [.034, .042, .085]]) {
      g.sheet(12, 1, (u, v) => {
        const t = u * TAU
        return [Math.cos(t) * v * a, 0, Math.sin(t) * v * b + e]
      })
    }
    g.pop()
  }
  g.pop()
  const L = r.shuffle(['sofa', 'bookshelf', 'sideboard', 'piano'])
  let n = 0
  k.each((u, i) => {
    g.push().move(0, Y, 0).rotZ(Math.PI)
    const what = L[n++]
    g.solid = false
    if (what === 'sideboard') {
      sideboard(g, r, wood)
      picture(g, r, 0, 1.55, .5, .7)
      lathe(g, [.6, .2, .12], C, .45, .835, .24, [[.05, 0], [.09, .06], [.07, .15], [.03, .2], [.04, .23]], 20)
    } else if (!what) {
      picture(g, r, -.7, 1.5, .44, .62)
      picture(g, r, 0, 1.56, .5, .7)
      picture(g, r, .72, 1.5, .62, .44)
    } else {
      PROPS[what](q)
      if (what === 'sofa') {
        picture(g, r, -.5, 1.5, .44, .62)
        picture(g, r, .3, 1.52, .62, .44)
      }
    }
    g.pop()
  })
  // what they would call the ceiling: a plaster rose, and the lamp that hangs up from it
  const X = x
  const Z = z
  g.set(CERAMIC, [.95, .9, .78], { rust: 0, grow: .05, ex: 4 }).lathe(X, 0, Z, [[.36, .004], [.34, .02], [.3, .022], [
    .27,
    .036
  ], [.2, .03], [.17, .05], [.07, .055], [.05, .075], [0, .08]], 36)
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16
    g.blob(X + Math.cos(a) * .235, .034, Z + Math.sin(a) * .235, .026, .012, .026, 8, 0)
  }
  g.set(M.RUBBER, [1.2, .8, .5], W).cyl([X, .07, Z], [X, .62, Z], .005, .005, 6, false)
  g.set(STEEL, BRASS, W).lathe(X, .6, Z, [[.012, 0], [.03, .02], [.035, .06], [.02, .07]], 14)
  const S2 = [[.05, .64], [.1, .66], [.21, .78], [.24, .86]]
  g.set(LAMP, [.5, .26, .09], { ex: 1 }).lathe(X, 0, Z, S2, 30)
  g.set(LAMP, [1, .82, .5], { ex: 1 }).lathe(X, 0, Z, S2.map(([a, b]) => [a - .004, b]).reverse(), 30).blob(X, .72, Z,
    .04, .055, .04, 14, 0)
  c.lamp([X, 1.2, Z], [.85, .63, .38], 1, 12)
  g.back()
  g.hit(X, .45, Z, .44, .9, .44)
  c.use('look', [x, Y - .75, z], { what: 'upside', label: 'The table is laid' })
  c.use('look', [X, .7, Z], { what: 'updown', label: 'Hanging lamp' })
}
