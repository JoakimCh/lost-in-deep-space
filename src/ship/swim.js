// What a swimming hall has above the water: flags that tell a backstroke swimmer the wall is near, a board of records,
// a pace clock.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { CERAMIC, STEEL, TIMBER } = MATERIAL
const TAU = Math.PI * 2
const WORN = { rust: .08, grow: .12 }
const SMOOTH = { rust: 0, grow: .08, variant: 2 }
const WHITE = [.95, .95, .9]
const NAMES = ['T. ABARA', 'I. SOLBERG', 'M. ODA', 'K. LIND', 'R. VANCE', 'P. NOVAK', 'E. TANAKA', 'L. QUINN',
  'S. HADDAD', 'J. MORENO']
const PAIRS = [[[.8, .16, .1], [1.1, 1.05, .92]], [[.12, .32, .55], [1.1, .85, .25]], [[.1, .42, .36], [1.1, 1.05,
  .92]]]

// over the water at `across`, from a pole at -half to one at half
export function flags(geo, seed, place, across, half, floorY, y1) {
  const dice = diceFor('flags', seed, across > 0 ? 1 : 0)
  const col = diceFor('flag colours', seed).pick(PAIRS)
  const sag = .16
  const count = Math.max(6, Math.round(half * 2 / .3))
  const at = along => place(across, y1 - sag * (1 - along * along), along * half)
  geo.set(CERAMIC, WHITE, { ...WORN, variant: 4 })
  for (const side of [-1, 1]) {
    geo.set(CERAMIC, WHITE, { ...WORN, variant: 4 }).cyl(place(across, floorY, side * half),
      place(across, y1 + .04, side * half), .02, .02, 10).cyl(
        place(across, floorY, side * half),
        place(across, floorY + .03, side * half),
        .06,
        .05,
        16
      )
    const pos = place(across, 0, side * half)
    geo.hit(pos[0], (floorY + y1) / 2, pos[2], .06, y1 - floorY, .06)
  }
  geo.set(STEEL, [.8, .8, .8], WORN).tube(Array.from({ length: 13 }, (_, i) => at(i / 6 - 1)), .004, 5)
  for (let i = 0; i < count; i++) {
    const along = (i + .5) / count * 1.9 - .95
    const halfFlag = .085 / half
    const corner1 = at(along - halfFlag)
    const corner4 = at(along + halfFlag)
    const point = at(along)
    const sway = dice.between(-.03, .03)
    const corner2 = place(across + sway, point[1] - (dice.chance(.06) ? .12 : .25), along * half)
    const corner3 = corner2.map((v, index) => v + (corner4[index] - corner1[index]) * .02)
    geo.set(CERAMIC, col[i & 1], SMOOTH).quad(corner1, corner2, corner3, corner4, null).quad(corner4, corner3, corner2,
      corner1, null)
  }
}

// hangs on a wall, seen from +z, its middle at the origin; 3.7 by 2.1
export function records(geo, seed) {
  const dice = diceFor('pool sign', seed)
  const wide = 1.85
  const height = 1.05
  const tint = dice.pick([[.05, .11, .2], [.05, .16, .14], [.2, .07, .06]])
  const who = dice.shuffle([...NAMES])
  const lapTime = (from, upper) => {
    const time = dice.between(from, upper)
    const minutes = time / 60 | 0
    return `${minutes}:${(time - minutes * 60).toFixed(1).padStart(4, '0')}`
  }
  geo.set(TIMBER, [.8, .55, .36], WORN).slab(-wide, -height, 0, wide, height, .03, .004)
  for (const side of [-1, 1]) {
    geo.slab(side * wide - .035, -height - .035, 0, side * wide + .035, height + .035, .055, .006).slab(-wide,
      side * height - .035, 0, wide, side * height + .035, .055, .006)
  }
  const row = (event, name, time, y, high, ink) => {
    text(geo, ' ', 0, y, .0315, .26, tint, { width: wide * 2 - .08, pad: 0, grow: .1 })
    const at = (str, x) =>
      str && text(geo, str, x + str.length * high * .26, y, .033, high, tint, { pad: 0, ink, grow: .1 })
    at(event, -wide + .14)
    at(name, -.32)
    at(time, wide - .14 - time.length * high * .52)
  }
  text(geo, ' ', 0, .87, .0315, .3, tint, { width: wide * 2 - .08, pad: 0, grow: .1 })
  text(geo, 'POOL RECORDS', 0, .86, .033, .2, tint, { pad: 0, grow: .1 })
  const rows = [['50 FREE', who[0], lapTime(26, 31)], ['100 FREE', who[1], lapTime(58, 68)], ['100 BACK', who[2],
    lapTime(66, 78)], [
    '100 BREAST',
    who[3],
    lapTime(74, 88)
  ], ['400 FREE', who[4], lapTime(270, 330)], ['MOST LENGTHS', dice.pick(who), String(dice.whole(212, 640))], [
    'ONE BREATH',
    dice.pick(['MILA. AGE 9', 'LEV. AGE 8', 'PIA. AGE 10']),
    dice.pick(['TWICE', '2 AND A BIT'])
  ]]
  rows.forEach((innerRow, i) => row(...innerRow, .59 - i * .255, .145))
  geo.set(CERAMIC, [.75, .6, .3], SMOOTH).slab(-wide + .14, .725, .034, wide - .14, .732, .036, 0)
  geo.hit(0, 0, .08, wide * 2 + .1, height * 2 + .1, .16)
}

// one second hand with four ends, each its own colour: four swimmers can start one after the other
export function pace(geo, seed) {
  const radius0 = .5
  const dice = diceFor('lane ring', seed)
  geo.set(CERAMIC, [.12, .13, .14], { ...WORN, variant: 4 }).cyl([0, 0, 0], [0, 0, .07], radius0 + .04, radius0 + .04,
    40)
  geo.set(CERAMIC, WHITE, { ...WORN, variant: 4 }).cyl([0, 0, .07], [0, 0, .074], radius0, radius0, 40)
  for (let i = 0; i < 60; i++) {
    const angle = i / 60 * TAU
    const big = i % 5 === 0
    const radius = radius0 - (big ? .075 : .045)
    const z = .0748
    const sine = Math.sin(angle)
    const cosine = Math.cos(angle)
    const scale = big ? .008 : .003
    const pointAt = (ringRadius,
      size) => [sine * ringRadius + cosine * scale * size, cosine * ringRadius - sine * scale * size, z]
    geo.set(CERAMIC, [.05, .05, .06], SMOOTH).quad(pointAt(radius, -1), pointAt(radius, 1), pointAt(radius0 - .02, 1),
      pointAt(radius0 - .02, -1), [0, 0, 1])
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i + 1) / 12 * TAU
    text(geo, String((i + 1) * 5), Math.sin(angle) * .345, Math.cos(angle) * .345, .0752, .085, WHITE, { ink: 1, pad: 0,
      grow: .1 })
  }
  geo.push().move(0, 0, .082).rotZ(dice.between(0, TAU))
  ;[[.8, .12, .08], [.1, .3, .6], [.85, .6, .1], [.12, .42, .18]].forEach((tint, i) => {
    geo.push().rotZ(i * TAU / 4)
    geo.set(CERAMIC, tint, SMOOTH).slab(-.011, .02, 0, .011, .29, .004, 0)
    geo.pop()
  })
  geo.set(CERAMIC, [.05, .05, .06], SMOOTH).cyl([0, 0, -.006], [0, 0, .012], .03, .026, 20)
  geo.pop()
  geo.hit(0, 0, .08, radius0 * 2, radius0 * 2, .16)
}
