import { climb, drop } from './climb.js'

export class Player {
  constructor(world) {
    this.w = world
    this.p = [0, 0, 0]
    this.v = [0, 0, 0]
    this.yaw = 0
    this.pitch = 0
    this.h = 1.68
    this.crouch = false
    this.bob = 0
    this.step = 0
    this.buf = []
    this.onLadder = false
    this.lean = 0
    this.moving = 0
  }

  update(dt, inp, speedMul = 1) {
    this.up2 = Math.max(0, (this.up2 || 0) - dt)
    if (this.climb) return this.haul(dt)
    if (this.rung) return climb(this, dt, inp, speedMul)
    if (this.surf !== undefined && this.swims(dt, inp, speedMul)) return
    this.swim = 0
    this.air = this.w.cur?.type === 'duct' && !this.w.cur.big
    const w = this.w
    const p = this.p
    const r = .27
    const f = inp.y
    const s = inp.x
    const cy = Math.cos(this.yaw)
    const sy = Math.sin(this.yaw)
    let sp = (this.air && this.h < 1.3 ? inp.run ? 2.7 : 1.9 : this.crouch ? 1.1 : inp.run ? 3.7 : 2.05) * speedMul
    // no room to stand up
    const low = !this.crouch && (this.h < 1.3 || this.air) &&
      w.solid(p, r * .9, p[1] + 1.12, p[1] + 1.76, this.buf).length > 0
    this.h += (Math.max(this.crouch || low ? .95 : 1.68, this.minH || 0) - this.h) *
      Math.min(1, dt * ((this.rise = Math.max(0, (this.rise || 0) - dt)) ? 3 : 9))
    let vx = (-sy * f + cy * s) * sp
    let vz = (-cy * f - sy * s) * sp
    const room = w.cur
    this.onLadder = false
    if (room?.type === 'drift' && w.rooms.has(room.id)) {
      return this.fly(dt, f, s, inp.run ? 1.7 : 1, w.rooms.get(room.id))
    }
    this.aloft = 0
    const D = w.rooms.get(room?.id)
    const top = D && D.size[1] < 4 ? D.org[1] + D.size[1] - 1.78 : 1e9
    const a = Math.min(1, dt * (this.gnd ? 10 : 4))
    this.top = top
    this.base ??= p[1]
    this.v[0] += (vx - this.v[0]) * a
    this.v[2] += (vz - this.v[2]) * a
    for (const ax of [0, 2]) { // slide along boxes
      p[ax] += this.v[ax] * dt
      for (const b of w.solid(p, r, p[1] + .05, p[1] + this.h + .08, this.buf)) {
        if (b[6] || !this.bars(b, top)) continue
        const c = p[ax]
        const lo = b[ax] - r
        const hi = b[ax + 3] + r
        const q = c - lo < hi - c ? lo : hi
        if (Math.abs(q - c) < .35) {
          p[ax] = q
          this.v[ax] = 0
        }
      }
    }
    this.round(r, .05, .08)
    let ground = -1e9
    for (const b of w.solid(p, r * .6, p[1] - 1.2, p[1] + .42, this.buf)) {
      if (b[4] <= p[1] + .42) ground = Math.max(ground, b[4])
    }
    if (this.v[1] > 0 && !this.gnd &&
      (D && p[1] + this.h + .12 > D.org[1] + D.size[1] ||
        w.solid(p, r * .8, p[1] + this.h - .1, p[1] + this.h + .1, this.buf).length))
    {
      this.v[1] = 0
    }
    const was = this.gnd
    const fell = this.v[1]
    if (p[1] > ground + .02) {
      if (ground < -1e8 && !w.rooms.has(w.cur?.id)) { this.v[1] = 0 }
      else {
        this.v[1] -= 9 * dt
        p[1] = Math.max(ground, p[1] + this.v[1] * dt)
        if (p[1] === ground) this.v[1] = 0
      }
    } else {
      p[1] += (ground - p[1]) * Math.min(1, dt * 14)
      this.v[1] = 0
    }
    this.gnd = p[1] <= ground + .03
    if (this.gnd) this.base = ground
    const sv = Math.hypot(this.v[0], this.v[2])
    this.moving = sv
    this.bob += sv * dt * 2.1
    this.step += sv * dt / (this.crouch ? .9 : .78)
    this.stepped = null
    if (!this.gnd) this.step = .3
    if (this.step > 1 || !was && this.gnd && fell < -1.2) {
      this.step %= 1
      this.stepped = 'walk'
    }
    if ((this.look = (this.look || 0) - dt) < 0) {
      this.look = .12
      const q = [p[0] - sy * .5, p[1], p[2] - cy * .5]
      let hi = 0
      if (this.gnd && this.h > 1.5) {
        for (const b of w.solid(q, .2, p[1] + .43, p[1] + 1.7, this.buf)) hi = Math.max(hi, b[4])
      }
      this.hurdle = hi > 0 && hi < Math.min(p[1] + .98, top)
    }
  }

