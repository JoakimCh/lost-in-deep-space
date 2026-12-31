// Rats. The cats are in cats.js, which puts itself in `cats` here so that the rats know. One instanced draw each; the
// skeleton is a few lines in the vertex shader.
import { pose, poseNo } from '../render/poses.js'
import { Mesh } from '../lib/things.js'
import { Attribute, crowd, four } from '../lib/geometry.js'
import { Geo, M, curve } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { touch } from './crawl.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('rats')

function build(cat) {
  const r = new Dice(cat ? 5 : 3)
  const g = new Geo(r)
  const rig = []
  const mark = (n0, f) => {
    for (let i = n0; i < g.n; i++) rig[i] = f(i)
  }
  const fur = (c, k = 1) => g.set(M.FUR, c.map(v => v * k), { rust: 0, grow: 0 })
  const body = cat ? [1.5, 1.35, 1.2] : [1.5, 1.25, 1.05]
  const s = cat ? 1 : .5
  const y = cat ? .245 : .062
  let n = 0
  g.solid = false
  fur(body)
  const spine = cat
    ? [[0, y, -.2], [0, y + .01, -.12], [0, y - .005, 0], [0, y + .005, .12], [0, y + .06, .2]]
    : [[0, y - .012, -.1], [0, y + .008, -.055], [0, y + .004, 0], [0, y - .006, .05], [0, y - .004, .085]]
  g.tube(curve(spine, 14),
    t => (cat ? .072 : .043) * Math.pow(Math.sin(Math.PI * (.10 + t * .82)), .6) * (cat ? 1 : 1.12 - t * .38), 12)
  mark(n, () => [0, 0, 0, 0])
  n = g.n
  if (cat) {
    g.blob(0, y + .1, .245, .052, .046, .055, 12, .02)
    g.blob(0, y + .085, .29, .026, .02, .025, 8, 0)
    for (const k of [-1, 1]) {
      g.cyl([k * .032, y + .13, .235], [k * .04, y + .185, .228], .021, .002, 8, false)
      g.set(M.EYE, [1, 1, 1], { grow: 0 }).blob(k * .021, y + .108, .288, .009, .009, .007, 7, 0)
      fur(body)
    }
  } else {
    g.tube(curve([[0, y - .004, .07], [0, y, .1], [0, y - .01, .128], [0, y - .017, .147]], 7), t =>
      .029 * (1 - t * .8), 10)
    for (const k of [-1, 1]) {
      g.set(M.FLESH, [2.2, 1.6, 1.5], { grow: 0, rust: 0 }).blob(k * .019, y + .026, .094, .012, .013, .004, 8, 0)
      g.set(M.EYE, [1, 1, 1], { grow: 0 }).blob(k * .0135, y + .006, .118, .0042, .0042, .0042, 6, 0)
      g.set(M.FUR, [2, 2, 2])
      for (let i = 0; i < 3; i++) {
        g.cyl([k * .006, y - .016, .143], [k * .045, y - .014 + i * .008, .15], .0005, .0002, 3, false)
      }
      fur(body)
    }
    g.set(M.FLESH, [2.4, 1.6, 1.6], { grow: 0 }).blob(0, y - .016, .15, .0045, .004, .004, 6, 0)
  }
  mark(n, () => [0, 0, 0, 1])
  n = g.n
  for (const [k, z, ph] of cat
    ? [[-1, .13, 0], [1, .13, 3.14], [-1, -.15, 1.9], [1, -.15, 5]]
    : [[-1, .05, 0], [1, .05, 3.14], [-1, -.055, 3.3], [1, -.055, .2]])
  {
    const x = k * (cat ? .035 : .026)
    const L = y
    fur(body, .9)
    const n0 = g.n
    g.tube([[x * .8, L * .95, z], [x * 1.1, L * .5, z + (z > 0 ? .3 : -.3) * L * .3], [x * 1.1, L * .15, z], [x * 1.1,
      L * .04, z + L * .12], [x * 1.1, L * .04, z + L * .3]], t => (cat ? .028 : .014) * (1.1 - t * .72), 6)
    mark(n0, i => [1 - g.pos[i * 3 + 1] / L, 0, ph, 0])
  }
  n = g.n
  if (cat) {
    fur(body)
  } else {
    g.set(M.FLESH, [1.6, 1.1, 1], { grow: 0, rust: 0 })
  }
  g.tube(
    curve(cat
      ? [[0, y + .02, -.19], [0, y + .06, -.28], [0, y + .16, -.33], [0, y + .27, -.31]]
      : [[0, y - .015, -.095], [0, .02, -.15], [0, .008, -.21], [.01, .008, -.29]], 12),
    t => (cat ? .017 : .0075) * (1.1 - t * .8),
    7
  )
  mark(n, i => [0, Math.min(1, Math.max(0, (-g.pos[i * 3 + 2] - (cat ? .19 : .1)) / .2)), 0, 0])
  return toGeometry(g.finish(), new Float32Array(rig.flat()))
}

