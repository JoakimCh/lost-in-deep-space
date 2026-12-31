// Finches and canaries that got loose in the great gardens and stayed. They sit in the old trees, come down to the path
// to feed, leave when he comes too
// close or makes a noise, and if he sits still on the bench long enough one of them comes to have a look at him. Never
// saved.
import { pose } from '../render/poses.js'
import { M } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('birds')

// rig: 1 wing vertex, shoulder x, shoulder z, 2 = leg. a: wing beat, flying (0 sits with folded wings, 1 flies), size,
// how far it bends down to peck
const POSE = pose(`
  fn poseb(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
    var q = p;
    let f = a.y;
    let P = 1. - isN;
    if (r.x > .5 && r.x < 1.5) {
      let s = sign(r.y);
      let o = vec3f(r.y, .046, r.z) * P;
      let l = q - o;
      let t = sin(a.x) * .95 + .12;
      let d = l.x * s;
      let fly = vec3f(s * (d * cos(t) - l.y * sin(t)), d * sin(t) + l.y * cos(t), l.z);
      let fold = vec3f(s * (l.y + (.0085 - d * .1) * P), l.z * .5 + .006 * P - d * .1, -d * .8 + l.z * .15);
      q = o + mix(fold, fly, f);
    } else if (r.x > 1.5) {
      q = mix(q, vec3f(q.x, .024 + (q.y - .024) * .3, q.z - .03), f * P);
    } else {
      let e = a.w * .9 * (1. - f);
      let y = q.y - .03 * P;
      q = vec3f(q.x, y * cos(e) - q.z * sin(e) + .03 * P, y * sin(e) + q.z * cos(e));
    }
    let c = cos(ip.w);
    let s = sin(ip.w);
    q = vec3f(q.x * c + q.z * s, q.y, q.z * c - q.x * s);
    return q * mix(a.z, 1., isN) + ip.xyz * P;
  }
`)

function bird(back, belly, wing, beak) {
  const g = start(383)
  const rig = []
  const o = { rust: 0, grow: 0 }
  g.set(M.FUR, back, o).blob(0, .046, -.004, .021, .021, .036, 12, 0).blob(0, .072, .027, .0155, .0155, .0165, 11, 0)
  g.set(M.FUR, belly, o).blob(0, .04, .003, .0195, .0185, .031, 11, 0).blob(0, .067, .031, .0135, .012, .0145, 9, 0)
  g.set(M.FUR, wing, o)
  for (const s of [-1, 1]) {
    g.leaf([s * .003, .048, -.034], [s * .1, -.12, -1], .046, .013, 0, 3, 0)
  }
  g.set(M.CERAMIC, beak, o).cyl([0, .07, .041], [0, .068, .053], .005, .0006, 7)
  g.set(M.CERAMIC, [.02, .02, .02], { ...o, ex: 2 })
  for (const s of [-1, 1]) g.blob(s * .0128, .075, .034, .0026, .0028, .0028, 6, 0)
  for (let i = 0; i < g.n; i++) {
    for (let k = 0; k < 4; k++) rig[i * 4 + k] = 0
  }
  let n = g.n
  g.set(M.CERAMIC, [.5, .3, .24], o)
  for (const s of [-1, 1]) {
    g.cyl([s * .008, .03, 0], [s * .009, .002, .004], .0013, .0011, 4, false)
    for (const t of [-.6, 0, .6]) {
      g.cyl([s * .009, .002, .004], [s * .009 + Math.sin(t) * .009, .001, .004 + Math.cos(t) * .01], .001, .0006, 3,
        false)
    }
  }
  for (let i = n; i < g.n; i++) {
    rig[i * 4] = 2
    rig[i * 4 + 1] = rig[i * 4 + 2] = rig[i * 4 + 3] = 0
  }
  for (const s of [-1, 1]) {
    n = g.n
    g.set(M.FUR, wing, o)
    g.leaf([s * .016, .046, .008], [s, 0, -.12], .062, .027, 0, 4, 0)
    g.leaf([s * .016, .047, .004], [s, 0, -.5], .056, .022, 0, 3, 0)
    for (let i = n; i < g.n; i++) {
      rig[i * 4] = 1
      rig[i * 4 + 1] = s * .016
      rig[i * 4 + 2] = .006
      rig[i * 4 + 3] = 0
    }
  }
  return inst(g, rig)
}

