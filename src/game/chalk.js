// A stub of chalk that was in his pocket when he woke. Pick a sign in the bag, and the next stretch of bare wall can
// take it. The marks stay.
// save.chalk = [{ r: room, w: where, n: which way the wall faces, s: sign, h: hour }]. After half a day or more, one in
// four has been answered (a: sign), once, unseen.
import { Vec3 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, numberOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const ring = (x, y, r, n = 14, a0 = 0, a1 = 6.4) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n
    return [x + Math.cos(a) * r * (1 + .05 * Math.sin(a * 2 + 1)), y + Math.sin(a) * r]
  })

const turn = (L, a) =>
  L.map(P => P.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]))
const ARROW = [[[-.15, 0], [-.03, .008], [.15, -.004]], [[.06, .085], [.155, 0], [.065, -.08]]]

export const SIGNS = { // strokes, about thirty centimetres across. Name as the bag shows it
  left: ['←', 'An arrow, left', turn(ARROW, Math.PI)],
  right: ['→', 'An arrow, right', ARROW],
  on: ['↑', 'An arrow, straight on', turn(ARROW, Math.PI / 2)],
  no: ['✕', 'A cross: nothing here', [[[-.1, .11], [.1, -.1]], [[.1, .1], [-.095, -.11]]]],
  here: ['○', 'A ring: worth coming back to', [ring(0, 0, .12, 20, 1.2, 7.7)]],
  home: ['⌂', 'A house: safe here', [[[-.1, .02], [-.1, -.12], [.1, -.12], [.1, .02]], [[-.14, .0], [0, .13], [.14,
    -.004]], [[-.025, -.12], [-.025, -.04], [.03, -.04], [.03, -.12]]]]
}

const ANSWER = { // what is there afterwards, drawn by somebody whose arm reaches less high
  flower: [ring(0, .05, .018, 8),
    ...[0, 1, 2, 3, 4].map(i => ring(Math.cos(i * 1.257) * .042, .05 + Math.sin(i * 1.257) * .042, .021, 8)), [[0, .0],
    [.006, -.06], [0, -.11]], [[0, -.07], [.035, -.045], [.04, -.03]]],
  tick: [[[-.05, .0], [-.015, -.045], [.07, .06]]],
  smile: [ring(0, 0, .075, 16), [[-.026, .03], [-.026, .012]], [[.026, .03], [.026, .012]],
    ring(0, -.005, .038, 8, 3.5, 5.9)],
  cat: [ring(0, 0, .055, 14), [[-.05, .025], [-.045, .085], [-.012, .053]], [[.05, .025], [.045, .085], [.012, .053]], [
    [-.02, .012],
    [-.019, .002]
  ], [[.02, .012], [.019, .002]], [[-.03, -.012], [-.085, -.004]], [[.03, -.012], [.085, -.004]], [[-.012, -.02], [0,
    -.028], [.012, -.02]]]
}

const SAID = {
  same: ['Under your mark there is another, the same, a hand’s width lower. You drew one.',
    'It has been copied again. The line is steadier than yours.'],
  flower: ['A small flower, next to your mark. You did not draw a flower.'],
  tick: ['Somebody has ticked it. As if you had handed it in.'],
  smile: ['A face. It looks pleased with you.'],
  cat: ['A cat, drawn by someone who has looked at cats.']
}

// chalk skips: every stroke is a few thin ribbons with gaps in them
function draw(strokes, seed, k = 1) {
  const r = new Dice(seed)
  const g = new Geo(r)
  g.solid = false
  g.dirt = 0
  for (const P of strokes) {
    for (let q = 0; q < 4; q++) {
      const o = (q - 1.5) * .0036 * k
      for (let i = 0; i + 1 < P.length; i++) {
        const [a, b] = [P[i], P[i + 1]]
        const dx = b[0] - a[0]
        const dy = b[1] - a[1]
        const l = Math.hypot(dx, dy) || 1
        const nx = -dy / l
        const ny = dx / l
        const n = Math.max(1, Math.round(l * k / .011))
        for (let j = 0; j < n; j++) {
          if (r.chance(q === 0 || q === 3 ? .34 : .1)) continue
          const t0 = j / n
          const t1 = Math.min(1, (j + 1.06) / n)
          const w = .0021 * r.r(.7, 1.3) * k
          const c = r.r(.72, 1.1)
          const W = o + Math.sin(j * .7 + q) * .0006
          const at = (t, e) => [(a[0] + dx * t) * k + nx * (W + e), (a[1] + dy * t) * k + ny * (W + e), 0]
          g.set(M.CERAMIC, [c, c, c * .96], { rust: 0, grow: 0, ex: 2 })
          g.quad(at(t0, -w), at(t1, -w), at(t1, w), at(t0, w), [0, 0, 1])
        }
      }
    }
  }
  return toGeometry(g.finish())
}

export class Chalk {
  constructor(game) {
    this.g = game
    this.list = []
    game.save.chalk ||= []
    this.sign = null
    this.t = 0
  }

  hold(k) {
    this.sign = this.sign === k ? null : k
    this.t = 90
  }

  mesh(d, m, strokes, seed, k, dx, dy) {
    const n = m.n
    const X = [n[2], 0, -n[0]]
    const o = new Mesh(draw(strokes, seed, k), this.g.R.mat)
    const w = [m.w[0] + X[0] * dx + n[0] * .004, m.w[1] + dy, m.w[2] + X[2] * dx + n[2] * .004]
    o.rotation.y = Math.atan2(n[0], n[2])
    this.g.R.scene.add(o)
    return { o, w }
  }

