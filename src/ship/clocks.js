// Every clock that was ever taken off a wall. Each is drawn round its own middle (x, y) with its back at z = 0.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, TIMBER } = MATERIAL
const WORN = { rust: .1, grow: .05 }
const CLEAN = { rust: 0, grow: .05 }
const PAINTED = { rust: .05, grow: .05, variant: 4 }
const BRASS = [2.1, 1.45, .6]
const INK = [.04, .035, .03]
const WOOD = [[.62, .36, .19], [.36, .19, .1], [.85, .56, .3], [.24, .14, .09]]
const FACE = [[1.3, 1.24, 1.08], [1.2, 1.2, 1.15], [1.15, 1.02, .76]]
const PAINT = [[.5, .1, .06], [.13, .32, .3], [.62, .5, .16], [.7, .68, .6], [.16, .24, .36]]

// a stroke from the middle outwards, clockwise from twelve
const bar = (geo, x, y, z, angle, inner, outer, width0, width1) => {
  const sine = Math.sin(angle)
  const cosine = Math.cos(angle)
  const pointAt = (radius, width) => [x + sine * radius + cosine * width, y + cosine * radius - sine * width, z]
  geo.quad(pointAt(inner, -width0), pointAt(inner, width0), pointAt(outer, width1), pointAt(outer, -width1), [0, 0, 1])
}

export function dial(geo, dice, x, y, z, radius0, hour, minute, { face = dice.pick(FACE), ink = INK } = {}) {
  geo.set(CERAMIC, face, { rust: 0, grow: 0, variant: 2 }).cyl([x, y, z - .004], [x, y, z], radius0, radius0, 28)
  geo.set(CERAMIC, ink, { rust: 0, grow: 0, variant: 2 })
  const style = dice.whole(0, 2)
  for (let i = 0; i < 60; i++) {
    const angle = i * TAU / 60
    const fifth = i % 5 === 0
    const big = i % 15 === 0
    if (!fifth && (radius0 < .12 || style === 2)) continue
    bar(geo, x, y, z + .0008, angle, radius0 * (big ? .7 : fifth ? .78 : .87), radius0 * .92,
      radius0 * (big ? .035 : fifth ? .022 : .007), radius0 * (big ? .035 : fifth ? .022 : .007))
  }
  for (const [angle, long, width, depth] of [[(hour + minute / 60) * TAU / 12, .5, .045, 1], [minute * TAU / 60, .8,
    .03, 2]])
  {
    bar(geo, x, y, z + .0025 * depth, angle, -radius0 * .14, radius0 * long * .75, radius0 * width * .7,
      radius0 * width)
    bar(geo, x, y, z + .0025 * depth, angle, radius0 * long * .75, radius0 * long, radius0 * width, radius0 * .004)
  }
  geo.set(STEEL, BRASS, WORN).cyl([x, y, z], [x, y, z + .008], radius0 * .05, radius0 * .04, 9)
}

const bezel = (geo, x, y, z, radius, width, distance, pieces = 30) => {
  geo.push().move(x, y, z).rotX(Math.PI / 2)
  geo.lathe(0, 0, 0, [[radius + width, 0], [radius + width, distance * .6], [radius + width * .6, distance], [
    radius + width * .15,
    distance * .95
  ], [radius, distance * .55]], pieces)
  geo.pop()
}

const pendulum = (site, x, y, z, list, radius0) => {
  const { geo } = site
  site.swung = (site.swung || 0) + 1
  const draw = () => {
    geo.set(STEEL, BRASS, WORN).cyl([x, y, z], [x, y - list, z], .003, .003, 5, false).cyl([x, y - list, z - .004], [x,
      y - list, z + .006], radius0, radius0 * .85, 18)
  }
  if (site.swung < 5) {
    site.turning([x, y, z], draw, 'z', 'swing')
  } else {
    draw()
  }
}

