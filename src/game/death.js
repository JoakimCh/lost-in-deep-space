// Dying is for good: the save is gone the moment it happens. The camera leaves him and drifts round the room, and a
// button starts over: the same ship, untouched,
// in another suspension bay. What is remembered from one life to the next (how many, the longest) lies outside the
// save.
import { Mesh } from '../lib/things.js'
import { start } from './insects.js'
import { toGeometry } from '../render/shape.js'
import { man, LIE } from '../ship/man.js'
import { coldRoom, starts } from '../ship/plan.js'
import { saveKey } from './game.js'
import { burn } from './sketch.js'
import { touch } from './crawl.js'
import { closing } from './record.js'
import { Outside } from './outside.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('death')
const key = () => saveKey() + '.lives'
const pick = L => luck.pick(L)

export const lives = () => {
  try {
    return { n: 0, best: 0, ...JSON.parse(localStorage.getItem(key())) }
  } catch {
    return { n: 0, best: 0 }
  }
}

export const keepLives = L => {
  try {
    localStorage.setItem(key(), JSON.stringify(L))
  } catch {}
}

// the very first life begins where it always has
export const nextStart = () => {
  const { last } = lives()
  const L = starts().map((_, i) => i).filter(i => i !== last)
  return last === undefined ? 0 : pick(L)
}

// begun again without dying
export const leaveLife = s => keepLives({ ...lives(), ...closing(s), last: s.start || 0 })
export const hours = t => (Math.floor(t / 360) / 10).toFixed(1) + 'h' // of play, with one decimal

export const END = {
  walker: ['You died. The monster got you! Next time: hide?',
    'You died. It was faster than you. Lockers have doors for a reason.',
    'You died. It heard you long before you saw it. Try crouching.'],
  mother: ['You were mauled to death by the thing that laid the eggs. Try arming yourself next time.',
    'You died. She was only looking after her children.'],
  brood: ['You were bitten to death by something the size of a cat. Try arming yourself next time.',
    'You died in a nest. The eggs were a hint.'],
  weaver: ['You died. The venom from that spider finally got to you.',
    'You died in a web. The sticky floor was the first clue.'],
  hunger: ['You died from hunger. Try eating more.', 'You starved. There were rats, you know.',
    'You died from hunger, surrounded by kitchens.'],
  thirst: ['You died from thirst. Try drinking something now and then.',
    'You died from thirst, on a ship that leaks everywhere.'],
  blast: ['You died. The red bottles are red for a reason.',
    'You were blown to pieces. Next time, stand further away and then shoot it.'],
  drown: ['You drowned. The air was up there.',
    'You drowned. Holding your breath has a time limit. It turns out to be about half a minute.',
    'You drowned, in a spaceship. That takes some doing.'],
  freezer: ['You froze to death in the freezer. Why did you stay that long?',
    'You froze to death. The door was right there.'],
  water: ['You died from hypothermia. Don’t spend that much time in the water without warming up again.',
    'You died from the cold. The water had been waiting for a hundred years. It could have waited a little longer.'],
  cold: ['You died from the cold. Find somewhere warm next time, and stay a while.'],
  air: ['You ran out of air. The plant that makes it was asking for a filter.',
    'You suffocated, very quietly. Look after the air plant next time.'],
  wounds: ['You died from your wounds. Med kits are the white ones.', 'You died. It was a combination of things.']
}

Object.assign(END, {
  gut: ['You died from food poisoning. Raw rat is a gamble.', 'You died from something you ate. It got its revenge.'],
  dirty: ['You died from an infection. Clean trousers save lives.',
    'You died in dirty clothes. Your mother warned you about that.'],
  amoeba: ['You died from a brain eating amoeba.',
    'You died. The green water was warm for a reason, and the reason moved in.'],
  venom: ['The venom from that spider bite finally got to you.',
    'You died from a spider bite. The med kit had the antidote in the lid.']
})

Object.assign(END, {
  booze: ['You drank yourself to death. The bottle did say something about that.',
    'You died from alcohol poisoning. You lay down for a moment.'],
  mix: ['You died from sedatives and alcohol. Together they stop the breathing.',
    'You fell asleep, and forgot to breathe. Never those two together.'],
  fit: ['You died from a seizure. Stopping all at once is dangerous. Less each time is safer.',
    'You died from a seizure. Your body had come to count on the bottle.'],
  dts: [
    'You died from delirium tremens, on the third day without a drink. Sedatives, water and warmth would have carried you through.',
    'You died from stopping too suddenly. Next time, a little less each day.'
  ]
})

Object.assign(END, { wire: ['Death by peeing on wire. Shame, shame on you...'],
  bot: ['You died from peeing on a robot. It only wanted to clean.'] })
END.airlock = ['You died from opening an airlock. That was stupid.', 'You opened the airlock. It worked perfectly.',
  'You died outside. There were suits on the wall. Several.',
  'You died from curiosity, and also from there being no air.']