const N = 9
const pick = L => luck.pick(L)

export class Birds {
  constructor(game) {
    this.g = game
    const k = [.4, .7, 1, 1.2][game.R.t.life]
    const n = Math.round(N * k)
    this.herds = [new Herd(game.R, 'b', n, bird([4.2, 3, .5], [4.6, 3.8, 1], [2.6, 1.8, .4], [.95, .55, .35]), POSE),
      new Herd(game.R, 'b', n, bird([1.7, 1.05, .68], [3.4, 2.6, 2], [.85, .55, .38], [.95, .28, .12]), POSE)]
    this.still = 0
    this.song = 3
    this.hush = 0
    game.w.listeners.push((e, d) => {
      if (e === 'load' && d.perch?.length) {
        this.load(d)
      } else if (e === 'unload') {
        for (const h of this.herds) h.list = h.list.filter(a => a.d !== d)
      }
    })
  }

  load(d) {
    const luck = luckOf('birds here', d.room.seed)
    const L = d.perch.map(q => ({ p: q.slice(0, 3).map((v, i) => v + d.org[i]), low: q[3] || 0, by: null }))
    for (const [i, h] of this.herds.entries()) {
      for (let n = h.max - h.list.length; n--;) {
        const q = luck.pick(L)
        if (!q.by) {
          h.list.push(
            q.by = { d, L, i, at: q, p: [...q.p], yaw: luck.f() * 6.28, ph: 0, v: 0, s: .95 + luck.f() * .2, id: 0,
              t: luck.f() * 12, peck: 0, luck: luck.split() }
          )
        }
      }
    }
  }

  go(a, q, fast) {
    if (!q || q.by) return
    a.at.by = null
    if (!q.once) q.by = a
    a.from = [...a.p]
    a.at = q
    a.u = 0
    a.dur = Math.max(.5, Math.hypot(...q.p.map((v, i) => v - a.p[i])) / (fast ? 6.5 : 4.2))
    a.lift = Math.min(1.6, a.dur * .45)
    a.id = 0
    const m = Math.hypot(a.p[0] - this.g.pl.p[0], a.p[2] - this.g.pl.p[2])
    if (m < 9) {
      for (let i = 0; i < 5; i++) {
        this.g.audio.noise(a.p, .05 * (1 - m / 10), .03, 900 + i * 90, 1.2, 'bandpass', .2, .004, 600)
      }
    }
  }

  call(a) {
    const A = this.g.audio
    const b = (a.i ? 3100 : 3700) + a.s * 400
    const p = [...a.p]
    if (a.i) {
      for (let i = 0, n = 2 + a.luck.f() * 4 | 0; i < n; i++) {
        A.tone(p, .035, .05, b * 1.25, b * .85, 'sine', .55, .006, i * .16)
      }
    } else {
      let t = 0
      for (const [n, f, st] of [[2, 1, .17], [7 + a.luck.f() * 6 | 0, 1.22, .055], [3, .82, .12]]) {
        for (let i = 0; i < n; i++) {
          A.tone(p, .032, st * .7, b * f, b * f * (i & 1 ? 1.12 : .94), 'sine', .6, .008, t)
          t += st
        }
      }
    }
  }

