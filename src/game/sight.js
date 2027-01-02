// What can be seen: through which doorways, which pieces of a room, and which animals and robots.
import { Mat4 } from '../lib/maths.js'
import { DECK, CELL } from '../ship/core.js'
import { well } from './surroundings.js'
import { needle } from '../ship/cab.js'
import { inView } from './inview.js'

// Portal visibility: walk through open doorways, shrinking a screen rectangle at each one.
// Which rooms can be seen from here, and in which part of the picture each of them: [left, bottom, right, top]. Asked
// for his eyes, and for his lamp, which shines through doorways too
export function through(world, cam, seen, stop, near = .6) {
  seen.clear()
  const see = (id, rect) => {
    const view = seen.get(id)
    if (!view) {
      seen.set(id, [...rect])
    } else {
      view[0] = Math.min(view[0], rect[0])
      view[1] = Math.min(view[1], rect[1])
      view[2] = Math.max(view[2], rect[2])
      view[3] = Math.max(view[3], rect[3])
    }
  }
  const ALL = [-1, -1, 1, 1]
  const origin = world.renderer.origin
  const elements = new Mat4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
  const position = cam.position
  const project = door => { // screen bounds of a doorway
    // only when he stands in it: beside it, against the wall, he sees nothing through it
    const half = door.width / 2 + .05
    const x0 = door.pos[0] - origin[0]
    const y0 = door.pos[1] - origin[1]
    const z0 = door.pos[2] - origin[2]
    const distance = door.axis === 'x' ? Math.abs(position.x - x0) : Math.abs(position.z - z0)
    if (distance < near && Math.abs(door.axis === 'x' ? position.z - z0 : position.x - x0) < half + .1) {
      return [-1, -1, 1, 1]
    }
    const corn = world.corn ||= new Float64Array(24)
    const box = [9, 9, -9, -9]
    const put = (x, y, width) => {
      box[0] = Math.min(box[0], x / width)
      box[1] = Math.min(box[1], y / width)
      box[2] = Math.max(box[2], x / width)
      box[3] = Math.max(box[3], y / width)
    }
    const count = .05
    let front = false
    for (let i = 0, index = 0; i < 8; i++) {
      const u = i & 4 ? half : -half
      const time = i & 1 ? .22 : -.22
      const farX = x0 + (door.axis === 'x' ? time : u)
      const farY = y0 + (i & 2 ? door.height + .05 : -.05)
      const farZ = z0 + (door.axis === 'x' ? u : time)
      corn[index++] = elements[0] * farX + elements[4] * farY + elements[8] * farZ + elements[12]
      corn[index++] = elements[1] * farX + elements[5] * farY + elements[9] * farZ + elements[13]
      if ((corn[index++] = elements[3] * farX + elements[7] * farY + elements[11] * farZ + elements[15]) >= count)
        front = true
    }
    // edges that run past him are cut where they pass him
    if (!front) return null
    for (let i = 0; i < 8; i++) {
      const corner = i * 3
      if (corn[corner + 2] < count) continue
      put(corn[corner], corn[corner + 1], corn[corner + 2])
      for (let index = 1; index < 8; index *= 2) {
        const radius = (i ^ index) * 3
        if (corn[radius + 2] < count) {
          const width = (corn[corner + 2] - count) / (corn[corner + 2] - corn[radius + 2])
          put(corn[corner] + (corn[radius] - corn[corner]) * width,
            corn[corner + 1] + (corn[radius + 1] - corn[corner + 1]) * width, count)
        }
      }
    }
    return box
  }
  // in the air duct above the ceiling: it runs on over every door
  const high = world.current.type === 'corridor' && position.y + origin[1] - world.current.cy * DECK > 3.3
  const walk = (nearRoom, rect, dep, from) => {
    see(nearRoom.id, rect)
    if (dep > 7) return
    for (const [key, neighbour] of world.others(nearRoom, 1)) {
      if (neighbour.id === from?.id) continue
      if (!key) {
        for (let current = nearRoom, room = neighbour, i = 0; room; i++) {
          /* up and down a ladder well: four decks, then a board across the hole */ if (i > 3 ||
            !world.rooms.has(room.id))
          {
            stop?.(null, room, current)
            break
          }
          see(room.id, rect)
          if (!well(room) || dep > 2) break
          const beyond = world.others(room).find(([pick, room]) => !pick && room.id !== current.id && well(room))?.[1]
          current = room
          room = beyond
        }
        continue
      }
      const door = world.doors.get(key)
      const above = high && nearRoom.type === 'corridor' && neighbour.type === 'corridor'
      if (!door || door.leaf && door.opening < .02 && door.kind !== 'fan' && door.kind !== 'vent' && !above) {
        continue
      }
      const seen = above ? ALL : project(door)
      if (!seen) continue
      const clipped = [Math.max(rect[0], seen[0]), Math.max(rect[1], seen[1]), Math.min(rect[2], seen[2]),
        Math.min(rect[3], seen[3])]
      if (clipped[2] <= clipped[0] || clipped[3] <= clipped[1]) continue
      if (!world.rooms.has(neighbour.id)) {
        see(neighbour.id, clipped)
        stop?.(door, neighbour)
        continue
      }
      walk(neighbour, clipped, dep + 1, nearRoom)
    }
  }
  walk(world.current, [-1, -1, 1, 1], 0, null)
  return seen
}