  // ---- deep water. surf is the height of the surface where he is, set by the game; undefined where there is none. His
  // body lies flat then: p is just under him, h the short way up to his eyes
  swims(dt, inp, k) {
    const p = this.p
    const v = this.v
    const w = this.w
    const S = this.surf
    const f = inp.y
    const s = inp.x
    const up = this.pitch
    const r = .27
    let g = -1e9
    for (const b of w.solid(p, r * .6, p[1] - 2.6, p[1] + .3, this.buf)) {
      if (b[4] <= p[1] + .32) g = Math.max(g, b[4])
    }
    const room = w.cur
    const D = w.rooms.get(room?.id)
    const eye = p[1] + this.h
    const duck = this.crouch
    if (!this.swim) {
      if (!(S - p[1] > 1.42 || duck && S - p[1] > .5 && this.gnd)) return false
      const e = Math.min(eye, S + .5)
      this.swim = 1
      this.h = .34
      p[1] = e - .34
      this.onLadder = false
      v[1] = Math.min(0, v[1]) * .4
      this.dip = 1
    } // it is shallow enough to stand
    else if (!duck && g > -1e8 && S - g < 1.28 && eye > S - .35 &&
      !w.solid(p, r * .8, g + .45, g + 1.5, this.buf).length)
    {
      this.swim = 0
      this.h = eye - g
      p[1] = g
      v[1] = 0
      this.gnd = true
      return false
    }
    // at the surface he stays there, unless he looks well down
    this.aloft = 0
    this.gnd = false
    this.h = .34
    const d = this.dir()
    const c = Math.cos(this.yaw)
    const n = Math.sin(this.yaw)
    const a = (inp.run ? 5.4 : 3.6) * k * dt
    const under = S + .1 - eye
    const top = under < .12
    const flat = top && up > -.42 && !duck
    const l = flat ? Math.hypot(d[0], d[2]) || 1 : 1
    v[0] += (d[0] / l * f + c * s) * a
    v[2] += (d[2] / l * f - n * s) * a
    if (!flat) v[1] += d[1] * f * a
    v[1] += (duck ? -.7 : top ? under * 9 : 1.1) * dt
    if (this.up2 > 0) v[1] += 3 * dt
    const q = Math.exp(-dt * 2.1)
    v[0] *= q
    v[2] *= q
    v[1] *= top && !duck && flat ? Math.exp(-dt * 5) : q
    const was = [p[0], p[2]]
    let wall = 0
    for (const x of [0, 2]) {
      p[x] += v[x] * dt
      for (const b of w.solid(p, r, p[1] + .1, p[1] + .44, this.buf)) {
        if (b[6]) continue
        const lo = b[x] - r
        const hi = b[x + 3] + r
        const t = p[x] - lo < hi - p[x] ? lo : hi
        if (Math.abs(t - p[x]) < .35) {
          p[x] = t
          v[x] = 0
          wall = 1
        }
      }
    }
    this.round(r, .1, .1)
    p[1] += v[1] * dt
    for (const b of w.solid(p, r * .8, p[1], p[1] + .46, this.buf)) {
      const u = b[4] - p[1]
      const e = p[1] + .46 - b[1]
      if (u < .3 && u <= e) {
        p[1] = b[4]
        v[1] = Math.max(0, v[1])
      } else if (e < .3) {
        p[1] = b[1] - .46
        v[1] = Math.min(0, v[1])
      }
    }
    if (D) {
      const lo = D.org[1] + .02
      const hi = D.org[1] + D.size[1] - .5
      if (p[1] < lo && !(room.type === 'ladder' && D.room.down)) {
        p[1] = lo
        v[1] = Math.max(0, v[1])
      }
      if (p[1] > hi) {
        p[1] = hi
        v[1] = Math.min(0, v[1])
      }
    }
    if (p[1] > S - .24) {
      p[1] = S - .24 + (p[1] - S + .24) * Math.exp(-dt * 9)
      v[1] = Math.min(v[1], 0)
    }
    // an edge within reach: up and over
    if (wall && top && (f > .3 || this.up2 > 0)) {
      const o = [p[0] - n * .55, S, p[2] - c * .55]
      let hi = -1e9
      for (const b of w.solid(o, .16, S - .5, S + .55, this.buf)) hi = Math.max(hi, b[4])
      if (hi > S - .5 && hi < S + .5 && !w.solid(o, .2, hi + .06, hi + 1.3, this.buf).length) {
        this.climb = { t: 0, a: [...p], b: [o[0], hi, o[2]], e: eye }
        this.swim = 0
        return true
      }
    }
    const sv = Math.hypot(p[0] - was[0], p[2] - was[1]) / Math.max(dt, 1e-4)
    this.moving = Math.min(1.2, sv)
    this.bob += dt * .4
    this.stepped = null
    this.stroke = (this.stroke || 0) + (Math.abs(f) + Math.abs(s) > .1 ? dt * (inp.run ? 1.15 : .8) : 0)
    if (this.stroke > 1) {
      this.stroke = 0
      this.pull = top ? 1 : 2
    }
    this.hurdle = false
    this.base = p[1]
    return true
  }