  update(dt) {
    const g = this.g
    const P = g.pl.p
    const w = g.w
    const A = this.herds.flatMap(h => h.list)
    if (!A.length) {
      for (const h of this.herds) {
        if (h.mesh.visible) h.sync(g.R.O)
      }
      return
    }
    if (!dt) return
    const loud = g.uproar > 0 || g.brood.danger > 0
    const d0 = A[0].d
    const here = w.cur?.id === d0.id
    this.still = g.pl.moving > .1 && !g.sit ? 0 : this.still + dt
    this.hush = loud ? 12 : this.hush - dt
    const fear = loud ? 14 : g.sit ? .35 : g.pl.moving > 2.5 ? 4.2 : g.pl.crouch || this.still > 5 ? 1.3 : 2.7
    const wet = g.rain.k > .2
    if (here && !g.save.felt.birds && A.some(a => Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) < 9)) {
      g.save.felt.birds = 1
      g.ui.say('Birds. Small, and perfectly at home. Nobody has told them that this is not a forest.', 8)
    }
    if (here && g.sit?.u.what === 'gardenseat' && this.still > 14 && !this.guest && this.hush < 0) {
      const u = g.sit.u
      const f = g.pl.yaw
      const a = A.filter(a =>
        a.u === undefined
      ).sort((x, y) => Math.hypot(x.p[0] - P[0], x.p[2] - P[2]) - Math.hypot(y.p[0] - P[0], y.p[2] - P[2]))[0]
      const c = Math.cos(f)
      const s = Math.sin(f)
      const q = [u.w[0] + c * .4 - s * .1, u.w[1] - .11, u.w[2] - s * .4 - c * .1]
      if (a) {
        this.go(a, { p: q, once: 1, low: 2 })
        this.guest = a
        a.look = 0
      }
    }
    if (!g.sit && this.guest) {
      if (this.guest.u === undefined) this.guest.t = 0
      this.guest = null
    }
    for (const a of A) {
      // in the air
      const dx = P[0] - a.p[0]
      const dz = P[2] - a.p[2]
      const m = Math.hypot(dx, dz, (P[1] + .8 - a.p[1]) * .7)
      if (a.u !== undefined) {
        a.u += dt / a.dur
        const u = Math.min(1, a.u)
        const e = u * u * (3 - 2 * u)
        const q = a.at.p
        const y = Math.atan2(q[0] - a.from[0], q[2] - a.from[2]) - a.yaw
        a.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * Math.min(1, dt * 9)
        a.ph += dt * 62
        const beat = Math.sin(a.u * a.dur * 7) > -.45 || u > .8
        if (!beat) a.ph = Math.round(a.ph / 6.283) * 6.283
        for (let i = 0; i < 3; i++) a.p[i] = a.from[i] + (q[i] - a.from[i]) * e
        a.p[1] += Math.sin(u * 3.1416) * a.lift
        a.v = .5 * Math.min(1, u * 8, (1 - u) * 9)
        if (u >= 1) {
          a.u = undefined
          a.v = 0
          a.p = [...q]
          a.t = a.at.low ? 3 + luck.f() * 9 : 6 + luck.f() * 26
        }
        continue
      }
      if (m < fear && !(a === this.guest && !loud) || (a.t -= dt) < 0 && a !== this.guest) {
        const free = a.L.filter(q => !q.by && Math.hypot(q.p[0] - P[0], q.p[2] - P[2]) > (m < fear ? 5 : 2.5))
        const low = free.filter(q => q.low)
        const up = free.filter(q => !q.low)
        this.go(a, pick(m >= fear && !wet && this.hush < 0 && luck.chance(.5) && low.length ? low : up), m < fear)
        if (a.u === undefined) a.t = 1
        continue
      }
      if (a === this.guest) {
        a.look += dt
        const y = Math.atan2(dx, dz) + (Math.floor(a.look / 1.7) & 1 ? .9 : -.9)
        a.yaw = y
        a.id = 0
        if (a.look > 2 && !g.save.felt.bird) {
          g.save.felt.bird = 1
          g.ui.say('It looks at you with one eye, then with the other. You try to breathe as little as possible.', 9)
        }
        if (a.look > 25) {
          this.guest = {}
          a.t = 0
        }
        continue
      }
      if ((a.peck -= dt) < 0) {
        a.peck = .15 + luck.f() * (a.at.low ? .7 : 2.6)
        if (a.at.low && luck.chance(.6)) {
          a.id = a.id ? 0 : 1
        } else {
          a.id = 0
          a.yaw += (luck.f() - .5) * 1.7
          if (a.at.low === 1) {
            const q = [a.p[0] + Math.sin(a.yaw) * .07, a.p[1], a.p[2] + Math.cos(a.yaw) * .07]
            if (Math.hypot(q[0] - a.at.p[0], q[2] - a.at.p[2]) < .35) a.p = q
          }
        }
      }
    }
    if ((this.song -= dt) < 0) {
      this.song = 1.2 + luck.f() * (wet ? 14 : 5)
      const a = pick(A)
      if (this.hush < 0 && a.u === undefined && Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) < 26) {
        this.call(a)
      }
    }
    for (const h of this.herds) h.sync(g.R.O)
  }
}
