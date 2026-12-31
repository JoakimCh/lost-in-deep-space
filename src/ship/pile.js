// The reactor: a bundle of rods standing in a cage from the vessel below to the drives above. Brightest low down; some
// of the rods have gone out.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { Dice } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, PANEL, RUBBER, CERAMIC, GLOW } = MATERIAL
const CREAM = [.74, .72, .6]
const STAINED = { rust: .55, grow: .08 }
const RUSTY = { rust: .42, grow: .06 }
const WORN = { rust: .1, grow: 0 }
export function pile(...args) {
  return made('iron', pile_, args)
}

function pile_(site, round, { pipe, copper, yellow, dark }) {
  const { geo, dice, height: roomHeight } = site
  const was = [geo.dice, geo.solid]
  const seg = geo.low ? 28 : 48
  const y0 = 2.62
  const y1 = roomHeight - 2.25
  const top = roomHeight - 2.45
  const at = (angle, radius, y) => [Math.cos(angle) * radius, y, Math.sin(angle) * radius]
  const ringAt = (radius, y, count = seg) => Array.from({ length: count + 1 }, (_, i) => at(i / count * TAU, radius, y))
  geo.dice = new Dice(dice.whole(0, 1e9))
  const own = new Dice(dice.whole(0, 1e9))
  geo.solid = false
  const bolts = (radius, y, count, up) => {
    for (let i = 0; i < count; i++) {
      const start = at((i + .5) / count * TAU, radius, y)
      geo.cyl(start, [start[0], y + up * .035, start[2]], .024, .021, 6)
    }
  }
  // the vessel
  geo.set(CERAMIC, [.5, .49, .45], { rust: .3, grow: .1, variant: 4 }).lathe(0, 0, 0, [[round * 1.68, 0], [round * 1.68,
    .2], [
    round * 1.64,
    .24
  ], [round * 1.42, .26]], seg)
  geo.set(PANEL, yellow, RUSTY).lathe(0, .262, 0, [[round * 1.62, 0], [round * 1.52, .003]], seg)
  geo.set(CERAMIC, CREAM.map(v => v * 1.1), { ...RUSTY, variant: 4 }).lathe(0, 0, 0, [[round * 1.4, .25], [round * 1.4,
    .34], [round * 1.33, .36], [round * 1.33, .98], [round * 1.28, 1.08], [round * 1.1, 1.2], [round * 1.05, 1.26], [
    round * 1.05,
    2.12
  ]], seg)
  geo.set(STEEL, [.7, .7, .68], STAINED).lathe(0, 0, 0, [[round * 1.05, 2.1], [round * 1.22, 2.12], [round * 1.22,
    2.24], [round * 1.05, 2.245]], seg).lathe(0, 0, 0, [[round * 1.05, 2.262], [round * 1.22, 2.266], [round * 1.22,
      2.38], [round * 1.02, 2.4], [round * .92, 2.52], [round * .92, y0], [round * .2, y0]], seg)
  geo.set(STEEL, [1, .98, .92], STAINED)
  bolts(round * 1.15, 2.384, 28, 1)
  bolts(round * 1.365, .35, 24, 1)
  // ribs
  for (let i = 0; i < 12; i++) {
    geo.push().rotY((i + .5) / 12 * TAU)
    geo.set(PANEL, CREAM.map(v => v * .92), RUSTY).slab(-.022, .36, round * 1.3, .022, 1.02, round * 1.45, .006).slab(
      -.018,
      1.26,
      round * 1.03,
      .018,
      2.1,
      round * 1.13,
      .005
    )
    geo.pop()
  }
  // the ring main
  {
    const radius = round * 1.27
    const y = 1.62
    geo.set(PANEL, [.62, .2, .12], RUSTY).tube(ringAt(radius, y), .075, 10)
    geo.set(STEEL, [.8, .8, .76], STAINED)
    for (let i = 0; i < 6; i++) {
      const angle = i / 6 * TAU + .26
      const begin = at(angle, radius, y)
      const end = at(angle + .035, radius, y)
      const start = at(angle, round * 1.03, y)
      geo.cyl(begin, end, .1, .1, 14)
      geo.cyl(start, begin, .04, .04, 10)
      geo.cyl(start, at(angle, round * 1.08, y), .085, .085, 14)
    }
  }
  {
    geo.push().rotY(.05).move(0, .68, round * 1.32)
    geo.set(STEEL, [.85, .85, .8], STAINED).cyl([0, 0, 0], [0, 0, .07], .27, .27, 26).cyl([0, 0, .07], [0, 0, .11], .23,
      .21, 26)
    for (let i = 0; i < 10; i++) {
      const angle = i / 10 * TAU
      geo.cyl([Math.cos(angle) * .25, Math.sin(angle) * .25, .07], [Math.cos(angle) * .25, Math.sin(angle) * .25, .09],
        .013, .012, 6)
    }
    geo.set(PANEL, yellow, RUSTY).tube(
      Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * TAU) * .13, Math.sin(i / 20 * TAU) * .13, .18]),
      .012,
      7
    )
    for (let i = 0; i < 3; i++) {
      const angle = i / 3 * TAU
      geo.cyl([0, 0, .175], [Math.cos(angle) * .13, Math.sin(angle) * .13, .18], .009, .009, 6)
    }
    geo.cyl([0, 0, .1], [0, 0, .195], .02, .018, 10)
    geo.pop()
  }
  // the rods
  const RODS = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [round * .25, i / 6 * TAU]),
    ...Array.from({ length: 12 }, (_, i) => [round * .49, (i + .5) / 12 * TAU])]
  const tall = y1 - y0
  for (const [radius, angle] of RODS) {
    const dead = radius && own.chance(.2)
    const [x, , z] = at(angle, radius, 0)
    const burnt = own.between(.75, 1)
    const firstVertex = geo.vertexCount
    geo.set(dead ? STEEL : GLOW, dead ? [.25, .27, .28] : [.3, .6, .7],
      dead ? STAINED : { variant: 40, rust: 0, grow: 0 }).sheet(
        geo.low ? 8 : 12,
        10,
        (u, v) => [x + Math.cos(-u * TAU) * round * .075, y0 + v * tall, z + Math.sin(-u * TAU) * round * .075]
      )
    if (!dead) {
      geo.paint(firstVertex, (u, v) => {
        const glow = burnt * (.42 + .58 * Math.exp(-((v - .3) ** 2) * 7))
        return [.05 * glow ** 3, .2 * glow * glow, .25 * glow]
      })
    }
  }
  // what keeps them apart
  for (const place of [.02, .27, .52, .77, .98]) {
    const y = y0 + place * tall
    geo.set(STEEL, [.5, .52, .52], { rust: .3, grow: 0 }).tube(ringAt(round * .6, y, seg >> 1), .016, 6).tube(
      ringAt(round * .37, y, seg >> 1),
      .01,
      5
    )
    for (let i = 0; i < 6; i++) {
      geo.cyl(at(i / 6 * TAU, round * .08, y), at(i / 6 * TAU, round * .6, y), .009, .009, 5)
    }
  }
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * TAU + .2
    geo.push().rotY(angle)
    geo.set(PANEL, CREAM, RUSTY).slab(-.07, y0 - .1, round * .8, .07, y1 + .1, round * .84, .008).slab(-.07, y0 - .1,
      round * .95, .07, y1 + .1, round * .99, .008).slab(-.014, y0 - .1, round * .82, .014, y1 + .1, round * .97, 0)
    geo.pop()
  }
  geo.set(STEEL, [.8, .8, .76], STAINED)
  for (const height of [.25, .5, .75]) {
    for (const place of [.985, .81]) geo.tube(ringAt(round * place, y0 + height * tall), .018, 7)
  }
  // and the drives above
  geo.set(CERAMIC, CREAM.map(v => v * 1.1), { ...RUSTY, variant: 4 }).lathe(0, 0, 0, [[round * .2, y1], [round * .95,
    y1 + .01], [round * 1.02, y1 + .06], [round * 1.02, y1 + .8], [round * 1.16, y1 + .92], [round * 1.16, roomHeight]],
    seg)
  geo.set(STEEL, [.7, .7, .68], STAINED).lathe(0, 0, 0, [[round * 1.02, y1 + .3], [round * 1.12, y1 + .31], [
    round * 1.12,
    y1 + .42
  ], [
    round * 1.02,
    y1 + .43
  ]], seg)
  geo.set(STEEL, [1, .98, .92], STAINED)
  bolts(round * 1.07, y1 + .31, 24, -1)
  for (let i = 0; i < 9; i++) {
    const angle = i / 9 * TAU
    geo.set(STEEL, [.6, .6, .6], STAINED).cyl(at(angle, round * 1.24, y1 + 1), at(angle, round * 1.24, roomHeight), .07,
      .07, 12)
    geo.set(PANEL, yellow, RUSTY).cyl(at(angle, round * 1.24, y1 + .96), at(angle, round * 1.24, y1 + 1.04), .085, .085,
      12)
  }
  geo.hit(0, 1.2, 0, round * 3.3, 2.4, round * 3.3)
  geo.solid = true
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * TAU + .35
    const radius = round * dice.between(1.95, 2.25)
    const low = dice.chance(.6)
    const y = dice.pick([.62, .86, 1.95])
    pipe(site, [at(angle, round * (y > 1.2 ? .95 : 1.2), y), at(angle, radius, y),
      at(angle, radius, low ? 0 : roomHeight)], dice.between(.045, .1),
      dice.pick([dark, copper, yellow, [.5, .2, .14]]))
  }
  geo.dice = was[0]
  geo.solid = was[1]
}

