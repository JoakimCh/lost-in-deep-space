// A carousel horse, carved: every part is a run of oval sections, so muscles, jaw and hocks are really in the wood.
// Front +x, about 1.6 m long.
import { MATERIAL, curve } from './geo.js'
import { TAU } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

const { CERAMIC, TIMBER, STEEL } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const CANVAS = { ...CLEAN, variant: 4 }

const mix = (rings, v) => {
  const last = rings.length - 1
  const cur = v * last
  const ring = Math.min(last - 1, Math.floor(cur))
  const share = cur - ring
  const path = j => rings[Math.max(0, Math.min(last, j))]
  return rings[0].map((_, index) => {
    const first = path(ring - 1)[index]
    const second = path(ring)[index]
    const third = path(ring + 1)[index]
    const fourth = path(ring + 2)[index]
    return .5 *
      (2 * second + (third - first) * share + (2 * first - 5 * second + 4 * third - fourth) * share * share +
        (3 * second - first - 3 * third + fourth) * share * share * share)
  })
}

// rows: [x, y, half height in the plane, half width, z]
const skin = (entries, u, v, off = 0) => {
  const points = mix(entries, v)
  const before = mix(entries, Math.max(0, v - .01))
  const after = mix(entries, Math.min(1, v + .01))
  const distance = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1
  const slope = [-(after[1] - before[1]) / distance, (after[0] - before[0]) / distance]
  const cosine = Math.cos(u * TAU)
  const sine = Math.sin(u * TAU)
  return [points[0] + slope[0] * cosine * (points[2] + off), points[1] + slope[1] * cosine * (points[2] + off),
    (points[4] || 0) + sine * (points[3] + off)]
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

export function horse(geo, dice, tint) {
  const COAT = [.8, .77, .7]
  const RAW = [1.5, 1.12, .74]
  const low = geo.low
  const part = (entries, stepsU, stepsV, off = 0, from = () => 0) =>
    geo.sheet(stepsU, stepsV, (u, v) => {
      const angle = from(u)
      return skin(entries, u, angle + (1 - angle) * v, off)
    })
  const raw = () => geo.set(TIMBER, RAW, CLEAN)
  const coat = () => geo.set(CERAMIC, COAT, CANVAS)
  const at = (along, path) => {
    const cur = along * (path.length - 1)
    const i = Math.min(path.length - 2, Math.floor(cur))
    return path[i] + (path[i + 1] - path[i]) * (cur - i)
  }
  const leg = (pts, points) => {
    geo.tube(curve(pts, 18), along => at(along, points), 12)
    const beforeLast = pts[pts.length - 2]
    const last = pts[pts.length - 1]
    const dir = V.unit(V.sub(last, beforeLast))
    return [last, V.add(last, V.mul(dir, .075))]
  }
  const hoof = ([start, end], after) => {
    geo.set(CERAMIC, after, CANVAS).cyl(start, end, .034, .052, 14)
    geo.set(STEEL, [.8, .8, .8], { rust: .3, grow: 0 }).cyl(end, V.add(end, V.mul(V.unit(V.sub(end, start)), .007)),
      .053, .053, 14)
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
  const RADII = [.1, .082, .058, .05, .034, .031, .037, .027]
  const foreLeg = leg([[.36, 1.04, .1], [.47, .93, .115], [.6, .87, .11], [.665, .83, .108], [.65, .73, .106], [.62,
    .62, .104], [.6, .57, .104], [.55, .54, .104]], RADII)
  const foreLeg2 = leg([[.34, 1.02, -.1], [.44, .87, -.115], [.55, .77, -.11], [.6, .72, -.108], [.64, .62, -.106], [
    .67,
    .51,
    -.104
  ], [.675, .46, -.104], [.64, .415, -.104]], RADII)
  for (const share of [foreLeg, foreLeg2]) hoof(share, [.05, .045, .04])
  raw()
  const widths = [.15, .135, .095, .062, .05, .035, .032, .038, .028]
  for (const side of [-1, 1]) {
    const distance = side > 0 ? .06 : 0
    hoof(
      leg([[-.37, 1.1, side * .07], [-.38, .96, side * .1], [-.42, .83, side * .11], [-.53 - distance, .72,
        side * .108], [-.63 - distance, .655 + distance * .3, side * .106], [-.68 - distance, .56 + distance * .4,
        side * .104], [-.72 - distance, .45 + distance * .6, side * .102], [-.74 - distance, .4 + distance * .6,
        side * .102], [-.79 - distance, .36 + distance * .7, side * .102]], widths),
      [.55, .4, .26]
    )
    raw()
  }
  // ears, eyes, nostrils, mouth
  for (const side of [-1, 1]) {
    coat()
    const entries = [[.592, 1.83, .024, .012, side * .036], [.592, 1.87, .029, .013, side * .042], [.6, 1.92, .021, .01,
      side * .046], [.615, 1.965, .003, .003, side * .046]]
    part(entries, 10, 7)
    geo.set(CERAMIC, [.5, .28, .24], CANVAS).blob(.606, 1.885, side * .053, .011, .03, .003, 8, 0)
    geo.set(CERAMIC, [.62, .58, .5], CANVAS).blob(.693, 1.77, side * .0595, .024, .015, .01, 10, 0)
    geo.set(CERAMIC, [.03, .018, .012], { ...CLEAN, variant: 2 }).blob(.695, 1.766, side * .0635, .016, .0125, .01, 10,
      0)
    geo.set(CERAMIC, [.1, .05, .045], CANVAS).blob(.95, 1.537, side * .037, .013, .009, .007, 8, 0).tube([[.968, 1.488,
      side * .024], [.93, 1.502, side * .043], [.888, 1.525, side * .043]], .0045, 5)
  }
  // the mane in thick carved locks, all to one side of the wind, and the tail as one bundle
  const dye = tint.map(v => v * .62 + .05)
  for (let i = 0; i < 13; i++) {
    for (const side of [-1, 1]) {
      const v = .27 + i * .052
      const pos = skin(NECK, 0, v, -.012)
      const along = skin(NECK, side * .1, v - .02, .012)
      const length = .1 + .07 * Math.sin(i * .24 + .3)
      geo.set(CERAMIC, dye.map(ring => ring * dice.between(.8, 1.12)), CANVAS).tube(
        curve([[pos[0] + .02, pos[1] + .01, side * .008], [along[0] - .02, along[1] + .012, along[2] + side * .012], [
          along[0] - .045,
          along[1] - length * .6,
          along[2] + side * .035
        ], [along[0] - .1 - length * .2, along[1] - length * 1.1, along[2] + side * .03], [along[0] - .13 - length * .3,
          along[1] - length * 1.15, along[2] + side * .016]], 9),
        turn => .029 * (1.02 - turn) ** .7 + .002,
        7
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    geo.set(CERAMIC, dye.map(ring => ring * dice.between(.8, 1.12)), CANVAS).tube(
      curve([[.6, 1.845, (i - 1.5) * .014], [.66, 1.85, (i - 1.5) * .02], [.72, 1.8 - i * .004, (i - 1.5) * .024], [
        .755,
        1.75 - i * .008,
        (i - 1.5) * .02
      ]], 8),
      turn => .017 * (1.05 - turn) + .001,
      6
    )
  }
  for (let i = 0; i < 8; i++) {
    const width = (i - 3.5) / 3.5
    const length = dice.between(.85, 1.1)
    geo.set(CERAMIC, dye.map(ring => ring * dice.between(.8, 1.12)), CANVAS).tube(
      curve([[-.53, 1.23, width * .012], [-.62, 1.3, width * .03], [-.74 - (i % 3) * .016, 1.22, width * .05], [
        -.84 - (i % 3) * .022,
        1.02,
        width * .068
      ], [-.86 - (i % 2) * .03, .84, width * .06], [-.93 - width * .02, .84 - .22 * length, width * .03]], 14),
      turn => .03 * Math.sin(Math.min(1, turn * 1.02 + .16) * Math.PI) ** .6 + .003,
      7
    )
  }
  // saddle: a cloth, a seat with a bow before and behind, flaps, stirrups, a strap round the belly and one over the
  // chest
  const onSkin = (x, thick, off) => {
    let v = .5
    for (let i = 0, step = 0, index = 1; i < 16; i++) {
      v = (step + index) / 2
      mix(BODY, v)[0] < x ? step = v : index = v
    }
    return skin(BODY, thick / TAU, v, off)
  }
  const patch = (x0, x1, width, off, stepsV = 14, stepsU = 20) =>
    geo.sheet(stepsU, stepsV, (u, v) => onSkin(x0 + (x1 - x0) * v, (u * 2 - 1) * width, off(v, u * 2 - 1)))
  geo.set(CERAMIC, tint, CANVAS)
  patch(-.27, .23, 1.62, () => .008)
  geo.set(CERAMIC, [.62, .46, .14], CANVAS)
  for (const [x, amount] of [[-.272, 1.63], [.232, 1.63]]) {
    geo.tube(Array.from({ length: 21 }, (_, i) => onSkin(x, (i / 10 - 1) * amount, .009)), .006, 5)
  }
  for (const side of [-1, 1]) {
    geo.tube(Array.from({ length: 9 }, (_, i) => onSkin(-.27 + i * .0625, side * 1.63, .009)), .006, 5)
  }
  geo.set(CERAMIC, [.2, .085, .04], CANVAS)
  patch(-.13, .12, 1.42, () => .016, 8)
  patch(-.22, .17, .62,
    (v, width) => .02 + (1 - width * width) ** .5 * (.022 + .085 * Math.abs(v * 2 - 1) ** 2.6 * (v < .5 ? 1.15 : .9)),
    18, 14)
  for (const side of [-1, 1]) {
    const pos = onSkin(.05, side * 1.4, .02)
    geo.set(CERAMIC, [.14, .06, .03], CANVAS).tube([onSkin(.05, side * .8, .024), onSkin(.05, side * 1.2, .024), pos, [
      pos[0],
      pos[1] - .11,
      pos[2] + side * .006
    ]], .007, 5)
    geo.set(STEEL, [1.7, 1.25, .55], { rust: .15, grow: 0 }).tube([[pos[0], pos[1] - .11, pos[2] + side * .006], [
      pos[0] - .035,
      pos[1] - .15,
      pos[2] + side * .006
    ], [pos[0] - .045, pos[1] - .2, pos[2] + side * .006], [pos[0] + .045, pos[1] - .2, pos[2] + side * .006], [
      pos[0] + .035,
      pos[1] - .15,
      pos[2] + side * .006
    ], [pos[0], pos[1] - .11, pos[2] + side * .006]], .006, 6)
  }
  geo.set(CERAMIC, [.2, .085, .04], CANVAS).tube(Array.from({ length: 29 }, (_, i) => onSkin(-.02, i / 28 * TAU, .006)),
    .009, 5)
  geo.tube(Array.from({ length: 21 }, (_, i) => {
    const across = i / 20 * 2 - 1
    return onSkin(.17 + .3 * Math.cos(across * 1.5708) ** .8,
      1.4 * Math.sign(across) * Math.abs(across) ** .1 * (1 + .7 * Math.cos(across * 1.5708)), .012)
  }), .011, 5)
  // bridle and reins
  const ring = (head, v, off) => geo.tube(Array.from({ length: 19 }, (_, i) => skin(head, i / 18, v, off)), .0055, 5)
  ring(HEAD, .66, .004)
  ring(HEAD, .2, .004)
  for (const side of [-1, 1]) {
    geo.tube(Array.from({ length: 8 }, (_, i) => skin(HEAD, side * (.33 - i * .008), .2 + i * .0657, .004)), .0055, 5)
    const pos = skin(HEAD, side * .28, .7, .008)
    const along = onSkin(.13, side * .3, .05)
    geo.tube(curve([pos, [.72, 1.44, side * .13], [.5, 1.3, side * .145], [.28, 1.33, side * .1], along], 14), .005, 5)
    geo.set(STEEL, [1.7, 1.25, .55], { rust: .1, grow: 0 }).blob(pos[0], pos[1], pos[2], .014, .014, .006, 9, 0)
    geo.set(CERAMIC, [.2, .085, .04], CANVAS)
  }
}

export function post(geo, y1) { // the brass pole, three strands twisted into one
  geo.set(STEEL, [1.7, 1.25, .55], { rust: .15, grow: 0 })
  const slope = geo.low ? 40 : 84
  for (let index = 0; index < 3; index++) {
    geo.tube(Array.from({ length: slope + 1 }, (_, i) => {
      const turn = i / slope * 44 + index * TAU / 3
      return [Math.cos(turn) * .0125, .16 + (y1 - .16) * i / slope, Math.sin(turn) * .0125]
    }), .0135, 6)
  }
  geo.cyl([0, .14, 0], [0, .2, 0], .045, .032, 18).blob(0, y1, 0, .034, .034, .034, 12, 0)
}
