// The brood: egg layers and their young. They keep to infested sections, hear better than they see, and cannot work a
// door.

import { Geo, M, curve } from '../ship/geo.js'
import { roomById } from '../ship/layout.js'
import { eggshell } from '../ship/props.js'
import { wetRoom, sectionName } from '../ship/plan.js'
import { toGeometry } from '../render/shape.js'
import { Herd } from './fauna.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('spiders')

const inst = (g, rig) => toGeometry(g.finish(), new Float32Array(g.n * 4).map((_, i) => rig[i] || 0))

// One body plan at two ages. Pale, eyeless, six legs, a mouth that opens sideways. Built one metre long, scaled per
// animal.
function beast(matron) {
  const r = new Dice(matron ? 21 : 20)
  const g = new Geo(r)
  const rig = []
  const put = (n0, f) => {
    for (let i = n0; i < g.n; i++) {
      const v = f(i)
      for (let k = 0; k < 4; k++) rig[i * 4 + k] = v[k]
    }
  }
  const o = { rust: 0, grow: 0 }
  const pale = [2.1, 2.5, 2.5]
  const raw = [1.5, .7, .6]
  g.solid = false
  g.dirt = 26
  const y = matron ? .44 : .3
  g.set(M.FLESH, pale, o).tube(
    curve([[0, y, -.36], [0, y + .07, -.16], [0, y + .1, .06], [0, y + .05, .26], [0, y + .02, .4]], 18),
    t => .13 * Math.pow(Math.sin(Math.PI * (.1 + t * .82)), .7) + .02,
    14
  )
  // ridge of plates
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    const z = -.3 + t * .62
    g.set(M.CERAMIC, [.75, .6, .48], o).blob(0, y + .1 + .1 * Math.sin(t * 3), z, .05, .035, .045, 7, .1)
  }
  if (matron) {
    g.set(M.FLESH, [2.3, 2.5, 2.1], o).blob(0, y + .02, -.52, .27, .24, .36, 18, .06)
    for (let i = 0; i < 14; i++) {
      const a = r.r(0, 6.28)
      const b = r.r(-.8, .6)
      g.set(M.GLOW, [.6, .22, .05], { ...o, ex: 1 }).blob(Math.cos(a) * .24 * Math.cos(b),
        y + .02 + Math.sin(a) * .21 * Math.cos(b), -.54 + b * .3, .035, .035, .035, 7, .05)
    }
  }
  let n = g.n
  for (const s of [-1, 1]) {
    g.set(M.FLESH, pale, o).tube(curve([[s * .03, y + .03, .36], [s * .085, y + .03, .46], [s * .05, y, .57]], 7), t =>
      .05 * (1.1 - t * .8), 9)
    g.set(M.FLESH, raw, o).blob(s * .02, y + .01, .43, .03, .035, .05, 8, .1)
    for (let i = 0; i < 6; i++) {
      g.set(M.CERAMIC, [1.5, 1.4, 1.1], o).cyl([s * (.075 - i * .004), y + .03 - (i % 2) * .03, .43 + i * .024], [
        s * .012,
        y + .012,
        .45 + i * .022
      ], .006, .001, 5, false)
    }
  }
  put(n, () => [0, 0, 0, 1.6])
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) { // jointed legs, knees above the back
      const z = .22 - i * .24
      const out = matron ? .42 : .36
      const dz = (1 - i) * .16
      const ph = (i % 2 ? 0 : 3.14) + (s > 0 ? 3.14 : 0)
      n = g.n
      g.set(M.FLESH, pale, o).tube([[s * .08, y + .02, z], [s * out * .62, y + .2, z + dz * .5], [s * out, y * .5,
        z + dz], [s * (out + .03), .0, z + dz * 1.2]], t => .034 * (1.12 - t * .85), 7)
      g.set(M.CERAMIC, [.6, .45, .36], o).cyl([s * out, y * .5, z + dz], [s * (out + .04), 0, z + dz * 1.2], .016, .002,
        6, false)
      put(n, i2 => [1 - Math.min(1, g.pos[i2 * 3 + 1] / y), 0, ph, 0])
    }
  }
  // feelers
  for (const s of [-1, 1]) {
    n = g.n
    g.set(M.FLESH, raw, o).tube(curve([[s * .04, y + .08, .38], [s * .16, y + .2, .52], [s * .22, y + .16, .74]], 9),
      t => .011 * (1.1 - t), 5)
    put(n, () => [0, .8, 0, 2.2])
  }
  return inst(g, rig)
}

