// What has moved in. The planner says where the brood nests and in which order the places were taken: where it is damp
// and dark, with food a door or two away, in a room of some size,
// far from the bays where people wake and never two close together. later.js (src/ship/) takes the first few of the
// list and tells every room how near it lies to one (spread()).
import { ROOMS } from './aboard.js'
import { drowned } from './basin.js'

const NEVER = new Set(['station', 'tram', 'observation', 'lift', 'stairs', 'ladder', 'duct', 'fanroom', 'reactor',
  'cryo', 'armory', 'freezer', 'corridor'])
const FOOD = new Set(['galley', 'kitchen', 'pantry', 'mess', 'compost', 'garden', 'hydro', 'mushrooms', 'fish', 'algae',
  'diner', 'crates'])
export const LEVELS = [1, .7, .45, .2] // the nest itself, the room behind its door, and so on

export function nestsOf(plan) {
  const beds = plan.rooms.filter(room => room.type === 'suspension')
  const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.deck - b.deck) * 9
  const larder = plan.rooms.filter(room => FOOD.has(room.type) && room.shaft === undefined)
  const out = []
  const fit = nearRoom => {
    const kind = ROOMS[nearRoom.type]
    return nearRoom.width * nearRoom.height > 3 && nearRoom.tall === 1 && nearRoom.shaft === undefined && !kind.vital &&
      !kind.feeds && !NEVER.has(nearRoom.type) &&
      !NEVER.has(kind.as) && nearRoom.zone !== 'transit' && !drowned(plan, nearRoom) &&
      nearRoom.id !== plan.basin?.pump && nearRoom.type !== 'airlock' &&
      beds.every(bed => away(nearRoom, bed) > 24)
  }
  const good = room =>
    Math.min(room.damp, .8) + .5 * room.mould + .4 * (1 - room.light) + (larder.some(other =>
        other !== room && away(other, room) < 9
      )
      ? .35
      : 0) +
    (room.live ? 0 : .15) + Math.min(room.width * room.height, 9) * .02
  for (const [, room] of plan.rooms.filter(fit).map(room => [good(room), room]).sort((a, b) =>
    b[0] - a[0] || a[1].id - b[1].id
  )) {
    if (out.length > 31) break
    if (out.every(other => away(other, room) > 16)) out.push(room)
  }
  return { rooms: out.map(room => room.id),
    usual: Math.max(2, Math.round(plan.cellsLong * plan.cellsWide * plan.deckCount / 2400)) }
}
