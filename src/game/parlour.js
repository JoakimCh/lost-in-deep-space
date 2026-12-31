// What can be played in the lounges: a piano, four bars further each time, and billiards on a table that keeps its
// balls where they came to rest.
// save.tune: how far he has got. save.tables[room] = [when, ...where each ball lies, or 0 when it is down]; the white
// comes first.
import { Mesh } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('parlour')
const NO = { rust: 0, grow: 0 }

const make = f => {
  const g = new Geo(new Dice(5))
  g.solid = false
  g.dirt = 0
  f(g)
  return toGeometry(g.finish())
}

const TUNE = [[57, 0], [64, .5], [69, 1], [72, 1.5], [71, 2.4], [67, 2.9], [64, 3.4], [53, 4.4], [60, 4.9], [65, 5.4], [
  69,
  5.9
], [67, 6.8], [64, 7.3], [60, 7.8], [55, 8.8], [62, 9.3], [67, 9.8], [71, 10.3], [69, 11.6], [45, 11.6]]

const PLAYED = ['You did not know that your hands knew this.', 'It goes on. You had not thought there was more of it.',
  '', 'That is where it stops. Or where you do.']
const COLOR = [[1.1, 1.05, .9], [.05, .05, .05], [.95, .12, .08], [1.1, .75, .1], [.12, .22, .7], [.85, .35, .08], [.1,
  .4, .2]]
const R = .029
const X = 1.146
const Z = .596
const POCKETS = [[-1.2, -.65, .085], [0, -.65, .062], [1.2, -.65, .085], [-1.2, .65, .085], [0, .65, .062], [1.2, .65,
  .085]]
const TRIANGLE = [[-.6, 0], [.5, 0], [.552, -.031], [.552, .031], [.604, -.062], [.604, 0], [.604, .062]]

export class Parlour {
  constructor(game) {
    this.g = game
    this.on = new Map()
    this.aim = null
    this.geos = null
    this.cue = null
  }

  // ---- the piano
  bars(p, n, v = 1) { // n: which four bars. A little out of tune, each key in its own way
    const A = this.g.audio
    const from = n % 4 * 5
    TUNE.slice(from, from + 5).forEach(([k, t], i, a) => {
      const f = 440 * 2 ** ((k - 69 + ((k * 7) % 5 - 2) * .035) / 12)
      for (const [m, q] of [[1, .2], [2, .07], [3.01, .03]]) {
        A.tone(p, q * v, 2.6 / m, f * m, f * m * .998, m > 1 ? 'sine' : 'triangle', v > 1 ? 1.5 : .7, .004, t - a[0][1])
      }
    })
  }

  play(p) {
    const g = this.g
    const s = g.save
    const n = s.tune || 0
    this.bars(p, n)
    s.tune = n + 1
    s.tuneAt = s.hours
    s.rest = Math.min(100, s.rest + 1.5)
    if (PLAYED[n]) g.ui.say(PLAYED[n], 7)
  }

  echo(p) { // somewhere far off, the bars that come next
    const s = this.g.save
    if (!s.tune || s.hours - s.tuneAt < 5 || s.echo === s.tune) return false
    s.echo = s.tune
    this.bars(p, s.tune, 2.4)
    after(() => this.g.ui.say('A piano, a long way off. It is the next four bars.', 7), 2600)
    return true
  }

  // ---- billiards
  load(d) {
    const luck = luckOf('billiards', d.room.seed)
    const u = d.uses.find(u => u.t === 'billiards')
    if (!u) return
    this.geos ||= COLOR.map(c => make(g => g.set(M.CERAMIC, c, { ...NO, ex: 2 }).blob(0, 0, 0, R, R, R, 14, 0)))
    this.cue ||= this.stick()
    const s = this.g.save.tables?.[d.id]
    const r = diceFor('billiards', d.room.seed)
    const t = { d, u, b: [], n: 0, still: true, odd: false }
    // somebody had a turn
    if (s) {
      t.b = s.slice(1).map(q => q ? { x: q[0], z: q[1], vx: 0, vz: 0 } : { down: 1 })
      if (this.g.save.hours - s[0] > 9 && luck.chance(.4)) {
        const c = t.b.findIndex((q, i) => i && !q.down)
        const w = t.b[0]
        if (c > 0) {
          t.b[c] = { down: 1 }
          w.x = r.r(-X, X) * .8
          w.z = r.r(-Z, Z) * .8
          t.odd = true
        }
      }
    } else {
      for (let i = 0; i < 7; i++) {
        let q
        let k = 0
        do q = { x: r.r(-X, X) * .9, z: r.r(-Z, Z) * .85, vx: 0, vz: 0 }
        while (t.b.some(o => Math.hypot(o.x - q.x, o.z - q.z) < .09) && k++ < 20)
        t.b.push(i && r.chance(.25) ? { down: 1 } : q)
      }
    }
    t.m = t.b.map((_, i) => {
      const m = new Mesh(this.geos[i], this.g.R.mat)
      this.g.R.scene.add(m)
      return m
    })
    this.on.set(d.id, t)
    this.place(t)
  }