function egg() {
  const g = new Geo(new Dice(31))
  g.dirt = 20
  eggshell(g, new Dice(4), 0, 0, 0, .3, false)
  g.solid = false
  g.set(M.GLOW, [.42, .12, .03], { rust: 0, grow: 0, ex: 1 })
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4
    const t = .22 + (i * .618 % 1) * .42
    const th = t * Math.PI
    const q = Math.sin(th) * .186 * (1 + .12 * Math.cos(th)) - .006
    const z = .012 + (i % 4) * .005
    g.blob(Math.cos(a) * q, (1 - Math.cos(th)) * .255 - .02, Math.sin(a) * q, z, z * 1.3, z, 6, .1)
  }
  g.set(M.FLESH, [1, .6, .5], { rust: 0, grow: 0 })
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05
    g.tube(
      curve([[Math.cos(a) * .34, 0, Math.sin(a) * .34], [Math.cos(a) * .22, .05, Math.sin(a) * .22], [Math.cos(a) * .18,
        .22, Math.sin(a) * .18]], 6),
      t => .024 * (1.2 - t),
      6
    )
  }
  return inst(g, [])
}

function shell() {
  const g = new Geo(new Dice(33))
  g.dirt = 20
  eggshell(g, new Dice(9), 0, 0, 0, .27, true)
  return inst(g, [])
}

export class Brood {
  constructor(R, w, pl, audio, game) {
    Object.assign(this, { R, w, pl, audio, game })
    const low = R.t.low
    this.small = new Herd(R, 'x', 14, beast(false))
    this.big = new Herd(R, 'x', 2, beast(true))
    this.eggs = new Herd(R, 'x', low ? 26 : 40, egg())
    this.shells = new Herd(R, 'x', 24, shell())
    this.id = 0
    this.buf = []
    this.noiseAt = null
    this.scratch = 0
    w.listeners.push((e, d) => {
      if (e === 'load') {
        this.populate(d)
      } else if (e === 'unload') {
        for (const h of this.all()) {
          h.list = h.list.filter(a => a.home !== d.id || a.st === 'hunt')
        }
      }
    })
  }

  all() {
    return [this.small, this.big, this.eggs, this.shells]
  }
  get live() {
    return [...this.small.list, ...this.big.list]
  }
  // which nest it belongs to
  sec(id) {
    return roomById(id)?.hive || id.split(',').slice(0, 3).join()
  }
  cleared(id) {
    return !!this.game.save.cleared[this.sec(id)]
  }

  populate(d) {
    if (!d.brood) return
    const s = this.game.save
    const at = p => [p[0] + d.org[0], d.org[1], p[2] + d.org[2]]
    if (!this.cleared(d.id)) {
      d.eggs.forEach((e, i) => {
        const k = d.id + ':e' + i
        if (this.eggs.list.length < this.eggs.max && !s.taken[k] && !this.eggs.list.some(a => a.key === k)) {
          this.eggs.list.push({ key: k, home: d.id, nest: d.nest, p: at(e.p), yaw: i * 2.1, ph: 0, v: 0, s0: e.s,
            s: e.s, id: i, t: 0 })
        }
      })
    }
    if (d.nest) this.check(d.id)
    if (this.cleared(d.id) || !d.spots.length) return
    const n = d.nest ? 3 : (d.id.charCodeAt(d.id.length - 1) * 7 + d.id.length) % 10 < 3 ? 1 : 0
    for (let i = 0; i < n; i++) {
      const big = d.nest && i === 0
      const k = d.id + ':b' + i
      if (s.taken[k] || this.live.some(a => a.key === k)) continue
      this.add(big, at(d.spots[i % d.spots.length]), d.id, k)
    }
  }

  add(big, p, home, key, s) {
    const h = big ? this.big : this.small
    if (h.list.length >= h.max) return
    const a = { big, key, home, p: [...p], yaw: luck.f() * 6.28, ph: luck.f() * 6, v: 0,
      s: s || (big ? 1.75 : .72 + luck.f() * .2), id: this.id++ % 97, hp: big ? 260 : s ? 20 : 46, st: 'lurk',
      t: luck.f() * 4, aware: 0, cd: 0, lay: 25 + luck.f() * 30, luck: luck.split() }
    h.list.push(a)
    return a
  }

  room(p) {
    return this.w.roomAtPos(p[0], p[1], p[2])
  }

