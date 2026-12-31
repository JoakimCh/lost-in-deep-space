// The regulations of the ship: what every room of a certain use must have, whatever its people wanted. The planner
// demands it (room.asks.must), the room finds the place for it (src/ship/kit.js).
// On the plan it is always there. After all these years it may be broken, or somebody took it and only the bracket is
// left: that is up to the state of the room.
import { ROOMS } from './aboard.js'
import { those } from '../rooms/index.js'

const HURT = those('hurts')
const HOT = those('burns')
const WET = those('drain')
export const KIT = { extinguisher: 'a fire extinguisher', firstaid: 'a first aid box', eyewash: 'an eye wash',
  floordrain: 'a drain in the floor' }

const RULES = {
  // where something may burn
  extinguisher: (kind, as, room) =>
    kind.fire || HOT.has(as) && (as !== 'storage' || kind.wood) && room.width * room.height > 3,
  // where people work with machines, knives or children
  firstaid: (kind, as, room) => HURT.has(as) || kind.hurts,
  eyewash: (kind, as, room) => kind.splash || as === 'lab', // where something may splash
  // where the floor gets wet
  floordrain: (kind, as, room) => (room.asks.lines.includes('drain') || kind.feeds === 'water') && WET.has(as)
}

// Water overhead is demanded where people sleep and where things burn easily. Everywhere else the room decides for
// itself, and everywhere it hangs them as it likes
export const mustSprinkle = room => {
  const kind = ROOMS[room.type]
  return !!(kind.fire || kind.beds)
}

const NONE = new Set(['corridor', 'tram', 'station', 'duct', 'airwell', 'reactor', 'cryo'])

export function rulesFor(room) {
  const kind = ROOMS[room.type]
  const type = kind.as || room.type
  return room.shaft !== undefined || NONE.has(type) || (room.tall || 1) > 1
    ? []
    : Object.keys(RULES).filter(rule => RULES[rule](kind, type, room))
}
