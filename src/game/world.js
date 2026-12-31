// Streams rooms around the player, owns doors, colliders and visibility. There are no levels and no loading screens.
import { Group, Mesh } from '../lib/things.js'
import { cull, through, trim, herds } from './sight.js'
import { Mat4 } from '../lib/maths.js'
import { Geo, MATERIAL, boxesOf, FINE } from '../ship/geo.js'
import { Dice } from '../lib/chance.js'
import { toGeometry } from '../render/shape.js'
import { plain, PLAN as SHIP, mend, relit } from '../ship/sections.js'
import { SEED, OPT, DECK, CELL, VOX, SECTION_SIZE } from '../ship/core.js'
import { roomById, doorsOf, panesOf, roomAt } from '../ship/layout.js'
import { depth, surfAt, level, joined, pour, mix, float, settled } from './levels.js'
import { buildRoom } from '../ship/rooms.js'
import { bounds, collidersNear, solid, ray } from './solids.js'
import { doorMesh, addDoor, walls, signature, place, spin, leafBox, stamp, locked, toggle } from './doorways.js'
import { glassMat } from '../render/glass.js'
import { doorGeo } from '../ship/doors.js'
import { well } from './surroundings.js'
import { collectLamps, beyond } from './lighting.js'

export class World {
  constructor(renderer, save) {
    this.again = new Set()
    // waterLevels: water on its way to a new level
    this.renderer = renderer
    this.save = save
    this.rooms = new Map()
    this.beside = [new Map(), new Map()]
    this.close = []
    this.pending = new Map()
    this.doors = new Map()
    this.current = null
    this.visible = new Set()
    this.tick = 0
    this.queue = []
    this.finished = []
    this.levels = new Map()
    this.hold = null
    // work spread over frames: door meshes to build, rooms not yet on the graphics chip
    this.group = new Group()
    renderer.scene.add(this.group)
    renderer.preDraw = () => {
      cull(this, renderer.camera, true)
      this.herds()
    }
    renderer.preLamp = cam => {
      const elements = new Mat4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
      const lampViews = this.beam !== false && this.current ? this.through(cam, this.lampSeen ||= new Map()) : null
      for (const room of this.rooms.values()) {
        if (room.mesh.visible && room.mesh.runs) {
          const view = lampViews ? lampViews.get(room.id) : [-1, -1, 1, 1]
          if (view) {
            this.trim(room.mesh, view, elements, 'lit')
          } else {
            ;(room.mesh.lit ||= []).length = 0
          }
        }
      }
    }
    this.listeners = []
    this.todo = []
    this.cold = []
    {
      const shape = new Geo(new Dice(1))
      shape.solid = false
      shape.dirt = 0
      shape.set(MATERIAL.RUBBER, [.05, .05, .05], { rust: 0, grow: 0 }).box(0, 0, 0, 1, 1, .02, 0)
      const geo = toGeometry(shape.finish())
      this.boards = Array.from({ length: 8 }, () => {
        const mesh = new Mesh(geo, renderer.surface)
        mesh.visible = false
        this.group.add(mesh)
        return mesh
      })
    }
    const plan = plain(SHIP)
    try {
      this.workers = Array.from({
        length: Math.min(renderer.tier.low ? 2 : 3, Math.max(1, (navigator.hardwareConcurrency || 4) - 2))
      }, () => {
        const worker = new Worker(new URL('../ship/worker.js', import.meta.url), { type: 'module' })
        worker.postMessage({ seed: SEED, opt: { ...OPT }, bay: save.start, ship: plan,
          mended: Object.keys(save.mended) })
        worker.onmessage = ({ data }) => {
          if (data.fence) return this.onFence?.(data.fence)
          if (data.sheet) return this.onSheet?.(data)
          if (data.door) {
            const door = this.doors.get(data.door)
            if (door && !door.mesh) {
              door.geo = data
              if (!this.todo.includes(door)) this.todo.push(door)
            }
            return
          }
          worker.busy = false
          this.receive(data)
        }
        worker.onerror = event => {
          console.warn('worker failed, generating inline', event.message)
          this.workers = null
          this.pending.clear()
          for (const door of this.doors.values()) {
            if (door.leaf && !door.mesh && !this.todo.includes(door)) this.todo.push(door)
          }
        }
        return worker
      })
    } catch (error) {
      this.workers = null
    }
    mend(Object.keys(save.mended)) // after the workers got the plan as it was
  }

