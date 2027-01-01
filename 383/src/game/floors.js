// Where whoever is about as wide as a robot fits in a room, for robots, cats and walkers alike. Worked out the first
// time somebody asks.
import { Floor } from '../lib/floor.js'

export const floorOf = loaded =>
  loaded.floor ||= new Floor(loaded.origin, loaded.size, loaded.colliders, { step: .25, radius: .27, low: .05,
    high: 1.1 })
