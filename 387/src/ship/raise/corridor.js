// What stands in a corridor: numbered frames, the boards that show the way, and what the people behind the walls have put
// outside.
// One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.
import { numberOf, diceFor, chanceOf } from '../../lib/chance.js'
import { groupOf } from '../../plan/streets.js'
import { CELL } from '../core.js'
import { HALF_WIDE } from '../crawlway.js'
import { pipe, valve } from '../fittings.js'
import { MATERIAL } from '../geo.js'
import { roomAt } from '../layout.js'
import { sectionName, address, districtOf } from '../plan.js'
import { PROPS } from '../props.js'
import { PLAN } from '../sections.js'
import { nearby, shipMap } from '../shipmap.js'
import { text } from '../signs.js'
import { street } from '../street.js'
import { codeTint } from './common.js'
import { against } from './stand.js'

const { PANEL } = MATERIAL

// Which sort of room lies behind this piece of a corridor's wall
function beyond(build, side, pos) {
  const { room } = build
  const [u, v] = { x0: [-1, 0], x1: [1, 0], z0: [0, -1], z1: [0, 1] }[side]
  const x = room.cx + Math.min(room.width - 1, Math.floor(pos[0] / CELL)) + u
  const z = room.cz + Math.min(room.depth - 1, Math.floor(pos[2] / CELL)) + v
  return groupOf(PLAN.rooms[PLAN.own(x, z, room.cy)])
}

// structure you can count: a pressure frame every eight metres, numbered from the stern
export function pressureFrames(build) {
  const { room, geo, fullWidth, fullDepth, district, thick, fullHeight, doors, service, signs } = build
  const alongX = room.along === 'x'
  const long = alongX ? fullWidth : fullDepth
  const base = (alongX ? room.cx : room.cz) * CELL
  for (let index = 8; index < long - 3; index += 8) {
    if (!doors.some(door => {
      const along = alongX ? (door.from[0] - room.cx + .5) * CELL : (door.from[2] - room.cz + .5) * CELL
      return Math.abs(along - index) < 1.1 && (alongX ? door.from[0] === door.to[0] : door.from[2] === door.to[2])
    }) && !signs.some(sign => index + .2 > sign[alongX ? 0 : 2] && index - .2 < sign[alongX ? 3 : 5])) {
      geo.push()
      alongX ? geo.move(index, 0, fullDepth / 2) : geo.move(fullWidth / 2, 0, index).rotY(Math.PI / 2)
      const deep = 2 - thick
      geo.set(PANEL, codeTint(district.color), { rust: .95 })
      const hid = service
        ? service[1] === '0' ? -1 : 1
        : 0 /* the leg on the side of the passage stands before that wall */
      for (const side of [-1, 1]) {
        const depth = side === hid ? -side * HALF_WIDE : 0
        geo.slab(-.16, 0, (side > 0 ? deep - .14 : -deep) + depth, .16, fullHeight,
          (side > 0 ? deep : -deep + .14) + depth, .03)
        geo.push().move(0, fullHeight - .2, side * (deep - .2) + depth).rotX(side * .785)
        geo.box(0, 0, 0, .32, .12, .62, .03)
        geo.pop()
      }
      geo.slab(-.16, fullHeight - .16, -deep, .16, fullHeight, deep, .03)
      for (const side of [-1, 1]) {
        geo.push().move(0, 1.62, side * (deep - .142) + (side === hid ? -side * HALF_WIDE : 0))
        if (side > 0) geo.rotY(Math.PI)
        text(geo, 'FR' + (base + index), 0, 0, 0, .1, [.5, .34, .04], { ink: 1, pad: .1 })
        geo.pop()
      }
      geo.pop()
    }
  }
}

