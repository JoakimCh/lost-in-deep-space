// Doors: what is made of each when its room is loaded, and how they open, turn and stop him.
import { doorsOf, panesOf, roomAt } from '../ship/layout.js'
import { holeSize } from '../ship/rooms.js'
import { DECK, CELL, secX, secZ } from '../ship/core.js'
import { numberOf } from '../lib/chance.js'
import { Mesh } from '../lib/things.js'
import { toGeometry } from '../render/shape.js'
import { doorGeo } from '../ship/doors.js'
import { depth } from './levels.js'
import { FAN } from '../ship/tunnels.js'
import { bounds } from './solids.js'

// where the walls of a room stand and the openings in them, so that its lamps do not shine on the edges of the room
// next door (shade.js). A side open to space has no wall
export function walls(world, loaded) {
  const room = loaded.room
  const origin = loaded.origin
  const min = [origin[0], origin[1], origin[2]]
  const max = [origin[0] + loaded.size[0], origin[1], origin[2] + loaded.size[2]]
  if (room.open === 'z0') min[2] -= 99
  if (room.open === 'z1') max[2] += 99
  loaded.min.walls = { min, max,
    holes: [...doorsOf(room), ...panesOf(room)].map(pick => world.doors.get(pick.key)).filter(Boolean).map(door => {
      const reach = door.width / 2 + .25
      const x = door.axis === 'x'
      return [door.pos[0] - (x ? 1.2 : reach), door.pos[1] - .6, door.pos[2] - (x ? reach : 1.2),
        door.pos[0] + (x ? 1.2 : reach), door.pos[1] + door.height + (door.kind === 'pane' ? 1.5 : .35),
        door.pos[2] + (x ? reach : 1.2)]
    }) }
}

export function addDoor(world, spec) {
  if (world.doors.has(spec.key)) {
    stamp(world, world.doors.get(spec.key))
    return
  }
  const [width, height] = holeSize(spec.kind, spec.big)
  const axis = spec.from[0] !== spec.to[0] ? 'x' : 'z'
  const y = spec.from[1] * DECK
  const pos = axis === 'x'
    ? [Math.max(spec.from[0], spec.to[0]) * CELL, y, (spec.from[2] + .5) * CELL]
    : [(spec.from[0] + .5) * CELL, y, Math.max(spec.from[2], spec.to[2]) * CELL]
  const nextDoor = { ...spec, width, height, axis, pos, roomA: roomAt(...spec.from), roomB: roomAt(...spec.to),
    leaf: spec.kind === 'door' || spec.kind === 'gate' || spec.kind === 'stuck' || spec.kind === 'vent' ||
      spec.kind === 'dead' ||
      spec.kind === 'fan', opening: 1, target: 1 }
  if (nextDoor.kind === 'fan') nextDoor.angle = spec.dead ? (spec.from[0] & 3) * .11 : 0
  if (nextDoor.leaf) {
    // std: how it stood before anybody touched it
    const number = numberOf('door', ...spec.key.split(',').slice(0, 3).map(Number), axis === 'x' ? 1 : 2)
    const door = world.save.doors[spec.key]
    nextDoor.std = spec.kind === 'fan'
      ? +!!spec.dead
      : spec.kind === 'stuck'
      ? .52
      : spec.kind === 'dead' || spec.lock
      ? 0
      : number % 100 < 22 || spec.tram
      ? 1
      : 0
    nextDoor.opening = nextDoor.target = spec.kind === 'fan' || spec.kind === 'stuck' || door === undefined
      ? nextDoor.std
      : door
    nextDoor.seed = number
    if (nextDoor.lock) {
      nextDoor.sides = [spec.from, spec.to].sort((a, b) => a[0] - b[0] || a[2] - b[2]).map(shut =>
        [secX(shut[0]), shut[1], secZ(shut[2])].join()
      )
      nextDoor.signature = signature(world, nextDoor)
    }
    if (world.workers) {
      world.workers[0].postMessage({ key: nextDoor.key, kind: nextDoor.kind, tram: nextDoor.tram, lock: nextDoor.lock,
        seed: number, width, height, from: spec.from, to: spec.to, signature: nextDoor.signature,
        low: world.renderer.tier.low })
    } else {
      world.todo.push(nextDoor)
    }
  }
  world.doors.set(spec.key, nextDoor)
  stamp(world, nextDoor)
}

