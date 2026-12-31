// The stream, when he pees. Every bit of it is thrown with a speed, falls, and lands on whatever is really drawn there:
// in the bowl, in the funnel of the recycler, on the rim, on the wall, on his boots.
// He aims with his eyes: it is thrown so that it comes down where he looks, as far as the pressure goes. The pressure
// falls towards the end. Sober his aim sways a little, drunk a lot.
import { pose } from '../render/poses.js'
import { Mesh } from '../lib/things.js'
import { M } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { Bits } from './drips.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('stream')
const TINT = [.95, .66, .08]
const C = { rust: 0, grow: 0, ex: 2 }
const EVERY = 1 / 45
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const pick = a => luck.pick(a)
// ip: from where, how thick. a: to where
const POSE = pose(
  `
    fn posestream(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let L = max(length(a.xyz), .0001);
      let y = a.xyz / L;
      let u = select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), abs(y.z) > .8);
      let x = normalize(cross(y, u));
      let z = cross(x, y);
      return mix(ip.xyz + (x * p.x + z * p.z) * ip.w + y * p.y * L, x * p.x + y * p.y + z * p.z, isN);
    }
  `
)
const inst = g => toGeometry(g.finish(), new Float32Array(g.n * 4))
const HERE = ['Ah.', 'The deck slopes a little here. You learn that now.', 'You write half your name.',
  'You write your whole name. Somebody will want to know who that was.']

const BOWL = [[.97, ['Every drop. Nobody saw it. That is how it always goes.',
  'Not a drop beside it. Your mother would be proud.']], [.75, [
  'Nearly all of it. The rest is between you and the floor.',
  'Good enough for a ship with no inspections.'
]], [.35, ['About half. You look for something to wipe with, and then you stop looking.',
  'The toilet got some of it. The room got the rest.']], [.03, ['Some of it went in. You will take that.',
  'You blame the ship for moving.']], [-1, ['Not a drop went in. The toilet is now the cleanest thing in here.',
  'You missed a toilet. It was standing still.']]]

export class Stream {
  constructor(game) {
    this.g = game
    this.on = null
    this.L = []
    this.fly = []
    this.T = 0
    this.snd = 0
    const g = start(356)
    g.set(M.CERAMIC, TINT, C).lathe(0, 0, 0, [[0, -.08], [.75, -.02], [1, .14], [1, .86], [.75, 1.02], [0, 1.08]], 8)
    this.herd = new Herd(game.R, 'd', 70, inst(g), POSE)
    this.drops = new Bits(game.R, 90, q => q.set(M.CERAMIC, TINT, C).blob(0, 0, 0, 1, 1, 1, 8, 0))
  }

  // aim: { k: 'bowl' | 'funnel', at, r, u or q }, or nothing at all
  start(aim) {
    const s = this.g.save
    if (this.on) return
    this.on = { aim, t: 0, n: 0, in: 0, last: null, seen: -9, hp: s.health, v: 1, w: luck.f() * 9 }
    this.g.audio.noise(null, .07, .16, 3200, 2.2, 'bandpass', .05, .02, 5200)
  }

  get button() {
    const o = this.on
    const a = o.aim
    return { label: 'Stop', sub: a?.k === 'funnel' ? `In the glass, ${Math.round(o.in)}%` : '', f: () => this.stop() }
  }

  stop(cut) {
    const g = this.g
    const s = g.save
    const o = this.on
    const a = o.aim
    const acc = o.n ? o.in / o.n : 0
    const say = t => g.ui.say(t, 6)
    this.on = null
    if (s.pee < 1.5) s.pee = 0
    if (o.n > 5) g.tally('pee')
    if (a?.k === 'funnel') {
      g.recycle.caught(a.u, o.in / 100, acc)
    } else if (cut) {
      say('You are interrupted.')
    } else if (o.n < 5) {
      return
    } else if (a) {
      if (o.in > 1) {
        a.q.left = 0
        a.q.used = 1
      }
      if (o.n > 20 && acc > .97) {
        g.tally('sharp')
        if (s.drunk > 60) g.tally('odds')
      }
      say(pick(BOWL.find(b => acc >= b[0])[1]))
    } else {
      say(pick(HERE))
    }
  }

