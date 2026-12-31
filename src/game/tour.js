// Behind the start menu somebody walks the ship: out of the bay, to a room worth seeing, a look around, and on to the
// next. Nothing he does counts: no notes,
// no map, no save, and nothing dangerous wakes. When the player starts, he is back where he was. The idea is from the
// voxel engine (tour in its js/game.js).
import { CELL } from '../ship/core.js'
import { doorsOf, roomAt } from '../ship/layout.js'
import { wetRoom } from '../ship/plan.js'
import { luckOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const luck = luckOf('tour')
const SIGHTS = each('sight')
// FAR: no more rooms than this from where he sleeps, so that the bay is soon there again
const OPEN = new Set(['open', 'open1', 'door', 'gate'])
const SKIP = new Set(['ladder', 'lift', 'stairs', 'duct', 'fanroom', 'drift', 'tram', 'freezer', 'suitroom', 'pods'])
const FAR = 9
const STEP = .2
const RAD = .33

const turn = (from, to) => {
  const distance = (to - from + Math.PI) % (Math.PI * 2)
  return (distance < 0 ? distance + Math.PI * 2 : distance) - Math.PI
}

export class Tour {
  constructor(game) {
    this.game = game
    this.on = false
  }

  start() {
    const game = this.game
    const player = game.player
    if (this.on || !game.world.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    this.home = { room: game.world.current, pos: [...player.pos], yaw: player.yaw, pitch: player.pitch,
      lamp: game.lampOn, inId: game.inId, doors: { ...game.save.doors } }
    this.on = true
    this.way = []
    this.path = []
    this.seen = new Map()
    this.last = game.world.current.id
    this.rest = 2.5
    this.stuck = 0
    this.want = player.yaw
    this.near = this.around()
    game.fadeTo = .1
  }

  stop() { // true if his own room is there already
    const game = this.game
    const player = game.player
    const home = this.home
    if (!this.on) return true
    this.on = false
    game.save.doors = home.doors
    for (const door of game.world.doors.values()) {
      if (door.leaf && door.kind !== 'fan') {
        door.target = home.doors[door.key] ?? (this.opened?.has(door.key) ? 0 : door.target)
      }
    }
    this.opened = null
    player.pos = [...home.pos]
    player.velocity = [0, 0, 0]
    player.yaw = home.yaw
    player.pitch = home.pitch
    player.height = 1.68
    player.crouch = false
    game.lampOn = home.lamp
    game.inId = home.inId
    game.world.current = home.room
    return game.world.rooms.has(home.room.id)
  }

  fit(room) {
    return room && !SKIP.has(room.type) && !room.nest && !room.lair && !room.den && !room.sealed && !wetRoom(room) &&
      !room.infest
  }

  next(nextRoom) { // [the room behind a door, the door] for every door one can simply walk through
    return doorsOf(nextRoom).filter(door =>
      OPEN.has(door.kind) && !door.lock && !door.dead && !door.tram && door.from[1] === door.to[1] &&
      door.from[1] === nextRoom.cy
    ).map(door => {
      const nearRoom = roomAt(...door.from)
      const room = roomAt(...door.to)
      return [nearRoom?.id === nextRoom.id ? room : nearRoom, door]
    }).filter(([row]) => row && row.id !== nextRoom.id && this.fit(row))
  }

  spread(from, far) {
    const reached = new Map([[from.id, { room: from, steps: 0 }]])
    const queue = [from]
    for (const nearRoom of queue) {
      const entry = reached.get(nearRoom.id)
      if (entry.steps >= far) continue
      for (const [room, door] of this.next(nearRoom)) {
        if (!reached.has(room.id)) {
          reached.set(room.id, { room, steps: entry.steps + 1, by: nearRoom, door })
          queue.push(room)
        }
      }
    }
    return reached
  }

  around() {
    return this.spread(this.home.room, FAR)
  }

  choose() { // which room next: worth seeing, not seen lately, not too far
    const here = this.game.world.current
    if (!here) return
    const reached = this.spread(here, FAR)
    let best = null
    let top = -1
    for (const { room, steps } of reached.values()) {
      if (!steps || !this.near.has(room.id)) continue
      const v = (SIGHTS[room.type] ?? (room.type === 'corridor' ? .05 : 1)) * (this.seen.has(room.id) ? .04 : 1) *
        luck.random() /
        (2 + steps * .35)
      if (v > top) {
        top = v
        best = room
      }
    }
    if (!best) return
    this.way = []
    for (let entry = reached.get(best.id); entry.by; entry = reached.get(entry.by.id)) {
      this.way.unshift({ door: entry.door, from: entry.by, to: entry.room })
    }
    this.goal = best
  }

  // Steps through a room round whatever stands in it: from where he is to a point, over a grid of 20 cm. Returns the
  // corners, or null
  route(loaded, to) {
    const pos = this.game.player.pos
    const [width, , farZ] = loaded.size
    const origin = loaded.origin
    const columns = Math.ceil(width / STEP)
    const rows = Math.ceil(farZ / STEP)
    const colliders = loaded.colliders
    const no = new Uint8Array(columns * rows)
    if (columns * rows > 90000) return null
    for (let i = 0; i < colliders.length; i += 6) {
      if (colliders[i + 4] < .42 || colliders[i + 1] > 1.75) continue
      for (let z = Math.max(0, Math.floor((colliders[i + 2] - RAD) / STEP));
        z < Math.min(rows, (colliders[i + 5] + RAD) / STEP); z++)
      {
        for (let x = Math.max(0, Math.floor((colliders[i] - RAD) / STEP));
          x < Math.min(columns, (colliders[i + 3] + RAD) / STEP); x++)
        {
          const atX = (x + .5) * STEP
          const atZ = (z + .5) * STEP
          const dx = Math.max(colliders[i] - atX, 0, atX - colliders[i + 3])
          const dz = Math.max(colliders[i + 2] - atZ, 0, atZ - colliders[i + 5])
          if (dx * dx + dz * dz < RAD * RAD) no[z * columns + x] = 1
        }
      }
    }
    const free = pos => {
      const x0 = Math.floor((pos[0] - origin[0]) / STEP)
      const z0 = Math.floor((pos[2] - origin[2]) / STEP)
      let best = -1
      let length = 40
      for (let step = -5; step <= 5; step++) {
        for (let index = -5; index <= 5; index++) {
          const x = x0 + step
          const z = z0 + index
          const distance = step * step + index * index
          if (distance < length && x >= 0 && z >= 0 && x < columns && z < rows && !no[z * columns + x]) {
            length = distance
            best = z * columns + x
          }
        }
      }
      return best
    }
    const start = free(pos)
    const goal = free(to)
    if (start < 0 || goal < 0) return null
    const by = new Int32Array(columns * rows).fill(-1)
    const queue = [goal]
    by[goal] = goal
    for (let index = 0; index < queue.length && by[start] < 0; index++) {
      const i = queue[index]
      const x = i % columns
      const z = (i / columns) | 0
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const column = x + u
        const row = z + v
        const j = row * columns + column
        if (column < 0 || row < 0 || column >= columns || row >= rows || no[j] || by[j] >= 0 ||
          u && v && (no[z * columns + column] || no[row * columns + x]))
        {
          continue
        }
        by[j] = i
        queue.push(j)
      }
    }
    if (by[start] < 0) return null
    const path = []
    for (let i = start; i !== goal; i = by[i]) path.push(i)
    path.push(goal)
    // only the corners that are needed
    const see = (i, j) => {
      const x = i % columns
      const z = (i / columns) | 0
      const u = j % columns - x
      const v = ((j / columns) | 0) - z
      const layers = Math.ceil(Math.hypot(u, v) * 2) || 1
      for (let step = 0; step <= layers; step++) {
        if (no[Math.round(z + v * step / layers) * columns + Math.round(x + u * step / layers)]) return false
      }
      return true
    }
    const out = []
    let reach = 0
    while (reach < path.length - 1) {
      let j = Math.min(path.length - 1, reach + 90)
      while (j > reach + 1 && !see(path[reach], path[j])) j--
      reach = j
      out.push([origin[0] + (path[reach] % columns + .5) * STEP, 0,
        origin[2] + (((path[reach] / columns) | 0) + .5) * STEP])
    }
    return out
  }

  door(way, room) { // the middle of a doorway, half a metre inside the room, and half a metre beyond it
    const from = way.from
    const beyond = way.to
    const middle = [(from[0] + beyond[0] + 1) * CELL / 2, 0, (from[2] + beyond[2] + 1) * CELL / 2]
    const step = roomAt(...from)?.id === room.id ? 1 : -1
    const u = [Math.sign(beyond[0] - from[0]) * step, 0, Math.sign(beyond[2] - from[2]) * step]
    return [-.75, .75].map(distance => middle.map((v, i) => v + u[i] * distance))
  }

  spotIn(loaded) { // where the room is seen best from: well inside the door, towards the free side
    const [width, , farZ] = loaded.size
    const origin = loaded.origin
    const pos = this.game.player.pos
    const middle = [origin[0] + width / 2, 0, origin[2] + farZ / 2]
    const distance = Math.hypot(middle[0] - pos[0], middle[2] - pos[2]) || 1
    const share = Math.min(1, Math.max(2.2 / distance, .45))
    return [pos[0] + (middle[0] - pos[0]) * share, 0, pos[2] + (middle[2] - pos[2]) * share]
  }

  step(dt) { // what the player would do with his hands: { x, y, run }, and where he looks
    const game = this.game
    const player = game.player
    const world = game.world
    const here = world.current
    const room = here && world.rooms.get(here.id)
    const none = { x: 0, y: 0 }
    if (!room) return none
    // the flashlight when the picture itself is dark, and off again some way into the next room
    {
      const brightness = game.renderer.brightness ?? .03
      this.dim = brightness < .008
        ? (this.dim || 0) + dt
        : brightness > .075
        ? 0
        : Math.max(0, Math.min(this.dim || 0, 3) - (this.lit === here.id ? 0 : dt * .4))
      if (!game.lampOn && this.dim > 1.2) {
        game.lampOn = true
        this.lit = here.id
        this.dim = 3
      } else if (game.lampOn && this.dim <= 0) game.lampOn = false
    }
    if (here.id !== this.last) {
      this.last = here.id
      this.seen.set(here.id, 1)
      if (this.seen.size > 14) this.seen.delete(this.seen.keys().next().value)
    }
    player.pitch +=
      (-.05 + .05 * Math.sin(game.elapsed * .29) + (this.rest > 0 && here.height > 1 ? .16 : 0) - player.pitch) *
      Math.min(1, dt * .8)
    const look = (yaw, fast) => {
      const turned = turn(player.yaw, yaw)
      this.spin = (this.spin || 0) +
        (Math.max(-fast, Math.min(fast, turned * 1.7)) - (this.spin || 0)) * Math.min(1, dt * 3)
      player.yaw += this.spin * dt
    }
    if (this.rest > 0) {
      this.rest -= dt
      look(this.want + .55 * Math.sin(game.elapsed * .33), .45)
      return none
    }
    if (!this.path.length) { // where to
      const step = this.way[0]
      if (step && step.to.id === here.id) {
        this.way.shift()
        return none
      }
      if (step && step.from.id !== here.id) {
        this.way = []
        return none
      }
      if (!step) {
        if (this.goal && this.goal.id === here.id && !this.looked) {
          this.looked = 1
          const path = this.route(room, this.spotIn(room))
          if (path) {
            this.path = path
            this.after = 1
            return none
          }
        }
        this.looked = 0
        this.goal = null
        this.choose()
        if (!this.way.length) {
          this.rest = 6
          this.want = player.yaw + 1.5
        }
        return none
      }
      const [inside, beyond] = this.door(step.door, here)
      const path = this.route(room, inside)
      if (!path) {
        this.seen.set(this.goal?.id, 1)
        this.way = []
        this.goal = null
        if (++this.stuck > 6) this.back()
        return none
      }
      this.path = [...path, inside, beyond]
      this.gate = step.door.key
    }
    if (this.gate) {
      const door = world.doors.get(this.gate)
      if (door?.leaf && door.target < .5 &&
        Math.hypot(door.pos[0] - player.pos[0], door.pos[2] - player.pos[2]) < 2.6)
      {
        ;(this.opened ||= new Set()).add(door.key)
        if (!world.toggle(door)) {
          this.path = []
          this.way = []
          this.seen.set(this.goal?.id, 1)
          this.goal = this.gate = null
          return none
        }
      }
    }
    const point = this.path[0]
    const x = point[0] - player.pos[0]
    const z = point[2] - player.pos[2]
    const distance = Math.hypot(x, z)
    if (distance < .22) {
      this.path.shift()
      if (!this.path.length) {
        this.gate = null
        if (this.after) {
          this.after = 0
          this.rest = 6 + luck.random() * 3
          const [width, , farZ] = room.size
          const angle = Math.atan2(player.pos[0] - room.origin[0] - width / 2,
            player.pos[2] - room.origin[2] - farZ / 2)
          this.want =
            Math.hypot(player.pos[0] - room.origin[0] - width / 2, player.pos[2] - room.origin[2] - farZ / 2) > 1.2
              ? angle
              : player.yaw
        }
      }
      return none
    }
    {
      this.time = (this.time || 0) + dt
      if (this.time > 2.5) {
        const mark = this.mark
        this.time = 0
        this.mark = [...player.pos]
        if (mark && Math.hypot(mark[0] - player.pos[0], mark[2] - player.pos[2]) < .15) {
          this.path = []
          this.way = []
          this.seen.set(this.goal?.id, 1)
          this.goal = this.gate = null
          if (++this.stuck > 6) this.back()
          return none
        }
        this.stuck = Math.max(0, this.stuck - .3)
      }
    }
    // he looks a little ahead of his feet
    let lastX = x
    let lastZ = z
    let left = 2.2
    for (let i = 0, pos = player.pos; i < this.path.length; i++) {
      const row = this.path[i]
      const distance = Math.hypot(row[0] - pos[0], row[2] - pos[2])
      if (distance >= left) {
        lastX = pos[0] + (row[0] - pos[0]) * left / distance - player.pos[0]
        lastZ = pos[2] + (row[2] - pos[2]) * left / distance - player.pos[2]
        break
      }
      left -= distance
      lastX = row[0] - player.pos[0]
      lastZ = row[2] - player.pos[2]
      pos = row
    }
    const yaw = Math.hypot(lastX, lastZ) > .5 ? Math.atan2(-lastX, -lastZ) : player.yaw
    look(yaw + .1 * Math.sin(game.elapsed * .47), 1.3)
    const slow = .62 * Math.max(.3, Math.cos(Math.min(1.4, Math.abs(turn(player.yaw, yaw)))))
    const cosine = Math.cos(player.yaw)
    const sine = Math.sin(player.yaw)
    const u = x / distance * slow
    const v = z / distance * slow
    return { x: cosine * u - sine * v, y: -sine * u - cosine * v }
  }

  // lost his way: in the dark back to where he began
  back() {
    const player = this.game.player
    this.stuck = 0
    player.pos = [...this.home.pos]
    player.velocity = [0, 0, 0]
    this.game.world.current = this.home.room
    this.game.fade = 1
    this.way = []
    this.path = []
    this.goal = null
    this.rest = 1
  }
}
