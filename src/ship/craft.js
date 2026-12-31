// Chapels, laundries and workshops: what people made with their hands, or lit, or hung up to dry.
// Wall pieces: origin at the wall, z out into the room. Middle pieces: origin on the floor in the middle, the long side
// along x.
import { MATERIAL, curve, plank } from './geo.js'
import { PROPS } from './props.js'
import { MIDDLE } from './middle.js'
import { horse, post } from './carve.js'
import { turner } from './turner.js'
import { folding, cart } from './folding.js'
import { diceFor } from '../lib/chance.js'
import * as V from '../lib/vectors.js'

const { STEEL, FABRIC, LAMP, CERAMIC, TIMBER, GLOW } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const PAINTED = { rust: 0, grow: 0, variant: 4 }
const WORN = { rust: .35, grow: .2 }
const DARK = [.5, .5, .52]
const WOOD = [1.35, 1.05, .72]
const BRASS = [2.1, 1.55, .7]
const CLOTH = [[.95, .92, .84], [.62, .74, .8], [.85, .5, .36], [.4, .5, .42], [.92, .8, .5], [.72, .62, .72]]

// ---- the glass: small pieces in rings, each coloured by asking a picture what is there. x, y from -1 to 1
const GOLD = [1, .62, .16]
const NIGHT = [.05, .1, .42]
const WHITE = [.9, .88, .75]

const GLASS = [
  // a star
  (x, y, corner, out) => {
    const width = Math.abs(((corner / 6.28318 * 8 % 1) + 1) % 1 - .5) * 2
    return out < .2
      ? WHITE
      : out < .28 + width * .62
      ? (width > .5 ? GOLD : [1, .34, .1])
      : out > .88
      ? [.5, .06, .08]
      : width > .3 && width < .55
      ? [.12, .4, .7]
      : NIGHT
  },
  // a sun going down into water
  (x, y) => {
    const distance = Math.hypot(x - .1, y - .22)
    const width = y + .1 + Math.sin(x * 7) * .05
    return distance < .26
      ? [1, .8, .4]
      : width > 0
      ? (distance < .5 ? [1, .5, .14] : y > .62 ? [.24, .2, .5] : [.85, .3, .2])
      : width > -.13
      ? [.25, .7, .62]
      : Math.abs(x - .1) < .13 - width * .1 && Math.sin(y * 40) > 0
      ? GOLD
      : width > -.42
      ? [.06, .4, .5]
      : [.03, .16, .4]
  },
  // a tree with fruit
  (x, y) => {
    const distance = Math.hypot(x, (y - .24) * 1.15)
    if (Math.abs(x - Math.sin(y * 4) * .06) < .085 + Math.max(0, -.5 - y) * .7 && y < .2) {
      return [.5, .2, .06]
    }
    if (distance < .56) {
      return Math.sin(x * 23 + 1) * Math.sin(y * 19) > .62
        ? [1, .16, .07]
        : Math.sin(x * 9 + y * 13) > 0
        ? [.16, .55, .12]
        : [.35, .68, .16]
    }
    return y < -.62 ? [.2, .36, .08] : y > .1 ? [.35, .62, .85] : [.62, .78, .8]
  },
  // the ship, on its way to something green
  (x, y, corner, out, room) => {
    const u = x * .8 + y * .6
    const v = y * .8 - x * .6
    if (Math.abs(v) < .1 && u > -.42 && u < .5) return Math.abs(v) < .035 ? GOLD : WHITE
    if (Math.abs(v) < .2 && u > -.56 && u < -.3) return [.8, .3, .16]
    if (Math.abs(v) < .07 + (-.56 - u) * .28 && u < -.56) return [1, .4, .1]
    if (Math.hypot(x - .5, y - .52) < .17) return [.5, .85, .7]
    return room.random() < .07 ? WHITE : y > .2 ? NIGHT : [.1, .07, .34]
  }
]