  // a poster to be worn down
  sheet(sheet) {
    if (this.workers) {
      this.workers.at(-1).postMessage({ sheet })
    } else {
      import('../ship/pictures.js').then(pictures => pictures.makeSheet(sheet)).then(door => this.onSheet?.(door), () =>
        this.onSheet?.({ sheet: sheet.tag, failed: 1 }))
    }
  }

  // x: the fish tank in there is broken
  live(id) {
    const v = this.lights(id)
    return this.save.glass?.['x:' + id] ? 'x:' + v : v
  }

  lights(id) { // true: lit again. A string: his own cabin, and how much has come together there
    const save = this.save
    if (save.home?.id === id) {
      const levels = new Map()
      for (const note of save.notes) {
        if (note.life >= 0) levels.set(note.life, (levels.get(note.life) || 0) + 1)
      }
      return ['home', save.tapes?.length || 0, [...levels.values()].filter(value => value === 5).length,
        Math.min(12, save.notes.filter(note => !(note.life >= 0)).length), Math.min(9, save.home.nights)].join(':')
    }
    return relit(roomById(id))
  }

  homely() {
    const id = this.save.home?.id
    const room = id && this.rooms.get(id)
    if (room && room.live !== this.live(id)) room.stale = true
  }

  powered(id) {
    return roomById(id)?.power === 'on'
  }

  // parts of the grid that work again. What looks different now is rebuilt one by one and swapped in place
  mend(ids) {
    for (const worker of this.workers || []) worker.postMessage({ mend: ids })
    const mended = mend(ids)
    for (const id of mended) {
      const room = this.rooms.get(id)
      if (room) {
        room.stale = true
      } else if (this.pending.has(id)) this.again.add(id)
    }
    return mended.map(roomById)
  }
  depth(sec) {
    return depth(this, sec)
  }
  surfAt(pos) {
    return surfAt(this, pos)
  }
  level(loaded) {
    return level(this, loaded)
  }
  joined() {
    return joined(this)
  }
  pour(secs, to) {
    return pour(this, secs, to)
  }
  mix(sec) {
    return mix(this, sec)
  }
  float(loaded) {
    return float(this, loaded)
  }

  receive(loaded) {
    this.pending.delete(loaded.id)
    this.finished.push(loaded)
  }

  request(id) {
    if (this.rooms.has(id) && !this.rooms.get(id).stale || this.pending.has(id)) return
    if (!this.workers) {
      if (this.inline) return
      this.inline = true
      const room = buildRoom(roomById(id), this.renderer.tier.density, this.live(id), this.renderer.tier.low)
      this.receive(room)
      return
    }
    const worker = this.workers.find(worker => !worker.busy)
    if (!worker) return
    worker.busy = true
    this.pending.set(id, 1)
    worker.postMessage([id, this.renderer.tier.density, this.live(id), this.renderer.tier.low])
  }

  // At most one heavy thing per frame. Every room is sent to the graphics chip before it can be seen.
  work() {
    // a room on its way to the graphics chip, a piece in every picture
    const here = this.current && this.rooms.has(this.current.id)
    const send = this.renderer.send
    if (this.going) {
      const going = this.going
      if (this.rooms.get(going.id) !== going || going.mesh.shown) {
        this.going = null
      } else if (send.go(here ? undefined : Infinity)) {
        this.going = null
        return
      }
    }
    this.step = (this.step || 0) + 1
    for (let i = here ? 1 : 4; i--;) {
      if (this.finished.length && (!this.todo.length || this.step & 1 || !here)) {
        let pick = 0
        let bounds = 99
        this.finished.forEach((loaded, index) => {
          const width = this.want?.get(loaded.id) ?? 50
          if (width < bounds) {
            bounds = width
            pick = index
          }
        })
        const loaded = this.finished.splice(pick, 1)[0]
        if (!this.want || this.want.has(loaded.id) || this.rooms.has(loaded.id)) this.install(loaded)
      } else if (this.todo.length) {
        let pick = 0
        let bounds = 1e9
        this.todo.forEach((job, index) => {
          const distance = Math.hypot(job.pos[0] - this.at[0], (job.pos[1] - this.at[1]) * 3, job.pos[2] - this.at[2])
          if (distance < bounds) {
            bounds = distance
            pick = index
          }
        })
        const job = this.todo.splice(pick, 1)[0]
        if (this.doors.get(job.key) === job) doorMesh(this, job)
      } else {
        while (this.cold.length && !this.going) {
          const going = this.cold.shift()
          if (this.rooms.get(going.id) !== going || going.mesh.shown) continue
          send.begin(going.mesh.geometry)
          if (send.on && here) {
            this.going = going
          } else {
            send.go(Infinity)
          }
          break
        }
        break
      }
    }
  }

