// Small things people live with: clothes on their hangers, shoes, wash basins, the common desk chair, school chairs and
// a globe.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { cushion } from './cushion.js'
import { shell } from './seats.js'
import { body } from './shops.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, FABRIC, CERAMIC, RUBBER } = MATERIAL
const CLEAN = { rust: 0, grow: .06 }
const PAINTED = { rust: .2, grow: .14, variant: 4 }

// seen from the side: it hangs from a rail along x at height y, its shoulders along z
export function garment(geo, dice, x, y, z, cloth, len) {
  const kind = dice.weighted({ shirt: 4, coat: 2, trousers: 2 })
  const top = y - .1
  const thick = kind === 'coat' ? .05 : .034
  const phase = dice.between(0, 6)
  const lean = dice.between(-.03, .03)
  geo.set(STEEL, [1.3, 1.3, 1.3], CLEAN).tube(
    curve([[x, y - .09, z], [x, y - .02, z], [x, y + .015, z - .014], [x, y + .018, z + .012], [x, y - .002, z + .017]],
      10),
    .0028,
    5
  )
  if (kind === 'trousers') {
    geo.tube([[x, y - .09, z], [x, y - .14, z - .19], [x, y - .14, z + .19], [x, y - .09, z]], .003, 5)
    geo.set(FABRIC, cloth, CLEAN)
    for (const side of [-1, 1]) {
      geo.sheet(6, 8, (u, v) => {
        const here = (.5 - u) * side
        return [x + side * (.006 + .02 * Math.sin(v * 3) + .003 * Math.sin(u * 9 + phase)),
          y - .135 - v * Math.min(.62, len), z + here * .24 * (1 + v * .06)]
      }, 2.5)
    }
    return
  }
  const halfWidthAt = v => .035 + .175 * Math.min(1, v * 9) ** .55 + .02 * v
  const surfaceAt = (u, v) => {
    const here = -u * TAU
    const wide = Math.min(1, v * 7 + .15)
    return [
      x + lean * v + Math.sin(here) * thick * wide * (.7 + .3 * v) + .009 * v * Math.sin(Math.cos(here) * 11 + phase),
      top - .055 * Math.min(1, v * 9) - v * len,
      z + Math.cos(here) * halfWidthAt(v)
    ]
  }
  geo.set(FABRIC, cloth, CLEAN).sheet(26, 14, surfaceAt, 3)
  for (const side of [-1, 1]) {
    const long = Math.min(len * .95, .58)
    geo.tube(
      curve([[x, top - .06, z + side * .165], [x + lean * .3, top - .11, z + side * .215], [x + lean + .012, top - .35,
        z + side * .228], [x + lean + .01, top - .1 - long, z + side * .205]], 12),
      share => .046 - share * .014,
      9
    )
  }
  if (kind === 'coat') {
    geo.set(FABRIC, cloth.map(v => v * .6), CLEAN).tube([[x, top + .005, z - .06], [x + .02, top + .012, z], [x,
      top + .005, z + .06]], .016, 7)
  }
}

export function shoe(geo, x, y, z, tint, yaw = 0) {
  geo.push().move(x, y, z).rotY(yaw)
  geo.set(RUBBER, [.25, .22, .2], CLEAN)
  body(geo, 0, 0, 0, [[0, .04, .13, .02], [.004, .043, .135, .02], [.02, .043, .135, .02], [.021, .035, .12, .02]], 18)
  body(geo, 0, 0, 0, [[0, .042, .058, .09], [.02, .044, .06, .09], [.021, .03, .04, .09]], 16)
  geo.set(CERAMIC, tint, { ...PAINTED, rust: 0 })
  body(geo, 0, .018, 0, [[0, .041, .056, .089], [.022, .041, .055, .086], [.04, .034, .045, .078], [.05, .018, .026,
    .066], [.052, 0, 0, .06]], 16)
  body(geo, 0, .018, 0, [[0, .039, .13, .02], [.03, .039, .122, .014], [.052, .036, .09, -.016], [.075, .034, .062,
    -.042], [.095, .034, .056, -.048], [.096, .026, .046, -.048], [.06, .024, .044, -.046]], 18)
  geo.pop()
}

export function basin(...args) {
  return made('china', basin_, args)
}