function rose(site, y, width, on) {
  const { geo } = site
  const dice = site.dice
  const pic = GLASS[site.who[1] % 4]
  const rows = 11
  geo.solid = false
  geo.set(STEEL, [.09, .09, .1], { rust: .1, grow: 0 }).cyl([0, y, .005], [0, y, .035], width * 1.03, width * 1.03, 40)
  for (let j = 0; j < rows; j++) {
    const round = j ? (j / rows) * width + .004 : .001
    const radius = (j + 1) / rows * width - .004
    const count = [8, 12, 18, 24, 30, 36, 40, 44, 48, 52, 56][j]
    for (let i = 0; i < count; i++) {
      const share = 6.28318 / count
      const angle0 = (i + (j & 1) * .5) * share
      const corner = angle0 + share / 2
      const out = (round + radius) / 2 / width
      const lift = .005
      const col = pic(Math.cos(corner) * out, Math.sin(corner) * out, corner, out, dice)
      const bright = dice.between(.62, 1.1) * (on ? .26 : .07)
      const pointAt = (ringRadius, share,
        scale) => [Math.cos(share + scale * lift / ringRadius) * ringRadius,
        y + Math.sin(share + scale * lift / ringRadius) * ringRadius, .04]
      geo.set(on ? LAMP : GLOW, col.map(v => v ** 1.4 * bright), { ...CLEAN, variant: on ? 1 : 0 }).quad(
        pointAt(Math.max(round, .02), angle0, 1),
        pointAt(radius, angle0, 1),
        pointAt(radius, angle0 + share, -1),
        pointAt(Math.max(round, .02), angle0 + share, -1),
        [0, 0, 1]
      )
    }
  } // nothing else of the ship's on that piece of wall

  ;(site.keep ||= []).push(geo.aabb(0, y, .1, width * 2.2, width * 2.2, .3))
  geo.set(STEEL, BRASS, { rust: .25, grow: .1 }).tube(
    Array.from({ length: 41 },
      (_, i) => [Math.cos(i * .15708) * width * 1.05, y + Math.sin(i * .15708) * width * 1.05, .04]),
    .032,
    7
  )
  geo.solid = true
}

// Cloth, seen from both sides. f(s, t) gives points, s along the line, t down
export function drape(geo, many, rows, place) {
  for (const side of [1, -1]) {
    const base = geo.vertexCount
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= many; i++) {
        const share = i / many
        const total = j / rows
        const count = .02
        const normal = V.unit(
          V.cross(V.sub(place(share, total + count), place(share, total - count)),
            V.sub(place(share + count, total), place(share - count, total)))
        )
        geo.vertex(place(share, total), V.mul(normal, side), share * 2, total * 2)
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < many; i++) {
        const corner = base + j * (many + 1) + i
        const innerThird = corner + 1
        const corner3 = corner + many + 1
        const third = corner3 + 1
        if (side > 0) {
          geo.tri(corner, corner3, third)
          geo.tri(corner, third, innerThird)
        } else {
          geo.tri(corner, third, corner3)
          geo.tri(corner, innerThird, third)
        }
      }
    }
  }
}

const hang = (geo, x0, x1, y, height, z, phase, width = .018) =>
  drape(geo, geo.low ? 6 : 10, 4,
    (across,
      down) => [x0 + (x1 - x0) * (across + (across - .5) * -.06 * down),
      y - height * down - Math.sin(across * 3.14159) * .012,
      z + Math.sin(across * 9 + phase) * width * (.25 + down) + Math.sin(down * 3 + phase) * .012])

