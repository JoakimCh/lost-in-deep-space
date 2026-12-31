// A carousel horse, carved: every part is a run of oval sections, so muscles, jaw and hocks are really in the wood.
// Front +x, about 1.6 m long.
import { M, V, curve } from './geo.js'

const { CERAMIC, TIMBER, STEEL } = M
const NO = { rust: 0, grow: 0 }
const C2 = { ...NO, ex: 4 }
const TAU = Math.PI * 2

const mix = (R, v) => {
  const L = R.length - 1
  const t = v * L
  const k = Math.min(L - 1, Math.floor(t))
  const f = t - k
  const P = j => R[Math.max(0, Math.min(L, j))]
  return R[0].map((_, j) => {
    const a = P(k - 1)[j]
    const b = P(k)[j]
    const c = P(k + 1)[j]
    const d = P(k + 2)[j]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f)
  })
}

// rows: [x, y, half height in the plane, half width, z]
const skin = (R, u, v, off = 0) => {
  const p = mix(R, v)
  const a = mix(R, Math.max(0, v - .01))
  const b = mix(R, Math.min(1, v + .01))
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
  const c = Math.cos(u * TAU)
  const s = Math.sin(u * TAU)
  return [p[0] + n[0] * c * (p[2] + off), p[1] + n[1] * c * (p[2] + off), (p[4] || 0) + s * (p[3] + off)]
}

const BODY = [[-.565, 1.16, .005, .005], [-.55, 1.16, .11, .09], [-.47, 1.15, .195, .17], [-.34, 1.135, .225, .2], [
  -.18,
  1.115,
  .2,
  .19
], [0, 1.09, .205, .195], [.17, 1.085, .22, .192], [.32, 1.1, .235, .18], [.44, 1.125, .2, .145], [.51, 1.14, .11,
  .085], [.53, 1.14, .005, .005]]

const NECK = [[.24, 1.1, .2, .12], [.35, 1.2, .2, .118], [.45, 1.33, .172, .095], [.52, 1.47, .142, .076], [.57, 1.6,
  .115, .064], [.61, 1.7, .098, .06], [.65, 1.775, .06, .05], [.665, 1.8, .004, .004]]

const HEAD = [[.575, 1.815, .004, .004], [.59, 1.805, .05, .042], [.64, 1.775, .092, .062], [.7, 1.735, .1, .066], [
  .755,
  1.69,
  .08,
  .055
], [.82, 1.635, .058, .044], [.88, 1.585, .05, .041], [.93, 1.542, .053, .046], [.965, 1.512, .042, .038], [.985, 1.496,
  .004, .004]]

