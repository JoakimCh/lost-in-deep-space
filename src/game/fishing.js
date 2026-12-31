// Fishing. Carp were put in the lower decks in year ninety, when it was plain that the water would stay. Rods stand in
// tubs on the first dry deck and by the
// pond in the great garden. Look at open water, cast, wait; the float nods once or twice before it goes under. save.rod
// = 1, save.big = heaviest, in grams
import { Vec3, Quat, Euler } from '../lib/maths.js'
import { Mesh } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('fishing')

const make = f => {
  const g = new Geo(new Dice(5))
  g.solid = false
  g.dirt = 0
  f(g)
  return toGeometry(g.finish())
}

const V3 = Vec3
const NO = { rust: 0, grow: 0 }

const BOTTLE = [ // corked, and all of them written to nobody
  ['If you are reading this then the current goes round. I had a bet about it.', 'no name', 97],
  ['I caught nothing for nine days and I have never slept so well.', 'Old Marek, deck 3', 118],
  ['To the big one by the third pillar. I know. You know. Same time tomorrow.', 'H.', 101],
  ['We let the children name the first forty. After that they were just fish. The one with the torn fin is Admiral.',
    'Hydroponics', 91],
  [
    'There is a light down there some nights. It does not move like a lamp. I have stopped mentioning it and I have not stopped coming.',
    'Water watch',
    152
  ]
]

const OTHER = [ // once each, in turn, when it is not a fish
  ['A boot, left foot. It has been mended four times by somebody who was good at it.'],
  ['A can on the hook, tied on with a bow. You look at the water for a long time.', 'can', 1],
  ['A spoon. You wash it, and then you do not know what to do with it.'],
  ['A wooden duck on wheels. It has been under for a hundred years, and it still smiles.'],
  ['A battery, dry inside its rubber. Somebody lost it, and swore.', 'battery'],
  ['A paper boat. The paper is new.', null, 1],
  ['A bunch of keys. None of the numbers mean anything any more.'],
  ['Your own float, from last time. You had not noticed it was gone.', null, 1]
]

export class Fishing {
  constructor(game) {
    this.g = game
    this.had = new Map() // room: [taken, when], a place goes quiet for half a day
    this.on = null
    this.up = 0
    const R = game.R
    const add = geo => {
      const m = new Mesh(geo, R.mat)
      m.visible = false
      m.frustumCulled = false
      R.scene.add(m)
      return m
    }
    this.rod = add(make(g => {
      g.set(M.TIMBER, [.95, .58, .28], NO).cyl([0, 0, .12], [0, 0, -.7], .0066, .0052, 9).cyl([0, 0, -.7], [0, .012,
        -1.5], .005, .0022, 8)
      g.set(M.TIMBER, [.95, .7, .46], NO).cyl([0, 0, .14], [0, 0, -.14], .0112, .0104, 12)
      g.set(M.STEEL, [2, 1.45, .7], NO).cyl([0, -.03, -.18], [.028, -.03, -.18], .03, .03, 16).cyl([0, -.002, -.2], [0,
        -.03, -.18], .004, .004, 6)
      g.set(M.FABRIC, [.5, .1, .08], NO)
      for (const z of [-.7, -1, -1.25]) {
        g.cyl([0, z < -.7 ? .004 : 0, z], [0, z < -.7 ? .004 : 0, z - .012], .0064, .0064, 8)
      }
    }))
    this.float = add(make(g => {
      g.set(M.CERAMIC, [1.15, .1, .06], { ...NO, ex: 2 }).lathe(0, 0, 0, [[0, -.002], [.024, .002], [.021, .02], [.007,
        .034], [0, .036]], 14)
      g.set(M.CERAMIC, [1.2, 1.15, 1.05], { ...NO, ex: 2 }).lathe(0, -.024, 0, [[0, 0], [.018, .008], [.024, .024]], 14)
        .cyl([0, .03, 0], [0, .075, 0], .0025, .002, 6)
    }))
    this.line = add(make(g => g.set(M.FABRIC, [1.1, 1.1, 1.05], NO).cyl([0, 0, 0], [0, 0, 1], .0011, .0011, 4, false)))
    this.ring = [0, 1, 2].map(() => {
      const m = add(
        make(g =>
          g.set(M.CERAMIC, [.2, .23, .24], { ...NO, ex: 2 }).tube(
            Array.from({ length: 25 }, (_, i) => [Math.cos(i * .2618), 0, Math.sin(i * .2618)]),
            .012,
            4
          )
        )
      )
      m.t = 9
      return m
    })
  }

