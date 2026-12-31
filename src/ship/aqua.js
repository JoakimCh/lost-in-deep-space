// Aquariums. The glass is four quads of WATER; everything behind it (fish, weed, sand, light) is drawn in the shader,
// see id 21 in render/lib.js.
import { MATERIAL } from './geo.js'
import { cushion } from './cushion.js'
import { text } from './signs.js'
import { FISH, scape, fishchart, feeding } from './keeper.js'
import { diceFor } from '../lib/chance.js'

const { CERAMIC, STEEL, LAMP, WATER, FABRIC, TIMBER } = MATERIAL
const SHELL = [.95, .95, .92]
const NEAT = { rust: .1, grow: .1 }
const WORN = { rust: .3, grow: .35 }
export const BOTTOM = .6
export const TOP = 2.3

// The glass round x, z in the current frame. ix: half length .5 + ix * .25 (0-11), iz: half depth .3 + iz * .2 (0-4).
// sides: which faces to draw
export function glass(geo, x, z, stepsX, stepsZ, variant, sides = 'fblr') {
  const width = .5 + stepsX * .25
  const depth = .3 + stepsZ * .2
  const site = geo.point([x, 0, z])
  const otherX = geo.point([x + 1, 0, z])
  const swap = Math.abs(otherX[2] - site[2]) > .5
  const was = geo.solid
  const uv = pos => {
    const point = geo.point(pos)
    return [point[0] - site[0] + 10, point[2] - site[2] + 10]
  }
  geo.solid = false
  if (variant) {
    geo.set(WATER, [1, 1, 1], { rust: 0, grow: 0, variant: 132 + stepsX + 12 * stepsZ + (swap ? 60 : 0) })
  } else {
    geo.solid = was
    dry(geo, x, z, width, depth, sides)
    return [width, depth]
  }
  const FACES = { f: [[-width, depth], [width, depth], [0, 0, 1]], b: [[width, -depth], [-width, -depth], [0, 0, -1]],
    r: [[width, depth], [width, -depth], [1, 0, 0]], l: [[-width, -depth], [-width, depth], [-1, 0, 0]] }
  for (const side of sides) {
    const [pos, skin, normal] = FACES[side]
    const corner1 = [x + pos[0], BOTTOM, z + pos[1]]
    const corner2 = [x + skin[0], BOTTOM, z + skin[1]]
    const corner3 = [x + skin[0], TOP, z + skin[1]]
    const corner4 = [x + pos[0], TOP, z + pos[1]]
    geo.quad(corner1, corner2, corner3, corner4, normal, [...uv(corner1), ...uv(corner2), ...uv(corner3),
      ...uv(corner4)])
  }
  geo.solid = was
  return [width, depth]
}

