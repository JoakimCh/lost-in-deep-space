// The table in a shared galley: laid for a meal, somebody halfway through the potatoes, or the chairs up because the
// floor was next.
import { MATERIAL, curve } from './geo.js'
import { chair } from './household.js'
import { leg } from './turner.js'
import { spin } from './shared.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, TIMBER, CERAMIC, FABRIC } = MATERIAL
const CLEAN = { rust: 0, grow: .05 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const PAINTED = { rust: .12, grow: .1, variant: 4 }
const WORN = { rust: .15, grow: .03 }
const WOOD = [[1.25, .92, .6], [.8, .52, .33], [1.0, .68, .42]]

const CHECK = [[[.62, .13, .1], [.9, .86, .74]], [[.16, .32, .5], [.88, .88, .82]], [[.2, .42, .26], [.9, .87, .74]], [[
  .78,
  .52,
  .14
], [.92, .88, .76]]]

const GLAZE = [[.75, .2, .13], [.16, .4, .52], [.85, .6, .14], [.25, .45, .22], [.9, .87, .78]]
const TABLE_LONG = .78
const TABLE_WIDE = .36
const TOP = .768

// Where there is room to walk all the way round it: [along, across], or null. fronts: floor that must stay
// free
export function spot(roomWidth, roomDepth, alongX, colliders, fronts, halfWide, halfDeep) {
  const at = (u, v, margin) => {
    const x0 = (alongX ? u - halfWide : v - halfDeep) - margin
    const x1 = (alongX ? u + halfWide : v + halfDeep) + margin
    const z0 = (alongX ? v - halfDeep : u - halfWide) - margin
    const z1 = (alongX ? v + halfDeep : u + halfWide) + margin
    const hit = (colliders, i) =>
      colliders[i + 1] < 1.8 && colliders[i + 4] > .06 && colliders[i] < x1 && colliders[i + 3] > x0 &&
      colliders[i + 2] < z1 && colliders[i + 5] > z0
    for (let i = 0; i < colliders.length; i += 6) {
      if (hit(colliders, i)) return false
    }
    return !fronts.some(front => hit(front, 0))
  }
  for (const margin of [.75, .62]) {
    let best = null
    let away = 1e9
    for (let u = 1.2; u < roomWidth - 1.2; u += .1) {
      for (let v = 1; v < roomDepth - .99; v += .1) {
        const far = Math.abs(u - roomWidth / 2) + Math.abs(v - roomDepth / 2) * .6
        if (far < away && at(u, v, margin)) {
          best = [u, v]
          away = far
        }
      }
    }
    if (best) return best
  }
  return null
}

// oilcloth in checks of six centimetres, hanging a hand's breadth over the edge
function cloth(geo, dice) {
  const [tintA, tintB] = dice.pick(CHECK)
  const across = .06
  const count = 32
  const rows = 18
  const worn = [dice.between(-.5, .5), dice.between(-.2, .2)]
  const phase = dice.between(0, 6)
  const pointAt = (i, j) => {
    const x = (i - count / 2) * across
    const z = (j - rows / 2) * across
    const overX = Math.max(0, Math.abs(x) - TABLE_LONG - .004)
    const overZ = Math.max(0, Math.abs(z) - TABLE_WIDE - .004)
    const lay = Math.max(overX, overZ)
    const width = .01 * Math.sin((overX ? z : x) * 13 + phase) * Math.min(1, lay * 9)
    return [Math.sign(x) * (Math.min(Math.abs(x), TABLE_LONG + .004) + (overX ? .008 + overX * .1 + width : 0)),
      TOP + .002 - lay,
      Math.sign(z) * (Math.min(Math.abs(z), TABLE_WIDE + .004) + (overZ ? .008 + overZ * .1 + width : 0))]
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < count; i++) {
      const corner1 = pointAt(i, j + 1)
      const corner2 = pointAt(i + 1, j + 1)
      const corner3 = pointAt(i + 1, j)
      const corner4 = pointAt(i, j)
      const u = [corner2[0] - corner4[0], corner2[1] - corner4[1], corner2[2] - corner4[2]]
      const v = [corner1[0] - corner3[0], corner1[1] - corner3[1], corner1[2] - corner3[2]]
      const normal = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]
      const distance = Math.hypot(...normal)
      if (distance < 1e-6) continue
      const middle = [(corner1[0] + corner3[0]) / 2, (corner1[2] + corner3[2]) / 2]
      const wear = Math.exp(-(((middle[0] - worn[0]) / .24) ** 2 + ((middle[1] - worn[1]) / .16) ** 2)) * .45
      const tint = (i + j) % 2 ? tintA : tintB
      geo.set(CERAMIC, tint.map((v, index) => v + ([.78, .74, .62][index] - v) * wear), SMOOTH).quad(
        corner1,
        corner2,
        corner3,
        corner4,
        normal.map(v => v / distance)
      )
    }
  }
}