  // What a room needs but not at once: one thing in every picture, so that nothing holds up the picture in which the
  // room arrives. Straight away while nothing is loaded around him
  soon(loaded, draw) {
    ;(this.later ||= []).push([loaded, draw])
  }

  chore() {
    const later = this.later
    if (!later?.length) return
    const all = !(this.current && this.rooms.has(this.current.id))
    do {
      const [loaded, draw] = later.shift()
      if (this.rooms.get(loaded.id) !== loaded) continue
      draw()
      if (!all) return
    } while (later.length)
  }

  install(loaded) {
    const old = this.rooms.get(loaded.id)
    if (old) {
      if (!old.stale || (loaded.live || false) !== this.live(loaded.id)) return
      this.remove(loaded.id)
    }
    if (this.again.delete(loaded.id)) loaded.stale = true // the power came back while it was being built
    const room = roomById(loaded.id)
    const innerOrigin = this.renderer.origin
    const mesh = new Mesh(toGeometry(loaded.geo), this.renderer.surface)
    if (room.type === 'tram') {
      mesh.rest = [700, 100, 0]
    } else if (room.type === 'lift') {
      mesh.rest = [loaded.origin[0], 100, loaded.origin[2]]
    } else {
      mesh.fixed = true
    }
    mesh.boxes = loaded.geo.boxes || boxesOf(loaded.geo)
    mesh.fine = loaded.geo.fine || boxesOf(loaded.geo, FINE)
    loaded.tris = loaded.geo.idx.length / 3
    loaded.geo = null
    mesh.position.set(loaded.origin[0] - innerOrigin[0], loaded.origin[1] - innerOrigin[1],
      loaded.origin[2] - innerOrigin[2])
    mesh.visible = false
    this.group.add(mesh)
    mesh.shown = false
    this.cold.push(loaded)
    const [width, , depth] = loaded.size
    const origin = loaded.origin
    const pad = .5
    loaded.room = room
    loaded.mesh = mesh
    loaded.min = [origin[0] - pad, origin[1] - (room.down ? DECK : .4), origin[2] - pad]
    loaded.max = [origin[0] + width + pad, origin[1] + room.height * DECK, origin[2] + depth + pad]
    loaded.lampsW = loaded.lamps.map(lamp => ({ pos: [lamp[0] + origin[0], lamp[1] + origin[1], lamp[2] + origin[2]],
      color: [lamp[3], lamp[4], lamp[5]], burns: lamp[6], reach: lamp[7], min: loaded.min, max: loaded.max,
      brightness: 0, ...lamp[8] && { strip: 1 } })
    )
    const inScene = pos => [pos[0] + origin[0], pos[1] + origin[1], pos[2] + origin[2]]
    for (const use of loaded.uses) {
      use.worldPos = inScene(use.pos)
      use.room = loaded
    }
    for (const item of loaded.items) {
      item.worldPos = inScene(item.pos)
      item.room = loaded
      item.key = loaded.id + ':' + item.number
    }
    loaded.holesW = loaded.holes.map(inScene)
    for (const turn of loaded.turns) {
      turn.mesh = new Mesh(toGeometry(turn.geo),
        turn.look === 'glass' ? glassMat(this.renderer) : this.renderer.surface)
      if (turn.look === 'glass') {
        turn.mesh.shadowless = true
        turn.mesh.renderOrder = 6
        const u = turn.mesh.geometry.attributes.uv.array
        for (let i = 0; i < u.length; i += 2) u[i] *= .66 /* from 2 up it would mean dirt */
      }
      turn.geo = null
      turn.mesh.position.set(loaded.origin[0] + turn.pos[0] - innerOrigin[0], loaded.origin[1] + turn.pos[1],
        loaded.origin[2] + turn.pos[2] - innerOrigin[2])
      turn.mesh.visible = false
      this.group.add(turn.mesh)
    }
    if (loaded.wet) {
      loaded.water = new Mesh(toGeometry(loaded.skin), this.renderer.surface)
      loaded.water.fixed = true
      loaded.skin = null
      this.group.add(loaded.water)
      this.float(loaded)
    }
    this.rooms.set(loaded.id, loaded)
    this.renderer.light.writeRoom(loaded, !this.visible.size || this.visible.has(loaded.id))
    for (const spec of [...doorsOf(room), ...panesOf(room)]) addDoor(this, spec)
    walls(this, loaded)
    for (const listener of this.listeners) listener('load', loaded)
  }

