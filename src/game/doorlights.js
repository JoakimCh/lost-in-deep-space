// The light on the plate beside a door: a ring when it will open, arrows while it moves, a red bar when it will not.
// Housing: doorPlate() in ship/innards.js.
import { pose } from '../render/poses.js'
import { M } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'

const POSE = pose(
  `
    fn posed(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let q = p * select(a.z, 1., isN > .5);
      let c = cos(ip.w);
      let s = sin(ip.w);
      return vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x) + ip.xyz * (1. - isN);
    }
  `
)

const icon = (seed, col, f) => {
  const g = start(seed)
  g.set(M.LAMP, col, { rust: 0, grow: 0, ex: 1 })
  f(g, (a, b, c, d) => g.quad([a, b, 0], [c, b, 0], [c, d, 0], [a, d, 0], [0, 0, 1]))
  return inst(g, [])
}

const ring = (g, y, r, w) => {
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * 6.2832
    const b = (i + 1) / 20 * 6.2832
    const P = (t, q) => [Math.cos(t) * q, y + Math.sin(t) * q, 0]
    g.quad(P(a, r), P(a, r + w), P(b, r + w), P(b, r), [0, 0, 1])
  }
}

const arrow = (g, s) => {
  for (const k of [0, .022]) {
    const x = s * (.012 + k)
    const w = s * .008
    const P = [[x, .055, 0], [x + w, .055, 0], [x + w + s * .017, .03, 0], [x + s * .017, .03, 0], [x, .005, 0], [x + w,
      .005, 0]]
    const q = (a, b, c, d) => g.quad(...(s > 0 ? [a, d, c, b] : [a, b, c, d]), [0, 0, 1])
    q(P[0], P[1], P[2], P[3])
    q(P[3], P[2], P[5], P[4])
  }
}

export class DoorLights {
  constructor(game) {
    const { R } = Object.assign(this, { game, R: game.R, w: game.w })
    const H = g => new Herd(R, 'd', 12, g, POSE)
    this.ready = H(icon(311, [.5, .72, .62], (g, box) => {
      ring(g, .03, .021, .006)
      box(-.03, -.066, .03, -.06)
    }))
    this.moving = H(icon(312, [.95, .55, .14], (g, box) => {
      arrow(g, 1)
      arrow(g, -1)
      box(-.03, -.066, .03, -.06)
    }))
    this.shut = H(icon(313, [.95, .13, .06], (g, box) => {
      ring(g, .03, .021, .006)
      box(-.014, .0265, .014, .0335)
      box(-.03, -.066, -.012, -.06)
    }))
  }

  update() {
    const all = [this.ready, this.moving, this.shut]
    const P = this.game.pl.p
    for (const h of all) h.list = []
    for (const id of this.w.visible) {
      const d = this.w.rooms.get(id)
      if (d?.keypads) {
        for (const k of d.keypads) {
          const o = this.w.doors.get(k.key)
          const p = k.w ||= k.p.map((v, i) => v + d.org[i])
          const q = Math.hypot(p[0] - P[0], p[2] - P[2])
          if (!o || q > 16) continue
          const no = this.w.locked(o)
          if (!no && !(d.live || d.cond === 'kept' || (o.seed >>> 9) % 10 < 5)) continue
          const h = no ? this.shut : o.t !== o.target ? this.moving : this.ready
          if (h.list.length < h.max) {
            h.list.push({ p, yaw: k.y ??= Math.atan2(k.n[0], k.n[1]), ph: 0, v: 0, s: q < 1.9 ? 1.22 : 1, id: 0 })
          }
          if (o.told !== o.target) {
            if (o.told !== undefined && q < 9) {
              this.game.audio.tone(p, .035, .11, o.target ? 720 : 560, o.target ? 960 : 420, 'sine', .3)
            }
            o.told = o.target
          }
        }
      }
    }
    for (const h of all) h.sync(this.R.O)
  }
}
