import { numberOf } from '../lib/chance.js'

// What the planetariums show. Three skies: the one over the harbour they left, the way there, and the one they are
// going to, with pictures in it by class four.
// The projector draws them (dome() in render/lib.js); a voice on an old tape talks a little in between. Numbers for the
// stars are real where the sky is the old one.
// y: the north pole
const rad = Math.PI / 180
const V = (ra,
  de) => [Math.cos(de * rad) * Math.cos(ra * rad), Math.sin(de * rad), -Math.cos(de * rad) * Math.sin(ra * rad)]

const OLD = [[165.9, 61.8, .9], [165.5, 56.4, .8], [178.5, 53.7, .8], [183.9, 57, .6], [193.5, 56, 1], [201, 54.9, .9],
  [206.9, 49.3, .95], [37.9, 89.3, .8], [2.3, 59.1, .8], [10.1, 56.5, .8], [14.2, 60.7, .8], [21.5, 60.2, .7], [28.6,
  63.7, .6], [310.4, 45.3, 1.1], [305.6, 40.3, .8], [292.7, 28, .7], [311.6, 34, .7], [296.2, 45.1, .6], [279.2, 38.8,
  1.6], [88.8, 7.4, 1.4, 1], [81.3, 6.3, 1], [83, -.3, .8], [84.1, -1.2, .9], [85.2, -1.9, .8], [86.9, -9.7, .8], [78.6,
  -8.2, 1.5], [213.9, 19.2, 1.5, 1], [297.7, 8.9, 1.2], [68.9, 16.5, 1.2, 1], [79.2, 46, 1.3]]

const OLDL = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [8, 9], [9, 10], [10, 11], [11, 12], [13, 14], [
  14,
  15
], [16, 14], [14, 17], [19, 20], [20, 21], [21, 22], [22, 23], [23, 19], [23, 24], [24, 25], [25, 21]]

// pictures drawn on the sky: middle (turn, height), points across and up, lines
const KIDS = [[[150, 38], [[-.16, -.1], [.16, -.1], [.21, .06], [.1, .17], [-.1, .17], [-.21, .06], [.36, .15], [0,
  .3]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6], [4, 7], [7, 3]]], [[262, 40], [[-.27, 0], [-.2, .11], [
  -.06,
  .16
], [.1, .15], [.2, .08], [.23, .17], [.28, .08], [.33, .16], [.35, .02], [.24, -.07], [-.12, -.1]], [[0, 1], [1, 2], [2,
  3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0]]], [[28, 44], [[-.34, -.05], [.34, -.01], [-.34,
  .07], [.34, .1], [-.17, -.04], [-.17, .075], [0, -.03], [0, .085], [.17, -.02], [.17, .09]], [[0, 1], [2, 3], [4, 5],
  [6, 7], [8, 9]]]]

const place = ([az, al], x, y) => {
  const a = az * rad
  const h = al * rad
  const d = [Math.cos(h) * Math.cos(a), Math.sin(h), Math.cos(h) * Math.sin(a)]
  const e = [-Math.sin(a), 0, Math.cos(a)]
  const u = [-Math.sin(h) * Math.cos(a), Math.cos(h), -Math.sin(h) * Math.sin(a)]
  const q = d.map((v, i) => v + e[i] * x + u[i] * y)
  const l = Math.hypot(...q)
  return q.map(v => v / l)
}

const WAY = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12
  return place([200, 47], -.95 + 1.9 * t, -.3 + .5 * t + .13 * Math.sin(t * 6.3 + .5) * (1 - t * .6))
})

