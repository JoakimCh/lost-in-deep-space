// What has moved in. The planner says where the brood nests and in which order the places were taken: where it is damp
// and dark, with food a door or two away, in a room of some size,
// far from the bays where people wake and never two close together. later.js (src/ship/) takes the first few of the
// list and tells every room how near it lies to one (spread()).
import { ROOMS } from './aboard.js'
import { drowned } from './basin.js'

const NEVER = new Set(['station', 'tram', 'observation', 'lift', 'stairs', 'ladder', 'duct', 'fanroom', 'reactor',
  'cryo', 'armory', 'freezer', 'botbay', 'corridor'])
const FOOD = new Set(['galley', 'kitchen', 'pantry', 'mess', 'compost', 'garden', 'hydro', 'mushrooms', 'fish', 'algae',
  'diner', 'crates'])
export const LEVELS = [1, .7, .45, .2] // the nest itself, the room behind its door, and so on

export function nestsOf(P) {
  const beds = P.rooms.filter(r => r.type === 'suspension')
  const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.deck - b.deck) * 9
  const larder = P.rooms.filter(r => FOOD.has(r.type) && r.shaft === undefined)
  const out = []
  const fit = r => {
    const t = ROOMS[r.type]
    return r.w * r.h > 3 && r.tall === 1 && r.shaft === undefined && !t.vital && !t.feeds && !NEVER.has(r.type) &&
      !NEVER.has(t.as) && r.zone !== 'transit' && !drowned(P, r) && r.id !== P.basin?.pump && r.type !== 'airlock' &&
      beds.every(b => away(r, b) > 24)
  }
  const good = r =>
    Math.min(r.damp, .8) + .5 * r.mould + .4 * (1 - r.light) + (larder.some(f => f !== r && away(f, r) < 9) ? .35 : 0) +
    (r.live ? 0 : .15) + Math.min(r.w * r.h, 9) * .02
  for (const [, r] of P.rooms.filter(fit).map(r => [good(r), r]).sort((a, b) => b[0] - a[0] || a[1].id - b[1].id)) {
    if (out.length > 31) break
    if (out.every(q => away(q, r) > 16)) out.push(r)
  }
  return { rooms: out.map(r => r.id), usual: Math.max(2, Math.round(P.L * P.W * P.D / 2400)) }
}
