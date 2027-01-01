// What has moved in. The planner says where the brood nests and in which order the places were taken: where it is damp
// and dark, with food a door or two away, in a room of some size,
// far from the bays where people wake and never two close together. later.js (src/ship/) takes the first few of the
// list and tells every room how near it lies to one (spread()).
import { ROOMS } from './aboard.js'
import { drowned } from './basin.js'
import { neverIn } from '../rooms/index.js'

export const NEVER = neverIn('nest')
export const LEVELS = [1, .7, .45, .2] // the nest itself, the room behind its door, and so on

export function nestsOf(plan) {
  const beds = plan.rooms.filter(room => room.type === 'suspension')
  const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.deck - b.deck) * 9
  const larder = plan.rooms.filter(room => ROOMS[room.type].food && room.shaft === undefined)
  const out = []
  const fit = room => {
    const kind = ROOMS[room.type]
    return room.width * room.depth > 3 && room.tall === 1 && room.shaft === undefined && !kind.vital &&
      !kind.feeds && !NEVER.has(kind.as) && room.zone !== 'transit' && !drowned(plan, room) &&
      room.id !== plan.basin?.pump && room.type !== 'airlock' &&
      beds.every(bed => away(room, bed) > 24)
  }
  const good = room =>
    Math.min(room.damp, .8) + .5 * room.mould + .4 * (1 - room.light) + (larder.some(other =>
        other !== room && away(other, room) < 9
      )
      ? .35
      : 0) +
    (room.live ? 0 : .15) + Math.min(room.width * room.depth, 9) * .02
  for (const [, room] of plan.rooms.filter(fit).map(room => [good(room), room]).sort((one, other) =>
    other[0] - one[0] || one[1].id - other[1].id
  )) {
    if (out.length > 31) break
    if (out.every(other => away(other, room) > 16)) out.push(room)
  }
  return { rooms: out.map(room => room.id),
    usual: Math.max(2, Math.round(plan.cellsLong * plan.cellsWide * plan.deckCount / 2400)) }
}
