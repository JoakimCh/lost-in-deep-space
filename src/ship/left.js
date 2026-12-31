// The finer things somebody left along a corridor: rubber boots, a wheelchair, a bust of somebody important, a row of
// waiting chairs.
import { MATERIAL, curve } from './geo.js'
import { body } from './shops.js'
import { shell } from './seats.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, RUBBER, FABRIC } = MATERIAL
const CHROME = [1.5, 1.52, 1.5]
const DARK = [.6, .6, .62]
const WORN = { rust: .25, grow: .15 }
const CLEAN = { rust: 0, grow: .1 }
const bell = (x, wide) => Math.exp(-((x / wide) ** 2))

export function boot(geo, x, z, height, tint, size = 1) { // a rubber boot, open at the top
  geo.set(RUBBER, tint.map(v => v * .5), CLEAN)
  body(geo, x, 0, z,
    [[0, .041, .113, .055], [.016, .043, .116, .055], [.017, .039, .11, .053]].map(corner => corner.map(v => v * size)),
    16)
  geo.set(RUBBER, tint, CLEAN)
  body(geo, x, 0, z, [
    ...[[.014, .039, .11, .053], [.045, .041, .103, .046], [.075, .04, .078, .022], [.1, .04, .058, .002], [.13, .04,
      .051, -.008]].map(corner => corner.map(v => v * size)).filter(corner => corner[0] < height - .03),
    [height - .025, .05 * size, .056 * size, -.012 * size],
    [height - .024, .054 * size, .06 * size, -.012 * size],
    [height, .054 * size, .06 * size, -.012 * size],
    [height - .004, .046 * size, .052 * size, -.012 * size],
    [height - .07, .043 * size, .049 * size, -.012 * size]
  ], 16)
}

export function wheelchair(geo, dice) { // looks along +z
  const ring = (x, y, z, ringRadius, thick) =>
    geo.tube(
      Array.from({ length: geo.low ? 19 : 31 },
        (_, i,
          angle = i / (geo.low ? 18 : 30) * TAU) => [x, y + Math.sin(angle) * ringRadius,
          z + Math.cos(angle) * ringRadius]),
      thick,
      6
    )
  const cloth = shape => {
    geo.sheet(8, 6, shape).sheet(8, 6, (u, v) => {
      const pos = shape(1 - u, v)
      pos[1] -= .003
      pos[2] -= .002
      return pos
    })
  }
  for (const side of [-1, 1]) {
    const x = side * .19
    const farX = side * .235
    geo.set(RUBBER, [.7, .7, .7], CLEAN)
    ring(farX, .3, -.06, .287, .013)
    geo.set(STEEL, CHROME, WORN)
    ring(farX, .3, -.06, .27, .006)
    ring(farX + side * .028, .3, -.06, .25, .006)
    for (let i = 0; i < 12; i++) {
      const angle = i / 12 * TAU
      geo.cyl([farX + (i & 1 ? .012 : -.012), .3 + Math.sin(angle + .2) * .02, -.06 + Math.cos(angle + .2) * .02], [
        farX,
        .3 + Math.sin(angle) * .268,
        -.06 + Math.cos(angle) * .268
      ], .0016, .0016, 4, false)
      if (i % 3 === 0) {
        geo.cyl([farX, .3 + Math.sin(angle) * .268, -.06 + Math.cos(angle) * .268], [farX + side * .028,
          .3 + Math.sin(angle) * .25, -.06 + Math.cos(angle) * .25], .003, .003, 5, false)
      }
    }
    geo.cyl([farX - .022, .3, -.06], [farX + .022, .3, -.06], .022, .022, 12)
    geo.tube(curve([[x, .17, -.2], [x, .47, -.2], [x, .8, -.225], [x, .91, -.25], [x, .925, -.3], [x, .925, -.36]], 14),
      .0105, 7).tube(curve([[x, .47, -.2], [x, .48, .2], [x, .44, .27], [x, .2, .345], [x, .12, .37]], 12), .0105, 7)
      .tube([[x, .2, -.2], [x, .2, .235], [x, .475, .235]], .0105, 7).tube(
        curve([[x, .48, -.17], [x, .64, -.17], [x, .68, -.14], [x, .68, .05], [x, .64, .09], [x, .48, .09]], 12),
        .009,
        7
      ).cyl([x, .3, -.06], [farX, .3, -.06], .012, .012, 8)
    geo.set(RUBBER, [.3, .3, .31], CLEAN).cyl([x, .925, -.33], [x, .925, -.42], .0165, .0165, 10).slab(x - .025, .685,
      -.14, x + .025, .712, .06, .01)
    const turn = dice.between(-.6, .6)
    geo.push().move(x, 0, .235).rotY(turn)
    geo.set(STEEL, CHROME, WORN).tube([[0, .2, 0], [0, .155, -.005], [side * .02, .14, -.015], [side * .02, .08,
      -.035]], .007, 6)
    geo.set(RUBBER, [.7, .7, .7], CLEAN).cyl([-.013, .08, -.035], [.013, .08, -.035], .08, .08, geo.low ? 12 : 20)
    geo.set(STEEL, CHROME, WORN).cyl([-.015, .08, -.035], [.015, .08, -.035], .04, .04, 12)
    geo.pop()
    const up = dice.chance(.35)
    geo.push().move(x - side * .005, .12, .37).rotZ(up ? -side * 1.35 : 0)
    geo.set(STEEL, DARK, WORN).slab(Math.min(0, -side * .15), -.006, -.02, Math.max(0, -side * .15), .006, .12, .004)
    geo.pop()
  }
  geo.set(STEEL, CHROME, WORN).tube([[-.19, .2, -.03], [.19, .47, -.03]], .009, 7).tube([[.19, .2, .01], [-.19, .47,
    .01]], .009, 7)
  geo.set(FABRIC, [.2, .22, .26], CLEAN)
  cloth((u,
    v) => [(u - .5) * .38, .485 - .035 * Math.sin(u * Math.PI) * (.5 + .5 * Math.sin(v * Math.PI)), .21 - v * .4]
  )
  const back = (u, v) => [(u - .5) * .38, .5 + v * .36, -.198 - v * .025 - .035 * Math.sin(u * Math.PI)]
  geo.sheet(8, 5, back).sheet(8, 5, (u, v) => {
    const pos = back(1 - u, v)
    pos[2] -= .004
    return pos
  })
}