Object.assign(PROPS, {
  // the wall everybody faced: a round window with a light behind it, a table, and a stand of small flames
  candles(site) {
    const { geo, dice } = site
    const on = site.lampState(.8)
    const some = dice.chance(.6)
    const width = Math.min(1, (site.height - 1.2) / 2 - .06)
    const y = 1.12 + width
    rose(site, y, width, on)
    if (on) {
      const colors = [[1, .6, .3], [1, .5, .3], [.5, .8, .4], [.45, .6, 1]][site.who[1] % 4]
      site.lamp([0, y, .7], colors.map(v => v * 1.5), on, 8)
    }
    geo.set(TIMBER, [1.32, 1.16, .96], WORN).slab(-1.1, 0, .08, 1.1, .9, .6, .03)
    geo.set(FABRIC, dice.pick([[.5, .1, .08], [.12, .2, .4], [.7, .62, .45]]), CLEAN).slab(-.5, .88, .06, .5, .915, .63,
      .01)
      .slab(-.5, .5, .6, .5, .91, .615, .004)
    geo.hit(0, .48, .34, 2.2, .95, .55)
    for (let i = 0; i < 9; i++) {
      const x = -.95 + i * .238
      const height = dice.between(.04, .17)
      const z = dice.between(.2, .5)
      geo.set(CERAMIC, [1.1, 1, .75], CLEAN).cyl([x, .9, z], [x, .92 + height, z], .024, .022, 9)
      const lit = dice.chance(.5)
      geo.set(some && lit ? LAMP : CERAMIC, some && lit ? [1, .55, .2] : [.1, .08, .07], { ...CLEAN,
        variant: some && lit ? 1 : 0 }).blob(x, .94 + height, z, .007, .018, .007, 6, 0)
    }
    if (some) site.lamp([0, 1.2, .6], [.7, .36, .13], 60, 5)
    site.surf([.7, .93, .3])
    { // three steps of glass cups on an iron stand
      const farX = .74
      const farZ = .8
      const cups = []
      geo.push().move(farX, 0, farZ).rotY(-.35)
      geo.set(STEEL, DARK, WORN)
      for (const x of [-.34, .34]) {
        geo.slab(x - .015, 0, -.16, x + .015, .98, -.13, .003).slab(x - .015, 0, .1, x + .015, .76, .13, .003)
      }
      for (let j = 0; j < 3; j++) {
        const y = .76 + j * .1
        const z = .1 - j * .115
        geo.set(STEEL, DARK, WORN).slab(-.37, y - .012, z - .055, .37, y, z + .055, .003)
        for (let i = 0; i < 4; i++) {
          const x = -.27 + i * .18
          geo.set(CERAMIC, [[.85, .22, .12], [.8, .6, .25], [.25, .45, .6]][(i + j) % 3], { ...CLEAN, variant: 2 })
            .lathe(x, y, z, [[0, 0], [.03, 0], [.036, .055], [.032, .055], [.028, .012], [0, .012]], 12)
          geo.set(CERAMIC, [1.1, 1.05, .9], CLEAN).cyl([x, y + .01, z], [x, y + .036, z], .026, .026, 10)
          cups.push(geo.point([x, y + .06, z]))
        }
      }
      geo.hit(0, .45, 0, .74, .9, .3)
      const at = geo.point([0, .98, .1])
      geo.pop()
      site.use('wick', [farX, 1, farZ], { cups, facing: [0, 0, -1] })
    }
  }
})

Object.assign(PROPS, {
  plates(site) { // everybody who lived here and died old, in brass
    const { geo, dice } = site
    geo.set(TIMBER, [.8, .52, .36], WORN).slab(-1.2, .95, 0, 1.2, 2.25, .035, .012)
    geo.solid = false
    for (let j = 0; j < 9; j++) {
      for (let i = 0; i < 7; i++) {
        if (j > 6 && dice.random() < .5 + (j - 7) * .4) continue
        const x = -1.02 + i * .34
        const y = 2.12 - j * .13
        geo.set(STEEL, BRASS.map(v => v * dice.between(.75, 1.05)), { rust: .1, grow: 0 }).slab(x - .145, y - .045,
          .035, x + .145, y + .045, .041, .002)
        geo.set(CERAMIC, [.09, .07, .05], { ...CLEAN, variant: 2 }).slab(x - .11, y + .006, .0405,
          x - .11 + dice.between(.12, .22), y + .02, .0418, 0).slab(x - .06, y - .026, .0405, x + .06, y - .016, .0418,
            0)
      }
    }
    geo.solid = true
    geo.set(TIMBER, [.8, .52, .36], WORN).slab(-1.2, .86, 0, 1.2, .9, .16, .008)
    if (dice.chance(.6)) {
      geo.set(CERAMIC, [.5, .62, .6], CLEAN).lathe(.6, .9, .09, [[0, 0], [.035, 0], [.045, .06], [.028, .11], [.034,
        .13], [
        0,
        .125
      ]], 14)
      for (let i = 0; i < 4; i++) {
        geo.set(TIMBER, [.9, .75, .45], CLEAN).cyl([.6, 1, .09], [.6 + dice.between(-.07, .07), 1.22,
          .09 + dice.between(-.03, .06)], .0025, .0015, 4)
      }
    }
    site.use('look', [0, 1.6, .1], { what: 'plates', label: 'Names', facing: [0, 0, -1] })
  }
})