// half a washstand, .9 wide, pressed in one piece with its bowl; y is the top
function basin_(geo, x, y, tint) {
  const farX = .45
  const farZ = .235
  const ROW = [[0, 0, -.128], [0, .45, -.124], [0, .8, -.095], [0, .96, -.03], [0, 1.02, .003], [0, 1.1, .001], [1, .97,
    0], [1, 1, -.012], [1, 1, -.08]]
  const at = (u, v) => {
    const cur = (u % 1) * 4
    const corner = Math.floor(cur)
    const along = (cur - corner) * 2 - 1
    const [dirX, dirZ] = [[-along, 1], [-1, -along], [along, -1], [1, along]][corner]
    const distance = Math.hypot(dirX, dirZ)
    const j = Math.min(ROW.length - 1.0001, Math.max(0, v * (ROW.length - 1)))
    const i = j | 0
    const slope = j - i
    const place = ([square, wide, y]) =>
      square
        ? [dirX * farX * wide, y, dirZ * farZ * wide]
        : [dirX / distance * .19 * wide, y, dirZ / distance * .15 * wide]
    const here = place(ROW[i])
    const next = place(ROW[i + 1])
    return [x + here[0] + (next[0] - here[0]) * slope, y + here[1] + (next[1] - here[1]) * slope,
      .27 + here[2] + (next[2] - here[2]) * slope]
  }
  geo.set(CERAMIC, tint, { ...PAINTED, grow: .05 }).sheet(40, geo.low ? 13 : 8, at, 1.5)
  geo.lathe(x, y, .27, [[0, -.14], [.1, -.136], [.17, -.1], [.21, -.075]], 20)
  geo.set(STEEL, [1.1, 1.1, 1.1], { rust: .5, grow: 0 }).cyl([x, y - .13, .27], [x, y - .122, .27], .026, .024, 14)
  geo.set(CERAMIC, [.03, .03, .03], CLEAN).cyl([x, y - .123, .27], [x, y - .1215, .27], .015, .015, 10)
}

export function deskchair(site) { // foot and top, drawn apart because the top turns
  const { geo } = site
  const dice = diceFor('desk chair', site.seed, ...site.geo.spot())
  const cloth = dice.pick([[.36, .28, .22], [.2, .27, .3], [.42, .16, .1], [.27, .3, .2], [.17, .17, .18]])
  const vinyl = dice.chance(.4)
  const worn = { rust: .45, grow: .1 }
  const pad = (wide, height, deep, lay) => {
    vinyl
      ? geo.set(CERAMIC, cloth, { ...PAINTED, rust: 0 })
      : geo.set(FABRIC, cloth.map(v => v * 1.2), { rust: 0, grow: .1 })
    cushion(geo, dice, wide, height, deep, { stepsU: 12, stepsV: 11, split: .12, ...lay })
  }
  const foot = () =>
    geo.loose(dice, () => {
      geo.set(STEEL, DARK, worn).cyl([0, .075, 0], [0, .14, 0], .034, .03, 12)
      for (let i = 0; i < 5; i++) {
        const here = i * TAU / 5
        const cosine = Math.cos(here)
        const sine = Math.sin(here)
        geo.set(STEEL, DARK, worn).tube([[0, .11, 0], [cosine * .14, .1, sine * .14], [cosine * .265, .072,
          sine * .265]], share => .02 - share * .007, 6)
        geo.set(RUBBER, [.3, .3, .3], CLEAN)
        for (const side of [-1, 1]) {
          geo.cyl([cosine * .27 - sine * side * .006, .027, sine * .27 + cosine * side * .006], [
            cosine * .27 - sine * side * .024,
            .027,
            sine * .27 + cosine * side * .024
          ], .027, .025, 10)
        }
      }
    })
  const top = () =>
    geo.loose(dice, () => {
      geo.set(STEEL, [1, 1, 1], { rust: .3, grow: .05 }).cyl([0, .13, 0], [0, .4, 0], .016, .016, 10)
      geo.set(STEEL, DARK, worn).cyl([0, .13, 0], [0, .28, 0], .026, .026, 10).slab(-.09, .39, -.1, .09, .415, .12,
        .004)
        .tube([[.09, .4, 0], [.2, .395, 0], [.235, .38, 0]], .007, 6)
      geo.set(CERAMIC, [.1, .1, .1], PAINTED).slab(-.225, .412, -.22, .225, .428, .215, .006)
      geo.push().move(0, .425, 0)
      pad(.47, .085, .45, { sag: .03, crown: .012 })
      geo.pop()
      geo.set(STEEL, DARK, worn).tube(curve([[0, .402, .1], [0, .402, .225], [0, .45, .272], [0, .72, .265]], 10), .015,
        8)
      geo.push().move(0, .8, .245).rotX(.1)
      geo.set(CERAMIC, [.1, .1, .1], PAINTED).slab(-.2, -.19, 0, .2, .19, .014, .006)
      geo.rotX(-Math.PI / 2)
      pad(.42, .075, .4, { sag: .022, crown: .01 })
      geo.pop()
    })
  return [foot, top]
}

