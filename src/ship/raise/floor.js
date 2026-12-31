// The ground: what the floor and ceiling are drawn with, and how moss and rust spread over them.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { diceFor, chanceOf } from '../../lib/chance.js'
import { growthAt, rustAt } from '../core.js'
import { corners } from '../corner.js'
import { MATERIAL } from '../geo.js'
import { overgrowth } from '../growth.js'
import { mossMap, rustMap } from '../moss.js'
import { conditionOf } from '../plan.js'
import { underfoot } from '../street.js'

const { STEEL, TREAD, GRATE, TILE, CERAMIC } = MATERIAL

// floor and ceiling
export function ground(build) {
  const { room, density, roomDice, geo, fullWidth, fullDepth, org, style, corr, big, sx, sz, condName, cond, tide,
    thick, fullHeight, growth, wet, lining, site, plant, vine, bulb, thinned, taken, sides, crossing, inWall, GLAZE } =
      build
  const laid = corr && !wet && condName !== 'foul' ? underfoot(lining) : null
  // Overgrown, but not a lawn: moss comes in from the walls and lies in patches, some rooms far gone and some hardly
  // touched. The floor is cut into squares of a metre to carry that
  const patchy = (condName === 'green' || condName === 'foul') && !['garden', 'arbor'].includes(room.type)
  const floor0 = geo.vertexCount
  const mossDice = diceFor('moss', room.seed)
  const lush = mossDice.random()
  const phase = [mossDice.random() * 9, mossDice.random() * 9, mossDice.random() * 9]
  // shows: as gr in uber(). needs: the other way round
  build.thing0 = 0
  const reach = Math.min(4, Math.min(fullWidth, fullDepth) * .32)
  const shows = (item, amount) => 2 * item * (amount + Math.max(item - .52, 0) * 1.5)
  const needs = (area, doubleArea) => {
    const thin = area / Math.max(2 * doubleArea, 1e-6)
    return Math.min(1,
      thin <= .52 ? thin : (1.56 - 2 * doubleArea + Math.sqrt((2 * doubleArea - 1.56) ** 2 + 12 * area)) / 6)
  }
  // the lift cab must be the same on every deck
  const rusty = condName !== 'kept' && !['lift', 'tram', 'duct'].includes(room.type)
  // all: walls, floor and ceiling. Things have less moss than what is around them, never more, but always a share of it
  // (owner: a clean desk in an overgrown room looks wrong), and keep more of their own rust. Between pieces of steel in
  // one wall the differences are halved
  const even = (from, thing0, all) => {
    const seen = new Map()
    const mean = Math.min(255, .6 * 255 * geo.rustScale)
    let edge = null
    let last = -1
    for (let source = from; source < thing0; source++) {
      const at = source * 4
      const own = patchy ? geo.mat[at + 2] : 0
      const roughness = rusty && (geo.mat[at] < 5 || geo.mat[at] === CERAMIC && geo.mat[at + 3] === 4)
        ? geo.mat[at + 1]
        : 0
      if (!own && !roughness) continue
      const x = geo.pos[source * 3]
      const y = geo.pos[source * 3 + 1]
      const z = geo.pos[source * 3 + 2]
      const up = Math.max(0, geo.nor[at + 1] / 127)
      const key = (Math.round(x * 8) + 512) * 4194304 + (Math.round(y * 8) + 512) * 2048 + Math.round(z * 8) + 512
      if (key !== last) {
        last = key
        edge = seen.get(key)
      }
      if (!edge) {
        const width = Math.round(x * 8) / 8
        const height = Math.round(y * 8) / 8
        const depth = Math.round(z * 8) / 8
        const growth = growthAt(width + org[0], height + org[1], depth + org[2])
        const v = soft(width, height, depth, growth)
        const rust = rusty ? rustAt(width + org[0], height + org[1], depth + org[2]) : 1
        seen.set(key,
          edge = [v, growth, rusty ? rot(width, height, depth, v) * (.3 + .7 * rust) / Math.max(.25, rust) : 1])
      }
      if (own) {
        const low = Math.max(0, 1 - y / 1.2) ** 2 * (1 + 2 * y / 1.2) * .22
        const need = 255 * Math.min(1, needs(edge[0] / (.55 + .6 * up + low), edge[1]))
        if (geo.mat[at] === MATERIAL.TIMBER) {
          const rot = 255 * Math.min(1, .2 + .6 * edge[0])
          geo.mat[at + 1] = all && own > 50 ? rot : Math.min(own + .3 * rot, rot)
        } /* sound where it is dry */
        if (geo.mat[at] === CERAMIC && geo.mat[at + 3] === 2) geo.mat[at + 3] = 4 /* enamel and china too */
        geo.mat[at + 2] = all && own > 50 ? need : Math.min(own + .3 * need, need)
      }
      if (roughness) {
        geo.mat[at + 1] = Math.min(255,
          (all && up < .8 && roughness > 40 ? (roughness + mean) / 2 : roughness) * edge[2])
      }
    }
  }
  // the open deck of a big hall is bare steel: it rusts, there is little for moss to hold on to
  const plate = big && [STEEL, TREAD, GRATE].includes(style[0]) ? .35 : 1
  // glazed tiles and smooth shells give it less to hold on to, and the floor along them follows
  const hold = .3 +
    1.4 * (lining ? { papered: .5, tiled: .5, moulded: .3 }[lining.kind] ?? .35 : style[1] === TILE ? GLAZE : .5)
  // Which way this room is damp, and its map: moss.js. The map is made last of all, when the leaks and burst pipes are
  // known
  let soft = null
  let rot = null
  const dampen = () => {
    const doors = []
    if (!wet) {
      for (const key in sides) {
        for (const hole of sides[key]) {
          if (hole.to && !['window', 'vent', 'fan', 'duct'].includes(hole.kind)) {
            const condition = conditionOf(hole.to)
            const [x, z] = key === 'z0'
              ? [hole.along, 0]
              : key === 'z1'
              ? [fullWidth - hole.along, fullDepth]
              : key === 'x0'
              ? [0, fullDepth - hole.along]
              : [fullWidth, hole.along]
            doors.push([x, z, condition === 'green' || condition === 'foul'
              ? .22 + .5 * growthAt(org[0] + x, org[1], org[2] + z)
              : condition === 'worn'
              ? .22
              : .12])
          }
        }
      }
    }
    const springs = []
    for (const drip of site.drips) {
      springs.push({ pos: [drip.pos[0], 0, drip.pos[2]], radius: 2.6 }, { pos: [drip.pos[0], fullHeight, drip.pos[2]],
        radius: 2.2 })
    }
    for (const air of site.airs) {
      if (air.kind === 'steam') {
        springs.push({ pos: air.pos.map((v, i) => v + air.normal[i] * .35), radius: 3.4, hot: 1 })
      }
    }
    soft = mossMap({ room, width: fullWidth, depth: fullDepth, height: fullHeight, thick, origin: org, hold,
      foul: condName === 'foul', low: room.cy < 2, doors, springs, plate, tide: wet ? tide : -1,
      fresh: chanceOf('fresh water', sx, room.cy, sz) < .35 })
    rot = rusty &&
      rustMap({ width: fullWidth, depth: fullDepth, height: fullHeight, drips: site.drips.map(drip => drip.pos),
        jets: site.airs.filter(air => air.kind === 'steam').map(air => air.pos), tide: wet ? tide : -1 })
  }
  const pieces = (corners, uv, up = 1, step = 1) => {
    const len = (from, to) =>
      patchy || rusty ? Math.max(1, Math.ceil(Math.hypot(from[0] - to[0], from[2] - to[2]) / (patchy ? step : 2))) : 1
    const count = len(corners[0], corners[1])
    const rows = len(corners[0], corners[3])
    const onQuad = (uvs, u, v) =>
      uvs[0].map((_, i) => (uvs[0][i] * (1 - u) + uvs[1][i] * u) * (1 - v) + (uvs[3][i] * (1 - u) + uvs[2][i] * u) * v)
    const uvs = [0, 2, 4, 6].map(i => [uv[i], uv[i + 1]])
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < count; i++) {
        const site = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([from, to]) => [from / count, to / rows])
        geo.quad(...site.map(item => onQuad(corners, ...item)), [0, up, 0], site.flatMap(item => onQuad(uvs, ...item)))
      }
    }
  }
  const uvo = [org[0] % 64, org[2] % 64]
  const floors = []
  const flat = (y, up, x0, z0, width, depth, lay, tint, other) => {
    geo.set(lay, tint, other)
    if (up && !y) floors.push({ box: [x0, z0, width, depth], kind: geo.kind.slice(), tint })
    const uv = up
      ? [x0 + uvo[0], depth + uvo[1], width + uvo[0], depth + uvo[1], width + uvo[0], z0 + uvo[1], x0 + uvo[0],
        z0 + uvo[1]]
      : [x0, z0, width, z0, width, depth, x0, depth]
    up
      ? pieces([[x0, y, depth], [width, y, depth], [width, y, z0], [x0, y, z0]], uv)
      : pieces([[x0, y, z0], [width, y, z0], [width, y, depth], [x0, y, depth]], uv, -1, big ? 3 : 1.5)
  }
  const { tree, grow } = overgrowth({ geo, dice: roomDice, site, room, width: fullWidth, depth: fullDepth,
    height: fullHeight, thick, big, cond, condName, density, growth, sides, crossing, inWall, taken, plant, vine, bulb,
    thinned })
  const isLadder = room.type === 'ladder'
  const hole = [fullWidth / 2 - .55, fullDepth / 2 - .55, fullWidth / 2 + .55, fullDepth / 2 + .55]
  return { laid, patchy, floor0, rusty, even, dampen, pieces, uvo, floors, flat, tree, grow, isLadder, hole }
}