export function horse(g, r, t) {
  const COAT = [.8, .77, .7]
  const RAW = [1.5, 1.12, .74]
  const low = g.low
  const part = (R, nu, nv, off = 0, from = () => 0) =>
    g.sheet(nu, nv, (u, v) => {
      const a = from(u)
      return skin(R, u, a + (1 - a) * v, off)
    })
  const raw = () => g.set(TIMBER, RAW, NO)
  const coat = () => g.set(CERAMIC, COAT, C2)
  const at = (q, P) => {
    const k = q * (P.length - 1)
    const i = Math.min(P.length - 2, Math.floor(k))
    return P[i] + (P[i + 1] - P[i]) * (k - i)
  }
  const leg = (P, R) => {
    g.tube(curve(P, 18), q => at(q, R), 12)
    const a = P[P.length - 2]
    const b = P[P.length - 1]
    const d = V.norm(V.sub(b, a))
    return [b, V.add(b, V.mul(d, .075))]
  }
  const hoof = ([a, b], c) => {
    g.set(CERAMIC, c, C2).cyl(a, b, .034, .052, 14)
    g.set(STEEL, [.8, .8, .8], { rust: .3, grow: 0 }).cyl(b, V.add(b, V.mul(V.norm(V.sub(b, a)), .007)), .053, .053, 14)
  }
  // the coat ends where the brush was put down
  raw()
  part(BODY, 26, 22)
  const edge = u =>
    .39 + Math.sin(u * TAU * 3) * .012 + Math.sin(u * TAU * 11 + 1) * .008 + Math.sin(u * TAU * 23) * .005
  coat()
  part(BODY, 40, 14, .0022, edge)
  part(NECK, 22, 16)
  part(HEAD, 20, 20)
  // front legs, one lifted high; back legs stretched out behind
  coat()
  const F = [.1, .082, .058, .05, .034, .031, .037, .027]
  const f1 = leg([[.36, 1.04, .1], [.47, .93, .115], [.6, .87, .11], [.665, .83, .108], [.65, .73, .106], [.62, .62,
    .104], [.6, .57, .104], [.55, .54, .104]], F)
  const f2 = leg([[.34, 1.02, -.1], [.44, .87, -.115], [.55, .77, -.11], [.6, .72, -.108], [.64, .62, -.106], [.67, .51,
    -.104], [.675, .46, -.104], [.64, .415, -.104]], F)
  for (const f of [f1, f2]) hoof(f, [.05, .045, .04])
  raw()
  const H = [.15, .135, .095, .062, .05, .035, .032, .038, .028]
  for (const s of [-1, 1]) {
    const d = s > 0 ? .06 : 0
    hoof(
      leg([[-.37, 1.1, s * .07], [-.38, .96, s * .1], [-.42, .83, s * .11], [-.53 - d, .72, s * .108], [-.63 - d,
        .655 + d * .3, s * .106], [-.68 - d, .56 + d * .4, s * .104], [-.72 - d, .45 + d * .6, s * .102], [-.74 - d,
        .4 + d * .6, s * .102], [-.79 - d, .36 + d * .7, s * .102]], H),
      [.55, .4, .26]
    )
    raw()
  }
  // ears, eyes, nostrils, mouth
  for (const s of [-1, 1]) {
    coat()
    const E = [[.592, 1.83, .024, .012, s * .036], [.592, 1.87, .029, .013, s * .042], [.6, 1.92, .021, .01, s * .046],
      [.615, 1.965, .003, .003, s * .046]]
    part(E, 10, 7)
    g.set(CERAMIC, [.5, .28, .24], C2).blob(.606, 1.885, s * .053, .011, .03, .003, 8, 0)
    g.set(CERAMIC, [.62, .58, .5], C2).blob(.693, 1.77, s * .0595, .024, .015, .01, 10, 0)
    g.set(CERAMIC, [.03, .018, .012], { ...NO, ex: 2 }).blob(.695, 1.766, s * .0635, .016, .0125, .01, 10, 0)
    g.set(CERAMIC, [.1, .05, .045], C2).blob(.95, 1.537, s * .037, .013, .009, .007, 8, 0).tube([[.968, 1.488,
      s * .024], [.93, 1.502, s * .043], [.888, 1.525, s * .043]], .0045, 5)
  }
  // the mane in thick carved locks, all to one side of the wind, and the tail as one bundle
  const dye = t.map(v => v * .62 + .05)
  for (let i = 0; i < 13; i++) {
    for (const s of [-1, 1]) {
      const v = .27 + i * .052
      const p = skin(NECK, 0, v, -.012)
      const q = skin(NECK, s * .1, v - .02, .012)
      const l = .1 + .07 * Math.sin(i * .24 + .3)
      g.set(CERAMIC, dye.map(k => k * r.r(.8, 1.12)), C2).tube(
        curve([[p[0] + .02, p[1] + .01, s * .008], [q[0] - .02, q[1] + .012, q[2] + s * .012], [q[0] - .045,
          q[1] - l * .6, q[2] + s * .035], [q[0] - .1 - l * .2, q[1] - l * 1.1, q[2] + s * .03], [q[0] - .13 - l * .3,
          q[1] - l * 1.15, q[2] + s * .016]], 9),
        a => .029 * (1.02 - a) ** .7 + .002,
        7
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    g.set(CERAMIC, dye.map(k => k * r.r(.8, 1.12)), C2).tube(
      curve([[.6, 1.845, (i - 1.5) * .014], [.66, 1.85, (i - 1.5) * .02], [.72, 1.8 - i * .004, (i - 1.5) * .024], [
        .755,
        1.75 - i * .008,
        (i - 1.5) * .02
      ]], 8),
      a => .017 * (1.05 - a) + .001,
      6
    )
  }
  for (let i = 0; i < 8; i++) {
    const w = (i - 3.5) / 3.5
    const l = r.r(.85, 1.1)
    g.set(CERAMIC, dye.map(k => k * r.r(.8, 1.12)), C2).tube(
      curve([[-.53, 1.23, w * .012], [-.62, 1.3, w * .03], [-.74 - (i % 3) * .016, 1.22, w * .05], [
        -.84 - (i % 3) * .022,
        1.02,
        w * .068
      ], [-.86 - (i % 2) * .03, .84, w * .06], [-.93 - w * .02, .84 - .22 * l, w * .03]], 14),
      a => .03 * Math.sin(Math.min(1, a * 1.02 + .16) * Math.PI) ** .6 + .003,
      7
    )
  }
  // saddle: a cloth, a seat with a bow before and behind, flaps, stirrups, a strap round the belly and one over the
  // chest
  const on = (x, th, off) => {
    let v = .5
    for (let i = 0, a = 0, b = 1; i < 16; i++) {
      v = (a + b) / 2
      mix(BODY, v)[0] < x ? a = v : b = v
    }
    return skin(BODY, th / TAU, v, off)
  }
  const patch = (x0, x1, w, off, nu = 14, nv = 20) =>
    g.sheet(nv, nu, (u, v) => on(x0 + (x1 - x0) * v, (u * 2 - 1) * w, off(v, u * 2 - 1)))
  g.set(CERAMIC, t, C2)
  patch(-.27, .23, 1.62, () => .008)
  g.set(CERAMIC, [.62, .46, .14], C2)
  for (const [x, w] of [[-.272, 1.63], [.232, 1.63]]) {
    g.tube(Array.from({ length: 21 }, (_, i) => on(x, (i / 10 - 1) * w, .009)), .006, 5)
  }
  for (const s of [-1, 1]) {
    g.tube(Array.from({ length: 9 }, (_, i) => on(-.27 + i * .0625, s * 1.63, .009)), .006, 5)
  }
  g.set(CERAMIC, [.2, .085, .04], C2)
  patch(-.13, .12, 1.42, () => .016, 8)
  patch(-.22, .17, .62,
    (v, w) => .02 + (1 - w * w) ** .5 * (.022 + .085 * Math.abs(v * 2 - 1) ** 2.6 * (v < .5 ? 1.15 : .9)), 18, 14)
  for (const s of [-1, 1]) {
    const p = on(.05, s * 1.4, .02)
    g.set(CERAMIC, [.14, .06, .03], C2).tube([on(.05, s * .8, .024), on(.05, s * 1.2, .024), p, [p[0], p[1] - .11,
      p[2] + s * .006]], .007, 5)
    g.set(STEEL, [1.7, 1.25, .55], { rust: .15, grow: 0 }).tube([[p[0], p[1] - .11, p[2] + s * .006], [p[0] - .035,
      p[1] - .15, p[2] + s * .006], [p[0] - .045, p[1] - .2, p[2] + s * .006], [p[0] + .045, p[1] - .2,
      p[2] + s * .006], [p[0] + .035, p[1] - .15, p[2] + s * .006], [p[0], p[1] - .11, p[2] + s * .006]], .006, 6)
  }
  g.set(CERAMIC, [.2, .085, .04], C2).tube(Array.from({ length: 29 }, (_, i) => on(-.02, i / 28 * TAU, .006)), .009, 5)
  g.tube(Array.from({ length: 21 }, (_, i) => {
    const a = i / 20 * 2 - 1
    return on(.17 + .3 * Math.cos(a * 1.5708) ** .8,
      1.4 * Math.sign(a) * Math.abs(a) ** .1 * (1 + .7 * Math.cos(a * 1.5708)), .012)
  }), .011, 5)
  // bridle and reins
  const ring = (R, v, off) => g.tube(Array.from({ length: 19 }, (_, i) => skin(R, i / 18, v, off)), .0055, 5)
  ring(HEAD, .66, .004)
  ring(HEAD, .2, .004)
  for (const s of [-1, 1]) {
    g.tube(Array.from({ length: 8 }, (_, i) => skin(HEAD, s * (.33 - i * .008), .2 + i * .0657, .004)), .0055, 5)
    const p = skin(HEAD, s * .28, .7, .008)
    const q = on(.13, s * .3, .05)
    g.tube(curve([p, [.72, 1.44, s * .13], [.5, 1.3, s * .145], [.28, 1.33, s * .1], q], 14), .005, 5)
    g.set(STEEL, [1.7, 1.25, .55], { rust: .1, grow: 0 }).blob(p[0], p[1], p[2], .014, .014, .006, 9, 0)
    g.set(CERAMIC, [.2, .085, .04], C2)
  }
}

export function post(g, y1) { // the brass pole, three strands twisted into one
  g.set(STEEL, [1.7, 1.25, .55], { rust: .15, grow: 0 })
  const n = g.low ? 40 : 84
  for (let k = 0; k < 3; k++) {
    g.tube(Array.from({ length: n + 1 }, (_, i) => {
      const a = i / n * 44 + k * TAU / 3
      return [Math.cos(a) * .0125, .16 + (y1 - .16) * i / n, Math.sin(a) * .0125]
    }), .0135, 6)
  }
  g.cyl([0, .14, 0], [0, .2, 0], .045, .032, 18).blob(0, y1, 0, .034, .034, .034, 12, 0)
}
