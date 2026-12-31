// What a body does besides being hungry: it needs to go, it gets drunk, it gets ill, it falls asleep where it stands.
// Always from something he did, always with a warning first.
// save.pee, save.poo 0-100. save.soil: 1 wet, 2 worse, since save.soilAt. save.ill {k, v 0-100, mild, cure}. save.drunk
// 0-100. Messes go away by themselves and are never saved.
import { Mesh } from '../lib/things.js'
import { M } from '../ship/geo.js'
import { coldRoom } from '../ship/plan.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('body')
const { CERAMIC, TIMBER } = M
const TAU = Math.PI * 2
const O0 = { rust: 0, grow: 0 }
const pick = a => luck.pick(a)
const clamp = v => Math.max(0, Math.min(100, v))
// seconds: how long he can hold it, how long a mess lies there, how long he stays on his feet with no rest left
const HOLD = 100
const STAY = 480
const FASTEN = 45

const TURD = ['That’s a nice big turd.', 'I made that!', 'I thought it was bigger.', 'It has a certain presence.',
  'Two hundred years of engineering, and then this.', 'Still warm. You check so that nobody else has to.',
  'You feel lighter. The deck feels heavier.', 'If somebody else is aboard, they will know about you now.',
  'Not your best. Not your worst.', 'You look around to see if anybody saw. You are almost disappointed.']

const STUCK = ['You put a stick in it. It stands. You step back and look at it the way people look at flags.',
  'You put a stick in it. You claim this deck.', 'You put a stick in it. Nobody can say you left no mark.']
const PLANTED = ['It is still standing.', 'A small monument. No inscription.', 'The stick was a good idea.']
const PUDDLE = ['You did that.', 'It has found the lowest part of the floor. Water always does.',
  'It could be a leak. It is not a leak.']
const SICK = ['There was more in you than you ate.', 'You recognise some of it.']
const RISK = { rat: .3, fish: .16, can: .05, algae: .06, toilet: .16 }
const RATE = { gut: 3.6, dirty: 3.6, amoeba: 4.2, venom: 11 }

const FEEL = {
  gut: ['Your stomach turns over, slowly, like something in deep water.', 'You are sweating, and you are cold.'],
  dirty: ['You have a fever. It smells of what you are wearing.', 'Your skin itches where the cloth is stiff.'],
  amoeba: ['There is a headache behind your left eye. It feels as if it is looking for something.',
    'You forget the word for door. Then it comes back.', 'You smell oranges. There are no oranges.'],
  venom: ['The bite has gone dark round the edges.', 'You can feel your heart in your fingers.',
    'Your hand shakes. You tell it to stop, and it does not.']
}

const NAME = { gut: 'Food poisoning', dirty: 'An infection', amoeba: 'A fever, and a headache that moves',
  venom: 'Spider venom' }

export class Body {
  constructor(game) {
    this.g = game
    this.list = []
    this.hold = 0
    this.T = 0
    this.next = 70
    this.up = 0
  }

  // ---- needing to go
  relieve(k, where) {
    const g = this.g
    const s = g.save
    const A = g.audio
    if (k === 'pee') return g.stream.start(where)
    const n = g.tally(k)
    s.poo = 0
    A.tone(null, .07, .34, 92, 58, 'sawtooth', .03, .06)
    after(() => A.noise(null, .06, .12, 400, .8, 'lowpass', .1, .01), 620)
    if (where) {
      return g.ui.say(
        pick(['You sit there longer than you need to. It is the safest you have felt all day.',
          'There is no paper. There is a manual. There was a manual.', 'You feel like a new man, and a lighter one.']),
        6
      )
    }
    after(() => this.drop('turd'), 500)
    g.ui.say(
      n === 1
        ? 'You look left. You look right. Then you do what has to be done.'
        : pick(['Better.', 'Nobody will ever know. Everybody would understand.',
          'You are the only animal on this deck that feels bad about it.']),
      5
    )
  }

