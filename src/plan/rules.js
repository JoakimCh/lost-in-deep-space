// The regulations of the ship: what every room of a certain use must have, whatever its people wanted. The planner
// demands it (r.asks.must), the room finds the place for it (src/ship/kit.js).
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
  extinguisher: (t, as, r) => t.fire || HOT.has(as) && (as !== 'storage' || t.wood) && r.w * r.h > 3,
  // where people work with machines, knives or children
  firstaid: (t, as, r) => HURT.has(as) || t.hurts,
  eyewash: (t, as, r) => t.splash || as === 'lab', // where something may splash
  // where the floor gets wet
  floordrain: (t, as, r) => (r.asks.lines.includes('drain') || t.feeds === 'water') && WET.has(as)
}

// Water overhead is demanded where people sleep and where things burn easily. Everywhere else the room decides for
// itself, and everywhere it hangs them as it likes
export const mustSprinkle = r => {
  const t = ROOMS[r.type]
  return !!(t.fire || t.beds)
}

const NONE = new Set(['corridor', 'tram', 'station', 'duct', 'airwell', 'reactor', 'cryo'])

export function rulesFor(r) {
  const t = ROOMS[r.type]
  const as = t.as || r.type
  return r.shaft !== undefined || NONE.has(as) || (r.tall || 1) > 1
    ? []
    : Object.keys(RULES).filter(k => RULES[k](t, as, r))
}
