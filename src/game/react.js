// What a hit sets off besides a mark. A room notes where something is kept (`c.hold` in rooms.js: water, grain, gas,
// books, spores), and what happens follows from that:
// a drum runs until the level is down at the hole, a sack trickles, a bottle of gas empties itself. How low things
// stand is kept in save.low, so what has run out has run out.
// Also: feathers, pages and leaves, things that make a sound of their own when struck, and what a bullet can go
// through.
import { M } from '../ship/geo.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('things that react')
const POWER = { mp7: 1.5, colt: 1.05, beretta: .9, mac: .55 }
const IRON = 0
const STONE = 1
const WOOD = 2
const SOFT = 3
const SOIL = 4
const NO = 9
const at = (p, v, t) => p.map((q, i) => q + v[i] * t)
const r = () => luck.f() * 2 - 1

const g0 = (ix, a, b) => {
  ix.array.fill(0, a, b)
  ix.touch()
}

// how often a square hit goes into a gas bottle
const STEEL = { mp7: .62, colt: .52, beretta: .46, mac: .32 }
// c: 1 is square on. Never when it lands at more than 45 degrees. Bottles and pipes alike
export const enters = (gun, c) => c > .71 && luck.chance(STEEL[gun] || 0)

export class React {
  constructor(game) {
    Object.assign(this, { g: game, w: game.w, runs: [], jets: [], clouds: [], lamps: [], lit: [], knocks: [], snd: 0,
      tick: 0 })
    game.w.listeners.push((e, d) => e === 'load' && this.load(d))
  }

  // ---- through and through
  // What it costs a bullet to go through this much of something, where 1 is all a big pistol round has. NO: it stays in
  // there
  cost(h, x) {
    // watertight doors, and the ship's own walls and decks
    const t = x.thick
    const D = h.on && [...this.w.doors.values()].find(o => o.mesh === h.on)
    if (D ? D.lock || D.big || D.kind === 'fan' || t > .13 : this.w.roomAtPos(...h.p) !== this.w.roomAtPos(...x.p)) {
      return NO
    }
    if (h.k === WOOD) return t > .55 ? NO : 5 * Math.min(t, .09) + (t > .1 ? .25 : 0)
    if (h.k === SOFT || h.sheet) return .04 + Math.min(t, .8) * .8
    if (h.k === SOIL) return .1 + t * 3
    // a sheet, or a cupboard made of sheets. Solid iron stops it
    if (h.k === IRON) {
      return h.l === M.STEEL ? t < .016 ? .4 : t < .05 ? 1.2 : NO : t < .08 ? .45 : t < .7 ? .8 : NO
    }
    return h.k !== STONE || h.l === M.TILE || h.l === M.WALLPAPER && t > .1 || t > .7 ? NO : t < .07 ? .4 : .75
  }

  // A bullet has just arrived at h. If it comes out on the other side it flies on, a little slower and a little off.
  // Hands back { e, d, power } or null
  through(h, d, gun, power = POWER[gun]) {
    if (!h || h.solid || h.k > SOIL) return null
    const x = this.g.impacts.exit(h, d)
    if (!x) return null
    const left = power - this.cost(h, x)
    if (left < .05) return null
    this.g.impacts.leave(h, x, d)
    const s = .05 * (1 - left / POWER[gun])
    const q = d.map(v => v + r() * s)
    const l = Math.hypot(...q)
    return { e: at(x.p, d, .015), d: q.map(v => v / l), power: left, k: Math.max(.35, left / POWER[gun]) }
  }

  // ---- what is kept in things
  kept(d, p) {
    const q = p.map((v, i) => v - d.org[i])
    return (d.holds || []).findIndex(o => q.every((v, i) => v > o.a[i] - .035 && v < o.b[i] + .035))
  }

  low(d, i, v) {
    const L = this.g.save.low ||= {}
    const m = L[d.id] ||= {}
    if (v !== undefined) m[i] = +v.toFixed(3)
    return m[i]
  }

