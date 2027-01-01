// Round an aquarium: what the fish swam among, a painted chart of who lives in it, and the corner of whoever fed them.
import { MATERIAL, curve } from './geo.js'
import { spin } from './shared.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, GLOW } = MATERIAL
const WOOD = [1.2, .9, .58]
const CLEAN = { rust: 0, grow: .08 }
const WORN = { rust: .2, grow: .05 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const PAINTED = { rust: .12, grow: .14, variant: 4 }
const CREAM = [.74, .71, .6]
const INK = { ink: 1, pad: 0, grow: .07 }
export const FISH = ['CARP', 'TETRA', 'BLEAK', 'LOACH', 'MINNOW']

// a branch along pts, thinner towards the end; it may not run straight up
function limb(geo, pts, inner, outer) {
  const line = curve(pts, 24)
  const at = v => {
    const cur = Math.max(0, Math.min(1, v)) * (line.length - 1)
    const i = Math.min(line.length - 2, Math.floor(cur))
    return line[i].map((v, index) => v + (line[i + 1][index] - v) * (cur - i))
  }
  geo.sheet(10, pts.length * 4, (u, v) => {
    const pos = at(v)
    const [x, z] = geo.frame(V.sub(at(v + .06), at(v - .06)))
    const width = u * TAU
    const RADIUS = (inner + (outer - inner) * v) * (1 + .13 * Math.sin(width * 3 + v * 9) + .07 * Math.sin(v * 31))
    const cosine = Math.cos(width) * RADIUS
    const sine = Math.sin(width) * RADIUS
    return [pos[0] + x[0] * cosine + z[0] * sine, pos[1] + x[1] * cosine + z[1] * sine,
      pos[2] + x[2] * cosine + z[2] * sine]
  })
}

// The landscape in a tank gone dry: an arch of stones, a bleached root and a small lighthouse for company. sand(a, b):
// how high the ground is
export function scape(geo, dice, x, z, halfWide, deepHalf, sand) {
  const scale = Math.min(1, deepHalf / .75)
  const side = dice.chance(.5) ? 1 : -1
  const put = (hereX, hereZ, up = 0) => [x + hereX, sand(hereX, hereZ) + up, z + hereZ]
  const rock = (pos, radius, tint) => {
    const shade = dice.between(.55, 1)
    const width = dice.between(.92, 1.05)
    geo.set(CERAMIC, [tint[0] * shade, tint[1] * shade * (1 + width) / 2, tint[2] * shade * width], { rust: .15,
      grow: .2, variant: 4 }).blob(pos[0], pos[1], pos[2], radius * dice.between(.9, 1.4), radius * dice.between(.7, 1),
        radius * dice.between(.8, 1.1), 13, .17)
  }
  {
    const x = -side * halfWide * .5
    const point = [.4, .38, .35]
    const count = 9
    for (let i = 0; i < count; i++) {
      const turn = i / (count - 1) * Math.PI
      const radius = (.2 - .09 * Math.sin(turn)) * (scale * .4 + .6)
      rock(put(x + Math.cos(turn) * .52, Math.sin(i * 2.4) * deepHalf * .16, .08 + Math.sin(turn) * .62), radius, point)
    }
    for (let i = 0; i < 6; i++) {
      rock(put(x + dice.between(-.95, .95), dice.between(-.6, .6) * deepHalf, .03), dice.between(.08, .17) * scale,
        point)
    }
  }
  {
    const x = side * halfWide * .12
    const halfDeep = put(x, -.15 * deepHalf, .12)
    geo.set(TIMBER, [.72, .64, .53], CLEAN)
    limb(geo, [put(x - .5, .3 * deepHalf, -.02), halfDeep, V.add(halfDeep, [.28, .3, .04 * scale]),
      V.add(halfDeep, [.62, .52, .16 * scale])], .085, .03)
    for (const [dir, turn, radius] of [[[.24, .2, -.2], [.4, .5, -.3], .04], [[-.2, .16, .16], [-.42, .42, .22], .045],
      [[.18, .02, .26], [.42, -.1, .44], .05], [[-.15, .0, -.24], [-.36, -.09, -.42], .045]])
    {
      limb(geo, [halfDeep, V.add(halfDeep, [dir[0], dir[1], dir[2] * scale]),
        V.add(halfDeep, [turn[0], turn[1], turn[2] * scale])], radius, .012)
    }
  }
  {
    const pos = put(side * halfWide * .68, .1 * deepHalf, -.04)
    geo.push().move(...pos).rotY(dice.between(0, 6)).rotZ(.16)
    const radiusAt = y => .095 - y * .07
    for (let i = 0; i < 5; i++) {
      geo.set(CERAMIC, i % 2 ? [.62, .12, .08] : [.86, .83, .74], PAINTED)
      spin(geo, 24, [[radiusAt(i * .09), i * .09], [radiusAt(i * .09 + .09), i * .09 + .09]])
    }
    geo.set(CERAMIC, [.2, .2, .2], PAINTED)
    for (const profile of [[[.063, .45], [.088, .462]], [[.088, .462], [.088, .474]], [[.088, .474], [.001, .474]], [[
      .056,
      .55
    ], [.001, .6]]]) {
      spin(geo, 20, profile)
    }
    geo.set(GLOW, [.12, .13, .12], { rust: 0, grow: 0, variant: 1 })
    spin(geo, 16, [[.04, .474], [.04, .552]])
    geo.set(CERAMIC, [.06, .06, .06], SMOOTH)
    for (const [y, amount] of [[.13, 0], [.27, 2], [.38, 4]]) {
      const radius = radiusAt(y) + .002
      geo.sheet(3, 1, (u, v) => {
        const angle = amount + (u - .5) * .26
        return [Math.sin(angle) * radius, y + v * .035, Math.cos(angle) * radius]
      })
    }
    geo.pop()
  }
}

// painted from the side, head to the left; deep: how deep the body is
function fish(geo, x, y, z, length, deep, back, belly, i) {
  const heightAt = u =>
    deep * length * (Math.sin(Math.PI * Math.min(1, u) ** .72) ** .75 * (1 - u * .25) + .16 * u * u) * .5
  const xAt = u => x + (u - .5) * length
  const mix = v =>
    back.map((backPart, index) => backPart + (belly[index] - backPart) * Math.max(0, Math.min(1, 1.25 - v * 1.6)))
  const fin = back.map(v => v * .7 + .12)
  geo.set(CERAMIC, fin, SMOOTH)
  // tail
  geo.sheet(3, 8, (u, v) => {
    const height = Math.abs(v * 2 - 1)
    return [xAt(.97) + u * length * (.12 + .12 * height), y + (v * 2 - 1) * length * deep * (.1 + u * .5), z]
  })
  geo.sheet(8, 1, (u, v) => {
    const along = .32 + u * .36
    return [xAt(along) + v * .04 * length,
      y + heightAt(along) * .9 + v * deep * length * .3 * Math.sin(Math.PI * Math.min(1, u + .12)) ** .6, z]
  })
  geo.sheet(5, 1, (u, v) => {
    const along = .6 + u * .2
    return [xAt(along) + v * .04 * length,
      y - heightAt(along) * .9 - (1 - v) * deep * length * .24 * Math.sin(Math.PI * Math.min(1, u + .1)), z]
  })
  const from = geo.vertexCount
  geo.set(CERAMIC, back, SMOOTH).sheet(22, 6, (u, v) => [xAt(u), y + (v * 2 - 1) * heightAt(u), z + .0008])
  geo.paint(from, (u, v) => {
    const color = mix(v)
    const mark = i === 3 ? (Math.sin(u * 40) > .3 && v > .35 ? .5 : 1) : i === 1 && Math.abs(v - .55) < .1 ? 0 : 1
    return mark ? color.map(v => v * mark) : [.15, .55, .8]
  })
  const disc = (from, to, RADIUS, tint, width) => {
    geo.set(CERAMIC, tint, SMOOTH).sheet(12, 1, (u, v) => {
      const turn = -u * TAU
      return [from + Math.cos(turn) * RADIUS * (v * .99 + .01), to + Math.sin(turn) * RADIUS * (v * .99 + .01), width]
    })
  }
  disc(xAt(.12), y + heightAt(.12) * .25, length * .026 + .002, [.85, .75, .4], z + .0014)
  disc(xAt(.12), y + heightAt(.12) * .25, length * .014 + .001, [.02, .02, .02], z + .002)
}

// who lives here, painted by somebody who had looked at them for a long time
export function fishchart(site) {
  const { geo } = site
  const dice = diceFor('fish chart', site.seed)
  geo.solid = false
  geo.set(TIMBER, WOOD.map(v => v * .7), CLEAN).slab(-.82, 1.08, .008, .82, 2.02, .03, .005)
  for (let i = 0; i < 9; i++) {
    text(geo, ' ', 0, 1.16 + i * .0975, .031, .0975, CREAM, { width: 1.56, pad: 0, grow: .07 })
  }
  text(geo, 'WHO LIVES HERE', 0, 1.925, .0318, .05, CREAM, INK)
  const place = [[-.42, 1.7, .5, .42, [.62, .3, .08], [.95, .75, .4]], [.36, 1.74, .22, .36, [.35, .12, .1], [.9, .6,
    .5]], [.42, 1.48, .34, .26, [.2, .34, .4], [.85, .88, .86]], [-.38, 1.3, .44, .16, [.4, .28, .14], [.8, .66, .4]], [
    .42,
    1.24,
    .19,
    .24,
    [.28, .32, .16],
    [.85, .8, .55]
  ]]
  // a sixth, added by a child
  place.forEach(([x, y, line, height, back, belly], i) => {
    fish(geo, x, y, .0325, line, height, back, belly, i)
    text(geo, FISH[i], x, y - line * height * .5 - .055, .0318, .026, CREAM, INK)
  })
  if (dice.chance(.6)) {
    fish(geo, .0, 1.5, .0325, .1, .4, dice.pick([[.75, .1, .06], [.1, .3, .6]]), [.95, .9, .5], 0)
  }
  geo.solid = true
  geo.hit(0, 1.55, .02, 1.64, .94, .04)
  site.use('look', [0, 1.5, .1], { what: 'fishchart', label: 'Painted fish' })
}

export function feeding(site) { // food, two nets, a bucket, and the count
  const { geo } = site
  const ownDice = diceFor('fish food', site.seed)
  const dice = geo.dice
  geo.dice = ownDice
  geo.solid = false
  geo.set(TIMBER, WOOD, CLEAN).slab(-.75, 1.4, .01, .15, 1.424, .22, .004)
  geo.set(STEEL, [.4, .4, .4], WORN)
  for (const x of [-.62, .02]) {
    geo.slab(x - .012, 1.22, .008, x + .012, 1.4, .014, 0).tube([[x, 1.24, .014], [x, 1.392, .18]], .006, 6)
  }
  const labels = ownDice.shuffle([[.7, .5, .16], [.2, .42, .5], [.6, .2, .14]])
  ;['FLAKE', 'WORMS', 'SALT'].forEach((str, i) => {
    if (!ownDice.chance(.9)) return
    const height = ownDice.between(.15, .22)
    const depth = .078
    geo.push().move(-.6 + i * .24 + ownDice.between(-.02, .02), 1.4245, .115)
    geo.set(CERAMIC, labels[i], PAINTED)
    spin(geo, 26, [[depth, 0], [depth, height]])
    geo.set(STEEL, [1.3, 1.28, 1.2], WORN)
    spin(geo, 26, [[depth + .003, height - .014], [depth + .003, height + .008]])
    spin(geo, 26, [[depth + .003, height + .008], [.001, height + .012]])
    text(geo, str, 0, height * .5, depth + .001, .022, CREAM, { ink: 1, pad: .3 })
    geo.pop()
  })
  // two nets, hung up by the handle to drip
  for (const [x, len, amount, tint] of [[-.42, .42, .1, [.3, .5, .36]], [-.12, .3, .065, [.3, .38, .5]]]) {
    if (!ownDice.chance(.9)) continue
    const y = 1.2
    const bottom = y - len - amount
    geo.push().move(x, 0, .03).rotZ(0)
    geo.set(STEEL, [1.4, 1.1, .6], WORN).tube([[0, y + .02, -.02], [0, y + .015, .02], [0, y + .035, .03]], .004, 5)
    geo.set(TIMBER, WOOD, CLEAN).tube([[0, y + .03, .012], [0, y - len * .8, .012]], .008, 7)
    geo.set(STEEL, [1, 1, 1], WORN).tube([[0, y - len * .8, .012], [0, bottom + amount, .012]], .004, 5).tube(
      Array.from({ length: 21 },
        (_, i) => [Math.sin(i / 20 * TAU) * amount, bottom + Math.cos(i / 20 * TAU) * amount, .012]),
      .0035,
      5
    )
    for (const side of [1, -1]) {
      const from = geo.vertexCount
      geo.set(FABRIC, tint, { rust: .05, grow: .1 }).sheet(24, 7, (u, v) => {
        const x = side * u * TAU
        const sine = Math.sin(v * Math.PI * .5)
        return [Math.sin(x) * amount * (1 - .62 * v),
          (bottom + Math.cos(x) * amount) * (1 - v) + (bottom - amount * 2.1) * v,
          .013 - Math.cos(x) * amount * .16 * sine + .005 * Math.sin(x * 7) * v]
      })
      geo.weave(from, 4, 2)
    }
    geo.pop()
  }
  // the count: every line put right by hand, always upwards
  {
    const wide = .5
    const height = 1.42
    const z = .0225
    geo.set(TIMBER, WOOD.map(v => v * .75), CLEAN).slab(wide - .19, height - .27, .008, wide + .19, height + .27, .018,
      .004)
    for (let i = 0; i < 9; i++) {
      text(geo, ' ', wide, height - .22 + i * .052, .0205, .052, CREAM, { width: .34, pad: 0, grow: .07 })
    }
    geo.set(STEEL, [1.3, 1.3, 1.25], WORN).slab(wide - .06, height + .2, .02, wide + .06, height + .25, .034, .004)
    FISH.forEach((str, i) => {
      const y = height + .13 - i * .068
      let many = ownDice.whole(4, 60)
      let x = wide - .02
      text(geo, str, wide - .16 + str.length * .0068, y, .0212, .026, CREAM, INK)
      for (let j = ownDice.whole(1, 3); j >= 0; j--) {
        const str = String(many)
        const width = str.length * .0135
        if (x + width > wide + .165) break
        text(geo, str, x + width / 2, y, .0212, .026, CREAM, INK)
        if (j && x + width + .05 < wide + .165) {
          geo.set(CERAMIC, [.1, .12, .3], SMOOTH).quad([x - .004, y - .006, z], [x + width + .004, y + .003, z], [
            x + width + .004,
            y + .006,
            z
          ], [x - .004, y - .003, z], [0, 0, 1])
        } else {
          break
        }
        x += width + .02
        many += ownDice.whole(1, 9)
      }
    })
    geo.set(CERAMIC, [.7, .15, .1], SMOOTH).tube([[wide + .15, height - .2, .03], [wide + .1, height - .12, .034]],
      .004, 6)
  }
  // the bucket, with the scraper in it
  {
    const tint = ownDice.pick([[.16, .3, .5], [.55, .14, .1], [.7, .68, .6]])
    geo.push().move(-.5, 0, .27)
    geo.set(CERAMIC, tint, PAINTED)
    for (const profile of [[[.105, .002], [.14, .27]], [[.14, .27], [.148, .272]], [[.148, .272], [.148, .286]], [[.148,
      .286], [.134, .286]], [[.134, .286], [.1, .02]], [[.1, .02], [.001, .02]]])
    {
      spin(geo, 28, profile)
    }
    geo.set(STEEL, [1, 1, 1], WORN).tube(Array.from({ length: 13 }, (_, i) => {
      const x = i / 12 * Math.PI
      return [Math.cos(x) * .15, .265 - Math.sin(x) * .035, Math.sin(x) * .15]
    }), .004, 5)
    geo.set(TIMBER, WOOD, CLEAN).tube([[.05, .04, .04], [-.1, .78, -.14]], .011, 8)
    geo.pop()
  }
  geo.dice = dice
  geo.solid = true
  geo.hit(-.3, 1.5, .12, .92, .5, .22)
  geo.hit(.5, 1.42, .02, .4, .56, .03)
  geo.hit(-.3, .95, .05, .46, .55, .08)
  geo.hit(-.5, .15, .27, .3, .3, .3)
  site.use('look', [.5, 1.42, .1], { what: 'fishcount', label: 'A list with numbers' })
  site.use('look', [-.45, 1.5, .2], { what: 'fishfood', label: 'Fish food' })
}