// A tank nobody filled again: rippled sand, stones, weed gone to paper, what is left of the fish, and green crusts low
// on glass that is otherwise clear
function dry(geo, x, z, width, depth, sides) {
  const dice = geo.dice
  const was = geo.solid
  const ownDice = diceFor('swell', Math.round(geo.matrix[12] * 40), Math.round(geo.matrix[14] * 40))
  const phase = [ownDice.between(0, 6), ownDice.between(0, 6), ownDice.between(0, 6)]
  const clean = { rust: 0, grow: .05 }
  geo.dice = ownDice
  geo.solid = false
  const sand = (place, z) =>
    BOTTOM + .1 + .05 * Math.sin(place * 1.7 + phase[0]) * Math.sin(z * 2.3 + phase[1]) +
    .012 * Math.sin(place * 21 + Math.sin(z * 5 + phase[2]) * 2) + .05 * Math.max(0, Math.abs(place) / width - .7)
  const anywhere = () => {
    const place = ownDice.between(-.86, .86) * width
    const hereZ = ownDice.between(-.75, .75) * depth
    return [x + place, sand(place, hereZ), z + hereZ]
  }
  {
    const firstVertex = geo.vertexCount
    geo.set(CERAMIC, [.62, .53, .38], { rust: .2, grow: .12, variant: 4 }).sheet(Math.round(width * 22),
      Math.round(8 + depth * 8), (u, v) => {
      const place = (u * 2 - 1) * width
      const hereZ = (1 - v * 2) * depth
      return [x + place, sand(place, hereZ), z + hereZ]
    }).laid(firstVertex)
  }
  if (!sides.includes('b')) {
    geo.set(CERAMIC, [.2, .26, .2], { rust: .3, grow: .5, variant: 4 }).slab(x - width, BOTTOM, z - depth - .02,
      x + width, TOP, z - depth, 0)
  }
  const plants = Math.round(4 + width * depth * 5)
  for (let i = 0; i < plants; i++) {
    const pos = anywhere()
    const radiusZ = ownDice.between(.03, .11)
    geo.set(CERAMIC, [.42, .4, .37].map(v => v * ownDice.between(.6, 1.2)), { rust: .2, grow: .2, variant: 4 }).blob(
      pos[0],
      pos[1] + radiusZ * .2,
      pos[2],
      radiusZ * ownDice.between(.8, 1.4),
      radiusZ * .7,
      radiusZ,
      11,
      .25
    )
  }
  for (let i = 0; i < plants * 2; i++) {
    const pos = anywhere()
    const stones = ownDice.whole(2, 4)
    const length = ownDice.between(.12, .5)
    const tint = ownDice.pick([[.75, .6, .3], [.6, .5, .28], [.5, .55, .28]])
    for (let j = 0; j < stones; j++) {
      const x = ownDice.between(0, 6.283)
      const up = ownDice.chance(.5) ? 1.6 : .2
      geo.set(MATERIAL.LEAF, tint.map(v => v * ownDice.between(.6, 1)), { rust: .8 }).leaf([pos[0], pos[1] - .01,
        pos[2]], [Math.cos(x), up, Math.sin(x)], length, .018, up > 1 ? 1.7 : .3, 6, .5)
    }
  }
  const count = 2 + Math.round(width * 1.5)
  for (let i = 0; i < count; i++) {
    const pos = anywhere()
    const long = ownDice.between(.1, .19)
    const angle = ownDice.between(0, 6.283)
    geo.push().move(pos[0], pos[1] + .012, pos[2]).rotY(angle)
    geo.set(CERAMIC, [.85, .8, .66], { rust: 0, grow: 0, variant: 2 }).tube([[-long * .3, .004, 0], [long * .1, .008,
      .004], [
      long * .45,
      .004,
      0
    ]], .003, 5)
    geo.blob(-long * .42, .004, 0, long * .15, .009, long * .09, 10, .1)
    for (let index = 0; index < 7; index++) {
      const u = -long * .22 + index * long * .085
      const halfWide = long * .17 * (1 - index * .11)
      for (const side of [-1, 1]) {
        geo.tube([[u, .006, 0], [u + halfWide * .25, .009, side * halfWide * .6], [u + halfWide * .6, .001,
          side * halfWide]], .0013, 4)
      }
    }
    for (const place of [-1, 0, 1]) {
      geo.tube([[long * .45, .004, 0], [long * .6, .003, place * long * .11]], .0014, 4)
    }
    geo.pop()
  }
  if (width > 1.2) scape(geo, ownDice, x, z, width, depth, sand)
  {
    const pos = anywhere()
    geo.push().move(pos[0], pos[1] + .05, pos[2]).rotY(ownDice.between(0, 6)).rotZ(1.35)
    geo.set(CERAMIC, [.75, .42, .26], { rust: 0, grow: .1, variant: 4 }).lathe(0, 0, 0, [[0, 0], [.03, 0], [.065, .06],
      [.07, .12], [.045, .19], [.028, .22], [.04, .25], [.034, .25], [.022, .22], [.035, .19], [0, .1]], 18)
    geo.pop()
  }
  const FACES = { f: [0, 1, width, depth], b: [0, -1, width, depth], r: [1, 0, depth, width], l: [-1, 0, depth, width] }
  for (const side of sides) {
    const [normalX, normalZ, reach, distance] = FACES[side]
    const gap = .004
    const onWall = (hereX, height) =>
      normalX
        ? [x + normalX * (distance + gap), height, z - normalX * hereX]
        : [x + normalZ * hereX, height, z + normalZ * (distance + gap)]
    // the crust
    const from = geo.vertexCount
    geo.set(CERAMIC, [.16, .2, .11], { rust: .2, grow: .35, variant: 4 })
    {
      const stepsU = Math.round(reach * (geo.low ? 30 : 70))
      const phases = [ownDice.between(0, 6), ownDice.between(0, 6)]
      const top = u => {
        const x = u * reach
        return .05 + .025 * Math.sin(x * 3 + phases[0]) + .014 * Math.sin(x * 11 + phases[1]) +
          .008 * Math.sin(x * 37) +
          .006 * Math.sin(x * 83) + .16 * Math.abs(u) ** 14
      }
      geo.sheet(stepsU, 1, (u, v) => {
        const out = u * 2 - 1
        return onWall(out * reach, BOTTOM + top(out) * v)
      })
    }
    for (let i = Math.round(20 + reach * 60); i--;) {
      const far = ownDice.random() ** 2.6
      const edge = ownDice.chance(.25)
      const x = edge
        ? (ownDice.chance(.5) ? 1 : -1) * reach * (1 - ownDice.random() ** 2 * .06)
        : ownDice.between(-.99, .99) * reach
      const height = BOTTOM + (edge ? ownDice.between(.05, 1.05) : .03 + far * 1)
      const round = ownDice.between(.004, .03) * (1 - far * .7)
      const phase = ownDice.between(0, 6)
      if (Math.abs(x) > reach - round * 1.4) continue
      geo.sheet(11, 1, (u, v) => {
        const angle = -u * 6.283
        const radius = round * v * (1 + .16 * Math.sin(angle * 2 + phase) + .1 * Math.sin(angle * 5 + phase))
        return onWall(x + Math.cos(angle) * radius, height + Math.sin(angle) * radius)
      })
    }
    {
      const x = geo.point([0, 0, 0])
      const z = geo.point([normalX, 0, normalZ])
      for (let source = from; source < geo.vertexCount; source++) {
        for (let index = 0; index < 3; index++) geo.nor[source * 4 + index] = Math.round((z[index] - x[index]) * 127)
      }
    }
    // where the water used to stand
    geo.set(CERAMIC, [.5, .5, .42], clean)
    {
      const phase = ownDice.between(0, 6)
      const waveAt = u => BOTTOM + 1.08 + .004 * Math.sin(u * 40 + phase)
      let u = -1
      while (u < 1) {
        const v = Math.min(1, u + ownDice.between(.03, .22))
        geo.quad(onWall(u * reach, waveAt(u)), onWall(v * reach, waveAt(v)),
          onWall(v * reach, waveAt(v) + ownDice.between(.003, .012)),
          onWall(u * reach, waveAt(u) + ownDice.between(.003, .012)), [
          normalX,
          0,
          normalZ
        ], [0, 0, 1, 0, 1, 1, 0, 1])
        u = v + ownDice.between(0, .08)
      }
    }
    geo.set(MATERIAL.GLOW, [.16, .18, .17], { rust: 0, grow: 0, variant: 1 })
    for (let i = 0; i < 2; i++) {
      const x = ownDice.between(-.8, .6) * reach
      const size = ownDice.between(.1, .3)
      geo.quad(onWall(x, BOTTOM + .4), onWall(x + .006, BOTTOM + .4), onWall(x + size + .006, TOP - .1),
        onWall(x + size, TOP - .1), [normalX, 0, normalZ], [0, 0, 1, 0, 1, 1, 0, 1])
    }
  }
  geo.dice = dice
  geo.solid = was
}