// cast in bronze, from the chest up. The foot is at y = 0, the face towards +z
export function bust(geo) {
  geo.set(STEEL, [1.75, 1.22, .62], { rust: .08, grow: .15 })
  geo.lathe(0, 0, 0, [[0, 0], [.085, 0], [.085, .015], [.05, .03], [.045, .06], [0, .06]], 20)
  body(geo, 0, 0, 0, [[.05, .055, .045, 0], [.065, .1, .062, .008], [.1, .148, .082, .014], [.14, .176, .088, .012], [
    .172,
    .183,
    .084,
    .004
  ], [.196, .17, .076, -.004], [.214, .132, .068, -.008], [.228, .092, .062, -.01], [.246, .066, .058, -.008], [.28,
    .055, .056, 0], [.33, .053, .058, .008]], 28)
  geo.sheet(geo.low ? 34 : 48, geo.low ? 30 : 40, (u, v) => {
    const y = 1 - v * 2
    const place = 1 - u * 2
    const angle = Math.PI * Math.sign(place) * Math.abs(place) ** 1.8
    // most points at the face
    const width = Math.abs(angle)
    const wide = Math.sqrt(Math.max(0, 1 - Math.abs(y) ** 2.3))
    const jaw = y < 0 ? 1 - .3 * (-y) ** 1.3 : 1
    const front = Math.max(0, Math.cos(angle))
    const hair = Math.max(1 / (1 + Math.exp(-(y - .5) * 22)),
      1 / (1 + Math.exp(-(width - 1.75) * 12)) / (1 + Math.exp(-(y + .5) * 12)))
    const nose = y < .22 && y > -.24 ? .026 * bell(angle, .15) * (y > -.14 ? (.22 - y) / .36 : 1 - (-.14 - y) / .1) : 0
    const faceFront = nose - .011 * bell(width - .4, .17) * bell(y - .12, .11) +
      .006 * bell(y - .28, .07) * bell(angle, .6) +
      .0055 * bell(angle, .26) * (bell(y + .4, .04) + bell(y + .5, .045)) -
      .003 * bell(y + .45, .012) * bell(angle, .25) +
      .009 * bell(angle, .32) * bell(y + .76, .13) + hair * (.007 + .0025 * Math.sin(angle * 19 + y * 9))
    const ear = .018 * bell(width - 1.62, .1) * bell(y + .02, .2)
    return [Math.sin(angle) * (.073 * wide * jaw + faceFront * (1 - front) + ear + hair * .004), .424 + y * .122, .012 +
      Math.cos(angle) *
        (Math.cos(angle) > 0 ? .088 * wide ** .8 : .092 * wide * (y < 0 ? 1 - .42 * Math.min(1, -y * 1.5) : 1)) +
      faceFront * (Math.cos(angle) > 0 ? front : Math.cos(angle))]
  })
}

export function chairs(geo, count, tint) { // pressed shells on one beam
  const wide = .5
  for (let i = 0; i < count; i++) {
    geo.push().move((i - (count - 1) / 2) * wide, .4, .245).basis([.84, 0, 0], [0, .84, 0], [0, 0, .84])
    shell(geo, tint)
    geo.pop()
    geo.set(STEEL, DARK, WORN)
    for (const width of [-.09, .09]) {
      geo.slab((i - (count - 1) / 2) * wide + width - .012, .35, .13, (i - (count - 1) / 2) * wide + width + .012, .372,
        .33, .002)
    }
  }
  geo.set(STEEL, DARK, WORN).slab(-count * wide / 2 + .05, .3, .205, count * wide / 2 - .05, .35, .255, .006)
  for (const x of [-count * wide * .32, count * wide * .32]) {
    geo.slab(x - .02, .03, .21, x + .02, .3, .25, .004)
    geo.tube(curve([[x, .012, .06], [x, .04, .16], [x, .045, .23], [x, .04, .3], [x, .012, .4]], 8), .016, 7)
    geo.set(RUBBER, [.3, .3, .3], CLEAN)
    for (const z of [.06, .4]) geo.cyl([x, 0, z], [x, .012, z], .024, .022, 10)
    geo.set(STEEL, DARK, WORN)
  }
}