// kind: [half width, how far up, how far down, chance, draw(site, dice, x, y, hour, minute)]
export const CLOCKS = {
  office: [.17, .17, .17, 3, ({ geo }, dice, x, y, hour, minute) => {
    const tint = dice.pick([[.12, .12, .12], [.62, .6, .55], [.4, .4, .38]])
    geo.set(CERAMIC, tint, PAINTED)
    bezel(geo, x, y, 0, .148, .022, .055)
    dial(geo, dice, x, y, .03, .15, hour, minute)
  }],
  station: [.31, .31, .31, 1.2, ({ geo }, dice, x, y, hour, minute) => {
    geo.set(CERAMIC, dice.pick(PAINT), PAINTED)
    bezel(geo, x, y, 0, .272, .036, .08)
    dial(geo, dice, x, y, .045, .275, hour, minute)
  }],
  small: [.105, .105, .105, 2, ({ geo }, dice, x, y, hour, minute) => {
    geo.set(CERAMIC, dice.pick(PAINT), PAINTED)
    bezel(geo, x, y, 0, .086, .018, .045, 24)
    dial(geo, dice, x, y, .025, .088, hour, minute)
  }],
  kitchen: [.15, .15, .15, 2, ({ geo }, dice, x, y, hour, minute) => {
    const tint = dice.pick(PAINT)
    geo.set(CERAMIC, tint, PAINTED).slab(x - .145, y - .145, 0, x + .145, y + .145, .05, .022)
    geo.set(CERAMIC, tint.map(v => v * .6), PAINTED)
    bezel(geo, x, y, .049, .108, .009, .012)
    dial(geo, dice, x, y, .056, .11, hour, minute)
  }],
  sun: [.33, .33, .33, 1.4, ({ geo }, dice, x, y, hour, minute) => {
    const count = 24
    const wood = dice.chance(.5)
    for (let i = 0; i < count; i++) {
      const angle = i * TAU / count
      const list = i % 2 ? .25 : .325
      geo.push().move(x, y, .02).rotZ(-angle)
      if (i % 2 && wood) {
        geo.set(TIMBER, WOOD[0], CLEAN).slab(-.008, .1, -.006, .008, list, .006, .003)
      } else {
        geo.set(STEEL, BRASS, WORN).slab(-.005, .1, -.004, .005, list, .004, .002)
      }
      geo.pop()
    }
    geo.set(STEEL, BRASS, WORN)
    bezel(geo, x, y, 0, .118, .016, .045)
    dial(geo, dice, x, y, .03, .12, hour, minute, { face: [1.2, 1.1, .85] })
  }],
  // glass-fronted, for watching the seconds go
  regulator: [.17, .34, .52, 1.8, (site, dice, x, y, hour, minute) => {
    const { geo } = site
    const wood = dice.pick(WOOD)
    const trim = wood.map(v => v * .75)
    geo.set(TIMBER, wood, CLEAN).slab(x - .15, y - .5, 0, x + .15, y + .2, .03, .004)
    for (const side of [-1, 1]) {
      geo.slab(x + side * .135 - .015, y - .5, .03, x + side * .135 + .015, y + .2, .13, .004)
    }
    geo.slab(x - .15, y + .185, .03, x + .15, y + .215, .14, .005).slab(x - .165, y + .215, 0, x + .165, y + .235, .15,
      .006).slab(x - .165, y - .515, 0, x + .165, y - .49, .15, .006).slab(x - .12, y - .165, .03, x + .12, y - .145,
        .125, .003)
    geo.set(TIMBER, trim, CLEAN)
    geo.sheet(16, 1, (u, v) => {
      const angle = u * Math.PI
      return [x + Math.cos(angle) * .13, y + .235 + Math.sin(angle) * .085 * (1 - v), .1]
    })
    for (const side of [-1, 1]) {
      geo.lathe(x + side * .14, y + .235, .1, [[.014, 0], [.02, .02], [.008, .035], [.016, .055], [0, .08]], 10)
    }
    geo.set(CERAMIC, INK, PAINTED).quad([x - .12, y - .49, .032], [x + .12, y - .49, .032], [x + .12, y + .185, .032], [
      x - .12,
      y + .185,
      .032
    ], [0, 0, 1])
    geo.set(STEEL, BRASS, WORN)
    bezel(geo, x, y + .02, .06, .108, .01, .02)
    dial(geo, dice, x, y + .02, .07, .11, hour, minute)
    pendulum(site, x, y - .07, .055, .33, .05)
  }],
  // carved leaves, a door that has stayed shut, and two iron cones on chains
  cuckoo: [.19, .27, .62, 1.6, (site, dice, x, y, hour, minute) => {
    const { geo } = site
    const wood = dice.pick(WOOD)
    const leaf = wood.map((v, i) => v * [.6, .62, .6][i])
    geo.set(TIMBER, wood, CLEAN).slab(x - .12, y - .15, 0, x + .12, y + .14, .12, .005)
    geo.tri(geo.vertex([x - .12, y + .14, .12], [0, 0, 1], 0, 0),
      geo.vertex([x + .12, y + .14, .12], [0, 0, 1], .24, 0), geo.vertex([x, y + .24, .12], [0, 0, 1], .12, .1))
    for (const side of [-1, 1]) {
      geo.push().move(x, y + .25, .075).rotZ(side * -.695)
      geo.set(TIMBER, leaf, CLEAN).slab(side > 0 ? -.005 : -.205, -.012, -.075, side > 0 ? .205 : .005, .006, .085,
        .004)
      geo.pop()
    }
    for (let i = 0; i < 9; i++) {
      const angle = -2.5 + i * .625 - 1.571 + 1.571
      const list = .055 + (i % 2) * .018
      const points = [x + Math.sin(angle) * .115, y - .01 + Math.cos(angle) * -.115]
      geo.set(TIMBER, leaf.map(v => v * dice.between(.85, 1.2)), CLEAN).push().move(points[0], points[1], .122).rotZ(
        Math.PI - -angle
      )
      geo.sheet(6, 4,
        (u,
          v) => [(u - .5) * 2 * .024 * Math.sin(Math.min(1, v * 1.05) * Math.PI) ** .7, v * list,
          .012 * Math.sin(v * Math.PI) - Math.abs(u - .5) * .008])
      geo.pop()
    }
    geo.set(TIMBER, leaf, CLEAN).slab(x - .03, y + .1, .12, x + .03, y + .165, .127, .003)
    geo.set(STEEL, BRASS, WORN).cyl([x + .02, y + .13, .127], [x + .02, y + .13, .132], .004, .004, 6)
    dial(geo, dice, x, y - .01, .13, .072, hour, minute, { face: dice.pick([[.2, .12, .07], [1.1, 1, .8]]),
      ink: undefined })
    for (const [width, amount] of [[-1, dice.between(.25, .4)], [1, dice.between(.3, .46)]]) {
      geo.set(STEEL, [.8, .7, .5], WORN).cyl([x + width * .05, y - .15, .06], [x + width * .05, y - .15 - amount, .06],
        .0028, .0028, 5, false)
      geo.set(CERAMIC, [.07, .06, .055], PAINTED).lathe(x + width * .05, y - .15 - amount - .085, .06, [[0, 0], [.009,
        .012], [.019, .045], [.02, .07], [.008, .085], [0, .088]], 10)
    }
    pendulum(site, x, y - .15, .03, .2, .024)
  }],
  // the hour and the minute on little plates that fall over
  flap: [.17, .09, .09, 1.5, ({ geo }, dice, x, y, hour, minute) => {
    // hours and minutes go out together
    const tint = dice.pick(PAINT)
    geo.set(CERAMIC, tint, PAINTED).slab(x - .165, y - .085, 0, x + .165, y + .085, .09, .018)
    const firstIndex = geo.indexCount
    const firstVertex = geo.vertexCount
    for (const [width, str] of [[-1, String(hour || 12).padStart(2, '0')], [1, String(minute % 60).padStart(2, '0')]]) {
      text(geo, str, x + width * .073, y, .0905, .105, [.035, .035, .04], { ink: 2, pad: .06 })
      geo.set(CERAMIC, [.002, .002, .002], PAINTED).quad([x + width * .073 - .06, y - .0012, .0912], [
        x + width * .073 + .06,
        y - .0012,
        .0912
      ], [x + width * .073 + .06, y + .0012, .0912], [x + width * .073 - .06, y + .0012, .0912], [0, 0, 1])
    }
    geo.lit(MATERIAL.SIGN, firstIndex, firstVertex)
  }],
  ship: [.2, .2, .2, 1.4, ({ geo }, dice, x, y, hour, minute) => {
    geo.set(STEEL, BRASS, { rust: .25, grow: .05 })
    bezel(geo, x, y, 0, .13, .062, .05)
    for (let i = 0; i < 6; i++) {
      const angle = i * TAU / 6
      geo.cyl([x + Math.cos(angle) * .168, y + Math.sin(angle) * .168, .025], [x + Math.cos(angle) * .168,
        y + Math.sin(angle) * .168, .046], .012, .01, 6)
    }
    bezel(geo, x, y, .03, .118, .016, .045)
    dial(geo, dice, x, y, .05, .12, hour, minute, { face: [1.15, 1.13, 1.05] })
  }],
  // on its own small shelf, two bells on its head
  alarm: [.13, .16, .12, 1.4, ({ geo }, dice, x, y, hour, minute) => {
    const tint = dice.pick(PAINT)
    geo.set(TIMBER, dice.pick(WOOD), CLEAN).slab(x - .12, y - .11, 0, x + .12, y - .092, .13, .004)
    for (const side of [-1, 1]) {
      geo.slab(x + side * .085 - .006, y - .16, 0, x + side * .085 + .006, y - .11, .08, .003)
    }
    geo.set(CERAMIC, tint, PAINTED)
    bezel(geo, x, y - .005, .03, .064, .011, .065, 24)
    geo.cyl([x, y - .005, .028], [x, y - .005, .032], .074, .074, 20)
    dial(geo, dice, x, y - .005, .08, .066, hour, minute)
    geo.set(STEEL, BRASS, WORN)
    for (const side of [-1, 1]) {
      geo.push().move(x + side * .042, y + .062, .06).rotZ(-side * .5).lathe(0, 0, 0, [[.03, 0], [.027, .013], [.014,
        .023], [0, .026]], 14).pop()
      geo.cyl([x + side * .04, y - .055, .06], [x + side * .058, y - .092, .06], .005, .005, 6)
    }
  }]
}