export const AQUA = {
  // one long tank down the middle, from hip to over his head, and seats to look at it from
  aquarium(kit) {
    const { site, geo, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick, room } = kit
    const dice = diceFor('aquarium', room.seed)
    const along = roomWidth >= roomDepth
    const long = along ? roomWidth : roomDepth
    const across = along ? roomDepth : roomWidth
    const variant = site.lampState(.88) && !site.spilt ? 1 : 0
    const stepsX = Math.max(2, Math.min(11, Math.floor((long / 2 - wallThick - 1.9 - .5) / .25)))
    const stepsZ = Math.max(0, Math.min(4, Math.floor((across / 2 - wallThick - 1.75 - .3) / .2)))
    geo.push().move(roomWidth / 2, 0, roomDepth / 2)
    if (!along) geo.rotY(Math.PI / 2)
    const [width, depth] = glass(geo, 0, 0, stepsX, stepsZ, variant)
    const LIT = { ...WORN, variant: 4 }
    geo.set(CERAMIC, SHELL, LIT).slab(-width - .09, 0, -depth - .09, width + .09, .12, depth + .09, .02).slab(
      -width - .05,
      .12,
      -depth - .05,
      width + .05,
      BOTTOM - .05,
      depth + .05,
      .03
    ).slab(-width - .11, BOTTOM - .06, -depth - .11, width + .11, BOTTOM, depth + .11, .025).slab(
      -width - .11,
      TOP,
      -depth - .11,
      width + .11,
      TOP + .09,
      depth + .11,
      .03
    ).slab(-width - .04, TOP + .08, -depth - .04, width + .04, roomHeight, depth + .04, .03)
    geo.hit(0, 1.2, 0, width * 2 + .16, 2.4, depth * 2 + .16)
    geo.solid = false
    geo.set(STEEL, [.5, .52, .52], NEAT)
    for (const end of [-1, 1]) {
      for (const side of [-1, 1]) {
        geo.slab(end * width - .014, BOTTOM, side * depth - .014, end * width + .014, TOP, side * depth + .014, .003)
      }
    }
    geo.set(LAMP, variant ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, variant })
    geo.tough = 1
    for (const side of [-1, 1]) {
      geo.slab(-width, TOP + .02, side * (depth + .108), width, TOP + .035, side * (depth + .115), 0)
    }
    geo.tough = 0
    if (variant) {
      const count = width > 1.8 ? 2 : 1
      for (const side of [-1, 1]) {
        for (let i = 0; i < count; i++) {
          site.lamp([(i - (count - 1) / 2) * width, 1.5, side * (depth + .45)], [.28, 1.05, 1.2], 1, 7)
        }
      }
    }
    const tilt = dice.whole(0, 4)
    for (const end of [-1, 1]) {
      geo.push().rotY(end > 0 ? 0 : Math.PI)
      for (const side of [-1, 1]) {
        const x = side * width * .55
        geo.set(STEEL, [1.5, 1.3, .8], NEAT).slab(x - .2, BOTTOM - .2, depth + .05, x + .2, BOTTOM - .09, depth + .058,
          .002)
        text(geo, FISH[(tilt + (end + side + 2) / 2 + (side > 0 ? 2 : 0)) % 5], x, BOTTOM - .145, depth + .06, .055, [
          .12,
          .1,
          .06
        ], {
          ink: 1
        })
      }
      geo.pop()
    }
    for (const side of [-1, 1]) {
      site.use('look', [0, 1.45, side * depth], { what: variant ? 'aquarium' : 'aquadead', label: 'The fish' })
      const z = side * (depth + 1.15)
      geo.solid = true
      geo.set(CERAMIC, SHELL, LIT).slab(-.75, 0, z - .17, .75, .34, z + .17, .07)
      geo.set(FABRIC, dice.pick([[.12, .28, .34], [.35, .14, .1], [.5, .4, .22]]), WORN).push().move(0, .335, z)
      cushion(geo, dice, 1.6, .1, .46, { sag: .03, crown: .015, stepsU: 20, stepsV: 10 })
      geo.pop()
      geo.hit(0, .21, z, 1.6, .42, .46)
      geo.solid = false
      if (variant) site.use('seat', [0, 1.03, z], { what: 'aquaseat', facing: [0, 0, -side] })
    }
    geo.pop()
    geo.solid = true
    let i = 0
    kit.each(() => {
      const which = i++ % 3
      if (i === 3 || i === 6) {
        ;(i === 3 ? fishchart : feeding)(site)
      } else if (which === 1) {
        geo.set(CERAMIC, SHELL, LIT).lathe(0, 0, .34, [[0, 0], [.2, 0], [.27, .1], [.3, .5], [.27, .56], [.24, .5], [0,
          .5]], 26)
        for (let j = 0; j < 3; j++)
          site.plant([dice.between(-.1, .1), .5, .34 + dice.between(-.1, .1)], dice.between(.5, .95))
        geo.hit(0, .3, .34, .55, .6, .55)
      } else {
        const variant = site.lampState(.75)
        geo.solid = false
        geo.set(CERAMIC, SHELL, LIT).slab(-.32, 1.9, 0, .32, 1.96, .12, .02)
        geo.set(LAMP, variant ? [1, .75, .45] : [.09, .09, .09], { rust: 0, grow: 0, variant }).slab(-.29, 1.885, .03,
          .29, 1.9, .1, 0)
        if (variant) site.lamp([0, 1.8, .25], [.9, .6, .34], variant, 5)
        geo.solid = true
      }
    })
  }
}

