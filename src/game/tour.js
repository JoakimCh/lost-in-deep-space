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
const S = .2
const RAD = .33

const turn = (a, b) => {
  const d = (b - a + Math.PI) % (Math.PI * 2)
  return (d < 0 ? d + Math.PI * 2 : d) - Math.PI
}

export class Tour {
  constructor(game) {
    this.g = game
    this.on = false
  }

  start() {
    const g = this.g
    const P = g.pl
    if (this.on || !g.w.cur || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    this.home = { room: g.w.cur, p: [...P.p], yaw: P.yaw, pitch: P.pitch, lamp: g.lampOn, inId: g.inId,
      doors: { ...g.save.doors } }
    this.on = true
    this.way = []
    this.path = []
    this.seen = new Map()
    this.last = g.w.cur.id
    this.rest = 2.5
    this.stuck = 0
    this.want = P.yaw
    this.near = this.around()
    g.fadeTo = .1
  }

  stop() { // true if his own room is there already
    const g = this.g
    const P = g.pl
    const h = this.home
    if (!this.on) return true
    this.on = false
    g.save.doors = h.doors
    for (const o of g.w.doors.values()) {
      if (o.leaf && o.kind !== 'fan') {
        o.target = h.doors[o.key] ?? (this.opened?.has(o.key) ? 0 : o.target)
      }
    }
    this.opened = null
    P.p = [...h.p]
    P.v = [0, 0, 0]
    P.yaw = h.yaw
    P.pitch = h.pitch
    P.h = 1.68
    P.crouch = false
    g.lampOn = h.lamp
    g.inId = h.inId
    g.w.cur = h.room
    return g.w.rooms.has(h.room.id)
  }

  fit(r) {
    return r && !SKIP.has(r.type) && !r.nest && !r.lair && !r.den && !r.sealed && !wetRoom(r) && !r.infest
  }

  next(r) { // [the room behind a door, the door] for every door one can simply walk through
    return doorsOf(r).filter(d =>
      OPEN.has(d.kind) && !d.lock && !d.dead && !d.tram && d.a[1] === d.b[1] && d.a[1] === r.cy
    ).map(d => {
      const p = roomAt(...d.a)
      const q = roomAt(...d.b)
      return [p?.id === r.id ? q : p, d]
    }).filter(([q]) => q && q.id !== r.id && this.fit(q))
  }

  spread(from, far) {
    const M = new Map([[from.id, { r: from, n: 0 }]])
    const Q = [from]
    for (const r of Q) {
      const m = M.get(r.id)
      if (m.n >= far) continue
      for (const [q, d] of this.next(r)) {
        if (!M.has(q.id)) {
          M.set(q.id, { r: q, n: m.n + 1, by: r, d })
          Q.push(q)
        }
      }
    }
    return M
  }

  around() {
    return this.spread(this.home.room, FAR)
  }

  choose() { // which room next: worth seeing, not seen lately, not too far
    const here = this.g.w.cur
    if (!here) return
    const M = this.spread(here, FAR)
    let best = null
    let top = -1
    for (const { r, n } of M.values()) {
      if (!n || !this.near.has(r.id)) continue
      const v = (SIGHTS[r.type] ?? (r.type === 'corridor' ? .05 : 1)) * (this.seen.has(r.id) ? .04 : 1) * luck.f() /
        (2 + n * .35)
      if (v > top) {
        top = v
        best = r
      }
    }
    if (!best) return
    this.way = []
    for (let m = M.get(best.id); m.by; m = M.get(m.by.id)) {
      this.way.unshift({ d: m.d, from: m.by, to: m.r })
    }
    this.goal = best
  }

  // Steps through a room round whatever stands in it: from where he is to a point, over a grid of 20 cm. Returns the
  // corners, or null
  route(d, to) {
    const P = this.g.pl.p
    const [W, , Z] = d.size
    const o = d.org
    const nx = Math.ceil(W / S)
    const nz = Math.ceil(Z / S)
    const C = d.colliders
    const no = new Uint8Array(nx * nz)
    if (nx * nz > 90000) return null
    for (let i = 0; i < C.length; i += 6) {
      if (C[i + 4] < .42 || C[i + 1] > 1.75) continue
      for (let z = Math.max(0, Math.floor((C[i + 2] - RAD) / S)); z < Math.min(nz, (C[i + 5] + RAD) / S); z++) {
        for (let x = Math.max(0, Math.floor((C[i] - RAD) / S)); x < Math.min(nx, (C[i + 3] + RAD) / S); x++) {
          const px = (x + .5) * S
          const pz = (z + .5) * S
          const a = Math.max(C[i] - px, 0, px - C[i + 3])
          const b = Math.max(C[i + 2] - pz, 0, pz - C[i + 5])
          if (a * a + b * b < RAD * RAD) no[z * nx + x] = 1
        }
      }
    }
    const free = p => {
      const x0 = Math.floor((p[0] - o[0]) / S)
      const z0 = Math.floor((p[2] - o[2]) / S)
      let best = -1
      let l = 40
      for (let a = -5; a <= 5; a++) {
        for (let b = -5; b <= 5; b++) {
          const x = x0 + a
          const z = z0 + b
          const k = a * a + b * b
          if (k < l && x >= 0 && z >= 0 && x < nx && z < nz && !no[z * nx + x]) {
            l = k
            best = z * nx + x
          }
        }
      }
      return best
    }
    const a = free(P)
    const b = free(to)
    if (a < 0 || b < 0) return null
    const by = new Int32Array(nx * nz).fill(-1)
    const Q = [b]
    by[b] = b
    for (let h = 0; h < Q.length && by[a] < 0; h++) {
      const i = Q[h]
      const x = i % nx
      const z = (i / nx) | 0
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const p = x + u
        const q = z + v
        const j = q * nx + p
        if (p < 0 || q < 0 || p >= nx || q >= nz || no[j] || by[j] >= 0 ||
          u && v && (no[z * nx + p] || no[q * nx + x]))
        {
          continue
        }
        by[j] = i
        Q.push(j)
      }
    }
    if (by[a] < 0) return null
    const L = []
    for (let i = a; i !== b; i = by[i]) L.push(i)
    L.push(b)
    // only the corners that are needed
    const see = (i, j) => {
      const x = i % nx
      const z = (i / nx) | 0
      const u = j % nx - x
      const v = ((j / nx) | 0) - z
      const n = Math.ceil(Math.hypot(u, v) * 2) || 1
      for (let k = 0; k <= n; k++) {
        if (no[Math.round(z + v * k / n) * nx + Math.round(x + u * k / n)]) return false
      }
      return true
    }
    const out = []
    let k = 0
    while (k < L.length - 1) {
      let j = Math.min(L.length - 1, k + 90)
      while (j > k + 1 && !see(L[k], L[j])) j--
      k = j
      out.push([o[0] + (L[k] % nx + .5) * S, 0, o[2] + (((L[k] / nx) | 0) + .5) * S])
    }
    return out
  }