  pass(k, a) {
    const o = this.w.doors.get(k)
    return o && (!o.leaf || o.t > .5 && !((o.kind === 'stuck' || o.kind === 'vent') && a.big)) ? o : null
  }

  // First doorway on the way to the player, through open doors only. null: no way in.
  path(a, from, to, deep = 6) {
    if (from.id === to.id) return []
    const q = [[from, null, 0]]
    const seen = new Set([from.id])
    while (q.length) {
      const [r, first, n] = q.shift()
      if (n >= deep) continue
      for (const [k, m] of this.w.others(r)) {
        if (!k || !m || seen.has(m.id) || wetRoom(m)) continue /* they do not go into water */
        const o = this.pass(k, a)
        if (!o) continue
        seen.add(m.id)
        const f = first || o
        if (m.id === to.id) return [f, n + 1]
        q.push([m, f, n + 1])
      }
    }
    return null
  }

  // five times a second is plenty
  route(a, room, here, near, dt) {
    if (!near) return a.way = null
    if ((a.wt = (a.wt || 0) - dt) > 0 && a.wr === room.id && a.wh === here.id) return a.way
    a.wt = .2
    a.wr = room.id
    a.wh = here.id
    return a.way = this.path(a, room, here)
  }

  walk(a, dt, speed, tg, room) {
    const dx = tg[0] - a.p[0]
    const dz = tg[2] - a.p[2]
    const d = Math.hypot(dx, dz)
    let y = Math.atan2(dx, dz)
    if (a.avoid > 0) {
      y += a.side * 1.25
      a.avoid -= dt
    }
    let e = y - a.yaw
    e = Math.atan2(Math.sin(e), Math.cos(e))
    a.yaw += e * Math.min(1, dt * (a.big ? 5 : 9))
    a.v += (speed * (1 - Math.min(.7, Math.abs(e) * .5)) - a.v) * Math.min(1, dt * 6)
    const r = a.big ? .42 : .22
    const q = [...a.p]
    let hit = 0
    for (const ax of [0, 2]) {
      q[ax] = a.p[ax] + (ax ? Math.cos(a.yaw) : Math.sin(a.yaw)) * a.v * dt
      this.w.solid(q, r, a.p[1] + (a.big ? .3 : .16), a.p[1] + a.s * .5, this.buf, room)
      if (this.buf.length) {
        q[ax] = a.p[ax]
        hit++
      }
    }
    a.p[0] = q[0]
    a.p[2] = q[2]
    if (hit && !(a.avoid > 0) && (hit > 1 || a.luck.chance(dt * 2))) {
      a.avoid = .45
      a.side = a.luck.chance(.5) ? 1 : -1
    }
    a.ph += a.v * dt * (a.big ? 5.5 : 13) / a.s
    return d
  }

  hear(p, range) {
    this.game.walkers?.hear(p, range)
    this.noiseAt = { p: [...p], range, t: this.R.time }
    for (const a of this.live) {
      if (Math.hypot(a.p[0] - p[0], a.p[2] - p[2]) < range && Math.abs(a.p[1] - p[1]) < 2) {
        a.aware = Math.max(a.aware, 1.2)
        a.last = [...p]
      }
    }
  }

  hurt(a, dmg, from) {
    a.hp -= dmg
    a.aware = 2
    a.last = [...from]
    a.flinch = a.big ? .12 : .3
    const d = Math.hypot(a.p[0] - from[0], a.p[2] - from[2]) || 1
    if (!a.big) {
      const q = [a.p[0] + (a.p[0] - from[0]) / d * dmg * .006, a.p[1], a.p[2] + (a.p[2] - from[2]) / d * dmg * .006]
      if (!this.w.solid(q, .2, q[1] + .16, q[1] + .5, this.buf, this.room(a.p)).length) a.p = q
    }
    if (a.hp > 0) return this.audio.screech(a.p, a.big)
    a.st = 'dead'
    a.t = 0
    this.audio.screech(a.p, a.big, true)
    if (a.key) this.game.save.taken[a.key] = 1
    if (a.big) this.game.tally('nests')
    if (a.big) {
      this.game.ui.say('It folds up like a chair. The eggs around it go on breathing.', 7)
    }
    this.check(a.home)
  }

  pop(e) {
    this.eggs.list = this.eggs.list.filter(x => x !== e)
    if (e.key) this.game.save.taken[e.key] = 1
    this.audio.squelch(e.p)
    this.leave(e)
    this.check(e.home)
  }