const SKIES = [
  {
    name: 'The sky we left',
    T: 82,
    spin: .0075,
    say: [[.5, 'The lights go down. A click, a hum, and then all of it at once.'], [9,
      '“This is the sky over the harbour, on the last clear night before we went,” says a voice on a tape. “I stayed up to draw it.”'],
      [24,
        '“Those seven are the Plough. Follow the two at the end and you find north.\nYou are not going to need north. Learn it anyway.”'],
      [41,
        '“The crooked five are a queen on a chair. The long cross is a swan.\nThe one with the belt comes up late, and stays in the window all winter.”'],
      [59, '“Everybody’s grandmother found her way home by these.\nNow we are going to have a closer look at them.”']]
  },
  {
    name: 'The way',
    T: 76,
    spin: .002,
    say: [[.5, 'The stars come on again, and they are in the wrong places.'], [8,
      '“The yellow one, low down. That is home. It is not very bright, is it? That is all right.”'], [22,
      '“The line is us. One mark for every fifty years.”'], [38,
      '“Nobody in this room is going to see both ends of it. The man who drew it knew that too. He drew it very carefully.”'],
      [57, '“Look how even it is in the middle. Those are the good years. You are the good years.”']]
  },
  {
    name: 'The sky we are going to',
    T: 80,
    spin: .005,
    say: [[.5, 'Two moons come up, one after the other.'], [9,
      '“Nobody has stood here yet. This was worked out with a pencil.”'], [22,
      '“It had no pictures in it, so class four were asked to make some.”'], [37,
      '“That one is the Kettle. That is the Cat, asleep.\nThe long one is the Ladder, and nobody is allowed to say it looks like a fish.”'],
      [59, '“When you get there, please check.”']]
  }
]

const END = ['The light comes back a little at a time, so that nobody has to be seen crying.',
  'The dome is only a dome again. You look at it a while longer.',
  'The machine clicks twice and rests. Somebody has written on the desk: AGAIN!']

export class Sky {
  constructor(game) {
    this.g = game
    this.on = new Map()
    game.w.listeners.push((e, d) => {
      const u = d.uses?.find(u => u.t === 'dome')
      if (!u) return
      if (e === 'load') {
        const h = numberOf('sky', d.room.seed)
        const was = game.save.skies?.[d.id] || 0
        this.on.set(d.id, { d, u, i: (h + was) % 3, t: -1, house: 1, a: 0, loop: u.on && !was && h % 100 < 45, n: 0,
          L: d.lampsW.map(l => [l, l.c]) })
      } else if (e === 'unload') this.on.delete(d.id)
    })
  }

  target(u) {
    const t = this.on.get(u.room.id)
    const g = this.g
    const s = g.save
    if (!t) return null
    const stop = () => {
      t.t = -1
      t.loop = false
      g.audio.clunk(u.w)
    }
    if (t.t >= 0) {
      return { label: 'Bring up the lights', sub: SKIES[t.i].name, f: () => {
        stop()
        t.i = (t.i + 1) % 3
        g.ui.say('The stars go out from the edges in.', 5)
      } }
    }
    return { label: 'Start the star machine', sub: SKIES[t.i].name, f: () => {
      g.audio.clunk(u.w)
      if (!u.on && !g.w.powered(u.room.id) || s.ship.power < 5) {
        return g.ui.say('The buttons stay dark. There is no power for the stars.', 6)
      }
      t.t = 0
      t.n = 0
      t.loop = false
    } }
  }