  remove(id) {
    const room = this.rooms.get(id)
    if (!room) return
    for (const listener of this.listeners) listener('unload', room)
    this.group.remove(room.mesh)
    room.mesh.geometry.dispose()
    this.renderer.send.drop(room.mesh.geometry)
    for (const turn of room.turns) {
      this.group.remove(turn.mesh)
      turn.mesh.geometry.dispose()
    }
    if (room.water) {
      this.group.remove(room.water)
      room.water.geometry.dispose()
    }
    this.rooms.delete(id)
    for (const pick of [...doorsOf(room.room), ...panesOf(room.room)]) {
      const door = this.doors.get(pick.key)
      if (door && !this.rooms.has(door.roomA?.id) && !this.rooms.has(door.roomB?.id)) {
        if (door.mesh) {
          this.group.remove(door.mesh)
          door.mesh.geometry.dispose()
        }
        this.doors.delete(pick.key)
      }
    }
  }

  lamps(door) {
    const now = signature(this, door)
    if (now === door.signature || !door.mesh) return
    door.signature = now
    door.mesh.geometry.dispose()
    door.mesh.geometry = toGeometry(doorGeo(door, this.renderer.tier.low))
  }
  place(door) {
    return place(this, door)
  }
  spin(door, dt, pos) {
    return spin(this, door, dt, pos)
  }
  leafBox(door) {
    return leafBox(this, door)
  }
  stamp(door) {
    return stamp(this, door)
  }
  locked(door) {
    return locked(this, door)
  }
  toggle(door) {
    return toggle(this, door)
  }

  roomAtPos(x, y, z) {
    return roomAt(Math.floor(x / CELL), Math.floor((y + .3) / DECK), Math.floor(z / CELL))
  }

  // neighbouring rooms: [door|null, room]. see: windows count too. Never changes, so it is worked out once per room
  // (asked for hundreds of times per picture). Not to be changed by whoever asks
  others(room, see) {
    const known = this.beside[see ? 1 : 0]
    let list = known.get(room)
    if (!list) {
      if (known.size > 400) known.clear()
      known.set(room, list = this.meet(room, see))
    }
    return list
  }

  meet(nearRoom, see) {
    const out = []
    for (const pick of see ? [...doorsOf(nearRoom), ...panesOf(nearRoom)] : doorsOf(nearRoom)) {
      const roomFrom = roomAt(...pick.from)
      const roomTo = roomAt(...pick.to)
      const room = roomFrom?.id === nearRoom.id ? roomTo : roomFrom
      if (room) out.push([pick.key, room])
    }
    if (well(nearRoom)) {
      if (nearRoom.up) out.push([null, roomAt(nearRoom.cx, nearRoom.cy + 1, nearRoom.cz)])
      if (nearRoom.down) out.push([null, roomAt(nearRoom.cx, nearRoom.cy - 1, nearRoom.cz)])
    }
    return out
  }