// as many as the wall takes, side by side and never over each other
export function wallOf(site, list, roomHeight, hour, minute, wrong, i) {
  const { geo } = site
  const dice = diceFor('clock wall', site.seed, i)
  const used = []
  const chance = Object.fromEntries(Object.entries(CLOCKS).map(([key, v]) => [key, v[3]]))
  geo.own(dice)
  let odd = null
  for (let index = 0; index < 90 && used.length < 13; index++) {
    const key = dice.weighted(chance)
    const [width, up, height, , draw] = CLOCKS[key]
    const x = dice.between(-list + width, list - width)
    const y = dice.between(.98 + height, roomHeight - .35 - up)
    if (y - height < .95 ||
      used.some(hung =>
        x - width < hung[1] + .035 && x + width > hung[0] - .035 && y - height < hung[3] + .035 &&
        y + up > hung[2] - .035
      ))
    {
      continue
    }
    used.push([x - width, x + width, y - height, y + up])
    if (key === 'alarm' || key === 'cuckoo' || key === 'sun') chance[key] *= .3
    const bad = wrong && !odd && y > 1.25 && y < 1.75 && (key === 'office' || key === 'kitchen' || key === 'ship')
    if (bad) odd = [x, y]
    geo.hit(x, y + (up - height) / 2, .04, width * 2, up + height, .08)
    draw(site, dice, x, y, bad ? (hour + 5) % 12 : hour, bad ? (minute + 21) % 60 : minute)
  }
  geo.back()
  return odd
}