const POSE = pose(
  `
    fn pose(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      let ph = a.x;
      let m = a.y;
      if (isN < .5) {
        let c = sin(ph + r.z);
        q.z += c * r.x * .055 * m * a.z;
        q.y += max(0., cos(ph + r.z)) * r.x * .022 * m * a.z;
        q.x += sin(ph * .5 + a.w + p.z * 14.) * r.y * .05;
        q.y += sin(ph * 2.) * .004 * m * (1. - r.x) * a.z;
        q.y += r.w * sin(a.w * 5. + ph * .1) * .004;
        q *= a.z;
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)

export class Herd {
  // still: above this height it hangs quietly (the thread of a spider)
  constructor(R, cat, max, geo, how = POSE, still) {
    this.max = max
    this.reach = still ? 3.5 : 1
    const g = this.g = geo || build(cat)
    this.ip = g.attributes.ip = new Attribute(new Float32Array(max * 4), 4)
    this.ia = g.attributes.ia = new Attribute(new Float32Array(max * 4), 4)
    g.instanceCount = 0
    this.mesh = new Mesh(g, R.many)
    this.mesh.number = poseNo(how)
    this.mesh.frustumCulled = false
    this.mesh.visible = false /* until there is one */
    R.scene.add(this.mesh)
    this.list = []
    ;(R.herds ||= []).push(this) /* World.herds */
  }

  sync(O) {
    this.fresh = true /* World.inSight may take some out again */
    crowd(this, this.list, (a, P, A, i) => {
      four(P, i, a.p[0] - O[0], a.p[1], a.p[2] - O[2], a.yaw)
      four(A, i, a.ph, Math.min(1, a.v / .5), a.s, a.id)
    })
  }
}

const BODY = [[.115, .03], [0, .05], [-.07, .045]] // how far along the rat, how thick

export class Fauna {
  constructor(R, world, player, audio, max) {
    this.R = R
    this.w = world
    this.pl = player
    this.audio = audio
    this.rats = new Herd(R, false, max)
    this.rats.crowd = true
    this.cats = { list: [] }
    this.t = 0
    this.id = 0
    world.listeners.push((e, d) => {
      if (e === 'unload') this.rats.list = this.rats.list.filter(a => a.room !== d)
    })
  }

  spawn() {
    const P = this.pl.p
    const w = this.w
    const rooms = [...w.rooms.values()].filter(d =>
      Math.abs(d.org[1] - P[1]) < 1 && d.holesW.length && !d.wet && d.room.type !== 'drift'
    )
    if (!rooms.length) return
    const d = luck.pick(rooms)
    if (d.brood && luck.chance(.7) || d.room.web > .5) return
    if (luck.f() > { kept: .12, worn: .7, green: .8, foul: 1 }[d.cond]) return
    const h = luck.pick(d.holesW)
    const q = Math.hypot(h[0] - P[0], h[2] - P[2])
    if (q < 3 || q > 22) return
    for (let i = 0, n = 1 + (luck.f() * 3 | 0); i < n && this.rats.list.length < this.rats.max; i++) {
      const a = this.make(d, [h[0], d.org[1], h[2]], .8 + luck.f() * .7)
      this.hole(a, h, 'out')
      a.q = -i * .8
      this.rats.list.push(a)
    }
  }

  make(room, p, s) {
    return { room, p: [...p], home: [...p], yaw: luck.f() * 6.28, ph: luck.f() * 6, v: 0, s, id: this.id++ % 97,
      st: 'idle', t: luck.f() * 2, tg: null, tries: 0, luck: luck.split() }
  }

  // In and out of the wall: along the way through the hole, smaller where nobody can see it, or a long tail would stick
  // out in the next room
  hole(a, h, st) {
    const o = a.room.org
    const S = a.room.size
    const x = h[0] - o[0]
    const z = h[2] - o[2]
    const m = Math.min(x, S[0] - x, z, S[2] - z)
    const n = m === x ? [1, 0] : m === S[0] - x ? [-1, 0] : m === z ? [0, 1] : [0, -1]
    a.st = st
    a.q = st === 'out' ? 0 : 1
    a.hole = [h[0] - n[0] * .1, h[2] - n[1] * .1, ...n]
    a.hole.at = h
    a.full = a.s
    if (st === 'out') {
      a.yaw = Math.atan2(n[0], n[1])
      this.slip(a, 0)
    }
  }

  slip(a, dt) { // false: it is gone
    const [x, z, nx, nz] = a.hole
    const out = a.st === 'out'
    const v = out ? .45 : 1.4
    a.q += (out ? dt : -dt) * v / .38
    const q = Math.max(0, Math.min(1, a.q))
    const f = -.19 + q * .38
    const e = Math.atan2(out ? nx : -nx, out ? nz : -nz) - a.yaw
    a.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 14)
    const k = out ? 1 : Math.min(1, dt * 14)
    const px = x + nx * f
    const pz = z + nz * f
    a.p[0] += (px - a.p[0]) * k
    a.p[2] += (pz - a.p[2]) * k
    a.s = a.full * (.35 + .65 * Math.min(1, q * 1.6))
    a.v = v
    a.ph += v * dt * 42
    if (out && a.q >= 1) {
      a.st = 'roam'
      a.s = a.full
      a.t = 6
      a.tg = this.some(a)
    }
    return out || a.q > 0
  }

  some(a) {
    const o = a.room.org
    const s = a.room.size
    const m = a.room.T + .15
    return [o[0] + m + a.luck.f() * (s[0] - 2 * m), 0, o[2] + m + a.luck.f() * (s[2] - 2 * m)]
  }

  step(a, dt, speed, tg) { // straight at it, along whatever is in the way
    const dx = tg[0] - a.p[0]
    const dz = tg[2] - a.p[2]
    const d = Math.hypot(dx, dz)
    let y = Math.atan2(dx, dz)
    if (a.avoid > 0) {
      y += a.side * 1.5
      a.avoid -= dt
    }
    let e = y - a.yaw
    e = Math.atan2(Math.sin(e), Math.cos(e))
    a.was = a.yaw
    a.yaw += e * Math.min(1, dt * 9)
    a.v += (speed - a.v) * Math.min(1, dt * 6)
    const m = a.v * dt
    const x = a.p[0]
    const z = a.p[2]
    const ux = Math.sin(a.yaw)
    const uz = Math.cos(a.yaw)
    a.p[0] += ux * m
    a.p[2] += uz * m
    a.ph += m * 42 / a.s
    let hit = this.squeeze(a)
    if (this.sniff(a, ux, uz)) hit = true
    if (this.tight) {
      if (a.fits) {
        a.p[0] = x
        a.p[2] = z
        a.yaw = a.was
      }
    } else {
      a.fits = 1 /* no room between two things: back to where it did fit */
    }
    if (hit && (a.p[0] - x) * ux + (a.p[2] - z) * uz < m * .5) {
      a.stuck = (a.stuck || 0) + dt
      if (a.stuck > .1 && !(a.avoid > 0)) {
        a.stuck = 0
        a.avoid = .3 + a.luck.f() * .4
        a.side = a.tries % 3 ? a.side : a.luck.chance(.5) ? 1 : -1
        if (++a.tries > 6) {
          a.tries = 0
          return -1
        }
      }
    } else {
      a.stuck = 0
    }
    return d
  }

  // what is drawn but stops nobody (a table leg, a skirting board) it finds with its nose, where he may see it
  sniff(a, ux, uz) {
    if (!this.w.visible.has(a.room.id)) return false
    const o = a.room.org
    const l = .06 + .16 * a.s
    const t = touch(a.room, [a.p[0] - o[0] - ux * .06, a.p[1] - o[1] + .05, a.p[2] - o[2] - uz * .06], [ux, 0, uz], l)
    if (!t) return false
    const k = l - t[0]
    a.p[0] -= ux * k
    a.p[2] -= uz * k
    return true
  }

  // It has a nose, a middle and a rump, and each is pushed out of whatever it is in. Asked of its own room, which is
  // seldom his. true: it touched something
  squeeze(a) {
    const w = this.w
    const p = a.p
    const y0 = p[1] + .03
    const y1 = p[1] + .11
    const r = a.room.room
    const near = this.near ||= []
    const q = this.q ||= [0, 0, 0]
    if (!w.solid(p, .17 * a.s, y0, y1, near, r).length) {
      this.tight = false
      return false
    }
    const ux = Math.sin(a.yaw)
    const uz = Math.cos(a.yaw)
    let hit = false
    let left = 0
    for (let n = 0; n < 3; n++) {
      for (const [o, k] of BODY) {
        const R = k * a.s
        for (const b of near) {
          q[0] = p[0] + ux * o * a.s
          q[2] = p[2] + uz * o * a.s
          let x = 0
          let z = 0
          if (b[6]) {
            const vx = q[0] - (b[0] + b[3]) / 2
            const vz = q[2] - (b[2] + b[5]) / 2
            const l = Math.hypot(vx, vz) || 1e-6
            const f = b[6] + R - l
            if (f <= 0) continue
            x = vx / l * f
            z = vz / l * f
          } else {
            const l = q[0] + R - b[0]
            const h = b[3] - q[0] + R
            const u = q[2] + R - b[2]
            const v = b[5] - q[2] + R
            if (l <= 0 || h <= 0 || u <= 0 || v <= 0) continue
            const m = Math.min(l, h, u, v)
            if (m === l) {
              x = -l
            } else if (m === h) {
              x = h
            } else if (m === u) {
              z = -u
            } else {
              z = v
            }
          }
          if (n === 2) {
            left = Math.max(left, Math.abs(x) + Math.abs(z))
            continue
          }
          p[0] += x
          p[2] += z
          hit = true
        }
      }
    }
    this.tight = left > .012
    return hit
  }

  update(dt, noise, beam) {
    this.beat = (this.beat || 0) + 1
    if ((this.t -= dt) < 0) {
      this.t = .5
      this.spawn()
      this.perch?.spawn()
    }
    const P = this.pl.p
    this.rats.list = this.rats.list.filter(a => {
      const dx = P[0] - a.p[0]
      const dz = P[2] - a.p[2]
      const d = Math.hypot(dx, dz)
      if (d > 26 || Math.abs(P[1] - a.p[1]) > 6) return false
      let k = dt
      if (a.st !== 'flee' && !this.w.visible.has(a.room.id)) {
        a.lag = (a.lag || 0) + dt
        if (this.beat + a.id & 3) return true
      }
      if (a.lag) {
        k = Math.max(dt, Math.min(.1, a.lag))
        a.lag = 0
      } /* as with the beetles in crawl.js */
      if (a.up) return this.perch.step(a, k, noise, beam)
      if (a.st === 'out' && a.q > 0 && (d < noise * 3.4 || d < 4 && beam && beam(a.p))) {
        a.st = 'in' /* thinks better of it */
      }
      if (a.st === 'out' || a.st === 'in') return this.slip(a, k)
      a.t -= k
      const cat = this.cats.list.find(c => Math.hypot(c.p[0] - a.p[0], c.p[2] - a.p[2]) < 1.8)
      if (a.st !== 'flee' && (cat || d < noise * 3.4 || d < 4 && beam && beam(a.p) && a.luck.chance(k * 1.5))) {
        a.st = 'flee'
        a.t = 0
        let b = 1e9
        for (const h of a.room.holesW) {
          const q = Math.hypot(h[0] - a.p[0], h[2] - a.p[2]) - .7 * Math.hypot(h[0] - P[0], h[2] - P[2])
          if (q < b) {
            b = q
            a.tg = h
          }
        }
        a.tg ||= this.some(a)
        if (a.luck.chance(.5)) this.audio.squeak(a.p)
      }
      if (a.st === 'idle') {
        a.v *= 1 - Math.min(1, k * 8)
        if (a.t < 0) {
          a.st = 'roam'
          a.tg = this.some(a)
          if (a.luck.chance(.7)) {
            const i = a.luck.chance(.5) ? 0 : 2
            const m = a.room.T + .12
            a.tg[i] = a.room.org[i] + (a.luck.chance(.5) ? m : a.room.size[i] - m)
          } /* rather along a wall than across the floor */
          a.t = 6
        }
      } else if (a.st === 'roam') {
        const q = this.step(a, k, .55 + a.id % 5 * .12, a.tg)
        if (q < .15 || a.t < 0) {
          a.st = 'idle'
          a.t = a.luck.f() * 3.5
        }
      } else {
        const q = this.step(a, k, 2.7, a.tg)
        if (a.t < -9) {
          a.t = 0
          a.st = 'idle'
        } /* it finds no way out, and sits still instead */ else if (q < 0) {
          a.tg = a.luck.chance(.4) ? a.luck.pick(a.room.holesW) : this.some(a)
        } /* no way through here */ else if (a.tg && q < .16 + .16 * a.s && a.room.holesW.includes(a.tg)) {
          if (!this.rats.list.some(b => b.st === 'in' && b.q > .45 && b.hole.at === a.tg)) {
            this.hole(a, a.tg, 'in')
          }
        } /* its nose is at the hole long before its middle is; one after the other */ else if (q < .14) a.tg = null
        if (!a.tg) {
          a.st = 'idle'
          a.t = 1
        }
      }
      return true
    })
    this.rats.sync(this.R.O)
  }
}
