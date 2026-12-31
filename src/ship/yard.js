// What people planted round the tree in the garden halls: grass and flowers on the mound, a path of flat stones and
// benches to sit on.
// Own random stream and own numbers, so nothing here moves the tree or what stands along the walls.
import { MATERIAL } from './geo.js'
import { CELL } from './core.js'
import { doorsOf } from './layout.js'
import { grass } from './giant.js'
import { diceFor, numberOf } from '../lib/chance.js'

const { STEEL, TIMBER, LEAF } = MATERIAL
const BLOOM = [[2.6, .5, .45], [2.6, 1.9, .5], [1.5, .8, 2.6], [2.6, 2.4, 2.3], [2.6, 1, 1.6]]

function bench(site, geo) { // origin on the floor, facing +z
  geo.set(TIMBER, [1.5, 1.2, .9], { rust: 0, grow: .3 })
  for (let i = 0; i < 4; i++) {
    geo.slab(-.95, .44, -.3 + i * .15, .95, .48, -.17 + i * .15, .012)
  }
  geo.push().move(0, .5, -.36).rotX(-.2)
  for (let i = 0; i < 3; i++) {
    geo.slab(-.95, .08 + i * .15, -.03, .95, .2 + i * .15, .01, .012)
  }
  geo.pop()
  geo.set(STEEL, [.7, .7, .72], { rust: .4 })
  for (const x of [-.75, .75]) {
    geo.slab(x - .03, 0, -.28, x + .03, .44, .28, .01)
    geo.slab(x - .03, .4, -.4, x + .03, .95, -.34, .01)
  }
  geo.hit(0, .24, 0, 1.9, .48, .66)
  geo.hit(0, .72, -.37, 1.9, .5, .1)
  site.use('seat', [0, .6, 0], { what: 'yard', facing: [0, 0, 1] })
}

function flowers(geo, dice, x, y, z, size, col) { // a clump of one kind
  const count = geo.low ? 5 : 9
  for (let i = 0; i < count; i++) {
    const turn = dice.between(0, 6.283)
    const away = Math.sqrt(dice.random()) * size
    const farX = x + Math.cos(turn) * away
    const farZ = z + Math.sin(turn) * away
    const length = dice.between(.16, .34)
    const lean = dice.between(-.05, .05)
    geo.set(LEAF, [.35, .6, .22], { rust: 0 }).leaf([farX, y - .03, farZ], [lean, 1, lean], length + .05, .024, .1, 2,
      .8)
    for (let index = 0; index < 2; index++) {
      geo.leaf([farX, y, farZ], [Math.cos(turn + index * 3), .9, Math.sin(turn + index * 3)], length * .6, length * .16,
        .9, 2, .5)
    }
    geo.set(LEAF, col.map(v => v * dice.between(.8, 1.15)), { rust: 0 })
    for (let index = 0; index < 5; index++) {
      const angle = turn + index * 1.257
      geo.leaf([farX + lean * length, y + length, farZ + lean * length], [Math.cos(angle), .45, Math.sin(angle)], .065,
        .045, .5, 2, 1)
    }
  }
}

