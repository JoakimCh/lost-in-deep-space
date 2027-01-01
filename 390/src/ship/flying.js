// The flying hall: two decks high, no weight inside. Children learned to fly here and nobody ever switched it back on.
// Soft walls, rings to go through, ropes to
// pull along, and a shelf under the roof that only somebody weightless can reach. What drifts about in it is
// src/game/drift.js.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { PROPS } from './props.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, TIMBER } = MATERIAL
const SOFT = { rust: 0, grow: .35 }
const NEAT = { rust: .15, grow: .15 }
const PAD = [[.62, .2, .13], [.75, .52, .16], [.2, .4, .42], [.72, .66, .5], [.3, .42, .25]]
// a stuffed panel, held down by buttons with folds running between them: wide by high in the xy plane, deep, its face
// towards +z. n: how many diamonds across
const VINYL = { rust: .03, grow: .12, variant: 4 }
function quilt(...args) {
  return made('soft', quilt_, args)
}

function quilt_(geo, x, y, width, height, distance, count, steps, tint, buttons) {
  const fold = across => (1 - Math.abs(Math.sin((across + 1) / 2 * count * Math.PI))) ** 1.6
  const inside = place => Math.abs(place) < 1 - 1 / count ? 1 : 0
  const at = (innerPlace, place) => {
    const puff = (1 - Math.abs(innerPlace) ** 9) * (1 - Math.abs(place) ** 9)
    const foldA = fold(innerPlace) * inside(innerPlace)
    const foldB = fold(place) * inside(place)
    return [x + innerPlace * width / 2, y + place * height / 2,
      distance * puff * (1 - .3 * Math.max(foldA, foldB) - .4 * foldA * foldB)]
  }
  // sheet() cuts this down to a number the folds still fit
  if (geo.low) steps = count * (count > 3 ? 2 : 3) / .6 - .01
  const from = geo.vertexCount
  geo.sheet(steps, steps, (u, v) => at(u * 2 - 1, v * 2 - 1))
  geo.paint(from, (u, v) => {
    const innerPlace = u * 2 - 1
    const place = v * 2 - 1
    const rim = Math.max(Math.abs(innerPlace), Math.abs(place))
    const innerShade = 1 -
      .5 * Math.max(fold(innerPlace) * inside(innerPlace) ** 2, fold(place) * inside(place), rim > .99 ? 1 : 0)
    return tint.map(shade => shade * innerShade)
  })
  for (let source = from; source < geo.vertexCount; source++) {
    geo.uv[source * 2] *= width
    geo.uv[source * 2 + 1] *= height
  }
  if (buttons && !geo.low) {
    for (let i = 1; i < count; i++) {
      for (let j = 1; j < count; j++) {
        const [farX, farY, farZ] = at(i / count * 2 - 1, j / count * 2 - 1)
        geo.sheet(6, 1,
          (u,
            v) => [farX + Math.cos(u * 6.2832) * .026 * (1 - v), farY + Math.sin(u * 6.2832) * .026 * (1 - v),
            farZ + .006 + .013 * Math.sin(v * 1.57)])
      }
    }
  }
}

