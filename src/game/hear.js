import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('far sounds')
// Useful things can be heard before they are seen. Sound walks through the loaded rooms, door by door, so what reaches
// him comes from the doorway he would
// have to take, fainter with every step of the way and duller through every closed door.
const FAR = 30

// every: seconds between sounds. f(A, p, v): v is what is left of it. All of it stays under the ship's own creaks.
const VOICE = {
  power: { every: 2.1, f: (A, p, v) => {
    A.tone(p, .3 * v, 1.5, 100, 98, 'triangle', .5, .5)
    A.tone(p, .1 * v, 1.4, 200, 197, 'sawtooth', .4, .5)
  } },
  air: { every: 4.6, f: (A, p, v) => {
    A.noise(p, .3 * v, 1.9, 520, .7, 'bandpass', .7, .8, 900)
    after(() => A.noise(p, .22 * v, 1.8, 820, .7, 'bandpass', .7, .5, 380), 2100)
  } },
  pump: { every: 2.7, f: (A, p, v) => {
    A.tone(p, .38 * v, .42, 74, 52, 'sine', .7, .03)
    after(() => {
      A.tone(p, .2 * v, .2, 210, 420, 'sine', .8, .02)
      A.noise(p, .14 * v, .4, 480, 1.4, 'lowpass', .7, .05, 260)
    }, 620)
  } },
  heat: { every: 3.4, f: (A, p, v) => {
    for (let i = 0; i < 3; i++) {
      after(() => A.tone(p, .22 * v, .14, 1500 + i * 210, 1380 + i * 190, 'triangle', .9, .001),
        i * (240 + luck.f() * 420))
    }
    A.noise(p, .1 * v, 1.6, 2600, .6, 'bandpass', .5, .5)
  } },
  tap: { every: 1.9, f: (A, p, v) => {
    const f = 1050 + luck.f() * 240
    A.tone(p, .28 * v, .1, f, f * 1.8, 'sine', 1, .002)
  } },
  sump: { every: 5.2, f: (A, p, v) => {
    A.noise(p, .3 * v, 1.2, 300, 1, 'lowpass', .8, .3, 170)
    for (let i = 0; i < 3; i++) {
      after(() => A.tone(p, .2 * v, .15, 150 + i * 30, 330 + i * 40, 'sine', .8, .02), 500 + i * 210)
    }
  } },
  relay: { every: 5.8, f: (A, p, v) => {
    A.tone(p, .1 * v, .5, 100, 100, 'sawtooth', .3, .01)
    A.noise(p, .2 * v, .05, 3400, 2)
  } },
  terminal: { every: 26, f: (A, p, v) => {
    A.tone(p, .1 * v, .1, 880, 880, 'square', .5, .004)
    A.tone(p, .1 * v, .14, 1175, 1175, 'square', .5, .004, .16)
  } },
  radio: { every: 7.5, f: (A, p, v) => {
    A.noise(p, .2 * v, 1.7, 2300, 1.2, 'bandpass', .3, .3, 1700)
    A.tone(p, .05 * v, .8, 700, 930, 'sine', .3, .2, .4)
  } },
  tram: { every: 11, f: (A, p, v) => {
    A.noise(p, .34 * v, 1.3, 2900, .6, 'bandpass', .7, .03, 900)
    after(() => A.tone(p, .16 * v, .3, 120, 84, 'triangle', .8), 1500)
  } },
  lift: { every: 13, f: (A, p, v) => {
    A.noise(p, .3 * v, .07, 1500, 1.2)
    A.tone(p, .15 * v, 2.6, 58, 61, 'sawtooth', .7, .9)
  } }
}

const kind = u =>
  u.t === 'machine' ? u.kind === 'water' ? 'pump' : u.kind : u.t === 'water' ? 'tap' : VOICE[u.t] ? u.t : null

export class Ears {
  constructor(game) {
    this.g = game
    this.t = 0
    this.due = new Map()
    this.list = []
  }

  // Shortest way from him to every loaded room, through the middle of each opening on the way.
  spread() {
    const { w, pl } = this.g
    const P = pl.p
    const out = []
    if (!w.cur) return out
    const E = new Map()
    const at = new Map([[w.cur.id, { d: 0, v: 1, p: P, via: null }]])
    const open = [w.cur.id]
    const done = new Set()
    for (const o of w.doors.values()) {
      if ((o.kind !== 'pane' || o.out) && o.ra && o.rb && o.ra !== o.rb) {
        for (const [a, b] of [[o.ra, o.rb], [o.rb, o.ra]]) {
          if (!E.has(a.id)) E.set(a.id, [])
          E.get(a.id).push([b.id, o])
        }
      }
    }
    while (open.length) {
      let k = 0
      for (let i = 1; i < open.length; i++) {
        if (at.get(open[i]).d < at.get(open[k]).d) k = i
      }
      const id = open.splice(k, 1)[0]
      const n = at.get(id)
      if (done.has(id)) continue
      done.add(id)
      const R = w.rooms.get(id)
      if (R) {
        for (const u of R.uses) {
          const q = kind(u)
          if (!q) continue
          const d = n.d + Math.hypot(u.w[0] - n.p[0], u.w[1] - n.p[1], u.w[2] - n.p[2])
          if (d < FAR) out.push({ key: id + ':' + u.n, q, d, v: n.v, u, via: n.via })
        }
      }
      for (const [to, o] of E.get(id) || []) {
        if (done.has(to)) continue
        const p = [o.p[0], o.p[1] + 1.2, o.p[2]]
        const d = n.d + Math.hypot(p[0] - n.p[0], p[1] - n.p[1], p[2] - n.p[2])
        const was = at.get(to)
        if (d < FAR && (!was || d < was.d)) {
          at.set(to, { d, v: n.v * (o.leaf && o.t < .4 ? .5 : .92), p, via: n.via || p })
          open.push(to)
        }
      }
    }
    // the nearest of each kind
    this.reach = at
    const best = new Map()
    for (const e of out.sort((a, b) => a.d - b.d)) {
      if (!best.has(e.q)) best.set(e.q, e)
    }
    return [...best.values()].slice(0, 5)
  }

  update(dt, quiet) {
    const g = this.g
    const A = g.audio
    if (!A.on || quiet) return
    this.t += dt
    if (this.t - (this.at ?? -9) > .7) {
      this.at = this.t
      this.list = this.spread()
    }
    for (const e of this.list) {
      const V = VOICE[e.q]
      const due = this.due.get(e.key)
      if (due === undefined || due < this.t - 3) {
        this.due.set(e.key, this.t + luck.f() * V.every)
        continue
      }
      if (due > this.t) continue
      this.due.set(e.key, this.t + V.every * (.88 + luck.f() * .24))
      const P = g.pl.p
      const to = e.via || e.u.w
      const dx = to[0] - P[0]
      const dy = to[1] - P[1]
      const dz = to[2] - P[2]
      const l = Math.hypot(dx, dy, dz) || 1
      const k = e.via ? Math.max(e.d, 1) / l : 1
      const fade = Math.min(1, (FAR - e.d) / 10)
      const sick = e.u.t === 'machine' && g.save.ship[{ pump: 'water' }[e.q] || e.q] < 15 ? .45 : 1
      // one at a time
      V.f(A, [P[0] + dx * k, P[1] + dy * k, P[2] + dz * k, 1], e.v * fade * sick * (e.d < 4 ? .55 : 1))
      break
    }
    if (this.due.size > 200) this.due.clear()
  }
}
