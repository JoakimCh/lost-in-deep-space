// Drops that gather on whatever hangs lowest above a leak, let go, and land with a ring in the water and a sound from
// that very place. Where they are: src/ship/leak.js
import { pose } from '../render/poses.js'

import { M } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('drips')
// a: width, height
const POSE = pose(
  'fn posedrop(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { return mix(p * a.xyx + ip.xyz, p, isN); }'
)
const inst = g => toGeometry(g.finish(), new Float32Array(g.n * 4))

export class Bits extends Herd {
  constructor(R, max, draw) {
    const g = start(318)
    draw(g)
    super(R, 'd', max, inst(g), POSE)
  }

  sync(O) {
    crowd(this, this.list, (a, P, A, i) => {
      four(P, i, a[0] - O[0], a[1], a[2] - O[2], 0)
      four(A, i, a[3], a[4], 0, 0)
    })
  }
}

const WET = [.34, .37, .38]
const CLEAN = { rust: 0, grow: 0, ex: 2 }
const FAR = 13

export class Drips {
  constructor(game) {
    this.g = game
    this.drops = new Bits(game.R, 60, g => g.set(M.CERAMIC, WET, CLEAN).blob(0, 0, 0, 1, 1, 1, 8, 0))
    this.rings = new Bits(game.R, 12, g =>
      g.set(M.CERAMIC, WET, CLEAN).tube(
        Array.from({ length: 33 }, (_, i) => [Math.sin(i / 32 * 6.2832), 0, Math.cos(i / 32 * 6.2832)]),
        .035,
        4
      ))
    this.fly = []
    this.waves = []
  }

  top(d, q) { // what hangs lowest above it
    const h = touch(d, [q.p[0], q.p[1] + .3, q.p[2]], [0, 1, 0], d.size[1])
    return h ? q.p[1] + .3 + h[0] : d.size[1] - .02
  }

  land(q, w) {
    const A = this.g.audio
    const k = q.kind
    this.waves.push({ w: [w[0], w[1], w[2]], R: q.R, t: 0 })
    const n = 2 + (luck.f() * 3 | 0)
    for (let i = 0; i < n && this.fly.length < 30; i++) {
      const a = luck.f() * 6.3
      const v = .15 + luck.f() * .3
      this.fly.push([w[0], w[1] + .004, w[2], Math.cos(a) * v, .7 + luck.f() * .7, Math.sin(a) * v, w[1]])
    }
    const f = { pail: 760, pot: 980, bowl: 620, floor: 1250 }[k] * (.92 + luck.f() * .2)
    A.tone(w, k === 'floor' ? .05 : .1, .09, f, f * 1.85, 'sine', 1.1, .002)
    if (k === 'floor') {
      A.noise(w, .07, .05, 2600, .8, 'bandpass', .7, .002)
    } else if (k !== 'bowl') A.tone(w, .025, .3, f * 2.7, f * 2.68, 'sine', .9, .002)
  }

  update(dt) {
    const g = this.g
    const P = g.pl.p
    const L = this.drops.list
    const O = g.R.O
    L.length = 0
    let looked = 0
    for (const d of g.w.rooms.values()) {
      if (!d.drips?.length || Math.abs(d.org[1] - P[1]) > 3) continue
      for (const q of d.drips) {
        const w = q.w ||= q.p.map((v, i) => v + d.org[i])
        if (Math.hypot(w[0] - P[0], w[2] - P[2]) > FAR) continue
        if (q.top === undefined) {
          if (looked++ || !d.mesh) continue
          q.top = this.top(d, q) + d.org[1]
        }
        if (q.v === undefined) {
          q.t += dt / (q.now ||= q.every)
          if (q.t >= 1) {
            q.v = 0
            q.y = q.top - .007
          }
        } else {
          q.v += 9.8 * dt
          q.y -= q.v * dt
          if (q.y <= w[1]) {
            this.land(q, w)
            q.v = undefined
            q.t = 0
            q.now = q.every * (.85 + luck.f() * .3)
          }
        }
        if (!g.w.visible.has(d.id) || L.length > 24) continue
        const s = Math.min(1, q.t)
        if (q.v === undefined) {
          L.push([w[0], q.top - .001 - .005 * s * s, w[2], .0018 + .003 * s, .001 + .0055 * s * s])
        } else {
          L.push([w[0], q.y, w[2], .0042, .0045 + Math.min(.02, q.v * .004)])
        }
      }
    }
    this.fly = this.fly.filter(f => {
      f[4] -= 9.8 * dt
      for (let i = 0; i < 3; i++) f[i] += f[3 + i] * dt
      if (f[1] < f[6]) return false
      L.push([f[0], f[1], f[2], .0018, .0018])
      return true
    })
    const W = this.rings.list
    W.length = 0
    this.waves = this.waves.filter(a => {
      a.t += dt
      const k = a.t / .75
      const r = .012 + a.t * .3
      if (k >= 1 || r > a.R * .85) return false
      W.push([a.w[0], a.w[1] + .0012 - k * .0012, a.w[2], r, .06 * (1 - k)])
      return W.length < 12
    })
    for (const h of [this.drops, this.rings]) {
      if (h.list.length || h.g.instanceCount) h.sync(O)
    }
  }
}