// Called twice: early, for everybody who asks what is visible, and again just before drawing (renderer.preDraw), when
// the camera is where it will be.
export function cull(world, cam, draw) {
  const vis = world.visible
  vis.clear()
  if (!world.current) return
  cam.updateMatrixWorld()
  const origin = world.renderer.origin
  const elements = new Mat4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
  // nothing is loaded past this opening yet: a dark board just inside it, for the haze to lie on
  let stops = 0
  const stop = (door, room, from) => {
    if (!door) {
      const board = world.boards[stops++]
      if (!board) return
      const up = room.cy > from.cy
      board.position.set((room.cx + .5) * CELL - origin[0], (up ? room.cy : from.cy) * DECK + (up ? .12 : -.12),
        (room.cz + .5) * CELL - origin[2])
      board.rotation.set(Math.PI / 2, 0, 0)
      board.scale.set(2, 2, 1)
      board.visible = true
      return
    }
    const cell = room.id === door.roomA?.id ? door.from : door.to
    const x = door.axis === 'x'
    const size = Math.sign(x ? (cell[0] + .5) * CELL - door.pos[0] : (cell[2] + .5) * CELL - door.pos[2]) * .2
    const board = world.boards[stops++]
    if (!board) return
    board.position.set(door.pos[0] - origin[0] + (x ? size : 0), door.pos[1] - origin[1] + door.height / 2,
      door.pos[2] - origin[2] + (x ? 0 : size))
    board.rotation.set(0, x ? Math.PI / 2 : 0, 0)
    board.scale.set(door.width + 2, door.height + 1,
      1) /* wide enough to be looked at along the wall: past its edge there is nothing at all */
    board.visible = true
  }
  const seen = through(world, cam, world.seen ||= new Map(), stop, .3)
  for (const id of seen.keys()) vis.add(id)
  for (let index = stops; index < world.boards.length; index++) world.boards[index].visible = false
  let tris = 0
  for (const room of world.rooms.values()) {
    room.mesh.visible = vis.has(room.id)
    if (room.mesh.visible && !room.mesh.shown) world.renderer.send.finish(room.mesh.geometry)
    if (room.mesh.visible && draw) trim(world, room.mesh, seen.get(room.id), elements)
    for (const turn of room.turns) {
      if ((turn.mesh.visible = room.mesh.visible) && turn.look !== 'glass') {
        turn.mesh.rotation[turn.axis] = turn.look === 'deck'
          ? needle(world.deck ?? room.room.cy)
          : turn.look === 'swing'
          ? Math.sin(world.renderer.time * 3.1416 + turn.pos[0] * 3) * .13
          : world.renderer.time * .11 * turn.look % 6.2832
      }
    }
    if (room.water) room.water.visible = room.mesh.visible
    if (room.mesh.visible) {
      tris += room.tris
      room.mesh.shown = true
    }
  }
  world.tris = tris
  for (const door of world.doors.values()) {
    if (door.mesh) {
      door.mesh.visible = (vis.has(door.roomA?.id) || vis.has(door.roomB?.id)) && (!draw || glimpsed(world, door, cam))
    }
  }
}

