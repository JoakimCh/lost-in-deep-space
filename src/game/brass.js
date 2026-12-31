// What a gun leaves on the floor: the empty cases it throws out, and the magazine he lets fall. They bounce, roll over
// and lie there until newer ones need the room.
import { pose } from '../render/poses.js'
import { Vec3, Quat, Euler } from '../lib/maths.js'
import { M } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('cartridges')
// ia is a quaternion here, and ip.w the size
const TURN = pose(
  'fn poseiq(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { let q = p * mix(ip.w, 1., isN); let t = 2. * cross(a.xyz, q); return q + a.w * t + cross(a.xyz, t) + ip.xyz * (1. - isN); }'
)
const instanced = g => toGeometry(g.finish(), new Float32Array(g.n * 4))

class Cases extends Herd {
  constructor(R, max) {
    const g = start(381)
    const q = { rust: .05, grow: 0 }
    const n = 10
    g.set(M.STEEL, [2, 1.35, .55], q).cyl([-.0095, 0, 0], [.0088, 0, 0], .0049, .0047, n).cyl([-.0102, 0, 0], [-.0092,
      0, 0], .005, .005, n)
    g.set(M.RUBBER, [.12, .1, .08], q).cyl([.0088, 0, 0], [.0095, 0, 0], .0036, .0036, n)
    g.set(M.STEEL, [1.3, .8, .5], q).cyl([-.0106, 0, 0], [-.01, 0, 0], .0022, .0022, 7)
    super(R, 'q', max, instanced(g), TURN)
  }

  sync(O) {
    crowd(this, this.list, (a, P, A, i) => {
      four(P, i, a.p[0] - O[0], a.p[1], a.p[2] - O[2], a.s)
      four(A, i, a.q.x, a.q.y, a.q.z, a.q.w)
    })
  }
}

const Q = () => new Quat().setFromEuler(new Euler(luck.f() * 6.3, luck.f() * 6.3, luck.f() * 6.3))
const up = new Vec3(0, 1, 0)

export class Brass {
  constructor(game) {
    this.g = game
    this.cases = new Cases(game.R, 48)
    this.mags = []
    this.live = []
    this.buf = []
    this.turn = new Quat()
    this.ax = new Vec3()
  }

  add(p, v, r, s, flat, mesh) {
    const b = { p, v, r, s, q: Q(), w: [luck.f() * 40 - 20, luck.f() * 40 - 20, luck.f() * 40 - 20], n: 0, t: 0,
      end: new Quat().setFromAxisAngle(up, luck.f() * 6.3).multiply(flat), mesh }
    this.live.push(b)
    return b
  }

  shell(p, v, size) {
    const L = this.cases.list
    if (L.length >= this.cases.max) {
      const old = L.shift()
      old.dead = 1
    }
    L.push(this.add(p, v, .005 * size, size, new Quat()))
  }

  magazine(p, v, mesh, q) {
    if (this.mags.length >= 6) {
      const o = this.mags.shift()
      o.dead = 1
      this.g.R.scene.remove(o.mesh)
    }
    const b = this.add(p, v, .014, 1, new Quat().setFromAxisAngle(new Vec3(0, 0, 1), Math.PI / 2), mesh)
    b.q.copy(q)
    b.w = [2 + luck.f() * 3, luck.f() * 2 - 1, luck.f() * 3 - 1.5]
    this.mags.push(b)
    this.g.R.scene.add(mesh)
  }

  ring(b, hard) { // brass tinkles, a magazine clatters, and moss swallows both
    const A = this.g.audio
    const soft = ['arbor', 'garden'].includes(this.g.w.cur?.type) ? .2 : 1
    const v = Math.min(1, hard / 3) * soft
    if (v < .06) return
    if (b.mesh) {
      A.noise(b.p, .3 * v, .06, 1500, 1.4, 'bandpass', .4, .001)
      A.tone(b.p, .16 * v, .09, 620 + luck.f() * 160, 380, 'triangle', .5, .001)
    } else {
      const f = 4300 + luck.f() * 1900
      A.tone(b.p, .09 * v, .16, f, f * .98, 'sine', .7, .001)
      A.tone(b.p, .05 * v, .08, f * 1.62, f * 1.6, 'sine', .5, .001)
    }
  }

  step(b, dt) {
    const w = this.g.w
    const p = b.p
    const v = b.v
    b.t += dt
    v[1] -= 9.8 * dt
    const hit = y => w.solid(p, b.r, y - b.r, y + b.r, this.buf).filter(q => q[4] - q[1] > .001)
    for (const a of [0, 2]) {
      const was = p[a]
      p[a] += v[a] * dt
      if (hit(p[1] + .006).length) {
        p[a] = was
        v[a] *= -.4
      }
    }
    // through the surface, and slowly on down
    const was = p[1]
    p[1] += v[1] * dt
    if (b.surf === undefined) b.surf = w.surfAt(p) ?? null
    if (b.surf !== null && !b.wet && p[1] < b.surf) {
      b.wet = 1
      this.g.impacts.splash([p[0], b.surf, p[2]], b.mesh ? .4 : .08)
    }
    if (b.wet) {
      for (let i = 0; i < 3; i++) v[i] *= Math.exp(-dt * 7)
    }
    const h = hit(p[1])
    if (h.length) {
      if (v[1] > 0) {
        p[1] = was
        v[1] = 0
      } else {
        const top = Math.max(...h.map(q => q[4]))
        p[1] = top < was + .03 ? top + b.r + .0005 : was
        if (b.n++ < 3 && !b.wet) this.ring(b, -v[1])
        v[1] *= b.mesh ? -.22 : -.38
        v[0] *= .62
        v[2] *= .62
        b.w = b.w.map(q => (q + luck.f() * 12 - 6) * .5)
        if (Math.abs(v[1]) < .28) b.down = 1
      }
    }
    if (b.down) {
      b.q.slerp(b.end, Math.min(1, dt * 16))
      v[0] *= Math.exp(-dt * 6)
      v[2] *= Math.exp(-dt * 6)
      if ((b.lie = (b.lie || 0) + dt) > .5) {
        b.q.copy(b.end)
        return true
      }
    } else {
      const l = Math.hypot(...b.w) || 1
      this.ax.set(b.w[0] / l, b.w[1] / l, b.w[2] / l)
      b.q.premultiply(this.turn.setFromAxisAngle(this.ax, l * dt))
    }
    return b.t > 6
  }

  update(dt) {
    const O = this.g.R.O
    const n = dt > .02 ? 2 : 1
    this.live = this.live.filter(b => {
      if (b.dead) return false
      for (let i = 0; i < n; i++) {
        if (this.step(b, dt / n)) return false
      }
      return true
    })
    for (const b of this.mags) {
      b.mesh.position.set(b.p[0] - O[0], b.p[1], b.p[2] - O[2])
      b.mesh.quaternion.copy(b.q)
    }
    if (this.cases.list.length) this.cases.sync(O)
  }
}