  door(d, r) { // the middle of a doorway, half a metre inside room r, and half a metre beyond it
    const a = d.a
    const b = d.b
    const m = [(a[0] + b[0] + 1) * CELL / 2, 0, (a[2] + b[2] + 1) * CELL / 2]
    const s = roomAt(...a)?.id === r.id ? 1 : -1
    const u = [Math.sign(b[0] - a[0]) * s, 0, Math.sign(b[2] - a[2]) * s]
    return [-.75, .75].map(k => m.map((v, i) => v + u[i] * k))
  }

  spotIn(d) { // where the room is seen best from: well inside the door, towards the free side
    const [W, , Z] = d.size
    const o = d.org
    const P = this.g.pl.p
    const m = [o[0] + W / 2, 0, o[2] + Z / 2]
    const l = Math.hypot(m[0] - P[0], m[2] - P[2]) || 1
    const k = Math.min(1, Math.max(2.2 / l, .45))
    return [P[0] + (m[0] - P[0]) * k, 0, P[2] + (m[2] - P[2]) * k]
  }

  step(dt) { // what the player would do with his hands: { x, y, run }, and where he looks
    const g = this.g
    const P = g.pl
    const w = g.w
    const here = w.cur
    const d = here && w.rooms.get(here.id)
    const none = { x: 0, y: 0 }
    if (!d) return none
    // the flashlight when the picture itself is dark, and off again some way into the next room
    {
      const l = g.R.lum ?? .03
      this.dim = l < .008
        ? (this.dim || 0) + dt
        : l > .075
        ? 0
        : Math.max(0, Math.min(this.dim || 0, 3) - (this.lit === here.id ? 0 : dt * .4))
      if (!g.lampOn && this.dim > 1.2) {
        g.lampOn = true
        this.lit = here.id
        this.dim = 3
      } else if (g.lampOn && this.dim <= 0) g.lampOn = false
    }
    if (here.id !== this.last) {
      this.last = here.id
      this.seen.set(here.id, 1)
      if (this.seen.size > 14) this.seen.delete(this.seen.keys().next().value)
    }
    P.pitch += (-.05 + .05 * Math.sin(g.t * .29) + (this.rest > 0 && here.h > 1 ? .16 : 0) - P.pitch) *
      Math.min(1, dt * .8)
    const look = (yaw, fast) => {
      const q = turn(P.yaw, yaw)
      this.spin = (this.spin || 0) + (Math.max(-fast, Math.min(fast, q * 1.7)) - (this.spin || 0)) * Math.min(1, dt * 3)
      P.yaw += this.spin * dt
    }
    if (this.rest > 0) {
      this.rest -= dt
      look(this.want + .55 * Math.sin(g.t * .33), .45)
      return none
    }
    if (!this.path.length) { // where to
      const s = this.way[0]
      if (s && s.to.id === here.id) {
        this.way.shift()
        return none
      }
      if (s && s.from.id !== here.id) {
        this.way = []
        return none
      }
      if (!s) {
        if (this.goal && this.goal.id === here.id && !this.looked) {
          this.looked = 1
          const L = this.route(d, this.spotIn(d))
          if (L) {
            this.path = L
            this.after = 1
            return none
          }
        }
        this.looked = 0
        this.goal = null
        this.choose()
        if (!this.way.length) {
          this.rest = 6
          this.want = P.yaw + 1.5
        }
        return none
      }
      const [inside, beyond] = this.door(s.d, here)
      const L = this.route(d, inside)
      if (!L) {
        this.seen.set(this.goal?.id, 1)
        this.way = []
        this.goal = null
        if (++this.stuck > 6) this.back()
        return none
      }
      this.path = [...L, inside, beyond]
      this.gate = s.d.key
    }
    if (this.gate) {
      const o = w.doors.get(this.gate)
      if (o?.leaf && o.target < .5 && Math.hypot(o.p[0] - P.p[0], o.p[2] - P.p[2]) < 2.6) {
        ;(this.opened ||= new Set()).add(o.key)
        if (!w.toggle(o)) {
          this.path = []
          this.way = []
          this.seen.set(this.goal?.id, 1)
          this.goal = this.gate = null
          return none
        }
      }
    }
    const t = this.path[0]
    const x = t[0] - P.p[0]
    const z = t[2] - P.p[2]
    const l = Math.hypot(x, z)
    if (l < .22) {
      this.path.shift()
      if (!this.path.length) {
        this.gate = null
        if (this.after) {
          this.after = 0
          this.rest = 6 + luck.f() * 3
          const [W, , Z] = d.size
          const a = Math.atan2(P.p[0] - d.org[0] - W / 2, P.p[2] - d.org[2] - Z / 2)
          this.want = Math.hypot(P.p[0] - d.org[0] - W / 2, P.p[2] - d.org[2] - Z / 2) > 1.2 ? a : P.yaw
        }
      }
      return none
    }
    {
      this.t = (this.t || 0) + dt
      if (this.t > 2.5) {
        const m = this.mark
        this.t = 0
        this.mark = [...P.p]
        if (m && Math.hypot(m[0] - P.p[0], m[2] - P.p[2]) < .15) {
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
    let ax = x
    let az = z
    let left = 2.2
    for (let i = 0, p = P.p; i < this.path.length; i++) {
      const q = this.path[i]
      const k = Math.hypot(q[0] - p[0], q[2] - p[2])
      if (k >= left) {
        ax = p[0] + (q[0] - p[0]) * left / k - P.p[0]
        az = p[2] + (q[2] - p[2]) * left / k - P.p[2]
        break
      }
      left -= k
      ax = q[0] - P.p[0]
      az = q[2] - P.p[2]
      p = q
    }
    const yaw = Math.hypot(ax, az) > .5 ? Math.atan2(-ax, -az) : P.yaw
    look(yaw + .1 * Math.sin(g.t * .47), 1.3)
    const slow = .62 * Math.max(.3, Math.cos(Math.min(1.4, Math.abs(turn(P.yaw, yaw)))))
    const c = Math.cos(P.yaw)
    const s = Math.sin(P.yaw)
    const u = x / l * slow
    const v = z / l * slow
    return { x: c * u - s * v, y: -s * u - c * v }
  }

  // lost his way: in the dark back to where he began
  back() {
    const P = this.g.pl
    this.stuck = 0
    P.p = [...this.home.p]
    P.v = [0, 0, 0]
    this.g.w.cur = this.home.room
    this.g.fade = 1
    this.way = []
    this.path = []
    this.goal = null
    this.rest = 1
  }
}