  leave(e) {
    if (this.shells.list.length >= this.shells.max) this.shells.list.shift()
    this.shells.list.push({ ...e, s: e.s0, home: e.home })
  }

  check(id) { // the section is safe once the layer is dead and its own room holds no live eggs
    const s = this.game.save
    const sec = this.sec(id)
    const q = [...this.w.rooms.values()].find(d => d.nest && this.sec(d.id) === sec)
    if (!q || s.cleared[sec] || !s.taken[q.id + ':b0'] || this.eggs.list.some(e => e.home === q.id)) {
      return
    }
    s.cleared[sec] = 1
    this.eggs.list = this.eggs.list.filter(e => this.sec(e.home) !== sec)
    this.game.ui.say(
      `Quiet. Then, somewhere, a rat. ${sectionName(...sec.split(',').map(Number))} is yours to walk through.`,
      9
    )
    this.game.store()
  }

  attack(a) {
    const g = this.game
    this.audio.bite(a.p, a.big)
    g.hurt(a.big ? 24 : 9, a.p, a.big ? 'mother' : 'brood')
  }

  update(dt, noise) {
    const P = this.pl.p
    const here = this.w.cur
    const G = this.game
    const s = G.save
    let danger = 0
    if (!here) return
    for (const e of [...this.eggs.list]) { // eggs breathe; stand too close and they answer
      const d = Math.hypot(P[0] - e.p[0], P[2] - e.p[2], (P[1] - e.p[1]) * 2)
      e.age = Math.min(1, (e.age ?? 1) + dt * .02)
      const near = d < (this.pl.crouch ? 1.1 : 2.5)
      e.t = Math.max(0, e.t + (near && e.age >= 1 ? dt : -dt * .5))
      const x = e.t / 2.4
      e.s = e.s0 * (.35 + .65 * e.age) * (1 + Math.sin(this.R.time * (2 + x * 16) + e.id) * (.012 + .05 * x))
      if (near && !e.warn) {
        e.warn = 1
        this.audio.squelch(e.p, .4)
      }
      if (e.t > 2.4) {
        this.pop(e)
        const c = this.add(false, e.p, e.home, null, .5)
        if (c) {
          c.aware = 2
          c.last = [...P]
          this.audio.screech(c.p)
        }
        if (!s.felt.hatch) {
          s.felt.hatch = 1
          G.ui.say('It was waiting for something warm to stand next to it.', 6)
        }
      }
    }
    for (const h of [this.small, this.big]) {
      h.list = h.list.filter(a => {
        const dx = P[0] - a.p[0]
        const dz = P[2] - a.p[2]
        const d = Math.hypot(dx, dz)
        const level = Math.abs(P[1] - a.p[1]) < 1.6
        if (d > 60 || Math.abs(P[1] - a.p[1]) > 12) return false
        if (a.st === 'dead') {
          a.t += dt
          a.v = 0
          a.p[1] -= a.t < .5 ? dt * a.s * .3 : 0
          return a.t < 70 && !(a.t > 50 && d > 8)
        }
        const room = this.room(a.p) || here
        const way = this.route(a, room, here, level && d < 34, dt)
        a.cd -= dt
        a.t -= dt
        a.flinch = Math.max(0, (a.flinch || 0) - dt)
        // hearing, then sight; both need an open way through
        if (way && !G.paused) {
          const same = !way.length || way[1] < 2
          const r = noise * (same ? 8 : 5)
          if (d < r) a.aware += dt * (1.4 - d / r) * 1.6
          if (same && d < (G.lampOn ? 11 : 5) * (this.pl.crouch ? .6 : 1)) a.aware += dt * .8
        }
        a.aware = Math.max(0, Math.min(2.5, a.aware - dt * (way ? .16 : .5)))
        if (a.st !== 'hunt' && a.aware > 1) {
          a.st = 'hunt'
          this.audio.screech(a.p, a.big)
          if (!s.felt.brood) {
            s.felt.brood = 1
            G.ui.say(s.gun ? 'It has heard you.' : 'It has heard you. Get a door between you.', 5)
          }
        } else if (a.st === 'hunt' && a.aware < .3) {
          a.st = 'lurk'
          a.t = 1
          a.tg = null
        }
        if (a.st === 'hunt') {
          danger = Math.max(danger, 1 - d / 22)
          if (way) a.last = [...P]
          const reach = a.big ? 1.75 : 1.05
          if (a.flinch > 0) {
            a.v *= .8
            return true
          }
          if (level && way && d < reach) {
            a.v *= 1 - Math.min(1, dt * 8)
            let e = Math.atan2(dx, dz) - a.yaw
            a.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 8)
            if (a.wind > 0) {
              if ((a.wind -= dt) <= 0) {
                a.cd = a.big ? 1.5 : 1
                if (d < reach * 1.1 && !G.paused) this.attack(a)
              }
            } else if (a.cd < 0) {
              a.wind = a.big ? .5 : .32
              this.audio.hiss(a.p)
            }
            return true
          }
          a.wind = 0
          const sp = a.big ? 2.5 : 3.05 + a.id % 4 * .1
          if (way && way.length) {
            const o = way[0]
            const ax = o.ax === 'x' ? 0 : 2
            const sgn = Math.sign(o.p[ax] - (room.id === o.ra?.id ? (o.a[ax] + .5) : (o.b[ax] + .5)) * 4) || 1
            const off = o.kind === 'stuck' ? -o.w * .25 : 0
            const tg = [o.p[0] + (ax ? off : 0), 0, o.p[2] + (ax ? 0 : off)]
            const lat = ax ? a.p[0] - tg[0] : a.p[2] - tg[2]
            if (Math.abs(lat) < .3) {
              tg[ax] += sgn * .9
            } else {
              tg[ax] -= sgn * .55
            }
            this.walk(a, dt, sp, tg, room)
          } // shut out: it tries the door for a while
          else if (way) {
            this.walk(a, dt, sp, P, room)
          } else {
            if (a.last && this.walk(a, dt, 1.4, a.last, room) < 1.2) a.v = 0
            if (level && d < 9 && (this.scratch -= dt) < 0) {
              this.scratch = 1.6 + a.luck.f() * 2
              this.audio.scratch(a.p)
            }
          }
          return true
        }
        if (a.big && a.st === 'lurk' && (a.lay -= dt) < 0) {
          a.lay = 70 + a.luck.f() * 60
          if (this.eggs.list.filter(e => e.home === a.home).length < 12 && this.eggs.list.length < this.eggs.max) {
            const b = [a.p[0] - Math.sin(a.yaw) * 1.5, a.p[1], a.p[2] - Math.cos(a.yaw) * 1.5]
            if (!this.w.solid(b, .25, b[1] + .1, b[1] + .4, this.buf, room).length) {
              this.eggs.list.push({ home: a.home, nest: true, p: b, yaw: 0, ph: 0, v: 0, s0: 1, s: .3,
                id: this.id++ % 97, t: 0, age: 0 })
              this.audio.squelch(b, .6)
            }
          }
        }
        if (a.t < 0 || a.tg && this.walk(a, dt, a.big ? .5 : .7, a.tg, room) < .5) {
          a.t = 3 + a.luck.f() * 7
          a.tg = a.luck.chance(.4)
            ? null
            : [(room.cx + .25 + a.luck.f() * (room.w - .5)) * 4, 0, (room.cz + .25 + a.luck.f() * (room.d - .5)) * 4]
          if (a.luck.chance(.3) && d < 26) this.audio.click(a.p, a.big)
        }
        if (!a.tg) a.v *= 1 - Math.min(1, dt * 5)
        return true
      })
    }
    this.danger = danger
    for (const h of this.all()) h.sync(this.R.O)
  }

  // Nearest thing along a shot. assist: extra radius in radians, for thumbs.
  aim(e, d, max, assist = 0) {
    let best = null
    let bt = max
    const test = (a, c, r, kind) => {
      const v = [c[0] - e[0], c[1] - e[1], c[2] - e[2]]
      const t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]
      if (t < .1 || t > bt) return
      const off = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - t * t))
      if (off < r + t * assist) {
        bt = t
        best = { a, t, kind }
      }
    }
    for (const a of this.live) {
      if (a.st !== 'dead') {
        test(a, [a.p[0], a.p[1] + a.s * (a.big ? .46 : .34), a.p[2]], a.s * .3, 'beast')
        if (a.big) {
          test(a, [a.p[0] - Math.sin(a.yaw) * .9, a.p[1] + .8, a.p[2] - Math.cos(a.yaw) * .9], .45, 'beast')
        }
      }
    }
    for (const a of this.eggs.list) {
      test(a, [a.p[0], a.p[1] + a.s * .24, a.p[2]], a.s * .22, 'egg')
    }
    return best
  }
}