  haul(dt) { // out over the edge, eyes first
    // through a window: a leg over the sill, head down under the frame, and the other leg after
    if (this.climb.m) {
      const q = this.climb
      const p = this.p
      const s = x => x * x * (3 - 2 * x)
      q.t = Math.min(1, q.t + dt / 1.7)
      const k = q.t
      const i = k < .5
      const u = s(i ? k * 2 : k * 2 - 1)
      const A = i ? q.a : q.m
      const B = i ? q.m : q.b
      const eye = q.sill + .62
      p[0] = A[0] + (B[0] - A[0]) * u
      p[2] = A[2] + (B[2] - A[2]) * u
      const y = i ? q.e + (eye - q.e) * u : eye + (q.b[1] + 1.4 - eye) * u
      p[1] = q.a[1] + (q.b[1] - q.a[1]) * k + Math.sin(Math.PI * k) ** .7 * (q.sill - q.a[1])
      this.h = y - p[1]
      this.v = [0, 0, 0]
      this.moving = .4
      this.stepped = null
      if (k === 1) {
        this.climb = null
        this.gnd = true
        this.base = p[1]
        this.rise = .6
        this.crouch = false
        this.stepped = 'walk'
      }
      return
    }
    const q = this.climb
    const p = this.p
    q.t = Math.min(1, q.t + dt / .75)
    const t = q.t * q.t * (3 - 2 * q.t)
    const e = q.e + (q.b[1] + .8 - q.e) * Math.min(1, t * 1.35)
    p[0] = q.a[0] + (q.b[0] - q.a[0]) * t
    p[2] = q.a[2] + (q.b[2] - q.a[2]) * t
    p[1] = q.a[1] + (q.b[1] - q.a[1]) * t
    this.h = e - p[1]
    this.v = [0, 0, 0]
    this.moving = .4
    this.stepped = null
    if (q.t === 1) {
      this.climb = null
      this.gnd = true
      this.base = p[1]
      this.crouch = false
      this.rise = 1.4
    }
  }

  jump() {
    if (this.rung) return drop(this)
    if (this.swim) {
      this.up2 = .5
      return
    }
    if (!this.gnd || this.onLadder || this.aloft || this.h < 1.3 || this.minH > .3) return
    this.v[1] = 3.35
    this.p[1] += .025
    this.gnd = false
    this.stepped = 'walk'
  }