export function aquawall(site) { // a smaller one in its cabinet, against a wall
  const { geo } = site
  const dice = diceFor('fish tank', site.seed)
  const variant = site.lampState(.75) && !site.spilt ? 1 : 0
  const stepsX = 2
  const z = .36
  const LIT = { ...WORN, variant: 4 }
  const [width, depth] = glass(geo, 0, z, stepsX, 0, variant, 'flr')
  geo.set(CERAMIC, SHELL, LIT).slab(-width - .06, 0, .02, width + .06, BOTTOM, z + depth + .04, .035).slab(-width - .06,
    TOP, .02, width + .06, TOP + .16, z + depth + .04, .035)
  geo.hit(0, 1.2, .35, width * 2 + .12, 2.4, .7)
  geo.solid = false
  geo.set(STEEL, [.5, .52, .52], NEAT)
  for (const side of [-1, 1]) {
    geo.slab(side * width - .012, BOTTOM, z + depth - .012, side * width + .012, TOP, z + depth + .012, .003)
    const x = side * width * .5
    geo.set(CERAMIC, [.8, .8, .77], LIT).slab(x - width * .47, .08, z + depth + .04, x + width * .47, BOTTOM - .06,
      z + depth + .052, .006)
    geo.set(STEEL, [.5, .52, .52], NEAT)
  }
  geo.tough = 1 /* the light of a tank is in its water: this strip never goes out alone */
  geo.set(LAMP, variant ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, variant }).slab(-width, TOP - .012,
    z + depth + .01, width, TOP, z + depth + .03, 0)
  geo.tough = 0
  geo.solid = true
  if (variant) site.lamp([0, 1.4, z + depth + .4], [.24, .9, 1.02], 1, 5.5)
  site.use('look', [0, 1.45, z + depth], { what: variant ? 'aquarium' : 'aquadead', label: 'The fish' })
  dice.random()
}