  room(p) {
    let r = null
    for (const d of this.g.w.collidersNear(this.g.pl.p)) {
      if (d.mesh && [0, 1, 2].every(i => p[i] > d.org[i] - .06 && p[i] < d.org[i] + d.size[i] + .06)) {
        if (d.id === this.g.w.cur?.id) return d
        r ||= d
      }
    }
    return r
  }

  throwIt(dt) { // where he looks, and how hard it must go to come down there
    const g = this.g
    const P = g.pl
    const o = this.on
    const s = g.save
    const press = cl(s.pee / 32) ** .55 * cl((o.t - .55) * 3)
    const D = cl(((s.drunk || 0) - 12) / 70 + g.booze.shake * .35)
    const T = g.t * (1 + D * .3) + o.w
    const e = [P.p[0], P.p[1] + P.h, P.p[2]]
    let d = P.dir()
    const room = this.room(e) || this.room([e[0], P.p[1] + .5, e[2]])
    const h = room && touch(room, e.map((v, i) => v - room.org[i]), d, 4)
    const l = h ? h[0] : d[1] < -.05 ? Math.min(4, P.h / -d[1]) : 4
    const to = e.map((v, i) => v + d[i] * l)
    const cy = Math.cos(P.yaw)
    const sy = Math.sin(P.yaw)
    const drop = P.h * .5
    const low = -P.pitch + (g.R.camera.fov / 2 + 5) / 57.3
    const fw = low > .05 ? Math.max(-.62, Math.min(.17, drop / Math.tan(low))) : .17
    const from = [P.p[0] - sy * fw, P.p[1] + P.h - drop, P.p[2] - cy * fw]
    const x = Math.max(.12,
      Math.hypot(to[0] - from[0], to[2] - from[2]) * ((to[0] - from[0]) * -sy + (to[2] - from[2]) * -cy > 0 ? 1 : 0))
    const y = to[1] - from[1]
    const el = cl(Math.max(.12, Math.atan2(y, x) + .42), 0, 1.25)
    const k = x * Math.tan(el) - y
    const need = k > .01 ? Math.sqrt(9.8 * x * x / (2 * Math.cos(el) ** 2 * k)) : 9
    const max = 3.7 * press
    o.v += (Math.min(need, max) - o.v) * Math.min(1, dt * 11)
    o.e = (o.e ?? el) + (el - (o.e ?? el)) * Math.min(1, dt * 11)
    const wob = .034 + .28 * D + (P.moving > .5 ? .04 : 0)
    const yaw = P.yaw + wob * (Math.sin(T * 1.7) * .55 + Math.sin(T * 2.9 + 1) * .4) +
      .028 * (Math.sin(T * 17) * .6 + Math.sin(T * 26 + Math.sin(T * 5)) * .5) /* nobody holds it still */
    const v = o.v * (1 + wob * 1.5 * (Math.sin(T * 2.2 + 2) * .6 + Math.sin(T * 3.7) * .4)) *
      (1 + Math.sin(T * 21 + 1) * .022 + Math.sin(T * 34) * .014)
    const c = Math.cos(o.e) * v
    return { from, v: [-Math.sin(yaw) * c + P.v[0] * .8, Math.sin(o.e) * v, -Math.cos(yaw) * c + P.v[2] * .8], press }
  }

  bowls() { // the water in a toilet turns, a little at a time, until somebody flushes
    const g = this.g
    const O = g.R.O
    const W = this.W ||= new Map()
    for (const [q, b] of W) {
      if (g.w.rooms.get(b.d.id) !== b.d || !q.yel) {
        g.R.scene.remove(b.m)
        W.delete(q)
      }
    }
    const a = this.on?.aim
    if (a?.q?.yel > .03 && !W.has(a.q)) {
      const d = this.room([a.at[0], a.at[1] + .1, a.at[2]])
      if (d) {
        const m = new Mesh(this.water(0), g.R.mat)
        m.rest = a.at
        m.scale.setScalar(a.q.wide || 1)
        g.R.scene.add(m)
        W.set(a.q, { d, m, at: a.at })
      }
    }
    for (const [q, b] of W) {
      q.show = (q.show || 0) + (q.yel - (q.show || 0)) * .03
      b.m.geometry = this.water(Math.round(q.show * 14))
      b.m.visible = g.w.visible.has(b.d.id)
      b.m.position.set(b.at[0] - q.mv[0] * (q.back || 0) - O[0], b.d.org[1] + (q.sea || .2735),
        b.at[2] - q.mv[2] * (q.back || 0) - O[2])
    }
  }