const SOON = {
  dts: 'Your heart is running away from you. Sedatives or a drink, now. Then water, and lie down.',
  hunger: 'You have stopped feeling hungry. That is not a good sign. Eat something, now.',
  thirst: 'Your heart is racing and your mouth is like paper. Drink something, now.',
  cold: 'You have stopped shivering, and you feel almost warm. Get out of the cold, now.',
  air: 'Your lips are blue. There is hardly any air left in the air.'
}

export class Death {
  constructor(game) {
    this.g = game
    this.hit = null
    this.on = null
    this.said = {}
  }

  struck(who) {
    this.hit = { who, t: this.g.t }
  }

  // what the body is losing by itself, health per ship hour. In a freezer or black water it goes fast once he is cold
  // through
  drain(deep, cur) {
    const s = this.g.save
    const icy = cur && coldRoom(cur) ? 'freezer' : deep > .05 ? 'water' : 'cold'
    const D = this.D = { hunger: s.food < 1 ? 9 : 0, thirst: s.water < 1 ? 14 : 0,
      [icy]: s.warmth < 5 ? icy === 'cold' ? 9 : 60 : 0, air: s.ship.air < 3 ? 6 : 0,
      drown: this.g.dive.choking ? 1900 : 0, dts: this.g.booze.drain }
    const worst = Object.keys(D).reduce((a, b) => D[b] > D[a] ? b : a)
    const k = worst === 'freezer' || worst === 'water' ? 'cold' : worst
    if (D[worst] && worst !== 'drown' && s.health < 40 && !this.said[k]) {
      this.said[k] = 1
      this.g.ui.say(SOON[k], 8)
    }
    if (s.health > 60) this.said = {}
    return D.hunger + D.thirst + D[icy] + D.air + D.drown + D.dts
  }

  cause() {
    const g = this.g
    if (this.hit && g.t - this.hit.t < 12) return this.hit.who
    const D = this.D || {}
    const w = Object.keys(D).reduce((a, b) => D[b] > (D[a] || 0) ? b : a, null)
    return w && D[w] ? w : this.hit ? this.hit.who === 'weaver' ? 'weaver' : 'wounds' : 'wounds'
  }

  go(why = this.cause()) {
    if (this.on) return
    const g = this.g
    const s = g.save
    const L = lives()
    const t = s.played || 0
    const best = L.best
    g.hideouts.out()
    if (g.sit) {
      if (g.sit.back) g.pl.p = [...g.sit.back]
      g.unscope?.()
      g.sit = null
    }
    keepLives({ ...L, ...closing(s), n: L.n + 1, best: Math.max(best, t), last: s.start || 0,
      ways: { ...L.ways, [why]: (L.ways?.[why] || 0) + 1 } })
    burn()
    try {
      localStorage.removeItem(saveKey())
    } catch {}
    this.on = { why, t: 0, a: 0, text: pick(END[why] || END.wounds), time: t, record: t > best && L.n > 0, best,
      n: L.n + 1 }
    g.dead = this
    g.ui.crtClose?.()
    g.ui.nav = null
    g.ui.close()
    g.paused = true
    g.still = false
    s.gun = null
    g.arms.held = false
    g.lampOn = false
    if (g.input) g.input.enabled = false
    g.audio.hold(false)
    document.body.classList.add('dying')
    g.fadeTo = 1
    g.audio.thud(null)
  }

  // ---- after
  settle() { // where he lies: along the longest free line through the spot
    const g = this.g
    const w = g.w
    const P = g.pl.p
    const d = w.rooms.get(w.cur?.id)
    const free = (y, a) => {
      const [t, n] = w.ray([P[0], y, P[2]], [Math.sin(a), 0, Math.cos(a)], 1.3)
      return n ? t : 1.3
    }
    const H = g.R.camera.position.y
    let [t, n] = w.ray([P[0], P[1] + .4, P[2]], [0, -1, 0], 7)
    let y = n ? P[1] + .4 - t : P[1]
    if (d && y < d.org[1] && !d.room.down) y = d.org[1]
    const lv = d?.wet ? w.level(d) : 0
    const pool = d?.pool && P[1] < d.org[1] + d.pool.y - .3 ? d.pool.y : 0
    this.wet = lv > .45 || pool
    if (this.wet) y = d.org[1] + (lv || pool) - .1
    let best = 0
    let yaw = 0
    for (let i = 0; i < 16; i++) {
      const a = i * .3927
      const q = Math.min(free(y + .25, a), .95) + Math.min(free(y + .25, a + Math.PI), .95)
      if (q > best + .01) {
        best = q
        yaw = a
      }
    }
    const a = free(y + .25, yaw)
    const b = free(y + .25, yaw + Math.PI)
    const k = a < 1 ? (a - 1) : b < 1 ? 1 - b : 0
    this.at = [P[0] + Math.sin(yaw) * k, y, P[2] + Math.cos(yaw) * k]
    this.yaw = yaw + Math.PI
    const m = this.m = new Mesh(toGeometry(man(start(336), LIE, g.R.t.low).finish()), g.R.mat)
    m.rotation.y = this.yaw
    m.frustumCulled = false
    g.R.scene.add(m)
    g.brood.small.list = g.brood.small.list.filter(a => a.st !== 'hunt')
    for (const a of g.walkers.list) {
      if (a.st !== 'dead') {
        a.st = 'walk'
        a.sus = 0
        a.wind = 0
        a.to = null
        a.path = null
        g.walkers.rounds(a)
      }
    }
    this.room = d
    this.top = d ? d.org[1] + d.size[1] - .35 : y + 2.2
    let far = 0
    for (let i = 0; i < 12; i++) {
      const q = this.want(i * .5236)
      if (q[1] > far + .05) {
        far = q[1]
        this.on.a = i * .5236
        this.cam = q[0]
      }
    }
  }