  water(e, d) { // the open water he is looking at: [x, y, z], or nothing
    if (d[1] > -.12) return null
    const w = this.g.w
    const hit = y => {
      const t = (y - e[1]) / d[1]
      return t > 1 && t < 6.5 ? [e[0] + d[0] * t, y, e[2] + d[2] * t, t] : null
    }
    let p = null
    for (const r of w.collidersNear(this.g.pl.p)) {
      if (r.wet && w.level(r) > .12) {
        const q = hit(r.org[1] + w.level(r))
        if (q && q[0] > r.org[0] + .35 && q[2] > r.org[2] + .35 && q[0] < r.org[0] + r.size[0] - .35 &&
          q[2] < r.org[2] + r.size[2] - .35)
        {
          p = q
        }
      }
      for (const u of r.uses) {
        if (u.t === 'pond') {
          const q = hit(u.w[1])
          if (q && Math.hypot(q[0] - u.w[0], q[2] - u.w[2]) < 2.2) p = q
        }
      }
    }
    return p && w.ray(e, d, p[3])[0] >= p[3] - .05 ? p : null
  }

  target(e, d) {
    const s = this.g.save
    if (this.on) {
      return { label: this.on.st === 'bite' ? 'Now' : 'Pull it in', f: () => this.pull() }
    }
    if (!s.rod || this.g.arms.cur) return null
    const p = this.water(e, d)
    return p ? { label: 'Cast', sub: '', f: () => this.cast(p) } : null
  }

  tub(u) {
    const g = this.g
    const s = g.save
    return { label: s.rod ? 'The tub of rods' : 'Take a rod', f: () => {
      if (s.rod) {
        return g.ui.say(
          ['On the tub, in white paint: BACK BY SUPPER.',
            'You straighten the net. It was not crooked.'][(s.felt.tub = (s.felt.tub || 0) + 1) % 2],
          6
        )
      }
      s.rod = 1
      g.audio.pick()
      g.ui.say(
        'Cane, cork, a brass reel. It weighs nothing.\nCarp were let loose in the lower decks in year ninety, says a card on the tub, “as nobody could think of a reason not to”. Look at open water to cast.',
        11
      )
      g.store()
    } }
  }

  cast(p) {
    const g = this.g
    const A = g.audio
    this.on = { p, from: [...g.pl.p], t: 0, st: 'fly', nib: 0, dip: 0,
      next: (7 + luck.f() * 24) * (1 + this.quiet() * .7), nods: luck.f() * 3 | 0 }
    A.noise(null, .14, .35, 1800, .9, 'bandpass', .15, .1, 4200)
    if (!g.save.felt.cast) {
      g.save.felt.cast = 1
      g.ui.say('Now you wait. It may nod a little first. Pull when it goes under.', 7)
    }
  }

  quiet() {
    const q = this.had.get(this.g.w.cur?.id)
    return q && this.g.save.hours - q[1] < 12 ? q[0] : 0
  }

  ripple(p, s = 1) {
    const m = this.ring.reduce((a, b) => a.t > b.t ? a : b)
    m.t = 0
    m.p = p
    m.s = s
  }

  pull() {
    const g = this.g
    const s = g.save
    const q = this.on
    const A = g.audio
    const say = (t, k = 7) => g.ui.say(t, k)
    if (!q || q.st === 'fly') return
    this.on = null
    this.ripple(q.p, 1.4)
    A.noise(q.p, .22, .4, 900, .8, 'lowpass', .5, .01, 300)
    A.noise(null, .07, .5, 3800, 3, 'bandpass', .1, .02)
    if (q.st !== 'bite') {
      return say(
        q.dip > 0
          ? 'Too soon. It was only tasting.'
          : luck.pick(['Nothing. The worm looks relieved.', 'A bare hook, and a circle that goes on widening.',
            'Not today, says the water.']),
        4
      )
    }
    const n = s.felt.fish = (s.felt.fish || 0) + 1
    const k = s.felt.junk || 0
    s.rest = Math.min(100, s.rest + 2)
    if (n > 2 && luck.chance(.26)) {
      if (luck.chance(.35) && (s.felt.bottle || 0) < BOTTLE.length) {
        const L = BOTTLE[s.felt.bottle = s.felt.bottle || 0]
        s.felt.bottle++
        s.notes.push({ text: L[0], who: L[1], year: L[2] })
        A.pick()
        g.store()
        return say(`A bottle, corked, with a paper in it.\n“${L[0]}”\n${L[1]}, year ${L[2]}`, 12)
      }
      const o = OTHER[k]
      if (o) {
        s.felt.junk = k + 1
        if (o[1]) g.give(o[1])
        if (o[2]) s.hints++
        A.pick()
        g.store()
        return say(o[0], 8)
      }
    }
    this.had.set(g.w.cur?.id, [this.quiet() + 1, s.hours])
    const w = Math.round(280 + Math.pow(luck.f(), 2.4) * 4200)
    const big = w > (s.big || 0)
    if (big) s.big = w
    g.tally('fish')
    g.give('fish', w > 2600 ? 2 : 1)
    A.squelch(q.p, .5)
    for (let i = 0; i < 5; i++) {
      after(() => A.noise(q.p, .1, .05, 700 + luck.f() * 500, 1), 200 + i * 110)
    }
    const kg = w > 999 ? `${(w / 1000).toFixed(1)} kilos` : `${w} grams`
    say(
      n === 1
        ? `A carp, white as a plate, without eyes. ${kg[0].toUpperCase() + kg.slice(1)}. It has never needed them.`
        : big
        ? `${kg[0].toUpperCase() + kg.slice(1)}. The biggest so far.${w > 2600 ? ' Enough for two meals.' : ''}`
        : [`A pale one, ${kg}.`, `${kg[0].toUpperCase() + kg.slice(1)}. It looks past you, politely.`,
          `Another. ${kg[0].toUpperCase() + kg.slice(1)}.`][n % 3],
      6
    )
    g.store()
  }