  show(d, m) {
    const p = [this.mesh(d, m, SIGNS[m.s][2], numberOf('chalk', Math.round(m.h * 1e3)), 1, 0, 0)]
    if (m.a) {
      const same = m.a === 'same'
      p.push(
        this.mesh(d, m, same ? SIGNS[m.s][2] : ANSWER[m.a], numberOf('chalk answer', Math.round(m.h * 1e3)),
          same ? .55 : .9, same ? .03 : .2, same ? -.24 : -.16)
      )
    }
    this.list.push({ m, d, p })
    this.place()
  }

  load(d) {
    for (const m of this.g.save.chalk) {
      if (m.r === d.id) {
        const s = this.g.save
        if (m.a === undefined && s.hours - m.h > 12) {
          const r = diceFor('chalk reply', Math.round(m.h * 1e3))
          m.a = r.chance(.25) ? r.pick(['same', 'same', 'flower', 'tick', 'smile', 'cat']) : null
        }
        this.show(d, m)
      }
    }
  }

  drop(e) {
    for (const q of e.p) {
      this.g.R.scene.remove(q.o)
      q.o.geometry.dispose()
    }
  }

  unload(d) {
    this.list = this.list.filter(e => e.d !== d || this.drop(e))
  }

  place() {
    const O = this.g.R.O
    for (const e of this.list) {
      for (const q of e.p) { q.o.position.set(q.w[0] - O[0], q.w[1] - O[1], q.w[2] - O[2]) }
    }
  }

  update(dt) {
    this.place()
    if (this.sign && (this.t -= dt) < 0) this.sign = null
  }

  see(see) {
    for (const e of this.list) {
      const [a, b] = e.p
      see(a.w, 1.9, .2, () => ({ label: 'Your chalk mark', sub: 'Wipe it off', f: () => this.wipe(e) }))
      if (b) {
        see(b.w, 1.9, .16, () => ({ label: 'A chalk mark', sub: 'Not yours', f: () => {
          const L = SAID[e.m.a]
          const s = this.g.save
          if (!e.m.b) {
            e.m.b = 1
            s.hints++
          }
          const n = s.felt.chalk = (s.felt.chalk || 0) + 1
          this.g.ui.say(L[(n - 1) % L.length], 8)
        } }))
      }
    }
  }

  target(wall, d) {
    return this.sign && wall < 1.9 && Math.abs(d[1]) < .75
      ? { label: 'Draw on the wall', sub: SIGNS[this.sign][1], f: () => this.put() }
      : null
  }

  put() {
    const g = this.g
    const P = g.pl.p
    const d = g.pl.dir()
    const O = g.R.O
    const e = [P[0], P[1] + g.pl.h, P[2]]
    const [near] = g.w.ray(e, d, 3)
    const ray = new Ray(new Vec3(e[0] - O[0], e[1] - O[1], e[2] - O[2]), new Vec3(...d), 2.4)
    let hit = null
    let at = null
    for (const r of g.w.rooms.values()) {
      if (g.w.visible.has(r.id) || r.id === g.w.cur?.id) {
        r.mesh.updateMatrixWorld()
        const h = ray.hit(r.mesh)
        if (h && (!hit || h.distance < hit.distance)) {
          hit = h
          at = r
        }
      }
    }
    const n = hit?.normal
    if (!hit || Math.abs(n.y) > .35 || hit.distance > near + .45) {
      return g.ui.say('It needs a bare piece of wall.', 4)
    }
    const l = Math.hypot(n.x, n.z)
    const s = Math.sign(-(n.x * d[0] + n.z * d[2])) || 1
    const m = { r: at.id, w: [hit.point.x + O[0], hit.point.y + O[1], hit.point.z + O[2]].map(v => +v.toFixed(3)),
      n: [+(n.x / l * s).toFixed(3), 0, +(n.z / l * s).toFixed(3)], s: this.sign, h: g.save.hours }
    g.save.chalk.push(m)
    if (g.save.chalk.length > 400) g.save.chalk.shift()
    this.show(at, m)
    this.t = 90
    for (let i = 0; i < SIGNS[m.s][2].length; i++) {
      after(() => g.audio.noise(m.w, .12, .22, 2600, 1.4, 'bandpass', .3, .03, 1900), i * 260)
    }
    g.map.save.map[at.id]?.push(['chalk', +m.w[0].toFixed(1), +m.w[2].toFixed(1)])
    if (!g.save.felt.chalked) {
      g.save.felt.chalked = 1
      g.ui.say('The stub fits your fingers as if it had been worn down there.', 7)
    }
  }

  wipe(e) {
    const g = this.g
    this.drop(e)
    this.list = this.list.filter(q => q !== e)
    g.save.chalk = g.save.chalk.filter(q => q !== e.m)
    const L = g.map.save.map[e.d.id]
    const x = +e.m.w[0].toFixed(1)
    const z = +e.m.w[2].toFixed(1)
    const i = L ? L.findIndex(q => q[0] === 'chalk' && q[1] === x && q[2] === z) : -1
    if (i >= 0) L.splice(i, 1)
    g.audio.noise(e.m.w, .1, .3, 700, .8, 'bandpass', .3, .06)
  }
}
