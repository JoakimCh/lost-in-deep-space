// The weaver: one big spider to a tunnel deck, in a funnel of silk in the wall (ship/lair.js, weaverAt() in plan.js).
// It feels him walk, sooner through a sheet of
// silk, and comes along the wall and the ceiling. It cannot stand the lamp: held on it, it backs into its hole for a
// while. It never crosses a fan or leaves the tunnel.
// Position: metres along the tube (x) and the angle round it (th; -PI/2 is the floor), as in ship/tunnels.js.
import { pose } from '../render/poses.js'
import { M, curve } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { TUBE } from '../ship/tunnels.js'
import { HOME, HOLE } from '../ship/lair.js'
import { chanceOf, luckOf } from '../lib/chance.js'

const luck = luckOf('weaver')
// the turn of a that lies closest to `to`
const PI = Math.PI
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const near = (a, to) => to + wrap(a - to)

// ip: place, heading. ia.x step, ia.y 0-1 walking, 2-3 rearing up, below 0 curled up dead; ia.z size, ia.w angle round
// the tube. rig: swing, lift, step offset, how far out on a leg (front pair below 0)
const POSE = pose(
  `
    fn posew(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      let rear = clamp(a.y - 2., 0., 1.);
      let walk = select(clamp(a.y, 0., 1.), 0., a.y > 1.5);
      let curl = clamp(-a.y, 0., 1.);
      let k = abs(r.w);
      if (isN < .5) {
        let c = sin(a.x + r.z);
        q.z += c * r.x * walk;
        q.y += max(0., cos(a.x + r.z)) * r.y * walk;
        if (r.w < 0.) {
          q.y += k * k * .62 * rear;
          q.z -= k * .1 * rear;
        }
        if (k < .01) { q.y += (p.z * .55 + .05) * rear; }
        q = mix(q, vec3f(p.x * (1. - .74 * k), p.y + .12 * sin(k * 3.) - .1 * k, p.z * (1. - .7 * k)), curl);
        q *= a.z;
      }
      let n = vec3f(0., -sin(a.w), -cos(a.w));
      let e2 = vec3f(0., n.z, -n.y);
      let f = vec3f(cos(ip.w), 0., 0.) + e2 * sin(ip.w);
      let s = cross(n, f);
      var o = s * q.x + n * q.y + f * q.z;
      if (isN < .5) {
        let t = dot(o, e2);
        o += n * t * t / (3.2 * a.z) * smoothstep(.15, .7, 1. + sin(a.w)) * (1. - curl) + ip.xyz;
      }
      return o;
    }
  `
)