function bowl(geo, x, z, tint, y = TOP + .003) {
  geo.push().move(x, y, z)
  geo.set(CERAMIC, tint, SMOOTH)
  const OUTSIDE = [[.0004, .001], [.036, 0], [.04, .008], [.066, .032], [.078, .056]]
  const INSIDE = [[.078, .056], [.074, .056], [.062, .034], [.034, .012], [.0004, .01]]
  for (const profile of [OUTSIDE, INSIDE]) {
    for (let i = 0; i < 4; i++) spin(geo, 24, [profile[i], profile[i + 1]])
  }
  geo.pop()
}

function spoon(geo, x, z, angle) {
  geo.push().move(x, TOP + .004, z).rotY(angle)
  geo.set(STEEL, [1.4, 1.38, 1.3], WORN).slab(-.004, 0, -.02, .004, .003, .1, .001).slab(-.007, 0, .09, .007, .003,
    .125, .001).blob(0, .003, -.04, .016, .004, .024, 12, 0)
  geo.pop()
}

function pot(geo, dice, tint) { // enamel, the lid a little to one side, the ladle left in
  geo.set(TIMBER, [.6, .4, .25], CLEAN).cyl([0, TOP + .002, 0], [0, TOP + .018, 0], .11, .11, 22)
  geo.push().move(0, TOP + .018, 0)
  geo.set(CERAMIC, tint, PAINTED).lathe(0, 0, 0, [[0, 0], [.115, 0], [.128, .012], [.13, .15]], 30)
  geo.set(CERAMIC, [.1, .1, .11], SMOOTH).lathe(0, 0, 0, [[.13, .15], [.134, .154], [.13, .158], [.126, .154]], 30)
  geo.set(CERAMIC, [.72, .7, .64], PAINTED).lathe(0, 0, 0, [[.126, .154], [.124, .02], [0, .016]], 30)
  geo.set(CERAMIC, [.16, .1, .06], PAINTED).cyl([0, .05, 0], [0, .056, 0], .123, .123, 26)
  for (const side of [-1, 1]) {
    geo.set(CERAMIC, [.1, .1, .11], SMOOTH).tube(
      curve([[side * .128, .12, -.035], [side * .16, .125, -.03], [side * .168, .125, 0], [side * .16, .125, .03], [
        side * .128,
        .12,
        .035
      ]], 9),
      .007,
      7
    )
  }
  geo.push().move(.035, .163, .025).rotZ(-.1).rotX(.06)
  geo.set(CERAMIC, tint, PAINTED).lathe(0, 0, 0, [[.133, 0], [.133, .005], [.09, .02], [.02, .028], [0, .028]], 30)
  geo.set(CERAMIC, [.1, .1, .11], SMOOTH).lathe(0, .028, 0, [[.008, 0], [.008, .01], [.018, .017], [.014, .027], [0,
    .029]], 16)
  geo.pop()
  geo.set(STEEL, [1.35, 1.32, 1.25], WORN).tube(
    curve([[-.05, .06, -.05], [-.092, .16, -.088], [-.13, .27, -.12], [-.15, .285, -.135], [-.158, .27, -.14]], 11),
    .005,
    7
  )
  geo.pop()
}

