// What he carries. Everything weighs something: over EASY kilos he walks slower, over MAX nothing more goes in. One
// crowbar, one pistol and one bigger gun. What he puts down stays
// where it is: save.lay = [{ i: its number, t: what, n: how many, w: where, y: which way it lies, r: the room, h: ship
// hour, m, f, c, b: rounds in a gun, its finish, cocked, with the drum }]
import { ITEMS } from './ui.js'
import { GUNS } from '../ship/guns.js'
import { M } from '../ship/geo.js'
import { deadRat } from '../ship/lair.js'
import { luckOf } from '../lib/chance.js'
import { stop, after } from '../lib/clock.js'

const luck = luckOf('bag')
export const EASY = 14
export const MAX = 22

const KG = {
  fuse: .3,
  filter: 1.2,
  gasket: .4,
  coil: 1.1,
  crisp: .25,
  choc: .1,
  seds: .05,
  vits: .1,
  pills: .1,
  clothes: .8,
  booze: .9,
  can: .4,
  bottle: .8,
  meds: .9,
  battery: .3,
  drum: 1.1,
  r_colt: .021,
  r_beretta: .012,
  r_mac: .012,
  r_mp7: .007,
  fish: .9,
  grilled: .8,
  rat: .3,
  cooked: .25,
  algae: .3,
  tomato: .12,
  strawberry: .05,
  bean: .1,
  radish: .08,
  soup: .5
}

const GUN = { colt: 1.1, beretta: .95, mac: 2.8, mp7: 2, crowbar: 1.8 }
const NO = { rust: 0, grow: 0 }
const S2 = { ...NO, ex: 2 }
export const kilos = v => v < 1 ? `${Math.max(10, Math.round(v * 100) * 10)} g` : `${v.toFixed(1)} kg`

export class Pack {
  constructor(game) {
    this.g = game
    game.w.listeners.push((e, d) => {
      if (e === 'load') this.load(d)
    })
  }

  get L() {
    return this.g.save.lay ||= []
  }
  // ---- how heavy
  one(k) {
    return KG[k] ?? .3
  }

  get kg() {
    const s = this.g.save
    let v = (s.tracker ? .5 : 0) + (s.rod ? .4 : 0) + (s.tapes?.length || 0) * .05
    for (const k in s.inv) {
      if (s.inv[k] > 0) v += this.one(k) * s.inv[k]
    }
    for (const k in s.mag) {
      if (GUN[k]) v += GUN[k] + (GUNS[k].melee ? 0 : s.mag[k] * this.one('r_' + k))
    }
    return v
  }

  fits(v) {
    return this.kg + v <= MAX
  }
  // how fast he still walks
  get slow() {
    return 1 - .24 * Math.min(1, Math.max(0, (this.kg - EASY) / (MAX - EASY)))
  }

  // ---- guns: one of each size
  rival(k) {
    if (GUNS[k].melee) return null
    const m = this.g.save.mag
    return Object.keys(GUNS).find(q =>
      q !== k && !GUNS[q].melee && !!GUNS[q].big === !!GUNS[k].big && m[q] !== undefined
    ) || null
  }

  // What the button says about something lying there
  offer(it) {
    const s = this.g.save
    const t = it.t === 'rounds' ? 'r_' + this.g.arms.kind(it.s) : it.t
    const f = () => this.g.take(it)
    const L = it.lay
    if (GUNS[t]) {
      const own = s.mag[t] !== undefined
      const r = this.rival(t)
      const name = GUNS[t].name.toLowerCase()
      if (own && !GUNS[t].melee) {
        return L && !L.m
          ? { label: GUNS[t].name, sub: 'Empty, and you have one', f: () => {} }
          : { label: 'Take the magazine', sub: 'You already carry one of these', f }
      }
      return { label: 'Take the ' + name, sub: r
        ? `You leave the ${GUNS[r].name.toLowerCase()} here`
        : L && !GUNS[t].melee
        ? L.m ? `${L.m} rounds in it` : 'Empty'
        : '', f }
    }
    const n = L?.n || 1
    const name = (ITEMS[t]?.[0] ||
      (t === 'tracker' ? 'motion tracker' : t === 'tape' ? 'tape' : t === 'seeds' ? 'paper packet' : 'it'))
      .toLowerCase()
    return { label: 'Take ' + (t === 'rat' && L ? 'the dead rat' : name),
      sub: this.heavy(it) ? 'Too heavy to carry as well' : n > 1 ? `${n} of them` : '', f }
  }

