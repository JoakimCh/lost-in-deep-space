// Moves the ribbons at the outlets, breathes with the fans and pulses the light behind the slow ones.
import { pose } from '../render/poses.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { M } from '../ship/geo.js'

const TINTS = [[.9, .2, .14], [.95, .72, .2], [.2, .5, .62], [.92, .9, .8]]
// rig.x: how far down the ribbon, rig.y: which strip. ia.x: time, ia.y: wind 0-1
const POSE = pose(
  `
    fn posea(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) {
        let k = r.x;
        let w = a.y;
        let f = sin(a.x * (7. + r.y) - k * 5. + r.y * 2.1);
        q.y = -k * .52 * (1. - w * .45) + f * .02 * k * w;
        q.z += k * .4 * w + f * .07 * k * w;
        q.x += sin(a.x * 3.1 + r.y * 1.7 - k * 3.) * .02 * k * w;
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)

export class Air {
  constructor(R, w, pl, audio) {
    Object.assign(this, { R, w, pl, audio, t: 0, h: TINTS.map((tint, j) => {
      const g = start(30 + j)
      const rig = []
      g.set(M.CERAMIC, tint, { rust: 0, grow: 0, ex: 2 })
      for (let s = 0; s < 3; s++) {
        for (let i = 0; i < 6; i++) {
          for (const back of [0, 1]) {
            const x = -.07 + s * .07
            const n = g.n
            const P = [[x - .02, 0, 0], [x + .02, 0, 0], [x + .02, 0, 0], [x - .02, 0, 0]]
            g.quad(...(back ? [P[1], P[0], P[3], P[2]] : P), [0, 0, back ? -1 : 1], [[0, 0], [1, 0], [1, 1], [0, 1]])
            for (let q = n; q < g.n; q++) {
              rig[q * 4] = (i + (q - n < 2 ? 1 : 0)) / 6
              rig[q * 4 + 1] = s
            }
          }
        }
      }
      return new Herd(R, 'i', 8, inst(g, rig), POSE)
    }) })
  }

  update(dt) {
    const P = this.pl.p
    const near = this.w.visible
    const T = this.R.time
    for (const h of this.h) h.list = []
    let hum = null
    let draft = null
    let best = 9
    for (const id of near) {
      const d = this.w.rooms.get(id)
      if (!d?.airs) continue
      for (const a of d.airs) {
        const p = a.w ||= a.p.map((v, i) => v + d.org[i])
        const q = Math.hypot(p[0] - P[0], p[2] - P[2])
        if (q > 22) continue
        if (a.t === 'steam') continue
        if (a.t === 'draft') { if (id === this.w.cur?.id) draft = p }
        else if (a.t === 'ribbon') {
          const H = this.h[a.c]
          if (H.list.length < 8) {
            H.list.push({ p, yaw: a.y ??= Math.atan2(a.n[0], a.n[2]), ph: T + p[0],
              v: d.live || d.cond === 'kept' ? .36 + .12 * Math.sin(T * .7 + p[2]) : .03, s: 1, id: 0 })
          }
        } else if (a.on || d.live) {
          if (q < best) {
            best = q
            hum = a
          }
          if (a.r === 1) {
            a.l ??= d.lampsW.find(l => Math.hypot(l.p[0] - p[0], l.p[2] - p[2]) < .5) || 0
            if (a.l) {
              a.k0 ??= [...a.l.c]
              const k = .62 + .38 * Math.sin(T * 1.21 * 6)
              a.l.c = a.k0.map(v => v * k)
            }
          }
        }
      }
    }
    let fan = null
    let fd = 14
    for (const o of this.w.doors.values()) {
      if (o.kind === 'fan' && o.t < .6 && !o.dead) {
        const q = Math.hypot(o.p[0] - P[0], o.p[2] - P[2])
        if (q < fd && Math.abs(o.p[1] - P[1]) < 3) {
          fd = q
          fan = o
        }
      }
    }
    if (fan) {
      const n = Math.floor(fan.ang / 2.0944)
      if (n !== this.beat) {
        this.beat = n
        this.audio.noise([fan.p[0], fan.p[1] + 1.5, fan.p[2]], .16, .9, 150, .8, 'lowpass', .25, .5)
      }
    }
    if (draft && (this.g = (this.g || 0) - dt) < 0) {
      this.g = 1.6
      this.audio.noise(null, .035 + .02 * Math.sin(T * .4), 2.6, 260 + 120 * Math.sin(T * .23), 1.6, 'bandpass', .8, 1)
    }
    if (hum && (this.t -= dt) < 0) {
      this.t = 1.1
      const b = hum.r === 1
      this.audio.noise(hum.w, b ? .11 : .08, 1.9, b ? 130 : 420, .7, 'lowpass', .5, .6)
      this.audio.tone(hum.w, .018, 1.9, b ? 41 : 96, b ? 42 : 97, 'triangle', .4, .6)
    }
    for (const h of this.h) h.sync(this.R.O)
  }
}
