// Water that stands in rooms: how high, and how it evens out through open doors.
import { levelAt } from '../ship/plan.js'
import { basinParts } from '../ship/sections.js'

export const secOf = id => id.split(',').slice(0, 3).join()

export function settled(world, sec) {
  return world.save.tide[sec] ?? levelAt(...sec.split(',').map(Number))
}

export function depth(world, sec) {
  return world.levels.get(sec) ?? settled(world, sec)
}

export function surfAt(world, pos) { // height of the water's surface over or under this place, if there is water
  const room = world.rooms.get(world.roomAtPos(...pos)?.id)
  if (!room) return
  const pool = room.pool
  const x = pos[0] - room.origin[0]
  const z = pos[2] - room.origin[2]
  if (pool && x > pool.from[0] && x < pool.to[0] && z > pool.from[1] && z < pool.to[1]) return room.origin[1] + pool.y
  if (room.wet && level(world, room) > .02) return room.origin[1] + level(world, room)
}

export function level(world, loaded) {
  return loaded?.wet ? depth(world, secOf(loaded.id)) : 0
}

export function joined(world) {
  return basinParts()
} // all the water below is one body

// the new level holds at once, the surface follows
export function pour(world, secs, to) {
  for (const sec of secs) {
    if (!world.levels.has(sec)) world.levels.set(sec, depth(world, sec))
    world.save.tide[sec] = to
  }
}

export function mix(world, sec) {
  const section = joined(world)
  const mean = section.reduce((sum, sec) => sum + settled(world, sec), 0) / section.length
  const distance = section.reduce((sum, sec) => Math.max(sum, Math.abs(settled(world, sec) - mean)), 0)
  if (distance > .01) pour(world, section, mean)
  return distance
}

export function float(world, loaded) {
  const length = level(world, loaded)
  const origin = world.renderer.origin
  const waterOn = length > .012
  if (loaded.waterOn !== waterOn) {
    loaded.waterOn = waterOn
    loaded.water.geometry.setDrawRange(waterOn ? 0 : 6, Infinity)
  }
  loaded.water.position.set(loaded.origin[0] - origin[0], loaded.origin[1] + Math.max(.012, length),
    loaded.origin[2] - origin[2])
}
