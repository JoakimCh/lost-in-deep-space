// Wind-up toys: a tin man and a duck. He turns the key and off they go, ticking, until the spring is done. One that he
// has wound and walked away from
// is found walking again, once in the whole game, and it comes to him. Never explained.
import { pose } from '../render/poses.js'
import { M } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('toys')

// rig.x: 1 left leg, 2 right leg, 3 the key, 0 the rest. a: step phase, how wound (0-1), size, -
const POSE = pose(`
  fn posew(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
    var q = p;
    let on = a.y;
    let sw = sin(a.x) * on;
    let pv = select(0., 1., isN < .5);
    if (r.x > 2.5) {
      let k = a.x * .35;
      let o = vec2f(q.x, q.y - r.y * pv);
      q = vec3f(o.x * cos(k) - o.y * sin(k), o.x * sin(k) + o.y * cos(k) + r.y * pv, q.z);
    } else if (r.x > .5) {
      let t = sw * select(.5, -.5, r.x > 1.5);
      let y = q.y - r.y * pv;
      q = vec3f(q.x, y * cos(t) - q.z * sin(t) + r.y * pv, y * sin(t) + q.z * cos(t));
      q.y += max(sw * select(-1., 1., r.x > 1.5), 0.) * .006 * pv;
    }
    let e = sw * .09;
    q = vec3f(q.x * cos(e) - q.y * sin(e), q.x * sin(e) + q.y * cos(e), q.z);
    let c = cos(ip.w);
    let s = sin(ip.w);
    q = vec3f(q.x * c + q.z * s, q.y, -q.x * s + q.z * c) * mix(a.z, 1., isN);
    return select(q + ip.xyz, q, isN > .5);
  }
`)

const N = { rust: 0, grow: .06, ex: 2 }
const TIN = { rust: .25, grow: .05 }

const rigged = (g, f) => {
  const rig = []
  const part = (id, y, d) => {
    const n = g.n
    d()
    for (let i = n; i < g.n; i++) {
      rig[i * 4] = id
      rig[i * 4 + 1] = y
    }
  }
  f(part)
  return inst(g, rig)
}

const key = (g, y, z) => {
  g.set(M.STEEL, [1.7, 1.45, .8], TIN).cyl([0, y, z], [0, y, z - .018], .003, .003, 8)
  for (const s of [-1, 1]) {
    g.tube(
      Array.from({ length: 11 },
        (_, i) => [s * (.0095 + Math.cos(i * .628) * .0085), y + Math.sin(i * .628) * .0085, z - .02]),
      .0022,
      5
    )
  }
}

function man() {
  const g = start(381)
  return rigged(g, part => {
    part(0, 0, () => {
      g.set(M.CERAMIC, [.16, .42, .44], N).slab(-.036, .062, -.022, .036, .132, .022, .005).slab(-.024, .14, -.019,
        .024, .182, .019, .006)
      g.set(M.CERAMIC, [.72, .14, .09], N).slab(-.024, .078, .021, .024, .118, .0245, .002).slab(-.028, .056, -.018,
        .028, .064, .018, .002)
      g.set(M.STEEL, [1.6, 1.6, 1.55], TIN).cyl([0, .13, 0], [0, .142, 0], .011, .011, 10).cyl([0, .182, 0], [0, .204,
        0], .0016, .0016, 5).blob(0, .206, 0, .0045, .0045, .0045, 8, 0).slab(-.015, .148, .018, .015, .153, .0205,
          .001)
      for (const s of [-1, 1]) g.cyl([s * .0245, .163, 0], [s * .029, .163, 0], .008, .007, 10)
      for (const s of [-1, 1]) {
        g.set(M.CERAMIC, [.95, .82, .4], N).cyl([s * .0105, .167, .0185], [s * .0105, .167, .0215], .0065, .006, 12)
        g.set(M.CERAMIC, [.03, .03, .03], N).cyl([s * .0105, .167, .0212], [s * .0105, .167, .0222], .003, .003, 8)
        g.set(M.CERAMIC, [.95, .9, .75], N).cyl([s * .012, .098, .0243], [s * .012, .098, .0262], .006, .006, 12)
      }
      for (const s of [-1, 1]) {
        g.set(M.CERAMIC, [.16, .42, .44], N).cyl([s * .036, .12, 0], [s * .046, .12, 0], .009, .009, 10).slab(
          s * .046 - .0055,
          .078,
          -.007,
          s * .046 + .0055,
          .126,
          .007,
          .003
        )
        g.set(M.CERAMIC, [.72, .14, .09], N).slab(s * .046 - .006, .066, -.006, s * .046 + .006, .08, .012, .003)
      }
    })
    for (const [i, s] of [[1, -1], [2, 1]]) {
      part(i, .06, () => {
        g.set(M.CERAMIC, [.16, .42, .44], N).slab(s * .017 - .01, .012, -.011, s * .017 + .01, .062, .011, .003)
        g.set(M.CERAMIC, [.72, .14, .09], N).slab(s * .017 - .0125, 0, -.018, s * .017 + .0125, .014, .028, .003)
      })
    }
    part(3, .1, () => key(g, .1, -.022))
  })
}