  want(a) { // a place above him to look from, and how far away it is
    const c = [this.at[0], this.at[1] + .5, this.at[2]]
    const h = 1.15 + .3 * Math.sin(a * 1.7)
    const v = [Math.sin(a) * 2.1, Math.min(h, Math.max(.2, this.top - c[1])), Math.cos(a) * 2.1]
    const l = Math.hypot(...v)
    const n = v.map(q => q / l)
    const [t, hit] = this.g.w.ray(c, n, l + .3)
    const seen = this.room ? touch(this.room, c.map((q, i) => q - this.room.org[i]), n, l + .3) : null
    const k = Math.max(.35, Math.min(l, hit ? t - .3 : l, seen ? seen[0] - .25 : l))
    return [c.map((q, i) => q + n[i] * k), k]
  }

  film(dt) { // after the player's own camera has been set
    const o = this.on
    const g = this.g
    const cam = g.R.camera
    const O = g.R.O
    o.t += dt
    if (o.why === 'airlock' && !this.out) {
      this.out = new Outside(g, g.lock)
      g.fade = 1
      g.fadeTo = 0
      after(() => this.show(), 5000)
    }
    if (o.t < 2 && !this.out) {
      const k = Math.min(1, o.t / .9) ** 2
      cam.position.y -= (g.pl.h - .25) * k
      cam.rotation.z += k * 1.1
      cam.updateMatrixWorld()
      return
    }
    if (this.out) return this.out.film(dt)
    if (!this.m) {
      this.settle()
      g.fadeTo = 0
      this.show()
    }
    this.m.position.set(this.at[0] - O[0], this.at[1] + (this.wet ? Math.sin(g.t * .7) * .025 : 0), this.at[2] - O[2])
    if (this.wet) this.m.rotation.y = this.yaw + Math.sin(g.t * .11) * .2
    o.a += dt * .11
    if (!((this.n = (this.n || 0) + 1) % 6) || !this.goal) this.goal = this.want(o.a)[0]
    const p = this.goal
    for (let i = 0; i < 3; i++) this.cam[i] += (p[i] - this.cam[i]) * Math.min(1, dt * .7)
    cam.position.set(this.cam[0] - O[0], this.cam[1], this.cam[2] - O[2])
    cam.lookAt(this.at[0] - O[0], this.at[1] + .12, this.at[2] - O[2])
    cam.rotateZ(Math.sin(g.t * .23) * .035)
    cam.updateMatrixWorld()
  }

  light(fl) { // his lamp has rolled a little way off, and still shines on him
    if (this.out) return this.out.light(fl)
    if (!this.m) return
    const O = this.g.R.O
    const a = this.yaw + 1.15
    const r = 1.25
    const p = [this.at[0] + Math.sin(a) * r, this.at[1] + .3, this.at[2] + Math.cos(a) * r]
    const [t, n] = this.g.w.ray([this.at[0], this.at[1] + .3, this.at[2]], [Math.sin(a), 0, Math.cos(a)], r + .15)
    if (n) {
      const k = Math.max(.3, t - .15)
      p[0] = this.at[0] + Math.sin(a) * k
      p[2] = this.at[2] + Math.cos(a) * k
    }
    fl.pos.set(p[0] - O[0], p[1], p[2] - O[2])
    fl.dir.set(this.at[0] - p[0], -.12, this.at[2] - p[2]).normalize()
    fl.power = 9
    const b = this.g.R.bounce
    b.i = .9
    b.p.set(this.at[0] - O[0], this.at[1] + .35, this.at[2] - O[2])
    b.n.set(0, 1, 0)
  }

  show() {
    document.exitPointerLock?.()
    const o = this.on
    this.g.ui.dead({
      time: hours(o.time),
      text: o.text,
      note: `${o.record ? 'Your longest life so far. ' : o.best ? `Your longest life: ${hours(o.best)}. ` : ''}${
        o.n === 1 ? 'Your first death.' : `Death number ${o.n}.`
      }`,
      again: () => {
        try {
          sessionStorage.setItem('erebos.again', '1')
        } catch {}
        location.reload()
      }
    })
  }
}