  hit(h, v, bar) { // h: from Impacts.find
    const { d, p, n, l, k } = h
    if (!d) return
    const g = this.g
    const A = g.audio
    const i = this.kept(d, p)
    const o = d.holds?.[i]
    const big = bar ? .6 : 1
    if (o) {
      const y = p[1] - d.org[1]
      if (o.k === 'foam') return this.foam(d, i, at(p, n, .05), at(n, v, -.4))
      if (o.k === 'volts') return this.arc(d, i, p, n)
      if (o.k === 'books') {
        this.shed('page', d, p, n, bar ? 3 : 6)
      } else if (o.k === 'spores') {
        g.impacts.puff(p, n, [.55, .5, .36], 5, 1)
        this.shed('page', d, p, n, 0)
      } else if (!bar) {
        h.solid = o.k !== 'grain'
        const full = chanceOf('full', d.room.seed, i)
        const top = this.low(d, i) ??
          (o.k === 'gas'
            ? full < .45 ? 0 : 1
            : o.a[1] + (o.b[1] - o.a[1]) * (o.k === 'grain' ? .95 : o.full ? 1 : .25 + full * .7))
        if (o.k === 'gas') { this.bottle(d, i, o, p, n, top, full, h.tank) }
        else if (top > y + .01) {
          this.runs.push({ d, i, o, p: at(p, n, .006), n, y, top, t: 0, c: 0 })
          if (this.runs.length > 6) this.runs.shift()
          if (o.k === 'water') this.once('leak', 'It will run until it is down to the hole.')
        } else if (o.k === 'water') A.clang(p, .5, .1)
      }
    }
    if (l === M.LEAF) this.shed('leaf', d, p, n, bar ? 3 : 5)
    if (h.on) {
      const q = d.turns.find(q => q.mesh === h.on)
      if (q?.v === 'swing') {
        q.v = 0
        A.clang(p, 3, .6)
        this.once('clock', 'It stops. You look at your wrist, where there has never been a watch.')
      }
    }
    const u = this.near(d, p)
    if (!u) return
    if (u.t === 'bed' && k === SOFT) {
      this.shed('feather', d, p, n, 10 * big | 0)
      g.impacts.puff(p, n, [.7, .68, .64], 2, .7)
    } else if (u.t === 'piano') {
      for (let q = 0; q < (bar ? 5 : 7); q++) {
        const f = 55 * 2 ** ((luck.f() * 40 | 0) / 12)
        for (const [m, a] of [[1, .13], [2.01, .06], [3.02, .03]]) {
          A.tone(p, a * big, 3.2 / m, f * m, f * m * .994, 'triangle', 1.2, .002, luck.f() * .05)
        }
      }
      this.once('piano', 'Every string in it answers.')
    } else if (u.t === 'organ') {
      for (const f of [98, 104, 147]) A.tone(p, .07, 1.1, f, f * .82, 'sawtooth', .8, .06)
    } else if (u.t === 'radio' && bar && !(g.t < g.radioT)) {
      g.radioT = g.t + 21
      after(() => A.radio(u.w), 350)
      this.once('thump', 'That is how you mend a radio.')
    } else if (u.t === 'water' && bar && g.deadTap(u)) {
      const T = g.save.thump ||= {}
      const key = d.id + ':' + u.n
      T[key] = (T[key] || 0) + 1
      if (g.deadTap(u)) {
        A.noise(p, .1, .5, 300, 1)
      } else {
        A.pump?.(p)
        g.ui.say('Something in it lets go, and the little light comes on.', 5)
      }
    }
  }

  // A bottle of gas is thick steel and round. Whether a bullet goes in depends on the gun and on how squarely it lands:
  // along the sides it glances off and leaves a dent.
  // Asked before the hole is drawn. null: not a bottle
  bottled(h, v, gun) {
    const i = h.d && !h.on ? this.kept(h.d, h.p) : -1
    const o = h.d?.holds?.[i]
    if (o?.k !== 'gas') return null
    const c = Math.abs(h.n[0] * v[0] + h.n[1] * v[1] + h.n[2] * v[2])
    return { i, c, in: enters(gun, c) }
  }