function duck() {
  const g = start(382)
  const Y = [.95, .72, .16]
  return rigged(g, part => {
    part(0, 0, () => {
      g.set(M.CERAMIC, Y, N).blob(0, .062, -.004, .038, .034, .054, 18, 0).blob(0, .116, .03, .025, .026, .026, 16, 0)
        .cyl([0, .075, .022], [0, .105, .029], .021, .017, 14).cyl([0, .078, -.045], [0, .094, -.072], .02, .005, 10)
      g.set(M.CERAMIC, [.85, .32, .08], N).blob(0, .11, .06, .014, .004, .016, 10, 0).blob(0, .1145, .057, .011, .005,
        .012, 10, 0)
      for (const s of [-1, 1]) {
        g.set(M.CERAMIC, [.03, .03, .03], N).blob(s * .019, .123, .046, .0042, .005, .004, 8, 0)
        g.set(M.CERAMIC, [.18, .4, .5], N).blob(s * .036, .066, -.01, .006, .019, .032, 12, 0)
      }
      g.set(M.CERAMIC, [.72, .14, .09], N).cyl([0, .094, .026], [0, .098, .0275], .0205, .0195, 14)
    })
    for (const [i, s] of [[1, -1], [2, 1]]) {
      part(i, .038, () => {
        g.set(M.CERAMIC, [.85, .32, .08], N).cyl([s * .017, .036, 0], [s * .017, .006, 0], .004, .004, 6).slab(
          s * .018 - .013,
          0,
          -.012,
          s * .018 + .013,
          .006,
          .03,
          .002
        )
      })
    }
    part(3, .072, () => key(g, .072, -.056))
  })
}

const RUN = 14
const WHAT = { tin: 'tin man', duck: 'tin duck' }

export class Windups {
  constructor(game) {
    this.g = game
    this.herds = { tin: new Herd(game.R, 'x', 6, man(), POSE), duck: new Herd(game.R, 'x', 6, duck(), POSE) }
    this.buf = []
    game.w.listeners.push((e, d) => {
      if (e === 'load') {
        this.load(d)
      } else if (e === 'unload') {
        for (const h of Object.values(this.herds)) h.list = h.list.filter(a => a.d !== d)
      }
    })
  }

  load(d) {
    for (const q of d.balls || []) {
      const H = this.herds[q.k]
      if (!H || H.list.length >= H.max) continue
      const W = this.g.save.wound ||= {}
      for (const s of q.ps) {
        const p = [d.org[0] + s[0], d.org[1] + .012, d.org[2] + s[1]]
        if (this.g.w.solid(p, .2, p[1] + .03, p[1] + .5, this.buf, d.room).length) continue
        H.list.push({ d, k: q.k, p, yaw: q.s % 6.28, ph: 0, v: 0, s: 1, id: 0, luck: luckOf('toy', d.room.seed, q.s),
          left: 0, away: W[d.id] ? 99 : 0, his: !!W[d.id] })
        break
      }
    }
  }