  heavy(it) { // would it be too much?
    const s = this.g.save
    if (['note', 'mug', 'bobble', 'tape', 'seeds'].includes(it.t)) return false
    if (GUNS[it.t]) {
      const r = this.rival(it.t)
      return s.mag[it.t] === undefined && !this.fits(GUN[it.t] - (r ? GUN[r] : 0))
    }
    if (it.t === 'rounds') {
      const k = this.g.arms.kind(it.s)
      return !this.fits(this.one('r_' + k) * this.g.arms.some(k, it.s))
    }
    return !this.fits((it.t === 'tracker' ? .5 : this.one(it.t)) * (it.lay?.n || 1))
  }

  // ---- putting down
  put(d, rec) {
    d.items.push({ t: rec.t, n: 'lay' + rec.i, key: 'lay' + rec.i, p: rec.w.map((v, i) => v - d.org[i]), w: rec.w,
      s: rec.f || 0, room: d, lay: rec })
  }

  // what was left in this room. A dead rat does not wait for him: somebody has been round with a scoop
  load(d) {
    const s = this.g.save
    if (!s.lay?.length) return
    s.lay = s.lay.filter(q => q.r !== d.id || q.t !== 'rat' || s.hours - q.h < 3)
    for (const q of s.lay) {
      if (q.r === d.id && !d.items.some(o => o.lay === q)) this.put(d, q)
    }
    this.g.placeItems(d)
  }

  lay(t, n, w, d, more) { // something comes to lie at w
    const s = this.g.save
    const L = this.L
    const rec = { i: s.laid = (s.laid || 0) + 1, t, n, w: w.map(v => +v.toFixed(3)), y: luck.f() * 6.28, r: d.id,
      h: s.hours, ...more }
    L.push(rec)
    if (L.length > 80) {
      const i = L.findIndex(q => !GUNS[q.t])
      const old = L.splice(Math.max(0, i), 1)[0]
      for (const it of this.g.items.keys()) {
        if (it.lay === old) this.g.dropMesh(it)
      }
    }
    this.put(d, rec)
    this.g.placeItems(d, [d.items.at(-1)])
    return rec
  }

  gone(it) {
    const s = this.g.save
    if (it.lay) {
      s.lay = this.L.filter(q => q !== it.lay)
      const L = it.room.items
      const i = L.indexOf(it)
      if (i >= 0) L.splice(i, 1)
    } else {
      s.taken[it.key] = 1
    }
    this.g.dropMesh(it)
  }

  spot() { // a free bit of floor, or table, in front of him. null: there is only water
    const g = this.g
    const P = g.pl.p
    const w = g.w
    const d = w.rooms.get(w.cur?.id)
    if (!d || g.pl.onLadder || g.pl.swim) return null
    let best = null
    for (let i = 0; i < 9 && !best; i++) {
      const a = g.pl.yaw + (luck.f() - .5) * (.5 + i * .5)
      const v = [-Math.sin(a), 0, -Math.cos(a)]
      const [far] = w.ray([P[0], P[1] + .5, P[2]], v, 1.1)
      const l = Math.min(.45 + luck.f() * .4, far - .2)
      if (l < .15) continue
      const q = [P[0] + v[0] * l, P[1] + 1.15, P[2] + v[2] * l]
      const [t] = w.ray(q, [0, -1, 0], 2)
      if (t < 1.9 && t > .1) best = [q[0], q[1] - t + .004, q[2]]
    }
    best ||= [P[0], P[1] + .004, P[2]]
    const y = w.surfAt(best)
    return y !== undefined && y > best[1] + .02 ? null : [best, d]
  }

