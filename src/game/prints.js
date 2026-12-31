// Wet footprints. Now and then somebody has just come through a corridor that the player has not looked into yet. They
// dry while he follows them.
// Laid only where nobody can see it happen; nothing is said until he looks at them.
import { Mesh } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { doorsOf } from '../ship/layout.js'
import { toGeometry } from '../render/shape.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('footprints')
// ship hours between two trails; seconds from the first look until the last one is gone
const EVERY = 5
const DRY = 110

const TEXT = [
  'Bare feet, smaller than yours. The water has not had time to dry.',
  'The same feet. Whoever it is does not run.',
  'You put your own foot beside one. It is still wet at the edges.',
  'They pass every door without slowing down.',
  'One pair of feet. Beside them, a cat’s.'
]

const STOP = 'They come this far, side by side, and stop. There is no door here.'
// the floor, darker
const WET = { [M.TILE]: [.3, .32, .32], [M.CARPET]: [.06, .045, .032], [M.TIMBER]: [.13, .085, .06] }

function foot(side, t) {
  const g = new Geo(new Dice(4))
  g.solid = false
  g.dirt = 0
  g.set(M.CERAMIC, t, { rust: 0, grow: 0, ex: 2 })
  const s = side
  const y = .002
  g.blob(.004 * s, 0, .062, .03, y, .034, 10, .04).blob(.012 * s, 0, .005, .016, y, .05, 8, .04).blob(0, 0, -.06, .023,
    y, .029, 10, .04)
  for (let i = 0; i < 5; i++) {
    g.blob((-.024 + i * .0125) * s, 0, .112 - i * i * .0018, .0095 - i * .0011, y, .012 - i * .001, 6, 0)
  }
  return toGeometry(g.finish())
}

function paw(t) {
  const g = new Geo(new Dice(4))
  g.solid = false
  g.dirt = 0
  g.set(M.CERAMIC, t, { rust: 0, grow: 0, ex: 2 }).blob(0, 0, 0, .012, .002, .01, 8, .05)
  for (let i = 0; i < 4; i++) {
    g.blob(-.013 + i * .0087, 0, .014 + (i % 3 ? .004 : 0), .0042, .002, .006, 6, 0)
  }
  return toGeometry(g.finish())
}

export class Prints {
  constructor(R, w, save) {
    Object.assign(this, { R, w, save, list: [], id: null, T: 3, seen: 0, age: 0 })
  }

  clear() {
    for (const f of this.list) this.R.scene.remove(f.m)
    this.list = []
    this.id = null
  }

  path(d) { // from one door to another, or to the middle of nowhere
    const r = d.room
    const P = doorsOf(r).filter(o => o.kind !== 'vent').map(o => {
      const a = [o.a, o.b].find(q => q[0] >= r.cx && q[0] < r.cx + r.w && q[2] >= r.cz && q[2] < r.cz + r.d)
      const e = a === o.a ? o.b : o.a
      return a && [(a[0] - r.cx + .5) * 4 + (e[0] - a[0]) * 1.15, (a[2] - r.cz + .5) * 4 + (e[2] - a[2]) * 1.15]
    }).filter(Boolean)
    let best = null
    for (let t = 0; t < 8; t++) {
      const a = luck.pick(P)
      const b = luck.pick(P)
      if (!a || a === b) continue
      const l = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (l > 7 && l < 26) {
        best = [a, b]
        break
      }
    }
    if (!best) return null
    const [a, b] = best
    const X = r.along === 'x'
    const mid = X ? r.d * 2 : r.w * 2
    const o = (luck.f() - .5) * .7
    const k = X ? 0 : 1
    const s = Math.sign(b[k] - a[k]) || 1
    const p = q => X ? [q, mid + o] : [mid + o, q]
    return [a, p(a[k] + s * .9), p(b[k] - s * .9), b]
  }