function body() {
  const o = { rust: 0, grow: 0 }
  const g = start(301)
  const rig = []
  const put = (n, f) => {
    for (let i = n; i < g.n; i++)
      f(i).forEach((v, k) => {
        rig[i * 4 + k] = v
      })
  }
  const dark = [.5, .37, .28]
  const pale = [1.45, 1.05, .62]
  // chevrons
  g.set(M.FUR, dark, o).blob(0, .2, -.24, .125, .115, .185, 20, .02).blob(0, .165, .03, .095, .06, .125, 16, .02)
  g.set(M.FUR, pale, o)
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      g.tube([[0, .316 - i * i * .0035, -.17 - i * .05], [s * .045, .302 - i * i * .004, -.19 - i * .05], [
        s * (.085 - i * .006),
        .262 - i * i * .003,
        -.18 - i * .05
      ]], t => .0085 * (1.1 - t * .8), 4)
    }
  }
  // bristles
  g.set(M.FUR, [1.6, 1.25, .9], o)
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4
    const b = -1.1 + (i * .618 % 1) * 2.2
    const d = [Math.cos(a) * Math.cos(b), Math.abs(Math.sin(a)) * Math.cos(b), Math.sin(b)]
    g.cyl([d[0] * .118, .2 + d[1] * .11, -.24 + d[2] * .175], [d[0] * .152, .2 + d[1] * .148, -.255 + d[2] * .21],
      .0022, .0004, 3, false)
  }
  for (const s of [-1, 1]) {
    g.set(M.FUR, dark, o).cyl([s * .02, .21, -.415], [s * .035, .225, -.475], .012, .004, 6)
  }
  g.set(M.EYE, [1, 1, 1], o)
  for (const [x, y, z, r] of [[.019, .213, .128, .0145], [.05, .206, .115, .011], [.03, .192, .144, .01], [.062, .188,
    .122, .009]])
  {
    for (const s of [-1, 1]) g.blob(s * x, y, z, r, r, r, 9, 0)
  }
  for (const s of [-1, 1]) {
    g.set(M.FUR, [.8, .5, .34], o).tube([[s * .032, .165, .13], [s * .036, .15, .175], [s * .034, .11, .19]], t =>
      .03 * (1.05 - t * .35), 9)
    g.set(M.CERAMIC, [.09, .04, .03], o).tube(
      curve([[s * .034, .108, .19], [s * .03, .07, .2], [s * .018, .04, .178]], 6),
      t => .0115 * (1.05 - t),
      7
    )
  }
  put(0, () => [0, 0, 0, 0])
  // feelers
  for (const s of [-1, 1]) {
    const n = g.n
    g.set(M.FUR, pale, o).tube(
      curve([[s * .06, .16, .12], [s * .095, .2, .2], [s * .075, .12, .265], [s * .07, .04, .285]], 9),
      t => .0145 * (1.15 - t * .5),
      6
    )
    put(n, i => [.01, .02, s, 0])
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = [1.02, .36, -.34, -1.0][i]
      const c = Math.cos(a) * s
      const e = Math.sin(a)
      const L = [.74, .64, .62, .76][i]
      const n = g.n
      const at = (q, y) => [s * .06 + c * L * q, y, .045 - i * .035 + e * L * q]
      const J = [at(0, .16), at(.17, .24), at(.42, .36), at(.6, .27), at(.82, .1), at(1, 0)]
      const W = [.03, .031, .024, .019, .014, .006]
      for (let k = 0; k < 5; k++) {
        const p = J[k]
        const q = J[k + 1]
        const m = p.map((v, j) => v + (q[j] - v) * .72)
        g.set(M.FUR, dark, o).cyl(p, m, W[k], W[k] * .4 + W[k + 1] * .6, 9, false)
        g.set(M.FUR, pale, o).cyl(m, q, W[k] * .3 + W[k + 1] * .75, W[k + 1], 9, false)
        g.set(M.FUR, dark, o).blob(...q, W[k + 1] * 1.08, W[k + 1] * 1.08, W[k + 1] * 1.08, 8, 0)
        g.set(M.FUR, [1.6, 1.25, .9], o)
        for (let h = 0; h < 7; h++) {
          const u = (h + .5) / 7
          const b = h * 2.4
          const x = p.map((v, j) => v + (q[j] - v) * u)
          g.cyl(x, [x[0] + Math.cos(b) * .036, x[1] + Math.abs(Math.sin(b)) * .034 + .004, x[2] + Math.sin(b) * .03],
            .0016, .0003, 3, false)
        }
      }
      put(n, v => {
        const q = Math.min(1, Math.hypot(g.pos[v * 3] - s * .06, g.pos[v * 3 + 2] - (.045 - i * .035)) / L)
        return [q * .13, q * .09, ((i + (s > 0)) % 2) * PI + i * .35, i ? q : -q]
      })
    }
  }
  return inst(g, rig)
}

export class Weavers {
  constructor(game) {
    const { R, w } = Object.assign(this, { game, R: game.R, w: game.w })
    this.h = new Herd(R, 'w', 3, body(), POSE)
    this.numb = 0
    w.listeners.push((e, d) => {
      if (e === 'load') {
        this.add(d)
      } else if (e === 'unload') this.h.list = this.h.list.filter(a => a.home !== d.id)
    })
  }

  get list() {
    return this.h.list
  }