  unload(d) {
    const t = this.on.get(d.id)
    if (!t) return
    for (const m of t.m) this.g.R.scene.remove(m)
    this.on.delete(d.id)
  }

  stick() {
    const m = new Mesh(
      make(g =>
        g.set(M.CERAMIC, [.3, .5, .75], NO).cyl([0, 0, 0], [0, 0, .012], .0055, .0058, 9).set(M.CERAMIC, [1.1, 1.05,
          .9], NO).cyl([0, 0, .012], [0, 0, .035], .0058, .006, 9).set(M.TIMBER, [1.5, 1.05, .65], NO).cyl([0, 0, .035],
            [0, 0, 1], .006, .011, 10).set(M.TIMBER, [.5, .2, .12], NO).cyl([0, 0, 1], [0, 0, 1.42], .0112, .0145, 10)
      ),
      this.g.R.mat
    )
    m.rotation.order = 'YXZ'
    m.visible = false
    this.g.R.scene.add(m)
    return m
  }

  world(t, q) {
    const w = t.u.w
    return t.u.ax === 'x' ? [w[0] + q.x, w[1] + R, w[2] + q.z] : [w[0] - q.z, w[1] + R, w[2] + q.x]
  }

  place(t) {
    const O = this.g.R.O
    t.b.forEach((q, i) => {
      const m = t.m[i]
      if (!(m.visible = !q.down && t.d.mesh.visible)) return
      const w = this.world(t, q)
      m.position.set(w[0] - O[0], w[1] - O[1], w[2] - O[2])
    })
  }

  see(see) {
    this.aim = null
    for (const t of this.on.values()) {
      if (t.still && !this.hit) {
        const w = this.world(t, t.b[0])
        see(w, 2.7, .16, () => {
          const y = this.g.pl.yaw
          const dir = [-Math.sin(y), -Math.cos(y)]
          this.aim = { t, w, dir }
          return { label: 'Strike the white', sub: this.g.pl.crouch ? 'Softly' : 'Crouch for a soft one', f: () => {
            this.hit = { t, w, dir, v: this.g.pl.crouch ? 1.05 : 2.5, k: 0 }
          } }
        })
      }
    }
  }

  target(u) {
    const t = this.on.get(u.room.id)
    if (!t || !t.still || this.hit) return null
    if (t.odd) {
      return { label: 'Billiards', f: () => {
        t.odd = false
        this.g.save.hints++
        this.g.ui.say(
          'One ball fewer than when you left, and the white is lying somewhere else. You go over it twice in your head.',
          9
        )
      } }
    }
    return { label: 'Billiards', sub: 'Look at the white ball',
      f: () => this.g.ui.say(`${t.b.slice(1).filter(q => !q.down).length} still on the table.`, 4) }
  }

  update(dt) {
    const h = this.hit
    const a = h || this.aim
    const O = this.g.R.O
    if (this.cue && (this.cue.visible = !!a)) {
      const back = h
        ? (h.k < .28 ? .05 + h.k * .5 : Math.max(0, .19 - (h.k - .28) * 3.2))
        : .05 + Math.sin(this.g.R.time * 1.8) * .008
      this.cue.position.set(a.w[0] - O[0] - a.dir[0] * (back + R), a.w[1] - O[1] + .004,
        a.w[2] - O[2] - a.dir[1] * (back + R))
      this.cue.rotation.set(-.1, Math.atan2(-a.dir[0], -a.dir[1]), 0)
    }
    if (h && (h.k += dt) > .34) {
      const q = h.t.b[0]
      const [x, z] = h.dir
      if (h.t.u.ax === 'x') {
        q.vx = x * h.v
        q.vz = z * h.v
      } else {
        q.vx = z * h.v
        q.vz = -x * h.v
      }
      h.t.still = false
      h.t.n++
      this.hit = null
      this.tock(h.w, .5)
    }
    for (const t of this.on.values()) {
      if (!t.still) {
        for (let i = 0; i < 6; i++) this.step(t, dt / 6)
        if (t.b.every(q => q.down || !q.vx && !q.vz)) this.rest(t)
      }
      this.place(t)
    }
  }