  // what he cannot get over: anything too high to step on from where his feet are, and thin things (railings, glass),
  // and whatever is too near the ceiling to stand on
  bars(b, top) {
    const y = this.p[1]
    return b[4] > y + .38 || b[4] > top ||
      b[4] > this.base + .85 && b[4] > y + .05 && (b[6] ? b[6] * 2 : Math.min(b[3] - b[0], b[5] - b[2])) < .2
  }

  round(r, a, b) { // slide around what is round
    const p = this.p
    const v = this.v
    for (const q of this.w.solid(p, r, p[1] + a, p[1] + this.h + b, this.buf)) {
      if (q[6] && (this.aloft || this.bars(q, this.top))) {
        const x = p[0] - (q[0] + q[3]) / 2
        const z = p[2] - (q[2] + q[5]) / 2
        const d = Math.hypot(x, z)
        const R = q[6] + r
        if (R - d > .4 || d < .01) continue
        const nx = x / d
        const nz = z / d
        const s = v[0] * nx + v[2] * nz
        p[0] += nx * (R - d)
        p[2] += nz * (R - d)
        if (s < 0) {
          v[0] -= nx * s
          v[2] -= nz * s
        }
      }
    }
  }

  // no weight: he drifts where he looks, slows on the air, and comes softly off whatever he meets
  fly(dt, f, s, k, d) {
    const p = this.p
    const v = this.v
    const D = this.dir()
    const w = this.w
    const r = .27
    const c = Math.cos(this.yaw)
    const n = Math.sin(this.yaw)
    const a = 1.7 * k * dt
    if (!this.aloft) {
      this.aloft = 1
      v[1] = Math.max(v[1], .34)
    }
    this.h += (1.02 - this.h) * Math.min(1, dt * 1.6)
    this.moving = 0
    this.stepped = null
    this.crouch = false
    v[0] += (D[0] * f + c * s) * a
    v[1] += D[1] * f * a
    v[2] += (D[2] * f - n * s) * a
    const sp = Math.hypot(...v)
    const q = Math.exp(-dt * (.32 + Math.max(0, sp - 1.6) * 1.4))
    for (let i = 0; i < 3; i++) v[i] *= q
    for (const x of [0, 2]) {
      p[x] += v[x] * dt
      for (const b of w.solid(p, r, p[1] + .12, p[1] + this.h + .1, this.buf)) {
        if (b[6]) continue
        const lo = b[x] - r
        const hi = b[x + 3] + r
        const t = p[x] - lo < hi - p[x] ? lo : hi
        if (Math.abs(t - p[x]) < .35) {
          p[x] = t
          v[x] *= -.3
        }
      }
    }
    this.round(r, .12, .1)
    p[1] += v[1] * dt
    const lo = d.org[1] + .02
    const hi = d.org[1] + d.size[1] - this.h - .22
    if (p[1] < lo) {
      p[1] = lo
      v[1] = Math.abs(v[1]) * .3
    }
    if (p[1] > hi) {
      p[1] = hi
      v[1] = -Math.abs(v[1]) * .3
    }
    for (const b of w.solid(p, r * .8, p[1] + .02, p[1] + this.h + .1, this.buf)) {
      const up = b[4] - p[1]
      const dn = p[1] + this.h + .1 - b[1]
      if (up < .3 && up <= dn) {
        p[1] = b[4]
        v[1] = Math.abs(v[1]) * .3
      } else if (dn < .3) {
        p[1] = b[1] - this.h - .1
        v[1] = -Math.abs(v[1]) * .3
      }
    }
  }

  camera(cam, O, t) {
    const b = Math.min(1, this.moving / 2)
    const y = Math.sin(this.bob * 2) * .022 * b + Math.sin(t * .9) * .004 + (this.swim ? Math.sin(t * 1.7) * .018 : 0)
    const x = Math.cos(this.bob) * .018 * b
    cam.position.set(this.p[0] - O[0] + Math.cos(this.yaw) * x, this.p[1] - O[1] + this.h + y,
      this.p[2] - O[2] - Math.sin(this.yaw) * x)
    cam.rotation.set(this.pitch, this.yaw, -x * .15 + (this.swim ? Math.sin((this.stroke || 0) * 6.283) * .022 : 0),
      'YXZ')
    cam.updateMatrixWorld()
  }

  dir() {
    const c = Math.cos(this.pitch)
    return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]
  }
}