export function tall(site, hour, minute) { // taller than he is, standing on the floor, its back to z = 0
  const { geo } = site
  const dice = diceFor('clock case', site.seed)
  const wood = dice.pick(WOOD)
  const trim = wood.map(v => v * .8)
  const z = .3
  geo.own(dice)
  geo.set(TIMBER, trim, CLEAN).slab(-.27, 0, 0, .27, .1, z + .03, .012)
  geo.set(TIMBER, wood, CLEAN).slab(-.24, .1, 0, .24, .52, z, .008)
  geo.set(TIMBER, trim, CLEAN).slab(-.17, .16, z, .17, .46, z + .012, .008).slab(-.26, .52, 0, .26, .56, z + .02, .012)
  geo.set(TIMBER, wood, CLEAN).slab(-.19, .56, 0, .19, 1.52, .03, .004)
  for (const side of [-1, 1]) {
    geo.slab(side * .175 - .02, .56, .03, side * .175 + .02, 1.52, z - .03, .006)
  }
  geo.set(CERAMIC, INK, PAINTED).quad([-.155, .57, .032], [.155, .57, .032], [.155, 1.52, .032], [-.155, 1.52, .032], [
    0,
    0,
    1
  ])
  geo.set(TIMBER, trim, CLEAN).slab(-.27, 1.52, 0, .27, 1.565, z + .02, .012)
  geo.set(TIMBER, wood, CLEAN).slab(-.24, 1.565, 0, .24, 2.04, z - .01, .006).slab(-.27, 2.04, 0, .27, 2.075, z + .02,
    .012)
  for (const leftRight of [-1, 1]) {
    geo.set(TIMBER, trim, CLEAN).lathe(leftRight * .215, 1.57, z + .005, [[.022, 0], [.022, .03], [.013, .05], [.017,
      .23], [
      .013,
      .41
    ], [.022, .43], [.022, .465]], 12)
    geo.push().move(leftRight * .015, 2.075, 0)
    const stepsU = 14
    geo.sheet(stepsU, 1, (u, v) => {
      const side = leftRight > 0 ? u : 1 - u
      const farX = leftRight * .25 * side
      const farY = .05 + .13 * Math.sin(side * 2.2) ** 2 * (1 - side * .55)
      return [farX, farY * (1 - v), z - .02]
    })
    geo.pop()
  }
  geo.set(STEEL, BRASS, WORN).lathe(0, 2.1, z - .02, [[.018, 0], [.03, .03], [.012, .06], [.02, .09], [0, .15]], 12)
  bezel(geo, 0, 1.8, z - .01, .172, .018, .022)
  dial(geo, dice, 0, 1.8, z + .004, .174, hour, minute)
  geo.set(STEEL, BRASS, WORN)
  for (const x of [-.075, .075]) {
    const y = dice.between(.75, 1.05)
    geo.cyl([x, y + .2, .13], [x, 1.5, .13], .003, .003, 5, false).cyl([x, y, .13], [x, y + .2, .13], .027, .027, 14)
  }
  pendulum(site, 0, 1.45, .085, .62, .07)
  geo.back()
  geo.hit(0, 1, z / 2, .54, 2.1, z)
}