// a door leaf in a room in view, but is it in the part of it he sees? A ball round it, with 40 cm to spare for the
// shadow it throws in the light of his lamp
export function glimpsed(world, door, cam) {
  const boundingSphere = door.mesh.geometry.boundingSphere
  const center = boundingSphere.center
  const position = door.mesh.position
  const parts = cam.matrixWorldInverse.elements
  const elements = cam.projectionMatrix.elements
  const radius = boundingSphere.radius + .4
  const angle = door.mesh.rotation.y
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)
  const farX = position.x + cosine * center.x + sine * center.z
  const farY = position.y + center.y
  const farZ = position.z - sine * center.x + cosine * center.z
  if (door.kind === 'fan') return true
  const x = parts[0] * farX + parts[4] * farY + parts[8] * farZ + parts[12]
  const y = parts[1] * farX + parts[5] * farY + parts[9] * farZ + parts[13]
  const z = -(parts[2] * farX + parts[6] * farY + parts[10] * farZ + parts[14])
  if (z < -radius) return false
  for (let i = 0; i < 2; i++) {
    const bounds = world.seen.get(i ? door.roomB?.id : door.roomA?.id)
    if (!bounds) continue
    const left = bounds[0] / elements[0]
    const right = bounds[2] / elements[0]
    const bottom = bounds[1] / elements[5]
    const top = bounds[3] / elements[5]
    if (left * z - x < radius * Math.hypot(1, left) && x - right * z < radius * Math.hypot(1, right) &&
      bottom * z - y < radius * Math.hypot(1, bottom) && y - top * z < radius * Math.hypot(1, top))
    {
      return true
    }
  }
  return false
}

// The runs of triangles in a room that can show up inside this part of the screen. Small gaps are drawn along, so
// there are never many runs.
export function trim(world, mesh, rect, v, key = 'runs') {
  const ranges = inView(mesh.boxes, mesh.fine, mesh.position, rect, v, mesh.geometry.index.count, mesh[key] ||= [])
  if (key !== 'runs') return
  // the few surfaces that are drawn once more in full, and those of each finish, as far as they are in view
  const { rare, kinds } = mesh.geometry
  if (rare) overlap(rare, ranges, mesh.rare ||= [])
  if (kinds) kinds.forEach((runs, i) => overlap(runs, ranges, (mesh.kinds ||= [])[i] ||= []))
}

// What two lists of runs have in common, both from the start of the index to its end
export function overlap(runs, ranges, out) {
  let used = 0
  let first = 0
  for (const run of runs) {
    const end = run.start + run.count
    while (first < ranges.length && ranges[first].start + ranges[first].count <= run.start) first++
    for (let i = first; i < ranges.length && ranges[i].start < end; i++) {
      const start = Math.max(run.start, ranges[i].start)
      const both = out[used++] ||= { start: 0, count: 0, hole: false }
      both.start = start
      both.count = Math.min(end, ranges[i].start + ranges[i].count) - start
      both.hole = run.hole
    }
  }
  out.length = used
  return out
}

