// Streams rooms around the player, owns doors, colliders and visibility. There are no levels and no loading screens.
import { glassMat } from '../render/glass.js'
import { toGeometry } from '../render/shape.js'
import { Vec3, Mat4 } from '../lib/maths.js'
import { Mesh, Group } from '../lib/things.js'
import { needle } from '../ship/cab.js'
import { SEED, OPT, CELL, DECK, SM, VOX, flick, FLAME, secX, secZ } from '../ship/core.js'
import { Geo, M, boxesOf, BLOCK, FINE } from '../ship/geo.js'
import { roomAt, roomById, doorsOf, layout, panesOf } from '../ship/layout.js'
import { holeSize, buildRoom } from '../ship/rooms.js'
import { FAN } from '../ship/tunnels.js'
import { doorGeo } from '../ship/doors.js'
import { P as SHIP, plain, mend, relit, basinParts } from '../ship/sections.js'
import { levelAt } from '../ship/plan.js'
import { Dice, numberOf, luckOf } from '../lib/chance.js'
import { inView } from './inview.js'

const luck = luckOf('world')

const well = r => r.type === 'ladder' || r.type === 'stairs' // goes on through the decks
export const secOf = id => id.split(',').slice(0, 3).join()
const SPREAD = 4.5 // metres along a room over which a lamp's light fades to a third
// seconds a small light takes to fade in or out, how long a light keeps its place after its shine has left the picture,
// and how far a light may reach and still count as one: ceiling lamps reach 8 m and more
const GLOW = .9
const HOLD = 4
const SOFT = 7.5

export class World {
  constructor(R, save) {
    this.again = new Set()
    // lv: water on its way to a new level
    this.R = R
    this.save = save
    this.rooms = new Map()
    this.beside = [new Map(), new Map()]
    this.close = []
    this.pending = new Map()
    this.doors = new Map()
    this.cur = null
    this.visible = new Set()
    this.tick = 0
    this.queue = []
    this.inflight = 0
    this.finished = []
    this.lv = new Map()
    this.hold = null
    // work spread over frames: door meshes to build, rooms not yet on the graphics chip
    this.group = new Group()
    R.scene.add(this.group)
    R.preDraw = () => {
      this.cull(R.camera, true)
      this.herds()
    }
    R.preLamp = cam => {
      const v = new Mat4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
      const L = this.beam !== false && this.cur ? this.through(cam, this.lampSeen ||= new Map()) : null
      for (const d of this.rooms.values()) {
        if (d.mesh.visible && d.mesh.runs) {
          const q = L ? L.get(d.id) : [-1, -1, 1, 1]
          if (q) {
            this.trim(d.mesh, q, v, 'lit')
          } else {
            ;(d.mesh.lit ||= []).length = 0
          }
        }
      }
    }
    this.listeners = []
    this.todo = []
    this.cold = []
    {
      const g = new Geo(new Dice(1))
      g.solid = false
      g.dirt = 0
      g.set(M.RUBBER, [.05, .05, .05], { rust: 0, grow: 0 }).box(0, 0, 0, 1, 1, .02, 0)
      const geo = toGeometry(g.finish())
      this.boards = Array.from({ length: 8 }, () => {
        const m = new Mesh(geo, R.mat)
        m.visible = false
        this.group.add(m)
        return m
      })
    }
    const plan = plain(SHIP)
    try {
      this.workers = Array.from({
        length: Math.min(R.t.low ? 2 : 3, Math.max(1, (navigator.hardwareConcurrency || 4) - 2))
      }, () => {
        const w = new Worker(new URL('../ship/worker.js', import.meta.url), { type: 'module' })
        w.postMessage({ seed: SEED, opt: { ...OPT }, bay: save.start, ship: plan, mended: Object.keys(save.mended) })
        w.onmessage = ({ data }) => {
          if (data.fence) return this.onFence?.(data.fence)
          if (data.sheet) return this.onSheet?.(data)
          if (data.door) {
            const o = this.doors.get(data.door)
            if (o && !o.mesh) {
              o.geo = data
              if (!this.todo.includes(o)) this.todo.push(o)
            }
            return
          }
          w.busy = false
          this.receive(data)
        }
        w.onerror = e => {
          console.warn('worker failed, generating inline', e.message)
          this.workers = null
          this.pending.clear()
          for (const o of this.doors.values()) {
            if (o.leaf && !o.mesh && !this.todo.includes(o)) this.todo.push(o)
          }
        }
        return w
      })
    } catch (e) {
      this.workers = null
    }
    mend(Object.keys(save.mended)) // after the workers got the plan as it was
  }

  // a poster to be worn down
  sheet(s) {
    if (this.workers) {
      this.workers.at(-1).postMessage({ sheet: s })
    } else {
      import('../ship/pictures.js').then(m => m.makeSheet(s)).then(o => this.onSheet?.(o), () =>
        this.onSheet?.({ sheet: s.tag, failed: 1 }))
    }
  }

  // x: the fish tank in there is broken
  live(id) {
    const v = this.lights(id)
    return this.save.glass?.['x:' + id] ? 'x:' + v : v
  }

  lights(id) { // true: lit again. A string: his own cabin, and how much has come together there
    const s = this.save
    if (s.home?.id === id) {
      const L = new Map()
      for (const n of s.notes) {
        if (n.life >= 0) L.set(n.life, (L.get(n.life) || 0) + 1)
      }
      return ['home', s.tapes?.length || 0, [...L.values()].filter(n => n === 5).length,
        Math.min(12, s.notes.filter(n => !(n.life >= 0)).length), Math.min(9, s.home.nights)].join(':')
    }
    return relit(roomById(id))
  }

  homely() {
    const id = this.save.home?.id
    const d = id && this.rooms.get(id)
    if (d && d.live !== this.live(id)) d.stale = true
  }

  powered(id) {
    return roomById(id)?.power === 'on'
  }

  // parts of the grid that work again. What looks different now is rebuilt one by one and swapped in place
  mend(ids) {
    for (const w of this.workers || []) w.postMessage({ mend: ids })
    const L = mend(ids)
    for (const id of L) {
      const d = this.rooms.get(id)
      if (d) {
        d.stale = true
      } else if (this.pending.has(id)) this.again.add(id)
    }
    return L.map(roomById)
  }

  settled(sec) {
    return this.save.tide[sec] ?? levelAt(...sec.split(',').map(Number))
  }
  depth(sec) {
    return this.lv.get(sec) ?? this.settled(sec)
  }

  surfAt(p) { // height of the water's surface over or under this place, if there is water
    const d = this.rooms.get(this.roomAtPos(...p)?.id)
    if (!d) return
    const t = d.pool
    const x = p[0] - d.org[0]
    const z = p[2] - d.org[2]
    if (t && x > t.a[0] && x < t.b[0] && z > t.a[1] && z < t.b[1]) return d.org[1] + t.y
    if (d.wet && this.level(d) > .02) return d.org[1] + this.level(d)
  }

  level(d) {
    return d?.wet ? this.depth(secOf(d.id)) : 0
  }
  joined() {
    return basinParts()
  } // all the water below is one body

  // the new level holds at once, the surface follows
  pour(secs, to) {
    for (const s of secs) {
      if (!this.lv.has(s)) this.lv.set(s, this.depth(s))
      this.save.tide[s] = to
    }
  }

  mix(sec) {
    const q = this.joined(sec)
    const m = q.reduce((a, s) => a + this.settled(s), 0) / q.length
    const d = q.reduce((a, s) => Math.max(a, Math.abs(this.settled(s) - m)), 0)
    if (d > .01) this.pour(q, m)
    return d
  }