// the one somebody brought from home: a narrow tank in a walnut cabinet, the same water as the big ones
export function fishbowl(site) {
  const { geo } = site
  const variant = site.lampState(.75) && !site.spilt ? 1 : 0
  const z = .38
  const wet = [.62, .36, .2]
  const clean = { rust: 0, grow: .2 }
  const brass = [2, 1.5, .62]
  const [wide, halfZ] = glass(geo, 0, z, 0, 0, variant, 'flr')
  const depth = z + halfZ
  const width = wide + .035
  geo.set(TIMBER, wet, clean).slab(-width, .07, .04, width, BOTTOM - .04, depth + .03, .008).slab(-width - .025,
    BOTTOM - .045, .03, width + .025, BOTTOM, depth + .055, .01).slab(-width - .025, TOP, .03, width + .025, TOP + .03,
      depth + .055, .008).slab(-width, TOP + .03, .04, width, TOP + .15, depth + .03, .012)
  geo.hit(0, 1.2, .37, width * 2, 2.4, .7)
  geo.solid = false
  // two doors, and a post at each corner
  geo.set(TIMBER, wet.map(v => v * .5), clean).slab(-width + .04, 0, .06, width - .04, .08, depth - .02, .003)
  for (const side of [-1, 1]) {
    geo.set(TIMBER, wet.map(v => v * 1.1), clean).slab(side * width / 2 - width / 2 + .02, .1, depth + .028,
      side * width / 2 + width / 2 - .02, BOTTOM - .07, depth + .042, .006)
    geo.set(STEEL, brass, { rust: 0, grow: 0 }).cyl([side * .045, .34, depth + .04], [side * .045, .34, depth + .062],
      .008, .013, 12)
    geo.set(TIMBER, wet, clean).slab(side * (wide + .012) - .014, BOTTOM, depth - .016, side * (wide + .012) + .014,
      TOP, depth + .014, .004)
  }
  geo.set(LAMP, variant ? [.5, .95, 1] : [.5, .5, .46], { rust: 0, grow: 0, variant }).slab(-wide + .03, TOP - .012,
    depth + .016, wide - .03, TOP, depth + .034, 0)
  geo.solid = true
  if (variant) site.lamp([0, 1.4, depth + .4], [.2, .75, .85], 1, 5)
  site.use('look', [0, 1.4, depth], { what: variant ? 'bowl' : 'aquadead', label: 'Fish tank', facing: [0, 0, -1] })
}
