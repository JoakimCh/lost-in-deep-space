// Streams rooms around the player, owns doors, colliders and visibility. There are no levels and no loading screens.
import { glassMat } from '../render/glass.js'
import { toGeometry } from '../render/shape.js'
import { Mat4 } from '../lib/maths.js'
import { Mesh, Group } from '../lib/things.js'
import { needle } from '../ship/cab.js'
import { SEED, OPT, CELL, DECK, SECTION_SIZE, VOX, flick, FLAME, secX, secZ } from '../ship/core.js'
import { Geo, MATERIAL, boxesOf, FINE } from '../ship/geo.js'
import { roomAt, roomById, doorsOf, layout, panesOf } from '../ship/layout.js'
import { holeSize, buildRoom } from '../ship/rooms.js'
import { FAN } from '../ship/tunnels.js'
import { doorGeo } from '../ship/doors.js'
import { PLAN as SHIP, plain, mend, relit, basinParts } from '../ship/sections.js'
import { levelAt } from '../ship/plan.js'
import { Dice, numberOf, luckOf } from '../lib/chance.js'
import { inView } from './inview.js'

const luck = luckOf('world')

const well = room => room.type === 'ladder' || room.type === 'stairs' // goes on through the decks
export const secOf = id => id.split(',').slice(0, 3).join()
const SPREAD = 4.5 // metres along a room over which a lamp's light fades to a third
// seconds a small light takes to fade in or out, how long a light keeps its place after its shine has left the picture,
// and how far a light may reach and still count as one: ceiling lamps reach 8 m and more
const GLOW = .9
const HOLD = 4
const SOFT = 7.5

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
      this.cull(renderer.camera, true)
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

  settled(sec) {
    return this.save.tide[sec] ?? levelAt(...sec.split(',').map(Number))
  }
  depth(sec) {
    return this.levels.get(sec) ?? this.settled(sec)
  }

  surfAt(pos) { // height of the water's surface over or under this place, if there is water
    const room = this.rooms.get(this.roomAtPos(...pos)?.id)
    if (!room) return
    const pool = room.pool
    const x = pos[0] - room.origin[0]
    const z = pos[2] - room.origin[2]
    if (pool && x > pool.from[0] && x < pool.to[0] && z > pool.from[1] && z < pool.to[1]) return room.origin[1] + pool.y
    if (room.wet && this.level(room) > .02) return room.origin[1] + this.level(room)
  }

  level(loaded) {
    return loaded?.wet ? this.depth(secOf(loaded.id)) : 0
  }
  joined() {
    return basinParts()
  } // all the water below is one body

  // the new level holds at once, the surface follows
  pour(secs, to) {
    for (const sec of secs) {
      if (!this.levels.has(sec)) this.levels.set(sec, this.depth(sec))
      this.save.tide[sec] = to
    }
  }

  mix(sec) {
    const section = this.joined(sec)
    const mean = section.reduce((sum, sec) => sum + this.settled(sec), 0) / section.length
    const distance = section.reduce((sum, sec) => Math.max(sum, Math.abs(this.settled(sec) - mean)), 0)
    if (distance > .01) this.pour(section, mean)
    return distance
  }

  float(loaded) {
    const length = this.level(loaded)
    const origin = this.renderer.origin
    const waterOn = length > .012
    if (loaded.waterOn !== waterOn) {
      loaded.waterOn = waterOn
      loaded.water.geometry.setDrawRange(waterOn ? 0 : 6, Infinity)
    }
    loaded.water.position.set(loaded.origin[0] - origin[0], loaded.origin[1] + Math.max(.012, length),
      loaded.origin[2] - origin[2])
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
        if (this.doors.get(job.key) === job) this.doorMesh(job)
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
    for (const spec of [...doorsOf(room), ...panesOf(room)]) this.addDoor(spec)
    this.walls(loaded)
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

  // where the walls of a room stand and the openings in them, so that its lamps do not shine on the edges of the room
  // next door (shade.js). A side open to space has no wall
  walls(loaded) {
    const room = loaded.room
    const origin = loaded.origin
    const min = [origin[0], origin[1], origin[2]]
    const max = [origin[0] + loaded.size[0], origin[1], origin[2] + loaded.size[2]]
    if (room.open === 'z0') min[2] -= 99
    if (room.open === 'z1') max[2] += 99
    loaded.min.walls = { min, max,
      holes: [...doorsOf(room), ...panesOf(room)].map(pick => this.doors.get(pick.key)).filter(Boolean).map(door => {
        const reach = door.width / 2 + .25
        const x = door.axis === 'x'
        return [door.pos[0] - (x ? 1.2 : reach), door.pos[1] - .6, door.pos[2] - (x ? reach : 1.2),
          door.pos[0] + (x ? 1.2 : reach), door.pos[1] + door.height + (door.kind === 'pane' ? 1.5 : .35),
          door.pos[2] + (x ? reach : 1.2)]
      }) }
  }

  addDoor(spec) {
    if (this.doors.has(spec.key)) {
      this.stamp(this.doors.get(spec.key))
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
      const door = this.save.doors[spec.key]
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
        nextDoor.signature = this.signature(nextDoor)
      }
      if (this.workers) {
        this.workers[0].postMessage({ key: nextDoor.key, kind: nextDoor.kind, tram: nextDoor.tram, lock: nextDoor.lock,
          seed: number, width, height, from: spec.from, to: spec.to, signature: nextDoor.signature,
          low: this.renderer.tier.low })
      } else {
        this.todo.push(nextDoor)
      }
    }
    this.doors.set(spec.key, nextDoor)
    this.stamp(nextDoor)
  }

  doorMesh(door) {
    door.mesh = new Mesh(
      toGeometry(door.geo && door.geo.signature === door.signature ? door.geo : doorGeo(door, this.renderer.tier.low)),
      this.renderer.surface
    )
    door.mesh.rest = door.tram ? [710, 100, 4] : [...door.pos]
    door.geo = null
    if (door.axis === 'x') door.mesh.rotation.y = Math.PI / 2
    this.group.add(door.mesh)
    this.place(door)
  }

  signature(door) {
    return door.sides.map(side => this.depth(side) > .03 ? 1 : 0).join('')
  }

  lamps(door) {
    const signature = this.signature(door)
    if (signature === door.signature || !door.mesh) return
    door.signature = signature
    door.mesh.geometry.dispose()
    door.mesh.geometry = toGeometry(doorGeo(door, this.renderer.tier.low))
  }

  // stopped, and then swung aside on its hinge
  place(door) {
    if (!door.mesh) return
    const origin = this.renderer.origin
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
  spin(door, dt, pos) {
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
    this.place(door)
  }

  box(door) {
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

  stamp(door) {
    if (!door.leaf || door.kind === 'fan') return
    const half = door.width / 2
    const box = door.axis === 'x'
      ? [door.pos[0] - .06, door.pos[1] + .25, door.pos[2] - half, door.pos[0] + .06, door.pos[1] + door.height,
        door.pos[2] + half]
      : [door.pos[0] - half, door.pos[1] + .25, door.pos[2] - .06, door.pos[0] + half, door.pos[1] + door.height,
        door.pos[2] + .06]
    this.renderer.light.door(box, false)
    if (door.opening < .95) {
      const bounds = this.box(door)
      bounds[1] += .25
      this.renderer.light.door(bounds, true)
    }
    if (this.visible.has(door.roomA?.id) || this.visible.has(door.roomB?.id)) {
      this.renderer.light.warm = Math.max(this.renderer.light.warm, 5)
    }
  }

  locked(door) {
    return door.kind === 'dead' && this.save.doors[door.key] === undefined
  }

  toggle(door) {
    if (!door.leaf || door.kind === 'stuck' || this.locked(door)) return false
    if (door.dead) return false
    door.target = door.target > .5 ? 0 : 1
    if (door.kind !== 'fan') this.save.doors[door.key] = door.target
    return true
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
        const time = this.settled(sec)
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
    this.cull(cam)
    this.collectLamps(pos)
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

  // Portal visibility: walk through open doorways, shrinking a screen rectangle at each one.
  // Which rooms can be seen from here, and in which part of the picture each of them: [left, bottom, right, top]. Asked
  // for his eyes, and for his lamp, which shines through doorways too
  through(cam, seen, stop, near = .6) {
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
    const origin = this.renderer.origin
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
      const corn = this.corn ||= new Float64Array(24)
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
    const high = this.current.type === 'corridor' && position.y + origin[1] - this.current.cy * DECK > 3.3
    const walk = (nearRoom, rect, dep, from) => {
      see(nearRoom.id, rect)
      if (dep > 7) return
      for (const [key, neighbour] of this.others(nearRoom, 1)) {
        if (neighbour.id === from?.id) continue
        if (!key) {
          for (let current = nearRoom, room = neighbour, i = 0; room; i++) {
            /* up and down a ladder well: four decks, then a board across the hole */ if (i > 3 ||
              !this.rooms.has(room.id))
            {
              stop?.(null, room, current)
              break
            }
            see(room.id, rect)
            if (!well(room) || dep > 2) break
            const beyond = this.others(room).find(([pick, room]) => !pick && room.id !== current.id && well(room))?.[1]
            current = room
            room = beyond
          }
          continue
        }
        const door = this.doors.get(key)
        const above = high && nearRoom.type === 'corridor' && neighbour.type === 'corridor'
        if (!door || door.leaf && door.opening < .02 && door.kind !== 'fan' && door.kind !== 'vent' && !above) {
          continue
        }
        const seen = above ? ALL : project(door)
        if (!seen) continue
        const clipped = [Math.max(rect[0], seen[0]), Math.max(rect[1], seen[1]), Math.min(rect[2], seen[2]),
          Math.min(rect[3], seen[3])]
        if (clipped[2] <= clipped[0] || clipped[3] <= clipped[1]) continue
        if (!this.rooms.has(neighbour.id)) {
          see(neighbour.id, clipped)
          stop?.(door, neighbour)
          continue
        }
        walk(neighbour, clipped, dep + 1, nearRoom)
      }
    }
    walk(this.current, [-1, -1, 1, 1], 0, null)
    return seen
  }

  // Called twice: early, for everybody who asks what is visible, and again just before drawing (renderer.preDraw), when
  // the camera is where it will be.
  cull(cam, draw) {
    const vis = this.visible
    vis.clear()
    if (!this.current) return
    cam.updateMatrixWorld()
    const origin = this.renderer.origin
    const elements = new Mat4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
    // nothing is loaded past this opening yet: a dark board just inside it, for the haze to lie on
    let stops = 0
    const stop = (door, room, from) => {
      if (!door) {
        const board = this.boards[stops++]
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
      const board = this.boards[stops++]
      if (!board) return
      board.position.set(door.pos[0] - origin[0] + (x ? size : 0), door.pos[1] - origin[1] + door.height / 2,
        door.pos[2] - origin[2] + (x ? 0 : size))
      board.rotation.set(0, x ? Math.PI / 2 : 0, 0)
      board.scale.set(door.width + 2, door.height + 1,
        1) /* wide enough to be looked at along the wall: past its edge there is nothing at all */
      board.visible = true
    }
    const seen = this.through(cam, this.seen ||= new Map(), stop, .3)
    for (const id of seen.keys()) vis.add(id)
    for (let index = stops; index < this.boards.length; index++) this.boards[index].visible = false
    let tris = 0
    for (const room of this.rooms.values()) {
      room.mesh.visible = vis.has(room.id)
      if (room.mesh.visible && !room.mesh.shown) this.renderer.send.finish(room.mesh.geometry)
      if (room.mesh.visible && draw) this.trim(room.mesh, seen.get(room.id), elements)
      for (const turn of room.turns) {
        if ((turn.mesh.visible = room.mesh.visible) && turn.look !== 'glass') {
          turn.mesh.rotation[turn.axis] = turn.look === 'deck'
            ? needle(this.deck ?? room.room.cy)
            : turn.look === 'swing'
            ? Math.sin(this.renderer.time * 3.1416 + turn.pos[0] * 3) * .13
            : this.renderer.time * .11 * turn.look % 6.2832
        }
      }
      if (room.water) room.water.visible = room.mesh.visible
      if (room.mesh.visible) {
        tris += room.tris
        room.mesh.shown = true
      }
    }
    this.tris = tris
    for (const door of this.doors.values()) {
      if (door.mesh) {
        door.mesh.visible = (vis.has(door.roomA?.id) || vis.has(door.roomB?.id)) && (!draw || this.glimpsed(door, cam))
      }
    }
  }

  // a door leaf in a room in view, but is it in the part of it he sees? A ball round it, with 40 cm to spare for the
  // shadow it throws in the light of his lamp
  glimpsed(door, cam) {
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
      const bounds = this.seen.get(i ? door.roomB?.id : door.roomA?.id)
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
  trim(mesh, rect, v, key = 'runs') {
    const ranges = inView(mesh.boxes, mesh.fine, mesh.position, rect, v, mesh.geometry.index.count, mesh[key] ||= [])
    const put = (list, i, start, end) => {
      const range = list[i] ||= { start: 0, count: 0 }
      range.start = start
      range.count = end - start
    }
    // the few surfaces that are drawn once more in full, as far as they are in view
    if (key === 'runs' && mesh.geometry.rare) {
      const innerRare = mesh.rare ||= []
      let used = 0
      for (const rare of mesh.geometry.rare) {
        for (const range of ranges) {
          const start = Math.max(rare.start, range.start)
          const end = Math.min(rare.start + rare.count, range.start + range.count)
          if (end > start) {
            put(innerRare, used, start, end)
            innerRare[used++].hole = rare.hole
          }
        }
      }
      innerRare.length = used
    }
  }

  // Rooms in view that reach past the light grid: how bright they are at the near and the far end of that piece, from
  // their own lamps. What a lamp gives fades along the room, and a little less than a third comes back from the walls
  // each time
  beyond(points) {
    const lamps = []
    const near = new Set(this.renderer.lamps.slice(0, this.renderer.lamps.near))
    const REACH = 21
    const power = this.renderer.env.power
    const time = this.renderer.time % 3600
    for (const id of this.visible) {
      const room = this.rooms.get(id)
      if (!room ||
        Math.max(room.max[0] - points[0], points[0] - room.min[0], room.max[2] - points[2], points[2] - room.min[2]) <
          REACH)
      {
        continue
      }
      const [width, height, depth] = room.size
      const axis = depth > width ? 2 : 0
      const girth = 2 * ((axis ? width : depth) + height)
      const sky = room.room.type === 'station' ? .4 : 0
      const lightAt = v => {
        const starlight = this.renderer.env.sky.map(view => view * sky)
        for (const lamp of room.lampsW) {
          if (lamp.sense && !lamp.burns || lamp.idle) continue
          const flicker = flick(lamp.burns, time) *
            (lamp.color[1] > lamp.color[0] * 2 || lamp.burns === FLAME ? 1 : power) * (lamp.reach > 5 ? 3.2 : 1.1) *
            12.57 /
            girth * Math.exp(-Math.abs(lamp.pos[axis] - v) / SPREAD) / SPREAD / 2 * (near.has(lamp) ? .3 : .9)
          for (let j = 0; j < 3; j++) starlight[j] += lamp.color[j] * flicker
        }
        return starlight
      }
      const add = (lamp, loaded) => {
        const min = [...room.min]
        const max = [...room.max]
        min[axis] = Math.max(min[axis], lamp)
        max[axis] = Math.min(max[axis], loaded)
        if (max[axis] > min[axis]) {
          lamps.push({ min, max, axis, c0: lightAt(min[axis]), c1: lightAt(max[axis]),
            depth: Math.min(Math.abs(min[axis] - points[axis]), Math.abs(max[axis] - points[axis])) })
        }
      }
      if (Math.max(room.max[2 - axis] - points[2 - axis], points[2 - axis] - room.min[2 - axis]) > REACH) {
        add(-1e9, 1e9)
      } else {
        add(-1e9, points[axis] - REACH)
        add(points[axis] + REACH, 1e9)
      }
    }
    this.renderer.beyond = lamps.sort((a, b) => a.depth - b.depth).slice(0, 8)
  }

  // Does what this lamp lights show up in the part of the picture (rect) where its room is seen? Both the ball it
  // reaches and the box of its room must.
  shows(lamp, rect) {
    const camera = this.renderer.camera
    const elements = camera.matrixWorldInverse.elements
    const origin = this.renderer.origin
    const perY = 1 / camera.projectionMatrix.elements[5]
    const perX = 1 / camera.projectionMatrix.elements[0]
    const MARGIN = .04
    const radius = lamp.reach + .15
    const pos = lamp.pos
    // the four sides of rect, as slopes seen from the camera
    const left = (rect[0] - MARGIN) * perX
    const right = (rect[2] + MARGIN) * perX
    const bottom = (rect[1] - MARGIN) * perY
    const top = (rect[3] + MARGIN) * perY
    {
      const farX = pos[0] - origin[0]
      const farY = pos[1]
      const farZ = pos[2] - origin[2]
      const x = elements[0] * farX + elements[4] * farY + elements[8] * farZ + elements[12]
      const y = elements[1] * farX + elements[5] * farY + elements[9] * farZ + elements[13]
      const z = -(elements[2] * farX + elements[6] * farY + elements[10] * farZ + elements[14])
      if (z < -radius || left * z - x > radius * Math.hypot(1, left) || x - right * z > radius * Math.hypot(1, right) ||
        bottom * z - y > radius * Math.hypot(1, bottom) || y - top * z > radius * Math.hypot(1, top))
      {
        return false
      }
    }
    const min = lamp.min
    const max = lamp.max
    let front = false
    let all = 15
    for (let i = 0; i < 8; i++) {
      const farX = (i & 1 ? Math.min(max[0], pos[0] + radius) : Math.max(min[0], pos[0] - radius)) - origin[0]
      const farY = i & 2 ? Math.min(max[1], pos[1] + radius) : Math.max(min[1], pos[1] - radius)
      const farZ = (i & 4 ? Math.min(max[2], pos[2] + radius) : Math.max(min[2], pos[2] - radius)) - origin[2]
      const x = elements[0] * farX + elements[4] * farY + elements[8] * farZ + elements[12]
      const y = elements[1] * farX + elements[5] * farY + elements[9] * farZ + elements[13]
      const z = -(elements[2] * farX + elements[6] * farY + elements[10] * farZ + elements[14])
      if (z > 0) front = true
      // all: sides that every corner so far lies beyond
      all &= (left * z - x > 0 ? 1 : 0) | (x - right * z > 0 ? 2 : 0) | (bottom * z - y > 0 ? 4 : 0) |
        (y - top * z > 0 ? 8 : 0)
    }
    return front && !all
  }

  // Surfaces can only be lit by a few lights at once (renderer.tier.all). Who gets a place: ceiling lamps he can see
  // the light of keep `keep` places, so that doorways stay lit, and the rest go to whatever is nearest, lamp or plant.
  // His own room comes first. A light whose shine has been outside the picture for HOLD seconds gives its place up. A
  // lamp lights nothing outside its own room, so rooms out of sight take none.
  // Does more light than `least` from the other lamps of the room arrive at thisLamp? The same falloff as in uber(),
  // and nothing standing in between
  reaches(loaded, thisLamp, least) {
    let sum = 0
    for (const lamp of loaded.lampsW) {
      if (lamp === thisLamp || lamp.strip || lamp.moving || !lamp.burns || lamp.burns >= 1.5 && lamp.burns !== FLAME)
        continue
      const v = [0, 1, 2].map(i => lamp.pos[i] - thisLamp.pos[i])
      const squared = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]
      const left = 1 - squared * squared / lamp.reach ** 4
      if (left <= 0) continue
      const bright = (lamp.color[0] * .3 + lamp.color[1] * .6 + lamp.color[2] * .1) *
        (lamp.color[1] > lamp.color[0] * 2 || lamp.burns === FLAME ? 1 : this.renderer.env.power) *
        (lamp.reach > 5 ? 3.2 : 1.1) * left * left / (squared + .12)
      if (bright < .01) continue
      const distance = Math.sqrt(squared)
      if (distance > .5 && this.ray(thisLamp.pos, v.map(view => view / distance), distance - .35)[1]) continue
      if ((sum += bright) > least) return true
    }
    return false
  }

  collectLamps(pos) {
    const lamps = []
    const time = this.renderer.time
    const dt = Math.min(.1, Math.max(0, time - (this.lampT ?? time)))
    const turn = this.lampN = (this.lampN || 0) + 1
    const tier = this.renderer.tier
    this.lampT = time
    for (const room of this.rooms.values()) {
      const visible = this.visible.has(room.id)
      if (!visible &&
        Math.hypot(Math.max(room.min[0] - pos[0], 0, pos[0] - room.max[0]),
            Math.max(room.min[2] - pos[2], 0, pos[2] - room.max[2])) > 32)
      {
        if (!room.unlit) {
          room.unlit = true
          for (const lamp of room.lampsW) {
            lamp.glow = 0
            lamp.show = false
          }
        }
        continue
      } /* too far off for any of its lamps to count */
      room.unlit = false
      const own = room === this.rooms.get(this.current?.id)
      const fresh = visible && room.inSight !== turn - 1
      const rect = this.seen?.get(room.id) || [-1, -1, 1, 1]
      if (visible) room.inSight = turn
      for (const lamp of room.lampsW) {
        if (fresh || !visible) lamp.glow = 0
        const distance = Math.hypot(lamp.pos[0] - pos[0], lamp.pos[1] - pos[1] - 1, lamp.pos[2] - pos[2])
        if (distance > 30 || lamp.sense && !lamp.burns) {
          lamp.glow = 0
          lamp.show = false
          continue
        }
        // a line of light in a wall is only worth a lamp where little other light reaches it. Asked twice a second
        if (lamp.strip) {
          if (fresh || !(lamp.next > time && lamp.next < time + 1)) {
            lamp.next = time + .4 + luck.random() * .2
            lamp.idle = this.reaches(room, lamp, lamp.idle ? .1 : .15)
          }
          if (lamp.idle && (!lamp.glow || !visible)) {
            lamp.glow = 0
            lamp.show = false
            continue
          }
        }
        const was = lamp.show
        lamp.show = visible && this.shows(lamp, rect)
        if (lamp.show) lamp.last = time
        lamp.now = fresh || lamp.show && !was && !lamp.glow
        const away = lamp.idle || !lamp.show && time - (lamp.last ?? -99) > HOLD
        lamp.distance = distance + (visible ? 0 : 40) - (own ? 5 : 0) - lamp.reach * .4 - (lamp.sense && own ? 40 : 0)
        lamp.visible = visible
        lamp.away = away
        lamp.brightness = flick(lamp.burns, time % 3600) *
          (lamp.color[1] > lamp.color[0] * 2 || lamp.burns === FLAME ? 1 : this.renderer.env.power) *
          (lamp.reach > 5 ? 3.2 : 1.1)
        lamps.push(lamp)
      }
    }
    const nearerFirst = (a, other) => a.distance - other.distance
    const stay = lamp => lamp.distance - (lamp.glow ? lamp.reach > SOFT ? 2.5 : 1.5 : 0)
    const firstToStay = (one, other) => stay(one) - stay(other)
    const lit = lamps.filter(item => item.visible && item.burns)
    const big = lit.filter(item => item.reach > SOFT && !item.away).sort(firstToStay).slice(0, tier.lamps)
    const small = lit.filter(item => item.reach <= SOFT && !item.away && item.distance < tier.reach).sort(firstToStay)
    const keep = Math.min(big.length, Math.ceil(tier.all * .4))
    const pick = new Set([...big.slice(0, keep),
      ...[...big.slice(keep), ...small].sort(firstToStay).slice(0, tier.all - keep)])
    // ceiling lamps are on or off
    const kept = big.filter(lamp => pick.has(lamp))
    const want = new Set(small.filter(lamp => pick.has(lamp)))
    const size = want.size
    for (const lamp of lamps) {
      if (lamp.reach > SOFT) lamp.glow = 0
    }
    for (const lamp of kept) lamp.glow = lamp.weight = 1
    // Smaller ones fade in and out (GLOW seconds) and wait until a place is free. One whose shine only now comes into
    // the picture is lit already, and may overlap with up to two that are on their way out
    // nobody sees this one go
    for (const lamp of lamps) {
      if (lamp.reach <= SOFT && !lamp.show && !want.has(lamp)) lamp.glow = 0
    }
    const glowing = lamps.filter(item => item.glow && item.reach <= SOFT && item.visible && item.burns).slice(0,
      20 - kept.length)
    for (const lamp of want) {
      if (!lamp.glow && kept.length + glowing.length < tier.all + (lamp.now ? 2 : 0) &&
        kept.length + glowing.length < 20)
      {
        lamp.glow = lamp.now ? 1 : 1e-3
        glowing.push(lamp)
      }
    }
    for (const lamp of glowing) {
      if (!lamp.now) {
        lamp.glow = want.has(lamp) ? Math.min(1, lamp.glow + dt / GLOW) : Math.max(0, lamp.glow - dt / GLOW)
      }
      lamp.weight = lamp.glow * lamp.glow * (3 - 2 * lamp.glow) *
        Math.min(1, Math.max(0, (tier.reach - lamp.distance) / 3))
    }
    const near = new Set([...kept, ...glowing])
    this.renderer.lamps = [...near, ...lamps.filter(lamp => !near.has(lamp)).sort(nearerFirst)].slice(0, 24)
    this.renderer.lamps.near = near.size
    this.budget = { near, want, all: tier.all, lamps: tier.lamps, keep, reach: tier.reach } /* for lightinfo.js */
    this.beyond(pos)
  }

  // Animals and loose bits are drawn a kind at a time. A kind with nobody in or right beside a room in view, or only
  // behind his back, is left out, once it is certain what is in view
  herds() {
    const origin = this.renderer.origin
    const inview = this.inview ||= []
    inview.length = 0
    for (const id of this.visible) {
      const room = this.rooms.get(id)
      if (room) inview.push(room)
    }
    if (!inview.length) return
    // the third column points backwards. His lamp shines forwards, so what is well behind him throws no shadow he could
    // see
    const elements = this.renderer.camera.matrixWorld.elements
    const back = elements[8] * elements[12] + elements[9] * elements[13] + elements[10] * elements[14] + 3
    for (const herd of this.renderer.herds || []) {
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
      if (visible && herd.crowd && herd.fresh && this.few !== false) {
        herd.fresh = false
        this.inSight(herd, inview)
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
  inSight(herd, values) {
    const places = herd.ip.array
    const shapes = herd.ia.array
    const instances = herd.geometry.instanceCount
    const origin = this.renderer.origin
    const parts = this.renderer.camera.matrixWorldInverse.elements
    const elements = this.renderer.camera.projectionMatrix.elements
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
          const bounds = this.seen.get(loaded.id)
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

  // the loaded rooms he could touch something in: the one he is in and those beside it
  collidersNear(pos, nextRoom = this.current, out = []) {
    out.length = 0
    if (!nextRoom) return out
    let nearRoom = this.rooms.get(nextRoom.id)
    if (nearRoom) out.push(nearRoom)
    for (const [, room] of this.others(nextRoom)) {
      if (room && (nearRoom = this.rooms.get(room.id)) && !out.includes(nearRoom)) out.push(nearRoom)
    }
    const gap = this.gaps?.get(nextRoom.id)
    if (gap) {
      for (const room of gap) {
        if ((nearRoom = this.rooms.get(room.id)) && !out.includes(nearRoom)) {
          out.push(nearRoom) /* through a broken window */
        }
      }
    }
    return out
  }

  // the box round everything solid in a room, and at least the room itself: what a crane carries about stays in there
  bounds(loaded) {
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
  solid(pos, radius, bottom, top, out, room) { // gather AABBs overlapping an expanded box
    out.length = 0
    const x0 = pos[0] - radius
    const x1 = pos[0] + radius
    const z0 = pos[2] - radius
    const z1 = pos[2] + radius
    for (const loaded of this.collidersNear(pos, room, this.close)) {
      const bounds6 = this.bounds(loaded)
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
    for (const door of this.doors.values()) {
      if (door.leaf && (door.opening < .9 || door.big)) {
        const pos = door.pos
        const width = door.width / 2 + .3
        if (x1 < pos[0] - width || x0 > pos[0] + width || z1 < pos[2] - width || z0 > pos[2] + width || top <= pos[1] ||
          bottom >= pos[1] + door.height)
        {
          continue
        }
        const bounds = this.box(door)
        if (x1 > bounds[0] && x0 < bounds[3] && z1 > bounds[2] && z0 < bounds[5] && top > bounds[1] &&
          bottom < bounds[4])
        {
          out.push(bounds)
        }
      }
    }
    return out
  }

  ray(from, dir, far) { // nearest collider hit: [t, normal]
    let best = far
    let normal = null
    const [originX, originY, originZ] = from
    const [dx, dy, dz] = dir
    const ix = 1 / (dx || 1e-9)
    const iy = 1 / (dy || 1e-9)
    const iz = 1 / (dz || 1e-9)
    const test = (ax, ay, az, boxX, by, boxZ) => { // one box
      let enter = 0
      let closest = best
      let axis = -1
      let u = (ax - originX) * ix
      let v = (boxX - originX) * ix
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
      u = (ay - originY) * iy
      v = (by - originY) * iy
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
      u = (az - originZ) * iz
      v = (boxZ - originZ) * iz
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
      let u = (bounds[0] - originX) * ix
      let v = (bounds[3] - originX) * ix
      enter = Math.max(enter, Math.min(u, v))
      closest = Math.min(closest, Math.max(u, v))
      u = (bounds[1] - originY) * iy
      v = (bounds[4] - originY) * iy
      enter = Math.max(enter, Math.min(u, v))
      closest = Math.min(closest, Math.max(u, v))
      u = (bounds[2] - originZ) * iz
      v = (bounds[5] - originZ) * iz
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
    for (const near of this.collidersNear(from, this.current, this.close)) {
      const colliders = near.colliders
      const rounds = near.rounds
      const width = near.origin[0]
      const tall = near.origin[1]
      const depth = near.origin[2]
      if (cross(this.bounds(near))) {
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
    for (const door of this.doors.values()) {
      if (door.leaf && door.opening < .9) {
        const width = door.width / 2 + .3
        const x = door.pos[0] - originX
        const z = door.pos[2] - originZ
        if (dx > 0 ? x + width < 0 || x - width > dx * best : x - width > 0 || x + width < dx * best) continue
        if (dz > 0 ? z + width < 0 || z - width > dz * best : z - width > 0 || z + width < dz * best) continue
        const bounds = this.box(door)
        test(bounds[0], bounds[1], bounds[2], bounds[3], bounds[4], bounds[5])
      }
    }
    return [best, normal]
  }
}