  float(d) {
    const l = this.level(d)
    const O = this.R.O
    const on = l > .012
    if (d.waterOn !== on) {
      d.waterOn = on
      d.water.geometry.setDrawRange(on ? 0 : 6, Infinity)
    }
    d.water.position.set(d.org[0] - O[0], d.org[1] + Math.max(.012, l), d.org[2] - O[2])
  }

  receive(d) {
    this.pending.delete(d.id)
    this.finished.push(d)
  }

  request(id) {
    if (this.rooms.has(id) && !this.rooms.get(id).stale || this.pending.has(id)) return
    if (!this.workers) {
      if (this.inline) return
      this.inline = true
      const o = buildRoom(roomById(id), this.R.t.density, this.live(id), this.R.t.low)
      this.receive(o)
      return
    }
    const w = this.workers.find(w => !w.busy)
    if (!w) return
    w.busy = true
    this.pending.set(id, 1)
    w.postMessage([id, this.R.t.density, this.live(id), this.R.t.low])
  }

  // At most one heavy thing per frame. Every room is sent to the graphics chip before it can be seen.
  work() {
    // a room on its way to the graphics chip, a piece in every picture
    const here = this.cur && this.rooms.has(this.cur.id)
    const S = this.R.send
    if (this.going) {
      const d = this.going
      if (this.rooms.get(d.id) !== d || d.mesh.shown) {
        this.going = null
      } else if (S.go(here ? undefined : Infinity)) {
        this.going = null
        return
      }
    }
    this.step = (this.step || 0) + 1
    for (let i = here ? 1 : 4; i--;) {
      if (this.finished.length && (!this.todo.length || this.step & 1 || !here)) {
        let k = 0
        let b = 99
        this.finished.forEach((d, j) => {
          const w = this.want?.get(d.id) ?? 50
          if (w < b) {
            b = w
            k = j
          }
        })
        const d = this.finished.splice(k, 1)[0]
        if (!this.want || this.want.has(d.id) || this.rooms.has(d.id)) this.install(d)
      } else if (this.todo.length) {
        let k = 0
        let b = 1e9
        this.todo.forEach((o, j) => {
          const q = Math.hypot(o.p[0] - this.at[0], (o.p[1] - this.at[1]) * 3, o.p[2] - this.at[2])
          if (q < b) {
            b = q
            k = j
          }
        })
        const o = this.todo.splice(k, 1)[0]
        if (this.doors.get(o.key) === o) this.doorMesh(o)
      } else {
        while (this.cold.length && !this.going) {
          const d = this.cold.shift()
          if (this.rooms.get(d.id) !== d || d.mesh.shown) continue
          S.begin(d.mesh.geometry)
          if (S.on && here) {
            this.going = d
          } else {
            S.go(Infinity)
          }
          break
        }
        break
      }
    }
  }

  // What a room needs but not at once: one thing in every picture, so that nothing holds up the picture in which the
  // room arrives. Straight away while nothing is loaded around him
  soon(d, f) {
    ;(this.later ||= []).push([d, f])
  }

  chore() {
    const L = this.later
    if (!L?.length) return
    const all = !(this.cur && this.rooms.has(this.cur.id))
    do {
      const [d, f] = L.shift()
      if (this.rooms.get(d.id) !== d) continue
      f()
      if (!all) return
    } while (L.length)
  }

  install(d) {
    const old = this.rooms.get(d.id)
    if (old) {
      if (!old.stale || (d.live || false) !== this.live(d.id)) return
      this.remove(d.id)
    }
    if (this.again.delete(d.id)) d.stale = true // the power came back while it was being built
    const room = roomById(d.id)
    const O = this.R.O
    const m = new Mesh(toGeometry(d.geo), this.R.mat)
    if (room.type === 'tram') {
      m.rest = [700, 100, 0]
    } else if (room.type === 'lift') {
      m.rest = [d.org[0], 100, d.org[2]]
    } else {
      m.fixed = true
    }
    m.boxes = d.geo.boxes || boxesOf(d.geo)
    m.fine = d.geo.fine || boxesOf(d.geo, FINE)
    d.tris = d.geo.idx.length / 3
    d.geo = null
    m.position.set(d.org[0] - O[0], d.org[1] - O[1], d.org[2] - O[2])
    m.visible = false
    this.group.add(m)
    m.shown = false
    this.cold.push(d)
    const [W, , D] = d.size
    const x = d.org
    const pad = .5
    d.room = room
    d.mesh = m
    d.lo = [x[0] - pad, x[1] - (room.down ? DECK : .4), x[2] - pad]
    d.hi = [x[0] + W + pad, x[1] + room.h * DECK, x[2] + D + pad]
    d.lampsW = d.lamps.map(l => ({ p: [l[0] + x[0], l[1] + x[1], l[2] + x[2]], c: [l[3], l[4], l[5]], s: l[6], r: l[7],
      lo: d.lo, hi: d.hi, i: 0, ...l[8] && { strip: 1 } })
    )
    const wp = p => [p[0] + x[0], p[1] + x[1], p[2] + x[2]]
    for (const u of d.uses) {
      u.w = wp(u.p)
      u.room = d
    }
    for (const u of d.items) {
      u.w = wp(u.p)
      u.room = d
      u.key = d.id + ':' + u.n
    }
    d.holesW = d.holes.map(wp)
    for (const t of d.turns) {
      t.mesh = new Mesh(toGeometry(t.geo), t.v === 'glass' ? glassMat(this.R) : this.R.mat)
      if (t.v === 'glass') {
        t.mesh.shadowless = true
        t.mesh.renderOrder = 6
        const u = t.mesh.geometry.attributes.uv.array
        for (let i = 0; i < u.length; i += 2) u[i] *= .66 /* from 2 up it would mean dirt */
      }
      t.geo = null
      t.mesh.position.set(d.org[0] + t.p[0] - O[0], d.org[1] + t.p[1], d.org[2] + t.p[2] - O[2])
      t.mesh.visible = false
      this.group.add(t.mesh)
    }
    if (d.wet) {
      d.water = new Mesh(toGeometry(d.skin), this.R.mat)
      d.water.fixed = true
      d.skin = null
      this.group.add(d.water)
      this.float(d)
    }
    this.rooms.set(d.id, d)
    this.R.light.writeRoom(d, !this.visible.size || this.visible.has(d.id))
    for (const k of [...doorsOf(room), ...panesOf(room)]) this.addDoor(k)
    this.walls(d)
    for (const f of this.listeners) f('load', d)
  }

  remove(id) {
    const d = this.rooms.get(id)
    if (!d) return
    for (const f of this.listeners) f('unload', d)
    this.group.remove(d.mesh)
    d.mesh.geometry.dispose()
    this.R.send.drop(d.mesh.geometry)
    for (const t of d.turns) {
      this.group.remove(t.mesh)
      t.mesh.geometry.dispose()
    }
    if (d.water) {
      this.group.remove(d.water)
      d.water.geometry.dispose()
    }
    this.rooms.delete(id)
    for (const k of [...doorsOf(d.room), ...panesOf(d.room)]) {
      const o = this.doors.get(k.key)
      if (o && !this.rooms.has(o.ra?.id) && !this.rooms.has(o.rb?.id)) {
        if (o.mesh) {
          this.group.remove(o.mesh)
          o.mesh.geometry.dispose()
        }
        this.doors.delete(k.key)
      }
    }
  }