export function slabtable(...args) {
  return made('iron', slabtable_, args)
}

// a steel table with a hollow top that runs down to a drain, a block for the head, and a hose
function slabtable_(site) {
  const { geo, dice } = site
  const halfLong = 1.06
  const WIDE = .4
  const was = geo.solid
  geo.solid = false
  const box = share => {
    const cosine = Math.cos(share)
    const sine = Math.sin(share)
    const reach = (Math.abs(cosine) ** 9 + Math.abs(sine) ** 9) ** (-1 / 9)
    return [cosine * reach, sine * reach]
  }
  geo.set(STEEL, [1.25, 1.27, 1.3], { rust: .15, grow: .04 }).sheet(geo.low ? 40 : 60, 9, (u, v) => {
    const [farX, farZ] = box(u * TAU)
    const share = Math.min(1, v / .8)
    const over = Math.max(0, (v - .8) / .2)
    const scale = .06 + .94 * share * (.93 + .07 * over)
    const x = farX * halfLong * scale * (over ? 1 : .985) + (1 - share) * .72
    const z = farZ * WIDE * scale
    return [x, .855 + .012 * share * (1 - farX * .4) + .07 * Math.sin(over * 1.5708), z]
  }).sheet(geo.low ? 40 : 60, 4, (u, v) => {
    const [farX, farZ] = box(-u * TAU)
    const distance = v < .4 ? .008 * Math.sin(v / .4 * 1.5708) : .008
    return [farX * (halfLong + distance),
      .937 - (v < .4 ? .008 * (1 - Math.cos(v / .4 * 1.5708)) : .008 + (v - .4) / .6 * .1), farZ * (WIDE + distance)]
  })
  geo.set(RUBBER, [.03, .03, .03], WORN).cyl([.72, .852, 0], [.72, .8565, 0], .034, .034, 14)
  geo.set(STEEL, [1.3, 1.3, 1.3], WORN)
  for (let i = -1; i < 2; i++) {
    geo.slab(.69, .8565, i * .014 - .002, .75, .859, i * .014 + .002, 0)
  }
  // for the head
  geo.set(CERAMIC, [.85, .85, .8], { rust: 0, grow: .06, variant: 4 }).slab(-.86, .868, -.12, -.7, .935, .12, .02)
  geo.set(STEEL, [1.4, 1.4, 1.4], WORN).tube([[1.0, .8, -.3], [1.0, 1.16, -.3], [.97, 1.22, -.3], [.86, 1.23, -.27], [
    .82,
    1.19,
    -.26
  ]], .012, 8)
  geo.set(RUBBER, [.45, .16, .12], WORN).tube(Array.from({ length: 22 }, (_, i) => {
    const share = i / 21
    return [.82 - .5 * share + .04 * Math.sin(share * 9), share < .15 ? 1.19 - share / .15 * .31 : .879,
      -.26 + .34 * Math.sin(share * 5) * share]
  }), .011, 7)
  geo.solid = was
}