  see(see) {
    const P = this.g.pl.p
    for (const k in this.herds) {
      for (const a of this.herds[k].list) {
        if (Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) < 2.4 && Math.abs(a.p[1] - P[1]) < 1) {
          see([a.p[0], a.p[1] + .08, a.p[2]], 2.6, .3, () =>
            a.back === 2
              ? { label: 'The ' + WHAT[k], f: () => {
                a.back = 3
                this.g.ui.say(
                  `The ${
                    WHAT[k]
                  } has stopped in front of you. The key gives one more small click.\nThe spring lasts a quarter of a minute. You have been gone a good deal longer than that.`,
                  10
                )
              } }
              : { label: `Wind the ${WHAT[k]}`, sub: a.left > 1 ? 'It is walking' : '', f: () => this.wind(a) })
        }
      }
    }
  }

  wind(a) {
    const g = this.g
    const P = g.pl.p
    const A = g.audio
    for (let i = 0; i < 5; i++) {
      after(() => A.noise(a.p, .1, .03, 2600 + i * 160, 2, 'bandpass', .2, .001), i * 130)
    }
    a.wait = .8
    a.left = RUN
    a.his = true
    a.away = 0
    a.yaw = Math.atan2(a.p[0] - P[0], a.p[2] - P[2]) + (a.luck.f() - .5) * .5
    ;(g.save.wound ||= {})[a.d.id] = 1
    g.save.felt.wind = (g.save.felt.wind || 0) + 1
  }

  update(dt) {
    const g = this.g
    const P = g.pl.p
    const w = g.w
    for (const H of Object.values(this.herds)) {
      if (!H.list.length && !H.mesh.visible) continue
      for (const a of H.list) {
        const dx = P[0] - a.p[0]
        const dz = P[2] - a.p[2]
        const d = Math.hypot(dx, dz)
        const seen = w.visible.has(a.d.id) && d < 14
        if (a.his && !seen && a.left <= 0) a.away += dt
        if (!a.back && a.his && a.away > 45 && seen && d < 6.5 && d > 2.2 && !g.save.felt.toy && w.cur?.id === a.d.id) {
          a.back = 1
          a.left = 40
          g.save.felt.toy = 1
          g.save.hints++
        }
        if (seen && a.away && !a.back && d < 5) a.away = Math.max(0, a.away - dt * 4)
        if ((a.wait = (a.wait || 0) - dt) > 0) continue
        if (a.left > 0) {
          a.left -= dt
          const f = Math.min(1, a.left / 3)
          const v = .17 * (.25 + .75 * f)
          a.v = .5 * (.4 + .6 * f)
          a.ph += dt * 11 * (.3 + .7 * f)
          if (a.back === 1) {
            const y = Math.atan2(dx, dz)
            const e = Math.atan2(Math.sin(y - a.yaw), Math.cos(y - a.yaw))
            a.yaw += Math.max(-dt * 1.6, Math.min(dt * 1.6, e))
            if (d < .85) {
              a.back = 2
              a.left = 0
            }
          }
          if (a.turn) {
            const t = Math.sign(a.turn) * Math.min(Math.abs(a.turn), dt * 1.8)
            a.yaw += t
            a.turn -= t
            if (Math.abs(a.turn) < .01) a.turn = 0
          } else {
            const q = [a.p[0] + Math.sin(a.yaw) * v * dt, a.p[1], a.p[2] + Math.cos(a.yaw) * v * dt]
            const fr = [q[0] + Math.sin(a.yaw) * .04, q[1], q[2] + Math.cos(a.yaw) * .04]
            const r = w.roomAtPos(q[0], q[1], q[2])
            if (r?.id !== a.d.id || w.solid(fr, .045, q[1] + .03, q[1] + .16, this.buf, a.d.room).length) {
              a.turn = (luck.chance(.5) ? -1 : 1) * (.7 + luck.f() * 1.3)
            } else if (d > .3) a.p = q
          }
          if (Math.floor(a.ph / 3.1416) !== a.tk) {
            a.tk = Math.floor(a.ph / 3.1416)
            g.audio.noise(a.p, .045, .018, a.tk & 1 ? 3100 : 2500, 3, 'bandpass', .25, .001)
          }
        } else {
          a.v = 0
        }
      }
      H.sync(g.R.O)
    }
  }
}