  drop(k) { // from the bag. false: not here
    const g = this.g
    const s = g.save
    const at = this.spot()
    if (!at) {
      g.ui.say('Not here. The water would keep it.', 4)
      return false
    }
    const [w, d] = at
    g.audio.noise(w, .2, .08, 500, .8, 'bandpass', .4, .002)
    if (GUNS[k]) {
      this.leave(k, w, d)
    } else if (k === 'tracker') {
      this.lay(k, 1, w, d, { m: s.tracker.c })
      s.tracker = null
    } else {
      const n = Math.min(s.inv[k], k.startsWith('r_') ? GUNS[k.slice(2)].mag : 1)
      s.inv[k] -= n
      this.lay(k, n, w, d)
    }
    g.arms.hud()
    return true
  }

  leave(k, w, d) {
    const s = this.g.save
    if (GUNS[k].melee) {
      this.lay(k, 1, w, d)
    } else {
      this.lay(k, 1, w, d, { m: s.mag[k], f: s.finish?.[k] || 0, c: s.cocked?.[k] ? 1 : 0,
        b: k === 'mp7' && s.drumin ? 1 : 0 })
    }
    this.g.arms.lose(k)
  }

  // ---- picking up. true: it has been dealt with here
  take(it) {
    const g = this.g
    const s = g.save
    const L = it.lay
    const say = (t, n = 5) => {
      g.ui.say(t, n)
      return true
    }
    if (this.heavy(it)) {
      g.audio.clunk(g.pl.p)
      return say(
        'It will not go in as well. Something would have to stay here.\nYou can put things down from your bag.',
        7
      )
    }
    if (GUNS[it.t] && !GUNS[it.t].melee) {
      const r = s.mag[it.t] === undefined && this.rival(it.t)
      if (r) {
        this.leave(r, [...it.w], it.room)
        this.swapped = r
      } else {
        this.swapped = null
      }
    }
    if (!L) return false
    this.gone(it)
    g.audio.pick()
    if (GUNS[it.t]) {
      if (GUNS[it.t].melee) {
        g.arms.gain(it.t)
        return say('The crowbar. Your hand knows it already.', 4)
      }
      if (s.mag[it.t] !== undefined) {
        g.give('r_' + it.t, L.m)
        return say(`You take the ${L.m} rounds, and leave the rest of it.`)
      }
      g.arms.gain(it.t, L.f)
      s.mag[it.t] = L.m
      if (L.c) s.cocked[it.t] = 1
      if (L.b) s.drumin = 1
      g.arms.hud()
      return say(
        `${GUNS[it.t].name}. ${L.m ? L.m + ' rounds in it.' : 'Empty.'}${
          this.swapped ? ` The ${GUNS[this.swapped].name.toLowerCase()} stays.` : ''
        }`
      )
    }
    if (it.t === 'tracker') {
      if (s.tracker) {
        g.give('battery')
        return say('You already have one. You keep the cell.')
      }
      s.tracker = { c: L.m, on: 1 }
      return say('The motion tracker.', 3)
    }
    s.inv[it.t] = (s.inv[it.t] || 0) + L.n
    this.told()
    g.arms.hud()
    return say(
      it.t === 'rat'
        ? 'Still warm. It weighs next to nothing.'
        : `${ITEMS[it.t]?.[0] || 'It'}${L.n > 1 ? `, ${L.n}` : ''}.`,
      3
    )
  }

  // it was handed to him, and there is no room for it: it goes on the floor. false: nowhere to put it
  spill(k, n) {
    const at = this.spot()
    if (!at) return false
    this.lay(k, n, at[0], at[1])
    stop(this.st)
    this.st = after(() => this.g.ui.say('Your bag is full. You put it down at your feet.', 5), 2600)
    return true
  }

  told() {
    stop(this.ht)
    this.ht = after(() => this.strap(), 3200)
  }