  // where the walls of a room stand and the openings in them, so that its lamps do not shine on the edges of the room
  // next door (shade.js). A side open to space has no wall
  walls(d) {
    const q = d.room
    const x = d.org
    const lo = [x[0], x[1], x[2]]
    const hi = [x[0] + d.size[0], x[1], x[2] + d.size[2]]
    if (q.open === 'z0') lo[2] -= 99
    if (q.open === 'z1') hi[2] += 99
    d.lo.walls = { lo, hi,
      holes: [...doorsOf(q), ...panesOf(q)].map(k => this.doors.get(k.key)).filter(Boolean).map(o => {
        const a = o.w / 2 + .25
        const x = o.ax === 'x'
        return [o.p[0] - (x ? 1.2 : a), o.p[1] - .6, o.p[2] - (x ? a : 1.2), o.p[0] + (x ? 1.2 : a),
          o.p[1] + o.h + (o.kind === 'pane' ? 1.5 : .35), o.p[2] + (x ? a : 1.2)]
      }) }
  }

  addDoor(k) {
    if (this.doors.has(k.key)) {
      this.stamp(this.doors.get(k.key))
      return
    }
    const [w, h] = holeSize(k.kind, k.big)
    const ax = k.a[0] !== k.b[0] ? 'x' : 'z'
    const y = k.a[1] * DECK
    const p = ax === 'x'
      ? [Math.max(k.a[0], k.b[0]) * CELL, y, (k.a[2] + .5) * CELL]
      : [(k.a[0] + .5) * CELL, y, Math.max(k.a[2], k.b[2]) * CELL]
    const o = { ...k, w, h, ax, p, ra: roomAt(...k.a), rb: roomAt(...k.b),
      leaf: k.kind === 'door' || k.kind === 'gate' || k.kind === 'stuck' || k.kind === 'vent' || k.kind === 'dead' ||
        k.kind === 'fan', t: 1, target: 1 }
    if (o.kind === 'fan') o.ang = k.dead ? (k.a[0] & 3) * .11 : 0
    if (o.leaf) {
      // std: how it stood before anybody touched it
      const hs = numberOf('door', ...k.key.split(',').slice(0, 3).map(Number), ax === 'x' ? 1 : 2)
      const s = this.save.doors[k.key]
      o.std = k.kind === 'fan'
        ? +!!k.dead
        : k.kind === 'stuck'
        ? .52
        : k.kind === 'dead' || k.lock
        ? 0
        : hs % 100 < 22 || k.tram
        ? 1
        : 0
      o.t = o.target = k.kind === 'fan' || k.kind === 'stuck' || s === undefined ? o.std : s
      o.seed = hs
      if (o.lock) {
        o.sides = [k.a, k.b].sort((p, q) => p[0] - q[0] || p[2] - q[2]).map(c => [secX(c[0]), c[1], secZ(c[2])].join())
        o.sig = this.sig(o)
      }
      if (this.workers) {
        this.workers[0].postMessage({ key: o.key, kind: o.kind, tram: o.tram, lock: o.lock, seed: hs, w, h, a: k.a,
          b: k.b, sig: o.sig, low: this.R.t.low })
      } else {
        this.todo.push(o)
      }
    }
    this.doors.set(k.key, o)
    this.stamp(o)
  }

  doorMesh(o) {
    o.mesh = new Mesh(toGeometry(o.geo && o.geo.sig === o.sig ? o.geo : doorGeo(o, this.R.t.low)), this.R.mat)
    o.mesh.rest = o.tram ? [710, 100, 4] : [...o.p]
    o.geo = null
    if (o.ax === 'x') o.mesh.rotation.y = Math.PI / 2
    this.group.add(o.mesh)
    this.place(o)
  }

  sig(o) {
    return o.sides.map(s => this.depth(s) > .03 ? 1 : 0).join('')
  }

  lamps(o) {
    const s = this.sig(o)
    if (s === o.sig || !o.mesh) return
    o.sig = s
    o.mesh.geometry.dispose()
    o.mesh.geometry = toGeometry(doorGeo(o, this.R.t.low))
  }

  // stopped, and then swung aside on its hinge
  place(o) {
    if (!o.mesh) return
    const O = this.R.O
    if (o.kind === 'fan') {
      const F = FAN[+!!o.big]
      const q = o.big ? 0 : Math.max(0, (o.t - .55) / .45)
      const f = q * q * (3 - 2 * q) * 1.5
      const h = F.R + .02
      const u = h - Math.cos(f) * h
      const v = Math.sin(f) * h
      o.mesh.position.set(o.p[0] - O[0] + (o.ax === 'z' ? u : v), o.p[1] - O[1] + F.y,
        o.p[2] - O[2] + (o.ax === 'z' ? v : -u))
      o.mesh.rotation.y = (o.ax === 'x' ? Math.PI / 2 : 0) + f
      o.mesh.rotation.z = o.ang
      return
    }
    const s = o.kind === 'pane' ? 0 : o.t * (o.w - .06)
    o.mesh.position.set(o.p[0] - O[0] + (o.ax === 'z' ? s : 0), o.p[1] - O[1], o.p[2] - O[2] - (o.ax === 'x' ? s : 0))
  }