  // Every hole lets out a jet of its own, burning or not, and all of them empty the same bottle. Only a hit right
  // beside a hole, while there is still pressure behind it, tears it open
  bottle(d, i, o, p, n, top, full, tank = { in: 1, c: 1 }) {
    const g = this.g
    let q = this.jets.find(q => q.d === d && q.i === i)
    if (q && tank.in && q.line.left > q.line.all * .2 &&
      q.holes.some(k => Math.hypot(...k.p.map((x, a) => x - p[a])) < .06))
    {
      return this.burst(q)
    }
    if (!tank.in || !q && top <= 0) return
    const T = 14 + full * 14
    if (!q) {
      q = { d, i, o, n, line: { left: T, all: T }, holes: [] }
      this.jets.push(q)
      this.low(d, i, 0)
    }
    if (q.holes.length > 5) return
    const lit = o.fuel && (q.holes.some(k => k.lit) || luck.chance(.55)) ? 1 : 0
    const k = { p: at(p, n, .02), n, lit, c: 0 }
    if (lit) {
      for (const x of q.holes) x.lit = 1
    }
    q.holes.push(k)
    k.h = g.steam.vent(d, p, n, q.line, lit)
    g.shake = Math.max(g.shake, .12)
    if (lit) {
      g.audio.noise(k.p, .8, .5, 500, .5, 'lowpass', .8, .01, 1600)
      this.once('fire', 'It burns like a torch. It would not take much more.')
    } else {
      this.once('gas', 'It empties itself in one long breath. Cold comes off it.')
    }
  }

  burst(q) { // with fire if there was fuel in it; otherwise only the steel and the cold
    const g = this.g
    const { d, i, o } = q
    const I = g.impacts
    const P = g.pl
    const hot = o.fuel
    const c = [0, 1, 2].map(k => (o.a[k] + o.b[k]) / 2 + d.org[k])
    this.jets = this.jets.filter(x => x !== q)
    if (q.line) q.line.left = 0
    this.low(d, i, -1)
    this.gone(d, o)
    g.audio.blast(c)
    g.tally('blasts')
    const big = hot ? 1 : .5
    if (hot) {
      for (let k = 0; k < 18; k++) {
        const v = [r(), r() * .7 + .35, r()]
        const l = Math.hypot(...v)
        const s = 1 + luck.f() * 3.5
        I.flame(at(c, v, .15), v.map(x => x / l * s), .2 + luck.f() * .3, .2 + luck.f() * .35)
      }
      this.lamps.push({ p: at(c, [0, .5, 0], 1), t: 0 })
    }
    I.sparks(c, [0, .5, 0], (g.R.t.low ? 14 : 34) * big | 0, 1.8)
    for (let k = 0; k < (hot ? 3 : 6); k++) {
      I.puff(at(c, [r(), r(), r()], .3), [r() * .5, .8, r() * .5], hot ? [.07, .065, .06] : [.62, .65, .68], 4, 2.4)
    }
    if (hot) {
      for (const v of [[0, -1, 0], q.n.map(x => -x), [q.n[2], 0, -q.n[0]], [-q.n[2], 0, q.n[0]]]) {
        I.soot(I.find(at(c, [0, v[1] ? .2 : 0, 0], 1), v, 1.8), v[1] ? .9 : .7)
      }
    }
    g.parts.burst('dark', d, c, [0, 1, 0], 14, .3)
    g.wicks.snuff(c, 5, 99)
    for (const b of [...g.robots.crew, ...g.robots.weld.list]) {
      const v = b.p.map((x, k) => x - c[k])
      const l = Math.hypot(...v)
      if (l < 4 * big + .5) g.robots.hit(b, v.map(x => x / l), at(b.p, [0, 1, 0], .2), 2)
    }
    g.balls.blast(c, 5 * big)
    const see = (p, up) => {
      const e = [p[0], p[1] + up, p[2]]
      const v = e.map((x, k) => x - c[k])
      const l = Math.hypot(...v) || 1
      return l < 6
        ? (this.w.ray(at(c, v, .3 / l), v.map(x => x / l), l)[0] < l - .5 ? .25 : 1) * (1 - l / 6) ** 1.2 * big
        : 0
    }
    const f = see(P.p, P.h * .7)
    if (f) g.hurt(110 * f, c, 'blast')
    const D = Math.hypot(...c.map((v, k) => v - P.p[k]))
    g.shake = Math.max(g.shake, Math.min(1.6, 9 * big / (D + 2)))
    for (const h of [g.walkers, g.brood, g.weavers]) {
      for (const a of [...(h.list || [])]) {
        if (a.p) {
          const k = see(a.p, .5)
          if (k > .02) h.hurt(a, 190 * k, c)
        }
      }
    }
    for (const h of [g.brood, g.weavers]) h.hear(c, 60)
    g.uproar = 1
    // glass and china round about, windows, and the next bottle
    const F = d.frag
    const L = []
    for (let k = 0; k < F.length; k += 11) {
      if (!d.gone.has(k)) {
        const m = [0, 1, 2].map(a => (F[k + 5 + a] + F[k + 8 + a]) / 2 + d.org[a])
        const l = Math.hypot(...m.map((v, a) => v - c[a]))
        if (l < 3.6 * big) L.push([l, m])
      }
    }
    L.sort((a, b) => a[0] - b[0])
    for (const [l, m] of L.slice(0, 14)) {
      g.parts.hit(c, m.map((v, a) => (v - c[a]) / l), l + .1, .04)
    }
    for (const w of this.w.doors.values()) {
      if (w.kind === 'pane' && Math.hypot(...w.p.map((v, a) => v - c[a] + (a === 1 ? 1.4 : 0))) < 5) {
        for (const h of [0, 1]) {
          if (g.panes.of(w, h)[0] < 2) {
            g.panes.shatter(w, h,
              w.ax === 'x' ? [Math.sign(w.p[0] - c[0]) || 1, 0, 0] : [0, 0, Math.sign(w.p[2] - c[2]) || 1])
          }
        }
      }
    }
    if (hot) {
      d.holds.forEach((b, k) => {
        if (k === i || b.k !== 'gas' || !b.fuel ||
          (this.low(d, k) ?? (chanceOf('full', d.room.seed, k) < .45 ? 0 : 1)) <= 0)
        {
          return
        }
        const m = [0, 1, 2].map(a => (b.a[a] + b.b[a]) / 2 + d.org[a])
        if (Math.hypot(...m.map((v, a) => v - c[a])) < 1.6) {
          after(() => {
            if (this.w.rooms.get(d.id) !== d || g.dead) return
            this.low(d, k, 0)
            this.burst({ d, i: k, o: b, n: q.n })
          }, 140 + luck.f() * 160)
        }
      })
    }
    if (!g.save.felt.blast) {
      g.save.felt.blast = 1
      after(() => {
        if (!g.dead) g.ui.say('Your ears ring. Everything on this deck heard that.', 6)
      }, 900)
    }
  }