  strap() {
    const s = this.g.save
    const v = this.kg
    if (v > EASY && !s.felt.heavy) {
      s.felt.heavy = 1
      this.g.ui.say(
        `The strap cuts into your shoulder. ${
          Math.round(v)
        } kilos, and you walk slower for it.\nYou can put things down from your bag.`,
        8
      )
    }
  }

  // ---- what it looks like on the floor, for things nothing else had a shape for. true: drawn
  shape(t, g) {
    if (t === 'rat') {
      deadRat(g, g.rng, 0)
    } else if (t === 'cooked') {
      g.set(M.FLESH, [.75, .42, .22], NO).blob(0, .03, 0, .04, .028, .065, 14, .03).cyl([0, .03, .05], [0, .022, .11],
        .022, .006, 10)
      for (const [x, z] of [[-1, .03], [1, .03], [-1, -.04], [1, -.04]]) {
        g.cyl([x * .03, .03, z], [x * .055, .008, z + .012], .01, .005, 7)
      }
    } else if (t === 'fish' || t === 'grilled') {
      const c = t === 'fish' ? [.72, .7, .66] : [.62, .38, .18]
      g.set(M.CERAMIC, c, S2).sheet(18, 14, (u, v) => {
        const a = u * 6.2832
        const z = v
        const r = Math.sin(Math.PI * Math.min(1, .04 + z * .9)) ** .7
        return [Math.cos(a) * .05 * r, .024 + Math.sin(a) * .021 * r, .15 - z * .3]
      }).blob(.012, .043, .118, .006, .004, .006, 8, 0)
      g.slab(-.045, .018, -.2, .045, .024, -.145, .002).slab(.035, .02, -.02, .07, .025, .03, .002)
    } else if (t === 'algae') {
      g.set(M.CERAMIC, [.7, .72, .7], S2).lathe(0, 0, 0, [[0, 0], [.05, 0], [.058, .05], [.055, .05], [.05, .012], [0,
        .012]], 20).set(M.CERAMIC, [.12, .32, .1], S2).lathe(0, .03, 0, [[0, .008], [.03, .006], [.053, 0]], 18)
    } else if (t === 'soup') {
      g.set(M.CERAMIC, [.8, .78, .7], S2).lathe(0, 0, 0, [[0, 0], [.035, 0], [.07, .05], [.067, .05], [.034, .008], [0,
        .008]], 24).set(M.CERAMIC, [.5, .22, .08], S2).lathe(0, .036, 0, [[0, .001], [.056, 0]], 24)
    } else if (t === 'tomato') {
      g.set(M.CERAMIC, [.7, .08, .04], S2).blob(0, .03, 0, .034, .029, .034, 16, .01).set(M.LEAF, [.4, .7, .25], NO)
        .cyl([0, .057, 0], [.004, .068, 0], .003, .002, 6)
    } else if (t === 'strawberry') {
      g.set(M.CERAMIC, [.72, .06, .05], S2)
      for (const [x, z] of [[-.016, 0], [.015, .01], [.002, -.02]]) {
        g.blob(x, .013, z, .012, .012, .015, 12, .01)
      }
    } else if (t === 'bean') {
      g.set(M.CERAMIC, [.2, .42, .12], S2)
      for (let i = 0; i < 6; i++) {
        g.push().move((i - 2.5) * .011, .006 + (i % 2) * .005, 0).rotY((i * 37 % 7 - 3) * .1).tube([[0, 0, -.06], [.004,
          .002, -.02], [.004, .002, .02], [0, 0, .06]], .005, 6).pop()
      }
    } else if (t === 'radish') {
      for (const x of [-.02, .02]) {
        g.set(M.CERAMIC, [.68, .08, .2], S2).blob(x, .018, 0, .018, .018, .021, 14, .01).cyl([x, .016, .018], [x * 1.2,
          .006, .05], .004, .001, 6)
        g.set(M.LEAF, [.45, .8, .3], NO)
        for (const a of [-.3, .3]) g.leaf([x, .02, -.018], [a, .15, -1], .06, .02, .05, 2, 0)
      }
    } else {
      return false
    }
    return true
  }
}
