// Things that move when he touches them and things that break when he hits them. A room is one mesh; what can move
// (c.part in rooms.js) or break (Geo.fragile) is only a note
// of where in that mesh it lies, so none of it costs anything until it is used. A moved piece is then lifted out into a
// mesh of its own; a broken one is blanked in place.
import { pose } from '../render/poses.js'
import { Vec3 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { touch } from './crawl.js'
import { M, HOOP, BULB, PLAN } from '../ship/geo.js'
import { FLAME } from '../ship/core.js'
import { toGeometry } from '../render/shape.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { chanceOf, numberOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('things')
const W = 11 // numbers to a fragile thing: layer, i0, i1, n0, n1, lo, hi
const POSE = pose(
  `
    fn posep(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let c = cos(a.x);
      let s = sin(a.x);
      var q = vec3f(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
      let d = cos(ip.w);
      let e = sin(ip.w);
      q = vec3f(d * q.x + e * q.z, q.y, d * q.z - e * q.x);
      return select(q * a.z + ip.xyz, q, isN > .5);
    }
  `
)

const chip = (seed, layer, tint, x, y, z, ex = 2) => {
  const g = start(seed)
  g.set(layer, tint, { rust: 0, grow: 0, ex }).slab(-x, -y, -z, x, y, z * .4, 0)
  g.push().rotY(.7).slab(-x * .6, -y * .9, -z * .3, x * .8, y * .9, z, 0).pop()
  return inst(g, [])
}

const LOUD = { iron: 16, glass: 11, wood: 10, stone: 11, plastic: 8, soft: 4 }
// what CERAMIC may really be
const KIND = { iron: 'iron', wood: 'wood', soft: 'soft', card: 'soft', china: 'stone', plastic: 'plastic' }

const kindOf = l =>
  l <= M.GRATE || l === M.SIGN
    ? 'iron'
    : l === M.TILE || l === M.CERAMIC || l === M.EYE
    ? 'stone'
    : l === M.LAMP || l === M.GLOW || l === M.SCREEN
    ? 'glass'
    : l === M.TIMBER || l === M.BARK || l === M.WALLPAPER
    ? 'wood'
    : 'soft'

const TORCH = 1 // the flashlight's bounced light, on the scale of power(d)

export class Parts {
  constructor(game) {
    const { R, w } = Object.assign(this, { game, R: game.R, w: game.w })
    this.st = new Map()
    this.live = new Map()
    this.taps = []
    this.h = {
      pale: new Herd(R, 'p', 40, chip(321, M.CERAMIC, [.95, .94, .9], .016, .0025, .011), POSE),
      dark: new Herd(R, 'p', 40, chip(322, M.CERAMIC, [.12, .14, .15], .016, .0015, .013), POSE),
      meat: new Herd(R, 'p', 30, chip(326, M.CERAMIC, [.34, .03, .025], .008, .005, .011), POSE),
      wood: new Herd(R, 'p', 28, chip(323, M.TIMBER, [1.1, .85, .58], .13, .008, .028, 0), POSE),
      glass: new Herd(R, 'p', 60, chip(325, M.CERAMIC, [.62, .78, .76], .02, .002, .013), POSE),
      sliver: new Herd(R, 'p', 40, chip(323, M.TIMBER, [1.5, 1.15, .75], .026, .0016, .0035, 0), POSE),
      clod: new Herd(R, 'p', 30, chip(326, M.CERAMIC, [.2, .15, .1], .009, .006, .008, 4), POSE),
      drop: new Herd(R, 'p', 90, chip(327, M.CERAMIC, [.5, .6, .63], .0045, .0055, .0045), POSE),
      grain: new Herd(R, 'p', 160, chip(331, M.CERAMIC, [.85, .64, .33], .0045, .004, .0065), POSE),
      feather: new Herd(R, 'p', 40, chip(332, M.CERAMIC, [1, .98, .94], .011, .0012, .038), POSE),
      page: new Herd(R, 'p', 30, chip(333, M.CERAMIC, [1, .93, .76], .07, .0006, .05), POSE),
      leaf: new Herd(R, 'p', 30, chip(334, M.CERAMIC, [.2, .38, .1], .02, .001, .034, 4), POSE)
    }
    w.listeners.push((e, d) => e === 'load' ? this.load(d) : this.unload(d))
  }

  get broken() {
    return this.game.save.broken ||= {}
  }
  world(d, p) {
    return p.map((v, i) => v + d.org[i])
  }

  load(d) {
    const luck = luckOf('mended', d.room.seed)
    d.gone = new Set()
    const L = this.broken[d.id]
    if (L) {
      const boxes = []
      for (const [t, x, y, z] of L) {
        if (t === 'c') {
          const c = d.crates.find(c => Math.hypot(c.p[0] - x, c.p[1] - y, c.p[2] - z) < .06)
          if (c) this.crateGone(d, c)
          continue
        }
        if (x === 'all') {
          for (let q = 0; q < d.frag.length; q += W) {
            if (d.frag[q] === t) this.blank(d, q, boxes)
          }
          this.dot(d)
          continue
        }
        const k = this.near(d, t, x, y, z)
        if (k >= 0) {
          this.blank(d, k, boxes)
          if (t === M.SCREEN) this.dead(d, this.world(d, [x, y, z]))
        }
      }
      this.sweep(d, boxes)
    }
    // he turned it off. Now and then it is on again when he comes back
    const s = this.game.save
    const t = s.dark?.[d.id]
    if (t !== undefined) {
      if (s.hours - t > 5 && luck.chance(.3)) {
        delete s.dark[d.id]
        s.hints++
      } else {
        this.light(d, false)
      }
    }
    if (this.game.save.steam?.[d.id]) {
      for (const a of d.airs) {
        if (a.t === 'steam') this.st.set(d.id + ':' + a.part, 1)
      }
    }
    d.parts.forEach((q, i) => {
      const s = this.st.get(d.id + ':' + i)
      if (s) {
        const a = this.lift(d, i)
        a.s = s
        a.k = q.kind === 'spin' ? 0 : 1
        this.place(a)
      }
    })
  }

  unload(d) {
    for (const [k, a] of this.live) {
      if (a.d === d) {
        this.w.group.remove(a.m)
        a.m.geometry.dispose()
        this.live.delete(k)
      }
    }
    this.taps = this.taps.filter(t => {
      if (t.d !== d) return true
      this.R.scene.remove(t.m)
      return false
    })
    for (const k in this.h) this.h[k].list = this.h[k].list.filter(a => a.d !== d)
  }

  // ---- moving
  shut(it) {
    const q = it.shut >= 0 && it.room.parts[it.shut]
    return q ? !this.open(it.room, it.shut) : false
  }

  open(d, i) {
    return !!d.parts[i].open !== !!this.st.get(d.id + ':' + i)
  }

  lift(d, i) {
    const key = d.id + ':' + i
    let a = this.live.get(key)
    if (a) return a
    const q = d.parts[i]
    const [i0, n0, i1, n1] = q.r
    const g = d.mesh.geometry
    const A = g.attributes
    const ix = g.index
    const pos = A.position.array.slice(n0 * 3, n1 * 3)
    for (let k = 0; k < pos.length; k++) pos[k] -= q.p[k % 3]
    const m = new Mesh(
      toGeometry({ pos, nor: A.normal.array.slice(n0 * 4, n1 * 4), uv: A.uv.array.slice(n0 * 2, n1 * 2),
        col: A.color.array.slice(n0 * 4, n1 * 4), mat: A.mat.array.slice(n0 * 4, n1 * 4),
        idx: Uint16Array.from(ix.array.subarray(i0, i1), v => Math.max(0, v - n0)) }),
      this.R.mat
    )
    m.rest = q.p.map((v, k) => v + d.org[k])
    this.w.group.add(m)
    this.zero(ix, i0, i1)
    a = { d, i, q, m, s: 0, k: 0, a: 0, v: 0, ax: new Vec3(...q.ax).normalize() }
    if (q.lamp) {
      const p = this.world(d, q.at)
      a.L = d.lampsW.find(l => Math.hypot(l.p[0] - p[0], l.p[1] - p[1], l.p[2] - p[2]) < .4)
      a.l0 = a.L && [...a.L.p]
    }
    this.live.set(key, a)
    this.place(a)
    return a
  }

  zero(ix, a, b) {
    ix.array.fill(0, a, b)
    ix.touch()
  }

  place(a) {
    const { d, q, m } = a
    const O = this.R.O
    const mv = q.mv
    const k = a.k
    const turn = q.kind === 'spin' || q.kind === 'swing' ? a.a : q.kind === 'slide' ? 0 : (q.to || 0) * k
    m.visible = d.mesh.visible && !a.hid
    if (!m.visible && a.shown !== undefined) return
    a.shown = 1
    m.position.set(d.org[0] + q.p[0] - O[0], d.org[1] + q.p[1], d.org[2] + q.p[2] - O[2])
    if (mv) m.position.add(new Vec3(...mv).multiplyScalar(k))
    m.quaternion.setFromAxisAngle(a.ax, turn)
    if (a.L) {
      const r = a.l0.map((v, i) => v - d.org[i] - q.p[i])
      const v = new Vec3(...r).applyQuaternion(m.quaternion)
      a.L.p = [d.org[0] + q.p[0] + v.x, d.org[1] + q.p[1] + v.y, d.org[2] + q.p[2] + v.z]
    }
  }

  use(d, i, force = 1) {
    const q = d.parts[i]
    const g = this.game
    const A = g.audio
    const p = this.world(d, q.at)
    const key = d.id + ':' + i
    const s = g.save
    const say = (...a) => g.ui.say(...a)
    if (q.kind === 'flush') {
      if (g.t < (q.t || 0)) return
      q.t = g.t + 5
      A.clunk(p)
      if (s.ship.water < 4) return say('The handle goes down, and nothing comes.')
      q.yel = q.show = 0
      A.noise(p, .28, 3.4, 1500, .5, 'bandpass', .4, .1, 320)
      A.tone(p, .05, 1.2, 170, 90, 'sine', .4, .4, 2.2)
      if (!s.felt.flush) {
        s.felt.flush = 1
        say('It flushes. After all these years, that is what works.', 6)
      }
      return
    }
    if (q.kind === 'tap') {
      const on = this.taps.findIndex(t => t.q === q)
      A.clunk(p)
      if (on >= 0) {
        this.R.scene.remove(this.taps[on].m)
        return this.taps.splice(on, 1)
      }
      if (s.ship.water < 4) {
        A.noise(p, .1, .8, 300, 1)
        return say('It coughs up air and one brown drop.')
      }
      this.gush ||= (() => {
        const c = start(330)
        c.set(M.CERAMIC, [.62, .72, .74], { rust: 0, grow: 0, ex: 2 }).cyl([0, -.115, 0], [0, 0, 0], .0045, .0065, 7,
          false)
        return toGeometry(c.finish())
      })()
      const m = new Mesh(this.gush, this.R.mat)
      this.R.scene.add(m)
      this.taps.push({ d, q, p, m, t: 14, n: 0 })
      if (!s.felt.tap) {
        s.felt.tap = 1
        say('It runs brown, then clear. You hold your hands under it for a while.', 6)
        s.rest = Math.min(100, s.rest + 3)
      }
      return
    }
    if (q.kind === 'switch') {
      const X = this.fittings(d)
      A.noise(p, .16, .02, 2600, 2, 'bandpass', .3, .001)
      A.tone(p, .05, .04, 900, 500, 'triangle', .3, .001)
      if (!X.length || s.ship.power < 3) {
        return say(['Click. Nothing.', 'Click. You had not really expected it to.'][numberOf('click', d.room.seed) % 2],
          3)
      }
      const off = s.dark?.[d.id] !== undefined
      this.light(d, off)
      if (!off && !s.felt.switch) {
        s.felt.switch = 1
        say('You turn off the light, the way you were taught to.', 5)
      }
      return
    }
    if (q.jam && !s.forced?.[key]) {
      A.clang(p, 1.7, .75)
      if (!s.mag.crowbar) return say('It is bent into its frame. Your fingers will not do it.')
      ;(s.forced ||= {})[key] = 1
      g.brood.hear(p, 14)
      g.weavers.hear(p, 14)
      A.creak(p)
      say('The lock gives with a bang.', 3)
    }
    const a = this.lift(d, i)
    if (q.kind === 'spin') {
      a.v += (q.name === 'globe' ? 3.2 : 7.5) * force
      this.st.set(key, 0)
      A.noise(p, .07, .5, 900, 1.4, 'bandpass', .3, .04, 500)
      if (q.name === 'handwheel') {
        A.creak(p)
        a.v *= .8
      } else if (q.name !== 'globe') A.tone(p, .025, .5, 640, 520, 'sine', .3, .1)
    } else if (q.name === 'bag') {
      const c = g.pl.dir()
      const n = s.felt.bag = (s.felt.bag || 0) + 1
      if (Math.abs(a.v) + Math.abs(a.a) < .06) a.ax.set(-c[2], 0, c[0]).normalize()
      a.v += (Math.sign(a.ax.z * c[0] - a.ax.x * c[2]) || 1) * .75 * force
      A.tone(p, .3, .16, 95, 48, 'sine', .4, .001)
      A.noise(p, .22, .07, 420, .8, 'lowpass', .4, .001)
      after(() => A.noise(p, .04, .3, 2600, 3, 'bandpass', .4, .02), 120)
      g.shake = Math.max(g.shake, .12)
      const t =
        { 1: 'It hits back a little, on its way home.', 12: 'Twelve. You feel better than you have any right to.',
          40: 'Forty. Your knuckles would like a word.',
          100: 'A hundred. Whoever you were before you went to sleep, you were not this person.' }[n]
      if (t) say(t, 5)
    } else if (q.kind === 'swing') {
      const c = this.game.pl.dir()
      const n = Math.sign(a.ax.z * c[0] - a.ax.x * c[2]) || 1
      a.v += n * (q.name === 'lamp' ? 1.5 : 1.3) * force
      A.tone(p, .04, .4, 520, 470, 'triangle', .4, .05)
    } else {
      a.s = a.s ? 0 : 1
      this.st.set(key, a.s)
      const now = this.open(d, i)
      if (q.kind === 'valve') {
        A.creak(p)
        for (const t of [500, 1050]) {
          after(() => A.tone(p, .035, .3, 300, 380, 'sawtooth', .4, .1), t)
        }
        this.game.steam.turn(d, a.s === 1)
      } else if (q.kind === 'tip') {
        A.noise(p, .2, .1, 500, 1, 'bandpass', .4)
        after(() => A.clunk(p), 380)
      } else if (q.kind === 'slide') {
        A.noise(p, .16, .35, 420, .9, 'bandpass', .3, .1, 700)
      } else {
        A.tone(p, .05, .45, now ? 340 : 420, now ? 460 : 300, 'sawtooth', .4, .12)
        if (!now) {
          after(() => A.clang(p, 1.9, .95), 330)
        } else {
          A.clunk(p)
          this.surprise(d, i, q, p)
        }
      }
      if (q.glow) {
        a.g ||= { p: this.world(d, q.glow[0]), c: q.glow[1], s: 1, r: q.glow[2], lo: d.lo, hi: d.hi, i: 0, own: 1 }
        const k = d.lampsW.indexOf(a.g)
        if (now && k < 0) {
          d.lampsW.push(a.g)
        } else if (!now && k >= 0) d.lampsW.splice(k, 1)
      }
    }
  }

  gulp(p, n, L) {
    const g = this.game
    const s = g.save
    s.water = Math.min(100, s.water + n)
    g.tally('drunk')
    g.audio.noise(p, .12, .5, 900, 1.2, 'bandpass', .2, .06, 500)
    g.ui.say(L[g.save.tally.drunk % L.length], 4)
  }

  // the water in the bowl is there whether the pumps run or not, for two good mouthfuls until it is flushed
  bowl(q, p) {
    const g = this.game
    const s = g.save
    const left = q.left ?? 2
    const go = (!q.used || s.pee > 30) && g.body.toilet(q, p)
    if (go) return go
    if (s.water > 60 || !left) {
      return { label: 'Flush', f: () => {
        this.use(...this.partOf(q))
        if (s.ship.water >= 4) {
          q.left = 2
          q.used = 0
        }
      } }
    }
    return {
      label: 'Drink from the toilet',
      sub: left > 1 ? 'It is water. More or less' : 'There is a little left',
      f: () => {
        q.left = left - 1
        const n = g.tally('toilet')
        g.body.ate('toilet')
        this.gulp(p, 34, [
          n === 1 ? 'You look at it for a long time. Then you kneel.' : 'You no longer look at it first.',
          'Cool, clear, and never to be spoken of.',
          'You have had worse. You cannot think of when.',
          'The lid falls on your head. Fair enough.'
        ])
      }
    }
  }

  lid(q, p) { // up it goes, before he aims. Returns what there is to hit (stream.js)
    const [d, i] = this.partOf(q)
    const j = d.parts.findIndex((o, k) =>
      o.name === 'lid' && k > i && Math.hypot(o.p[0] - q.p[0], o.p[2] - q.p[2]) < .3
    )
    if (j >= 0 && !this.open(d, j)) {
      const a = this.lift(d, j)
      a.s = a.s ? 0 : 1
      this.st.set(d.id + ':' + j, a.s)
      after(() => this.game.audio.clunk(p), 350)
    }
    return { k: 'bowl', q, r: .165, at: [p[0] + q.mv[0], d.org[1] + (q.rim || .4), p[2] + q.mv[2]] }
  }

  partOf(q) {
    for (const d of this.w.rooms.values()) {
      const i = d.parts.indexOf(q)
      if (i >= 0) return [d, i]
    }
    return [this.w.rooms.get(this.w.cur.id), 0]
  }

  surprise(d, i, q, p) { // once in a while something was living in there
    if (q.name !== 'locker' || q.woke || chanceOf('startle', d.room.seed, i) > .07) return
    q.woke = 1
    const f = this.game.fauna
    const floor = [p[0], d.org[1], p[2]]
    for (let n = 0; n < 2; n++) {
      if (f.rats.list.length >= f.rats.max) f.rats.list.shift()
      const r = f.make(d, floor, .8 + luck.f() * .5)
      r.st = 'flee'
      const h = d.holesW
      r.tg = h.length ? h[n % h.length] : r.home
      f.rats.list.push(r)
    }
    this.game.audio.squeak(p)
    this.game.shake = Math.max(this.game.shake, .25)
  }

  nudge(w, force = 1, rad = .5, kinds = ['spin', 'swing']) {
    for (const d of this.w.collidersNear(w)) {
      const i = d.parts.findIndex(q =>
        kinds.includes(q.kind) && Math.hypot(...this.world(d, q.at).map((v, k) => v - w[k])) < rad
      )
      if (i >= 0) {
        this.use(d, i, force)
        return true
      }
    }
  }

  see(see) {
    const P = this.game.pl.p
    for (const d of this.w.collidersNear(P)) {
      for (let i = 0; i < d.parts.length; i++) {
        const q = d.parts[i]
        if (q.quiet) continue
        const p = q.w ||= this.world(d, q.at)
        if (Math.abs(p[0] - P[0]) > 2.4 || Math.abs(p[2] - P[2]) > 2.4) continue
        const s = this.st.get(d.id + ':' + i)
        if (q.kind === 'tip' && s) continue
        const swung = q.kind === 'door' && this.open(d, i)
        const at = swung ? this.leaf(d, i, q) : p
        if (q.kind === 'switch') {
          see(p, 1.7, .13, () => ({ label: 'Light switch', f: () => this.use(d, i) }))
          continue
        }
        see(at, 2, q.kind === 'door' && !swung ? q.name === 'locker' ? .42 : .3 : .27, () => ({
          f: () => this.use(d, i),
          ...q.kind === 'flush'
            ? this.bowl(q, p)
            : q.kind === 'tap' && this.game.save.water < 88 && this.taps.some(t => t.q === q)
            ? { label: 'Drink', sub: 'From the tap', f: () =>
              this.gulp(p, 24, ['It tastes of coins.', 'You drink from your hands. It runs down your sleeves.',
                'Rusty for a second, then cold.']) }
            : q.kind === 'switch'
            ? { label: 'Light switch' }
            : q.kind === 'tap'
            ? { label: this.taps.some(t =>
                t.q === q
              )
              ? 'Turn off the tap'
              : 'Turn on the tap' }
            : q.kind === 'tip'
            ? { label: 'Pick up the ' + q.name }
            : q.kind === 'valve'
            ? { label: s ? 'Open the valve' : 'Close the valve', sub: s ? '' : 'It is hot' }
            : q.kind === 'spin'
            ? { label: (q.name === 'handwheel' ? 'Turn the ' : 'Spin the ') + q.name }
            : q.kind === 'swing'
            ? { label: q.name === 'bag' ? 'Hit the bag' : 'Push the ' + q.name }
            : { label: (this.open(d, i) ? 'Close the ' : 'Open the ') + q.name,
              sub: q.jam && !this.game.save.forced?.[d.id + ':' + i]
                ? this.game.save.mag.crowbar ? 'Bent. The crowbar would do it' : 'Bent into its frame'
                : '' }
        }))
      }
    }
  }

  leaf(d, i, q) {
    const v = new Vec3(...q.at.map((x, k) => x - q.p[k]))
    const a = q.open ? 0 : q.to
    v.applyAxisAngle(new Vec3(...q.ax).normalize(), a)
    if (q.open && q.at) v.applyAxisAngle(new Vec3(0, 1, 0), -q.to)
    return [d.org[0] + q.p[0] + v.x, d.org[1] + q.p[1] + v.y, d.org[2] + q.p[2] + v.z]
  }

  // The big lamps of a room and the glass that belongs to each. Small lights on machines stay as they are
  fittings(d) {
    return d.fix ||= d.lampsW.filter(l => l.s !== FLAME && l.r >= 4 && l.s && !l.own).map(l => {
      const F = d.frag
      const fr = []
      for (let k = 0; k < F.length; k += W) {
        if (F[k] === M.LAMP && Math.max(F[k + 8] - F[k + 5], F[k + 9] - F[k + 6], F[k + 10] - F[k + 7]) > .07 &&
          Math.hypot(...[0, 1, 2].map(i => (F[k + 5 + i] + F[k + 8 + i]) / 2 + d.org[i] - l.p[i])) < .85)
        {
          fr.push(k)
        }
      }
      return { l, s: l.s, fr, keep: null }
    })
  }

  light(d, on) {
    const X = this.fittings(d)
    const D = this.game.save.dark ||= {}
    this.was(d)
    if (on) {
      delete D[d.id]
    } else {
      D[d.id] ??= this.game.save.hours
    }
    for (const x of X) this.glass(d, x, on)
  }

  glass(d, x, on) { // one lamp and its glass
    const live = !x.fr.length || x.fr.some(k => !d.gone.has(k))
    x.l.s = on && live && !x.l.dead ? x.s : 0
    for (const k of x.fr) {
      if (!d.gone.has(k)) {
        const [g, , n0] = this.meshOf(d, k)
        const F = d.frag
        const a = (F[k + 3] - n0) * 4
        const b = (F[k + 4] - n0) * 4
        const { mat, color } = g.attributes
        const K = x.keep ||= {}
        if (!on) {
          K[k] ||= [mat.array.slice(a, b), color.array.slice(a, b)]
          for (let i = a; i < b; i += 4) {
            mat.array[i + 3] = 0
            color.array.set([7, 7, 6], i)
          }
        } else if (K[k]) {
          mat.array.set(K[k][0], a)
          color.array.set(K[k][1], a)
        }
        mat.touch()
        color.touch()
      }
    }
  }

  // ---- breaking
  near(d, t, x, y, z) {
    const F = d.frag
    for (let k = 0; k < F.length; k += W) {
      if (F[k] === t && Math.abs((F[k + 5] + F[k + 8]) / 2 - x) < .03 &&
        Math.abs((F[k + 6] + F[k + 9]) / 2 - y) < .03 && Math.abs((F[k + 7] + F[k + 10]) / 2 - z) < .03)
      {
        return k
      }
    }
    return -1
  }

  meshOf(d, k) {
    const F = d.frag
    for (let i = 0; i < d.parts.length; i++) {
      const r = d.parts[i].r
      const a = r && F[k + 1] >= r[0] && F[k + 2] <= r[2] && this.live.get(d.id + ':' + i)
      if (a) return [a.m.geometry, r[0], r[1]]
    }
    return [d.mesh.geometry, 0, 0]
  }

  // Nearest breakable thing along a line: { k, d, t }. Boxes a little wider than the thing (fat), so that a thin tube
  // can be hit
  aim(e, v, max, fat) {
    // it lies inside the pod's own box: past that only what is drawn counts
    let best = null
    let bt = max
    const seen = new Set([...this.w.collidersNear(e), ...[...this.w.visible].map(id => this.w.rooms.get(id))])
    for (const d of seen) {
      if (!d?.frag) continue
      const F = d.frag
      const o = e.map((q, i) => q - d.org[i])
      for (let k = 0; k < F.length; k += W) {
        if (d.gone.has(k)) continue
        if (F[k] === HOOP) {
          const m = best ? bt : max + .4
          const t = this.hoop(d, k, o, v, best ? bt : max + 2.5)
          if (t < m || !best && t < max + 2.5 && !touch(d, o, v, t - .12)) {
            bt = t
            best = { k, d, t }
          }
          continue
        }
        if ((F[k] === M.SIGN || F[k] === PLAN) && !this.isLit(d, k) ||
          (d.room.type === 'lift' || d.room.type === 'tram') &&
            (F[k] === M.SIGN || F[k] === M.LAMP && Math.max(F[k + 8] - F[k + 5], F[k + 10] - F[k + 7]) > 1.5))
        {
          continue
        }
        let t0 = 0
        let t1 = bt
        for (let a = 0; a < 3 && t0 <= t1; a++) {
          const i = 1 / (v[a] || 1e-9)
          let u = (F[k + 5 + a] - fat - o[a]) * i
          let w = (F[k + 8 + a] + fat - o[a]) * i
          if (u > w) [u, w] = [w, u]
          if (u > t0) t0 = u
          if (w < t1) t1 = w
        }
        if (t0 <= t1 && t0 < bt) {
          bt = t0
          best = { k, d, t: t0 }
        }
      }
    }
    return best
  }

  hoop(d, k, o, v, max) { // a thin ring is hit only where it is: how far along the line, or max
    const F = d.frag
    const [g, , n0] = this.meshOf(d, k)
    const P = g.attributes.position.array
    let best = max
    for (let n = F[k + 3] - n0; n < F[k + 4] - n0; n++) {
      const q = [P[n * 3] - o[0], P[n * 3 + 1] - o[1], P[n * 3 + 2] - o[2]]
      const t = q[0] * v[0] + q[1] * v[1] + q[2] * v[2]
      if (t > 0 && t < best && q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - t * t < .01) best = t
    }
    return best
  }

  hit(e, v, max, fat) {
    // a bullet beside the glass is a bullet in the frame
    const g = this.game
    const h = this.aim(e, v, max, fat)
    if (!h) return null
    let face = null
    if (h.d.frag[h.k] === M.SCREEN) {
      face = g.impacts.find(e, v, h.t + .4)
      if (face?.l !== M.SCREEN) {
        if (fat < .05) return null
        face = null
      }
    }
    const { d, k } = h
    const F = d.frag
    const l = F[k] === HOOP ? M.LAMP : F[k]
    const c = [0, 1, 2].map(i => (F[k + 5 + i] + F[k + 8 + i]) / 2)
    const p = this.world(d, c)
    const size = Math.max(...[0, 1, 2].map(i => F[k + 8 + i] - F[k + 5 + i]))
    const at = e.map((q, i) => q + v[i] * Math.max(0, h.t))
    const lit = this.isLit(d, k)
    // nobody breaks a flowerpot with a plant in it
    if (l === M.CERAMIC && d.pots.some(q => Math.hypot(q[0] - c[0], q[2] - c[2]) < .3 && Math.abs(q[1] - c[1]) < .5)) {
      g.audio.clang(p, 3.4, 1)
      return { loud: 8 }
    }
    this.was(d)
    if (l === PLAN) return this.field(d, k, v, at, fat > .05)
    const hue = l === BULB &&
      [...this.meshOf(d, k)[0].attributes.color.array.slice((F[k + 3] - this.meshOf(d, k)[2]) * 4,
        (F[k + 3] - this.meshOf(d, k)[2]) * 4 + 3)]
    const L = this.broken[d.id] ||= []
    const boxes = []
    for (const q of F[k] === M.SIGN ? this.board(d, k) : F[k] === M.LAMP || l === M.GLOW ? this.group(d, k) : [k]) {
      this.blank(d, q, boxes)
      if (L.length < 60) {
        L.push([F[q], ...[0, 1, 2].map(i => +((F[q + 5 + i] + F[q + 8 + i]) / 2).toFixed(3))])
      }
    }
    this.sweep(d, boxes)
    this.wake(p, size * .7 + .1)
    const ids = Object.keys(this.broken)
    if (ids.length > 160) delete this.broken[ids[0]]
    if (l === BULB) {
      g.impacts.juice(p, v, hue, Math.min(1.6, .5 + size * 4))
      g.audio.squelch(p, Math.min(1, .45 + size * 2))
      return { loud: 4, soft: 1 }
    }
    if (l === M.GLOW) {
      this.burst('glass', d, p, v, 5 + size * 30 | 0, size)
      g.audio.smash(p, size > .15)
    } else if (l === M.CERAMIC) {
      this.burst('pale', d, p, v, 5 + size * 26 | 0, size)
      g.audio.smash(p, size > .2)
    } else {
      if (l === M.SIGN || F[k] === HOOP) this.burst('glass', d, at, v, 9, .12)
      if (!face) {
        this.burst('dark', d, (l === M.LAMP || l === M.SIGN) && size > .5 ? at : p, v, 7 + size * 8 | 0,
          Math.min(.4, size))
      }
      if (lit) {
        this.burst('spark', d, at, v, 14, .1)
        g.audio.pop(p)
      } else {
        g.audio.smash(p, true)
      }
    }
    if (face) g.shards.screen(face, v, fat > .05)
    if (l === M.SIGN) {
      const f = g.impacts.find(e, v, h.t + .4)
      if (f) g.impacts.arrive(e, v, f, fat > .05)
    }
    if (l === M.SCREEN) this.dead(d, p)
    if (l === M.LAMP) this.nudge(at, .8, .5, ['swing'])
    if (lit && l === M.LAMP && size > .08 && !g.save.felt.smash) {
      g.save.felt.smash = 1
      g.ui.say('It goes out with a bang. A little more dark, and you made it.', 6)
    }
    return { loud: 11 }
  }

  // A bullet in the padding of a lit pod: the light round it hangs on wires behind there, and four times in ten that is
  // the end of it
  wires(h, v) {
    const d = h.d
    const F = d?.frag
    if (!F) return
    const p = h.p.map((x, i) => x - d.org[i])
    for (let k = 0; k < F.length; k += W) {
      if (F[k] !== HOOP || d.gone.has(k)) continue
      const s = [0, 1, 2].map(i => F[k + 8 + i] - F[k + 5 + i])
      const thin = s[0] < s[2] ? 0 : 2
      if (![0, 1, 2].every(i =>
        p[i] > F[k + 5 + i] - (i === thin ? .5 : 0) && p[i] < F[k + 8 + i] + (i === thin ? .5 : 0)
      )) {
        continue
      }
      if (luck.chance(.4)) {
        const [g, , n0] = this.meshOf(d, k)
        const P = g.attributes.position.array
        const n = (F[k + 3] - n0) * 3
        this.hit([0, 1, 2].map(i => P[n + i] + d.org[i] - v[i] * .1), v, .3, .02)
      }
      return
    }
  }

  dead(d, p) {
    for (const u of d.uses) {
      if (u.t === 'terminal' && Math.hypot(...u.w.map((q, i) => q - p[i])) < 1) {
        u.off = u.shot = 1
      }
    }
  }

  board(d, k) { // all the lines of one sign go out together
    const F = d.frag
    const L = [k]
    for (let i = 0; i < L.length; i++) {
      for (let q = 0; q < F.length; q += W) {
        if (F[q] === M.SIGN && !L.includes(q) && !d.gone.has(q) &&
          [0, 1, 2].every(a => F[q + 5 + a] < F[L[i] + 8 + a] + .06 && F[L[i] + 5 + a] < F[q + 8 + a] + .06))
        {
          L.push(q)
        }
      }
    }
    return L
  }

  isLit(d, k) {
    const [g, , n] = this.meshOf(d, k)
    return g.attributes.mat.array[(d.frag[k + 3] - n) * 4 + 3] > 0
  }

  // the other tubes in the same fitting
  group(d, k) {
    if (d.frag[k] === M.GLOW) return this.glassware(d, k)
    const F = d.frag
    const out = []
    const c = q => [0, 1, 2].map(i => (F[q + 5 + i] + F[q + 8 + i]) / 2)
    const a = c(k)
    const big = Math.max(...[0, 1, 2].map(i => F[k + 8 + i] - F[k + 5 + i])) > .07
    for (let q = 0; q < F.length; q += W) {
      if (F[q] === M.LAMP && !d.gone.has(q) && (q === k || big && Math.hypot(...c(q).map((v, i) => v - a[i])) < .28)) {
        out.push(q)
      }
    }
    return out
  }

  // a flask is what is in it, the glass above that, and a stopper: everything on the same axis that touches
  glassware(d, k) {
    const F = d.frag
    const L = [k]
    const mid = (q, a) => (F[q + 5 + a] + F[q + 8 + a]) / 2
    for (let more = true; more;) {
      more = false
      for (let q = 0; q < F.length; q += W) {
        if ((F[q] === M.GLOW || F[q] === M.CERAMIC) && !L.includes(q) && !d.gone.has(q) &&
          L.some(p =>
            Math.hypot(mid(p, 0) - mid(q, 0), mid(p, 2) - mid(q, 2)) < .012 && F[p + 6] < F[q + 9] + .006 &&
            F[q + 6] < F[p + 9] + .006
          ))
        {
          L.push(q)
          more = true
        }
      }
    }
    return L
  }

  // the red spot that says where he is
  dot(d) {
    const F = d.frag
    const [g] = this.meshOf(d, 0)
    const M4 = g.attributes.mat.array
    const P = q => [0, 1, 2].map(i => (F[q + 5 + i] + F[q + 8 + i]) / 2)
    let on = null
    for (let q = 0; q < F.length; q += W) {
      if (F[q] === PLAN) {
        on = P(q)
        break
      }
    }
    if (on) {
      for (let q = 0; q < F.length; q += W) {
        if (F[q] === M.SIGN && !d.gone.has(q) && M4[F[q + 3] * 4] === M.GLOW && F[q + 9] - F[q + 6] < .04 &&
          Math.hypot(...P(q).map((x, i) => x - on[i])) < 2.6)
        {
          this.blank(d, q, [])
        }
      }
    }
  }

  // How much light the lamps of a room give. was(d) before anything is put out or on, and at the next picture the
  // bounced light is told
  power(d) {
    let s = 0
    for (const l of d.lampsW) {
      if (l.s && !l.own && !l.idle) s += Math.max(...l.c) * (l.r > 5 ? 3 : 1)
    }
    return s
  }

  was(d) {
    this.before ||= new Map()
    if (!this.before.has(d)) this.before.set(d, this.power(d))
  }

  // the lit plan on the wall: what he hits goes dark, and sooner or later a wire goes, and everything with it
  field(d, k, v, at, bar) {
    const g = this.game
    const F = d.frag
    const all = []
    const L = this.broken[d.id] ||= []
    let n = 0
    for (let q = 0; q < F.length; q += W) {
      if (F[q] === PLAN) d.gone.has(q) ? n++ : all.push(q)
    }
    const dead = luck.chance(.06 + n * .05) || all.length < 4
    const key = q => [F[q], ...[0, 1, 2].map(i => +((F[q + 5 + i] + F[q + 8 + i]) / 2).toFixed(3))]
    for (const q of dead ? all : [k]) this.blank(d, q, [])
    if (dead) {
      this.dot(d)
      this.broken[d.id] = L.filter(q => q[0] !== PLAN)
      this.broken[d.id].push([PLAN, 'all'])
      g.audio.pop(at)
    } else {
      L.push(key(k))
      g.audio.pop(at)
    }
    this.burst('spark', d, at, v, dead ? 26 : 9, .1)
    const f = g.impacts.find([0, 1, 2].map(i => at[i] - v[i] * .3), v, .6)
    if (f) g.shards.other(f, v, bar)
    return { loud: 13 }
  }

  // a lit sign, or a ring of light: only what shone goes dark, and the lamp that stood for it
  douse(d, k) {
    // digits and letters on a dark ground are a display: nothing is left on it. The first corners belong to its empty
    // margin
    const F = d.frag
    const [g, , n0] = this.meshOf(d, k)
    const { mat, color } = g.attributes
    const ring = F[k] === HOOP
    for (let n = F[k + 3] - n0; n < F[k + 4] - n0; n++) {
      mat.array[n * 4 + 3] = 0
      if (ring) {
        color.array.set([7, 9, 10], n * 4)
      } else {
        const f = mat.array[n * 4] === M.GLOW ? .1 : .45
        for (let i = 0; i < 3; i++) color.array[n * 4 + i] *= f
      }
    }
    const bg = color.array.subarray((F[k + 3] - n0) * 4, (F[k + 3] - n0) * 4 + 3)
    const hi = Math.max(...bg)
    if (!ring && mat.array[(F[k + 3] - n0) * 4] === M.SIGN && hi < 20 && hi - Math.min(...bg) < 4) {
      const U = g.attributes.uv
      const a = F[k + 3] - n0
      const u = (U.array[a * 2] + U.array[a * 2 + 4]) / 2
      const v = (U.array[a * 2 + 1] + U.array[a * 2 + 5]) / 2
      for (let n = a; n < F[k + 4] - n0; n++) {
        if (mat.array[n * 4] === M.SIGN) {
          U.array[n * 2] = u
          U.array[n * 2 + 1] = v
        }
      }
      U.touch()
    }
    mat.touch()
    color.touch()
    if (!ring && d.room.type === 'corridor') return
    const c = this.world(d, [0, 1, 2].map(i => (F[k + 5 + i] + F[k + 8 + i]) / 2))
    let b = .8
    let L = null
    for (const l of d.lampsW) {
      const q = Math.hypot(...l.p.map((v, i) => v - c[i]))
      if (l.s && l.r <= 7 && q < b) {
        b = q
        L = l
      }
    }
    if (L) {
      L.s = 0
      L.dead = 1
    }
  }

  // a lamp or screen goes dark where it is, china is swept away with its label and lid
  blank(d, k, boxes) {
    const F = d.frag
    if (F[k] === BULB) return this.pluck(d, k)
    if (F[k] === M.SIGN || F[k] === HOOP || F[k] === PLAN) {
      d.gone.add(k)
      return this.douse(d, k)
    }
    d.gone.add(k)
    const [g, i0, n0] = this.meshOf(d, k)
    if (F[k] === M.CERAMIC || F[k] === M.GLOW) {
      this.zero(g.index, F[k + 1] - i0, F[k + 2] - i0)
      if (!i0) boxes.push([0, 1, 2, 3, 4, 5].map(i => F[k + 5 + i] + (i < 3 ? -.012 : .012)))
      return
    }
    const { mat, color } = g.attributes
    for (let n = F[k + 3] - n0; n < F[k + 4] - n0; n++) {
      mat.array[n * 4 + 3] = 0
      if (F[k] === M.LAMP) color.array.set([5, 5, 5], n * 4)
    }
    mat.touch()
    color.touch()
    if (F[k] !== M.LAMP && F[k] !== M.SCREEN) return
    // a long tube: everything that hangs along it
    const c = this.world(d, [0, 1, 2].map(i => (F[k + 5 + i] + F[k + 8 + i]) / 2))
    if (F[k] === M.LAMP && Math.max(...[0, 1, 2].map(i => F[k + 8 + i] - F[k + 5 + i])) > 1.5) {
      for (const l of d.lampsW) {
        if (l.s && !l.own && Math.hypot(...[0, 1, 2].map(i => {
              const x = l.p[i] - d.org[i]
              return Math.max(F[k + 5 + i] - x, 0, x - F[k + 8 + i])
            })) < (l.r > 12 ? 2 : .75))
        {
          l.s = 0
        }
      }
      return
    }
    const own = Math.max(...[0, 1, 2].map(i => F[k + 8 + i] - F[k + 5 + i]))
    let b = F[k] === M.LAMP ? own > .2 ? 1.1 : .75 : .52
    let L = null /* a tube's light hangs up to a metre in front of it */
    for (const l of d.lampsW) {
      const q = Math.hypot(l.p[0] - c[0], l.p[1] - c[1], l.p[2] - c[2]) +
        (l.own ? .4 : 0) /* a robot arm that happens to pass by */
      if (l.s && q < b && !(l.own && own > .5)) {
        b = q
        L = l
      }
    }
    // small lamps that share one light: each takes its part of it
    if (L && F[k] === M.LAMP && own > .2 && own < .5) {
      let all = 0
      let left = 0
      for (let q = 0; q < F.length; q += W) {
        if (F[q] === M.LAMP && Math.abs(Math.max(...[0, 1, 2].map(i => F[q + 8 + i] - F[q + 5 + i])) - own) < .01 &&
          Math.hypot(...[0, 1, 2].map(i => (F[q + 5 + i] + F[q + 8 + i]) / 2 + d.org[i] - L.p[i])) < 1.1)
        {
          all++
          if (!d.gone.has(q)) left++
        }
      }
      if (left) {
        L.full ||= [...L.c]
        L.c = L.full.map(v => v * left / all)
        return
      }
    }
    // a line of light in the wall: with the last piece of it
    if (F[k] === M.LAMP && own > .8) {
      for (const l of d.lampsW) {
        if (l.strip && l.s && !l.dead) {
          let near = 0
          let left = 0
          for (let q = 0; q < F.length; q += W) {
            if (F[q] === M.LAMP && F[q + 8] - F[q + 5] + F[q + 10] - F[q + 7] > .8 && Math.hypot(...[0, 1, 2].map(i => {
                  const x = l.p[i] - d.org[i]
                  return Math.max(F[q + 5 + i] - x, 0, x - F[q + 8 + i])
                })) < 1.6)
            {
              near++
              if (!d.gone.has(q)) left++
            }
          }
          if (near && !left) {
            l.s = 0
            l.dead = 1
          }
        }
      }
    }
    if (L && (F[k] === M.SCREEN || Math.max(...[0, 1, 2].map(i => F[k + 8 + i] - F[k + 5 + i])) > .05)) {
      L.s = 0
    }
  }

  bulbLamp(d, k) {
    let b = 1.6
    let L = null
    for (const l of d.lampsW) {
      if ((l.r > 3 && l.r <= 3.5 || l.r === 9) && (l.s === 1 || l.full)) {
        const q = Math.hypot(...[0, 1, 2].map(i => (d.frag[k + 5 + i] + d.frag[k + 8 + i]) / 2 + d.org[i] - l.p[i]))
        if (q < b) {
          b = q
          L = l
        }
      }
    }
    return L
  }

  // one bulb less on a plant: its light is shared by those that shine, and goes out with the last
  pluck(d, k) {
    const F = d.frag
    const shines = q => {
      const [g, , n0] = this.meshOf(d, q)
      const c = g.attributes.color.array
      const a = (F[q + 3] - n0) * 4
      return g.attributes.mat.array[a] === M.GLOW && Math.max(c[a], c[a + 1], c[a + 2]) > 30
    }
    const lit = shines(k)
    d.gone.add(k)
    const [g, i0] = this.meshOf(d, k)
    this.zero(g.index, F[k + 1] - i0, F[k + 2] - i0)
    const l = lit && this.bulbLamp(d, k)
    if (!l) return
    let left = 0
    let all = 0
    for (let q = 0; q < F.length; q += W) {
      if (F[q] === BULB && shines(q) && this.bulbLamp(d, q) === l) {
        all++
        if (!d.gone.has(q)) left++
      }
    }
    l.full ||= [...l.c]
    l.c = l.full.map(v => v * left / all)
    if (!left) l.s = 0
  }

  sweep(d, B) {
    if (!B.length) return
    const g = d.mesh.geometry
    const P = g.attributes.position.array
    const I = g.index.array
    let any = false
    const inside = (b, v) =>
      P[v] > b[0] && P[v] < b[3] && P[v + 1] > b[1] && P[v + 1] < b[4] && P[v + 2] > b[2] && P[v + 2] < b[5]
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3
      for (const b of B) {
        if (inside(b, a) && inside(b, I[i + 1] * 3) && inside(b, I[i + 2] * 3)) {
          I[i] = I[i + 1] = I[i + 2] = 0
          any = true
          break
        }
      }
    }
    if (any) g.index.touch()
  }

  crateGone(d, c) {
    c.gone = 1
    this.zero(d.mesh.geometry.index, ...c.r)
    d.colliders.fill(-99, c.hit, c.hit + 6)
  }

  // Whatever else the bar meets: the first triangle on the way tells what it is made of
  touch(e, v, max) {
    const g = this.game
    const O = this.R.O
    const A = g.audio
    const L = [...this.live.values()].filter(a => a.m.visible).map(a => a.m)
    for (const d of this.w.collidersNear(e)) {
      if (d.mesh.visible) L.push(d.mesh)
    }
    for (const o of this.w.doors.values()) {
      if (o.mesh?.visible && Math.hypot(o.p[0] - e[0], o.p[2] - e[2]) < 3.5) L.push(o.mesh)
    }
    for (const m of L) m.updateMatrixWorld()
    const h = new Ray(new Vec3(e[0] - O[0], e[1], e[2] - O[2]), new Vec3(...v), max).first(L)
    if (!h) return null
    const p = [h.point.x + O[0], h.point.y, h.point.z + O[2]]
    const im = g.impacts.find(e, v, max)
    const l = im && Math.abs(im.t - h.distance) < .02 ? im.l : h.mesh.geometry.attributes.mat.array[h.corners[0] * 4]
    const of = l === M.CERAMIC && im?.l === l ? im.of : ''
    const k = of ? KIND[of] : kindOf(l)
    const q = p.map((x, i) => x - v[i] * .03)
    const here = this.w.rooms.get(this.w.cur?.id)
    for (const d of this.w.collidersNear(e)) {
      for (const c of d.crates) {
        const o = this.world(d, c.p)
        if (!c.gone && Math.hypot(p[0] - o[0], p[2] - o[2]) < Math.max(c.s[0], c.s[2]) * .72 && p[1] > o[1] - .03 &&
          p[1] < o[1] + c.s[1] + .05 && k === 'wood')
        {
          return this.crate(d, c, o, v, q)
        }
      }
    }
    if (of === 'card' || of === 'plastic') {
      g.impacts.dull(of, p, 1)
    } else if (k === 'iron') {
      A.clang(p, l === M.STEEL ? 1.15 : l === M.GRATE ? 1.7 : l === M.PANEL || of ? .78 : .9,
        l === M.PANEL || of ? .25 : 0)
    } else if (k === 'stone') {
      A.clang(p, 3.4, 1)
    } else if (k === 'glass') {
      A.clang(p, 4, 1)
    } else if (k === 'wood') {
      A.crack(p)
    } else if (l === M.FLESH || l === M.MOSS || l === M.LEAF) {
      A.squelch(p, .7)
    } else {
      A.thud(p)
    }
    if (im) {
      if (im.k === 6 || im.l === M.WATER && im.g.attributes.mat.array[im.i * 4 + 3] >= 132 ||
        im.l === M.CERAMIC && im.g.attributes.mat.array[im.i * 4 + 3] === 6)
      {
        const s = g.shards.other(im, v, true)
        if (s) return s
      }
      g.impacts.arrive(e, v, im, true)
      g.react.hit(im, v, true)
    }
    this.nudge(p, .7, .55)
    return { loud: LOUD[k] }
  }

  crate(d, c, o, v, q) {
    const g = this.game
    g.audio.crack(q)
    c.hp = (c.hp ?? 2) - 1
    this.burst('wood', d, q, v.map(x => -x), 2, .05)
    if (c.hp > 0) return { loud: 10 }
    this.crateGone(d, c)
    this.wake(this.world(d, c.p), Math.max(...c.s) + .1)
    ;(this.broken[d.id] ||= []).push(['c', ...c.p.map(x => +x.toFixed(3))])
    this.burst('wood', d, [o[0], o[1] + c.s[1] / 2, o[2]], v, 13, c.s[0] * .6)
    g.audio.thud(o)
    const n = 300 + d.crates.indexOf(c)
    const k = chanceOf('crate', d.room.seed, n)
    if (k < .62) {
      g.drop(d,
        ['can', 'can', 'bottle', 'battery', 'rounds', 'meds', 'fuse', 'filter', 'coil',
          'gasket'][numberOf('in the crate', d.room.seed, n) % 10], [o[0], o[1] + .015, o[2]], n)
    } else if (!g.save.felt.straw) {
      g.save.felt.straw = 1
      g.ui.say('Straw, and the shape of something that has already been taken out.', 5)
    }
    return { loud: 13 }
  }

  // How high the first thing drawn below a place is. Every loose bit asks for itself, or those that fly past the edge
  // of a table lie down in the air beside it
  below(d, p) {
    const o = d.org
    const h = touch(d, [p[0] - o[0], p[1] - o[1] + .03, p[2] - o[2]], [0, -1, 0], 6)
    if (h) return p[1] + .03 - h[0]
    const [t] = this.w.ray([p[0], p[1] + .03, p[2]], [0, -1, 0], 6)
    return t < 5.9 ? p[1] + .03 - t : o[1]
  }

  // what they lay on is gone
  wake(p, r) {
    for (const k in this.h) {
      for (const a of this.h[k].list) {
        if (a.rest && Math.abs(a.p[0] - p[0]) < r && Math.abs(a.p[2] - p[2]) < r && Math.abs(a.p[1] - p[1]) < r) {
          a.rest = 0
          a.u = [0, 0, 0]
          a.w = 0
        }
      }
    }
  }

  burst(kind, d, p, v, n, spread) {
    if (kind === 'spark') return this.game.impacts.sparks(p, v, n, .8)
    const h = this.h[kind]
    const [down] = this.w.ray([p[0], p[1] + .02, p[2]], [0, -1, 0], 6)
    const floor = down < 5.9 ? p[1] + .02 - down : d.org[1]
    const r = () => luck.f() * 2 - 1
    for (let i = 0; i < n; i++) {
      if (h.list.length >= h.max) h.list.shift()
      const s = kind === 'drop' ? 1.5 : 1.1
      h.list.push({ d, p: p.map((q, j) => q + r() * spread * .5),
        u: [v[0] * s * .6 + r() * s, luck.f() * s + .7, v[2] * s * .6 + r() * s], yaw: r() * 3, ph: r() * 3,
        w: r() * 14, v: 0, id: 0, s: .55 + luck.f() * .9, t: kind === 'drop' ? .5 + luck.f() * .4 : 90, floor })
    }
  }

  // His flashlight went out: what it threw back from walls and floor is still in the average, and has to go with it.
  // Not where the room's own lamps give most of the light: nobody sees it there
  unlit() {
    const w = this.w
    const p = this.game.pl.p
    const far = d => Math.hypot(...[0, 1, 2].map(i => Math.max(d.lo[i] - p[i], 0, p[i] - d.hi[i])))
    for (const d of [...w.rooms.values()].filter(d => (d.id === w.cur?.id || w.visible.has(d.id)) && far(d) < 12).sort((
      a,
      b
    ) => far(a) - far(b)).slice(0, 4)) {
      const s = this.power(d)
      const left = s / (s + TORCH)
      if (left < .7) this.R.light.cut(d.id, d.lo, d.hi, left)
    }
  }

  update(dt) {
    if (this.before?.size) {
      for (const [d, a] of this.before) {
        const b = this.power(d)
        if (this.w.rooms.get(d.id) === d && Math.abs(a - b) > .02 * a) {
          this.R.light.cut(d.id, d.lo, d.hi, b / (a || b))
        }
      }
      this.before.clear()
    }
    for (const a of this.live.values()) {
      const q = a.q
      if (q.kind === 'spin') {
        if (Math.abs(a.v) > .02) {
          a.a += a.v * dt
          a.v *= Math.exp(-dt * (q.name === 'globe' ? .28 : .85))
        } else {
          a.v = 0
        }
      } else if (q.kind === 'swing') {
        const L = q.name === 'lamp' ? 1.1 : 1.5
        if (Math.abs(a.v) + Math.abs(a.a) > .004) {
          a.v += (-9.8 / L * Math.sin(a.a) - a.v * .22) * dt
          a.a += a.v * dt
        } else {
          a.a = a.v = 0
        }
      } else {
        const to = a.s
        const sp = q.kind === 'valve' ? .55 : q.kind === 'tip' ? 2.4 : 3.2
        a.k += Math.sign(to - a.k) * Math.min(Math.abs(to - a.k), dt * sp)
      }
      this.place(a)
    }
    for (const t of this.taps) {
      t.m.visible = t.d.mesh.visible
      t.m.position.set(t.p[0] - this.R.O[0], t.p[1], t.p[2] - this.R.O[2])
      if ((t.n -= dt) < 0) {
        t.n = .45
        this.game.audio.noise(t.p, .05, .6, 2100, .6, 'bandpass', .3, .1)
      }
      t.t -= dt
    }
    this.taps = this.taps.filter(t => t.t > 0 || (this.R.scene.remove(t.m), false))
    this.looks = 10
    for (const k in this.h) {
      const h = this.h[k]
      if (h.list.length) {
        h.list = h.list.filter(a => (a.t -= dt) > 0)
        for (const a of h.list) {
          if (a.rest) continue
          if (a.u[1] > 0 && a.u[1] <= 9.8 * dt && this.looks > 0) {
            this.looks--
            a.floor = this.below(a.d, a.p)
          } /* on its way down now: onto what? */
          a.u[1] -= 9.8 * dt
          if (a.slow) {
            const f = Math.exp(-dt * 9.8 / a.slow)
            const o = a.t * 3.1 + a.o
            a.u[1] *= a.u[1] > 0 ? Math.exp(-dt * 3) : f
            for (const i of [0, 2]) {
              a.u[i] = a.u[i] * Math.exp(-dt * 2.2) + Math.sin(o + i) * a.slow * dt * 2.2
            }
            a.w *= Math.exp(-dt * 1.5)
            a.ph += Math.sin(o * 1.4) * dt * 1.6
          } /* feathers, pages, leaves */
          const n = [a.p[0] + a.u[0] * dt, a.p[1] + a.u[1] * dt, a.p[2] + a.u[2] * dt]
          if (n[1] <= a.floor + .004) {
            // past the edge of the table by now: further down it goes
            if (this.looks <= 0) continue
            this.looks--
            const y = this.below(a.d, [n[0], Math.max(a.p[1], a.floor + .004), n[2]])
            if (y < a.floor - .008) {
              a.floor = y
              a.p = n
              a.ph += a.w * dt
              continue
            }
            a.floor = y
            n[1] = a.floor + .004
            a.u[1] *= -.28
            a.u[0] *= .5
            a.u[2] *= .5
            a.w *= .4
            if (Math.abs(a.u[1]) < .35) {
              a.rest = 1
              a.ph = 0
            }
          }
          a.p = n
          a.ph += a.w * dt
        }
      } else if (!h.g.instanceCount) continue
      h.sync(this.R.O)
    }
  }
}