const plain = { workshop: MIDDLE.workshop }

Object.assign(MIDDLE, {
  laundry(kit, width, halfDeep) { // two lines over the folding table, and what was on them
    const { site, geo, dice, height: roomHeight } = kit
    folding(site, Math.min(width, 1.5))
    {
      const dice = diceFor('laundry lines', site.seed)
      geo.own(dice)
      geo.push()
      width > 2.5
        ? geo.move((dice.chance(.5) ? 1 : -1) * (width - .4), 0, dice.between(-.2, .2)).rotY(dice.between(-.5, .5))
        : geo.move(dice.between(-.6, .6), 0, dice.chance(.5) ? 1.02 : -1.02).rotY(dice.between(-.2, .2))
      cart(site, dice)
      geo.pop()
      geo.back()
    }
    const reach = Math.min(width + .5, 2.1)
    const y = Math.min(2.28, roomHeight - .5)
    geo.solid = false
    for (const z of [-.32, .3]) {
      const at = x => y - .1 * (1 - (x / reach) ** 2)
      geo.set(FABRIC, [1, .98, .9], CLEAN).tube(Array.from({ length: 13 }, (_, i) => {
        const x = -reach + i / 6 * reach
        return [x, at(x), z]
      }), .005, 4)
      geo.set(STEEL, [1.2, 1.2, 1.2], WORN)
      for (const index of [-reach, reach]) geo.cyl([index, y, z], [index, roomHeight, z], .006, .006, 5)
      let x = -reach + .15
      while (x < reach - .3) {
        const what = dice.random()
        const tint = dice.pick(CLOTH)
        const phase = dice.between(0, 6)
        const gap = dice.between(.03, .22)
        let wide = .2
        geo.set(FABRIC, tint.map(v => v * dice.between(.85, 1.05)), { ...CLEAN, variant: 3 })
        // a towel, a pillowcase
        if (what < .34) {
          wide = dice.between(.55, .8)
          if (x + wide > reach - .1) break
          hang(geo, x, x + wide, at(x + wide / 2), dice.between(.62, .95), z, phase, .03)
        } else if (what < .66) { // a shirt, by its hem
          wide = .5
          if (x + wide > reach - .1) break
          const farY = at(x + wide / 2)
          const halfLong = .62
          drape(geo, geo.low ? 8 : 14, 5, (across, down) => {
            const out = Math.abs(across - .5) * 2
            return [x + .03 + (wide - .06) * across,
              farY - (halfLong - (out < .32 ? .05 * (1 - (out / .32) ** 2) : .07 * (out - .32))) * down -
              Math.sin(across * 3.14159) * .012,
              z + Math.sin(across * 9 + phase) * .022 * (.25 + down) + Math.sin(down * 3 + phase) * .012]
          })
          for (const end of [0, 1]) {
            const u = end ? x + wide - .05 : x + .05
            const side = end ? 1 : -1
            drape(geo, 4, 2,
              (hereU,
                v) => [u - side * .045 + side * v * .1 + (hereU - .5) * (.15 - .05 * v),
                farY - halfLong * .74 - v * .44, z + Math.sin(hereU * 5 + phase) * .014 * (1 + v)])
          }
        } // one sock. Never two
        else if (what < .86) {
          wide = .13
          const height = at(x + .06)
          hang(geo, x, x + .11, height, .26, z, phase, .01)
          geo.blob(x + .075, height - .27, z + .01, .075, .04, .045, 9, .05)
        }
        geo.set(TIMBER, [1.6, 1.25, .85], CLEAN)
        for (const width of [.03, wide - .03]) {
          geo.slab(x + width - .006, at(x + width) - .035, z - .012, x + width + .006, at(x + width) + .03, z + .012,
            .002)
        }
        x += wide + gap
      }
    }
    geo.solid = true
    site.use('look', [0, 1.7, 0], { what: 'washing', label: 'The washing', facing: [0, 0, -1] })
  },
  workshop(kit, width, halfDeep) {
    const kind = kit.dice.whole(0, 4)
    const { site, geo, dice } = kit
    if (kind === 0) return plain.workshop(kit, width, halfDeep)
    const lamp = (x, y, z) => {
      geo.set(STEEL, DARK, WORN).cyl([x, y + .2, z], [x, kit.height, z], .008, .008, 6).lathe(x, y, z, [[.24, 0], [
        .2,
        .1
      ], [.05, .2], [0, .21]], 20)
      const variant = site.lampState(.85)
      geo.set(LAMP, variant ? [1, .84, .6] : [.1, .09, .08], { variant }).blob(x, y + .04, z, .045, .045, .045, 10, 0)
      if (variant) site.lamp([x, y - .25, z], [1.7, 1.3, .85], variant, 7)
    }
    if (kind === 1) { // a rowing boat, planked up to the third strake
      const lines = Math.min(width + .7, 1.75)
      const depth = .56
      const height = .5
      const y = .62
      const at = (place, scale) => {
        const width = Math.pow(Math.max(0, 1 - Math.abs(place) ** 2.6), .62)
        const eased = scale * scale
        return [place * lines, y + height * (scale < .02 ? 0 : scale ** 1.7) + .2 * place * place * scale +
          (Math.abs(place) > .9 ? (Math.abs(place) - .9) * .9 : 0),
          depth * width * Math.sin(Math.min(1, scale * 1.05) * 1.5708)]
      }
      geo.set(TIMBER, WOOD, WORN)
      for (const x of [-lines * .55, lines * .55]) {
        geo.slab(x - .04, .5, -.45, x + .04, .58, .45, .008)
        for (const z of [-.38, .38]) geo.slab(x - .03, 0, z - .03, x + .03, .5, z + .03, .006)
      }
      geo.hit(0, .55, 0, lines * 2, 1.1, 1.06)
      geo.set(TIMBER, [1.7, 1.25, .8], CLEAN).slab(-lines * .96, y - .03, -.025, lines * .96, y + .03, .025, .006)
      geo.solid = false
      for (const side of [-1, 1]) {
        geo.tube(curve([[side * lines * .95, y, 0], [side * lines, y + .28, 0], [side * lines * 1.03, y + .78, 0]], 8),
          .028, 7)
      }
      geo.set(TIMBER, [1.9, 1.5, 1], CLEAN)
      for (let i = -4; i <= 4; i++) {
        const turn = i * .19
        for (const side of [-1, 1]) {
          geo.tube(Array.from({ length: 9 }, (_, i) => {
            const lift = at(turn, i / 8)
            return [lift[0], lift[1], lift[2] * side]
          }), .013, 5)
        }
      }
      const up = [dice.whole(3, 6), dice.whole(3, 6)]
      ;[1, -1].forEach((scale, index) => {
        for (let j = 0; j < up[index]; j++) {
          const from = j / 6.6 + .012
          const to = (j + 1.12) / 6.6
          geo.set(TIMBER, plank(dice, [1.45, 1.02, .62], .86, 1.1), { rust: 0, grow: .1 })
          const count = geo.low ? 14 : 24
          const pointAt = (i, size, lay) => {
            const lift = at(-.97 + i / count * 1.94, size)
            return [lift[0], lift[1], (lift[2] + lay) * scale]
          }
          for (let i = 0; i < count; i++) {
            const corner1 = pointAt(i, from, .014)
            const corner2 = pointAt(i + 1, from, .014)
            const corner3 = pointAt(i + 1, to, .02)
            const corner4 = pointAt(i, to, .02)
            if (scale > 0) {
              geo.quad(corner1, corner2, corner3, corner4)
              geo.quad(corner2, corner1, corner4, corner3)
            } else {
              geo.quad(corner2, corner1, corner4, corner3)
              geo.quad(corner1, corner2, corner3, corner4)
            }
          }
        }
      })
      geo.set(TIMBER, [1.5, 1.05, .65], CLEAN).slab(-.13, y + .3, -depth * .84, .13, y + .325, depth * .84, .006)
      geo.solid = true
      for (let i = 0; i < 7; i++) {
        geo.set(TIMBER, [1.9, 1.5, 1], CLEAN).push().move(dice.between(-lines, lines), .004, dice.between(-.9, .9))
          .rotY(dice.between(0, 6)).tube(
            Array.from({ length: 8 }, (_, i) => [Math.cos(i * .9) * .025, .012 + Math.sin(i * .9) * .012, i * .012]),
            .004,
            3
          ).pop()
      }
      lamp(0, 2.05, 0)
      site.surf([.02, y + .33, 0])
      site.use('look', [0, 1.05, 0], { what: 'madeboat', label: 'A boat' })
    } else if (kind === 2) { // a horse for a carousel, half of it painted
      const tint = dice.pick([[.55, .07, .05], [.06, .2, .36], [.62, .42, .1]])
      const COAT = [.8, .77, .7]
      geo.set(TIMBER, WOOD, WORN).lathe(0, 0, 0, [[0, 0], [.55, 0], [.555, .015], [.55, .1], [.535, .125], [.5, .14], [
        0,
        .14
      ]], 32)
      geo.hit(0, .7, 0, 1.5, 1.4, .5)
      geo.solid = false
      post(geo, 2.02)
      horse(geo, diceFor('rocking horse', site.seed), tint)
      // flattened cartons under the part still to be painted
      for (let i = 0; i < 4; i++) {
        geo.set(CERAMIC, [.3, .2, .115].map(v => v * dice.between(.8, 1.1)), PAINTED).push().move(
          -.75 + (i % 2) * .42 - .21,
          .002 + i * .0012,
          (i >> 1) * .5 - .25
        ).rotY(dice.between(-.3, .3)).slab(-.27, 0, -.32, .27, .002, .32, 0).pop()
      }
      for (let i = 0; i < 4; i++) {
        const corner = 2.25 + i * .42
        const x = Math.cos(corner) * .86
        const z = Math.sin(corner) * .86
        const pot = [tint, COAT, [.05, .05, .05], [.62, .46, .14]][i]
        const radius = i === 1 ? .085 : .055
        const height = radius * 2.1
        geo.set(STEEL, [1, 1, 1], WORN).lathe(x, 0, z, [[0, .003], [radius, 0], [radius + .003, .005], [radius, .01], [
          radius,
          height - .008
        ], [
          radius + .003,
          height - .003
        ], [radius, height], [radius - .008, height], [radius - .009, height - .02]], 18)
        geo.set(CERAMIC, pot, { ...CLEAN, variant: 2 }).cyl([x, height - .024, z], [x, height - .02, z], radius - .007,
          radius - .007, 16)
        for (let j = 0; j < 3; j++) {
          const angle = dice.between(0, 6)
          const length = dice.between(.03, height * .8)
          geo.tube([[x + Math.cos(angle) * radius, height, z + Math.sin(angle) * radius], [
            x + Math.cos(angle) * (radius + .002),
            height - length,
            z + Math.sin(angle) * (radius + .002)
          ]], .004, 5)
        }
        if (i === 1) {
          geo.push().move(x, height, z).rotZ(.9).rotX(.2)
          geo.set(TIMBER, [1.2, .7, .4], CLEAN).cyl([0, -.02, 0], [0, .15, 0], .008, .011, 8)
          geo.set(STEEL, [1.2, 1.1, .8], CLEAN).slab(-.02, -.05, -.007, .02, -.015, .007, .002)
          geo.set(CERAMIC, COAT, PAINTED).slab(-.02, -.1, -.006, .02, -.05, .006, .003)
          geo.pop()
        }
      }
      geo.solid = true
      lamp(-.1, 2.3, .5)
      site.use('look', [.1, 1.25, .1], { what: 'horse', label: 'A wooden horse' })
    } else {
      turner(site)
      lamp(-.1, 2.05, .12)
    } // a lathe with the work still in it, turning when there is power
    if (width > 3) {
      geo.push().move(-width + .4, 0, 0)
      PROPS.crates?.({ ...site })
      geo.pop()
    }
  }
})
