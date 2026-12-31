// The walkers (shape in ship/walker.js, where they are in walkersAt() of plan.js). Each keeps to its few sections and
// goes round them, through doors it opens
// and does not close. It listens and looks: what makes it stop is worth one long look, what it is sure of it comes for.
// Hurt badly it runs, hides and mends, but
// never quite all the way. Killed is killed. They move by the plan of the ship, so they are somewhere also while their
// rooms are not loaded.
import { M } from '../ship/geo.js'
import { CELL, DECK, secX, secZ } from '../ship/core.js'
import { beatOf, walkersAt, wetRoom, sectionName } from '../ship/plan.js'
import { roomAt, doorsOf, layout } from '../ship/layout.js'
import { KINDS, poseFor, walkerGeo } from '../ship/walker.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('walkers')
const NEVER = ['ladder', 'lift', 'tram', 'duct', 'fanroom', 'drift', 'pool']
const THROUGH = ['open', 'door', 'gate']
const turned = a => Math.atan2(Math.sin(a), Math.cos(a))
const pick = L => luck.pick(L)

const doorAt = k => {
  const ax = k.a[0] !== k.b[0]
  return { ax: ax ? 0 : 2,
    p: [ax ? Math.max(k.a[0], k.b[0]) * CELL : (k.a[0] + .5) * CELL, k.a[1] * DECK,
      ax ? (k.a[2] + .5) * CELL : Math.max(k.a[2], k.b[2]) * CELL] }
}

export class Walkers {
  constructor(game) {
    Object.assign(this, { g: game, R: game.R, w: game.w, list: [], herds: {}, t: 0, buf: [] })
    const g = start(409)
    g.set(M.FLESH, [.3, .05, .04], { rust: 0, grow: 0 }).blob(0, 0, 0, .05, .004, .042, 9, .25)
    this.drips = new Herd(this.R, 'i', 40, inst(g, []))
  }

  herd(k) {
    return this.herds[k] ||= new Herd(this.R, 'w', 2, walkerGeo(k, this.R.t.low), poseFor(k))
  }
  get saved() {
    return this.g.save.walk ||= {}
  }
  // ---- which rooms it goes to, and how it gets there
  ready(sx, sy, sz) {
    return true
  }

  mine(a, r) {
    if (!r || NEVER.includes(r.type) || r.odd || r.den || r.sealed || r.nest || r.lair || r.start ||
      r.id === this.g.save.home?.id || wetRoom(r))
    {
      return false
    }
    const s = [secX(r.cx), r.cy, secZ(r.cz)]
    return this.ready(...s) && beatOf(...s).join() === a.beat
  }

  next(a, r) {
    const out = []
    for (const k of doorsOf(r)) {
      if (!THROUGH.includes(k.kind) || k.lock) continue
      const p = roomAt(...k.a)
      const q = roomAt(...k.b)
      const n = p?.id === r.id ? q : p
      if (n && this.mine(a, n)) out.push([k, n])
    }
    return out
  }

  route(a, ok, far = 60) { // breadth first: the doors to go through to the first room that will do
    const q = [[a.room, null, 0]]
    const seen = new Set([a.room.id])
    for (let i = 0; i < q.length; i++) {
      const e = q[i]
      if (ok(e[0], e[2])) {
        const L = []
        for (let n = e; n[1]; n = n[3]) L.unshift({ k: n[1], to: n[0] })
        return L
      }
      if (e[2] < far) {
        for (const [k, n] of this.next(a, e[0])) {
          if (!seen.has(n.id)) {
            seen.add(n.id)
            q.push([n, k, e[2] + 1, e])
          }
        }
      }
    }
    return null
  }

  reach(a) {
    const out = []
    this.route(a, r => (out.push(r), false))
    return out
  }

  mid(r) {
    return [(r.cx + .5 + luck.f() * (r.w - 1)) * CELL, r.cy * DECK, (r.cz + .5 + luck.f() * (r.d - 1)) * CELL]
  }

  send(a, r, p) {
    if (!r) return false
    const L = this.route(a, q => q.id === r.id)
    if (!L) return false
    a.legs = L
    a.to = p || this.mid(r)
    a.path = null
    return true
  }