  water(k) {
    const L = this.shades ||= []
    if (L[k]) return L[k]
    const f = (k / 14) ** .8
    const g = start(357)
    g.set(M.CERAMIC, [.12 + f * .34, .16 + f * .19, .15 - f * .12], C).sheet(20, 1, (u, v) => {
      const t = -u * 6.28319
      return [Math.sin(t) * v * .0905, 0, Math.cos(t) * v * .0905]
    })
    for (let j = 0; j < g.n; j++) {
      g.nor[j * 4] = g.nor[j * 4 + 2] = 0
      g.nor[j * 4 + 1] = 127
    }
    return L[k] = toGeometry(g.finish())
  }

  splash(p, n, k) {
    for (let i = 0; i < k && this.fly.length < 44; i++) {
      const a = luck.f() * 6.3
      const v = .15 + luck.f() * .45
      this.fly.push([p[0] + n[0] * .006, p[1] + n[1] * .006, p[2] + n[2] * .006, Math.cos(a) * v + n[0] * .5,
        (.25 + luck.f() * .8) * (n[1] > .5 ? 1 : .4), Math.sin(a) * v + n[2] * .5, .3])
    }
  }

  land(q, p, n, d, wet) { // one bit of it has hit something
    const o = this.on
    const a = q.aim
    const g = this.g
    const r = a ? Math.hypot(p[0] - a.at[0], p[2] - a.at[2]) : 9
    const got = a && r < a.r && p[1] < a.at[1] + .03 && p[1] > a.at[1] - .4
    if (o && !q.gen) o.where = p
    if (got) {
      if (a.q && !q.gen) a.q.yel = Math.min(1, (a.q.yel || 0) + q.m / 55)
      if (o && o.aim === a) {
        o.in += q.m
        o.seen = g.t
        o.last = a.k
      }
      if (luck.chance(.25)) this.splash([p[0], p[1] + .01, p[2]], [0, 1, 0], 1)
      return
    }
    if (!q.gen && !wet && d && this.live(d, p)) return
    if (o && !q.gen) o.last = wet ? 'water' : n[1] > .6 ? 'floor' : 'wall'
    if (wet) return luck.chance(.5) && this.splash(p, [0, 1, 0], 1)
    if (luck.chance(.6)) this.splash(p, n, 1)
    const low = d ? p[1] - d.org[1] < .1 : true
    // it runs down, and off
    if (n[1] > .6 && low) {
      if (d) this.wet(p, q.m, d)
      return
    }
    if (q.gen < 2 && this.L.length < 110) {
      this.L.push({ p: p.map((v, i) => v + n[i] * .012),
        v: [n[0] * .22 + (luck.f() - .5) * .12, n[1] > .6 ? .15 : -.1, n[2] * .22 + (luck.f() - .5) * .12], m: q.m,
        aim: a, gen: q.gen + 1, t: 0, d })
    }
  }

  near(p) {
    const P = this.g.pl.p
    return Math.hypot(p[0] - P[0], p[2] - P[2]) < 1.1
  }

  live(d, p) { // torn walls have wires in them. Where the lights are on, so are they
    const s = this.g.save
    if (s.ship.power < 3 || !(d.live || d.lampsW.some(l => l.s && l.r >= 4))) return false
    const w = d.tears?.find(o => {
      const x = p[0] - d.org[0] - o.p[0]
      const y = p[1] - d.org[1]
      const z = p[2] - d.org[2] - o.p[2]
      return Math.abs(x * o.n[1] - z * o.n[0]) < o.w / 2 && Math.abs(x * o.n[0] + z * o.n[1]) < .22 && y > o.y0 &&
        y < o.y1
    })
    if (!w) return false
    this.zap(p, d, this.near(p) ? 200 : 38, 'wire',
      'The stream breaks up just before it gets there. It is the only reason you are still standing.')
    return true
  }