// the sign with what is near, and a plan of the ship opposite
export function wayBoards(build) {
  const { room, live, geo, cut, sx, sz, condName, district, thick, mapsAt, site, doors, frames, nearFrame, slots } =
    build
  const alongX = room.along === 'x'
  const at = ([side, u]) => {
    const [wallX, wallZ, frontAngle] = frames[side]
    return alongX ? wallX + Math.cos(frontAngle) * u : wallZ - Math.sin(frontAngle) * u
  }
  let first = null
  const free = slots.findIndex(([side, u]) => {
    const [wallX, wallZ, frontAngle] = frames[side]
    return (alongX ? side[0] === 'z' : side[0] === 'x') &&
      !nearFrame([wallX + Math.cos(frontAngle) * u, 0, wallZ - Math.sin(frontAngle) * u], 1.45)
  })
  if (free >= 0 && condName !== 'foul') {
    const [side, u] = first = slots.splice(free, 1)[0]
    against(build, side, u, () => {
      site.plan = nearby(geo, room)
      PROPS.directory(site, text)
      text(geo, sectionName(sx, room.cy, sz), 0, 2.225, .056, .13, district.color, { width: 2.3, lamp: 1,
        ink: live || !cut && condName === 'kept' ? 2 : 0 })
    }, thick + .035)
    // on the other wall, as nearly opposite as there is space
    const near = doors.some(door =>
      [door.from, door.to].some(item => ['lift', 'stairs', 'station'].includes(roomAt(...item)?.type))
    )
    const ok = !near && chanceOf('second wall', room.seed) > .3 ? [] : slots.filter(([side, u]) => {
      const [wallX, wallZ, frontAngle] = frames[side]
      return (alongX ? side[0] === 'z' : side[0] === 'x') && side !== first?.[0] &&
        !nearFrame([wallX + Math.cos(frontAngle) * u, 0, wallZ - Math.sin(frontAngle) * u], 1.45)
    }).sort((a, b) => first ? Math.abs(at(a) - at(first)) - Math.abs(at(b) - at(first)) : 0)
    if (ok.length) {
      const [side, u] = slots.splice(slots.indexOf(ok[0]), 1)[0]
      against(build, side, u, () => {
        mapsAt.push(geo.point([0, 0, 0]))
        shipMap(site, room)
      }, thick + .035)
    }
  }
}

export function streetThings(build) {
  const { room, geo, sx, sz, condName, thick, wet, uses, mapsAt, site, along, inWall, plates, nooks, slots } = build
  const dice = diceFor('street', room.seed)
  for (const item of [...slots, ...nooks]) {
    if (item[2] === 'burst') continue
    const [side, u] = item
    if (condName !== 'foul' && !room.nest && !wet && dice.chance(room.main ? .62 : .5)) {
      inWall(side, () => {
        const pos = geo.point([u, 0, thick])
        const onward = room.along === 'x' ? pos[0] : pos[2]
        if (room.main && Math.abs(onward - Math.round(onward / 8) * 8) < 1 || uses.some(use =>
          Math.hypot(use.pos[0] - pos[0], use.pos[2] - pos[2]) < (use.type === 'plan' ? 1.75 : 1.5)
        ) || mapsAt.some(other => Math.hypot(other[0] - pos[0], other[2] - pos[2]) < 1.75)) {
          return
        }
        item[2] = 1
        site.rods = room.cy === 0 && numberOf('fishing rods', room.seed) % 3 === 0
        site.addr = address(sx, room.cy, sz)
        site.busy = plates.some(([other, length]) =>
          Math.hypot(other[0] - pos[0], other[2] - pos[2]) < length
        )
        geo.push().move(u, 0, thick)
        along.push(pos)
        street(site, diceFor('street window', room.seed, onward * 10 | 0, side.charCodeAt(1)),
          room.street ? beyond(build, side, pos) || room.street.group : districtOf(sx, room.cy, sz))
        geo.pop()
      })
    }
  }
}

export function loosePipes(build) {
  const { roomDice, geo, fullHeight, flow, site, along, slots } = build
  for (const [side, u, taken] of slots) {
    if (!taken && roomDice.chance(.16) && flow.has('water')) {
      against(build, side, u, () => {
        along.push(geo.point([0, 0, 0]))
        site.street = 1
        roomDice.pick([() => pipe(site, [[-.6, 0, .1], [-.6, fullHeight, .1]], .06), () => valve(site, 0, 1.3, .12)])()
        site.street = 0
      })
    }
  }
}