function loaf(geo, dice, x, z) { // on its board, with the knife. It has been there a very long time
  geo.push().move(x, TOP + .003, z).rotY(dice.between(-.4, .4))
  geo.set(TIMBER, [1.1, .78, .48], CLEAN).slab(-.17, 0, -.1, .17, .018, .1, .008)
  geo.set(CERAMIC, [.3, .19, .1], { rust: 0, grow: .22, variant: 4 }).sheet(26, 14, (u, v) => {
    const angle = u * TAU
    const height = v * Math.PI / 2
    const scale = Math.cos(height) ** .6
    const cut = .006 * Math.cos(v * 3) * Math.sin(Math.cos(angle) * 14)
    return [-.045 + Math.cos(angle) * .1 * scale, .018 + Math.sin(height) * .07 + cut * scale,
      -Math.sin(angle) * .055 * scale]
  })
  for (let i = 0; i < 2; i++) {
    geo.push().move(.085 + i * .03, .021 + i * .008, .012 - i * .01).rotY(.2 + i * .4)
    geo.set(CERAMIC, [.42, .32, .18], { rust: 0, grow: .18, variant: 4 }).slab(-.04, 0, -.045, .04, .011, .045, .005)
    geo.pop()
  }
  geo.set(STEEL, [1.35, 1.33, 1.28], WORN).slab(-.12, .019, .073, .06, .021, .092, .001)
  geo.set(TIMBER, [.35, .2, .12], CLEAN).slab(.06, .018, .071, .16, .031, .09, .005)
  geo.pop()
}

const jug = (geo, x, z, tint) => {
  geo.set(CERAMIC, tint, SMOOTH).lathe(x, TOP + .003, z, [[0, 0], [.048, 0], [.062, .03], [.06, .09], [.04, .15], [.046,
    .185], [
    .042,
    .185
  ], [.036, .15], [.054, .09], [0, .02]], 24).tube(
    curve([[x + .04, TOP + .165, z], [x + .085, TOP + .16, z], [x + .095, TOP + .11, z], [x + .058, TOP + .06, z]], 9),
    .0065,
    7
  )
}

function high(site, dice, tint) { // the smallest one's own chair, with a tray, looking along +z
  const { geo } = site
  const height = .56
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.set(TIMBER, tint, CLEAN).cyl([leftRight * .23, 0, side * .22], [leftRight * .15, height, side * .13], .015,
        .017, 9)
    }
    geo.cyl([leftRight * .21, .2, -.19], [leftRight * .21, .2, .19], .009, .009, 7).cyl([leftRight * .145, height,
      -.13], [leftRight * .15, height + .4, -.19], .014, .012, 8).cyl([leftRight * .148, height, .1], [leftRight * .152,
        height + .19, .12], .01, .01, 7)
      .slab(leftRight * .155 - .014, height + .19, -.16, leftRight * .155 + .014, height + .208, .2, .004)
  }
  geo.slab(-.21, .2, .185, .21, .215, .24, .004).slab(-.17, height, -.15, .17, height + .02, .15, .006)
  for (const y of [.12, .24, .34]) {
    geo.slab(-.15, height + y, -.158 - y * .1, .15, height + y + .05, -.146 - y * .1, .003)
  }
  geo.set(CERAMIC, dice.pick(GLAZE), SMOOTH).slab(-.2, height + .208, .06, .2, height + .22, .3, .01)
  geo.set(CERAMIC, [.92, .88, .78], SMOOTH)
  geo.push().move(.03, 0, .18)
  bowl(geo, 0, 0, [.92, .88, .78], height + .221)
  geo.pop()
  geo.hit(0, .45, .02, .48, .9, .5)
}