  shot(e, v, max) { // a bullet in among them: whatever lay near it goes
    for (const t of this.on.values()) {
      let hit = null
      let m = max
      for (const q of t.b) {
        if (!q.down) {
          const w = this.world(t, q).map((x, i) => x - e[i])
          const k = w[0] * v[0] + w[1] * v[1] + w[2] * v[2]
          const l = Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - k * k))
          if (k > 0 && k < m && l < R * 1.25) {
            m = k
            hit = q
          }
        }
      }
      if (!hit) continue
      const f = 4.5 / (Math.hypot(v[0], v[2]) || 1)
      const x = v[0] * f
      const z = v[2] * f
      if (t.u.ax === 'x') {
        hit.vx = x
        hit.vz = z
      } else {
        hit.vx = z
        hit.vz = -x
      }
      t.still = false
      t.n++
      const w = this.world(t, hit)
      this.tock(w, .8)
      return w
    }
    return null
  }

  tock(p, v) {
    this.g.audio.tone(p, Math.min(.5, .7 * v), .06, 2150, 1650, 'triangle', .25, .001)
    this.g.audio.noise(p, Math.min(.2, .3 * v), .02, 3000, 3)
  }

  step(t, dt) {
    const B = t.b
    for (const [i, q] of B.entries()) {
      if (q.down) continue
      const v = Math.hypot(q.vx, q.vz)
      if (!v) continue
      const k = Math.max(0, v - (.17 + v * .32) * dt) / v
      q.vx *= k
      q.vz *= k
      if (v * k < .012) q.vx = q.vz = 0
      q.x += q.vx * dt
      q.z += q.vz * dt
      const p = POCKETS.find(p => Math.hypot(q.x - p[0], q.z - p[1]) < p[2])
      if (p) {
        const w = this.world(t, q)
        this.g.audio.tone(w, .3, .2, 170, 90, 'sine', .3, .004)
        this.g.audio.noise(w, .2, .5, 420, 1, 'lowpass', .3, .05)
        if (i) {
          B[i] = { down: 1 }
          this.g.save.rest = Math.min(100, this.g.save.rest + .5)
        } else {
          q.vx = q.vz = 0
          q.wet = 1
          q.x = -.6
          q.z = 0
          while (B.some((o, j) => j && !o.down && Math.hypot(o.x - q.x, o.z - q.z) < .07)) {
            q.z += .071
          }
        }
        continue
      }
      for (const [c, w, L] of [['x', 'vx', X], ['z', 'vz', Z]]) {
        if (Math.abs(q[c]) > L) {
          q[c] = Math.sign(q[c]) * L
          if (q[w] * q[c] > 0) {
            q[w] *= -.74
            if (Math.abs(q[w]) > .1) {
              this.g.audio.noise(this.world(t, q), Math.min(.25, Math.abs(q[w]) * .2), .06, 260, .9, 'lowpass', .2)
            }
          }
        }
      }
      for (const [j, o] of B.entries()) {
        if (j !== i && !o.down) {
          let dx = o.x - q.x
          let dz = o.z - q.z
          const l = Math.hypot(dx, dz) || 1e-6
          if (l >= R * 2) continue
          dx /= l
          dz /= l
          const e = (R * 2 - l) / 2
          q.x -= dx * e
          q.z -= dz * e
          o.x += dx * e
          o.z += dz * e
          const u = (q.vx - o.vx) * dx + (q.vz - o.vz) * dz
          if (u <= 0) continue
          const m = u * .965
          q.vx -= dx * m
          q.vz -= dz * m
          o.vx += dx * m
          o.vz += dz * m
          if (u > .04) this.tock(this.world(t, q), u * .45)
        }
      }
    }
  }

  rest(t) {
    const s = this.g.save
    const say = this.g.ui
    t.still = true
    const w = t.b[0]
    if (t.b.slice(1).every(q => q.down)) {
      say.say(
        t.n > 1
          ? `The last one, after ${t.n} strokes. Nobody saw it. You set them up again for whoever comes next.`
          : 'The last one. You set them up again for whoever comes next.',
        8
      )
      t.b = TRIANGLE.map(([x, z]) => ({ x, z, vx: 0, vz: 0 }))
      t.n = 0
    } else if (w.wet) {
      say.say('The white goes down too. You fetch it out and put it back where it belongs.', 5)
    }
    w.wet = 0
    ;(s.tables ||= {})[t.d.id] = [s.hours, ...t.b.map(q => q.down ? 0 : [+q.x.toFixed(3), +q.z.toFixed(3)])]
  }
}
