// The robots that still keep the place: scrubbers in the corridors, gardeners with a can, welders on the torn walls.
// Peaceful, busy, and not much company.
// They look after the ship but never visibly change it. Nothing here is saved.
import { pose } from '../render/poses.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { M } from '../ship/geo.js'
import { Welders } from './welders.js'
import { Vec3, Quat } from '../lib/maths.js'
import { scrubber, gardener, collector, HOLE, SCOOP } from '../ship/bots.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('robots')
const WAIT = 25 /* seconds a dead rat is his to take */
const TAU = Math.PI * 2
const C = .25

const turn = (a, y, k) => {
  let e = y - a.yaw
  e = Math.atan2(Math.sin(e), Math.cos(e))
  a.yaw += e * Math.min(1, k)
  return Math.abs(e)
}

// rig.x: rides on the telescope, rig.y: nods with the spout. ia.x: how far tipped, ia.w: metres of telescope
const GPOSE = pose(
  `
    /*hatch*/fn poseg(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (r.y > .5) {
        q.z = select(.16 + (q.z - .16) * (1. + min(a.w, 0.) * 1.65), q.z, isN > .5);
        let t = a.x * .62;
        let c = cos(t);
        let s = sin(t);
        let o = vec3f(0., .92, .16) * (1. - isN);
        q -= o;
        q = vec3f(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
        q += o;
      }
      q.y += r.x * a.w * (1. - isN);
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)
const CPOSE = pose(
  `
    /*hatch*/fn posec(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let c = cos(ip.w);
      let s = sin(ip.w);
      let q = p * select(a.z, 1., isN > .5);
      return vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x) + ip.xyz * (1. - isN);
    }
  `
)
const FPOSE = pose(
  `
    fn posef(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) { q.y = ${HOLE.h} - (${HOLE.h} - q.y) * (1. - a.x * .94); }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)