  // A fire extinguisher blows itself empty, from a hole or from its own hose: a white cloud nobody sees through,
  // neither he nor what is after him, and flames go out in it
  foam(d, i, p, n, own) {
    const g = this.g
    const A = g.audio
    if (this.low(d, i) === 0) return A.clang(p, 2.6, .5)
    this.low(d, i, 0)
    const l = Math.hypot(...n) || 1
    this.clouds.push({ d, p: [...p], n: n.map(q => q / l), t: 0, c: 0, own, R: 0, at: at(p, n, .8 / l) })
    g.uproar = Math.max(g.uproar || 0, .5)
    A.noise(p, .75, own ? 2.6 : 3.4, 2300, .5, 'bandpass', .7, .02, 900)
    if (!own) A.clang(p, 2.2, .3)
    this.once('foam', 'It goes off like a door in a storm. Everything is white.')
  }

  hides(e, p) {
    return this.clouds.some(q => {
      if (q.R < .5) return false
      const v = p.map((x, i) => x - e[i])
      const L = v.reduce((a, x) => a + x * x, 0) || 1
      const t = Math.max(0, Math.min(1, v.reduce((a, x, i) => a + x * (q.at[i] - e[i]), 0) / L))
      return Math.hypot(...e.map((x, i) => x + v[i] * t - q.at[i])) < q.R * .8
    })
  }