  update(dt) {
    let m = null
    for (const t of this.on.values()) {
      const near = this.g.w.cur?.id === t.d.id
      const S = SKIES[t.i]
      if (t.loop && t.t < 0 && t.d.mesh.visible) {
        t.t = S.T * .3
        t.n = 99
      }
      if (t.t >= 0) {
        t.t += dt
        if (near) this.sound(t, dt)
        if (near && t.n < S.say.length && t.t > S.say[t.n][0]) this.g.ui.say(S.say[t.n++][1], 9)
        if (t.t > S.T) {
          const s = this.g.save
          if (t.loop) {
            t.t = 0
            t.i = (t.i + 1) % 3
          } else {
            t.t = -1
            if (near) {
              ;(s.skies ||= {})[t.d.id] = (s.skies[t.d.id] || 0) + 1
              s.felt.dome = (s.felt.dome || 0) | 1 << t.i
              s.rest = Math.min(100, s.rest + 10)
              this.g.ui.say(END[(s.skies[t.d.id] - 1) % 3], 8)
            }
            t.i = (t.i + 1) % 3
          }
        }
      }
      const run = t.t >= 0 ? 1 : 0
      const k = Math.min(1, dt * (run ? .45 : .6))
      t.a += (run - t.a) * k
      t.house += ((run ? .02 : 1) - t.house) * k
      for (const [l, c] of t.L) {
        l.c = c.map((v, i) => v * t.house + [.05, .07, .13][i] * t.a * 1.6)
      }
      if (t.d.mesh.visible && (!m || near)) m = t
    }
    const g = this.g.R.env
    if (!m) {
      g.dome = null
      return
    }
    if (this.show !== m || this.key !== m.i) {
      this.show = m
      this.key = m.i
      this.data = this.stars(m.i)
    }
    const O = this.g.R.O
    const d = m.d
    const c = d.room
    const S = SKIES[m.i]
    const q = d.dome
    const t = Math.max(0, m.t)
    const L = this.data
    const first = [20, 20, 34][m.i]
    g.dome = { a: [d.org[0] + q.c[0] - O[0], d.org[1] + q.c[1], d.org[2] + q.c[2] - O[2], m.a],
      b: [m.i, t / S.T, Math.max(0, (t - first) / (m.i === 1 ? 2.2 : .9)), t * S.spin],
      c: [L.n, L.m, m.house * (m.u.on ? 1 : .25), this.g.R.env.power], d: [q.R, q.V, t, 0], data: L.f }
  }

  stars(i) { // points, then lines, four numbers each, ready for the graphics chip
    const P = []
    const L = []
    if (i === 0) {
      for (const [ra, de, b, w] of OLD) P.push([...V(ra + 150, de), b * (w ? -1 : 1)])
      for (const [a, b] of OLDL) L.push([P[a], P[b]])
    } else if (i === 1) {
      P.push([...WAY[0], 1.5], [...WAY[12], -1.2])
      for (let k = 0; k < 12; k++) L.push([WAY[k], WAY[k + 1]])
    } else {
      for (const [c, pts, ls] of KIDS) {
        const o = P.length
        for (const [x, y] of pts) P.push([...place(c, x, y), .75])
        for (const [a, b] of ls) L.push([P[o + a], P[o + b]])
      }
    }
    const f = new Float32Array(120 * 4)
    P.slice(0, 40).forEach((p, k) => f.set(p, k * 4))
    L.slice(0, 38).forEach(([a, b], k) => {
      f.set([...a.slice(0, 3), 0], (40 + k * 2) * 4)
      f.set([...b.slice(0, 3), 0], (41 + k * 2) * 4)
    })
    return { n: Math.min(40, P.length), m: Math.min(38, L.length), f }
  }

  sound(t, dt) { // a motor in the plinth, and one long chord changing under the voice
    const A = this.g.audio
    const w = t.u.w
    if ((t.hm = (t.hm || 0) - dt) < 0) {
      t.hm = 3.6
      A.tone(w, .05, 4, 50, 50, 'triangle', .3, .8)
      A.noise(w, .012, 4, 900, 1, 'bandpass', .3, .8)
    }
    if ((t.pd = (t.pd || 1) - dt) < 0) {
      t.pd = 7.5
      const n = t.ch = (t.ch || 0) + 1
      const r = [41, 46, 38, 43, 36, 41, 39, 34][n % 8] + [0, 2, 5][t.i]
      for (const [k, v] of [[0, .07], [7, .05], [16, .032], [19, .026], [26, .016]]) {
        const f = 440 * 2 ** ((r + k - 69) / 12)
        A.tone(null, v, 10, f, f * 1.002, 'sine', 1.2, 3.2)
        A.tone(null, v * .35, 9, f * 2.003, f * 2, 'triangle', 1.2, 3.8, .3)
      }
      if (n % 2) {
        A.tone(null, .02, 5, 440 * 2 ** ((r + 38 - 69) / 12), 440 * 2 ** ((r + 38 - 69) / 12), 'sine', 1.6, .02, 2.4)
      }
    }
  }
}