  accident() {
    const g = this.g
    const s = g.save
    const big = s.poo >= 100
    s.soil = Math.max(s.soil || 0, big ? 2 : 1)
    s.soilAt = s.hours
    if (big) {
      s.poo = 0
    } else {
      this.drop('puddle')
    }
    s.pee = 0
    this.hold = 0
    g.tally('accident')
    g.audio.tone(null, .08, .5, 88, 50, 'sawtooth', .03, .1)
    g.ui.say(
      big
        ? 'You shit your pants. Find new clothes, or you’ll get sick.'
        : 'You wet yourself. It is warm for a moment, and then it is not.\nFind dry clothes.',
      8
    )
  }

  // what he can do about it right here
  here() {
    const s = this.g.save
    const p = this.g.pl
    const need = Math.max(s.pee || 0, s.poo || 0)
    if (!(need >= 100 || p.crouch && (need > 60 || s.pee > 45)) || p.swim || p.onLadder || this.g.sit) {
      return null
    }
    const k = (s.poo || 0) >= (s.pee || 0) ? 'poo' : 'pee'
    return { label: k === 'poo' ? 'Poop right here' : 'Pee right here', sub: 'A toilet would be better',
      f: () => this.relieve(k) }
  }

  toilet(q, p) {
    const s = this.g.save
    const k = (s.poo || 0) > 35 && (s.poo || 0) >= (s.pee || 0) ? 'poo' : (s.pee || 0) > 30 ? 'pee' : null
    return k && { label: 'Use the toilet', sub: k === 'poo' ? 'Sit down' : 'Aim with your eyes', f: () => {
      if (k === 'pee') return this.relieve(k, this.g.parts.lid(q, p))
      q.left = 0
      q.used = 1
      this.relieve(k, 1)
      s.pee = 0
    } }
  }