// Animals and loose bits are drawn a kind at a time. A kind with nobody in or right beside a room in view, or only
// behind his back, is left out, once it is certain what is in view
export function herds(world) {
  const origin = world.renderer.origin
  const inview = world.inview ||= []
  inview.length = 0
  for (const id of world.visible) {
    const room = world.rooms.get(id)
    if (room) inview.push(room)
  }
  if (!inview.length) return
  // the third column points backwards. His lamp shines forwards, so what is well behind him throws no shadow he could
  // see
  const elements = world.renderer.camera.matrixWorld.elements
  const back = elements[8] * elements[12] + elements[9] * elements[13] + elements[10] * elements[14] + 3
  for (const herd of world.renderer.herds || []) {
    const instanceCount = herd.geometry.instanceCount
    if (!instanceCount || !herd.mesh.visible && !herd.away) continue
    const places = herd.ip.array
    let visible = false
    for (let i = 0; i < instanceCount && !visible; i++) {
      if (elements[8] * places[i * 4] + elements[9] * places[i * 4 + 1] + elements[10] * places[i * 4 + 2] > back)
        continue
      const x = places[i * 4] + origin[0]
      const y = places[i * 4 + 1] + origin[1]
      const z = places[i * 4 + 2] + origin[2]
      for (const loaded of inview) {
        if (x > loaded.min[0] - 1 && x < loaded.max[0] + 1 && z > loaded.min[2] - 1 && z < loaded.max[2] + 1 &&
          y < loaded.max[1] + 1 &&
          y > loaded.min[1] - (loaded.room.open ? 60 : 1))
        {
          visible = true
          break
        }
      }
    }
    herd.mesh.visible = visible
    herd.away = !visible
    if (visible && herd.crowd && herd.fresh && world.few !== false) {
      herd.fresh = false
      inSight(world, herd, inview)
      if (!herd.geometry.instanceCount) {
        herd.mesh.visible = false
        herd.away = true
      }
    }
  }
}

// Of the kinds marked `crowd` (their list is written anew in every picture) only the ones he can see: in the part of
// the picture where their room shows, or so close that his lamp could throw their shadow into it. The rest are moved
// out of the list for this picture; sync() writes it anew in the next
export function inSight(world, herd, values) {
  const places = herd.ip.array
  const shapes = herd.ia.array
  const instances = herd.geometry.instanceCount
  const origin = world.renderer.origin
  const parts = world.renderer.camera.matrixWorldInverse.elements
  const elements = world.renderer.camera.projectionMatrix.elements
  const reach = herd.reach
  let instanceCount = 0
  for (let i = 0; i < instances; i++) {
    const innerAt = i * 4
    const farX = places[innerAt]
    const farY = places[innerAt + 1]
    const farZ = places[innerAt + 2]
    const x = parts[0] * farX + parts[4] * farY + parts[8] * farZ + parts[12]
    const y = parts[1] * farX + parts[5] * farY + parts[9] * farZ + parts[13]
    const z = -(parts[2] * farX + parts[6] * farY + parts[10] * farZ + parts[14])
    let on = x * x + y * y + z * z < 16
    if (!on && z > -reach) {
      for (const loaded of values) {
        const bounds = world.seen.get(loaded.id)
        const width = farX + origin[0]
        const v = farY + origin[1]
        const u = farZ + origin[2]
        if (!bounds || width < loaded.min[0] - 1 || width > loaded.max[0] + 1 || u < loaded.min[2] - 1 ||
          u > loaded.max[2] + 1 || v > loaded.max[1] + 1 ||
          v < loaded.min[1] - (loaded.room.open ? 60 : 1))
        {
          continue
        }
        const left = bounds[0] / elements[0]
        const right = bounds[2] / elements[0]
        const bottom = bounds[1] / elements[5]
        const top = bounds[3] / elements[5]
        if (left * z - x < reach * Math.hypot(1, left) && x - right * z < reach * Math.hypot(1, right) &&
          bottom * z - y < reach * Math.hypot(1, bottom) && y - top * z < reach * Math.hypot(1, top))
        {
          on = true
          break
        }
      }
    }
    if (!on) continue
    if (instanceCount < i) {
      const at = instanceCount * 4
      places.copyWithin(at, innerAt, innerAt + 4)
      shapes.copyWithin(at, innerAt, innerAt + 4)
    }
    instanceCount++
  }
  herd.geometry.instanceCount = instanceCount
}