const DARK = [.45, .45, .45]

export function schoolchair(site, x, z, tint) {
  const { geo } = site
  geo.loose(diceFor('coat stand', site.seed, ...site.geo.spot()), () => {
    geo.push().move(x, 0, z).rotY(Math.PI)
    geo.set(STEEL, DARK, { rust: .5, grow: .1 })
    for (const side of [-1, 1]) {
      geo.tube([[side * .175, .01, .19], [side * .14, .325, .13], [side * .14, .325, -.12], [side * .175, .01, -.2]],
        .0095, 7)
    }
    for (const index of [-.1, .1]) geo.cyl([-.14, .325, index], [.14, .325, index], .008, .008, 6)
    geo.set(RUBBER, [.3, .3, .3], CLEAN)
    for (const side of [-1, 1]) {
      for (const index of [.19, -.2]) geo.cyl([side * .175, 0, index], [side * .174, .025, index], .014, .013, 8)
    }
    geo.push().move(0, .355, 0).basis([.74, 0, 0], [0, .74, 0], [0, 0, .74])
    shell(geo, tint)
    geo.pop().pop()
  })
}

// longitude, latitude and half sizes: near enough for a schoolroom
const LAND = [[20, 8, 17, 27], [8, 22, 24, 13], [24, -20, 11, 15], [15, 50, 24, 13], [60, 55, 45, 17], [105, 55, 38,
  20], [105, 33, 19, 13], [78, 20, 9, 14], [45, 24, 12, 11], [103, 14, 7, 12], [-100, 48, 27, 17], [-105, 62, 38, 11], [
  -92,
  33,
  16,
  10
], [-150, 64, 14, 7], [-100, 20, 6, 8], [-61, -8, 17, 17], [-65, -32, 8, 21], [134, -25, 19, 11], [-42, 72, 13, 10], [
  47,
  -19,
  3,
  7
], [115, 0, 7, 5], [140, -5, 8, 4], [138, 37, 3, 6]]

export function globe(geo, x, y, z, radius) {
  const from = geo.vertexCount
  geo.set(CERAMIC, [.1, .27, .42], { rust: 0, grow: 0, variant: 2 }).sheet(72, 40, (u, v) => {
    const here = u * TAU
    const angle = (.5 - v) * Math.PI
    return [x + Math.cos(here) * Math.cos(angle) * radius, y + Math.sin(angle) * radius,
      z + Math.sin(here) * Math.cos(angle) * radius]
  })
  geo.paint(from, (u, v) => {
    const lon = 180 - u * 360
    const lat = 90 - v * 180
    if (lat < -70 || lat > 82) return [.8, .82, .8]
    let toLand = 9
    for (const [x, y, first, amount] of LAND) {
      let distance = Math.abs(lon - x)
      if (distance > 180) distance = 360 - distance
      toLand = Math.min(toLand, (distance / first) ** 2 + ((lat - y) / amount) ** 2)
    }
    toLand += .16 * Math.sin(lon * .31) * Math.sin(lat * .37 + 1)
    if (toLand > 1) return Math.abs(lat) < 2 ? [.3, .4, .46] : [.1, .28, .4]
    const dry = Math.exp(-(((Math.abs(lat) - 23) / 10) ** 2))
    return [.34 + dry * .3, .38 + dry * .12, .17 + dry * .05]
  })
}