// The steel thing in the corner of a cell: a basin over a bowl, one piece, nothing to unscrew
export function lavatory(...args) {
  return made('iron', lavatory_, args)
}

function lavatory_(site, x, open) {
  const { geo } = site
  const was = [geo.dice, geo.solid]
  const stepsU = geo.low ? 20 : 30
  const INSIDE = [1.15, 1.17, 1.2]
  const worn = { rust: .28, grow: .06 }
  geo.dice = new Dice(site.dice.whole(0, 1e9))
  geo.solid = false
  geo.push().move(x, 0, .04)
  geo.set(STEEL, INSIDE, worn).slab(-.17, 0, 0, .17, .82, .2, .02).slab(-.2, .8, 0, .2, .835, .05, .008).slab(-.2, .8,
    .33, .2, .835, .36, .008).slab(-.2, .8, .04, -.17, .835, .34, .008).slab(.17, .8, .04, .2, .835, .34, .008)
  geo.sheet(stepsU, 7, (u, v) => {
    const angle = u * TAU
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const reach = (Math.abs(cosine) ** 5 + Math.abs(sine) ** 5) ** -.2
    const spread = v ** .6
    return [cosine * reach * .175 * spread, .7 + .125 * v ** 2.2, .19 + sine * reach * .15 * spread]
  }).sheet(stepsU, 5, (u, v) => {
    const angle = -u * TAU
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const reach = (Math.abs(cosine) ** 5 + Math.abs(sine) ** 5) ** -.2
    const shade = 1 - v * .75
    return [cosine * reach * .19 * shade, .815 - .2 * v ** .7, .19 + sine * reach * .165 * shade]
  })
  geo.set(RUBBER, [.03, .03, .03], WORN).cyl([0, .7, .19], [0, .704, .19], .018, .018, 10)
  geo.set(STEEL, [1.4, 1.4, 1.4], WORN).tube([[0, .83, .03], [0, .9, .04], [0, .91, .09], [0, .885, .12]], .011, 7).cyl(
    [.1, .83, .028],
    [.1, .85, .028],
    .016,
    .014,
    10
  )
  const bowl = (heightAt, scale, turnWay) => (u, v) => {
    const angle = turnWay * u * TAU
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const [axisY, width] = heightAt(v)
    return [cosine * .175 * width, axisY, .4 + sine * .235 * width * (sine > 0 ? 1 : .8) - (1 - width) * .06]
  }
  geo.set(STEEL, INSIDE, worn).sheet(stepsU, 9,
    bowl(v => [.4 - .4 * v ** 1.1, 1 - .42 * Math.sin(v * 1.9) ** 1.4], 1, -1)).sheet(stepsU, 7,
      bowl(v => [.24 + .17 * v ** 1.6, .15 + .65 * v ** .7], 1, 1)).sheet(stepsU, 3,
      bowl(v => [.41 + .01 * Math.sin(v * 3.14), .8 + .2 * v], 1, 1))
  geo.set(RUBBER, [.05, .06, .055], WORN).sheet(stepsU, 2, bowl(v => [.262, .02 + .28 * v], 1, 1))
  if (open) {
    site.part([.1, .86, .035], 'flush', null, { slide: [-.1, 0, .355], rim: .41, sea: .2635, wide: .62, back: .11 })
  }
  geo.hit(0, .42, .1, .4, .84, .2)
  geo.hit(0, .2, .42, .36, .42, .42)
  geo.pop()
  geo.dice = was[0]
  geo.solid = was[1]
}