  // ---- on the floor
  drop(kind, on, R, room, tint) { // on: where, if it is not right in front of him
    const g = this.g
    const d = room || g.w.rooms.get(g.w.cur?.id)
    const P = g.pl.p
    const up = on ? .1 : .5
    if (!d || d.wet || g.dead) return
    const c = g.pl.dir()
    const l = Math.hypot(c[0], c[2]) || 1
    const at = on || [P[0] + c[0] / l * .5, P[1], P[2] + c[2] / l * .5]
    const o = [at[0] - d.org[0], at[1] - d.org[1] + up, at[2] - d.org[2]]
    const h = touch(d, o, [0, -1, 0], 1.2)
    if (!h) return
    const y = at[1] + up - h[0]
    const G = start(349 + this.list.length)
    let m
    if (kind === 'turd') {
      this.turd(G)
    } else {
      this.pool(G, d, h, o, tint || (kind === 'sick' ? [1.15, .95, .45] : [1.25, 1.12, .5]),
        kind === 'sick' ? .24 : R || .34)
    }
    if (kind === 'sick') {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4
        const q = .03 + i * .017
        G.set(CERAMIC, i % 3 ? [.5, .34, .12] : [.55, .2, .1], { ...O0, ex: 2 }).blob(Math.cos(a) * q, .006,
          Math.sin(a) * q, .011, .006, .009, 8, .3)
      }
    }
    m = new Mesh(toGeometry(G.finish()), g.R.mat)
    m.rest = [at[0], y, at[2]]
    if (kind === 'turd') m.rotation.y = luck.f() * TAU
    g.R.scene.add(m)
    const q = { kind, m, d, w: [at[0], y, at[2]], t: 0, n: 0, ...on && { vol: 0 } }
    this.list.push(q)
    if (this.list.length > 18) this.away(this.list[0])
    return q
  }

  turd(g) { // three turns and a point
    const n = 46
    const P = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1)
      const a = t * TAU * 2.6
      const r = .052 * (1 - t) ** .75
      return [Math.cos(a) * r, .02 + t * .062, Math.sin(a) * r]
    })
    g.set(CERAMIC, [.125, .062, .026], { ...O0, ex: 2 }).tube(P,
      t => (.0225 - .012 * t) * Math.min(1, (1 - t) * 9 + .12, t * 14 + .35) * (1 + .06 * Math.sin(t * 60)), 12, true)
  }

  // a patch of the very floor it lies on, wet, the way leaks do it (ship/leak.js)
  pool(g, d, h, o, tint, R) {
    const T = d.mesh.geometry
    const I = T.index.array
    const i = h[3]
    const P = T.attributes.position.array
    const U = T.attributes.uv.array
    const C = T.attributes.color.array
    const K = T.attributes.mat.array
    const v = [0, 1, 2].map(k => I[i + k])
    const [a, b, c] = v.map(j => [P[j * 3], P[j * 3 + 2]])
    const [ua, ub, uc] = v.map(j => [U[j * 2], U[j * 2 + 1]])
    const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    const uv = (x, z) => {
      const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / D
      const t = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / D
      return [0, 1].map(k => ua[k] + (ub[k] - ua[k]) * s + (uc[k] - ua[k]) * t)
    }
    const q0 = luck.f() * 6
    const q1 = luck.f() * 6
    g.set(CERAMIC, tint, O0).sheet(28, 5, (u, v) => {
      const t = -u * TAU
      const q = v * R * (1 + .2 * Math.sin(2 * t + q0) + .13 * Math.sin(3 * t + q1))
      return [Math.sin(t) * q, .005, Math.cos(t) * q]
    })
    for (let j = 0; j < g.n; j++) {
      const v1 = g.uv[j * 2 + 1]
      const w = uv(o[0] + g.pos[j * 3], o[2] + g.pos[j * 3 + 2])
      for (let k = 0; k < 3; k++) {
        g.col[j * 4 + k] = Math.min(255, C[v[0] * 4 + k] * (1 + (tint[k] - 1) * Math.min(1, (1 - v1) / .3)))
      }
      g.col[j * 4 + 3] = 255 * Math.max(0, (v1 - .76) / .24)
      g.uv[j * 2] = w[0]
      g.uv[j * 2 + 1] = w[1]
      g.nor[j * 4] = g.nor[j * 4 + 2] = 0
      g.nor[j * 4 + 1] = 127
      for (let k = 0; k < 4; k++) g.mat[j * 4 + k] = K[v[0] * 4 + k]
    }
  }

  away(q) {
    this.g.R.scene.remove(q.m)
    q.m.geometry.dispose()
    if (q.stick) this.g.R.scene.remove(q.stick)
    this.list = this.list.filter(o => o !== q)
  }

  poke(q) {
    const g = start(350)
    g.set(TIMBER, [1.1, .85, .6], O0).tube([[0, .03, 0], [.006, .14, .004], [-.004, .27, .012], [.01, .4, .006]],
      t => .0065 - t * .0018, 7, true).tube([[-.002, .25, .01], [-.035, .31, .02]], .003, 6, true)
    q.stick = new Mesh(this.sg ||= toGeometry(g.finish()), this.g.R.mat)
    q.stick.rest = q.w
    q.stick.rotation.set(.12, luck.f() * 6, .1)
    this.g.R.scene.add(q.stick)
    this.g.audio.noise(q.w, .08, .12, 500, 1, 'lowpass', .1, .02)
    this.g.ui.say(STUCK[(this.g.tally('stick') - 1) % STUCK.length], 6)
  }

  see(see) {
    const g = this.g
    for (const q of this.list) {
      const look = L => () => {
        const n = g.save.felt['at_' + q.kind] = (g.save.felt['at_' + q.kind] || 0) + 1
        q.n++
        g.ui.say(L[(n - 1) % L.length], 5)
      }
      if (q.kind === 'turd') {
        see([q.w[0], q.w[1] + .04, q.w[2]], 2.3, .22, () =>
          q.stick
            ? { label: 'Turd, with stick', f: look(PLANTED) }
            : q.n && (q.n + q.d.room.seed) % 2
            ? { label: 'Put a stick in it', f: () => this.poke(q) }
            : { label: 'Turd', sub: 'Yours', f: look(TURD) })
      } else {
        see(q.w, 2.2, .3,
          () => ({ label: q.kind === 'sick' ? 'Vomit' : 'Puddle', sub: 'Yours',
            f: look(q.kind === 'sick' ? SICK : PUDDLE) }))
      }
    }
  }

  // ---- ill
  catch(k, mild) {
    const s = this.g.save
    if (s.safe || s.ill && (s.ill.k === k || RATE[s.ill.k] >= RATE[k])) return
    s.ill = { k, v: 3, mild: mild ? 1 : 0 }
  }

  // about every second time it passes by itself
  ate(k) {
    if (luck.chance(RISK[k] || 0)) this.catch('gut', luck.chance(.55))
  }
  bitten() {
    if (luck.chance(.5)) this.catch('venom')
  }

  cure(k) { // k: what he took
    const g = this.g
    const s = g.save
    const I = s.ill
    if (k === 'pills') {
      if (!I) {
        return g.ui.say('You are not ill. You swallow them anyway. Now you are a little ill.')
      }
      if (I.k === 'venom') {
        return g.ui.say('They do nothing against venom. A med kit would.', 6)
      }
      I.cure = 1
      return g.ui.say('Antibiotics. Best before a date that means nothing any more.\nGive them a few hours.', 7)
    }
    if (k === 'meds' && I?.k === 'venom') {
      I.cure = 1
      g.ui.say('There is an antivenom in the lid, under a picture of the animal. The picture is too small.', 8)
    }
  }

  puke() {
    const g = this.g
    const s = g.save
    const A = g.audio
    for (const [t, f] of [[0, 500], [260, 340], [900, 460]]) {
      after(() => {
        A.noise(null, .2, .3, f, 1.1, 'bandpass', .1, .04, f * .5)
        A.tone(null, .05, .28, 130, 82, 'sawtooth', .05, .06)
      }, t)
    }
    g.shake = Math.max(g.shake, .5)
    g.pl.pitch = Math.max(-1.1, g.pl.pitch - .5)
    s.food = clamp(s.food - 10)
    s.water = clamp(s.water - 9)
    g.tally('puke')
    after(() => this.drop('sick'), 500)
    g.ui.say(
      pick(['You throw up. It takes its time.', 'Up it comes.',
        'You hold on to the wall, and the wall holds on to you.']),
      5
    )
  }

  drink() {
    const g = this.g
    const s = g.save
    g.booze.bottle()
    s.drunk = clamp((s.drunk || 0) + 34)
    const n = g.tally('booze')
    g.ui.say(
      s.drunk > 90
        ? 'That was one too many. The one before it was, too.'
        : pick(['It tastes of paint and plums. It is warm all the way down.',
          'You raise it to the captain. Whoever it was.',
          n > 2 ? 'You know this label by now.' : 'It burns, and then it is kind.']),
      6
    )
  }

  collapse(why) { // he sleeps where he falls. What is near may find him
    const g = this.g
    const s = g.save
    const w = g.w
    if (g.paused || g.dead) return
    if (g.pl.swim) return g.death.go('drown')
    const cold = w.cur && coldRoom(w.cur)
    const P = g.pl.p
    const near = g.walkers.list.some(a =>
      a.st !== 'dead' && Math.hypot(a.p[0] - P[0], a.p[1] - P[1], a.p[2] - P[2]) < 15
    )
    g.paused = true
    g.fadeTo = 1
    g.audio.thud(null)
    g.tally('faint')
    if (why === 'drunk') s.felt.blotto = 1
    this.up = 0
    g.ui.say(why === 'drunk' ? 'The floor comes up to meet you, like an old friend.' : 'Your legs decide without you.',
      3)
    after(() => {
      g.paused = false
      if (near && !s.safe && luck.chance(.6)) {
        s.health = 0
        g.death.struck('walker')
        return g.death.go('walker')
      }
      s.hours += 3
      s.rest = Math.max(s.rest, 36)
      s.drunk = clamp((s.drunk || 0) - 45)
      s.food = clamp(s.food - 8)
      s.water = clamp(s.water - (why === 'drunk' ? 22 : 10))
      s.warmth = Math.max(cold ? 0 : 12, s.warmth - (cold ? 70 : 28))
      s.health = Math.max(6, s.health - 5)
      g.wt = undefined
      g.store()
      g.fadeTo = 0
      g.ui.say(
        why === 'drunk'
          ? pick(['You wake up on the floor. Your tongue has been replaced with a carpet.',
            'You wake up. The ship is much too loud, and it is not making a sound.'])
          : pick(['You wake up on the floor with the pattern of the deck in your cheek. You are cold through.',
            'You wake up where you fell. A rat is sitting on your chest. It leaves without hurry.',
            'You wake up on the floor. Your boots stand beside you, neatly. You do not remember taking them off.']),
        8
      )
    }, 3200)
  }

  update(dt, bath, chill) {
    const g = this.g
    const s = g.save
    const cur = g.w.cur
    const H = s.hours
    const h = this.H === undefined ? 0 : Math.min(12, Math.max(0, H - this.H))
    this.H = H
    const eat = Math.max(0, s.food - (this.f ?? s.food))
    const wet = Math.max(0, s.water - (this.w ?? s.water))
    this.f = s.food
    this.w = s.water
    const pee = s.pee || 0
    const poo = s.poo || 0
    s.pee = Math.min(100, pee + h * 2 + (wet > 1.5 ? wet * .34 : 0))
    s.poo = Math.min(100, poo + h * .8 + (eat > 1.5 ? eat * .34 : 0))
    if (pee < 78 && s.pee >= 78 && s.pee < 100) {
      g.ui.say('You need to pee. Not now. Soon.', 5)
    }
    if (poo < 80 && s.poo >= 80 && s.poo < 100) {
      g.ui.say(pick(['Your stomach speaks. It is not hunger.', 'You need to poop. There is time. Not a lot.']), 5)
    }
    if (s.pee >= 100 || s.poo >= 100) {
      if (!this.hold) {
        this.hold = HOLD
        g.ui.say(s.poo >= 100 ? 'You need a toilet. Now.' : 'You really have to pee now.', 5)
      }
      this.hold -= dt
      s.hold = Math.max(.6, this.hold / HOLD * 44)
      if (this.hold <= 0) this.accident()
    } else {
      this.hold = 0
      delete s.hold
    }
    if (s.soil) {
      const t = H - s.soilAt
      if (bath > .5 || chill > .6) {
        s.soil = 0
        g.ui.say('The water takes it. You decide not to think about where.', 6)
      } else if (t > (s.soil > 1 ? 9 : 20)) {
        s.soilAt = H
        this.catch('dirty')
      } else if (s.soil > 1 && t > 6 && !s.felt.stink) {
        s.felt.stink = 1
        g.ui.say('You can smell yourself round corners now. This is how people get sick.', 6)
      }
    }
    if (bath && g.R.env.under > .5 && ['green', 'foul'].includes(g.w.rooms.get(cur?.id)?.cond) &&
      H > (s.gulped || -9) + 4)
    {
      s.gulped = H
      g.ui.say('You swallow a mouthful. It is warm, and it is not only water.', 5)
      if (luck.chance(.4)) this.catch('amoeba')
    }
    const I = s.ill
    if (I) {
      I.v += h * (I.cure ? -16 : I.back ? -4 : RATE[I.k])
      if (I.mild && I.v > 42) I.back = 1
      if (I.v <= 0) {
        s.ill = null
        g.tally('well')
        g.ui.say(
          pick(['You are hungry, and nothing hurts. You had forgotten what that is like.',
            'The fever is gone. You left it somewhere on this deck.']),
          6
        )
      } else if (I.v >= 100) {
        s.health = 0
        return g.death.go(I.k)
      } else if (I.v > 78 && !I.last && !I.cure) {
        I.last = 1
        g.ui.say(
          I.k === 'venom'
            ? 'You cannot feel your legs. A med kit, now, or not at all.'
            : 'You are burning. Find medicine now. There may not be a later.',
          8
        )
      }
    }
    if (s.drunk) {
      s.drunk = Math.max(0, s.drunk - h * 13)
      if (s.drunk > 97) {
        this.collapse('drunk')
        s.drunk = Math.min(s.drunk, 90)
      }
    }
    if ((this.next -= dt) < 0) {
      this.next = 75 + luck.f() * 110
      if (I && !I.cure && I.v > 14) {
        if ((I.k === 'gut' || I.v > 60) && luck.chance(.55) && !g.pl.swim) {
          this.puke()
        } else {
          g.ui.say(pick(FEEL[I.k]), 5)
        }
      } else if (s.drunk > 62 && !g.pl.swim) this.puke()
    }
    if (s.rest < 6 && !this.tired) {
      this.tired = 1
      g.ui.say('Your eyes close by themselves. Lie down somewhere, or you will do it where you stand.', 8)
    }
    if (s.rest > 25) this.tired = 0
    if (s.rest <= .4) {
      this.up += dt
      if (this.up > FASTEN) this.collapse('tired')
    } else {
      this.up = 0
    }
    if ((s.drunk || 0) > 12) {
      g.pl.yaw += Math.sin(g.t * .9) * Math.sin(g.t * .37 + 1) * dt * .0042 * s.drunk
    }
  }

  look(cam, dt) { // the picture sways when he does; what is on the floor stays where the ship is
    const g = this.g
    const s = g.save
    const O = g.R.O
    for (const q of [...this.list]) {
      if (!g.paused) q.t += dt
      if (q.t > STAY || g.w.rooms.get(q.d.id) !== q.d) {
        this.away(q)
        continue
      }
      const k = q.vol === undefined
        ? Math.min(1, q.t / 1.3, (STAY - q.t) / 8)
        : Math.min((STAY - q.t) / 8,
          q.z = (q.z || 0) + (Math.min(1, Math.sqrt(q.vol / 26)) - (q.z || 0)) * Math.min(1, dt * 3))
      const v = g.w.visible.has(q.d.id)
      q.m.visible = v
      q.m.position.set(q.w[0] - O[0],
        q.w[1] + (q.kind === 'turd' ? 0 : .001 + (q.i ||= this.i = ((this.i || 0) + 1) % 12) * .0004), q.w[2] - O[2])
      const z = q.kind === 'turd'
        ? Math.min(1, (STAY - q.t) / 8)
        : (q.vol === undefined ? .25 : .13) + (q.vol === undefined ? .75 : .87) * k
      q.m.scale.set(z, q.kind === 'turd' ? z : 1, z)
      if (q.stick) {
        q.stick.visible = v
        q.stick.position.copy(q.m.position)
      }
    }
    if (g.dead) return
    const a = Math.min(1,
      (s.drunk || 0) / 80 + (s.ill && s.ill.v > 40 ? (s.ill.v - 40) / 130 : 0) + this.up / FASTEN * .6)
    this.a = (this.a || 0) + (a - (this.a || 0)) * Math.min(1, dt)
    if (this.a > .02) {
      const t = g.t
      cam.rotation.z += Math.sin(t * .8) * .075 * this.a
      cam.rotation.x += Math.sin(t * .61 + 2) * .03 * this.a
      cam.updateMatrixWorld()
    }
  }

  get state() {
    const s = this.g.save
    const L = []
    if (s.pee > 60) L.push('You need to pee')
    if (s.poo > 60) L.push('You need to poop')
    L.push(...this.g.booze.state)
    if (s.soil) L.push(s.soil > 1 ? 'Your trousers are ruined' : 'Your trousers are wet')
    if (s.drunk > 12) L.push(s.drunk > 60 ? 'Very drunk' : 'Drunk')
    if (s.ill && s.ill.v > 10) {
      L.push(NAME[s.ill.k] + (s.ill.cure ? ', getting better' : s.ill.back ? ', passing' : s.ill.v > 60 ? ', bad' : ''))
    }
    return L
  }
}
