// Balls: he walks into one, and off it goes. In gyms and schools, and now and then a red one in a long corridor.
// A red one that has rolled away into the dark comes back, once. Never explained.
import { Vec3, Quat, Euler } from '../lib/maths.js'
import { Mesh } from '../lib/things.js'
import { M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'

const N = { rust: 0, grow: .1 }

const KIND = {
  leather: [.15, g => {
    g.set(M.CERAMIC, [.5, .25, .11], { ...N, ex: 2 }).blob(0, 0, 0, .15, .15, .15, 20, 0)
    g.set(M.RUBBER, [.7, .5, .4], N)
    for (const a of [0, 1.0472, 2.0944]) {
      g.tube(Array.from({ length: 25 }, (_, i) => {
        const t = i * .2618
        return [Math.cos(t) * Math.cos(a) * .15, Math.sin(t) * .15, Math.cos(t) * Math.sin(a) * .15]
      }), .0022, 4)
    }
  }],
  foot: [.11, g => {
    g.set(M.CERAMIC, [.95, .93, .86], { ...N, ex: 2 }).blob(0, 0, 0, .11, .11, .11, 20, 0)
    g.set(M.CERAMIC, [.06, .06, .07], { ...N, ex: 2 })
    for (let i = 0; i < 12; i++) {
      const y = i === 0 ? 1 : i === 11 ? -1 : i < 6 ? .447 : -.447
      const a = (i < 6 ? i : i + .5) * 1.2566
      const q = Math.sqrt(1 - y * y)
      const n = [Math.cos(a) * q, y, Math.sin(a) * q]
      g.cyl(n.map(v => v * .1), n.map(v => v * .1105), .032, .03, 5)
    }
  }],
  red: [.12, g => {
    g.set(M.CERAMIC, [.85, .09, .06], { ...N, ex: 2 }).blob(0, 0, 0, .12, .12, .12, 22, 0)
    g.set(M.CERAMIC, [.95, .9, .75], { ...N, ex: 2 }).tube(
      Array.from({ length: 29 }, (_, i) => [Math.cos(i * .2244) * .1185, 0, Math.sin(i * .2244) * .1185]),
      .008,
      6
    )
  }]
}

export class Balls {
  constructor(game) {
    this.g = game
    this.list = []
    this.geo = {}
    this.buf = []
    game.w.listeners.push((e, d) => {
      if (e === 'load') { if (d.balls?.length) game.w.soon(d, () => this.load(d)) }
      else {
        this.list = this.list.filter(b => b.d !== d || (game.R.scene.remove(b.m), false))
      }
    })
  }

  load(d) {
    for (const q of d.balls || []) {
      if (!KIND[q.k]) continue
      const [R, f] = KIND[q.k]
      const G = this.geo[q.k] ||= (() => {
        const g = start(371)
        f(g)
        return toGeometry(g.finish())
      })()
      const p = q.p.map((v, i) => v + d.org[i])
      p[1] = d.org[1] + (q.p[1] < .1 ? .02 : q.p[1]) + R
      if (this.g.w.solid(p, R, p[1] - R + .05, p[1] + R, this.buf, d.room).length) continue
      const m = new Mesh(G, this.g.R.mat)
      this.g.R.scene.add(m)
      this.list.push({ d, k: q.k, R, p, y: p[1], v: [0, 0], m, home: [...p],
        rot: new Quat().setFromEuler(new Euler(q.s % 6, q.s % 5, 0)), roll: 0 })
    }
  }

  kick(b, f = 4.2) {
    const y = this.g.pl.yaw
    b.v = [-Math.sin(y) * f, -Math.cos(y) * f]
    b.his = 1
    b.wait = 0
    this.g.audio.tone(b.p, .16, .13, 170, 80, 'sine', .4, .001)
    this.g.audio.noise(b.p, .12, .05, 700, 1, 'bandpass', .3, .001)
  }

  // A bullet: leather is flat afterwards. Not the red one, which has no mark on it. The bar only sends them off
  struck(e, v, max, bar) {
    let b = null
    let m = max
    for (const q of this.list) {
      const w = [q.p[0] - e[0], q.y - e[1], q.p[2] - e[2]]
      const t = w[0] * v[0] + w[1] * v[1] + w[2] * v[2]
      const l = Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - t * t))
      if (t > 0 && t - q.R < m && l < q.R + (bar ? .12 : .005)) {
        m = t - q.R
        b = q
      }
    }
    if (!b) return null
    this.push(b, v, bar ? 5.5 : 6.5)
    const A = this.g.audio
    A.tone(b.p, .3, .12, 190, 75, 'sine', .5, .001)
    if (!bar && b.k !== 'red' && !b.flat) {
      b.flat = 1
      b.v = b.v.map(q => q * .55)
      A.noise(b.p, .35, 1.6, 3000, .8, 'highpass', .4, .005)
      this.g.impacts.puff(b.p, [0, 1, 0], [.6, .58, .52], 2, .6)
    } else if (!bar && b.k === 'red') {
      this.g.react.once('redball', 'You look for the hole. There is no hole.')
    }
    return b
  }

  push(b, v, f) {
    const l = Math.hypot(v[0], v[2]) || 1
    b.v = [v[0] / l * f, v[2] / l * f]
    b.his = 1
    b.wait = 0
  }

  blast(c, r) {
    for (const b of this.list) {
      const v = b.p.map((q, i) => q - c[i])
      const l = Math.hypot(...v)
      if (l < r) this.push(b, v, 8 * (1 - l / r) + 1)
    }
  }

  see(see) {
    const P = this.g.pl.p
    for (const b of this.list) {
      if (Math.hypot(b.p[0] - P[0], b.p[2] - P[2]) < 2.2) {
        see(b.p, 2.4, .34, () => ({ label: b.back === 2 ? 'The red ball' : 'Kick the ball', f: () => {
          if (b.back === 2) {
            b.back = 3
            return this.g.ui.say(
              'You kicked it that way. It has come back.\nThe corridor is quite level. You check, with your cheek against the floor.',
              9
            )
          }
          this.kick(b)
        } }))
      }
    }
  }

  free(p, R, y) {
    const w = this.g.w
    const r = w.roomAtPos(p[0], y, p[2])
    return r && r.type !== 'ladder' && w.rooms.has(r.id) && !w.solid(p, R, y - R + .04, y + R, this.buf).length
  }

  update(dt) {
    const g = this.g
    const P = g.pl.p
    const A = g.audio
    const O = g.R.O
    for (const b of this.list) {
      const dx = b.p[0] - P[0]
      const dz = b.p[2] - P[2]
      const d = Math.hypot(dx, dz)
      const v = b.v
      b.m.visible = g.w.visible.has(g.w.roomAtPos(b.p[0], b.y, b.p[2])?.id) || d < 6
      if (d < b.R + .26 && d > .01 && Math.abs(P[1] - (b.y - b.R)) < .5 && g.pl.moving > .1) {
        const s = Math.max(.7, g.pl.moving * 1.25)
        const n = [dx / d, dz / d]
        if (v[0] * n[0] + v[1] * n[1] < s) {
          b.v = [n[0] * s, n[1] * s]
          b.his = 1
          b.wait = 0
          if (!(b.quiet > 0)) {
            b.quiet = .4
            A.tone(b.p, .07, .1, 150, 85, 'sine', .3, .001)
          }
        }
      }
      b.quiet = (b.quiet || 0) - dt
      const sp = Math.hypot(...b.v)
      if (sp > .02) {
        const n = Math.max(1, Math.ceil(sp * dt / .05))
        for (let i = 0; i < n; i++) {
          for (const k of [0, 1]) {
            const q = [...b.p]
            q[k * 2] += b.v[k] * dt / n
            if (this.free(q, b.R, b.y)) {
              b.p = q
            } else {
              if (Math.abs(b.v[k]) > .5) {
                A.tone(b.p, Math.min(.2, .05 * Math.abs(b.v[k])), .12, 140, 78, 'sine', .4, .001)
                A.noise(b.p, .03 * Math.abs(b.v[k]), .05, 500, 1, 'bandpass', .3, .001)
              }
              b.v[k] *= -.52
            }
          }
        }
        const k = Math.max(0, 1 - (.32 + sp * .16 + (b.flat ? 5 : 0)) * dt / Math.max(sp, .1))
        b.v = b.v.map(q => q * k)
        b.rot.premultiply(new Quat().setFromAxisAngle(new Vec3(b.v[1] / sp, 0, -b.v[0] / sp), sp * dt / b.R))
        if ((b.roll -= dt) < 0 && sp > .25) {
          b.roll = .22
          A.noise(b.p, Math.min(.05, .014 * sp), .3, 240 + sp * 40, 1.2, 'bandpass', .4, .1)
        }
      } else if (b.k === 'red' && b.his && !b.back && d > 7 && !g.save.felt.ball) {
        if (!b.at) b.at = [P[0], P[2]]
        b.wait = (b.wait || 0) + dt
        if (b.wait > 9 && !this.lit(b)) {
          b.back = 1
          g.save.felt.ball = 1
          g.save.hints++
        }
      } // it lies out there in the dark for a while
      if (b.back === 1) {
        const l = Math.max(d, .1)
        const s = Math.min(1.7, .35 + d * .22)
        if (d < 1.5 || (b.gone = (b.gone || 0) + dt) > 25) {
          b.back = 2
        } else {
          b.v[0] += (-dx / l * s - b.v[0]) * Math.min(1, dt * 2)
          b.v[1] += (-dz / l * s - b.v[1]) * Math.min(1, dt * 2)
        }
      }
      if (b.flat < 2) b.flat = Math.min(2, b.flat + dt * .9)
      const q = b.flat ? 1 - .62 * (b.flat - 1) : 1
      b.m.scale.set(2 - q > 1.12 ? 1.12 : 2 - q, q, 2 - q > 1.12 ? 1.12 : 2 - q)
      b.m.position.set(b.p[0] - O[0], b.y - b.R * (1 - q), b.p[2] - O[2])
      if (b.flat) {
        this.up ||= new Quat()
        b.rot.slerp(this.up, Math.min(1, dt * 3))
      }
      b.m.quaternion.copy(b.rot)
    }
  }

  lit(b) {
    return this.g.lampOn && this.g.save.lamp > 0 && this.g.beamHits([...b.p]) &&
      Math.hypot(b.p[0] - this.g.pl.p[0], b.p[2] - this.g.pl.p[2]) < 9
  }
}