export function doorMesh(world, door) {
  door.mesh = new Mesh(
    toGeometry(door.geo && door.geo.signature === door.signature ? door.geo : doorGeo(door, world.renderer.tier.low)),
    world.renderer.surface
  )
  door.mesh.rest = door.tram ? [710, 100, 4] : [...door.pos]
  door.geo = null
  if (door.axis === 'x') door.mesh.rotation.y = Math.PI / 2
  world.group.add(door.mesh)
  place(world, door)
}

export function signature(world, door) {
  return door.sides.map(side => depth(world, side) > .03 ? 1 : 0).join('')
}

// stopped, and then swung aside on its hinge
export function place(world, door) {
  if (!door.mesh) return
  const origin = world.renderer.origin
  if (door.kind === 'fan') {
    const fan = FAN[+!!door.big]
    const share = door.big ? 0 : Math.max(0, (door.opening - .55) / .45)
    const angle = share * share * (3 - 2 * share) * 1.5
    const height = fan.radius + .02
    const u = height - Math.cos(angle) * height
    const v = Math.sin(angle) * height
    door.mesh.position.set(door.pos[0] - origin[0] + (door.axis === 'z' ? u : v), door.pos[1] - origin[1] + fan.y,
      door.pos[2] - origin[2] + (door.axis === 'z' ? v : -u))
    door.mesh.rotation.y = (door.axis === 'x' ? Math.PI / 2 : 0) + angle
    door.mesh.rotation.z = door.angle
    return
  }
  const size = door.kind === 'pane' ? 0 : door.opening * (door.width - .06)
  door.mesh.position.set(door.pos[0] - origin[0] + (door.axis === 'z' ? size : 0), door.pos[1] - origin[1],
    door.pos[2] - origin[2] - (door.axis === 'x' ? size : 0))
}

// a fan goes round until somebody stops it, and starts again when he is well away
export function spin(world, door, dt, pos) {
  if (door.dead) return
  if (door.target) {
    door.goal ??= Math.ceil((door.angle + 1.1) / 2.0944) * 2.0944
    door.angle += (door.goal - door.angle) * (1 - Math.exp(-dt * 1.3))
    if (Math.hypot(door.pos[0] - pos[0], door.pos[2] - pos[2]) > 9 || Math.abs(door.pos[1] - pos[1]) > 3) {
      door.target = 0
    }
  } else {
    door.goal = undefined
    door.angle += dt * 1.45 * (1 - door.opening)
  }
  place(world, door)
}

export function leafBox(world, door) {
  if (door.kind === 'fan') {
    const half = door.width / 2
    const y = door.pos[1] + (door.big && door.opening > .9 ? 1.32 : 0)
    const x = door.axis === 'x'
    return [door.pos[0] - (x ? .22 : half), y, door.pos[2] - (x ? half : .22), door.pos[0] + (x ? .22 : half),
      door.pos[1] + door.height, door.pos[2] + (x ? half : .22)]
  }
  const wide = door.opening < .3 ? door.width : door.width * Math.max(0, 1 - door.opening)
  const half = door.width / 2
  return door.axis === 'x'
    ? [door.pos[0] - .06, door.pos[1], door.pos[2] - half, door.pos[0] + .06, door.pos[1] + door.height,
      door.pos[2] - half + wide]
    : [door.pos[0] + half - wide, door.pos[1], door.pos[2] - .06, door.pos[0] + half, door.pos[1] + door.height,
      door.pos[2] + .06]
}

export function stamp(world, door) {
  if (!door.leaf || door.kind === 'fan') return
  const half = door.width / 2
  const box = door.axis === 'x'
    ? [door.pos[0] - .06, door.pos[1] + .25, door.pos[2] - half, door.pos[0] + .06, door.pos[1] + door.height,
      door.pos[2] + half]
    : [door.pos[0] - half, door.pos[1] + .25, door.pos[2] - .06, door.pos[0] + half, door.pos[1] + door.height,
      door.pos[2] + .06]
  world.renderer.light.door(box, false)
  if (door.opening < .95) {
    const bounds = leafBox(world, door)
    bounds[1] += .25
    world.renderer.light.door(bounds, true)
  }
  if (world.visible.has(door.roomA?.id) || world.visible.has(door.roomB?.id)) {
    world.renderer.light.warm = Math.max(world.renderer.light.warm, 5)
  }
}

export function locked(world, door) {
  return door.kind === 'dead' && world.save.doors[door.key] === undefined
}

export function toggle(world, door) {
  if (!door.leaf || door.kind === 'stuck' || locked(world, door)) return false
  if (door.dead) return false
  door.target = door.target > .5 ? 0 : 1
  if (door.kind !== 'fan') world.save.doors[door.key] = door.target
  return true
}