export function yard(site, geo, room, x, z, width, depth) {
  const ways = doorsOf(room).map(({ from, to }) => {
    const i = [0, 2].every(axis =>
      from[axis] >= [room.cx, 0, room.cz][axis] &&
      from[axis] < [room.cx + room.width, 0, room.cz + room.depth][axis]
    )
    const point = i ? from : to
    const there = i ? to : from
    return [(point[0] - room.cx + .5 + (there[0] - point[0]) * .5) * CELL,
      (point[2] - room.cz + .5 + (there[2] - point[2]) * .5) * CELL]
  })
  const dice = diceFor('yard', room.seed)
  const reach = Math.min(width, depth) * .32
  const kit = { geo, room }
  const top = away => .5 * Math.sqrt(Math.max(0, 1 - (away / reach) ** 2)) - .04
  geo.own(dice, site)
  for (let i = Math.round(reach * reach * 5); i--;) {
    const angle = dice.between(0, 6.283)
    const away = Math.sqrt(dice.between(.06, .92)) * reach
    grass(kit, x + Math.cos(angle) * away, top(away), z + Math.sin(angle) * away, 7, dice.between(.16, .34))
  }
  for (let i = Math.round(reach * 3.6); i--;) {
    const angle = dice.between(0, 6.283)
    const away = dice.between(.4, .9) * reach
    const size = dice.between(.2, .45)
    const col = dice.pick(BLOOM)
    dice.apart(() => flowers(geo, dice, x + Math.cos(angle) * away, top(away), z + Math.sin(angle) * away, size, col))
  }
  // flagstones, no two alike, sunk in the grass and worn hollow where people stepped
  const round = reach + .62
  const total = Math.round(round * 6.283 / .78)
  for (let i = 0; i < total; i++) {
    if (dice.chance(.08)) continue
    const turn = i / total * 6.283
    const radius = round + dice.between(-.09, .09)
    const farX = x + Math.cos(turn) * radius
    const farZ = z + Math.sin(turn) * radius
    if (farX < .9 || farZ < .9 || farX > width - .9 || farZ > depth - .9) continue
    geo.push().move(farX, 0, farZ).rotY(-turn + dice.between(-.35, .35)).rotX(dice.between(-.03, .03))
    const tint = dice.pick([[2.3, 2.25, 2.1], [2.1, 2.2, 2.25], [2.5, 2.3, 1.95]]).map(v => v * dice.between(.8, 1.15))
    const points = dice.whole(5, 8)
    const CORNERS = Array.from({ length: points },
      (_, i) => [(i + dice.between(-.28, .28)) / points * 6.283, dice.between(.82, 1.08)])
    const height = dice.between(.035, .055)
    const edge = u => {
      let piece = 0
      const angle = ((u % 6.283) + 6.283) % 6.283
      while (piece < points && CORNERS[piece][0] < angle) piece++
      const [angle1, radius1] = CORNERS[(piece + points - 1) % points]
      const [angle2, radius] = CORNERS[piece % points]
      const from = [Math.cos(angle1) * radius1, Math.sin(angle1) * radius1]
      const point = [Math.cos(angle2) * radius, Math.sin(angle2) * radius]
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      const alongX = point[0] - from[0]
      const alongZ = point[1] - from[1]
      const den = cosine * alongZ - sine * alongX
      return Math.abs(den) < 1e-4 ? radius1 : Math.min(1.1, Math.abs((from[0] * alongZ - from[1] * alongX) / den))
    }
    {
      const firstVertex = geo.vertexCount
      geo.set(MATERIAL.PANEL, tint.map(v => v * .24), { rust: 0, grow: .14 }).sheet(28, 7, (u, v) => {
        const angle = u * 6.283
        const rim = edge(angle)
        const scale = v < .7 ? Math.max(.004, v / .7 * .93) : .93 + (v - .7) / .3 * .07
        const y = v < .7 ? height - .012 * (1 - (v / .7) ** 2) : height - ((v - .7) / .3) ** 2 * (height + .03)
        return [Math.cos(angle) * rim * scale * .43, y, Math.sin(angle) * rim * scale * .34]
      }).laid(firstVertex)
    }
    geo.pop()
  }
  // across a corner, out of the way of the doors
  geo.solid = true
  const off = dice.whole(0, 1)
  let count = 0
  for (const j of [off, off + 2, off + 1, off + 3]) {
    if (count > 1) break
    const angle = .785 + j * 1.571
    const radius = round + 1.05
    const farX = x + Math.cos(angle) * radius
    const farZ = z + Math.sin(angle) * radius
    if (farX < 1.7 || farZ < 1.7 || farX > width - 1.7 || farZ > depth - 1.7 ||
      ways.some(way => Math.hypot(way[0] - farX, way[1] - farZ) < 3.2))
    {
      continue
    }
    geo.push().move(farX, 0, farZ).rotY(-angle - Math.PI / 2)
    bench(site, geo)
    geo.pop()
    count++
  }
  // at the edge of the grass, for whoever knows
  for (let i = 0; i < 2; i++) {
    const angle = .5 + i * 2.6 + numberOf('yard stone', room.seed, i) % 100 / 60
    const radius = reach * .88
    site.use('plot', [x + Math.cos(angle) * radius, top(radius) + .03, z + Math.sin(angle) * radius], {
      wild: i ? 'radish' : 'strawberry'
    })
  }
  geo.back()
}