  update(pos, dt, cam) { // pos absolute feet position
    const renderer = this.renderer
    const room = this.roomAtPos(pos[0], pos[1], pos[2]) || this.current
    if (room) this.current = room
    if (renderer.origin[0] === undefined || Math.abs(pos[0] - renderer.origin[0]) > 300 ||
      Math.abs(pos[2] - renderer.origin[2]) > 300)
    {
      this.reorigin(pos)
    }
    this.inline = false
    this.at = pos
    this.work()
    this.chore()
    const fresh = renderer.light.recenter(pos[0], pos[1] + 1, pos[2], this.rooms.values())
    if (fresh) {
      for (const door of this.doors.values()) {
        if (door.leaf &&
          fresh.some(bounds =>
            [0, 1, 2].every(half =>
              door.pos[half] > bounds[half] * VOX - 3 && door.pos[half] < bounds[half + 3] * VOX + 3
            )
          ))
        {
          this.stamp(door)
        }
      }
    }
    for (const door of this.doors.values()) {
      if (door.kind === 'fan') this.spin(door, dt, pos)
    }
    for (const door of this.doors.values()) {
      if (door.leaf && door.opening !== door.target) {
        const size = door.kind === 'fan' ? .33 : door.lock ? .4 : door.kind === 'gate' ? .55 : .9
        door.opening += Math.sign(door.target - door.opening) *
          Math.min(Math.abs(door.target - door.opening), dt * size)
        this.place(door)
        if (door.opening === door.target) {
          this.stamp(door)
        } else if (Math.abs(door.opening - .5) < .03) this.stamp(door)
      }
    }
    if (this.tick++ % 6 === 0 && this.current) { // breadth-first by walking distance
      const tier = this.renderer.tier
      const want = new Map([[this.current.id, 0]])
      const queue = [[this.current, 0, 0]]
      while (queue.length) {
        const [nearRoom, dep, dist] = queue.shift()
        const deep = dep >= tier.deep
        if (dep >= 7 || deep && nearRoom.type !== 'corridor') continue
        for (const [key, room] of this.others(nearRoom, 1)) {
          if (!room || want.has(room.id) || deep && room.type !== 'corridor')
            continue /* corridors run on far ahead, the rooms beside them do not */
          const cx = Math.max(room.cx * CELL - pos[0], 0, pos[0] - (room.cx + room.width) * CELL)
          const cz = Math.max(room.cz * CELL - pos[2], 0, pos[2] - (room.cz + room.depth) * CELL)
          const distance = Math.hypot(cx, cz, (room.cy - nearRoom.cy) * 3)
          const corr = room.type === 'corridor' || room.type === 'duct'
          if (distance > (dep < 1 ? 60 : corr ? tier.hall : (dep < 2 ? 22 : 13) * tier.side)) continue
          want.set(room.id, dep + 1)
          queue.push([room, dep + 1, distance])
        }
      }
      // the wells above and below, small as they are
      if (well(this.current)) {
        for (const side of [1, -1]) {
          for (let i = 1, current = this.current; i < 5 && current; i++) {
            current = this.others(current).find(([pick, room]) =>
              !pick && well(room) && Math.sign(room.cy - current.cy) === side
            )?.[1]
            if (current && !want.has(current.id)) want.set(current.id, 3)
          }
        }
      }
      if (this.hold) want.set(this.hold, 1)
      this.want = want
      for (const id of want.keys()) this.request(id)
      for (const room of this.rooms.values()) {
        if (!want.has(room.id)) {
          room.idle = (room.idle || 0) + 1
          if (room.idle > 60 || this.rooms.size > tier.rooms) this.remove(room.id)
        } else {
          room.idle = 0
        }
      }
    }
    if (this.levels.size) {
      for (const [sec, v] of this.levels) {
        const time = settled(this, sec)
        const count = v + Math.sign(time - v) * Math.min(Math.abs(time - v), dt * .035)
        count === time ? this.levels.delete(sec) : this.levels.set(sec, count)
      }
      for (const room of this.rooms.values()) {
        if (room.water) this.float(room)
      }
      for (const door of this.doors.values()) {
        if (door.lock) this.lamps(door)
      }
    }
    cull(this, cam)
    collectLamps(this, pos)
  }

  reorigin(pos) {
    const renderer = this.renderer
    const origin = [Math.round(pos[0] / SECTION_SIZE) * SECTION_SIZE, 0,
      Math.round(pos[2] / SECTION_SIZE) * SECTION_SIZE]
    const loaded = [origin[0] - renderer.origin[0], 0, origin[2] - renderer.origin[2]]
    renderer.origin = origin
    for (const room of this.rooms.values()) {
      room.mesh.position.set(room.origin[0] - origin[0], room.origin[1], room.origin[2] - origin[2])
      for (const turn of room.turns) {
        turn.mesh.position.set(room.origin[0] + turn.pos[0] - origin[0], room.origin[1] + turn.pos[1],
          room.origin[2] + turn.pos[2] - origin[2])
      }
      if (room.water) this.float(room)
    }
    for (const door of this.doors.values()) {
      if (door.mesh) this.place(door)
    }
    for (const listener of this.listeners) listener('origin', loaded)
  }
  through(cam, seen, stop, near) {
    return through(this, cam, seen, stop, near)
  }
  trim(mesh, rect, v, key) {
    return trim(this, mesh, rect, v, key)
  }
  beyond(points) {
    return beyond(this, points)
  }
  herds() {
    return herds(this)
  }
  collidersNear(pos, nextRoom, out) {
    return collidersNear(this, pos, nextRoom, out)
  }
  bounds(loaded) {
    return bounds(this, loaded)
  }
  solid(pos, radius, bottom, top, out, room) {
    return solid(this, pos, radius, bottom, top, out, room)
  }
  ray(from, dir, far) {
    return ray(this, from, dir, far)
  }
}