  add(d) {
    const r = d.room
    if (!r?.lair || this.list.length >= 3 || this.list.some(a => a.home === d.id)) return
    const s = r.big ? 1 : .5
    const dead = this.game.save.taken[d.id + ':w']
    this.list.push({
      home: d.id,
      room: r,
      o: [...d.org],
      big: +!!r.big,
      s,
      x: d.org[0] + HOME,
      th: HOLE,
      hd: 2.2,
      roll: HOLE,
      ins: 0,
      ph: 0,
      v: 0,
      st: dead ? 'dead' : 'sit',
      t: 0,
      aware: 0,
      lit: 0,
      cd: 0,
      wind: 0,
      rear: 0,
      curl: 0,
      hp: r.big ? 90 : 55,
      tries: 0,
      mad: chanceOf('mad', r.seed) < .38 && !(r.cy === 26 && r.cz < 40 && r.cz > 0 && r.cx < 24 && r.cx >= 12),
      away: 0,
      p: [0, 0, 0]
    })
    const a = this.list.at(-1)
    if (a.mad) a.hp *= 1.35
    if (dead) {
      a.th = near(-PI / 2, HOLE)
      a.x += 1
      a.curl = 1
      a.lie = 1
    }
    this.spot(a)
  }

  // Where the angle puts it, and which way is up for its feet
  spot(a) {
    const { R, y: Y } = TUBE[a.big]
    const s = Math.sin(a.th)
    const c = Math.cos(a.th)
    const floor = Y + s * R < 0
    const k = floor ? Y / -s : R
    const up = floor ? near(-PI / 2, a.roll) : near(a.th, a.roll)
    a.want = up
    const back = a.ins * .5 * a.s
    a.p = [a.x, a.o[1] + (floor ? .005 : Y + s * R) + s * back, a.o[2] + 2 + c * k + c * back]
    if (a.curl > .5) {
      a.want = near(PI / 2, a.roll)
      a.p[1] = a.o[1] + .34 * a.s
    }
  }