  // whole near him, in drops further off: the closer he stands, the more of it comes back
  zap(p, d, n, who, say) {
    const g = this.g
    const A = g.audio
    const P = g.pl.p
    if (g.t < (this.numb || 0)) return false
    this.numb = g.t + 4
    if (this.on) {
      const o = this.on
      this.on = null
      if (o.aim?.u) g.recycle.caught(o.aim.u, o.in / 100, 0)
    }
    for (let i = 0; i < 6; i++) {
      after(() => {
        A.noise(p, .4, .07, 3400 + luck.f() * 2500, 1.4, 'bandpass', .3, .001)
        A.tone(p, .16, .09, 100, 96, 'sawtooth', .3, .001)
      }, i * 62 + luck.f() * 30)
    }
    g.parts.burst('spark', d, p, [0, 1, 0], 16, 1)
    g.shake = Math.max(g.shake, 1.2)
    if (who === 'wire' && n > 99) g.tally('wired')
    g.hurt(n, [p[0], P[1], p[2]], who)
    if (g.save.health > .5) g.ui.say(say, 7)
    return true
  }

  bots(q, to) { // the ship's robots mind it, and so does he, a moment later
    const R = this.g.robots
    for (const [L, y, h, r] of [[R.crew, 0, .36, .27], [R.weld.seen, -.15, .3, .24]]) {
      for (const a of L) {
        const p = a.C ? a.C.map((v, i) => v + a.d.org[i]) : a.p
        if (p && Math.hypot(p[0] - to[0], p[2] - to[2]) < r && to[1] > p[1] + y &&
          to[1] < p[1] + (a.kind === 'water' ? 1.1 : h))
        {
          return p
        }
      }
    }
  }

  wet(p, m, d) { // it spreads where it lands
    const B = this.g.body
    let best = null
    let l = .22
    for (const q of B.list) {
      if (q.vol !== undefined && q.d === d) {
        const r = Math.hypot(q.w[0] - p[0], q.w[2] - p[2]) - .1 * Math.sqrt(Math.min(1, q.vol / 20))
        if (r < l) {
          l = r
          best = q
        }
      }
    }
    best ||= B.drop('puddle', p, .3, d)
    if (best) {
      best.vol = (best.vol || 0) + m
      best.t = Math.min(best.t, 5)
    }
  }