  // a fan goes round until somebody stops it, and starts again when he is well away
  spin(o, dt, p) {
    if (o.dead) return
    if (o.target) {
      o.goal ??= Math.ceil((o.ang + 1.1) / 2.0944) * 2.0944
      o.ang += (o.goal - o.ang) * (1 - Math.exp(-dt * 1.3))
      if (Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) > 9 || Math.abs(o.p[1] - p[1]) > 3) {
        o.target = 0
      }
    } else {
      o.goal = undefined
      o.ang += dt * 1.45 * (1 - o.t)
    }
    this.place(o)
  }

  box(o) {
    if (o.kind === 'fan') {
      const a = o.w / 2
      const y = o.p[1] + (o.big && o.t > .9 ? 1.32 : 0)
      const x = o.ax === 'x'
      return [o.p[0] - (x ? .22 : a), y, o.p[2] - (x ? a : .22), o.p[0] + (x ? .22 : a), o.p[1] + o.h,
        o.p[2] + (x ? a : .22)]
    }
    const c = o.t < .3 ? o.w : o.w * Math.max(0, 1 - o.t)
    const a = o.w / 2
    return o.ax === 'x'
      ? [o.p[0] - .06, o.p[1], o.p[2] - a, o.p[0] + .06, o.p[1] + o.h, o.p[2] - a + c]
      : [o.p[0] + a - c, o.p[1], o.p[2] - .06, o.p[0] + a, o.p[1] + o.h, o.p[2] + .06]
  }

  stamp(o) {
    if (!o.leaf || o.kind === 'fan') return
    const a = o.w / 2
    const f = o.ax === 'x'
      ? [o.p[0] - .06, o.p[1] + .25, o.p[2] - a, o.p[0] + .06, o.p[1] + o.h, o.p[2] + a]
      : [o.p[0] - a, o.p[1] + .25, o.p[2] - .06, o.p[0] + a, o.p[1] + o.h, o.p[2] + .06]
    this.R.light.door(f, false)
    if (o.t < .95) {
      const b = this.box(o)
      b[1] += .25
      this.R.light.door(b, true)
    }
    if (this.visible.has(o.ra?.id) || this.visible.has(o.rb?.id)) {
      this.R.light.warm = Math.max(this.R.light.warm, 5)
    }
  }

  locked(o) {
    return o.kind === 'dead' && this.save.doors[o.key] === undefined
  }

  toggle(o) {
    if (!o.leaf || o.kind === 'stuck' || this.locked(o)) return false
    if (o.dead) return false
    o.target = o.target > .5 ? 0 : 1
    if (o.kind !== 'fan') this.save.doors[o.key] = o.target
    return true
  }

  roomAtPos(x, y, z) {
    return roomAt(Math.floor(x / CELL), Math.floor((y + .3) / DECK), Math.floor(z / CELL))
  }

  // neighbouring rooms: [door|null, room]. see: windows count too. Never changes, so it is worked out once per room
  // (asked for hundreds of times per picture). Not to be changed by whoever asks
  others(r, see) {
    const M = this.beside[see ? 1 : 0]
    let L = M.get(r)
    if (!L) {
      if (M.size > 400) M.clear()
      M.set(r, L = this.meet(r, see))
    }
    return L
  }

  meet(r, see) {
    const out = []
    for (const k of see ? [...doorsOf(r), ...panesOf(r)] : doorsOf(r)) {
      const a = roomAt(...k.a)
      const b = roomAt(...k.b)
      const o = a?.id === r.id ? b : a
      if (o) out.push([k.key, o])
    }
    if (well(r)) {
      if (r.up) out.push([null, roomAt(r.cx, r.cy + 1, r.cz)])
      if (r.down) out.push([null, roomAt(r.cx, r.cy - 1, r.cz)])
    }
    return out
  }

  update(p, dt, cam) { // p absolute feet position
    const R = this.R
    const room = this.roomAtPos(p[0], p[1], p[2]) || this.cur
    if (room) this.cur = room
    if (R.O[0] === undefined || Math.abs(p[0] - R.O[0]) > 300 || Math.abs(p[2] - R.O[2]) > 300) {
      this.reorigin(p)
    }
    this.inline = false
    this.at = p
    this.work()
    this.chore()
    const fresh = R.light.recenter(p[0], p[1] + 1, p[2], this.rooms.values())
    if (fresh) {
      for (const o of this.doors.values()) {
        if (o.leaf && fresh.some(b => [0, 1, 2].every(a => o.p[a] > b[a] * VOX - 3 && o.p[a] < b[a + 3] * VOX + 3))) {
          this.stamp(o)
        }
      }
    }
    for (const o of this.doors.values()) {
      if (o.kind === 'fan') this.spin(o, dt, p)
    }
    for (const o of this.doors.values()) {
      if (o.leaf && o.t !== o.target) {
        const s = o.kind === 'fan' ? .33 : o.lock ? .4 : o.kind === 'gate' ? .55 : .9
        o.t += Math.sign(o.target - o.t) * Math.min(Math.abs(o.target - o.t), dt * s)
        this.place(o)
        if (o.t === o.target) {
          this.stamp(o)
        } else if (Math.abs(o.t - .5) < .03) this.stamp(o)
      }
    }
    if (this.tick++ % 6 === 0 && this.cur) { // breadth-first by walking distance
      const T = this.R.t
      const want = new Map([[this.cur.id, 0]])
      const q = [[this.cur, 0, 0]]
      while (q.length) {
        const [r, dep, dist] = q.shift()
        const deep = dep >= T.deep
        if (dep >= 7 || deep && r.type !== 'corridor') continue
        for (const [key, n] of this.others(r, 1)) {
          if (!n || want.has(n.id) || deep && n.type !== 'corridor')
            continue /* corridors run on far ahead, the rooms beside them do not */
          const cx = Math.max(n.cx * CELL - p[0], 0, p[0] - (n.cx + n.w) * CELL)
          const cz = Math.max(n.cz * CELL - p[2], 0, p[2] - (n.cz + n.d) * CELL)
          const d = Math.hypot(cx, cz, (n.cy - r.cy) * 3)
          const corr = n.type === 'corridor' || n.type === 'duct'
          if (d > (dep < 1 ? 60 : corr ? T.hall : (dep < 2 ? 22 : 13) * T.side)) continue
          want.set(n.id, dep + 1)
          q.push([n, dep + 1, d])
        }
      }
      // the wells above and below, small as they are
      if (well(this.cur)) {
        for (const s of [1, -1]) {
          for (let i = 1, r = this.cur; i < 5 && r; i++) {
            r = this.others(r).find(([k, n]) => !k && well(n) && Math.sign(n.cy - r.cy) === s)?.[1]
            if (r && !want.has(r.id)) want.set(r.id, 3)
          }
        }
      }
      if (this.hold) want.set(this.hold, 1)
      this.want = want
      for (const id of want.keys()) this.request(id)
      for (const d of this.rooms.values()) {
        if (!want.has(d.id)) {
          d.idle = (d.idle || 0) + 1
          if (d.idle > 60 || this.rooms.size > T.rooms) this.remove(d.id)
        } else {
          d.idle = 0
        }
      }
    }
    if (this.lv.size) {
      for (const [sec, v] of this.lv) {
        const t = this.settled(sec)
        const n = v + Math.sign(t - v) * Math.min(Math.abs(t - v), dt * .035)
        n === t ? this.lv.delete(sec) : this.lv.set(sec, n)
      }
      for (const d of this.rooms.values()) {
        if (d.water) this.float(d)
      }
      for (const o of this.doors.values()) {
        if (o.lock) this.lamps(o)
      }
    }
    this.cull(cam)
    this.collectLamps(p)
  }

  reorigin(p) {
    const R = this.R
    const N = [Math.round(p[0] / SM) * SM, 0, Math.round(p[2] / SM) * SM]
    const d = [N[0] - R.O[0], 0, N[2] - R.O[2]]
    R.O = N
    for (const r of this.rooms.values()) {
      r.mesh.position.set(r.org[0] - N[0], r.org[1], r.org[2] - N[2])
      for (const t of r.turns) {
        t.mesh.position.set(r.org[0] + t.p[0] - N[0], r.org[1] + t.p[1], r.org[2] + t.p[2] - N[2])
      }
      if (r.water) this.float(r)
    }
    for (const o of this.doors.values()) {
      if (o.mesh) this.place(o)
    }
    for (const f of this.listeners) f('origin', d)
  }

  // Portal visibility: walk through open doorways, shrinking a screen rectangle at each one.
  // Which rooms can be seen from here, and in which part of the picture each of them: [left, bottom, right, top]. Asked
  // for his eyes, and for his lamp, which shines through doorways too
  through(cam, seen, stop, near = .6) {
    seen.clear()
    const see = (id, b) => {
      const q = seen.get(id)
      if (!q) {
        seen.set(id, [...b])
      } else {
        q[0] = Math.min(q[0], b[0])
        q[1] = Math.min(q[1], b[1])
        q[2] = Math.max(q[2], b[2])
        q[3] = Math.max(q[3], b[3])
      }
    }
    const ALL = [-1, -1, 1, 1]
    const O = this.R.O
    const vp = new Mat4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
    const cp = cam.position
    const project = o => { // screen bounds of a doorway
      // only when he stands in it: beside it, against the wall, he sees nothing through it
      const a = o.w / 2 + .05
      const x0 = o.p[0] - O[0]
      const y0 = o.p[1] - O[1]
      const z0 = o.p[2] - O[2]
      const d = o.ax === 'x' ? Math.abs(cp.x - x0) : Math.abs(cp.z - z0)
      if (d < near && Math.abs(o.ax === 'x' ? cp.z - z0 : cp.x - x0) < a + .1) {
        return [-1, -1, 1, 1]
      }
      const Q = this.corn ||= new Float64Array(24)
      const b = [9, 9, -9, -9]
      const put = (x, y, w) => {
        b[0] = Math.min(b[0], x / w)
        b[1] = Math.min(b[1], y / w)
        b[2] = Math.max(b[2], x / w)
        b[3] = Math.max(b[3], y / w)
      }
      const N = .05
      let front = false
      for (let i = 0, k = 0; i < 8; i++) {
        const u = i & 4 ? a : -a
        const t = i & 1 ? .22 : -.22
        const X = x0 + (o.ax === 'x' ? t : u)
        const Y = y0 + (i & 2 ? o.h + .05 : -.05)
        const Z = z0 + (o.ax === 'x' ? u : t)
        Q[k++] = vp[0] * X + vp[4] * Y + vp[8] * Z + vp[12]
        Q[k++] = vp[1] * X + vp[5] * Y + vp[9] * Z + vp[13]
        if ((Q[k++] = vp[3] * X + vp[7] * Y + vp[11] * Z + vp[15]) >= N) front = true
      }
      // edges that run past him are cut where they pass him
      if (!front) return null
      for (let i = 0; i < 8; i++) {
        const q = i * 3
        if (Q[q + 2] < N) continue
        put(Q[q], Q[q + 1], Q[q + 2])
        for (let e = 1; e < 8; e *= 2) {
          const r = (i ^ e) * 3
          if (Q[r + 2] < N) {
            const f = (Q[q + 2] - N) / (Q[q + 2] - Q[r + 2])
            put(Q[q] + (Q[r] - Q[q]) * f, Q[q + 1] + (Q[r + 1] - Q[q + 1]) * f, N)
          }
        }
      }
      return b
    }
    // in the air duct above the ceiling: it runs on over every door
    const high = this.cur.type === 'corridor' && cp.y + O[1] - this.cur.cy * DECK > 3.3
    const walk = (r, rect, dep, from) => {
      see(r.id, rect)
      if (dep > 7) return
      for (const [key, n] of this.others(r, 1)) {
        if (n.id === from?.id) continue
        if (!key) {
          for (let a = r, b = n, i = 0; b; i++) {
            /* up and down a ladder well: four decks, then a board across the hole */ if (i > 3 ||
              !this.rooms.has(b.id))
            {
              stop?.(null, b, a)
              break
            }
            see(b.id, rect)
            if (!well(b) || dep > 2) break
            const c = this.others(b).find(([k, q]) => !k && q.id !== a.id && well(q))?.[1]
            a = b
            b = c
          }
          continue
        }
        const o = this.doors.get(key)
        const above = high && r.type === 'corridor' && n.type === 'corridor'
        if (!o || o.leaf && o.t < .02 && o.kind !== 'fan' && o.kind !== 'vent' && !above) {
          continue
        }
        const b = above ? ALL : project(o)
        if (!b) continue
        const c = [Math.max(rect[0], b[0]), Math.max(rect[1], b[1]), Math.min(rect[2], b[2]), Math.min(rect[3], b[3])]
        if (c[2] <= c[0] || c[3] <= c[1]) continue
        if (!this.rooms.has(n.id)) {
          see(n.id, c)
          stop?.(o, n)
          continue
        }
        walk(n, c, dep + 1, r)
      }
    }
    walk(this.cur, [-1, -1, 1, 1], 0, null)
    return seen
  }

  // Called twice: early, for everybody who asks what is visible, and again just before drawing (R.preDraw), when the
  // camera is where it will be.
  cull(cam, draw) {
    const vis = this.visible
    vis.clear()
    if (!this.cur) return
    cam.updateMatrixWorld()
    const O = this.R.O
    const vp = new Mat4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements
    // nothing is loaded past this opening yet: a dark board just inside it, for the haze to lie on
    let stops = 0
    const stop = (o, n, from) => {
      if (!o) {
        const m = this.boards[stops++]
        if (!m) return
        const up = n.cy > from.cy
        m.position.set((n.cx + .5) * CELL - O[0], (up ? n.cy : from.cy) * DECK + (up ? .12 : -.12),
          (n.cz + .5) * CELL - O[2])
        m.rotation.set(Math.PI / 2, 0, 0)
        m.scale.set(2, 2, 1)
        m.visible = true
        return
      }
      const c = n.id === o.ra?.id ? o.a : o.b
      const x = o.ax === 'x'
      const s = Math.sign(x ? (c[0] + .5) * CELL - o.p[0] : (c[2] + .5) * CELL - o.p[2]) * .2
      const m = this.boards[stops++]
      if (!m) return
      m.position.set(o.p[0] - O[0] + (x ? s : 0), o.p[1] - O[1] + o.h / 2, o.p[2] - O[2] + (x ? 0 : s))
      m.rotation.set(0, x ? Math.PI / 2 : 0, 0)
      m.scale.set(o.w + 2, o.h + 1,
        1) /* wide enough to be looked at along the wall: past its edge there is nothing at all */
      m.visible = true
    }
    const seen = this.through(cam, this.seen ||= new Map(), stop, .3)
    for (const id of seen.keys()) vis.add(id)
    for (let i = stops; i < this.boards.length; i++) this.boards[i].visible = false
    let tris = 0
    for (const d of this.rooms.values()) {
      d.mesh.visible = vis.has(d.id)
      if (d.mesh.visible && !d.mesh.shown) this.R.send.finish(d.mesh.geometry)
      if (d.mesh.visible && draw) this.trim(d.mesh, seen.get(d.id), vp)
      for (const t of d.turns) {
        if ((t.mesh.visible = d.mesh.visible) && t.v !== 'glass') {
          t.mesh.rotation[t.ax] = t.v === 'deck'
            ? needle(this.deck ?? d.room.cy)
            : t.v === 'swing'
            ? Math.sin(this.R.time * 3.1416 + t.p[0] * 3) * .13
            : this.R.time * .11 * t.v % 6.2832
        }
      }
      if (d.water) d.water.visible = d.mesh.visible
      if (d.mesh.visible) {
        tris += d.tris
        d.mesh.shown = true
      }
    }
    this.tris = tris
    for (const o of this.doors.values()) {
      if (o.mesh) {
        o.mesh.visible = (vis.has(o.ra?.id) || vis.has(o.rb?.id)) && (!draw || this.glimpsed(o, cam))
      }
    }
  }

  // a door leaf in a room in view, but is it in the part of it he sees? A ball round it, with 40 cm to spare for the
  // shadow it throws in the light of his lamp
  glimpsed(o, cam) {
    const s = o.mesh.geometry.boundingSphere
    const c = s.center
    const p = o.mesh.position
    const m = cam.matrixWorldInverse.elements
    const e = cam.projectionMatrix.elements
    const r = s.radius + .4
    const q = o.mesh.rotation.y
    const C = Math.cos(q)
    const S = Math.sin(q)
    const X = p.x + C * c.x + S * c.z
    const Y = p.y + c.y
    const Z = p.z - S * c.x + C * c.z
    if (o.kind === 'fan') return true
    const x = m[0] * X + m[4] * Y + m[8] * Z + m[12]
    const y = m[1] * X + m[5] * Y + m[9] * Z + m[13]
    const z = -(m[2] * X + m[6] * Y + m[10] * Z + m[14])
    if (z < -r) return false
    for (let i = 0; i < 2; i++) {
      const b = this.seen.get(i ? o.rb?.id : o.ra?.id)
      if (!b) continue
      const k0 = b[0] / e[0]
      const k1 = b[2] / e[0]
      const k2 = b[1] / e[5]
      const k3 = b[3] / e[5]
      if (k0 * z - x < r * Math.hypot(1, k0) && x - k1 * z < r * Math.hypot(1, k1) &&
        k2 * z - y < r * Math.hypot(1, k2) && y - k3 * z < r * Math.hypot(1, k3))
      {
        return true
      }
    }
    return false
  }

  // The runs of triangles in a room that can show up inside this part of the screen. Small gaps are drawn along, so
  // there are never many runs.
  trim(m, r, v, key = 'runs') {
    const O = inView(m.boxes, m.fine, m.position, r, v, m.geometry.index.count, m[key] ||= [])
    const put = (L, i, s, e) => {
      const q = L[i] ||= { start: 0, count: 0 }
      q.start = s
      q.count = e - s
    }
    // the few surfaces that are drawn once more in full, as far as they are in view
    if (key === 'runs' && m.geometry.rare) {
      const X = m.rare ||= []
      let k = 0
      for (const q of m.geometry.rare) {
        for (const o of O) {
          const a = Math.max(q.start, o.start)
          const b = Math.min(q.start + q.count, o.start + o.count)
          if (b > a) {
            put(X, k, a, b)
            X[k++].hole = q.hole
          }
        }
      }
      X.length = k
    }
  }

  // Rooms in view that reach past the light grid: how bright they are at the near and the far end of that piece, from
  // their own lamps. What a lamp gives fades along the room, and a little less than a third comes back from the walls
  // each time
  beyond(p) {
    const L = []
    const near = new Set(this.R.lamps.slice(0, this.R.lamps.near))
    const E = 21
    const P = this.R.env.power
    const T = this.R.time % 3600
    for (const id of this.visible) {
      const d = this.rooms.get(id)
      if (!d || Math.max(d.hi[0] - p[0], p[0] - d.lo[0], d.hi[2] - p[2], p[2] - d.lo[2]) < E) {
        continue
      }
      const [W, H, D] = d.size
      const ax = D > W ? 2 : 0
      const girth = 2 * ((ax ? W : D) + H)
      const sky = d.room.type === 'station' ? .4 : 0
      const at = v => {
        const c = this.R.env.sky.map(q => q * sky)
        for (const l of d.lampsW) {
          if (l.sense && !l.s || l.idle) continue
          const k = flick(l.s, T) * (l.c[1] > l.c[0] * 2 || l.s === FLAME ? 1 : P) * (l.r > 5 ? 3.2 : 1.1) * 12.57 /
            girth * Math.exp(-Math.abs(l.p[ax] - v) / SPREAD) / SPREAD / 2 * (near.has(l) ? .3 : .9)
          for (let j = 0; j < 3; j++) c[j] += l.c[j] * k
        }
        return c
      }
      const add = (a, b) => {
        const lo = [...d.lo]
        const hi = [...d.hi]
        lo[ax] = Math.max(lo[ax], a)
        hi[ax] = Math.min(hi[ax], b)
        if (hi[ax] > lo[ax]) {
          L.push({ lo, hi, ax, c0: at(lo[ax]), c1: at(hi[ax]),
            q: Math.min(Math.abs(lo[ax] - p[ax]), Math.abs(hi[ax] - p[ax])) })
        }
      }
      if (Math.max(d.hi[2 - ax] - p[2 - ax], p[2 - ax] - d.lo[2 - ax]) > E) {
        add(-1e9, 1e9)
      } else {
        add(-1e9, p[ax] - E)
        add(p[ax] + E, 1e9)
      }
    }
    this.R.beyond = L.sort((a, b) => a.q - b.q).slice(0, 8)
  }

  // Does what this lamp lights show up in the part of the picture (rect) where its room is seen? Both the ball it
  // reaches and the box of its room must.
  shows(l, rect) {
    const c = this.R.camera
    const m = c.matrixWorldInverse.elements
    const O = this.R.O
    const ty = 1 / c.projectionMatrix.elements[5]
    const tx = 1 / c.projectionMatrix.elements[0]
    const P = .04
    const r = l.r + .15
    const p = l.p
    // the four sides of rect, as slopes seen from the camera
    const k0 = (rect[0] - P) * tx
    const k1 = (rect[2] + P) * tx
    const k2 = (rect[1] - P) * ty
    const k3 = (rect[3] + P) * ty
    {
      const X = p[0] - O[0]
      const Y = p[1]
      const Z = p[2] - O[2]
      const x = m[0] * X + m[4] * Y + m[8] * Z + m[12]
      const y = m[1] * X + m[5] * Y + m[9] * Z + m[13]
      const z = -(m[2] * X + m[6] * Y + m[10] * Z + m[14])
      if (z < -r || k0 * z - x > r * Math.hypot(1, k0) || x - k1 * z > r * Math.hypot(1, k1) ||
        k2 * z - y > r * Math.hypot(1, k2) || y - k3 * z > r * Math.hypot(1, k3))
      {
        return false
      }
    }
    const lo = l.lo
    const hi = l.hi
    let front = false
    let all = 15
    for (let i = 0; i < 8; i++) {
      const X = (i & 1 ? Math.min(hi[0], p[0] + r) : Math.max(lo[0], p[0] - r)) - O[0]
      const Y = i & 2 ? Math.min(hi[1], p[1] + r) : Math.max(lo[1], p[1] - r)
      const Z = (i & 4 ? Math.min(hi[2], p[2] + r) : Math.max(lo[2], p[2] - r)) - O[2]
      const x = m[0] * X + m[4] * Y + m[8] * Z + m[12]
      const y = m[1] * X + m[5] * Y + m[9] * Z + m[13]
      const z = -(m[2] * X + m[6] * Y + m[10] * Z + m[14])
      if (z > 0) front = true
      // all: sides that every corner so far lies beyond
      all &= (k0 * z - x > 0 ? 1 : 0) | (x - k1 * z > 0 ? 2 : 0) | (k2 * z - y > 0 ? 4 : 0) | (y - k3 * z > 0 ? 8 : 0)
    }
    return front && !all
  }

  // Surfaces can only be lit by a few lights at once (R.t.all). Who gets a place: ceiling lamps he can see the light of
  // keep `keep` places, so that doorways stay lit, and the rest go to whatever is nearest, lamp or plant.
  // His own room comes first. A light whose shine has been outside the picture for HOLD seconds gives its place up. A
  // lamp lights nothing outside its own room, so rooms out of sight take none.
  // Does more light than `least` from the other lamps of the room arrive at l? The same falloff as in uber(), and
  // nothing standing in between
  reaches(d, l, least) {
    let sum = 0
    for (const o of d.lampsW) {
      if (o === l || o.strip || o.moving || !o.s || o.s >= 1.5 && o.s !== FLAME) continue
      const v = [0, 1, 2].map(i => o.p[i] - l.p[i])
      const d2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]
      const w = 1 - d2 * d2 / o.r ** 4
      if (w <= 0) continue
      const e = (o.c[0] * .3 + o.c[1] * .6 + o.c[2] * .1) *
        (o.c[1] > o.c[0] * 2 || o.s === FLAME ? 1 : this.R.env.power) * (o.r > 5 ? 3.2 : 1.1) * w * w / (d2 + .12)
      if (e < .01) continue
      const n = Math.sqrt(d2)
      if (n > .5 && this.ray(l.p, v.map(q => q / n), n - .35)[1]) continue
      if ((sum += e) > least) return true
    }
    return false
  }

  collectLamps(p) {
    const L = []
    const T = this.R.time
    const dt = Math.min(.1, Math.max(0, T - (this.lampT ?? T)))
    const turn = this.lampN = (this.lampN || 0) + 1
    const t = this.R.t
    this.lampT = T
    for (const d of this.rooms.values()) {
      const v = this.visible.has(d.id)
      if (!v &&
        Math.hypot(Math.max(d.lo[0] - p[0], 0, p[0] - d.hi[0]), Math.max(d.lo[2] - p[2], 0, p[2] - d.hi[2])) > 32)
      {
        if (!d.unlit) {
          d.unlit = true
          for (const l of d.lampsW) {
            l.f = 0
            l.show = false
          }
        }
        continue
      } /* too far off for any of its lamps to count */
      d.unlit = false
      const c = d === this.rooms.get(this.cur?.id)
      const fresh = v && d.inSight !== turn - 1
      const rect = this.seen?.get(d.id) || [-1, -1, 1, 1]
      if (v) d.inSight = turn
      for (const l of d.lampsW) {
        if (fresh || !v) l.f = 0
        const q = Math.hypot(l.p[0] - p[0], l.p[1] - p[1] - 1, l.p[2] - p[2])
        if (q > 30 || l.sense && !l.s) {
          l.f = 0
          l.show = false
          continue
        }
        // a line of light in a wall is only worth a lamp where little other light reaches it. Asked twice a second
        if (l.strip) {
          if (fresh || !(l.next > T && l.next < T + 1)) {
            l.next = T + .4 + luck.f() * .2
            l.idle = this.reaches(d, l, l.idle ? .1 : .15)
          }
          if (l.idle && (!l.f || !v)) {
            l.f = 0
            l.show = false
            continue
          }
        }
        const was = l.show
        l.show = v && this.shows(l, rect)
        if (l.show) l.last = T
        l.now = fresh || l.show && !was && !l.f
        const away = l.idle || !l.show && T - (l.last ?? -99) > HOLD
        l.k = q + (v ? 0 : 40) - (c ? 5 : 0) - l.r * .4 - (l.sense && c ? 40 : 0)
        l.v = v
        l.away = away
        l.i = flick(l.s, T % 3600) * (l.c[1] > l.c[0] * 2 || l.s === FLAME ? 1 : this.R.env.power) *
          (l.r > 5 ? 3.2 : 1.1)
        L.push(l)
      }
    }
    const k = (a, b) => a.k - b.k
    const stay = l => l.k - (l.f ? l.r > SOFT ? 2.5 : 1.5 : 0)
    const near1 = (a, b) => stay(a) - stay(b)
    const lit = L.filter(l => l.v && l.s)
    const big = lit.filter(l => l.r > SOFT && !l.away).sort(near1).slice(0, t.lamps)
    const small = lit.filter(l => l.r <= SOFT && !l.away && l.k < t.reach).sort(near1)
    const keep = Math.min(big.length, Math.ceil(t.all * .4))
    const pick = new Set([...big.slice(0, keep), ...[...big.slice(keep), ...small].sort(near1).slice(0, t.all - keep)])
    // ceiling lamps are on or off
    const A = big.filter(l => pick.has(l))
    const want = new Set(small.filter(l => pick.has(l)))
    const n = want.size
    for (const l of L) {
      if (l.r > SOFT) l.f = 0
    }
    for (const l of A) l.f = l.w = 1
    // Smaller ones fade in and out (GLOW seconds) and wait until a place is free. One whose shine only now comes into
    // the picture is lit already, and may overlap with up to two that are on their way out
    // nobody sees this one go
    for (const l of L) {
      if (l.r <= SOFT && !l.show && !want.has(l)) l.f = 0
    }
    const B = L.filter(l => l.f && l.r <= SOFT && l.v && l.s).slice(0, 20 - A.length)
    for (const l of want) {
      if (!l.f && A.length + B.length < t.all + (l.now ? 2 : 0) && A.length + B.length < 20) {
        l.f = l.now ? 1 : 1e-3
        B.push(l)
      }
    }
    for (const l of B) {
      if (!l.now) {
        l.f = want.has(l) ? Math.min(1, l.f + dt / GLOW) : Math.max(0, l.f - dt / GLOW)
      }
      l.w = l.f * l.f * (3 - 2 * l.f) * Math.min(1, Math.max(0, (t.reach - l.k) / 3))
    }
    const near = new Set([...A, ...B])
    this.R.lamps = [...near, ...L.filter(l => !near.has(l)).sort(k)].slice(0, 24)
    this.R.lamps.near = near.size
    this.budget = { near, want, all: t.all, lamps: t.lamps, keep, reach: t.reach } /* for lightinfo.js */
    this.beyond(p)
  }

  // Animals and loose bits are drawn a kind at a time. A kind with nobody in or right beside a room in view, or only
  // behind his back, is left out, once it is certain what is in view
  herds() {
    const O = this.R.O
    const V = this.inview ||= []
    V.length = 0
    for (const id of this.visible) {
      const d = this.rooms.get(id)
      if (d) V.push(d)
    }
    if (!V.length) return
    // the third column points backwards. His lamp shines forwards, so what is well behind him throws no shadow he could
    // see
    const M = this.R.camera.matrixWorld.elements
    const back = M[8] * M[12] + M[9] * M[13] + M[10] * M[14] + 3
    for (const h of this.R.herds || []) {
      const n = h.g.instanceCount
      if (!n || !h.mesh.visible && !h.away) continue
      const A = h.ip.array
      let on = false
      for (let i = 0; i < n && !on; i++) {
        if (M[8] * A[i * 4] + M[9] * A[i * 4 + 1] + M[10] * A[i * 4 + 2] > back) continue
        const x = A[i * 4] + O[0]
        const y = A[i * 4 + 1] + O[1]
        const z = A[i * 4 + 2] + O[2]
        for (const d of V) {
          if (x > d.lo[0] - 1 && x < d.hi[0] + 1 && z > d.lo[2] - 1 && z < d.hi[2] + 1 && y < d.hi[1] + 1 &&
            y > d.lo[1] - (d.room.open ? 60 : 1))
          {
            on = true
            break
          }
        }
      }
      h.mesh.visible = on
      h.away = !on
      if (on && h.crowd && h.fresh && this.few !== false) {
        h.fresh = false
        this.inSight(h, V)
        if (!h.g.instanceCount) {
          h.mesh.visible = false
          h.away = true
        }
      }
    }
  }

  // Of the kinds marked `crowd` (their list is written anew in every picture) only the ones he can see: in the part of
  // the picture where their room shows, or so close that his lamp could throw their shadow into it. The rest are moved
  // out of the list for this picture; sync() writes it anew in the next
  inSight(h, V) {
    const A = h.ip.array
    const B = h.ia.array
    const n = h.g.instanceCount
    const O = this.R.O
    const m = this.R.camera.matrixWorldInverse.elements
    const e = this.R.camera.projectionMatrix.elements
    const R = h.reach
    let c = 0
    for (let i = 0; i < n; i++) {
      const k = i * 4
      const X = A[k]
      const Y = A[k + 1]
      const Z = A[k + 2]
      const x = m[0] * X + m[4] * Y + m[8] * Z + m[12]
      const y = m[1] * X + m[5] * Y + m[9] * Z + m[13]
      const z = -(m[2] * X + m[6] * Y + m[10] * Z + m[14])
      let on = x * x + y * y + z * z < 16
      if (!on && z > -R) {
        for (const d of V) {
          const b = this.seen.get(d.id)
          const w = X + O[0]
          const v = Y + O[1]
          const u = Z + O[2]
          if (!b || w < d.lo[0] - 1 || w > d.hi[0] + 1 || u < d.lo[2] - 1 || u > d.hi[2] + 1 || v > d.hi[1] + 1 ||
            v < d.lo[1] - (d.room.open ? 60 : 1))
          {
            continue
          }
          const k0 = b[0] / e[0]
          const k1 = b[2] / e[0]
          const k2 = b[1] / e[5]
          const k3 = b[3] / e[5]
          if (k0 * z - x < R * Math.hypot(1, k0) && x - k1 * z < R * Math.hypot(1, k1) &&
            k2 * z - y < R * Math.hypot(1, k2) && y - k3 * z < R * Math.hypot(1, k3))
          {
            on = true
            break
          }
        }
      }
      if (!on) continue
      if (c < i) {
        const q = c * 4
        A.copyWithin(q, k, k + 4)
        B.copyWithin(q, k, k + 4)
      }
      c++
    }
    h.g.instanceCount = c
  }

  // the loaded rooms he could touch something in: the one he is in and those beside it
  collidersNear(p, c = this.cur, out = []) {
    out.length = 0
    if (!c) return out
    let d = this.rooms.get(c.id)
    if (d) out.push(d)
    for (const [, r] of this.others(c)) {
      if (r && (d = this.rooms.get(r.id)) && !out.includes(d)) out.push(d)
    }
    const G = this.gaps?.get(c.id)
    if (G) {
      for (const r of G) {
        if ((d = this.rooms.get(r.id)) && !out.includes(d)) {
          out.push(d) /* through a broken window */
        }
      }
    }
    return out
  }

  // the box round everything solid in a room, and at least the room itself: what a crane carries about stays in there
  bounds(d) {
    const c = d.colliders
    if (d.around?.of === c) return d.around
    const b = [d.org[0], d.org[1], d.org[2], d.org[0] + d.size[0], d.org[1] + d.size[1], d.org[2] + d.size[2]]
    for (let i = 0; i < c.length; i += 6) {
      for (let k = 0; k < 3; k++) {
        if (c[i + k] + d.org[k] < b[k]) b[k] = c[i + k] + d.org[k]
        if (c[i + k + 3] + d.org[k] > b[k + 3]) b[k + 3] = c[i + k + 3] + d.org[k]
      }
    }
    b.of = c
    return d.around = b
  }

  // Called some fifty times per picture, by him and by everything that moves: nothing is made here that is not handed
  // back
  solid(p, rad, y0, y1, out, room) { // gather AABBs overlapping an expanded box
    out.length = 0
    const x0 = p[0] - rad
    const x1 = p[0] + rad
    const z0 = p[2] - rad
    const z1 = p[2] + rad
    for (const d of this.collidersNear(p, room, this.close)) {
      const B = this.bounds(d)
      if (x1 <= B[0] || x0 >= B[3] || z1 <= B[2] || z0 >= B[5] || y1 <= B[1] || y0 >= B[4]) {
        continue
      }
      const c = d.colliders
      const U = d.rounds
      const ox = d.org[0]
      const oy = d.org[1]
      const oz = d.org[2]
      for (let i = 0, k = 0; i < c.length; i += 6, k++) {
        const b = c[i + 1] + oy
        const g = c[i + 4] + oy
        if (y1 <= b || y0 >= g) continue
        const a = c[i] + ox
        const f = c[i + 3] + ox
        const R = U[k]
        if (!R && (x1 <= a || x0 >= f)) continue
        const e = c[i + 2] + oz
        const h = c[i + 5] + oz
        if (R) {
          if (Math.hypot(p[0] - (a + f) / 2, p[2] - (e + h) / 2) < R + rad) {
            out.push([a, b, e, f, g, h, R])
          }
        } else if (z1 > e && z0 < h) out.push([a, b, e, f, g, h])
      }
    }
    for (const o of this.doors.values()) {
      if (o.leaf && (o.t < .9 || o.big)) {
        const q = o.p
        const w = o.w / 2 + .3
        if (x1 < q[0] - w || x0 > q[0] + w || z1 < q[2] - w || z0 > q[2] + w || y1 <= q[1] || y0 >= q[1] + o.h) {
          continue
        }
        const b = this.box(o)
        if (x1 > b[0] && x0 < b[3] && z1 > b[2] && z0 < b[5] && y1 > b[1] && y0 < b[4]) {
          out.push(b)
        }
      }
    }
    return out
  }

  ray(o, d, max) { // nearest collider hit: [t, normal]
    let best = max
    let n = null
    const [ox, oy, oz] = o
    const [dx, dy, dz] = d
    const ix = 1 / (dx || 1e-9)
    const iy = 1 / (dy || 1e-9)
    const iz = 1 / (dz || 1e-9)
    const test = (ax, ay, az, bx, by, bz) => { // one box
      let t0 = 0
      let t1 = best
      let k = -1
      let u = (ax - ox) * ix
      let v = (bx - ox) * ix
      let q
      if (u > v) {
        q = u
        u = v
        v = q
      }
      if (u > t0) {
        t0 = u
        k = 0
      }
      if (v < t1) t1 = v
      if (t0 > t1) return
      u = (ay - oy) * iy
      v = (by - oy) * iy
      if (u > v) {
        q = u
        u = v
        v = q
      }
      if (u > t0) {
        t0 = u
        k = 1
      }
      if (v < t1) t1 = v
      if (t0 > t1) return
      u = (az - oz) * iz
      v = (bz - oz) * iz
      if (u > v) {
        q = u
        u = v
        v = q
      }
      if (u > t0) {
        t0 = u
        k = 2
      }
      if (v < t1) t1 = v
      if (t0 > t1) return
      if (k >= 0 && t0 < best) {
        best = t0
        n = [0, 0, 0]
        n[k] = -Math.sign(d[k])
      }
    }
    // does it touch this room at all
    const cross = b => {
      let t0 = 0
      let t1 = best
      let u = (b[0] - ox) * ix
      let v = (b[3] - ox) * ix
      t0 = Math.max(t0, Math.min(u, v))
      t1 = Math.min(t1, Math.max(u, v))
      u = (b[1] - oy) * iy
      v = (b[4] - oy) * iy
      t0 = Math.max(t0, Math.min(u, v))
      t1 = Math.min(t1, Math.max(u, v))
      u = (b[2] - oz) * iz
      v = (b[5] - oz) * iz
      return Math.max(t0, Math.min(u, v)) <= Math.min(t1, Math.max(u, v))
    }
    const drum = (y0, y1, x, z, R) => {
      const u = ox - x
      const v = oz - z
      const A = dx * dx + dz * dz
      const B = u * dx + v * dz
      const C = u * u + v * v - R * R
      if (A > 1e-9 && C > 0) {
        const q = B * B - A * C
        if (q < 0) return
        const t = (-B - Math.sqrt(q)) / A
        const y = oy + dy * t
        if (t > 0 && t < best && y > y0 && y < y1) {
          best = t
          n = [(u + dx * t) / R, 0, (v + dz * t) / R]
          return
        }
      }
      const t = ((dy < 0 ? y1 : y0) - oy) / (dy || 1e-9)
      if (t > 0 && t < best && Math.hypot(u + dx * t, v + dz * t) < R) {
        best = t
        n = [0, -Math.sign(dy), 0]
      }
    }
    for (const r of this.collidersNear(o, this.cur, this.close)) {
      const c = r.colliders
      const U = r.rounds
      const gx = r.org[0]
      const gy = r.org[1]
      const gz = r.org[2]
      if (cross(this.bounds(r))) {
        for (let i = 0, k = 0; i < c.length; i += 6, k++) {
          if (U[k]) {
            drum(c[i + 1] + gy, c[i + 4] + gy, (c[i] + c[i + 3]) / 2 + gx, (c[i + 2] + c[i + 5]) / 2 + gz, U[k])
          } else {
            test(c[i] + gx, c[i + 1] + gy, c[i + 2] + gz, c[i + 3] + gx, c[i + 4] + gy, c[i + 5] + gz)
          }
        }
      }
      const H = gy + r.size[1]
      test(gx, H, gz, gx + r.size[0], H + .3, gz + r.size[2])
    }
    for (const q of this.doors.values()) {
      if (q.leaf && q.t < .9) {
        const w = q.w / 2 + .3
        const x = q.p[0] - ox
        const z = q.p[2] - oz
        if (dx > 0 ? x + w < 0 || x - w > dx * best : x - w > 0 || x + w < dx * best) continue
        if (dz > 0 ? z + w < 0 || z - w > dz * best : z - w > 0 || z + w < dz * best) continue
        const b = this.box(q)
        test(b[0], b[1], b[2], b[3], b[4], b[5])
      }
    }
    return [best, n]
  }
}