  fog(dt) {
    const g = this.g
    const low = g.R.t.low
    const F = g.impacts.fly
    this.clouds = this.clouds.filter(q => (q.t += dt) < 15 && this.w.rooms.get(q.d.id) === q.d)
    for (const q of this.clouds) {
      const on = q.t < 2.8
      q.R = Math.min(1.9, q.t * .9) * Math.min(1, (15 - q.t) / 5)
      if (on) {
        if (q.own) {
          const P = g.pl.p
          const d = g.pl.dir()
          q.p = [P[0] + d[0] * .45 + .1 * -d[2], P[1] + g.pl.h - .28, P[2] + d[2] * .45 + .1 * d[0]]
          q.n = d
          q.at = q.at.map((v, i) => v + (q.p[i] + d[i] * 1.5 - v) * Math.min(1, dt * 1.5))
        }
        for (const j of this.jets) {
          for (const k of j.holes) {
            if (k.lit && Math.hypot(...k.p.map((v, i) => v - q.at[i])) < 2.6) {
              k.lit = 0
              g.audio.noise(k.p, .4, .8, 1800, .6, 'bandpass', .5, .02, 500)
            }
          }
        }
        g.wicks.snuff(q.at, 1.8, 9)
      }
      if (on && (q.c -= dt) < 0 && F.length < g.impacts.air.max - 8) {
        q.c = low ? .16 : .085
        const s = 1.8 + luck.f() * 2.6
        F.push({ k: 1, p: at(q.p, q.n, .1), u: q.n.map(v => v * s + r() * 1.5), t: 0, T: 7 + luck.f() * 5.5,
          id: luck.f(), s: .09, g: .62 + luck.f() * .4, /* bigger ones are cut off straight where they meet the wall */
          c: [.42, .43, .44], a: low ? .8 : .6 })
      }
    }
  }

  // Something with the ship's current in it: it cracks and spits, and the lights in the room go down with it for a
  // moment
  arc(d, i, p, n) {
    const g = this.g
    const A = g.audio
    const I = g.impacts
    if (!(d.live || d.lampsW.some(l => l.s && l.r >= 4)) || g.save.ship.power < 3) {
      return A.clang(p, 2, .6)
    }
    I.sparks(at(p, n, .03), n, g.R.t.low ? 16 : 34, 1.2)
    I.puff(p, n, [.3, .3, .32], 3, 1)
    const x = { p: at(p, n, .3), t: .2, c: [.55, .75, 1], i: 4 }
    this.lamps.push(x)
    for (let k = 0; k < 7; k++) {
      after(() => {
        A.noise(p, .5, .06, 3000 + luck.f() * 3000, 1.3, 'bandpass', .5, .001)
        A.tone(p, .2, .1, 100, 97, 'sawtooth', .4, .001)
        if (k && k < 6) I.sparks(at(p, n, .03), n, 5, .8)
      }, k * 85 + luck.f() * 60)
    }
    if (g.t < (d.dip || 0)) return
    d.dip = g.t + 1.6
    const put = on => {
      if (this.w.rooms.get(d.id) === d && g.save.dark?.[d.id] === undefined) {
        for (const l of g.parts.fittings(d)) {
          if (on || l.l.s > 0) g.parts.glass(d, l, on)
        }
      }
    }
    for (const [ms, on] of [[30, 0], [110, 1], [190, 0], [260, 1], [420, 0], [1150, 1]]) {
      after(() => put(on), ms)
    }
    this.once('arc', 'The light goes down with it, thinks it over, and comes back.')
  }

  gone(d, o) {
    if (o.r) g0(d.mesh.geometry.index, ...o.r)
  }

  load(d) {
    const L = this.g.save.low?.[d.id]
    if (L) {
      for (const i in L) {
        if (L[i] === -1 && d.holds?.[i]) this.gone(d, d.holds[i])
      }
    }
  }