  // where to next: mostly along the corridors, now and then into a room, and every so often past wherever he happens to
  // be
  rounds(a) {
    const L = this.reach(a).filter(r => r.id !== a.room.id)
    if (!L.length) return
    const C = L.filter(r => r.type === 'corridor')
    const P = this.g.pl.p
    const near = r => Math.hypot((r.cx + r.w / 2) * CELL - P[0], (r.cz + r.d / 2) * CELL - P[2])
    if (this.t > (a.pass || 0) && this.t > 60 && C.length && a.luck.chance(.5)) {
      a.pass = this.t + 110 + a.luck.f() * 90
      return this.send(a, C.sort((x, y) => near(x) - near(y))[0])
    }
    this.send(a, pick(C.length && a.luck.chance(.72) ? C : L))
  }

  // ---- coming and going
  look() { // who should be about
    const r = this.w.cur
    if (!r || this.R.ride || !this.w.workers) return
    const s = [secX(r.cx), r.cy, secZ(r.cz)]
    const B = new Set()
    for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (this.ready(s[0] + x, s[1], s[2] + z)) B.add(beatOf(s[0] + x, s[1], s[2] + z).join())
    }
    for (const b of B) {
      walkersAt(...b.split(',').map(Number)).forEach((kind, i) => {
        const key = b + ':' + i
        if (this.saved[key] === 0 || this.list.some(a => a.key === key)) return
        const S = s.join()
        const [x, y, z] = s
        const secs = []
        for (let X = x - 1; X <= x + 1; X++) {
          for (let Z = z - 1; Z <= z + 1; Z++) {
            if (beatOf(X, y, Z).join() === b && this.ready(X, y, Z)) secs.push([X, y, Z])
          }
        }
        this.wake(key, b, kind, secs)
      })
    }
  }

  wake(key, beat, kind, secs, near = 26) {
    const P = this.g.pl.p
    const a = { key, beat, luck }
    const C = secs.flatMap(q => layout(...q).rooms).filter(r => r.type === 'corridor' && this.mine(a, r))
    for (let i = 0; i < 12 && C.length; i++) {
      const r = pick(C)
      const p = this.mid(r)
      const d = Math.hypot(p[0] - P[0], p[2] - P[2])
      if (d > near && d < 85 && !this.w.visible.has(r.id)) {
        return this.add(key, beat, kind, r, p)
      }
    }
  }

  add(key, beat, kind, room, p) {
    const K = KINDS[kind]
    const v = this.saved[key]
    const a = { key, beat, kind, K, room, p: [...p], yaw: luck.f() * 6.28, hp: K.hp, cap: K.hp, st: 'walk', t: 0,
      legs: [], to: null, path: null, v: 0, gait: 0, ph: 0, head: 0, turn: 0, stoop: 0, up: 0, sus: 0, lost: 99, cd: 0,
      s: 1, br: 0, show: 0, plan: 0, wait: 0, luck: luckOf('walker', key) }
    if (v) {
      a.cap = v[1]
      a.hp = Math.min(v[1], v[0] + (this.g.save.hours - v[2]) * K.hp * .1)
    }
    this.list.push(a)
    return a
  }

  keep(a) {
    this.saved[a.key] = a.st === 'dead' ? 0 : [Math.round(a.hp), Math.round(a.cap), +this.g.save.hours.toFixed(2)]
  }
  leave(a) {
    if (a.hp < a.K.hp && a.st !== 'dead') this.keep(a)
  }

  // ---- what it notices
  open(from, to) { // is there an open way from room to room, at most three doors long
    if (from.id === to.id) return 1
    const q = [[from, 0]]
    const seen = new Set([from.id])
    for (const [r, n] of q) {
      if (n > 2) continue
      for (const k of doorsOf(r)) {
        const o = this.w.doors.get(k.key)
        if (!o || o.leaf && o.t < .4) continue
        const m = o.ra?.id === r.id ? o.rb : o.ra
        if (!m || seen.has(m.id)) continue
        if (m.id === to.id) return n + 2
        seen.add(m.id)
        q.push([m, n + 1])
      }
    }
    return 0
  }

  clear(a) {
    const P = this.g.pl.p
    const e = [P[0], P[1] + this.g.pl.h - .1, P[2]]
    const y = a.p[1] + (1.75 - a.stoop * .7) * a.K.s
    const v = [a.p[0] - e[0], y - e[1], a.p[2] - e[2]]
    const l = Math.hypot(...v)
    if (this.g.react.hides(e, [a.p[0], y, a.p[2]])) return false
    const [t, n] = this.w.ray(e, v.map(q => q / l), l)
    return !n || t > l - .35
  }

  sense(a, dt, noise) {
    const g = this.g
    const P = g.pl.p
    const hid = g.sit?.hide
    const dx = P[0] - a.p[0]
    const dz = P[2] - a.p[2]
    const d = Math.hypot(dx, dz)
    const here = this.w.cur
    const K = a.K.keen
    a.seen = false
    a.d = d
    a.level = Math.abs(P[1] - a.p[1]) < 1.8
    if ((a.look = (a.look || 0) - dt) < 0) {
      a.look = .15
      a.way = a.level && d < 34 ? this.open(a.room, here) : 0
      a.los = a.way > 0 && d < 30 && (hid?.known && d < 14 || this.clear(a))
    }
    a.lost += dt
    if (g.paused || !a.level || a.st === 'dead') return
    const lamp = g.lampOn && g.save.lamp > 0
    const ahead = (Math.sin(a.yaw + a.head) * dx + Math.cos(a.yaw + a.head) * dz) / (d || 1)
    const quiet = hid && !hid.known
    if (a.los && !quiet) {
      const far = (lamp ? 19 : g.pl.crouch ? 5 : 9) * K
      if (d < far && (ahead > .25 || d < 2.2)) {
        a.sus += dt * (2.6 * (1.15 - d / far)) * (a.st === 'walk' ? 1 : 1.6)
        a.seen = a.sus > .5
        if (a.sus > .5) this.at(a, P)
      }
      if (lamp && d < 15 && g.beamHits([a.p[0], a.p[1] + 1.5, a.p[2]])) {
        a.sus += dt * 1.7
        this.at(a, P, a.sus > .8 ? 0 : 1)
      }
    }
    if (a.way && !(hid && !lamp)) {
      const r = noise * 6.2 * K / Math.max(1, a.way * .75)
      if (d < r) {
        a.sus += dt * (.35 + 1.1 * (1 - d / r))
        this.at(a, P, 1)
      }
    }
    a.sus = Math.max(0, Math.min(2, a.sus - dt * (a.st === 'hunt' ? .1 : .16)))
  }

  at(a, p, heard) {
    const q = this.g.sit
    if (q?.hide && p === this.g.pl.p) p = q.back /* where he crawled in, not inside the wall */
    a.last = [...p]
    a.lastRoom = this.w.roomAtPos(...p) || a.lastRoom
    if (!heard) a.lost = 0
  }

  hear(p, range) {
    for (const a of this.list) {
      if (a.st !== 'dead' && Math.abs(a.p[1] - p[1]) < 2) {
        const d = Math.hypot(a.p[0] - p[0], a.p[2] - p[2])
        if (d < range * 1.15) {
          a.sus = Math.max(a.sus, d < range * .5 ? 1.2 : .8)
          this.at(a, p, 1)
          if (a.st === 'walk' || a.st === 'notice') this.search(a)
        }
      }
    }
  }

  search(a) {
    a.st = 'search'
    a.left = 2 + (a.luck.f() * 2 | 0)
    a.t = 0
    if (!this.send(a, a.lastRoom, a.last)) this.toward(a)
  }

  toward(a) { // as near as it can come to where he was
    const L = this.reach(a)
    const q = a.last
    const c = r =>
      Math.hypot(Math.max(r.cx * CELL - q[0], 0, q[0] - (r.cx + r.w) * CELL),
        Math.max(r.cz * CELL - q[2], 0, q[2] - (r.cz + r.d) * CELL))
    let b = null
    let m = 1e9
    for (const r of L) {
      const d = c(r)
      if (d < m) {
        m = d
        b = r
      }
    }
    if (b) {
      this.send(a, b, [Math.max(b.cx * CELL + .7, Math.min((b.cx + b.w) * CELL - .7, q[0])), 0,
        Math.max(b.cz * CELL + .7, Math.min((b.cz + b.d) * CELL - .7, q[2]))])
    }
  }

  // ---- one step along the way. True when it has arrived
  go(a, dt, speed) {
    const L = a.legs[0]
    const d = this.w.rooms.get(a.room.id)
    const D = L && (L.at ||= doorAt(L.k))
    let tg = a.to
    let arrive = .25
    if (L) {
      const x = D.ax
      const c = x ? (a.room.cz + a.room.d / 2) * CELL : (a.room.cx + a.room.w / 2) * CELL
      const s = L.s ||= Math.sign(D.p[x] - c) || 1
      tg = [...D.p]
      tg[x] += L.in ? s * .75 : -s * .6
    }
    if (!tg) return true
    if (L?.in) {
      a.path = [tg]
    } else if (!a.path || d && !a.neat) {
      a.path = d ? this.g.robots.way(d, a.p, tg) || [tg] : [tg]
      a.neat = !!d
    }
    if (L) {
      const o = this.w.doors.get(L.k.key)
      const q = Math.hypot(D.p[0] - a.p[0], D.p[2] - a.p[2])
      if (o?.leaf && q < 1.35 && o.t < .8) {
        if (o.target < .5) {
          if (this.w.locked(o) || !this.w.toggle(o)) {
            a.legs = []
            a.to = null
            return true
          }
          this.g.audio.door(o.p)
        }
        if (o.t < .7) speed = 0
      }
      a.duck = q < 1.3 ? 1 : 0
    } else {
      a.duck = 0
    }
    const q = a.path[0]
    const dx = q[0] - a.p[0]
    const dz = q[2] - a.p[2]
    const l = Math.hypot(dx, dz)
    if (l < (a.path.length > 1 ? .22 : arrive)) {
      a.path.shift()
      if (!a.path.length) {
        a.path = null
        if (!L) return true
        if (!L.in) {
          L.in = 1
        } else {
          a.legs.shift()
          a.room = L.to
          a.neat = false
        }
      }
      return false
    }
    const e = turned(Math.atan2(dx, dz) - a.yaw)
    a.yaw += e * Math.min(1, dt * (4 + speed * 1.6))
    a.v += (speed * Math.max(.15, 1 - Math.abs(e) * .8) - a.v) * Math.min(1, dt * 5)
    const m = Math.min(l, a.v * dt)
    a.p[0] += dx / l * m
    a.p[2] += dz / l * m
    return false
  }

  face(a, p, dt, k = 4) {
    a.v *= Math.max(0, 1 - dt * 6)
    const e = turned(Math.atan2(p[0] - a.p[0], p[2] - a.p[2]) - a.yaw)
    a.yaw += e * Math.min(1, dt * k)
    return Math.abs(e)
  }

  // ---- what it does
  act(a, dt) {
    const g = this.g
    const P = g.pl.p
    const A = g.audio
    const K = a.K
    const hid = g.sit?.hide
    const weak = a.hp < K.hp * .3
    a.t -= dt
    a.cd -= dt
    a.flinch = Math.max(0, (a.flinch || 0) - dt)
    a.low = 0
    const hunt = () => {
      if (weak && a.d > 3.2) return this.flee(a)
      a.st = 'hunt'
      a.plan = 0
      A.roar(a.p)
      if (!g.save.felt.walker) {
        g.save.felt.walker = 1
        g.ui.say('It has seen you.', 4)
      }
    }
    if (a.st === 'walk') { // on its rounds
      if (a.sus > .45) {
        a.st = 'notice'
        a.look2 = 0
        a.t = 2.6 + a.luck.f() * 1.8
        A.croak(a.p)
        return
      }
      if (a.wait > 0) {
        a.wait -= dt
        a.v *= 1 - Math.min(1, dt * 5)
        a.turn = Math.sin(this.t * .9 + a.ph) * .95
        return
      }
      a.turn = Math.sin(this.t * .37) * .35
      if (!a.to || this.go(a, dt, K.walk * (weak ? .75 : 1))) {
        a.to = null
        a.wait = 2 + a.luck.f() * 4
        this.rounds(a)
      } else if (hid && a.d < 3.4 && a.los && this.t > (a.sniffed || 0)) {
        a.sniffed = this.t + 60
        if (a.luck.chance(.6)) {
          a.st = 'sniff'
          a.t = 3 + a.luck.f() * 2.5
        }
      }
      return
    }
    if (a.st === 'notice') {
      a.turn = 0
      if (a.last) this.face(a, a.last, dt, 3)
      a.look2 = (a.look2 || 0) + dt
      if (a.sus > 1.05 && a.look2 > 1.1) {
        a.look2 = 0
        return a.seen ? hunt() : this.search(a)
      }
      if (a.t < 0) {
        a.st = 'walk'
        a.sus *= .5
      }
      return
    }
    if (a.st === 'sniff') {
      a.turn = Math.sin(this.t * 1.7) * .25
      this.face(a, P, dt, 2.5)
      if (!hid || hid.known) return a.sus > .6 || !hid ? hunt() : 0
      if (a.t < 0) {
        a.st = 'walk'
        a.to = null
        this.rounds(a)
      }
      return
    }
    // to where it heard or lost him, a long look, a room or two more, and on
    if (a.st === 'search') {
      if (a.sus > 1 && a.seen) return hunt()
      if (a.wait > 0) {
        a.wait -= dt
        a.v *= 1 - Math.min(1, dt * 5)
        a.turn = Math.sin(this.t * 1.5) * 1.05
        if (hid && !hid.known && a.d < 7 && a.los) this.face(a, P, dt, 1.5)
        return
      }
      a.turn = Math.sin(this.t * 1.1) * .5
      if (!a.to || this.go(a, dt, K.walk * 1.65)) {
        a.wait = 2.4 + a.luck.f() * 2.4
        if (a.left-- < 0) {
          a.st = 'walk'
          a.sus = 0
          return this.rounds(a)
        }
        const N = this.next(a, a.room).map(q => q[1])
        if (N.length) {
          this.send(a, pick(N))
        } else {
          a.to = null
        }
      }
      return
    }
    if (a.st === 'hunt') {
      a.turn = 0
      if (weak && a.d > 3.2 && !a.cornered) return this.flee(a)
      if (a.los && !(hid && !hid.known)) {
        this.at(a, P)
      } else if (a.lost < 1.3 && !(hid && !hid.known)) {
        a.last = [...(hid ? g.sit.back : P)]
        a.lastRoom = this.w.cur
      }
      if (a.lost > 5 || hid && !hid.known && a.lost > 1) return this.search(a)
      const arm = hid ? .75 : 0
      if (a.level && a.d < 1.75 + arm && a.los) {
        this.face(a, P, dt, 7)
        if (a.wind > 0) {
          a.wind -= dt
          a.reach = 1
          if (a.wind <= 0) {
            a.cd = 1.15
            a.reach = 0
            A.swipe(a.p)
            if (a.d < 2 + arm && !g.paused) {
              g.hurt(K.dmg, a.p, 'walker')
              if (hid) g.hideouts.out(true)
            }
          }
        } else if (a.cd < 0) {
          a.wind = .42
          A.croak(a.p, 1)
        }
        return
      }
      a.wind = 0
      a.reach = 0
      if (a.flinch > 0) {
        a.v *= Math.max(0, 1 - dt * 5)
        return
      }
      if ((a.plan -= dt) < 0 && !(a.legs[0]?.in)) {
        a.plan = .3
        if (!this.send(a, a.lastRoom, a.last)) this.toward(a)
      }
      if (this.go(a, dt, K.run)) {
        a.v *= 1 - Math.min(1, dt * 6)
        if (a.last) this.face(a, a.last, dt)
      }
      return
    }
    if (a.st === 'flee') {
      if (this.go(a, dt, K.run * 1.18)) {
        a.st = 'rest'
        a.t = 150 + a.luck.f() * 120
        a.sus = 0
      }
      return
    }
    if (a.st === 'rest') {
      a.v *= 1 - Math.min(1, dt * 5)
      a.low = 1
      a.turn = Math.sin(this.t * .5) * .2
      if (a.sus > .6) {
        a.sus = 0
        if (a.d < 3) {
          a.cornered = 1
          return hunt()
        }
        return this.flee(a)
      }
      if (a.t < 0 && a.hp > K.hp * .4) {
        a.st = 'walk'
        a.to = null
        a.cornered = 0
      }
    }
  }

  flee(a) { // the room it can get to that is furthest from him, not past him
    const P = this.g.pl.p
    const here = this.w.cur
    const B = (this.mine, this.reach(a))
    const far = r => Math.hypot((r.cx + r.w / 2) * CELL - P[0], (r.cz + r.d / 2) * CELL - P[2])
    a.st = 'flee'
    a.wind = a.reach = 0
    if (!a.fled || this.t - a.fled > 20) this.g.audio.roar(a.p, 1)
    a.fled = this.t
    a.cap = Math.max(a.K.hp * .5, Math.min(a.cap, a.hp + (a.K.hp - a.hp) * .55))
    this.keep(a)
    // nowhere to go
    for (const r of B.sort((x, y) => far(y) - far(x) + (x.type === 'corridor') * 9 - (y.type === 'corridor') * 9).slice(
      0,
      14
    )) {
      const L = this.route(a, q => q.id === r.id)
      if (L && !L.some(l => l.to.id === here?.id && here.id !== a.room.id) && r.id !== here?.id) {
        a.legs = L
        a.to = this.mid(r)
        a.path = null
        return
      }
    }
    a.st = 'hunt'
    a.cornered = 1
    a.plan = 0
  }

  hurt(a, dmg, from, head) {
    if (a.st === 'dead') return
    const g = this.g
    const A = g.audio
    a.hp -= dmg
    a.show = this.t + 5
    a.flinch = Math.min(.5, dmg * .006)
    g.ui.foe(a.hp / a.K.hp)
    if (head) A.thud(a.p)
    if (a.hp <= 0) {
      a.st = 'dead'
      a.t = 0
      a.hp = 0
      A.fall(a.p)
      g.save.walked = (g.save.walked || 0) + 1
      this.keep(a)
      const B = a.beat.split(',').map(Number)
      const left = walkersAt(...B).some((_, i) => this.saved[a.beat + ':' + i] !== 0)
      g.ui.say(
        left
          ? 'It lies down slowly, the way a tired person would. Its eyes take a while to go out.'
          : `It lies down slowly, the way a tired person would. Its eyes take a while to go out.\nNothing else walks in ${
            sectionName(secX(a.room.cx), a.room.cy, secZ(a.room.cz))
          }, or in the sections beside it.`,
        9
      )
      g.store()
      return
    }
    this.keep(a)
    a.sus = 2
    this.at(a, from)
    if (a.hp < a.K.hp * .3 && a.d > 2 && !a.cornered) { if (a.st !== 'flee') this.flee(a) }
    else if (a.st !== 'hunt') {
      a.st = 'hunt'
      a.plan = 0
      A.roar(a.p)
    } else if (dmg > 25 || a.luck.chance(.3)) A.croak(a.p, 1)
  }

  aim(e, d, max, assist = 0) { // head, chest, belly, legs. The head counts for more
    let best = null
    let bt = max
    for (const a of this.list) {
      if (a.st === 'dead' || !this.w.visible.has(a.room.id)) continue
      const s = a.K.s
      const k = a.stoop
      const ln = .2 + a.gait * .22 + k * .85
      const f = [Math.sin(a.yaw), Math.cos(a.yaw)]
      const hip = (1.1 - (1 - Math.cos(.1 + k * .8)) * 1.05) * s
      const at =
        l => [a.p[0] + f[0] * Math.sin(ln) * l * s, a.p[1] + hip + Math.cos(ln) * l * s,
          a.p[2] + f[1] * Math.sin(ln) * l * s]
      const test = (c, r, head) => {
        const v = c.map((q, i) => q - e[i])
        const t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]
        if (t < .1 || t > bt) return
        if (Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - t * t)) < r + t * assist) {
          bt = t
          best = { a, t, kind: 'walker', head }
        }
      }
      const h = at(.86)
      h[0] += f[0] * .12
      h[2] += f[1] * .12
      for (const [l, r] of [[.12, .17], [.34, .16], [.55, .2]]) test(at(l), r * s)
      for (const y of [.2, .5, .8]) test([a.p[0], a.p[1] + hip * y, a.p[2]], .15 * s)
      bt += .12
      test(h, .125 * s, 1)
      if (best && !best.head) {
        bt -= .12
      } else if (best) best.t = Math.min(best.t, bt)
    }
    return best
  }

  update(dt, noise) {
    const g = this.g
    const A = g.audio
    this.t += dt
    if ((this.lt = (this.lt || 0) - dt) < 0) {
      this.lt = 1
      this.look()
    }
    let danger = 0
    const s = g.save
    this.list = this.list.filter(a => {
      const P = g.pl.p
      const sec = [secX(a.room.cx), a.room.cy, secZ(a.room.cz)]
      if (this.R.ride || !this.ready(...sec) || a.d > 110) {
        this.leave(a)
        return false
      }
      if (a.st === 'dead') {
        a.t += dt
        a.up = -Math.min(1, a.t / 1.15)
        a.v = 0
        a.gait *= .9
        if (!a.lay && a.t > 1) {
          a.lay = 1
          A.thud(a.p)
          g.shake = Math.max(g.shake, .12)
        }
        return a.t < 240 || a.d < 25 && (a.d = Math.hypot(P[0] - a.p[0], P[2] - a.p[2]))
      }
      a.hp = Math.min(a.cap, a.hp + dt / 150 * a.K.hp * .1)
      this.sense(a, dt, noise)
      this.act(a, dt)
      a.gait += (Math.min(1, a.v / 3) - a.gait) * Math.min(1, dt * 6)
      if (a.v > .1 && a.gait < .3) a.gait += (.3 - a.gait) * Math.min(1, dt * 6)
      const was = Math.floor(a.ph / Math.PI)
      a.ph += a.v * dt * (a.v > 2 ? 2.1 : 2.7) / a.K.s
      const near = a.level && a.d < 40
      if (near && Math.floor(a.ph / Math.PI) !== was) {
        A.tread(a.p, a.v > 2 ? 1 : .6, a.way ? 1 : .55)
        if (a.d < 7) g.shake = Math.max(g.shake, .09)
      }
      if (near && (a.br -= dt) < 0) {
        a.br = a.v > 2 ? 1.1 : 3.4 + a.luck.f()
        if (a.d < 13 && a.way) A.breath(a.p, a.st === 'rest' ? 1.4 : 1)
      }
      if (a.hp < a.K.hp * .45 && a.v > .3 && (a.drip = (a.drip || 0) - dt * a.v) < 0) {
        a.drip = .7 + a.luck.f() * 1.6
        if (this.drips.list.length >= 40) this.drips.list.shift()
        this.drips.list.push({ p: [a.p[0] + a.luck.f() * .3 - .15, a.p[1] + .012, a.p[2] + a.luck.f() * .3 - .15],
          yaw: a.luck.f() * 6, ph: 0, v: 0, s: .5 + a.luck.f() * .8, id: 0 })
      }
      const low = this.w.rooms.get(a.room.id)?.size[1] < 2.6 ? .3 : 0
      const st = a.low ? 1 : Math.max(low, a.duck ? .42 : a.st === 'sniff' ? .5 : a.st === 'hunt' && a.d < 3 ? .22 : 0)
      a.stoop += (st - a.stoop) * Math.min(1, dt * 4)
      a.head += (Math.max(-1.1, Math.min(1.1, a.turn)) - a.head) * Math.min(1, dt * 3)
      a.up += ((a.reach || 0) - a.up) * Math.min(1, dt * (a.reach ? 9 : 5))
      if (a.st === 'hunt' && a.level) danger = Math.max(danger, 1 - a.d / 28)
      return true
    })
    if (danger > 0) g.brood.danger = Math.max(g.brood.danger, danger)
    const top = this.list.filter(a => a.show > this.t).sort((a, b) => b.show - a.show)[0]
    g.ui.foe(top ? top.hp / top.K.hp : -1)
    this.danger = danger
    for (const k in this.herds) this.herds[k].list = []
    for (const a of this.list) {
      if (this.w.visible.has(a.room.id) || a.legs[0]?.in && this.w.visible.has(a.legs[0].to.id)) {
        this.herd(a.kind).list.push(a)
      } else {
        this.herd(a.kind)
      }
    }
    for (const k in this.herds) this.sync(this.herds[k])
    if (this.drips.list.length || this.drips.g.instanceCount) this.drips.sync(this.R.O)
  }

  sync(H) {
    const O = this.R.O
    crowd(H, H.list, (a, P, A, i) => {
      four(P, i, a.p[0] - O[0], a.p[1] + .005, a.p[2] - O[2], a.yaw)
      four(A, i, a.ph % 6.28318, a.gait, a.head + 4 * Math.round(a.stoop * 16), a.up)
    })
  }

  near(r = 60) {
    return this.list.some(a => a.st !== 'dead' && a.level && a.d < r)
  }
}