  // How far the tunnel goes on without a fan or a shaft
  reach(a) {
    let lo = a.room
    let hi = a.room
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const r = dir < 0 ? lo : hi
        const n = this.w.others(r).find(([k, m]) =>
          k && m?.type === 'duct' && this.w.doors.get(k)?.kind === 'duct' && Math.sign(m.cx - r.cx) === dir
        )?.[1]
        if (!n) break
        dir < 0 ? lo = n : hi = n
      }
    }
    a.lo = lo.cx * 4 + .9
    a.hi = (hi.cx + hi.w) * 4 - .9
  }

  wake(a, much) {
    if (a.st === 'dead') return
    a.aware = Math.max(a.aware, much)
  }

  hear(p, range) {
    for (const a of this.list) {
      if (Math.hypot(a.p[0] - p[0], a.p[2] - p[2]) < range && Math.abs(a.p[1] - p[1]) < 4 && a.st !== 'dead') {
        this.wake(a, 1.5)
      }
    }
  }

  // as in brood.js. The shell of a tunnel is a box, and the animal may stand outside it
  aim(e, d, max, assist = 0) {
    let best = null
    let bt = max + 1.1
    for (const a of this.list) {
      if (a.st === 'dead' || a.ins > .7) continue
      const n = [0, -Math.sin(a.roll), -Math.cos(a.roll)]
      const c = a.p.map((v, i) => v + n[i] * .18 * a.s)
      const v = c.map((q, i) => q - e[i])
      const t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]
      if (t < .1 || t > bt) continue
      const off = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - t * t))
      if (off < .3 * a.s + .05 + t * assist) {
        bt = t
        best = { a, t, kind: 'weaver' }
      }
    }
    return best
  }

  hurt(a, dmg) {
    const G = this.game
    if (a.st === 'dead') return
    a.hp -= dmg
    a.wind = 0
    G.audio.hiss(a.p)
    this.wake(a, 2)
    if (a.hp > 0) {
      if (!a.mad && dmg > 10 && (a.sore = (a.sore || 0) + dmg) > 40) {
        a.sore = 0
        this.flee(a, 14)
      }
      return
    }
    a.st = 'dead'
    a.t = 0
    a.th = near(a.th, 0)
    G.save.taken[a.home + ':w'] = 1
    G.audio.screech(a.p, false, true)
    G.ui.say('It lets go of the wall, and folds its legs in like a hand closing.\nThe silk will stay up for years.', 8)
  }

  kick(a) {
    const G = this.game
    if (G.kt > 0) return
    G.kt = .7
    G.audio.thud(a.p)
    G.shake = Math.max(G.shake, .15)
    this.hurt(a, 14)
  }

  see(see) {
    for (const a of this.list) {
      if (a.st !== 'dead' && a.ins < .5) {
        see(a.p, 1.9, .55,
          () => ({ label: 'Kick it',
            sub: a.mad && a.rage ? 'The lamp only makes it worse' : 'It does not like the lamp either', f: () =>
              this.kick(a) }))
      } else if (a.st === 'dead' && a.lie) {
        see(a.p, 2, .5, () => ({ label: 'The weaver', f: () =>
          this.game.ui.say('Dry already. It weighs less than the lamp.', 6) }))
      }
    }
  }

  // it rears up at the light instead of backing away from it. That is the sign: run for a fan or a hatch, or have
  // something to hit it with
  rage(a) {
    const G = this.game
    a.rage = 1
    a.show = 1.1
    a.wind = 0
    G.audio.screech(a.p, false)
    G.shake = Math.max(G.shake, .2)
    if (!G.save.felt.weavermad) {
      G.save.felt.weavermad = 1
      G.ui.say('It rises into the light and screams at it. This one is not going back into its hole.', 7)
    }
  }

  flee(a, rest) {
    if (a.st === 'flee' || a.st === 'dead') return
    a.st = 'flee'
    a.rest = rest
    a.wind = 0
    this.game.audio.patter(a.p)
  }

  update(dt, noise) {
    this.numb = Math.max(0, this.numb - dt)
    if (!this.list.length) return this.h.g.instanceCount && this.h.sync(this.R.O)
    const G = this.game
    const P = G.pl.p
    const s = G.save
    const e = [P[0], P[1] + G.pl.h, P[2]]
    const d = G.pl.dir()
    const here = this.w.cur
    const A = G.audio
    for (const a of this.list) {
      const R = TUBE[a.big].R
      const level = Math.abs(P[1] - a.o[1]) < 1.2
      const inTube = here?.type === 'duct' && level
      const chest = [P[0], P[1] + G.pl.h * .62, P[2]]
      const v = a.p.map((q, i) => q - e[i])
      const l = Math.hypot(...v)
      const d3 = Math.hypot(...a.p.map((q, i) => q - chest[i]))
      const dx = Math.abs(P[0] - a.x)
      a.t -= dt
      a.cd -= dt
      if ((a.rt = (a.rt || 0) - dt) < 0) {
        a.rt = .6
        this.reach(a)
      }
      const can = inTube && P[0] > a.lo - .4 && P[0] < a.hi + .4
      if (a.st === 'dead') { // it falls, and lies on its back
        if (!a.lie) {
          a.curl = Math.min(1, a.curl + dt * 2.2)
          a.vy = (a.vy || 0) + dt * 9
          const y = a.o[1] + .34 * a.s
          a.p[1] = Math.max(y, a.p[1] - a.vy * dt)
          a.p[2] += (a.o[2] + 2 - a.p[2]) * dt * 2
          a.want = near(PI / 2, a.roll)
          if (a.p[1] <= y && a.curl >= 1) {
            a.lie = 1
            A.thud(a.p)
          }
        }
        a.roll += (a.want - a.roll) * Math.min(1, dt * 6)
        continue
      }
      const seen = G.lampOn && s.lamp > 0 && a.ins < .6 && l < 8.5 &&
        (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l > .92 && inTube
      if (can) { // what it feels through the floor, and through the silk
        const f = (G.pl.air ? G.pl.moving > 2.2 ? 1.1 : G.pl.moving > .4 ? .55 : .15 : noise) * (1.5 - dx / 6)
        if (dx < 8 && f > 0) a.aware += dt * f
        if (dx < 1.1) a.aware += dt * .3
        a.aware -= dt * .3
      } else {
        a.aware -= dt * .5
      }
      a.aware = Math.max(0, Math.min(2.5, a.aware))
      a.lit = Math.max(0, a.lit + (seen ? dt * (l < 4.5 ? 1.25 : .8) : -dt * .35))
      let go = null
      let sp = 0
      let up = 0
      if (a.st === 'in') {
        a.ins = Math.min(1, a.ins + dt * 2.5)
        if (a.t < 0) {
          if (can && a.aware > 1 && dx > 1.2) {
            a.st = 'hunt'
          } else if (!can || dx > 5) {
            a.st = 'sit'
            A.click(a.p)
          } else {
            a.t = 1.5
          }
        }
      } else {
        a.ins = Math.max(0, a.ins - dt * 2.5)
      }
      if (a.st === 'sit') {
        if (a.lit > 2.4 && !a.mad) {
          this.flee(a, 16)
        } else if (a.lit > 1.2 && a.mad && can) {
          a.st = 'hunt'
          a.lost = 0
        } else if (a.aware > 1 && can) {
          a.st = 'hunt'
          a.lost = 0
          A.patter(a.p)
          A.hiss(a.p)
          if (!s.felt.weaver) {
            s.felt.weaver = 1
            G.ui.say('It has felt you walk. Something that lives in the dark will not like the lamp.', 7)
          }
        }
      }
      if (a.st === 'hunt') {
        if (can) {
          a.lost = 0
        } else {
          a.lost = (a.lost || 0) + dt
        }
        const reach = a.big ? 1.5 : .95
        if (a.mad && a.lit > .9 && !a.rage) this.rage(a) // some of them are past being afraid
        if (a.show > 0) {
          a.show -= dt
          up = 1
          go = [P[0], this.on(a, P)]
          if (luck.chance(dt * 5)) A.hiss(a.p)
        } else if (!a.mad && a.lit > (a.big ? 2.6 : 2)) {
          this.flee(a, 22 + a.o[0] % 7)
          if (++a.tries > 1) {
            a.mad = true
            a.hp += 25
          }
          if (!s.felt.weaverlamp) {
            s.felt.weaverlamp = 1
            G.ui.say('It goes backwards, into its hole. Not for long.', 6)
          }
        } else if (a.lost > 3) {
          this.flee(a, 5)
        } // after a bite it climbs away
        else if (a.off > 0) {
          a.off -= dt
          go = [a.x + (a.x > P[0] ? 3 : -3), near(a.side > 0 ? 1.35 : PI - 1.35, a.th)]
          sp = 2.4
        } else if (a.wind > 0) {
          if ((a.wind -= dt) <= 0) {
            a.cd = 1.7
            if (d3 < reach * 1.2 && can) {
              A.bite(a.p, false)
              G.hurt(a.big ? 14 : 9, a.p, 'weaver')
              this.numb = 5
              a.off = 1.3
              if (!s.felt.numb) {
                s.felt.numb = 1
                G.ui.say('It has bitten you. Your legs go slow and far away. It passes.', 6)
              }
            }
          }
          up = 1
          go = [P[0], this.on(a, P)]
        } else if (d3 < reach && a.cd < 0) {
          a.wind = seen && !a.mad ? .8 : .5
          A.hiss(a.p)
        } else if (can) {
          const w = this.on(a, P)
          a.side = Math.cos(w)
          go = [P[0], dx > 2.4 ? near((a.side > 0 ? .75 : PI - .75) + Math.sin(a.x * .8) * .45, a.th) : w]
          sp = (a.big ? 2.7 : 2.05) * (a.mad ? a.rage ? 1.12 : 1 : seen ? .28 : 1)
          if (d3 < reach * .8) sp = 0
        }
      } else if (a.st === 'flee') {
        go = [a.o[0] + HOME, near(HOLE, a.th)]
        sp = 3.6
        if (Math.abs(go[0] - a.x) < .12 && Math.abs(go[1] - a.th) < .12) {
          a.st = 'in'
          a.t = a.rest
          a.lit = 0
          a.aware = 0
        }
      }
      if (go && (a.ins < .3 || a.st === 'flee')) { // along the skin of the tube
        const gx = Math.max(a.lo, Math.min(a.hi, go[0])) - a.x
        const gt = (go[1] - a.th) * R
        const L = Math.hypot(gx, gt)
        const want = L > .04 ? sp : 0
        a.v += (want - a.v) * Math.min(1, dt * 9)
        if (L > .02) {
          const h = Math.atan2(-gt, gx)
          const q = Math.min(L, a.v * dt)
          a.hd += wrap(h - a.hd) * Math.min(1, dt * 8)
          a.x += gx / L * q
          a.th += gt / L * q / R
        }
      } else {
        a.v *= 1 - Math.min(1, dt * 9)
      }
      if (a.v > .8 && (a.pt = (a.pt || 0) - dt) < 0) {
        a.pt = .34
        A.patter(a.p)
      }
      a.ph += a.v * dt * 9.5 / a.s
      a.rear += (up - a.rear) * Math.min(1, dt * 11)
      this.spot(a)
      a.roll += (a.want - a.roll) * Math.min(1, dt * 9)
      if (a.st === 'hunt' && can) G.brood.danger = Math.max(G.brood.danger, 1 - dx / 20)
    }
    this.silk(P, here)
    this.h.sync(this.R.O)
    for (let i = 0; i < this.list.length; i++) {
      const a = this.list[i]
      this.h.ip.array.set([a.p[0] - this.R.O[0], a.p[1], a.p[2] - this.R.O[2], a.hd], i * 4)
      this.h.ia.array.set([a.ph, a.curl > 0 ? -a.curl : a.rear > .05 ? 2 + a.rear : Math.min(1, a.v / .6), a.s, a.roll],
        i * 4)
    }
  }

  // The angle that puts it beside him, down on the floor if he keeps to the middle; on the side it is on already
  on(a, P) {
    const c = P[2] - a.o[2] - 2
    const q = a.big ? .55 : .4
    const room = TUBE[a.big].R * .9
    const side = Math.abs(Math.cos(a.th)) > .15 && Math.cos(a.th) * c < room - q
      ? Math.sign(Math.cos(a.th))
      : c > 0
      ? -1
      : 1
    return near(Math.atan2(.22 - TUBE[a.big].y, c + side * q), a.th)
  }

  silk(P, here) { // walking through a sheet: it holds on to him for a moment, and somebody hears
    const d = here?.type === 'duct' && this.w.rooms.get(here.id)
    const was = this.px
    this.px = P[0]
    if (!d?.sheets?.length || was === undefined || Math.abs(was - P[0]) > 1) return
    const m = TUBE[+!!here.big]
    for (const [x, side, e] of d.sheets) {
      const X = d.org[0] + x
      if ((was - X) * (P[0] - X) > 0 || was === P[0] || side * (P[2] - d.org[2] - 2) < e - (here.big ? .2 : .08)) {
        continue
      }
      this.numb = Math.max(this.numb, 1.2)
      this.game.audio.noise(P, .12, .35, 2600, .7, 'bandpass', .2, .04, 900)
      let any = 0
      for (const a of this.list) {
        if (a.st !== 'dead' && Math.abs(a.o[1] - P[1]) < 1.2 && Math.abs(a.x - P[0]) < 26) {
          this.wake(a, 1.6)
          any = 1
        }
      }
      if (!this.game.save.felt.silk) {
        this.game.save.felt.silk = 1
        this.game.ui.say(
          any
            ? 'It clings to your face and hands. Somewhere along the tunnel, the other end of it moves.'
            : 'It clings to your face and hands.',
          7
        )
      }
    }
  }
}