  update(dt) {
    const g = this.g
    const s = g.save
    const P = g.pl
    const O = g.R.O
    const o = this.on
    const A = g.audio
    if (o && dt) {
      o.t += dt
      const a = o.aim
      if (a && o.t < .65) {
        const e = [P.p[0], P.p[1] + P.h, P.p[2]]
        const x = a.at[0] - e[0]
        const y = a.at[1] - e[1]
        const z = a.at[2] - e[2]
        const k = Math.min(1, dt * 7)
        const w = Math.atan2(-x, -z) - P.yaw
        P.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k
        P.pitch += (Math.atan2(y, Math.hypot(x, z)) - P.pitch) * k
      }
      if (o.t > .55) {
        const { from, v, press } = this.throwIt(dt)
        const out = Math.min(s.pee, (1.2 + 11.5 * press) * dt)
        s.pee -= out
        o.n += out
        o.m = (o.m || 0) + out
        o.from = from
        this.T += dt
        while (this.T > EVERY) {
          this.T -= EVERY
          if (press > .16 || luck.chance(.5)) {
            this.L.push({ p: [...from], v, m: o.m, aim: a, gen: 0, t: 0, id: this.id = (this.id || 0) + 1,
              thin: .55 + .45 * press })
            o.m = 0
          }
        }
        if ((this.snd -= dt) < 0 && o.where) {
          this.snd = .13
          const [f, q, vol, ty] =
            { bowl: [620, 1.4, .1, 'bandpass'], funnel: [2100, 3, .055, 'bandpass'], water: [760, 1.2, .1, 'bandpass'],
              floor: [2700, .7, .05, 'bandpass'], wall: [1500, .8, .04, 'lowpass'] }[o.last] ||
            [2300, .7, .04, 'bandpass']
          A.noise(o.where, vol * (.6 + .5 * press) * (.8 + luck.f() * .4), .3, f * (.9 + luck.f() * .2), q, ty, .25,
            .06)
          if ((o.last === 'bowl' || o.last === 'water') && luck.chance(.7)) {
            A.tone(o.where, .035 * press, .07, 330 + luck.f() * 260, 640 + luck.f() * 300, 'sine', .3, .004)
          }
        }
      }
      if (P.swim || P.onLadder || g.sit || g.dead || s.health < o.hp - 1) {
        this.stop(1)
      } else if (s.pee < .4) this.stop()
    }
    const keep = []
    for (const q of dt ? this.L.splice(0) : []) {
      q.t += dt
      q.v = [q.v[0], q.v[1] - 9.8 * dt, q.v[2]]
      const st = q.v.map(v => v * dt)
      const l = Math.hypot(...st) || 1e-6
      const dir = st.map(v => v / l)
      const d = this.room(q.p)
      const to = q.p.map((v, i) => v + st[i])
      if (q.t > 2.5) continue
      const bot = !q.gen && this.bots(q, to)
      if (bot && d) {
        if (this.zap(to, d, this.near(to) ? 24 : 12, 'bot',
          pick(['It was switched on. So, for a moment, were you.',
            'It turns its lamp towards you. You both know what you did.',
            'All your teeth ring. The robot dries itself, slowly, looking at you.'])))
        {
          this.g.audio.chirp(bot)
          this.g.tally('botted')
        }
        continue
      }
      const h = d && touch(d, q.p.map((v, i) => v - d.org[i]), dir, l + .004)
      const sea = d?.wet ? d.org[1] + g.w.level(d) : -1e9
      if (sea > to[1]) {
        this.land(q, [to[0], sea, to[2]], [0, 1, 0], d, 1)
        continue
      }
      if (h) {
        this.land(q, q.p.map((v, i) => v + dir[i] * h[0]), h[1], d)
        continue
      }
      // a shut door
      if (q.d !== undefined && d !== q.d && g.w.solid(to, .01, to[1] - .01, to[1] + .01, this.buf ||= []).length) {
        this.land(q, q.p, dir.map((v, i) => i === 1 ? 0 : -v), q.d)
        continue
      }
      q.d = d
      if (!d && to[1] < P.p[1] - 1.5) continue
      q.p = to
      keep.push(q)
    }
    if (dt) this.L.push(...keep.concat(this.L.splice(0)))
    this.bowls()
    // drawn: whole near him, in drops further down
    const H = this.herd
    const N = []
    const line = this.L.filter(q => !q.gen).sort((a, b) => b.id - a.id)
    line.forEach((q, i) => {
      const b = i ? line[i - 1] : o?.from ? { p: o.from, id: q.id + 1 } : null
      let to = b && b.id - q.id === 1 ? b.p : q.p.map((v, k) => v - q.v[k] * .008)
      let w = [0, 1, 2].map(k => to[k] - q.p[k])
      if (Math.hypot(...w) > .25) w = q.v.map(v => v * -.008)
      const broke = cl((q.t - .2) / .16)
      const f = 1 - .45 * broke
      if (N.length < 70) {
        N.push([q.p, w.map(v => v * f), (.0034 + .0008 * broke) * (q.thin || 1)])
      }
    })
    N.forEach(([p, w, r], i) => {
      H.ip.array.set([p[0] - O[0], p[1], p[2] - O[2], r], i * 4)
      H.ia.array.set([...w, 0], i * 4)
    })
    H.g.instanceCount = N.length
    H.mesh.visible = N.length > 0
    if (N.length) {
      H.ip.touch()
      H.ia.touch()
    }
    if (dt) {
      this.fly = this.fly.filter(f => {
        f[4] -= 9.8 * dt
        for (let i = 0; i < 3; i++) f[i] += f[3 + i] * dt
        return (f[6] -= dt) > 0 && f[1] > P.p[1] - .5
      })
    }
    const B = this.drops
    B.list.length = 0
    for (const f of this.fly) B.list.push([f[0], f[1], f[2], .0017, .0017])
    for (const q of this.L) {
      if (q.gen && B.list.length < 88) B.list.push([...q.p, .003, .0045])
    }
    if (B.list.length || B.g.instanceCount) B.sync(O)
  }
}
