// Where the doors, windows, hatches and crawlways are, before the first wall is drawn.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { chanceOf, numberOf, diceFor } from '../../lib/chance.js'
import { neverIn } from '../../rooms/index.js'
import { CELL } from '../core.js'
import { serviceSide, HALF_WIDE, hatchesOf, backHatches } from '../crawlway.js'
import { MATERIAL } from '../geo.js'
import { doorsOf, panesOf, roomAt } from '../layout.js'
import { gratings, loft } from '../loft.js'
import { opening } from '../viewports.js'
import { holeSize } from './common.js'

const { PANEL, TILE } = MATERIAL

// below, above
const DUO = [[[.2, .36, .29], [1, .96, .78]], [[.21, .31, .42], [.94, .95, .9]], [[.42, .15, .1], [1, .93, .76]], [[.55,
  .39, .14], [.98, .93, .78]], [[.34, .38, .36], [.9, .9, .84]], [[.16, .34, .36], [.98, .94, .8]]]

const ONE_COLOUR = neverIn('two colours')

const SEALED = neverIn('spills') // nothing of the floor beside it comes in

// shell
// highs: doorways on the decks above the floor of a hall
export function openings(build) {
  const { room, home, geo, fullWidth, fullDepth, style, corr, sx, sz, condName, thick, fullHeight, tears, lining,
    wallTint, site, fronts } = build
  const doors = [...doorsOf(room), ...panesOf(room)]
  const sides = { z0: [], z1: [], x0: [], x1: [] }
  const crossing = []
  const highs = { z0: [], z1: [], x0: [], x1: [] }
  for (const door of doors) {
    const ina = door.from[0] >= room.cx && door.from[0] < room.cx + room.width && door.from[2] >= room.cz &&
      door.from[2] < room.cz + room.depth
    const me = ina ? door.from : door.to
    const there = ina ? door.to : door.from
    const pointX = (me[0] - room.cx + .5) * CELL
    const pointZ = (me[2] - room.cz + .5) * CELL
    const side = there[0] > me[0] ? 'x1' : there[0] < me[0] ? 'x0' : there[2] > me[2] ? 'z1' : 'z0'
    const along = side === 'z0'
      ? pointX
      : side === 'z1'
      ? fullWidth - pointX
      : side === 'x0'
      ? fullDepth - pointZ
      : pointZ
    // nobody puts a cupboard in a doorway
    const [width, height] = holeSize(door.kind, door.big)
    const bottom = me[1] - room.cy
    if (bottom) {
      highs[side].push({ along, width, height, bottom, kind: door.kind })
      continue
    }
    sides[side].push({ along, width, height: Math.min(height, fullHeight), kind: door.kind, dead: door.dead,
      key: door.key, lock: door.lock, to: roomAt(...there), other: there,
      ...door.kind === 'pane' && { kind: 'window', pane: 1, y0: .95 } })
    if (door.kind !== 'pane') {
      crossing.push([pointX, pointZ])
      const normal = side[0] === 'x' ? 0 : 2
      const hand = side[1] === '0' ? 1 : -1
      const x = pointX - (normal ? 0 : hand * (CELL / 2 - .55))
      const z = pointZ - (normal ? hand * (CELL / 2 - .55) : 0)
      const half = normal ? .4 : .4
      const box = [x - half, .2, z - half, x + half, 1.9, z + half]
      fronts.push(box)
    }
  }
  if (room.ports) {
    for (const [side, x, z, style, cells, across] of room.ports) {
      const v = ((side[0] === 'x' ? z - room.cz : x - room.cx) + cells / 2) * CELL
      const chance = corr ? 0 : chanceOf('floor panel', room.seed, x - room.cx, z - room.cz)
      sides[side].push({ along: side === 'z0' || side === 'x1' ? v : (side[0] === 'x' ? fullDepth : fullWidth) - v,
        width: across, ...opening(style, fullHeight), port: style, shut: chance > .9 ? .55 : chance > .82 ? .3 : 0,
        kind: 'window' })
    }
  } else if (room.port) {
    const width = fullWidth
    for (let index = 0; index < room.width; index++) {
      const chance = chanceOf('floor panel', room.seed, index)
      if (room.width > 1 && chance < .2) continue
      const width = room.port === 2 ? 2.7 : 1.5
      sides[room.open].push({ along: (index + .5) * CELL, width, height: 1.3, y0: 1, port: 'port',
        shut: chance > .88 ? .55 : chance > .78 ? .3 : 0, kind: 'window' })
    }
  } else if (room.open) {
    sides[room.open].push({ along: fullWidth / 2, width: fullWidth - 1, height: fullHeight - .5,
      y0: room.space ? .8 : 0, kind: 'window' })
  }
  const frames = { z0: [0, 0, 0, fullWidth], z1: [fullWidth, fullDepth, Math.PI, fullWidth],
    x0: [0, fullDepth, Math.PI / 2, fullDepth], x1: [fullWidth, 0, -Math.PI / 2, fullDepth] }
  // the wall with the robots' passage in it stands further in
  const service = corr ? serviceSide(room) : null
  if (service) {
    const frame = frames[service]
    if (service[0] === 'z') {
      frame[1] += service === 'z0' ? HALF_WIDE : -HALF_WIDE
    } else {
      frame[0] += service === 'x0' ? HALF_WIDE : -HALF_WIDE
    }
  }
  // is this place on an end wall hidden behind it
  const behind = (side, u) => {
    if (!service || side[0] === service[0]) return false
    const x = side === 'x1' || side === 'z0' ? u : frames[side][3] - u
    return service[1] === '0' ? x < HALF_WIDE + thick - .05 : x > frames[side][3] - HALF_WIDE - thick + .05
  }
  // nor before a robots' hatch
  const ways = service && [true, false].map(out => hatchesOf(room, service, fullWidth, fullDepth, out))
  const back = !corr ? backHatches(room, fullWidth, fullDepth) : null
  if (back) {
    for (const u of back[1]) {
      const [wallX, wallZ, frontAngle] = frames[back[0]]
      const x = wallX + Math.cos(frontAngle) * u + Math.sin(frontAngle) * .75
      const z = wallZ - Math.sin(frontAngle) * u + Math.cos(frontAngle) * .75
      fronts.push([x - .5, .05, z - .5, x + .5, 1, z + .5])
    }
  }
  // the air duct above the ceiling
  const grates = gratings(room, fullWidth, fullDepth)
  loft({ geo, room, cond: condName, height: fullHeight, site }, grates)
  const inWall = (side, draw) => {
    const [x, z, angle, len] = frames[side]
    geo.push().move(x, 0, z).rotY(angle)
    draw(len)
    geo.pop()
  }

  // steel ribs down the walls wait until everything else is in place
  const ribs = []
  const signs = []
  const pipes = []
  build.shell = 0
  const nearFrame = (pos, margin) => {
    const along = room.along === 'x' ? pos[0] : pos[2]
    return room.main && along > 6 && Math.abs(along - Math.round(along / 8) * 8) < margin
  }
  // wall one can write on
  site.whole = pos =>
    !nearFrame(pos, .4) && !tears.some(tear =>
      Math.hypot(tear.pos[0] - pos[0], tear.pos[2] - pos[2]) < tear.width / 2 + .1
    ) &&
    !plates.some(([other, length]) => Math.hypot(other[0] - pos[0], other[2] - pos[2]) < length + .1)
  const plates = []
  const nooks = []
  const bits = []
  const slots = [] // free wall positions for props
  // gloss paint to the shoulder, cream above it
  const duo = !lining && style[1] !== TILE &&
      !ONE_COLOUR.has(room.type) &&
      !room.den && !home
    ? DUO[numberOf('two colours', corr ? numberOf('floor of the block', sx, room.cy, sz) : room.seed) % DUO.length]
    : null
  // above the doors
  const over = lining?.over
    ? lining.over
    : duo
    ? [PANEL, duo[1]]
    : !lining
    ? [PANEL, wallTint]
    : lining.timber && (lining.kind !== 'papered' || lining.flip)
    ? [MATERIAL.TIMBER, lining.kind === 'boards' ? lining.wash : lining.wood]
    : [PANEL, [1.05, 1, .88]]
  // each washroom had its own tiler; grow bays were done in plain quarry tiles
  const tileDice = diceFor('tiles', room.seed)
  const TILED = style[0] === TILE
    ? {
      floor: tileDice.pick([[.9, .92, .9], [.9, .92, .9], [.95, .5, .34], [.5, .72, .62], [.52, .64, .78], [.9, .82,
        .62]]),
      variant: tileDice.pick([0, 1, 1, 2, 2, 3]),
      wall: tileDice.pick([[1, 1, 1], [1, 1, 1], [.74, .95, .84], [.76, .9, 1], [1.05, .97, .78], [1.05, .82, .78]])
    }
    : null
  if (room.type === 'hydro') {
    TILED.floor = tileDice.pick([[.62, .3, .2], [.5, .56, .5], [.72, .66, .52], [.4, .44, .46]])
    TILED.variant = 0
  }
  // moss gets no hold on glazed tiles: it stays in the joints and comes in patches
  const GLAZE = .27
  build.sideNow = undefined
  const spill = x => {
    const pos = geo.point([x, 0, -1])
    const neighbour = roomAt(room.cx + Math.floor(pos[0] / CELL), room.cy, room.cz + Math.floor(pos[2] / CELL))
    return !!neighbour && neighbour !== room && (neighbour.type === 'corridor') !== corr &&
      !SEALED.has(corr ? neighbour.type : room.type)
  }
  return { doors, sides, crossing, highs, frames, service, behind, ways, back, grates, inWall, ribs, signs, pipes,
    nearFrame, plates, nooks, bits, slots, duo, over, tileDice, TILED, GLAZE, spill }
}