  // jets that burn, and the light of a blast. Lamps are put in every picture, like the muzzle flash
  burn(dt) {
    const g = this.g
    const R = g.R
    const B = 1e5
    const light = (p, c, i, r, brief) => ({ p, c, i, r, brief, k: 99, lo: [-B, -B, -B], hi: [B, B, B] })
    this.lit = []
    this.jets = this.jets.filter(q => this.w.rooms.get(q.d.id) === q.d && q.line.left > 0)
    for (const q of this.jets) {
      const f = Math.min(1, 1.25 * q.line.left / q.line.all) ** .7
      let first = true
      for (const k of q.holes) {
        const n = k.n
        if (!k.lit) {
          if ((k.c -= dt) < 0 && k.h !== g.steam.at) {
            k.c = .07
            g.impacts.puff(at(k.p, n, .08), n, [.5, .52, .54], 1, .8 * f)
          }
          continue
        }
        k.h.thin = .2
        if ((k.c -= dt) < 0) {
          k.c = (R.t.low ? .035 : .018) * Math.min(3, q.holes.length)
          const v = 4.2 * f
          g.impacts.flame(k.p, [n[0] * v + r() * .35, n[1] * v + .5 + r() * .3, n[2] * v + r() * .35],
            .06 + .03 * luck.f(), (.2 + luck.f() * .16) * (.4 + .6 * f))
          if (luck.chance(.12)) {
            g.impacts.puff(at(k.p, n, .9 * f), [0, 1, 0], [.09, .085, .08], 1, .8)
          }
        }
        if (first && (q.s = (q.s || 0) - dt) < 0) {
          q.s = .4
          g.audio.noise(k.p, .3 * f, .8, 420, .5, 'lowpass', .5, .1, 300)
        }
        if (first) {
          this.lit.push(
            light(at(k.p, n, .55 * f), [1, .52, .16],
              (2.6 + Math.sin(R.time * 31) * .4 + Math.sin(R.time * 47) * .3) * f, 9)
          )
        }
        first = false
        const P = g.pl.p
        const v = [P[0] - k.p[0], P[1] + g.pl.h * .7 - k.p[1], P[2] - k.p[2]]
        const a = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]
        if (a > 0 && a < 1.5 * f && Math.hypot(...v.map((x, i) => x - n[i] * a)) < .45 && (q.b = (q.b || 0) - dt) < 0) {
          q.b = .4
          g.hurt(7, k.p, 'blast')
        }
      }
    }
    this.lamps = this.lamps.filter(q => (q.t += dt) < 1.1)
    for (const q of this.lamps) {
      // Blasts and arcs fade in place. Keep the same lamp so Shade can reuse its shadow until the surrounding voxels
      // change.
      const l = q.light ||= light(q.p, q.c || [1, .6, .26], 0, 18, 1)
      // Arms already submitted this lamp for the current frame. Publish the next intensity in light() next frame.
      l.nextIntensity = (q.i || 38) * Math.max(0, 1 - q.t / 1.1) ** 4
      this.lit.push(l)
    }
  }

  light() { // called by arms.js, once the lamps of this picture are known
    if (!this.lit.length) return
    for (const l of this.lit) {
      if (l.brief) l.i = l.nextIntensity
    }
    this.g.R.extra(...this.lit)
    if (!this.jets.length && !this.lamps.length) this.lit = []
  }

  once(k, s) {
    const f = this.g.save.felt
    if (!f['hit_' + k]) {
      f['hit_' + k] = 1
      this.g.ui.say(s, 5)
    }
  }

  near(d, p) {
    let b = null
    let l = 1.15
    for (const u of d.uses) {
      if (u.t === 'bed' || u.t === 'piano' || u.t === 'organ' || u.t === 'radio' || u.t === 'water') {
        const w = u.w || at(u.p, d.org, 1)
        const q = Math.hypot(w[0] - p[0], (w[1] - p[1]) * .8, w[2] - p[2])
        if (q < l) {
          l = q
          b = u
        }
      }
    }
    return b
  }

  // Light things that come down slowly
  shed(kind, d, p, n, c) {
    const h = this.g.parts.h[kind]
    const floor = this.under(p, d)
    for (let i = 0; i < c; i++) {
      if (h.list.length >= h.max) h.list.shift()
      h.list.push({
        d,
        p: p.map(q => q + r() * .05),
        u: [n[0] * (.6 + luck.f()) + r() * .8, (kind === 'feather' ? 1.4 : .3) + luck.f() * 1.5,
          n[2] * (.6 + luck.f()) + r() * .8],
        yaw: r() * 3,
        ph: r() * 3,
        w: r() * 6,
        v: 0,
        id: 0,
        s: .7 + luck.f() * .7,
        t: 90,
        floor: floor + .002,
        slow: kind === 'feather' ? .32 : kind === 'leaf' ? .75 : 1,
        o: luck.f() * 9
      })
    }
  }

  under(p, d) {
    const [t] = this.w.ray([p[0], p[1] + .02, p[2]], [0, -1, 0], 6)
    return t < 5.9 ? p[1] + .02 - t : d.org[1]
  }

  // ---- knocking on a pipe. Once in the whole game, long after, somebody or something knocks back. Never explained
  knock(d, o, p) {
    const s = this.g.save
    const t = this.g.t
    this.knocks = this.knocks.filter(q => t - q < 5)
    this.knocks.push(t)
    if (this.knocks.length < 3 || s.felt.knock || s.hours < 4) return
    s.felt.knock = 1
    this.knocks = []
    s.hints = (s.hints || 0) + 1
    const v = o.b.map((q, i) => q - o.a[i])
    const l = Math.hypot(...v) || 1
    const e = luck.chance(.5) ? -1 : 1
    const q = [...at(p, v, 16 * e / l), 1500]
    ;[3600, 4150, 4700].forEach(ms =>
      after(() => {
        if (!this.g.dead) this.g.audio.clang(q, .8, .45)
      }, ms)
    )
  }

  update(dt) {
    if (this.clouds.length) this.fog(dt)
    if (this.jets.length || this.lamps.length) this.burn(dt)
    const g = this.g
    const P = g.pl.p
    if (!this.runs.length) return
    this.runs = this.runs.filter(q =>
      this.w.rooms.get(q.d.id) === q.d && !q.of?.gone && (q.of?.top ?? q.top) > q.y + .004
    )
    this.tick -= dt
    const now = this.tick < 0
    if (now) this.tick = .02
    for (const q of this.runs) {
      const wet = q.o.k === 'water'
      const head = q.top - q.y
      const sp = wet ? Math.sqrt(19.6 * head) * .75 : .35
      if (q.of) {
        q.top = q.of.top
      } else {
        q.top -= dt * (wet ? .012 + .03 * Math.sqrt(head) : .02)
      }
      if (!q.of && (q.t -= dt) < 0) {
        q.t = 1
        this.low(q.d, q.i, q.top)
      }
      if (!now || Math.hypot(P[0] - q.p[0], P[2] - q.p[2]) > 16) continue
      const h = g.parts.h[wet ? 'drop' : 'grain']
      q.floor ??= this.under(at(q.p, q.n, .12), q.d)
      const fall = Math.sqrt(Math.max(.02, q.p[1] - q.floor) / 4.9)
      g.impacts.run([...q.p], [q.n[0] * sp + r() * .02, .03, q.n[2] * sp + r() * .02], fall,
        wet ? [.62, .72, .76] : [1.05, .8, .42], (wet ? .009 : .008) * (.6 + Math.min(.6, head * 2)), wet ? .62 : .9)
      if (q.c % 2 === 0) {
        for (let i = 0; i < 1; i++) {
          if (h.list.length >= h.max) h.list.shift()
          h.list.push({ d: q.d, p: at(q.p, q.n, i * .012),
            u: [q.n[0] * sp + r() * .05, .05 + r() * .04, q.n[2] * sp + r() * .05], yaw: r() * 3, ph: 0, w: r() * 4,
            v: 0, id: 0, s: wet ? .8 + luck.f() * .8 : .8 + luck.f() * .5,
            t: wet ? .1 + Math.sqrt(Math.max(.02, q.p[1] - q.floor) / 4.9) : 60, floor: q.floor })
        }
      }
      if (++q.c % 14 === 0) {
        g.audio.noise([q.p[0], q.floor, q.p[2]], wet ? .05 : .025, .32, wet ? 1900 : 4200, .7, 'bandpass', .3, .08)
      }
      if (wet && q.c % 12 === 0) {
        const t = Math.sqrt(Math.max(.02, q.p[1] - q.floor) / 4.9)
        const f = [q.p[0] + q.n[0] * sp * t, q.floor, q.p[2] + q.n[2] * sp * t]
        q.pool ??= g.body.drop('puddle', f, .42, q.d, [.95, .97, 1]) || 0
        if (q.pool) {
          q.pool.vol = Math.min(26, (q.pool.vol || 0) + 1.2)
          q.pool.t = Math.min(q.pool.t, 5)
        }
      }
    }
  }
}