// Drawn round the middle of the table, its long side along x. big: there is room for the high chair at +x
export function supper(site, seed, big) {
  const { geo } = site
  const dice = diceFor('supper table', seed)
  geo.own(dice, site)
  const parts = dice.pick(WOOD)
  const roll = dice.weighted({ laid: 3, peeling: 2, mopping: 2 })
  const kind = roll === 'mopping' && !big ? 'laid' : roll
  const seats = [[-.38, 1], [.38, 1], [-.38, -1], [.38, -1]]
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.push().move(leftRight * (TABLE_LONG - .08), .74, side * (TABLE_WIDE - .07)).rotZ(-Math.PI / 2)
      geo.set(TIMBER, parts, CLEAN)
      leg(geo)
      geo.pop()
    }
  }
  geo.set(TIMBER, parts, CLEAN).slab(-TABLE_LONG + .08, .64, -TABLE_WIDE + .06, TABLE_LONG - .08, .738,
    -TABLE_WIDE + .08, .003).slab(-TABLE_LONG + .08, .64, TABLE_WIDE - .08, TABLE_LONG - .08, .738, TABLE_WIDE - .06,
      .003).slab(-TABLE_LONG + .07, .64, -TABLE_WIDE + .08, -TABLE_LONG + .09, .738, TABLE_WIDE - .08, .003).slab(
      TABLE_LONG - .09,
      .64,
      -TABLE_WIDE + .08,
      TABLE_LONG - .07,
      .738,
      TABLE_WIDE - .08,
      .003
    ).slab(-TABLE_LONG, .738, -TABLE_WIDE, TABLE_LONG, TOP, TABLE_WIDE, .004)
  geo.hit(0, .38, 0, TABLE_LONG * 2, .77, TABLE_WIDE * 2)
  if (kind !== 'mopping') {
    cloth(geo, dice)
    seats.forEach(([x, depth]) => {
      const out = dice.chance(.3) ? dice.between(.1, .15) : dice.between(.02, .06)
      geo.push().move(x + dice.between(-.04, .04), 0, depth * (TABLE_WIDE + .05 + out)).rotY(
        (depth > 0 ? Math.PI : 0) + (out > .09 ? dice.between(-.3, .3) : dice.between(-.05, .05))
      )
      chair(geo, dice, parts)
      geo.hit(0, .44, 0, .36, .88, .36)
      geo.pop()
    })
  }
  if (kind === 'laid') {
    const glaze = dice.pick(GLAZE)
    geo.push().rotY(dice.between(-.5, .5))
    pot(geo, dice, dice.pick(GLAZE))
    geo.pop()
    for (const [x, depth] of seats) {
      const width = dice.between(-.02, .02)
      bowl(geo, x + width, depth * (TABLE_WIDE - .11), dice.chance(.8) ? glaze : dice.pick(GLAZE))
      spoon(geo, x + width + .115, depth * (TABLE_WIDE - .11), (depth > 0 ? 0 : Math.PI) + dice.between(-.15, .15))
    }
    loaf(geo, dice, .5, 0)
    jug(geo, -.42, .02, dice.pick(GLAZE))
    site.use('look', [0, .95, 0], { what: 'laid', label: 'The table' })
  }
  if (kind === 'peeling') { // a basin, a heap of peel, and the ones not done yet
    const x = -.32
    const z = .1
    geo.set(CERAMIC, [.86, .85, .78], PAINTED).lathe(x, TOP + .003, z, [[0, 0], [.12, 0], [.17, .08], [.185, .084], [
      .18,
      .088
    ], [.165, .08], [.115, .008], [0, .008]], 30)
    geo.set(CERAMIC, [.12, .22, .4], SMOOTH).lathe(x, TOP + .003, z, [[.183, .083], [.188, .086], [.183, .089]], 30)
    const spud = (atX, atY, atZ, pale) => {
      geo.push().move(atX, atY, atZ).rotY(dice.between(0, 6))
      geo.set(CERAMIC, (pale ? [.5, .42, .24] : [.3, .2, .12]).map(v => v * dice.between(.85, 1.1)), { rust: 0,
        grow: .15, variant: 4 })
        .blob(0, 0, 0, dice.between(.026, .034), dice.between(.02, .025), dice.between(.022, .027), 11, .16)
      geo.pop()
    }
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4
      const radius = i < 6 ? .075 : .03
      spud(x + Math.cos(angle) * radius, TOP + (i < 6 ? .038 : .07), z + Math.sin(angle) * radius, 1)
    }
    for (let i = 0; i < 7; i++) {
      spud(.36 + (i % 3) * .068 + dice.between(-.012, .012), TOP + .025,
        -.12 + (i / 3 | 0) * .07 + dice.between(-.01, .01), 0)
    }
    for (let i = 0; i < 30; i++) {
      const turn = dice.between(0, 6.28)
      const wide = Math.sqrt(dice.random()) * .09
      const length = dice.between(.02, .04)
      const width = dice.between(.005, .008)
      const bend = dice.between(8, 22)
      const angle = dice.between(0, 6.28)
      const y = TOP + .005 + (.09 - wide) * .22 * dice.random()
      geo.push().move(.06 + Math.cos(turn) * wide, y, .1 + Math.sin(turn) * wide * .8).rotY(angle)
      const surfaceAt = (u, v) => {
        const across = (u - .5) * 2 * length
        return [Math.sin(across * bend) / bend, (1 - Math.cos(across * bend)) / bend + .001,
          (.5 - v) * 2 * width + across * .3]
      }
      geo.set(CERAMIC, dice.chance(.6) ? [.27, .17, .09] : [.5, .4, .22], { rust: 0, grow: .1, variant: 4 }).sheet(5, 1,
        surfaceAt, .5)
        .sheet(5, 1, (u, v) => surfaceAt(1 - u, v), .5)
      geo.pop()
    }
    geo.push().move(.2, TOP + .003, .22).rotY(1.2)
    geo.set(STEEL, [1.35, 1.33, 1.28], WORN).slab(0, .002, -.007, .075, .0035, .007, .001)
    geo.set(TIMBER, [.4, .22, .13], CLEAN).slab(-.085, 0, -.008, 0, .013, .008, .004)
    geo.pop()
    jug(geo, .62, .16, dice.pick(GLAZE))
    site.use('look', [0, .92, .05], { what: 'peeling', label: 'Potatoes' })
  }
  if (kind === 'mopping') { // chairs up, seats on the table, and the bucket beside it
    for (const [x, depth] of seats) {
      geo.push().move(x + dice.between(-.03, .03), TOP + .457, depth * (TABLE_WIDE - .02))
      if (depth < 0) geo.rotY(Math.PI)
      geo.rotX(Math.PI).rotY(dice.between(-.05, .05))
      chair(geo, dice, parts)
      geo.pop()
    }
    geo.hit(0, .98, 0, 1.2, .44, TABLE_WIDE * 2 + .3)
    const x = -TABLE_LONG - .24
    const z = TABLE_WIDE - .1
    geo.set(STEEL, [1.05, 1.08, 1.1], { rust: .3, grow: .05 }).lathe(x, 0, z, [[0, .004], [.105, 0], [.11, .01], [.145,
      .27], [.151, .275], [.145, .28], [.138, .27], [.104, .02], [0, .02]], 28).tube(
        curve([[x - .145, .26, z], [x - .13, .19, z + .09], [x, .15, z + .15], [x + .13, .19, z + .09], [x + .145, .26,
          z]], 13),
        .004,
        6
      )
    geo.set(CERAMIC, [.13, .12, .1], PAINTED).cyl([x, .05, z], [x, .056, z], .11, .11, 22)
    geo.set(TIMBER, [1.15, .82, .5], CLEAN).cyl([x + .01, .1, z - .02], [x + .2, 1.26, z - .16], .012, .012, 10)
    geo.set(FABRIC, [.9, .86, .74], CLEAN)
    for (let i = 0; i < 14; i++) {
      const angle = i * TAU / 14
      const radius = .035 + .05 * dice.random()
      geo.tube(
        curve([[x + .014, .17, z - .024], [x + Math.cos(angle) * radius * .7, .13, z + Math.sin(angle) * radius * .7], [
          x + Math.cos(angle) * radius,
          .06,
          z + Math.sin(angle) * radius
        ]], 6),
        .009,
        6
      )
    }
    geo.hit(x, .16, z, .3, .32, .3)
    site.use('look', [x, .5, z], { what: 'mopping', label: 'Bucket and mop' })
  } else if (big && dice.chance(.55)) {
    geo.push().move(TABLE_LONG + .36, 0, dice.between(-.05, .05)).rotY(-Math.PI / 2 + dice.between(-.2, .2))
    high(site, dice, dice.pick(WOOD))
    geo.pop()
  }
  geo.back()
  if (kind !== 'mopping') site.surf([-TABLE_LONG + .13, TOP + .006, -.3])
}
