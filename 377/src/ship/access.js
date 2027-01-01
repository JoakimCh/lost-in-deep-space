// Nothing in a room may stand where he can see it and never get to it. A room that has been furnished is walked through
// from its doors, between the colliders; if a door, a use or a find cannot be
// reached, the room is built again without the one piece that is in the way. Everything else stays exactly where it
// was. (tools/reach.mjs checks the result in its own way.)
import { CELL } from './core.js'
import { doorsOf } from './layout.js'
import { neverIn } from '../rooms/index.js'

const SKIP = neverIn('checked')
const STEP = .1
const RAD = .27
const ARM = 1.68
const STAIR = .42 // as high as he steps up

export function lost(room, loaded) { // what cannot be reached: [x, z] of each
  if (SKIP.has(room.type)) return []
  const colliders = loaded.colliders
  const [width, , depth] = loaded.size
  const columns = Math.round(width / STEP)
  const rows = Math.round(depth / STEP)
  // how high one stands in every spot: a raised floor is fine when steps lead up to it
  const tops = new Float32Array(columns * rows)
  const been = new Uint8Array(columns * rows)
  const queue = new Int32Array(columns * rows)
  const out = []
  const isBeen = (x, z) => x >= 0 && z >= 0 && x < columns && z < rows && been[z * columns + x] === 1
  for (let i = 0; i < colliders.length; i += 6) {
    if (colliders[i + 1] > 1.2) continue
    const top = colliders[i + 4]
    const x0 = Math.max(0, Math.floor((colliders[i] - RAD) / STEP))
    const x1 = Math.min(columns, (colliders[i + 3] + RAD) / STEP)
    const z0 = Math.max(0, Math.floor((colliders[i + 2] - RAD) / STEP))
    const z1 = Math.min(rows, (colliders[i + 5] + RAD) / STEP)
    for (let z = z0; z < z1; z++) {
      for (let x = x0; x < x1; x++) {
        const atX = (x + .5) * STEP
        const atZ = (z + .5) * STEP
        const dx = Math.max(colliders[i] - atX, 0, atX - colliders[i + 3])
        const dz = Math.max(colliders[i + 2] - atZ, 0, atZ - colliders[i + 5])
        if (dx * dx + dz * dz < RAD * RAD && tops[z * columns + x] < top) tops[z * columns + x] = top
      }
    }
  }
  const at = []
  for (const door of doorsOf(room)) {
    const ina = door.from[0] >= room.cx && door.from[0] < room.cx + room.width && door.from[2] >= room.cz &&
      door.from[2] < room.cz + room.depth
    const me = ina ? door.from : door.to
    const there = ina ? door.to : door.from
    if (there[1] === me[1]) {
      at.push([(me[0] - room.cx + .5) * CELL + Math.sign(there[0] - me[0]) * (CELL / 2 - .75),
        (me[2] - room.cz + .5) * CELL + Math.sign(there[2] - me[2]) * (CELL / 2 - .75)])
    }
  }
  if (!at.length) return out
  const near = (pos, test) => {
    const x = Math.floor(pos[0] / STEP)
    const z = Math.floor(pos[1] / STEP)
    for (let step = -3; step <= 3; step++) {
      for (let index = -3; index <= 3; index++) {
        if (test(x + step, z + index)) return true
      }
    }
    return false
  }
  const fill = pos => {
    let waiting = 0
    const go = (x, z, from) => {
      if (x < 0 || z < 0 || x >= columns || z >= rows) return
      const i = z * columns + x
      if (been[i] || tops[i] - from >= STAIR) return
      been[i] = 1
      queue[waiting++] = i
    }
    near(pos, (x, z) => go(x, z, 0))
    while (waiting) {
      const i = queue[--waiting]
      const x = i % columns
      const z = (i - x) / columns
      go(x - 1, z, tops[i])
      go(x + 1, z, tops[i])
      go(x, z - 1, tops[i])
      go(x, z + 1, tops[i])
    }
  }
  fill(at[0])
  for (const pos of at.slice(1)) {
    if (!near(pos, isBeen)) {
      out.push(pos)
      fill(pos)
    }
  }
  // rim: a big round thing is used from its edge
  const arm = (pos, rim = 0) => {
    if (!pos || pos[1] > 2.4) return
    const rings = Math.ceil((ARM + rim) / STEP)
    const x0 = Math.floor(pos[0] / STEP)
    const z0 = Math.floor(pos[2] / STEP)
    for (let index = 0; index <= rings; index++) {
      for (let z = z0 - index; z <= z0 + index; z++) {
        for (let x = x0 - index; x <= x0 + index; x += z === z0 - index || z === z0 + index ? 1 : 2 * index || 1) {
          if (isBeen(x, z) && Math.hypot((x + .5) * STEP - pos[0], (z + .5) * STEP - pos[2]) < ARM + rim) {
            return
          }
        }
      }
    }
    out.push([pos[0], pos[2]])
  }
  for (const use of loaded.uses) arm(use.pos, use.rim)
  for (const item of loaded.items || []) arm(item.pos)
  return out
}

// build(leave): the room without piece number `leave`. stood: where each piece came to stand, [x, z, 1 if the room must
// have it]
export function reachable(room, first, build) {
  if (room.show) return first // the model page
  const before = lost(room, first)
  if (!before.length || !first.stood?.length) return first
  const far = spot => Math.min(...before.map(point => Math.hypot(point[0] - spot[0], point[1] - spot[1])))
  const order = first.stood.map((spot, i) => [i, far(spot) + (spot[2] ? 50 : 0)]).sort((a, b) => a[1] - b[1])
  let best = first
  let total = before.length
  let turn = 0
  for (const [i] of order.slice(0, 12)) {
    const built = build(i)
    turn++
    const count = lost(room, built).length
    if (count < total) {
      best = built
      total = count
      if (!count) break
    }
  }
  best.rebuilt = turn
  best.sought = before
  return best
}