export const FLYING = {
  drift(kit) {
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick } = kit
    const tint = dice.pick(PAD)
    const tint2 = dice.pick(PAD.filter(v => v !== tint))
    const alongX = roomWidth >= roomDepth
    kit.walls((len, free) => { // quilted mats up to the roof, in a pattern somebody was happy with
      const count = Math.round((len - 1) / 1.5)
      const width = (len - .6) / count
      const rows = [[.12, 1.4], [1.44, 2.7], [2.75, 4.15], [4.2, 5.6], [5.65, 7.05], [7.1, 8.5]]
      geo.solid = false
      geo.push().move(0, 0, wallThick)
      for (let i = 0; i < count; i++) {
        for (const [row, [index, high]] of rows.entries()) {
          const x = .3 + (i + .5) * width
          if (index < 2.6 && !free(x, width / 2 + .15, index) || dice.chance(.06)) continue
          const shade = dice.between(1.15, 1.4)
          const quilted = ((i + row) % 3 === 0 ? tint2 : tint).map(v => v * shade)
          geo.set(CERAMIC, quilted, VINYL)
          geo.push().move(0, 0, .01)
          quilt(geo, x, (index + high) / 2, width - .02, high - index, .17, 3, 9, quilted, index < 3)
          geo.pop()
        }
      }
      geo.set(STEEL, [1.5, 1.3, .9], NEAT)
      for (const y of [1.42, 6.9]) { geo.tube([[.4, y, .27], [len / 2, y, .27], [len - .4, y, .27]], .02, 6) }
      geo.pop()
      geo.solid = true
    })
    const long = alongX ? roomWidth : roomDepth
    const across = alongX ? roomDepth : roomWidth
    geo.push().move(roomWidth / 2, 0, roomDepth / 2)
    if (!alongX) geo.rotY(Math.PI / 2)
    geo.solid = false
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const shade = dice.between(.95, 1.1)
        const color = ((i + j) & 1 ? [.24, .4, .44] : [.6, .56, .45]).map(v => v * shade)
        geo.set(CERAMIC, color, VINYL)
        geo.push().move(i * long * .25, .005, j * across * .25).rotX(-Math.PI / 2)
        quilt(geo, 0, 0, long * .245, across * .245, .1, 5, 10, color, 1)
        geo.pop()
      }
    }
    // hoops
    const RINGS = [[-.27, 3.1, .1, .5], [0, 5, -.12, -.35], [.27, 6.7, .14, .3]]
    for (const [number, [x, y, z, tilt]] of RINGS.entries()) {
      geo.push().move(x * long, y, z * across).rotY(Math.PI / 2 + tilt)
      const points = []
      for (let index = 0; index <= 28; index++) {
        points.push([Math.cos(index * .2244) * .95, Math.sin(index * .2244) * .95, 0])
      }
      geo.set(PANEL, [[1.3, .35, .15], [1.3, .95, .2], [.25, .7, .75]][number], NEAT).tube(points, .055, 9)
      geo.set(STEEL, [.9, .9, .9], NEAT)
      for (const side of [-1, 1]) {
        geo.cyl([side * .67, .67, 0], [side * 1.5, roomHeight - y, 0], .008, .008, 5, false).cyl([side * .67, -.67, 0],
          [side * 1.5, -y, 0], .008, .008, 5, false)
      }
      geo.pop()
      const variant = site.lampState(.75)
      geo.set(LAMP, variant ? [1, .8, .55] : [.09, .085, .08], { variant })
      for (let index = 0; index < 6; index++) {
        const u = index * 1.047
        const cosine = Math.cos(Math.PI / 2 + tilt)
        const sine = Math.sin(Math.PI / 2 + tilt)
        const width = Math.cos(u) * 1.02
        geo.blob(x * long + width * cosine, y + Math.sin(u) * 1.02, z * across - width * sine, .03, .03, .03, 8, 0)
      }
      if (variant) site.lamp([x * long, y, z * across], [1.5, 1.1, .65], variant, 10)
    }
    // knotted ropes
    for (const [from, to] of [[[-long / 2 + .3, 1.5, -across * .3], [long / 2 - .3, 6.2, across * .28]], [[-long * .3,
      .3, across / 2 - .3], [
      long * .32,
      8.3,
      -across / 2 + .3
    ]]]) {
      const marks = from.map((v, i) => (v + to[i]) / 2)
      marks[0] += .25
      marks[2] += .2
      geo.set(FABRIC, [1.2, 1, .7], SOFT).tube(curve([from, marks, to], 14), .016, 6)
      for (let i = 1; i < 6; i++) {
        const share = i / 6
        geo.blob(
          ...from.map((v, index) =>
            v + (to[index] - v) * share + (index === 1 ? 0 : (index ? .2 : .25) * Math.sin(share * Math.PI))
          ),
          .045,
          .045,
          .045,
          8,
          .1
        )
      }
    }
    geo.solid = true
    { // the shelf under the roof
      const y = roomHeight - 1.75
      const z = -across / 2 + .62
      geo.set(TIMBER, [1.4, 1.1, .75], NEAT).slab(-1.5, y, z - .4, 1.5, y + .05, z + .4, .012)
      geo.set(STEEL, [.8, .8, .8], NEAT)
      for (const x of [-1.3, 1.3]) geo.cyl([x, y, z + .32], [x, roomHeight, z + .32], .015, .015, 6)
      geo.set(STEEL, [1.5, 1.3, .9], NEAT).cyl([-1.45, y + .2, z + .38], [1.45, y + .2, z + .38], .014, .014, 6)
      geo.hit(0, y + .025, z, 3, .05, .8)
      site.surf([-.9, y + .055, z])
      site.surf([.1, y + .055, z])
      site.surf([.9, y + .055, z])
      site.use('look', [-.3, y + .3, z], { what: 'flyers', label: 'Names on the wall' })
      geo.solid = false
      const NAMES = ['DAO  YEAR 9', 'WREN  YEAR 9', 'LEILA  YEAR 14', 'BRAM  YEAR 20', 'NOOR  YEAR 31', 'YUKI  YEAR 31']
        .slice(0, dice.whole(4, 6))
      NAMES.forEach((str, i) =>
        text(geo, str, -.75 + (i % 2) * 1.5, y + 1.25 - (i >> 1) * .27, z - .2, .15, [.8, .76, .62], { ink: 1 })
      )
      text(geo, 'THE HIGH SHELF', 0, y + 1.55, z - .2, .12, tint.map(v => v * .4), { ink: 0 })
      geo.solid = true
    }
    geo.pop()
    kit.each((u, i) => {
      if (i === 0) {
        geo.solid = false
        text(geo, 'FLYING HALL', 0, 2.38, .2, .3, tint2.map(v => v * .5), { ink: 0 })
        text(geo, 'SHOES OFF. ONE JUMP AT A TIME.', 0, 2.1, .2, .115, [.75, .72, .62], { ink: 1 })
        geo.solid = true
      } else if (i < 3) { PROPS.lockers(site) }
    })
    for (const [x, z] of [[.25, .25], [.75, .75]]) {
      const variant = site.lampState(.5)
      geo.solid = false
      geo.set(STEEL, [.4, .4, .4], NEAT).cyl([roomWidth * x, roomHeight - .12, roomDepth * z], [roomWidth * x,
        roomHeight, roomDepth * z], .34, .3, 20)
      geo.set(LAMP, variant ? [.85, .92, 1] : [.08, .085, .09], { variant }).cyl([roomWidth * x, roomHeight - .13,
        roomDepth * z], [roomWidth * x, roomHeight - .12, roomDepth * z], .28, .28, 20)
      geo.solid = true
      if (variant) site.lamp([roomWidth * x, roomHeight - .5, roomDepth * z], [3.2, 3.5, 3.9], variant, 14)
    }
  }
}