  update(dt) {
    const g = this.g
    const R = g.R
    const O = R.O
    const c = R.camera
    const A = g.audio
    const q = this.on
    for (const m of this.ring) {
      m.t += dt
      m.visible = m.t < 1.6
      if (m.visible) {
        m.position.set(m.p[0] - O[0], m.p[1] + .004, m.p[2] - O[2])
        const k = .04 + m.t * .42 * m.s
        m.scale.set(k, Math.max(.02, .5 * (1 - m.t / 1.6)), k)
      }
    }
    if (q) {
      const P = g.pl.p
      q.t += dt
      q.dip = Math.max(0, q.dip - dt)
      if (Math.hypot(P[0] - q.from[0], P[2] - q.from[2]) > 1.2 || g.sit || g.arms.cur) {
        this.on = null
        this.ripple(q.p)
      } else if (q.st === 'fly') {
        if (q.t > .55) {
          q.st = 'wait'
          q.t = 0
          this.ripple(q.p)
          A.noise(q.p, .2, .1, 900, 1.2, 'bandpass', .6, .002, 500)
          A.tone(q.p, .12, .12, 420, 900, 'sine', .6, .004)
        }
      } else if (q.st === 'wait' && q.t > q.next) {
        if (q.nods-- > 0) {
          q.dip = .32
          q.next = q.t + .7 + luck.f() * 2.4
          this.ripple(q.p, .5)
          A.tone(q.p, .1, .07, 700, 1100, 'sine', .5, .003)
        } else {
          q.st = 'bite'
          q.t = 0
          this.ripple(q.p, 1.5)
          A.tone(q.p, .3, .16, 260, 620, 'sine', .7, .004)
          A.noise(q.p, .24, .22, 700, 1, 'lowpass', .5, .004, 260)
          navigator.vibrate?.(60)
        }
      } else if (q.st === 'bite' && q.t > 1.9) {
        q.st = 'wait'
        q.t = 0
        q.next = 9 + luck.f() * 20
        q.nods = luck.f() * 3 | 0
        g.ui.say('It let go.', 3)
      }
    }
    const on = this.on
    this.up += ((on ? 1 : 0) - this.up) * Math.min(1, dt * 6)
    this.rod.visible = this.up > .03
    this.float.visible = this.line.visible = !!on
    if (!this.rod.visible) return
    const pull = on?.st === 'bite' ? .1 + .05 * Math.sin(on.t * 31) : on?.dip > 0 ? .035 : 0
    const whip = on?.st === 'fly' ? Math.sin(Math.min(1, on.t / .5) * Math.PI) * .7 : 0
    const tall = c.aspect < 1
    this.rod.position.copy(c.position).add(
      new V3(tall ? .11 : .2, -.24 - (1 - this.up) * .4, -.34).applyQuaternion(c.quaternion)
    )
    this.rod.quaternion.copy(c.quaternion).multiply(
      new Quat().setFromEuler(
        new Euler(.3 + whip - pull - c.rotation.x * .75 + Math.sin(R.time * .9) * .006, tall ? .08 : .13, 0, 'YXZ')
      )
    )
    if (!on) return
    const tip = new V3(0, .012, -1.5).applyQuaternion(this.rod.quaternion).add(this.rod.position)
    const f = on.st === 'fly' ? Math.min(1, on.t / .55) : 1
    const F = this.float
    const sink = on.st === 'bite'
      ? -.07 - .03 * Math.sin(on.t * 23)
      : on.dip > 0
      ? -.022 * Math.sin(on.dip / .32 * Math.PI)
      : Math.sin(R.time * 1.7) * .003
    // a mesh looks along +z
    F.scale.setScalar(1.5)
    F.position.set(on.p[0] - O[0], on.p[1] + sink, on.p[2] - O[2])
    if (f < 1) {
      F.position.lerpVectors(tip, F.position.clone(), f).add(new V3(0, Math.sin(f * Math.PI) * .5, 0))
    }
    F.rotation.set(Math.sin(R.time * 1.1) * .12, 0, Math.cos(R.time * .8) * .12 + (on.st === 'bite' ? .5 : 0))
    const L = this.line
    const to = F.position.clone().add(new V3(0, .07, 0))
    L.position.copy(tip)
    L.lookAt(to)
    L.scale.set(1, 1, tip.distanceTo(to))
  }
}
