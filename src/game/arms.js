// Old guns, loud and scarce to feed, and a crowbar that is neither. Their shapes and numbers are in ship/guns.js. All
// of them are heard by everything around.
import { Vec3, Quat, Euler, Mat4 } from '../lib/maths.js'
import { Mesh, Group } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { GUNS, LOOK, WRIST, ELBOW, MAG, PORT, SIGHT, LEFT, gunGeo, magGeo, held, left } from '../ship/guns.js'
import { toGeometry } from '../render/shape.js'
import { Brass } from './brass.js'
import { touch } from './crawl.js'
import { loading, check } from './reload.js'
import { Dice, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('arms')
// places along the crowbar, seen from the grip: the bend, the claw, the bar, the hand, the foot
const BAR = [[0, .475, -.05], [0, .43, -.125], [0, .3, 0], [0, .08, -.01], [0, -.19, -.01]]

// Three blows. b: drawn back, h: landed, each as three metres and three turns; t: when it starts down, when it lands,
// when it is back; hard: how much it does
const BLOWS = [
  // down across, from the right
  { b: [0, .0135, .027, .34, 0, 0], h: [-.055, .05, -.1, -.9, .3, .38], t: [.08, .15, .48], hard: 1, f: 1 },
  // back again, from the left
  { b: [-.26, .03, .02, .2, .25, 1.15], h: [.05, .05, -.13, -1.05, -.3, -.7], t: [.13, .21, .56], hard: 1.05, f: 1.15 },
  // over the head, with his weight behind it
  { b: [-.13, .3, .1, 1.05, 0, .12], h: [-.17, -.02, -.17, -1.3, .2, .2], t: [.19, .28, .72], hard: 1.45, f: .8 }
]

const RANK = ['mp7', 'mac', 'beretta', 'colt'] // best first

// a hand whose thumb side points along y and whose arm goes off along z
const basis = (y, z) => {
  const Y = new Vec3(...y).normalize()
  const Z = new Vec3(...z)
  const X = new Vec3().crossVectors(Y, Z).normalize()
  Z.crossVectors(X, Y)
  return new Quat().setFromRotationMatrix(new Mat4().makeBasis(X, Y, Z))
}

export { GUNS, gunGeo }

const geoOf = f => {
  const g = new Geo(new Dice(6))
  g.solid = false
  g.dirt = 22
  f(g)
  return toGeometry(g.finish())
}

export class Arms {
  constructor(R, w, pl, audio, game) {
    // ads: how far the sights are up, 0 to 1
    Object.assign(this, { R, w, pl, audio, game })
    this.view = new Group()
    this.view.rotation.order = 'YXZ'
    R.scene.add(this.view)
    this.m = {}
    this.sl = {}
    this.mg = {}
    this.clips = {}
    this.lh = {}
    this.brass = new Brass(game)
    this.ads = 0
    const puff = c => {
      const g = new Geo(new Dice(4))
      g.solid = false
      g.set(c ? M.FLESH : M.LAMP, c ? [1, .35, .25] : [1, .6, .25], { ex: 1, rust: 0, grow: 0 })
      for (let i = 0; i < 9; i++) {
        g.blob(...[0, 0, 0].map(() => g.rng.r(-1, 1)), .16, .16, .16, 5, .2)
      }
      return toGeometry(g.finish())
    }
    const gs = [puff(0), puff(1)]
    this.puffs = Array.from({ length: 8 }, (_, i) => {
      const m = new Mesh(gs[i & 1], R.mat)
      m.visible = false
      m.t = 0
      R.scene.add(m)
      return m
    })
    this.pi = 0
    this.cool = 0
    this.kick = 0
    this.flash = 0
    this.re = 0
    this.up = 0
    this.held = false
    this.sw = [0, 0]
    R.preShadow = () => {
      this.vis = this.view.visible
      this.view.visible = false
    }
    R.postShadow = () => {
      this.view.visible = this.vis
    }
  }

  shape(k) { // made the first time it is held: which finish it has came with the one he found
    if (!GUNS[k].melee) after(() => this.audio.arm(k), 40)
    const n = (this.game.save.finish ||= {})[k] || 0
    const mesh = f => {
      const m = new Mesh(geoOf(g => {
        g.low = this.R.t.low
        f(g)
      }), this.R.mat)
      m.rest = [3, 1, 5]
      m.frustumCulled = false
      m.visible = false
      this.view.add(m)
      return m
    }
    this.m[k] = mesh(g => {
      gunGeo(k, g, n, 'body')
      held(k, g, GUNS[k].melee && 'hand')
    })
    if (GUNS[k].melee) this.fore = mesh(g => held(k, g, 'arm'))
    if (!GUNS[k].melee) {
      this.clips[k] = [mesh(g => magGeo(k, g, n)), k === 'mp7' && mesh(g => magGeo(k, g, n, 1))]
      this.fit(k, this.drum(k))
    }
    if (LEFT[k]) this.lh[k] = mesh(g => left(k, g))
    if (GUNS[k].slide || GUNS[k].pull) this.sl[k] = mesh(g => gunGeo(k, g, n, 'slide'))
  }

  get cur() {
    return this.game.save.gun
  }
  owned() {
    return Object.keys(GUNS).filter(k => this.game.save.mag[k] !== undefined)
  }
  // Every gun has magazines of its own: what is in his pockets for it is save.inv.r_<gun>
  spare(k) {
    return this.loose(k) + this.drums(k) * 50
  }
  loose(k) {
    return this.game.save.inv['r_' + k] || 0
  }
  // drums in his pockets, wound and full. Each is used once: it cannot be filled by hand
  drums(k) {
    return k === 'mp7' ? this.game.save.inv.drum || 0 : 0
  }
  drum(k) {
    return k === 'mp7' && !!this.game.save.drumin
  } // one is in the gun

  // which of the two is seen in the gun or in his hand
  fit(k, big) {
    const C = this.clips[k]
    if (!C) return
    const M = C[big && C[1] ? 1 : 0]
    if (this.mg[k] && this.mg[k] !== M) this.mg[k].visible = false
    this.mg[k] = M
    if (k === 'mp7') this.big = !!big
  }

  cap(k) {
    return this.drum(k) ? 50 : GUNS[k].mag
  }
  left(k) {
    return GUNS[k].melee ? 1 : this.game.save.mag[k] + this.spare(k)
  }

  // Which gun a magazine lying about belongs to, some seldom. It does not ask what he carries: a loading machine
  // presses it over (loader.js)
  kind(seed) {
    return ['beretta', 'colt', 'beretta', 'mac', 'beretta', 'colt', 'mp7', 'beretta', 'colt',
      'mac'][(seed / 7 | 0) % 10]
  }

  // how full it is
  some(k, seed) {
    const m = GUNS[k].mag
    return Math.ceil(m * (.45 + (seed % 12) / 20))
  }

  // Which one he would reach for: the best that has something to shoot, loaded or in his pocket, and the bar when
  // nothing has. n: how many rounds it takes to be worth it
  best(n = 10) {
    const s = this.game.save
    const L = RANK.filter(k => s.mag[k] !== undefined && this.left(k) > 0)
    return L.find(k => this.left(k) >= n) || L.sort((a, b) => this.left(b) - this.left(a))[0] ||
      (s.mag.crowbar !== undefined ? 'crowbar' : undefined)
  }

  // away with this one, out with that one: `next` is on its way while the old one goes down
  put(k) {
    if (k === this.cur) {
      this.next = undefined
      return
    }
    this.next = k
    this.act = null
    this.re = 0
    this.wait = 0
    this.aiming = false
    this.audio.noise(null, .1, .16, 700, .8, 'bandpass', .15, .04, 420)
    if (!this.cur) this.swap()
  }

  swap() {
    this.game.save.gun = this.next
    this.next = undefined
    this.up = 0
    this.fresh = 1
    this.clicks = this.enough = 0
    this.was = this.held
    this.swing = undefined
    if (this.cur) this.audio.clunk(this.pl.p)
    this.hud()
  }

  // It has gone dead in his hand: load it, or take the next one that has something in it, and in the end the bar
  empty() {
    const s = this.game.save
    if (!this.cur || GUNS[this.cur].melee || s.mag[this.cur] > 0) return
    if (this.spare(this.cur) > 0) return this.reload()
    const k = this.best(1)
    if (k) this.put(k)
  }

  // The next of those that are of any use, the best one first. He knows which ones are empty and leaves them where they
  // are
  cycle() {
    const o = this.owned()
    const b = this.best()
    if (!o.length) {
      return this.game.ui.say(
        'Your hands are empty. Security posts kept an armoury, and any workshop may have left a crowbar.'
      )
    }
    const now = this.next === undefined ? this.cur : this.next
    const L = [b,
      ...[...RANK, 'crowbar'].filter(k => k !== b && this.game.save.mag[k] !== undefined && this.left(k) > 0), null]
      .filter(k => k !== undefined)
    if (!b && !now) return this.game.ui.say('Every gun you carry is empty.')
    this.put(L[(L.indexOf(now || null) + 1) % L.length])
  }

  gain(k, seed = 0) {
    const s = this.game.save
    if (s.mag[k] === undefined) {
      ;(s.finish ||= {})[k] = seed % LOOK[k].length
      for (const m of this.clips[k] || []) {
        if (m) {
          this.view.remove(m)
          m.geometry.dispose()
        }
      }
      delete this.clips[k]
      delete this.mg[k]
      for (const M of [this.m, this.sl, this.lh]) {
        if (M[k]) {
          this.view.remove(M[k])
          M[k].geometry.dispose()
          delete M[k]
        }
      }
    }
    if (GUNS[k].melee) {
      const had = s.mag[k] !== undefined
      if (!had) {
        s.mag[k] = 1
        s.gun = k
        this.up = 0
        this.hud()
      }
      return !had
    }
    if (s.mag[k] !== undefined) {
      this.game.give('r_' + k, this.some(k, seed))
      return false
    }
    s.mag[k] = GUNS[k].mag
    ;(s.cocked ||= {})[k] = 0
    this.fresh = 1
    this.act = null
    this.re = 0
    s.gun = k
    this.up = 0
    this.hud()
    return true
  }

  lose(k) { // out of his hands: it lies somewhere now (pack.js)
    const s = this.game.save
    delete s.mag[k]
    if (s.cocked) delete s.cocked[k]
    if (k === 'mp7') s.drumin = 0
    if (this.next === k) this.next = undefined
    if (s.gun === k) {
      s.gun = null
      this.act = null
      this.re = this.wait = 0
      this.aiming = false
      this.swing = undefined
    }
    this.hud()
  }

  reload() {
    const s = this.game.save
    const k = this.cur
    const G = GUNS[k]
    if (!G || G.melee || this.re > 0 || this.next !== undefined ||
      s.mag[k] >= this.cap(k) && !(this.drums(k) && !this.drum(k)))
    {
      return
    }
    if (this.drum(k) && s.mag[k] > 0) {
      return this.game.ui.say('There is still something in the drum. When it is out, it is out.', 3)
    }
    if (!this.spare(k)) {
      this.audio.hammer()
      return this.game.ui.say('Nothing left for this one.', 2)
    }
    // cold, hurt or drunk hands do it badly; steady ones now and then, but never twice running
    const bad = (s.drunk > 40 ? .35 : 0) + (s.warmth < 30 ? .25 : 0) + (s.health < 35 ? .2 : 0)
    const out = !s.cocked?.[k]
    const L = ['twice', 'scrape', 'drop', ...(out ? ['slip'] : [])]
    const how = luck.chance(this.botch ? bad : bad + .2) ? luck.pick(L) : 'clean'
    this.botch = how !== 'clean'
    this.how = how
    const big = this.drums(k) > 0
    this.act = loading(k, G.reload + (out ? .3 : 0) + (big ? .25 : 0), out, big && how === 'drop' ? 'twice' : how,
      luck.chance(.4), out && s.mag[k] < 1)
    this.act.big = big
    this.act.on = 0
    this.re = this.act.t
    this.clicks = 0
  }

  // one press raises the sights, the next lowers them
  aim() {
    const G = GUNS[this.cur]
    if (this.game.paused || this.game.sit || !G || G.melee) return this.aiming = false
    this.aiming = !this.aiming
    this.audio.noise(null, .05, .12, 900, .8, 'bandpass', .1, .03)
  }

  world(v) {
    return new Vec3(...v).applyQuaternion(this.view.quaternion).add(this.view.position)
  }

  thrown(v, spread = 0) {
    const q = new Vec3(...v.map(a => a + (luck.f() - .5) * spread)).applyQuaternion(this.view.quaternion)
    return [q.x + this.pl.v[0], q.y, q.z + this.pl.v[2]]
  }

  abs(q) {
    const O = this.R.O
    return [q.x + O[0], q.y, q.z + O[2]]
  }

  drop() { // the empty magazine falls out of the gun and stays on the floor
    const k = this.cur
    const M = this.mg[k]
    if (!M) return
    if (!M.free) {
      const c = M.geometry.centred()
      M.free = c.geometry
      M.mid = c.mid
    }
    const m = new Mesh(M.free, this.R.mat)
    m.rest = [3, 1, 5]
    const at = this.world([M.mid.x + M.position.x, M.mid.y + M.position.y, M.mid.z + M.position.z])
    this.brass.magazine(this.abs(at), this.thrown(MAG[k].down.map(v => v * .6), .3), m, this.view.quaternion)
  }

  // the weapon button held down: sights up until it is let go. With empty hands he takes the best he has first. false:
  // nothing to aim with
  raise(on) {
    this.want = on
    if (!on) {
      this.aiming = false
      return
    }
    if (!this.cur && this.next === undefined) {
      const k = this.best()
      if (!k) return this.cycle()
      this.put(k)
      return
    }
    const G = GUNS[this.next ?? this.cur]
    if (G && !G.melee && this.next === undefined && !this.aiming) this.aim()
    return !!G && !G.melee
  }

  // The left hand in the gun's own frame. Each place is a point and which way hand and arm point
  place(h, k, m) {
    const L = LEFT[k]
    const P = new Vec3()
    const low = k === 'mp7' && this.big ? .088 : 0
    const up = () => basis([0, 1, 0], [0, 0, 1])
    const G = GUNS[k]
    if (h === 'fore') return [P.set(...L.fore), up()]
    if (h === 'off') return [P.set(-.17, -.36, .06), basis([.25, 1, 0], [-.2, 0, 1])]
    if (h === 'gone') return [P.set(-.06, -.24, .03), basis([.5, 1, 0], [-.3, 0, 1])]
    if (h === 'over' || h === 'back' || h === 'off2') {
      const back = h === 'over' ? 0 : (G.slide || G.pull) * (h === 'back' ? 1 : 1.6)
      return [P.set(L.bolt[0] - (h === 'off2' ? .012 : 0), L.bolt[1] + (h === 'off2' ? .02 : 0), L.bolt[2] + back),
        basis([.3, .1, .75], [-.72, -.35, .45])]
    }
    if (h === 'under' || h === 'slap') {
      return [P.set(L.foot[0], L.foot[1] - low - (h === 'slap' ? .008 : .05), L.foot[2] + .004),
        basis([.15, 1, -.1], [-.25, 0, 1])]
    }
    const D = MAG[k].down
    const q = m || [.1, 0, 0, 0]
    const lift = Math.min(.062, q[0] + L.well - L.foot[1] - .008)
    return [
      P.set(L.foot[0] + D[0] * q[0] + q[1], L.foot[1] - low + D[1] * q[0] + q[2] + lift,
        L.foot[2] + D[2] * q[0] + q[3]),
      basis([.08, 1, -.1], [-.25, 0, 1])
    ]
  }

  play(dt, G, k) { // one picture of loading or cocking
    const A = this.act
    const s = this.game.save
    A.on += dt
    if (A.free) {
      this.re = 0
    } else {
      this.re = Math.max(0, A.t - A.on)
    }
    while (A.ev.length && A.ev[0][0] <= A.on) {
      const e = A.ev.shift()[1]
      if (e === 'fall' || e === 'lose') {
        const q = this.last || [0, 0, 0, 0]
        this.stow(k, q)
        this.drop()
        if (e === 'fall') {
          if (this.drum(k)) s.drumin = 0
          this.fit(k, A.big)
        }
      }
      if (e === 'in') {
        if (A.big) {
          s.inv.drum--
          s.inv['r_' + k] = this.loose(k) + s.mag[k]
          s.mag[k] = 50
          s.drumin = 1
        } else {
          const n = Math.min(this.cap(k) - s.mag[k], this.loose(k))
          s.mag[k] += n
          s.inv['r_' + k] -= n
        }
        this.hud()
      }
      if (e === 'forward') (s.cocked ||= {})[k] = 1
      this.audio.gun(e === 'lose' ? 'slip' : e, k)
    }
    const m = A.get('m', A.on)
    const q = m && m[0] && (m[1] ? m[0].map((v, i) => v + (m[1][i] - v) * m[2]) : m[0])
    this.mg[k].visible = !!q
    if (q) {
      this.last = q
      this.stow(k, q)
    }
    const [a, b, x] = A.get('h', A.on)
    const pa = this.place(a, k, q)
    const pb = this.place(b, k, q)
    this.lh[k].position.copy(pa[0].lerp(pb[0], x))
    this.lh[k].quaternion.copy(pa[1].slerp(pb[1], x))
    const g = A.get('g', A.on)
    const l = A.get('s', A.on)
    this.pose = g[0].map((v, i) => v + (g[1][i] - v) * g[2])
    this.back = l[0] + (l[1] - l[0]) * l[2]
    if (A.on >= A.t) {
      this.act = null
      this.re = 0
    }
  }

  stow(k, q) {
    const D = MAG[k].down
    this.mg[k].position.set(D[0] * q[0] + q[1], D[1] * q[0] + q[2], D[2] * q[0] + q[3])
  }

  hud() {
    const s = this.game.save
    this.game.ui.ammo(GUNS[this.cur]?.melee ? [] : this.cur ? [s.mag[this.cur], this.spare(this.cur)] : null,
      this.owned().length > 0)
  }

  puff(p, flesh) {
    let m = this.puffs[(this.pi = (this.pi + 2) % 8) + (flesh ? 1 : 0)]
    m.at = p
    m.t = flesh ? .28 : .12
    m.t0 = m.t
    m.visible = true
    m.rotation.set(luck.f() * 6, luck.f() * 6, 0)
  }

  // How unsteady he is, 0 and up, everything added together: drink, withdrawal, no sleep, illness, wounds, cold, and
  // his own feet
  get shaky() {
    const s = this.game.save
    const P = this.pl
    const r = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)))
    const I = s.ill
    return 1.5 * r(s.drunk || 0, 15, 100) + 1.2 * (this.game.booze.shake || 0) + .8 * r(s.rest, 40, 0) +
      (I ? .8 * r(I.v, 5, 80) : 0) + .5 * r(s.health, 40, 5) + .5 * r(s.warmth, 30, 0) +
      .5 * r(P.moving || 0, .3, 3.7) + (P.gnd ? 0 : .8)
  }

  // How far from the middle a shot can go, in radians: the gun's own part, wider the faster he fires, and that of his
  // hands. Crouching and aiming take both down, together to a seventh
  spread(k) {
    return (GUNS[k].spread * (1 + this.kick * 6) + .022 * this.shaky) * (this.pl.crouch ? .6 : 1) * (1 - .75 * this.ads)
  }

  shoot() {
    const s = this.game.save
    const k = this.cur
    const G = GUNS[k]
    if (!G || this.cool > 0 || this.re > 0 || this.game.paused || this.up < .7 || this.next !== undefined) {
      return
    }
    if (G.melee) {
      this.blow = this.since < 1.3 ? (this.blow + 1) % 3 : luck.f() * 2 | 0
      const B = BLOWS[this.blow]
      this.since = 0
      this.cool = Math.max(G.gap, B.t[2] - .02)
      this.swing = 0
      this.struck = false
      return this.audio.whoosh(B.f)
    }
    if (s.mag[k] < 1 && this.spare(k)) {
      if (!(this.wait > 0)) this.wait = .05
      return
    }
    if (s.mag[k] < 1) {
      this.cool = .24 + luck.f() * .1
      this.kick = Math.max(this.kick, .12)
      this.audio.hammer()
      this.clicks = (this.clicks || 0) + 1
      if (this.clicks >= (this.enough ||= 2 + luck.f() * 2 | 0)) {
        this.wait = .3
        this.cool = .8
        this.enough = 0
      } else {
        this.wait = 1.2
      }
      return
    } /* nothing left for this one at all: a dead click or two before he believes it */
    if (this.act) {
      this.act = null
      this.back = 0
    }
    const P = this.pl.p
    const e = [P[0], P[1] + this.pl.h, P[2]]
    const sp = this.spread(k)
    const d0 = this.pl.dir()
    const j = () => (luck.f() + luck.f() - 1) * sp
    const d = [d0[0] + j(), d0[1] + j(), d0[2] + j()]
    const L = Math.hypot(...d)
    for (let i = 0; i < 3; i++) d[i] /= L
    if (this.glass(e, d0)) return
    const back = this.game.panes.shot(e, d)
    const [wall, n] = this.w.ray(e, d, 40)
    back()
    s.mag[k]--
    this.cool = (G.auto ? Math.max(this.cool, -this.dt) : 0) + G.gap /* the rest of the wait carries over */
    this.game.shards.shot(e, d, wall + .7)
    const B = this.game.brood
    const W = this.game.weavers
    const help = this.game.ui.touch ? .035 : .004
    const h = this.creature(e, d, wall, help)
    const bug = this.game.insects.aim(e, d, h ? h.t - .5 : wall + .06, help * .6)
    const wild = this.game.gore.aim(e, d, bug ? bug.t : h ? h.t : wall + .06, help)
    if (wild) {
      this.beyond(this.lands(e, d, wall, n), d, k)
      this.game.gore.hit(wild, d, k)
    } else if (bug) {
      this.beyond(this.lands(e, d, wall, n), d, k)
      this.squash(bug, d, true)
    } else if (h) {
      this.wound(h, e, d, k)
    } else if (this.toys(e, d, wall, k)) {
    } else if (this.game.railarms.struck(e, d, wall)) {
      this.audio.clang(P, 1.6, .5)
    } else if (wall < 40) {
      const g = this.game
      const p = e.map((v, i) => v + d[i] * (wall - .05))
      g.parts.hit(e, d, wall + .15, .02) || this.beyond(this.lands(e, d, wall, n), d, k)
    }
    this.audio.shot(k, this.late)
    this.game.insects.scare(P, 7)
    this.game.uproar = Math.max(this.game.uproar || 0, 1)
    B.hear(P, G.noise)
    W.hear(P, G.noise)
    for (const r of this.game.fauna.rats.list) {
      if (r.st !== 'flee') {
        r.st = 'flee'
        r.tg = r.home
      }
    }
    this.kick = Math.min(1.6, this.kick + (G.auto ? .45 : 1))
    this.pl.pitch = Math.min(1.5, this.pl.pitch + G.kick * (1 - .35 * this.ads) * (.6 + luck.f() * .6))
    this.pl.yaw += (luck.f() - .5) * G.kick * .6
    this.flash = .045
    this.glow = 4.5 + luck.f() * 6.5 /* no two alike, so rapid fire flickers */
    if (G.muzzle) {
      this.game.impacts.muzzle(this.abs(this.world([0, G.muzzle[0], G.muzzle[1]])), this.pl.dir(),
        k === 'colt' ? 1.25 : k === 'mp7' ? .8 : 1)
    }
    this.brass.shell(this.abs(this.world(PORT[k])), this.thrown([1.9, 1.5, .5], .9),
      k === 'colt' ? 1.2 : k === 'mp7' ? .92 : 1)
    this.hud()
    if (s.mag[k] < 1) {
      if (this.spare(k)) {
        this.wait = .18 /* he has counted, and changes it with one still up the spout: no click, and nothing to cock */
      } else {
        ;(s.cocked ||= {})[k] = 0
        this.clicks = this.enough = 0
        this.cool = Math.max(this.cool, .16)
      }
    }
  }

  // what moves by itself or rolls: robots, balls, billiards. true: it stopped the bullet
  toys(e, d, wall, k) {
    const g = this.game
    const b = g.robots.struck(e, d, wall)
    if (b) {
      g.robots.hit(b.b, d, e.map((q, i) => q + d[i] * b.t), k === 'mac' || k === 'mp7' ? 1 : 1.25)
      return true
    }
    return !!g.balls.struck(e, d, wall) || !!g.parlour.shot(e, d, wall)
  }

  // no creature in the way: the wall, or what stands in front of it
  lands(e, d, wall, n, k = this.cur) {
    const g = this.game
    const h = g.impacts.find(e, d, Math.min(40, wall + 1.6))
    const v = h && h.g.attributes.mat.array[h.i * 4 + 3]
    if (!h) {
      const r = g.w.rooms.get(g.w.cur?.id)
      if (n && r?.room.port) {
        g.shards.hull(e.map((q, i) => q + d[i] * wall), typeof n[0] === 'number' ? n : [0, 0, 1], r)
      }
      return null
    }
    if (h.k === 6 || h.l === M.WATER && v >= 132 || h.l === M.CERAMIC && v === 6) {
      g.shards.other(h, d)
      return null
    }
    h.tank = g.react.bottled(h, d, k)
    g.impacts.arrive(e, d, h)
    g.react.hit(h, d)
    g.parts.wires(h, d)
    g.wicks.snuff(h.p, .3)
    return h
  }

  // On through whatever it came out of (game/react.js): a door, a crate, a cupboard, and whoever stands behind it
  beyond(h, d, k, power, depth = 0) {
    const g = this.game
    const q = g.react.through(h, d, k, power)
    if (!q || depth > 4) return
    const back = g.panes.shot(q.e, q.d)
    const [wall, n] = this.w.ray(q.e, q.d, 30)
    back()
    const c = this.creature(q.e, q.d, wall, .01)
    if (c) {
      this.wound(c, q.e, q.d, k, q.k)
      return
    }
    if (wall >= 30) return
    const met = g.parts.hit(q.e, q.d, wall + .15, .02)
    if (met && !met.soft) return /* the bulb of a plant stops nothing */
    this.beyond(this.lands(q.e, q.d, wall, n), q.d, k, q.power, depth + 1)
  }

  creature(e, d, wall, help) {
    const g = this.game
    const h0 = g.brood.aim(e, d, wall + .1, help)
    const h1 = g.weavers.aim(e, d, h0 ? h0.t - 1.1 : wall, help) || h0
    return g.walkers.aim(e, d, h1 ? h1.t : wall, help) || h1
  }

  wound(h, e, d, k, f = 1) {
    const g = this.game
    const p = e.map((v, i) => v + d[i] * (h.t - .15))
    this.puff(p, 1)
    this.audio.thud(p)
    if (h.kind === 'weaver') g.gore.spider(p, d, .3)
    h.kind === 'egg'
      ? g.brood.pop(h.a)
      : (h.kind === 'walker' ? g.walkers : h.kind === 'weaver' ? g.weavers : g.brood).hurt(h.a,
        GUNS[k].dmg * f * (h.t > 18 ? .6 : 1) * (h.head ? 1.9 : 1), this.pl.p, h.head)
  }

  // The muzzle is right at a pane: he knocks it out with the gun first, and the next shot goes through the hole. true:
  // he is at it
  glass(e, d) {
    const g = this.game
    if (this.jab) {
      if (!this.was && this.jab.t > 0) this.jab.again = 1
      return true
    }
    const [wall] = this.w.ray(e, d, 1.1)
    const k = wall < .95 && g.panes.meets(e, d, 1, wall)
    const l = !k && g.shards.aim(e, d, .95)
    if (!(k && g.panes.of(k.o, k.h)[0] < 2) && !l) return false
    this.jab = { t: 0, k, l, d }
    this.act = null
    this.audio.whoosh(1.2)
    return true
  }

  butt(dt) { // back, the muzzle through it, and out again
    const j = this.jab
    const g = this.game
    const T = .13
    const E = .42
    j.t += dt
    if (j.t > T && !j.done) {
      j.done = 1
      if (j.k) {
        g.panes.shatter(j.k.o, j.k.h, j.d)
      } else {
        g.shards.lid(j.l, j.d, true)
      }
      this.kick = .7
      g.brood.hear(this.pl.p, 20)
      g.weavers.hear(this.pl.p, 20)
    }
    const f = j.t < .05
      ? -j.t / .05 * .3
      : j.t < T
      ? -.3 + 1.3 * (j.t - .05) / (T - .05)
      : Math.max(0, 1 - (j.t - T) / (E - T)) ** 1.5
    if (j.t > E) {
      this.jab = null
      this.cool = 0
      if (this.held || j.again) {
        this
          .shoot() /* one click only knocks the pane out (owner). He shoots right after it if the trigger is still held, or was pulled again meanwhile */
      }
      return [0, 0, 0, 0, 0, 0]
    }
    return [-.07 * f, .02 * f, -.24 * f, -.14 * f, .1 * f, -.18 * f]
  }

  squash(bug, d, shot) {
    const s = this.game.save
    const I = this.game.insects
    if (shot && (bug.h === I.spiders || bug.h === I.hang)) {
      this.game.gore.spider([...bug.a.p], d, .16 + .07 * bug.a.s * (bug.h === I.hang ? .4 : 1))
    }
    I.kill(bug, d)
    if ((bug.h === this.game.insects.spiders || bug.h === this.game.insects.hang) && !s.felt.spider) {
      s.felt.spider = 1
      this.game.ui.say('It drops, and folds up. It had not done you any harm.', 6)
    }
  }

  // The bar arrives. What it meets decides the sound, and whether it survives
  strike() {
    const G = GUNS.crowbar
    const g = this.game
    const P = this.pl.p
    const e = [P[0], P[1] + this.pl.h, P[2]]
    const d = this.pl.dir()
    const A = this.audio
    const [wall] = this.w.ray(e, d, G.melee)
    const at = t => e.map((v, i) => v + d[i] * t)
    const h0 = g.brood.aim(e, d, wall + .15, .16)
    const h1 = g.weavers.aim(e, d, h0 ? h0.t - 1.1 : wall - .3, .14) || h0
    const h = g.walkers.aim(e, d, Math.min(G.melee + .15, h1 ? h1.t : wall), .1) || h1
    const wild = !h && g.gore.aim(e, d, Math.min(G.melee, wall + .1), .1)
    if (wild) {
      this.kick = 1
      A.thud(at(wild.t))
      return g.gore.hit(wild, d, 'crowbar')
    }
    const bug = g.insects.aim(e, d, h ? h.t - .5 : wall + .08, .075)
    if (bug) {
      this.kick = 1
      A.thud(at(bug.t))
      return this.squash(bug, d)
    }
    if (h) {
      this.puff(at(h.t - .15), 1)
      A.thud(at(h.t))
      g.shake = Math.max(g.shake, .15)
      this.kick = 1
      return h.kind === 'egg'
        ? g.brood.pop(h.a)
        : (h.kind === 'walker' ? g.walkers : h.kind === 'weaver' ? g.weavers : g.brood).hurt(h.a,
          G.dmg * BLOWS[this.blow || 0].hard, P)
    }
    {
      const b = g.robots.struck(e, d, Math.min(1.9, wall + .2), .06)
      if (b) {
        this.kick = 1
        g.shake = Math.max(g.shake, .1)
        return g.robots.hit(b.b, d, at(b.t), .7)
      }
    }
    if (g.railarms.struck(e, d, 1.9)) {
      this.kick = 1
      A.clang(at(1), 1.6, .5)
      return g.ui.say('It snatches itself up under the ceiling and goes to the far end of its rail.', 5)
    }
    if (g.balls.struck(e, d, Math.min(G.melee, wall + .2), true)) {
      this.kick = 1
      return
    }
    const l = g.shards.aim(e, d, G.melee)
    const hit = g.panes.strike(e, d, G.melee, wall) || l && g.shards.lid(Object.assign(l, { bar: 1 }), d) ||
      g.parts.hit(e, d, Math.min(G.melee, wall + .15), .07) || g.parts.touch(e, d, G.melee)
    if (!hit) return
    this.kick = 1
    g.shake = Math.max(g.shake, .08)
    g.brood.hear(P, hit.loud)
    g.weavers.hear(P, hit.loud)
    g.insects.scare(at(1), 2.5)
    for (const r of g.fauna.rats.list) {
      if (r.st !== 'flee') {
        r.st = 'flee'
        r.tg = r.home
      }
    }
  }

  // The blow comes out of the wrist: the hand cocks back, snaps over and follows through, while the elbow stays about
  // where it was and the forearm only follows
  // how far the deepest of these places (seen from the eye) is inside what stands there: colliders for doors and such,
  // and what is really drawn
  sunk(pts, c) {
    const R = this.R
    const w = this.w
    const o = [c.position.x + R.O[0], c.position.y, c.position.z + R.O[2]]
    const D = w.rooms.get(w.cur?.id)
    const q = D?.mesh && [o[0] - D.org[0], o[1] - D.org[1], o[2] - D.org[2]]
    let deep = 0
    for (const p of pts) {
      const L = p.length()
      const v = p.clone().applyQuaternion(c.quaternion).divideScalar(L)
      const d = [v.x, v.y, v.z]
      const m = L + .025
      let [t, n] = w.ray(o, d, m)
      if (!n) t = m
      const h = q && touch(D, q, d, t)
      if (h) t = Math.min(t, h[0])
      deep = Math.max(deep, m - t)
    }
    return deep
  }

  wield(dt, c) {
    const t = this.swing
    const ease = x => x * x * (3 - 2 * x)
    const B = BLOWS[this.blow || 0]
    const [T0, T1, T2] = B.t
    const back = t === undefined ? 0 : t < T0 ? ease(t / T0) : t < T1 ? 1 - (t - T0) / (T1 - T0) : 0
    const hit = t === undefined || t < T0
      ? 0
      : t < T1
      ? ((t - T0) / (T1 - T0)) ** 1.4
      : 1 - ease(Math.min(1, (t - T1) / (T2 - T1)))
    const way = i => B.b[i] * back + B.h[i] * hit
    const tall = c.aspect < 1
    const low = 1 - this.up
    const b = this.pl.bob
    const mv = Math.min(1, this.pl.moving / 3)
    const V = (...a) => new Vec3(...a)
    const Q = (x, y, z) => new Quat().setFromEuler(new Euler(x, y, z))
    const p0 = V(tall ? .12 : .22, -.27, -.5)
    const q0 = Q(-.22, .25, .1)
    const base = V(Math.cos(b) * .008 * mv, -low * .4 + Math.abs(Math.sin(b)) * .008 * mv, 0)
    const m = this.m.crowbar
    this.view.position.copy(c.position).add(base.applyQuaternion(c.quaternion))
    this.view.quaternion.copy(c.quaternion)
    // Close to something he takes it in: nearer, lower and upright. What is still too far out after that, a blow too,
    // stops against it
    const put = (p, q, L = BAR) => L.map(a => V(...a).applyQuaternion(q).add(p))
    const want = Math.min(1, this.sunk(put(p0, q0), c) / .26)
    const k = this.tuck = (this.tuck || 0) +
      (want - (this.tuck || 0)) * Math.min(1, dt * (want > (this.tuck || 0) ? 14 : 5))
    const p = p0.clone().add(V(way(0) + k * .03, way(1) - k * .15, way(2) + this.kick * .025 + k * .26))
    const q = Q(-.22 + way(3) + this.kick * .12 + k * .32, .25 + way(4), .1 + way(5))
    const over = k > .02 || hit > .05 ? Math.min(.34, this.sunk(put(p, q), c)) : 0
    this.off = Math.max(over, (this.off || 0) * Math.exp(-dt * 9))
    p.z += this.off
    m.position.copy(p)
    m.quaternion.copy(q)
    const wrist = V(...WRIST).applyQuaternion(q).add(p)
    const elbow = V(...ELBOW).applyQuaternion(q0).add(p0).add(p.clone().sub(p0).multiplyScalar(.45)).add(
      V(hit * .015, hit * .1, 0)
    )
    const rest = V(...ELBOW).sub(V(...WRIST)).applyQuaternion(q0).normalize()
    const turn = new Quat().setFromUnitVectors(rest, elbow.sub(wrist).normalize())
    this.fore.quaternion.copy(turn.multiply(q0))
    this.fore.position.copy(wrist).sub(V(...WRIST).applyQuaternion(this.fore.quaternion))
  }

  update(dt) {
    // as many as fit into one picture, or a slow phone would make all guns equally fast
    const s = this.game.save
    const k = this.cur
    const G = GUNS[k]
    const R = this.R
    const c = R.camera
    this.dt = Math.min(.1, dt)
    this.cool -= dt
    this.flash -= dt
    this.kick *= Math.exp(-dt * 9)
    if (this.held && G && (G.auto || !this.was || this.held === 2 && this.cool < (G.melee ? 0 : -.08))) {
      this.shoot()
      if (G.auto) {
        for (let i = 1; i < 4 && this.cool <= 0 && s.mag[k] > 0 && this.cur === k && this.up >= .7; i++) {
          this.late = i * G.gap
          const n = s.mag[k]
          this.shoot()
          this.late = 0
          if (s.mag[k] === n) break
        }
      }
    }
    /* 2: a finger on the glass, which goes on by itself with every weapon */ this.was = this.held
    this.since = (this.since ?? 9) + dt
    if (this.game.dead) this.next = undefined
    if (this.jab && (!G || G.melee || this.next !== undefined || this.game.dead)) {
      this.jab = null
    }
    if (this.next !== undefined && (this.up < .1 || this.pl.swim)) return this.swap()
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.empty()
    this.pose = null
    this.back = 0
    if (this.act && !(this.act && G && !G.melee)) this.act = null
    if (this.fresh && this.up > .75 && G) {
      this.fresh = 0
      if (!G.melee) {
        if (s.mag[k] < 1) {
          this.empty()
        } else if (!s.cocked?.[k]) {
          this.act = check(k)
          this.act.on = 0
          this.re = this.act.t
        } /* the first time he takes it out. After that it stays cocked, until it has gone dead */
      }
    }
    if (this.want && G && !G.melee && !this.aiming && this.next === undefined && this.up > .3 && !(this.re > 0)) {
      this.aim()
    }
    // otherwise the lamp has already measured it
    if (G && !this.game.lampOn) {
      const P = this.pl.p
      const [t, n] = this.w.ray([P[0], P[1] + this.pl.h, P[2]], this.pl.dir(), 3)
      this.game.wallT = n ? t : 9
    }
    // the sights come up to the eye: steadier, narrower, slower. Not while he loads, sits or stands with his nose to a
    // wall
    {
      if (this.aiming && (!G || G.melee || this.game.sit)) this.aiming = false
      const on = this.aiming && !(this.re > 0) && this.up > .8 && (this.game.wallT ?? 9) > .5 ? 1 : 0
      const was = this.ads
      this.ads += (on - this.ads) * Math.min(1, dt * 11)
      if (this.ads < .003) this.ads = 0
      if (this.ads || was) {
        const wide = c.aspect > 1 ? 70 : 84
        c.fov = wide * (1 - (k === 'mp7' ? .36 : .26) * this.ads)
        c.updateProjectionMatrix()
        if (!this.game.sit) this.pl.fine = this.ads > .5 ? .62 : 0
        this.game.ui.sights(this.ads > .6 ? k : '')
      }
    }
    this.up += ((G && !this.pl.swim && !this.pl.climb && this.next === undefined ? 1 : 0) - this.up) *
      Math.min(1, dt * (this.next === undefined ? 7 : 13))
    if (G && !this.m[k]) this.shape(k)
    for (const M of [this.m, this.sl, this.mg, this.lh]) {
      for (const q in M) M[q].visible = q === k
    }
    if (G && !G.melee) {
      if (this.act) {
        this.play(dt, G, k)
      } else {
        if (k === 'mp7' && this.big !== this.drum(k)) this.fit(k, this.drum(k))
        this.stow(k, [0, 0, 0, 0])
        const L = this.lh[k]
        const h = LEFT[k].fore
        L.visible = !!h
        if (h) {
          L.position.set(...h)
          L.quaternion.identity()
        }
      }
    }
    if (this.fore) this.fore.visible = !!G?.melee
    if (this.sl[k]) {
      this.sl[k].position.z = this.act
        ? (G.slide || G.pull) * this.back
        : !G.slide
        ? 0
        : G.slide * (s.mag[k] < 1 && !s.cocked?.[k] ? 1 : Math.max(0, 1 - Math.abs((G.gap - this.cool) / .035 - 1)))
    }
    this.view.visible = !!G
    if (G) { // hangs off the camera; tips up when a wall is close
      const near = this.jab ? 0 : Math.max(0, 1 - ((this.game.wallT ?? 9) - .35) / .5)
      const b = this.pl.bob
      const mv = Math.min(1, this.pl.moving / 3)
      const low = 1 - this.up
      const g = this.jab ? this.butt(dt) : this.pose || [0, 0, 0, 0, 0, 0]
      const tall = c.aspect < 1
      const off = new Vec3(G.at?.[0] * (tall ? .55 : 1) + Math.cos(b) * .008 * mv,
        (G.at?.[1] || 0) - low * .3 - near * .03 + Math.abs(Math.sin(b)) * .008 * mv - Math.sin(R.time * 1.3) * .002,
        (G.at?.[2] || 0) + this.kick * .05 + near * .12)
      const A = this.ads * this.ads * (3 - 2 * this.ads)
      off.x += g[0]
      off.y += g[1]
      off.z += g[2]
      if (A) {
        off.lerp(
          new Vec3(Math.cos(b) * .0012 * mv,
            -SIGHT[k][0] + Math.sin(R.time * 1.3) * .0004 + Math.abs(Math.sin(b)) * .0015 * mv,
            SIGHT[k][1] + this.kick * .035),
          A
        )
      }
      off.applyQuaternion(c.quaternion)
      this.view.position.copy(c.position).add(off)
      this.view.quaternion.copy(c.quaternion).multiply(
        new Quat().setFromEuler(
          new Euler(this.kick * .16 * (1 - A * .7) + near * .9 - low * .5 + g[3], .035 * (1 - A) + g[4], g[5])
        )
      )
    }
    if (G?.melee && this.swing !== undefined) {
      const t = this.swing += dt
      const B = BLOWS[this.blow].t
      if (t > B[1] - .01 && !this.struck) {
        this.struck = true
        this.strike()
      }
      if (t > B[2]) this.swing = undefined
    }
    if (G?.melee) this.wield(dt, c)
    this.game.react.light()
    if (this.flash > 0 && G?.muzzle) {
      const p = c.position
      const d = this.pl.dir()
      const B = 1e5
      const e = [p.x + R.O[0], p.y, p.z + R.O[2]]
      const f = Math.max(.05, Math.min(.7, this.w.ray(e, d, 1.1)[0] - .3)) /* never inside the wall he stands at */
      R.extra({ p: [e[0] + d[0] * f, e[1] + d[1] * f - .05, e[2] + d[2] * f], c: [1, .68, .34], i: this.glow, r: 16,
        k: 99, brief: 1, lo: [-B, -B, -B], hi: [B, B, B] })
    }
    this.brass.update(dt)
    for (const m of this.puffs) {
      if (m.visible) {
        m.t -= dt
        if (m.t <= 0) {
          m.visible = false
        } else {
          const q = 1 - m.t / m.t0
          m.position.set(m.at[0] - R.O[0], m.at[1] - q * q * .1, m.at[2] - R.O[2])
          m.scale.setScalar((m.t0 > .2 ? .05 : .02) + q * (m.t0 > .2 ? .13 : .06))
        }
      }
    }
  }
}
