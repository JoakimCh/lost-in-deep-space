// What stops something: boxes and round things near a place, and the first thing along a line.
import { leafBox } from './doorways.js'
import { depth } from './levels.js'

// the loaded rooms he could touch something in: the one he is in and those beside it
export function collidersNear(world, pos, nextRoom = world.current, out = []) {
  out.length = 0
  if (!nextRoom) return out
  let nearRoom = world.rooms.get(nextRoom.id)
  if (nearRoom) out.push(nearRoom)
  for (const [, room] of world.others(nextRoom)) {
    if (room && (nearRoom = world.rooms.get(room.id)) && !out.includes(nearRoom)) out.push(nearRoom)
  }
  const gap = world.gaps?.get(nextRoom.id)
  if (gap) {
    for (const room of gap) {
      if ((nearRoom = world.rooms.get(room.id)) && !out.includes(nearRoom)) {
        out.push(nearRoom) /* through a broken window */
      }
    }
  }
  return out
}

// the box round everything solid in a room, and at least the room itself: what a crane carries about stays in there
export function bounds(world, loaded) {
  const colliders = loaded.colliders
  if (loaded.around?.of === colliders) return loaded.around
  const around = [loaded.origin[0], loaded.origin[1], loaded.origin[2], loaded.origin[0] + loaded.size[0],
    loaded.origin[1] + loaded.size[1], loaded.origin[2] + loaded.size[2]]
  for (let i = 0; i < colliders.length; i += 6) {
    for (let index = 0; index < 3; index++) {
      if (colliders[i + index] + loaded.origin[index] < around[index])
        around[index] = colliders[i + index] + loaded.origin[index]
      if (colliders[i + index + 3] + loaded.origin[index] > around[index + 3])
        around[index + 3] = colliders[i + index + 3] + loaded.origin[index]
    }
  }
  around.of = colliders
  return loaded.around = around
}

// Called some fifty times per picture, by him and by everything that moves: nothing is made here that is not handed
// back
export function solid(world, pos, radius, bottom, top, out, room) { // gather AABBs overlapping an expanded box
  out.length = 0
  const x0 = pos[0] - radius
  const x1 = pos[0] + radius
  const z0 = pos[2] - radius
  const z1 = pos[2] + radius
  for (const loaded of collidersNear(world, pos, room, world.close)) {
    const bounds6 = bounds(world, loaded)
    if (x1 <= bounds6[0] || x0 >= bounds6[3] || z1 <= bounds6[2] || z0 >= bounds6[5] || top <= bounds6[1] ||
      bottom >= bounds6[4])
    {
      continue
    }
    const colliders = loaded.colliders
    const rounds = loaded.rounds
    const originX = loaded.origin[0]
    const originY = loaded.origin[1]
    const originZ = loaded.origin[2]
    for (let i = 0, index = 0; i < colliders.length; i += 6, index++) {
      const low = colliders[i + 1] + originY
      const high = colliders[i + 4] + originY
      if (top <= low || bottom >= high) continue
      const west = colliders[i] + originX
      const east = colliders[i + 3] + originX
      const round = rounds[index]
      if (!round && (x1 <= west || x0 >= east)) continue
      const north = colliders[i + 2] + originZ
      const southZ = colliders[i + 5] + originZ
      if (round) {
        if (Math.hypot(pos[0] - (west + east) / 2, pos[2] - (north + southZ) / 2) < round + radius) {
          out.push([west, low, north, east, high, southZ, round])
        }
      } else if (z1 > north && z0 < southZ) out.push([west, low, north, east, high, southZ])
    }
  }
  for (const door of world.doors.values()) {
    if (door.leaf && (door.opening < .9 || door.big)) {
      const pos = door.pos
      const width = door.width / 2 + .3
      if (x1 < pos[0] - width || x0 > pos[0] + width || z1 < pos[2] - width || z0 > pos[2] + width || top <= pos[1] ||
        bottom >= pos[1] + door.height)
      {
        continue
      }
      const bounds = leafBox(world, door)
      if (x1 > bounds[0] && x0 < bounds[3] && z1 > bounds[2] && z0 < bounds[5] && top > bounds[1] &&
        bottom < bounds[4])
      {
        out.push(bounds)
      }
    }
  }
  return out
}

