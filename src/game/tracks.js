// Wet footprints. His own, for a while after he has been in water. And once in the whole game, by a lit pool, somebody
// else's: bare, smaller, and still wet.
import { pose } from '../render/poses.js'
import { M } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'

const LAST = 34 // steps before his boots are dry
const POSE = pose(
  `
    fn poset(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) {
        q.x *= a.z * select(1., -1., a.w > .5);
        q.z *= mix(1., a.z, .4);
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);
      return select(q + ip.xyz, q, isN > .5);
    }
  `
)
const O = { rust: 0, grow: 0, ex: 0 }

const flat = (g, x, z, a, b, n = 12) => {
  for (let i = 0; i < n; i++) {
    const t = i / n * 6.2832
    const u = (i + 1) / n * 6.2832
    const w = v => 1 + .1 * Math.sin(v * 3 + x * 90)
    g.quad([x, .004, z], [x + Math.sin(t) * a * w(t), .004, z + Math.cos(t) * b * w(t)], [x + Math.sin(u) * a * w(u),
      .004, z + Math.cos(u) * b * w(u)], [x, .004, z], [0, 1, 0])
  }
}

function boot() {
  const g = start(361)
  g.set(M.SCREEN, [1, 1, 1], O)
  for (let i = 0; i < 6; i++) {
    flat(g, i & 1 ? .006 : -.004, .115 - i * .03, .047 - Math.abs(i - 1.6) * .005, .0115)
  }
  flat(g, 0, -.105, .034, .014)
  flat(g, .002, -.135, .03, .01)
  for (let i = 0; i < 4; i++) flat(g, -.05 + i * .037, .16 + (i % 2) * .03, .005, .006, 7)
  return inst(g, [])
}

function bare() {
  const g = start(362)
  g.set(M.SCREEN, [1, 1, 1], O)
  flat(g, 0, .045, .036, .034, 16)
  flat(g, .012, -.005, .017, .04, 14)
  flat(g, 0, -.075, .025, .03, 16)
  for (let i = 0; i < 5; i++) {
    flat(g, -.026 + i * .0145, .1 - i * i * .0022, i ? .0065 : .0105, i ? .008 : .012, 9)
  }
  return inst(g, [])
}

export class Tracks {
  constructor(game) {
    this.g = game
    this.mine = new Herd(game.R, 'x', LAST + 8, boot(), POSE)
    this.other = new Herd(game.R, 'x', 40, bare(), POSE)
    this.wet = 0
    this.side = 0
    game.w.listeners.push((e, d) => {
      if (e === 'load') this.visitor(d)
    })
  }

  // From the foot of the pool steps to a door he could have used, and a little way out of it
  visitor(d) {
    const s = this.g.save
    const w = this.g.w
    if (!d.pool?.lit || s.felt.tracks || this.other.list.length || s.hours < 1.5) return
    const at = p => [p[0] + d.org[0], d.org[1], p[2] + d.org[2]]
    const buf = []
    let best = null
    for (const f of d.pool.feet) {
      for (const h of d.holesW) {
        const a = at(f)
        const L = Math.hypot(h[0] - a[0], h[2] - a[2])
        const n = [(h[0] - a[0]) / L, (h[2] - a[2]) / L]
        if (h[1] > d.org[1] + 1.6 || best && L > best.L) continue
        let ok = true
        for (let t = 0; t < L - .5 && ok; t += .25) {
          ok = !w.solid([a[0] + n[0] * t, d.org[1], a[2] + n[1] * t], .2, d.org[1] + .1, d.org[1] + 1.4, buf).length
        }
        if (ok) best = { a, n, L }
      }
    }
    if (!best) return
    const { a, n, L } = best
    const yaw = Math.atan2(n[0], n[1])
    for (let t = .1, i = 0; t < L + 1.7 && i < 40; t += .5, i++) {
      const o = i & 1 ? .075 : -.075
      this.other.list.push({ p: [a[0] + n[0] * t - n[1] * o, d.org[1], a[2] + n[1] * t + n[0] * o],
        yaw: yaw + (Math.sin(i * 7.3) * .1), ph: 0, v: 0, s: 1, s0: 1 - .35 * Math.max(0, t - L * .6) / L, id: i & 1 })
    }
    this.home = d
    this.t = 0
  }

  see(see) {
    const L = this.other.list
    const P = this.g.pl.p
    if (!L.length || L[0].s < .45) return
    for (const a of L) {
      if (Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) < 2.2) {
        see([a.p[0], a.p[1] + .02, a.p[2]], 2.6, .3, () => ({ label: 'Wet footprints', f: () => {
          const s = this.g.save
          if (!s.felt.tracks2) {
            s.felt.tracks2 = 1
            s.hints++
          }
          this.g.ui.say(
            'Bare feet, smaller than yours. They come out of the water and go to the door.\nThe nearest one is getting smaller while you look at it.',
            9
          )
        } }))
      }
    }
  }

  update(dt, deep, stepped) {
    const g = this.g
    const P = g.pl.p
    const M1 = this.mine
    const X = this.other
    if (deep > .04) {
      this.wet = 1
    } else if (stepped === 'walk' && this.wet > 0) {
      this.wet = Math.max(0, this.wet - 1 / LAST)
      if (Math.abs(g.pl.v[1]) < .1 && !g.sit) {
        const y = g.pl.yaw
        const k = this.side ^= 1
        const o = k ? .1 : -.1
        if (M1.list.length >= M1.max) M1.list.shift()
        const v = g.pl.v
        const h = Math.atan2(v[0], v[2])
        M1.list.push({ p: [P[0] + Math.cos(h) * o, P[1], P[2] - Math.sin(h) * o], yaw: h, ph: 0, v: 0, s: 1,
          s0: .55 + .45 * this.wet, age: 0, id: k })
      }
    }
    for (const a of M1.list) {
      a.age += dt
      a.s = a.s0 * Math.max(0, 1 - Math.max(0, a.age - 12) / 45)
    }
    if (M1.list.length && M1.list[0].s < .3) M1.list.shift()
    M1.sync(g.R.O)
    if (X.list.length) {
      const near = this.home && g.w.cur?.id === this.home.id
      if (near) {
        this.t += dt
        g.save.felt.tracks = 1
      }
      const k = Math.max(0, 1 - Math.max(0, this.t - 14) / 80)
      for (const a of X.list) a.s = a.s0 * k
      if (k < .3 || Math.abs(X.list[0].p[0] - P[0]) + Math.abs(X.list[0].p[2] - P[2]) > 70) {
        X.list = []
      }
      X.sync(g.R.O)
    } else if (X.mesh.visible) X.sync(g.R.O)
  }
}