  lay(d) {
    const W = this.path(d)
    if (!W) return false
    const stop = luck.chance(.3)
    const cat = luck.chance(.25)
    this.id = d.id
    this.stop = stop
    this.cat = cat
    this.age = this.seen = 0
    const t = d.hush === M.TIMBER ? M.CARPET : d.hush
    const G = (this.geos ||= {})[t] ||= [foot(1, WET[t]), foot(-1, WET[t]), paw(WET[t])]
    const L = W.slice(1).map((q, i) => Math.hypot(q[0] - W[i][0], q[1] - W[i][1]))
    const all = L.reduce((a, b) => a + b)
    const end = all * (stop ? .6 : 1)
    const at = t => {
      let i = 0
      while (i < L.length - 1 && t > L[i]) t -= L[i++]
      const a = W[i]
      const b = W[i + 1]
      const f = L[i] ? t / L[i] : 0
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
    }
    const add = (g, x, z, a, o) => {
      const m = new Mesh(G[g], this.R.mat)
      m.rotation.y = a
      this.R.scene.add(m)
      this.list.push({ m, o, w: [d.org[0] + x, d.org[1] + .013, d.org[2] + z] })
    }
    let n = 0
    const put = (t, s, turn = 0) => {
      const p = at(Math.min(t, all))
      const q = at(Math.min(all, t + .25))
      const b = at(Math.max(0, t - .25))
      const a = Math.atan2(q[0] - b[0], q[1] - b[1])
      const e = .075
      add(s > 0 ? 0 : 1, p[0] - Math.cos(a) * e * s, p[1] + Math.sin(a) * e * s, a - s * .1 + turn, t / end)
    }
    for (let t = .1; t < end; t += .56) put(t, n++ % 2 ? 1 : -1)
    if (stop) put(end - .02, n % 2 ? 1 : -1), put(end - .02, n % 2 ? -1 : 1)
    if (cat) {
      for (let t = .2, i = 0; t < end - .5; t += .16, i++) {
        const p = at(t)
        const q = at(Math.min(all, t + .25))
        const a = Math.atan2(q[0] - p[0], q[1] - p[1])
        const e = .34 + (i % 2) * .05
        add(2, p[0] + Math.cos(a) * e, p[1] - Math.sin(a) * e, a, t / end)
      }
    }
    this.save.wetT = this.save.hours
    return true
  }

  update(dt, cur) {
    const w = this.w
    const s = this.save
    if (this.id && !w.rooms.has(this.id)) this.clear()
    if (this.id) {
      this.age += dt
      const vis = w.visible.has(this.id)
      const here = cur?.id === this.id
      if (here) this.seen += dt
      if (this.seen > DRY || this.age > 900 && !vis) return this.clear()
      const O = this.R.O
      for (const f of this.list) {
        const left = 1 - Math.max(0, this.seen / DRY * 1.5 - f.o * .5)
        f.m.visible = vis && left > .05
        const k = Math.sqrt(Math.max(.01, Math.min(1, left * 1.6)))
        f.m.scale.set(k, 1, k)
        f.m.position.set(f.w[0] - O[0], f.w[1], f.w[2] - O[2])
      }
      return
    }
    if ((this.T -= dt) > 0) return
    this.T = 4
    if (s.asleep || s.seen < 14 || s.hours - (s.wetT ?? 0) < EVERY || luck.f() > .3) return
    const L = [...w.rooms.values()].filter(d =>
      d.room.type === 'corridor' && d.hush && !d.wet && d.id !== cur?.id && !w.visible.has(d.id) &&
      ['kept', 'worn'].includes(d.cond) && !d.nest
    )
    if (L.length) this.lay(luck.pick(L))
  }

  look() { // what he says when he looks closely
    const s = this.save
    const n = s.felt.prints = (s.felt.prints || 0) + 1
    s.hints++
    return this.cat ? TEXT[4] : this.stop && n > 1 ? STOP : TEXT[(n - 1) % 4]
  }
}