// rig.y: the scoop. ia.x: how far it is raised
const TILT = .62
const SPOSE = pose(
  `
    /*hatch*/fn poses(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (r.y > .5) {
        let t = a.x * ${TILT};
        let c = cos(t);
        let s = sin(t);
        let o = vec3f(0., ${SCOOP.y}, ${SCOOP.z}) * (1. - isN);
        q -= o;
        q = vec3f(q.x, c * q.y + s * q.z, c * q.z - s * q.y);
        q += o;
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)
// a gardener on its way through the hatch: neck down, spout pushed in. Its head is 1.05 m up otherwise, and the hole is
// .74
const TUCK = -.4

export class Robots {
  constructor(R, w, pl, audio) {
    Object.assign(this, { R, w, pl, audio, homes: [], crew: [], t: 0 })
    const low = R.t.low
    let g = start(8)
    scrubber(g)
    this.scrub = new Herd(R, 'i', 3, inst(g, []), CPOSE)
    let rig = []
    g = start(9)
    gardener(g, n => {
      for (let i = n; i < g.n; i++) rig[i * 4] = 1
    }, n => {
      for (let i = n; i < g.n; i++) rig[i * 4 + 1] = 1
    })
    this.water = new Herd(R, 'i', 3, inst(g, rig), GPOSE)
    rig = []
    g = start(10)
    collector(g, n => {
      for (let i = n; i < g.n; i++) rig[i * 4 + 1] = 1
    })
    this.sweep = new Herd(R, 'i', 2, inst(g, rig), SPOSE)
    this.weld = new Welders(this)
    g = start(11)
    const a = HOLE.w / 2
    for (let i = 0; i < 7; i++) {
      g.set(M.CERAMIC, i % 2 ? [.78, .79, .78] : [.9, .9, .87], { rust: .04, grow: 0, ex: 2 }).slab(-a, .012 + i * .104,
        .085, a, .108 + i * .104, .1 + (i === 0) * .012, .004)
    }
    this.flap = new Herd(R, 'i', 12, inst(g, []), FPOSE)
    g = start(12)
    g.set(M.LAMP, [1, .62, .22], { rust: 0, grow: 0, ex: 1 }).box(0, 0, 0, .005, .022, .005, 0)
    this.spark = new Herd(R, 'i', low ? 40 : 90, inst(g, []))
    g = start(13)
    g.set(M.GLOW, [.3, .4, .43], { rust: 0, grow: 0, ex: 1 }).box(0, 0, 0, .004, .035, .004, 0)
    this.drop = new Herd(R, 'i', 40, inst(g, []))
    w.listeners.push((e, d) => e === 'load' ? this.load(d) : this.unload(d))
  }

  load(d) {
    for (const h of d.hatches || []) {
      const own = luckOf('robot', d.room.seed, h.tag)
      const pots = (d.pots || []).filter(p => p[1] < 1.5)
      const kind = pots.length ? 'water' : 'scrub'
      this.homes.push({ d, kind, tag: h.tag, pots, n: h.n, side: h.side, deep: h.deep, yaw: Math.atan2(...h.n),
        p: h.p.map((v, i) => v + d.org[i]), open: 0, bot: null, t: 2 + own.f() * 25, fresh: own.chance(.5), s: 1, v: 0,
        id: 0, luck: own })
    }
    this.weld.load(d)
  }

  unload(d) {
    this.homes = this.homes.filter(h => h.d !== d)
    this.crew = this.crew.filter(b => b.d !== d && b.h.d !== d || this.empty(b))
    this.weld.unload(d)
  }

  // which quarter metres of a room a robot fits on, from the room's own colliders
  grid(d) {
    if (d.fits) return d.fits
    const nx = Math.round(d.size[0] / C)
    const nz = Math.round(d.size[2] / C)
    const b = new Uint8Array(nx * nz)
    const c = d.colliders
    const r = .27
    for (let x = 0; x < nx; x++) b[x] = b[(nz - 1) * nx + x] = 1
    for (let z = 0; z < nz; z++) b[z * nx] = b[z * nx + nx - 1] = 1
    for (let i = 0; i < c.length; i += 6) {
      if (c[i + 4] > .05 && c[i + 1] < 1.1) {
        for (let z = Math.max(0, Math.ceil((c[i + 2] - r) / C - .5)); z < nz && (z + .5) * C < c[i + 5] + r; z++) {
          for (let x = Math.max(0, Math.ceil((c[i] - r) / C - .5)); x < nx && (x + .5) * C < c[i + 3] + r; x++) {
            b[z * nx + x] = 1
          }
        }
      }
    }
    return d.fits = { nx, nz, b }
  }

  cell(d, p) {
    const G = this.grid(d)
    return Math.max(0, Math.min(G.nz - 1, Math.floor((p[2] - d.org[2]) / C))) * G.nx +
      Math.max(0, Math.min(G.nx - 1, Math.floor((p[0] - d.org[0]) / C)))
  }

  // every cell's distance to p, as far as it goes; null if nobody can stand there
  flood(d, p) {
    const { nx, b } = this.grid(d)
    const D = new Int32Array(b.length).fill(-1)
    let Q = [this.cell(d, p)]
    D[Q[0]] = 0
    for (let n = 1; Q.length; n++) {
      const N = []
      for (const q of Q) {
        for (const k of [1, -1, nx, -nx]) {
          const e = q + k
          if (e >= 0 && e < b.length && !b[e] && D[e] < 0) {
            D[e] = n
            N.push(e)
          }
        }
      }
      Q = N
    }
    return D
  }

  mid(d, i) {
    const nx = this.grid(d).nx
    return [d.org[0] + (i % nx + .5) * C, d.org[1], d.org[2] + (Math.floor(i / nx) + .5) * C]
  }

  way(d, from, to) { // walk downhill, then cut the corners
    const { nx, b } = this.grid(d)
    const D = this.flood(d, to)
    const P = []
    let i = this.cell(d, from)
    if (D[i] < 0) {
      let q = -1
      for (const k of [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1, 2, -2, 2 * nx, -2 * nx, 3, -3, 3 * nx,
        -3 * nx])
      {
        if (D[i + k] >= 0 && (q < 0 || D[i + k] < D[q])) q = i + k
      }
      if (q < 0) return null
      i = q
      P.push(this.mid(d, i))
    }
    while (D[i] > 0) {
      let q = i
      for (const k of [1, -1, nx, -nx]) {
        if (D[i + k] >= 0 && D[i + k] < D[q]) q = i + k
      }
      if (q === i) break
      i = q
      P.push(this.mid(d, i))
    }
    P.push([...to])
    const see = (a, e) => {
      const n = Math.ceil(Math.hypot(e[0] - a[0], e[2] - a[2]) / .1)
      for (let j = 1; j < n; j++) {
        if (b[this.cell(d, [a[0] + (e[0] - a[0]) * j / n, 0, a[2] + (e[2] - a[2]) * j / n])]) {
          return false
        }
      }
      return true
    }
    const out = []
    let a = from
    for (let j = 0; j < P.length;) {
      let e = j
      while (e + 1 < P.length && e - j < 40 && see(a, P[e + 1])) e++
      out.push(P[e])
      a = P[e]
      j = e + 1
    }
    return out
  }

  // ---- the collector. It comes for a dead rat nobody has picked up, in the room of its hatch or the next one, if the
  // door there is open
  doors(a, b) { // the open door between two rooms: [a place in front of it in a, one in b]
    for (const o of this.w.doors.values()) {
      if (!['open', 'door', 'gate'].includes(o.kind) || o.lock || o.leaf && o.t < .8 ||
        !(o.ra?.id === a.id && o.rb?.id === b.id || o.ra?.id === b.id && o.rb?.id === a.id))
      {
        continue
      }
      const i = o.ax === 'x' ? 0 : 2
      const k = Math.sign(b.org[i] + b.size[i] / 2 - o.p[i])
      const q = l => {
        const v = [o.p[0], a.org[1], o.p[2]]
        v[i] += k * l
        return v
      }
      return [q(-.65), q(.65)]
    }
    return null
  }

  route(a, from, b, to) {
    if (a === b) return this.way(a, from, to)
    const D = this.doors(a, b)
    if (!D) return null
    const u = this.way(a, from, D[0])
    const v = u && this.way(b, D[1], to)
    return v && [...u, D[1], ...v]
  }

  dead(h) { // [the rat, where to stop in front of it, the way there]
    const g = this.game
    if (!g?.pack) return null
    for (const it of g.items.keys()) {
      const L = it.lay
      if (it.t !== 'rat' || !L || it.claimed || g.t - (L.at > g.t ? 0 : L.at || 0) < WAIT ||
        Math.abs(it.w[1] - it.room.org[1]) > .05 || Math.abs(it.room.org[1] - h.d.org[1]) > .5 ||
        it.room.wet && this.w.level(it.room) > .02)
      {
        continue
      }
      const { b, nx } = this.grid(it.room)
      const F = this.front(h)
      let best = null
      let m = 1e9
      for (let i = 0; i < b.length; i++) {
        if (b[i]) continue
        const q = this.mid(it.room, i)
        const l = Math.hypot(q[0] - it.w[0], q[2] - it.w[2])
        const e = Math.abs(l - .72) + Math.hypot(q[0] - F[0], q[2] - F[2]) * .02
        if (l > .56 && l < .95 && e < m) {
          m = e
          best = q
        }
      }
      if (!best) continue
      const way = this.route(h.d, F, it.room, best)
      if (way) return { it, at: best, way }
    }
    return null
  }

  fetch(h) { // send it out, if there is something to fetch. true: it is on its way
    if (this.crew.some(b => b.kind === 'sweep') || this.peeks(h)) return false
    const job = this.dead(h)
    if (!job) return false
    job.it.claimed = 1
    const b = { kind: 'sweep', luck: h.luck, h, d: h.d, p: this.inside(h, 1.15), yaw: h.yaw - h.side * 1.5708, v: 0,
      ph: 1, s: 1, id: 0, st: 'out', path: [...job.way], job, left: [], t: 0, snd: 0 }
    this.servo(h.p)
    h.bot = b
    this.crew.push(b)
    return true
  }

  // it is gone, and what it carried with it
  empty(b) {
    b.h.bot = null
    b.h.t = 30
    if (b.cargo) this.R.scene.remove(b.cargo)
    if (b.job && !b.cargo) b.job.it.claimed = 0
    b.cargo = null
    return false
  }

  carry(b) { // the rat lies across the scoop and goes where that goes
    const O = this.R.O
    const a = b.ph * TILT
    const y = SCOOP.y + Math.sin(a) * SCOOP.reach - Math.cos(a) * (SCOOP.y - .009)
    const z = SCOOP.z + Math.cos(a) * SCOOP.reach + Math.sin(a) * (SCOOP.y - .009)
    const k = b.on ??= 0
    const u = [b.p[0] + Math.sin(b.yaw) * z, b.p[1] + y, b.p[2] + Math.cos(b.yaw) * z]
    b.cargo.position.set(u[0] - O[0], u[1], u[2] - O[2])
    b.cargo.quaternion.setFromAxisAngle(new Vec3(0, 1, 0), b.yaw).multiply(
      new Quat().setFromAxisAngle(new Vec3(1, 0, 0), -a)
    ).multiply(new Quat().setFromAxisAngle(new Vec3(0, 1, 0), 1.571))
  }

  // there, under it, up, and home as fast as it can. If he has taken the rat meanwhile it looks at the place for a
  // while
  collect(b, dt, go) {
    const g = this.game
    const h = b.h
    const { it } = b.job
    const here = this.w.roomAtPos(...b.p)
    const D = here && this.w.rooms.get(here.id)
    if (D) b.d = D
    const home = () => {
      b.st = 'home'
      b.path = this.route(b.d, b.p, h.d, this.front(h)) || [this.front(h)]
    }
    const there = g.items.has(it)
    const face = () => turn(b, Math.atan2(it.w[0] - b.p[0], it.w[2] - b.p[2]), dt * 6)
    if (b.st === 'work') {
      if (!there) {
        b.st = 'puzzled'
        b.t = 0
        return true
      }
      if (!b.path.length || go(b.path[0], 1.2) && (b.path.shift(), !b.path.length)) {
        b.st = 'aim'
        b.t = 0
      }
    } else if (b.st === 'aim') {
      b.v = 0
      b.t += dt
      if (!there) {
        b.st = 'puzzled'
        b.t = 0
        return true
      }
      if (face() < .03 && b.t > .5) {
        b.ph = Math.max(0, b.ph - dt * 2)
        if (!b.ph) {
          b.st = 'under'
          b.t = 0
          this.servo(b.p)
        }
      }
    } else if (b.st === 'under') { // its edge goes in under the rat
      if (!there) {
        b.st = 'puzzled'
        b.t = 0
        return true
      }
      const l = Math.hypot(it.w[0] - b.p[0], it.w[2] - b.p[2]) - SCOOP.z - SCOOP.reach
      face()
      b.t += dt
      if (l > .01 && b.t < 5) {
        const m = Math.min(l, .22 * dt)
        b.p[0] += Math.sin(b.yaw) * m
        b.p[2] += Math.cos(b.yaw) * m
        b.v = .22
        return true
      }
      b.v = 0
      b.cargo = g.items.get(it)
      g.items.delete(it)
      g.save.lay = (g.save.lay || []).filter(q => q !== it.lay)
      {
        const L = it.room.items
        const i = L.indexOf(it)
        if (i >= 0) L.splice(i, 1)
      }
      b.st = 'up'
      this.servo(b.p)
    } else if (b.st === 'up') {
      b.ph = Math.min(1, b.ph + dt * 1.3)
      if (b.ph === 1) {
        this.audio.chirp(b.p)
        home()
      }
    } else if (b.st === 'puzzled') {
      b.t += dt
      b.v = 0
      b.ph = Math.min(1, b.ph + dt)
      b.yaw += Math.sin(b.t * 2.4) * dt * 1.1
      if (b.t > 2.8) {
        this.audio.chirp(b.p)
        home()
      }
    } else if (b.st === 'home') {
      if (!b.path.length || go(b.path[0], 1.5) && (b.path.shift(), !b.path.length)) {
        b.st = 'in'
        b.d = h.d
        this.servo(h.p)
      }
    }
    return true
  }

  jobs(h) { // where it means to go this round
    const { d } = h
    const D = this.flood(d, this.front(h))
    const out = []
    let far = []
    for (let i = 0; i < D.length; i++) {
      if (D[i] > 4) far.push(i)
    }
    if (!far.length) return out
    if (h.kind === 'water') {
      const L = h.luck.shuffle(h.pots.map(p => p.map((v, i) => v + d.org[i])))
      for (const p of L) {
        let best = -1
        let m = .26
        for (const i of far) {
          const q = this.mid(d, i)
          const e = Math.abs(Math.hypot(q[0] - p[0], q[2] - p[2]) - .62)
          if (e < m) {
            m = e
            best = i
          }
        }
        if (best >= 0) out.push({ p: this.mid(d, best), pot: p })
        if (out.length > 3) break
      }
    }
    if (!out.length) {
      for (let i = 0; i < 5; i++) out.push({ p: this.mid(d, h.luck.pick(far)) })
    }
    return out
  }

  // Inside the wall: just behind the hatch, and further along to the side its passage goes (k metres)
  inside(h, k = 0) {
    const r = h.side
    return [h.p[0] - h.n[0] * h.deep + h.n[1] * r * k, h.d.org[1], h.p[2] - h.n[1] * h.deep - h.n[0] * r * k]
  }

  peeks(h) { // is he in the passage behind this hatch, where he would see it come from nowhere?
    if (h.deep < .4) return false
    const P = this.pl.p
    const a = (P[0] - h.p[0]) * h.n[0] + (P[2] - h.p[2]) * h.n[1]
    const b = (P[0] - h.p[0]) * h.n[1] - (P[2] - h.p[2]) * h.n[0]
    return Math.abs(P[1] - h.p[1]) < 1 && a < -.1 && a > -.95 && Math.abs(b) < 16
  }

  front(h) {
    return [h.p[0] + h.n[0] * .62, h.d.org[1], h.p[2] + h.n[1] * .62]
  }

  say(b, d) {
    if (b.met || d > 1.7) {
      if (d > 4) b.met = 0
      return
    }
    b.met = 1
    this.audio.chirp(b.p)
  }

  update(dt) {
    const P = this.pl.p
    const A = this.audio
    const near = (d, p, r) => Math.hypot(p[0] - P[0], p[2] - P[2]) < r && Math.abs(d.org[1] - P[1]) < 4
    if (!dt) return
    for (const h of this.homes) {
      if (!h.bot && !h.peek && (h.look = (h.look ?? h.luck.f() * 4) - dt) < 0) {
        h.look = 4
        if (near(h.d, h.p, 26)) this.fetch(h)
      }
      if (h.bot) {
        h.open = Math.max(0, Math.min(1, h.open + (h.bot.st === 'out' || h.bot.st === 'in' ? dt : -dt) * 1.4))
        continue
      }
      h.open = h.peek ? Math.min(.85, h.open + dt * 1.6) : Math.max(0, h.open - dt * 1.4)
      if (h.peek || !near(h.d, h.p, 26) || (h.t -= dt) > 0 && !h.fresh) continue
      if (!h.fresh && this.fetch(h)) continue
      if (this.peeks(h)) {
        h.t = 5
        h.fresh = false
        continue
      }
      const seen = this.w.visible.has(h.d.id)
      const busy = this.crew.filter(b => b.kind === h.kind).length > 1
      if (busy) {
        h.t = 10
        continue
      }
      if (h.fresh && seen) {
        h.fresh = false
        continue
      }
      const b = { kind: h.kind, luck: h.luck, h, d: h.d, p: this.inside(h, 1.15), yaw: h.yaw - h.side * 1.5708, v: 0,
        ph: 0, s: 1, id: h.kind === 'water' ? TUCK : 0, st: 'out', path: null, gift: h.kind === 'scrub',
        left: this.jobs(h), t: 0, snd: 0 }
      if (!b.left.length) {
        h.t = 1e9
        h.fresh = false
        continue
      }
      if (h.fresh) {
        b.p = [...b.left[0].p]
        b.yaw = b.luck.f() * TAU
        b.st = 'work'
        b.id = 0
        h.fresh = false
      } else { A.door && this.servo(h.p) }
      h.bot = b
      this.crew.push(b)
    }
    this.crew = this.crew.filter(b => {
      const go = this.drive(b, dt, P)
      if (b.cargo) go ? this.carry(b) : 0
      if (!go) {
        this.empty(b)
        b.h.bot = null
        b.h.t = 35 + b.luck.f() * 80
      }
      return go
    })
    this.weld.update(dt, P)
    const fly = (H, dt, g, floor) => {
      H.list = H.list.filter(a => {
        a.w[1] -= g * dt
        for (let i = 0; i < 3; i++) a.p[i] += a.w[i] * dt
        if (a.p[1] < a.y0) {
          if (!floor || a.hop++) return false
          a.p[1] = a.y0
          a.w[1] *= -.35
          a.w[0] *= .6
          a.w[2] *= .6
        }
        a.life -= dt
        a.s = Math.min(1, a.life * 4)
        return a.life > 0
      })
    }
    fly(this.spark, dt, 7, 1)
    fly(this.drop, dt, 6, 0)
    // the nearest one that is on its way through (poses.js)
    {
      const b =
        this.crew.filter(b => b.st === 'in' || b.st === 'out').sort((a, c) =>
          Math.hypot(a.h.p[0] - P[0], a.h.p[2] - P[2]) - Math.hypot(c.h.p[0] - P[0], c.h.p[2] - P[2])
        )[0]
      const O = this.R.O
      this.R.hatch = b
        ? [b.h.p[0] - O[0] + b.h.n[0] * .076, b.h.d.org[1], b.h.p[2] - O[2] + b.h.n[1] * .076, b.h.yaw]
        : [0, 0, 0, -99]
    }
    this.scrub.list = this.crew.filter(b => b.kind === 'scrub')
    this.water.list = this.crew.filter(b => b.kind === 'water')
    this.sweep.list = this.crew.filter(b => b.kind === 'sweep')
    this.flap.list = this.homes.filter(h => this.w.visible.has(h.d.id)).sort((a, b) =>
      Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) - Math.hypot(b.p[0] - P[0], b.p[2] - P[2])
    ).slice(0, 12)
    for (const h of this.flap.list) h.ph = h.open
    // on the tram nothing of the ship by the dock is there
    if (this.R.ride) {
      for (const H of [this.scrub, this.water, this.sweep, this.flap]) H.list = []
    }
    for (const H of [this.scrub, this.water, this.sweep, this.flap, this.spark, this.drop]) {
      H.crowd = true
      H.sync(this.R.O)
    }
    this.water.reach = 1.7
  }

  // Which robot a line meets: { b, t }
  struck(e, v, max, fat = 0) {
    let best = null
    let m = max
    for (const b of [...this.crew, ...this.weld.seen]) {
      if (!b.p) continue
      const S = b.kind === 'scrub' || b.kind === 'sweep'
        ? [[.13, .24]]
        : b.kind === 'water'
        ? [[.3, .24], [.62, .2]]
        : [[0, .17]]
      for (const [y, r] of S) {
        const c = b.kind === 'weld' ? b.p.map((q, i) => q + (b.up?.[i] || 0) * .06) : [b.p[0], b.p[1] + y, b.p[2]]
        const w = c.map((q, i) => q - e[i])
        const t = w[0] * v[0] + w[1] * v[1] + w[2] * v[2]
        const q = Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - t * t))
        const R = r + fat
        if (t > 0 && q < R) {
          const a = t - Math.sqrt(R * R - q * q)
          if (a < m) {
            m = Math.max(0, a)
            best = { b, t: m }
          }
        }
      }
    }
    return best
  }

  // They are built to last and mean no harm. A knock throws the welder off its wall, spins the scrubber round, and
  // opens the gardener's tank; then the two on wheels go home
  hit(b, v, p, f = 1) {
    const A = this.audio
    const g = this.game
    A.clang(p, 1.7, .4)
    g?.impacts.sparks(p, v.map(q => -q * .6), f < 1 ? 5 : 12, .8)
    if (b.kind === 'weld') {
      this.weld.knock(b, v, f)
      after(() => A.chirp(b.p), 350)
      return g?.react.once('welder', 'It lets go.')
    }
    if (b.h?.d === undefined || b.st === 'in' || b.st === 'out') return
    b.dizzy = 1.1 + .5 * f
    b.turn = b.luck.chance(.5) ? -1 : 1
    b.shove = [v[0] * 1.6 * f, v[2] * 1.6 * f]
    b.left = []
    b.path = null
    b.pot = null
    b.st = 'work'
    b.gift = false
    if (b.kind === 'sweep') this.spill(b)
    after(() => A.chirp(b.p), 500)
    if (b.kind === 'water' && f >= 1 && !b.leak) {
      b.leak = 11
      b.side = [-v[0], -v[2]]
      g?.react.once('gardener', 'Water runs out of it. It turns to look where it is going.')
    }
  }

  spill(b) { // knocked: what was in the scoop lies on the floor again, and it goes home without it
    const g = this.game
    const { it } = b.job
    b.st = 'home'
    b.path = []
    if (b.cargo) {
      const s = b.cargo.scale.x
      this.R.scene.remove(b.cargo)
      b.cargo = null
      const d = this.w.rooms.get(this.w.roomAtPos(...b.p)?.id)
      if (d) {
        g.pack.lay('rat', 1, [b.p[0] + Math.sin(b.yaw) * .4, d.org[1] + .002, b.p[2] + Math.cos(b.yaw) * .4], d, {
          y: b.yaw + 1,
          z: s,
          at: g.t
        })
      }
    } else {
      it.claimed = 0
    }
  }

  reel(b, dt) { // spun and shoved, as far as the furniture lets it
    const d = b.d
    const F = this.grid(d)
    const q = [b.p[0] + b.shove[0] * dt, 0, b.p[2] + b.shove[1] * dt]
    if (!F.b[this.cell(d, q)]) {
      b.p[0] = q[0]
      b.p[2] = q[2]
    } else {
      b.shove = b.shove.map(x => -x * .4)
    }
    const k = Math.exp(-dt * 3)
    b.shove = b.shove.map(x => x * k)
    b.dizzy -= dt
    b.yaw += b.turn * dt * 8 * Math.max(0, b.dizzy)
    b.v = 0
    if (b.dizzy <= 0) {
      this.servo(b.p)
      if (b.kind === 'sweep') {
        b.path = this.route(b.d, b.p, b.h.d, this.front(b.h)) || [this.front(b.h)]
      }
    }
  }

  pour(b, dt) { // out of the hole in its tank, wherever it goes
    const g = this.game
    if (!g || (b.leak -= dt) < 0) return
    const l = Math.hypot(...b.side) || 1
    const a = b.yaw0 === undefined ? 0 : b.yaw - b.yaw0
    const c = Math.cos(a)
    const s = Math.sin(a)
    b.yaw0 ??= b.yaw
    const n = [(b.side[0] * c + b.side[1] * s) / l, (b.side[1] * c - b.side[0] * s) / l]
    const h = b.leak / 11
    const u = .5 + 1.1 * h
    if ((b.dr = (b.dr || 0) - dt) < 0) {
      b.dr = .022
      g.impacts.run([b.p[0] + n[0] * .2, b.p[1] + .36, b.p[2] + n[1] * .2], [n[0] * u, .1, n[1] * u], .27, [.62, .72,
        .76], .006, .6)
    }
    if ((b.wet = (b.wet || 0) - dt) < 0) {
      b.wet = .45
      g.stream.wet([b.p[0] + n[0] * (.2 + u * .27), b.p[1] + .004, b.p[2] + n[1] * (.2 + u * .27)], 3, b.d)
      g.audio.noise(b.p, .06, .5, 1900, .7, 'bandpass', .3, .1)
    }
  }

  servo(p) {
    this.audio.tone(p, .07, .7, 240, 320, 'sawtooth', .5, .05)
    this.audio.noise(p, .07, .6, 900, .8, 'bandpass', .5, .05)
  }

  drive(b, dt, P) {
    const A = this.audio
    const h = b.h
    const dp = Math.hypot(P[0] - b.p[0], P[2] - b.p[2])
    if (dp > 40 || Math.abs(P[1] - b.p[1]) > 6) return false
    this.say(b, dp)
    if (b.leak > 0) this.pour(b, dt)
    if (b.dizzy > 0) {
      this.reel(b, dt)
      return true
    }
    const go = (q, sp) => {
      const dx = q[0] - b.p[0]
      const dz = q[2] - b.p[2]
      const l = Math.hypot(dx, dz)
      if (l < .05) return true
      const y = Math.atan2(dx, dz)
      const e = turn(b, y, dt * 5)
      const near1 = b.st !== 'in' && dp < 1.05 && (P[0] - b.p[0]) * dx + (P[2] - b.p[2]) * dz > 0
      b.wait = near1 ? (b.wait || 0) + dt : 0
      const ahead = near1 &&
        !(b.kind === 'sweep' && b.wait > 1.5 && dp > .42) /* that one is in a hurry, and squeezes by */
      b.v += ((ahead || e > .5 ? 0 : sp) - b.v) * Math.min(1, dt * 7)
      const m = Math.min(l, b.v * dt)
      b.p[0] += dx / l * m
      b.p[2] += dz / l * m
      if ((b.snd -= dt) < 0 && b.v > .1 && dp < 14) {
        b.snd = .5
        A.noise(b.p, b.kind === 'scrub' ? .05 : .022, .55, b.kind === 'scrub' ? 1900 : b.kind === 'sweep' ? 1200 : 700,
          .9, 'bandpass', .4, .2)
      }
      return false
    }
    if (b.st === 'out') {
      if (h.open < .95) return true
      if (!b.round) {
        b.round = go(this.inside(h), .35)
        return true
      }
      if (go(this.front(h), .35)) {
        b.st = 'work'
        b.round = false
        this.servo(h.p)
      }
      return true
    }
    // in, round the corner, and gone
    if (b.st === 'in') {
      if (b.kind === 'water') b.id = Math.max(TUCK, b.id - dt * .45)
      if (h.open < .95 || b.kind === 'water' && b.id > TUCK + .01) {
        b.v = 0
        turn(b, h.yaw + Math.PI, dt * 4)
        return true
      }
      if (!b.round) {
        b.round = go(this.inside(h), .35)
        return true
      }
      return !go(this.inside(h, 1.15), .35) || this.peeks(h)
    }
    if (b.kind === 'sweep') return this.collect(b, dt, go)
    if (b.st === 'pour') { // nod, pour, and a little pause to look at it
      const q = b.pot
      b.v = 0
      turn(b, Math.atan2(q[0] - b.p[0], q[2] - b.p[2]), dt * 4)
      b.t += dt
      const up = Math.max(0, Math.min(.62, q[1] - b.p[1] - .52))
      const k = b.t < 1 ? b.t : b.t < 4.2 ? 1 : Math.max(0, 5 - b.t)
      b.id += Math.max(-dt * .5, Math.min(dt * .5, (b.t < 5 ? up : 0) - b.id))
      b.ph = k * k * (3 - 2 * k)
      if (b.t > 1 && b.t < 4.2) {
        const s = Math.sin(b.yaw)
        const c = Math.cos(b.yaw)
        const f = .56
        const y = b.p[1] + .79 + b.id
        for (let i = 0; i < 2; i++) {
          if (this.drop.list.length < 40 && b.luck.chance(dt * 34)) {
            const x = b.luck.f() * .05 - .025
            this.drop.list.push({ p: [b.p[0] + s * f + c * x, y, b.p[2] + c * f - s * x], w: [s * .16, -.2, c * .16],
              y0: Math.max(b.p[1], q[1]), life: 1, s: 1, yaw: 0, ph: 0, v: 0, id: 0, hop: 0 })
          }
        }
        if ((b.snd -= dt) < 0 && dp < 9) {
          b.snd = .4
          A.noise(q, .035, .5, 2600, 1.2, 'bandpass', .3, .1)
        }
      }
      if (b.t > 6) {
        b.st = 'work'
        b.pot = null
        b.path = null
      }
      return true
    }
    // up with the head first, then a look at where to go
    if (b.id < 0) {
      b.id = Math.min(0, b.id + dt * .45)
      b.v = 0
      b.ph = 0
      return true
    }
    b.id = Math.max(0, b.id - dt * .5)
    b.ph = 0
    if (!b.path) {
      const n = b.left[0]
      const to = n ? n.p : this.front(h)
      b.path = this.way(b.d, b.p, to)
      if (!b.path) {
        if (!n) return this.w.visible.has(b.d.id)
        b.left.shift()
        return true
      }
    }
    if (go(b.path[0], b.kind === 'scrub' ? .45 : .5)) {
      b.path.shift()
      if (!b.path.length) {
        b.path = null
        const n = b.left.shift()
        if (!n) {
          b.st = 'in'
          this.servo(h.p)
        } else if (n.pot) {
          b.st = 'pour'
          b.pot = n.pot
          b.t = 0
        }
      }
    }
    return true
  }
}