export function ray(world, from, dir, far) { // nearest collider hit: [t, normal]
  let best = far
  let normal = null
  const [originX, originY, originZ] = from
  const [dx, dy, dz] = dir
  // one over each part of the direction, so that nothing has to be divided further down
  const perX = 1 / (dx || 1e-9)
  const perY = 1 / (dy || 1e-9)
  const perZ = 1 / (dz || 1e-9)
  const test = (x0, y0, z0, x1, y1, z1) => { // one box
    let enter = 0
    let closest = best
    let axis = -1
    let u = (x0 - originX) * perX
    let v = (x1 - originX) * perX
    let slab
    if (u > v) {
      slab = u
      u = v
      v = slab
    }
    if (u > enter) {
      enter = u
      axis = 0
    }
    if (v < closest) closest = v
    if (enter > closest) return
    u = (y0 - originY) * perY
    v = (y1 - originY) * perY
    if (u > v) {
      slab = u
      u = v
      v = slab
    }
    if (u > enter) {
      enter = u
      axis = 1
    }
    if (v < closest) closest = v
    if (enter > closest) return
    u = (z0 - originZ) * perZ
    v = (z1 - originZ) * perZ
    if (u > v) {
      slab = u
      u = v
      v = slab
    }
    if (u > enter) {
      enter = u
      axis = 2
    }
    if (v < closest) closest = v
    if (enter > closest) return
    if (axis >= 0 && enter < best) {
      best = enter
      normal = [0, 0, 0]
      normal[axis] = -Math.sign(dir[axis])
    }
  }
  // does it touch this room at all
  const cross = bounds => {
    let enter = 0
    let closest = best
    let u = (bounds[0] - originX) * perX
    let v = (bounds[3] - originX) * perX
    enter = Math.max(enter, Math.min(u, v))
    closest = Math.min(closest, Math.max(u, v))
    u = (bounds[1] - originY) * perY
    v = (bounds[4] - originY) * perY
    enter = Math.max(enter, Math.min(u, v))
    closest = Math.min(closest, Math.max(u, v))
    u = (bounds[2] - originZ) * perZ
    v = (bounds[5] - originZ) * perZ
    return Math.max(enter, Math.min(u, v)) <= Math.min(closest, Math.max(u, v))
  }
  const drum = (y0, y1, x, z, round) => {
    const u = originX - x
    const v = originZ - z
    const square = dx * dx + dz * dz
    const along = u * dx + v * dz
    const count = u * u + v * v - round * round
    if (square > 1e-9 && count > 0) {
      const under = along * along - square * count
      if (under < 0) return
      const time = (-along - Math.sqrt(under)) / square
      const y = originY + dy * time
      if (time > 0 && time < best && y > y0 && y < y1) {
        best = time
        normal = [(u + dx * time) / round, 0, (v + dz * time) / round]
        return
      }
    }
    const time = ((dy < 0 ? y1 : y0) - originY) / (dy || 1e-9)
    if (time > 0 && time < best && Math.hypot(u + dx * time, v + dz * time) < round) {
      best = time
      normal = [0, -Math.sign(dy), 0]
    }
  }
  for (const near of collidersNear(world, from, world.current, world.close)) {
    const colliders = near.colliders
    const rounds = near.rounds
    const width = near.origin[0]
    const tall = near.origin[1]
    const depth = near.origin[2]
    if (cross(bounds(world, near))) {
      for (let i = 0, index = 0; i < colliders.length; i += 6, index++) {
        if (rounds[index]) {
          drum(colliders[i + 1] + tall, colliders[i + 4] + tall, (colliders[i] + colliders[i + 3]) / 2 + width,
            (colliders[i + 2] + colliders[i + 5]) / 2 + depth, rounds[index])
        } else {
          test(colliders[i] + width, colliders[i + 1] + tall, colliders[i + 2] + depth, colliders[i + 3] + width,
            colliders[i + 4] + tall, colliders[i + 5] + depth)
        }
      }
    }
    const height = tall + near.size[1]
    test(width, height, depth, width + near.size[0], height + .3, depth + near.size[2])
  }
  for (const door of world.doors.values()) {
    if (door.leaf && door.opening < .9) {
      const width = door.width / 2 + .3
      const x = door.pos[0] - originX
      const z = door.pos[2] - originZ
      if (dx > 0 ? x + width < 0 || x - width > dx * best : x - width > 0 || x + width < dx * best) continue
      if (dz > 0 ? z + width < 0 || z - width > dz * best : z - width > 0 || z + width < dz * best) continue
      const bounds = leafBox(world, door)
      test(bounds[0], bounds[1], bounds[2], bounds[3], bounds[4], bounds[5])
    }
  }
  return [best, normal]
}
