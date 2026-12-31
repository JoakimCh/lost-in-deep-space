// The arm on the ceiling rail (ship/rail.js). It goes along its rail, stops, and shines its eye on things as if it were
// counting them. When somebody walks in, that is more interesting.
import { Vec3 } from '../lib/maths.js'
import { Mesh } from '../lib/things.js'
import { Geo } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { PIECES, LINK, DROP, LIMBS, TOOLS, JOBS, ARM, TIP } from '../ship/rail.js'
import { ITEMS } from './ui.js'
import { Dice, numberOf, luckOf } from '../lib/chance.js'

const luck = luckOf('rail robots')
const V = (...a) => new Vec3(...a)
const Z = V(0, 0, 1)
const NAME = { bots: 'Repair arm', surgery: 'Surgeon' }

const SAID = {
  bots: ['HELD TOGETHER BY HABIT. It means the robot on the table, probably.',
    'It turns the welder away from you before it turns to you.',
    'It holds a small screw up to the light, and puts it back where it was.'],
  surgery: ['It folds both hands before it looks at you.', 'NO APPOINTMENT. YOU MAY WAIT. There is one chair.',
    'It looks at the way you hold your arm, then at the table, then at you again. It does not insist.',
    'INSTRUMENTS: CLEAN. PATIENTS: NONE. It says it the way one reads a list.']
}

const SAY = ['STOCK COUNT. PLEASE HOLD STILL.', 'ITEM: ONE PERSON. SHELF: NONE. It thinks about that for a while.',
  'It looks at your shoes, then at the floor behind you, then at your shoes.',
  'It comes down until its eye is level with yours, and stays there. You are the first to blink.',
  'EVERYTHING IS WHERE IT WAS LEFT. It does not sound pleased about it.',
  'It tilts its head one way. You tilt yours. It tilts the other way.']

export class RailArms {
  constructor(game) {
    const { R, w } = Object.assign(this, { game, R: game.R, w: game.w })
    this.list = []
    w.listeners.push((e, d) => {
      if (e === 'load') {
        this.add(d)
      } else {
        this.list = this.list.filter(a =>
          a.d !== d || ([...a.m, ...a.hands.flatMap(h => h.m)].forEach(m => R.scene.remove(m)), this.off(a), false)
        )
      }
    })
  }

  shape(key, f) {
    return (this.shapes ||= new Map()).get(key) || (() => {
      const g = new Geo(new Dice(360 + this.shapes.size))
      g.solid = false
      g.dirt = 10
      f(g)
      const q = toGeometry(g.finish())
      this.shapes.set(key, q)
      return q
    })()
  }

  add(d) {
    if (!d.rail) return
    this.geo ||= PIECES.map((f, i) => {
      const g = new Geo(new Dice(340 + i))
      g.solid = false
      g.dirt = 10
      f(g)
      return toGeometry(g.finish())
    })
    const wp = p => V(...p.map((v, i) => v + d.org[i]))
    const m = this.geo.map(q => {
      const m = new Mesh(q, this.R.mat)
      m.visible = false
      this.R.scene.add(m)
      return m
    })
    const A = wp(d.rail.a)
    const B = wp(d.rail.b)
    const n = B.clone().sub(A)
    const L = n.length()
    n.divideScalar(L)
    const own = luckOf('rail arm', d.room.seed)
    const u = own.r(0, L)
    const a = {
      d,
      luck: own,
      m,
      A,
      n,
      L,
      u,
      v: 0,
      to: u,
      st: 'rest',
      t: own.r(0, 3),
      bored: 0,
      met: 0,
      shy: 0,
      eye: V(),
      look: V(),
      alongX: Math.abs(n.x) > .5,
      key: d.id + ':arm',
      hands: (JOBS[d.rail.job] || []).map((tool, i) => ({ s: i ? 1 : -1, tool, t: 0, at: null, tip: null,
        m: [['upper', LIMBS[0]], ['fore', LIMBS[1]], [tool, TOOLS[tool]]].map(([k, f]) => {
          const q = new Mesh(this.shape(k, f), this.R.mat)
          q.visible = false
          this.R.scene.add(q)
          return q
        }) })
      )
    }
    a.eye.copy(A).addScaledVector(n, u).add(V(0, -.6, 0))
    a.look.copy(a.eye).add(V(0, -1, 0))
    this.list.push(a)
    this.pick(a)
  }

  base(a, u = a.u) {
    return a.A.clone().addScaledVector(a.n, u).add(V(0, -DROP, 0))
  }

  // in a robot bay mostly the robot on the table. Elsewhere the next thing to look at: something in reach of the rail,
  // with nothing in the way of the arm
  pick(a) {
    a.mending = 0
    if (a.d.rail.mend && a.luck.chance(.8)) {
      const p = V(...a.d.rail.mend.map((v, i) => v + a.d.org[i]))
      a.mending = 1
      a.to = Math.max(0, Math.min(a.L, p.clone().sub(a.A).dot(a.n) + a.luck.r(-.15, .15)))
      a.aim = p.clone().add(V(a.luck.r(-.08, .08), -.02, a.luck.r(-.08, .08)))
      a.goal = p.clone().add(V(a.luck.r(-.16, .16), a.luck.r(.2, .3), a.luck.r(-.16, .16)))
      a.st = 'go'
      return
    }
    a.to = a.luck.r(0, a.L)
    const b = this.base(a, a.to)
    const s = a.luck.chance(.5) ? 1 : -1
    const r = a.luck.r(.15, .75) * s
    const side = a.alongX ? V(0, 0, r) : V(r, 0, 0)
    a.goal = b.clone().add(side).add(V(0, -a.luck.r(.35, .8), 0))
    a.aim = a.goal.clone().add(side.multiplyScalar(1.1)).add(V(a.luck.r(-.3, .3), -.8, a.luck.r(-.3, .3)))
    if (this.w.solid([a.goal.x, a.goal.y, a.goal.z], .16, a.goal.y - .16, a.goal.y + .16, []).length) {
      a.goal = b.add(V(0, -.4, 0))
    }
    a.st = 'go'
  }

  hurt(a) {
    a.shy = 18
    a.bored = 30
    a.to = Math.hypot(...['x', 'z'].map(k => this.base(a, 0)[k] - this.game.pl.p[k === 'x' ? 0 : 2])) > a.L / 2
      ? 0
      : a.L
    a.st = 'shy'
    this.game.audio.tone([...a.eye], .06, .3, 900, 420, 'square', .4)
  }

  struck(e, d, max) {
    for (const a of this.list) {
      const v = a.eye.clone().sub(V(...e))
      const t = v.dot(V(...d))
      if (t > 0 && t < max && v.lengthSq() - t * t < .035) {
        this.hurt(a)
        return t
      }
    }
    return 0
  }

  see(see) {
    for (const a of this.list) {
      if (!a.shy) {
        see([a.eye.x, a.eye.y, a.eye.z], 1.9, .3, () => {
          const s = this.game.save
          const gift = !s.taken[a.key]
          return { label: NAME[a.d.rail.job] || 'Stockkeeper',
            sub: gift && a.bored > 1.5 ? 'It is holding something out to you' : 'It is looking at you', f: () => {
              this.game.audio.chirp([...a.eye])
              a.bored = Math.min(a.bored, 5)
              if (gift && a.bored > 1.5) {
                s.taken[a.key] = 1
                const k = ['battery', 'fuse', 'can', 'coil', 'meds', 'filter'][numberOf('gift', a.d.room.seed) % 6]
                this.game.give(k)
                return this.game.ui.say(
                  `${
                    ITEMS[k][0]
                  }. It must have come from the top of a shelf, right at the back.\nSOMEBODY SHOULD USE THIS, it says.`,
                  7
                )
              }
              const L = SAID[a.d.rail.job] || SAY
              this.game.ui.say(luck.pick(L), 6)
            } }
        })
      }
    }
  }

  off(a) {
    const L = a.d.lampsW
    const i = L?.indexOf(a.lamp) ?? -1
    if (i >= 0) L.splice(i, 1)
  }

  update(dt) {
    const G = this.game
    const P = G.pl.p
    const O = this.R.O
    const A = G.audio
    const his = V(P[0], P[1] + G.pl.h, P[2])
    for (const a of this.list) {
      const on = this.w.visible.has(a.d.id)
      for (const m of a.m) m.visible = on
      for (const h of a.hands) {
        for (const m of h.m) m.visible = on
      }
      const far = Math.hypot(a.eye.x - P[0], a.eye.z - P[2])
      if (far > 26) {
        this.off(a)
        continue
      }
      const here = this.w.cur?.id === a.d.id
      const u0 = Math.max(0, Math.min(a.L, his.clone().sub(a.A).dot(a.n)))
      const across = this.base(a, u0).setY(0).distanceTo(his.clone().setY(0))
      a.t -= dt
      a.shy = Math.max(0, a.shy - dt)
      let goal
      let aim
      let sp = .55
      if (here && !a.shy && across < 2.6 && a.bored < 24) { // him
        a.bored += dt
        const b = this.base(a, u0)
        const v = b.clone().sub(his).setY(0)
        const l = v.length()
        if (l < .25) v.copy(a.n).multiplyScalar(u0 > a.L / 2 ? -1 : 1)
        v.normalize()
        a.to = Math.max(0, Math.min(a.L, u0 + (l < .7 ? (u0 > a.L / 2 ? -.75 : .75) : 0)))
        goal = his.clone().addScaledVector(v, .82)
        if (l < .7) goal = his.clone().addScaledVector(a.n, (u0 > a.L / 2 ? -1 : 1) * .82)
        goal.y = Math.max(a.d.org[1] + 1.35, his.y + .06 + .03 * Math.sin(G.t * 1.7))
        aim = his
        sp = .95
        a.st = 'him'
        if (!a.met && far < 2.2) {
          a.met = 1
          A.chirp([...a.eye])
        }
        // it does not care for a lamp in the eye
        if (G.lampOn && G.save.lamp > 0 && G.beamHits([...a.eye])) {
          aim = his.clone().add(V(a.n.z * .9, -.7, -a.n.x * .9))
          a.bored += dt
        }
      } else {
        if (!here || across > 4) {
          a.bored = Math.max(0, a.bored - dt * .5)
          if (far > 7) a.met = 0
        }
        if (a.st === 'him') this.pick(a)
        if (a.st === 'shy' && !a.shy) this.pick(a)
        if (a.shy) {
          const b = this.base(a)
          goal = b.clone().addScaledVector(a.n, .2).add(V(0, -.24, 0))
          aim = goal.clone().add(V(0, -1, 0))
          sp = 1.6
        } else if (Math.abs(a.u - a.to) > .03) {
          const b = this.base(a)
          goal = b.add(V(0, -.5, 0)).addScaledVector(a.n, .22)
          aim = goal.clone().add(V(0, -1, 0)).addScaledVector(a.n, Math.sign(a.to - a.u) * .7)
        } else {
          if (a.st === 'go') {
            a.st = 'work'
            a.t = a.luck.r(4, 9)
            this.servo(a, far)
          }
          goal = a.goal
          aim = a.mending ? a.aim : a.aim.clone().add(V(Math.sin(G.t * .8) * .34, 0, Math.cos(G.t * .63) * .34))
          if (a.mending && this.w.powered(a.d.id) && !a.shy) {
            a.arc = (a.arc ?? 1) - dt
            if (a.arc < 0) {
              a.arc = a.luck.chance(.3) ? a.luck.r(1.2, 3) : a.luck.r(.08, .22)
              if (on && far < 16) {
                const at = a.hands.find(h => h.tool === 'welder')?.tip || a.aim
                if (a.d.rail.job === 'surgery') continue
                G.impacts.sparks([...at], [a.luck.r(-.5, .5), 1, a.luck.r(-.5, .5)], 3, .5)
                A.noise([...at], .05, .09, 3200, 1.2, 'bandpass', .3, .02)
              }
            }
          }
          if (a.t < 0) {
            this.pick(a)
            this.servo(a, far)
          }
        }
      }
      const dx = a.to - a.u
      const want = Math.sign(dx) * Math.min(sp, Math.abs(dx) * 2.4)
      a.v += (want - a.v) * Math.min(1, dt * 3.5)
      a.u = Math.max(0, Math.min(a.L, a.u + a.v * dt))
      const b = this.base(a)
      const step = goal.clone().sub(a.eye)
      const l = step.length()
      const k = Math.min(1, dt * 2.6)
      if (l > .001) a.eye.addScaledVector(step, Math.min(k, dt * 1.5 / l))
      a.look.lerp(aim, Math.min(1, dt * 4))
      const v = a.eye.clone().sub(b)
      const reach = LINK[0] + LINK[1] - .02
      const d = Math.max(.2, Math.min(reach, v.length()))
      v.normalize()
      a.eye.copy(b).addScaledVector(v, d)
      if (!on) {
        this.off(a)
        continue
      }
      const q = (d * d + LINK[0] ** 2 - LINK[1] ** 2) / (2 * d)
      const h = Math.sqrt(Math.max(0, LINK[0] ** 2 - q * q))
      const side = a.pole ||= a.n.clone()
      const want2 = a.n.clone().multiplyScalar(a.u > a.L / 2 ? 1 : -1).add(V(0, .12, 0))
      side.lerp(want2, Math.min(1, dt * 2))
      const pole = side.clone().addScaledVector(v, -side.dot(v))
      if (pole.lengthSq() < .01) pole.set(v.z, 0, -v.x)
      pole.normalize()
      const elbow = b.clone().addScaledVector(v, q).addScaledVector(pole, h)
      const lo = v => v.clone().sub(V(O[0], 0, O[2]))
      const [car, up, fore, head] = a.m
      car.position.copy(lo(b)).add(V(0, DROP, 0))
      car.rotation.y = a.alongX ? 0 : Math.PI / 2
      up.position.copy(lo(b))
      up.quaternion.setFromUnitVectors(Z, elbow.clone().sub(b).normalize())
      fore.position.copy(lo(elbow))
      fore.quaternion.setFromUnitVectors(Z, a.eye.clone().sub(elbow).normalize())
      head.position.copy(lo(a.eye))
      head.lookAt(lo(a.look))
      a.tilt = (a.tilt || 0) + ((a.st === 'him' ? Math.sin(G.t * .55) * .45 : 0) - (a.tilt || 0)) * Math.min(1, dt * 2)
      head.rotateZ(a.tilt)
      if (a.hands.length) this.work(a, b, dt, lo)
      const f = a.look.clone().sub(a.eye).normalize()
      const z = a.d.lampsW.find(l => l !== a.lamp)
      a.lamp ||= { p: [0, 0, 0], c: [.62, .58, .46], s: 1, r: 4.5, lo: z?.lo || a.d.lo, hi: z?.hi || a.d.hi, i: 0,
        own: 1 }
      a.lamp.p = [...a.eye.clone().addScaledVector(f, .22)]
      if (!a.d.lampsW.includes(a.lamp)) a.d.lampsW.push(a.lamp)
      if (Math.abs(a.v) > .15 && (a.hum = (a.hum || 0) - dt) < 0 && far < 9) {
        a.hum = .5
        A.tone([...b], .018, .6, 150 + Math.abs(a.v) * 90, 150 + Math.abs(a.v) * 90, 'triangle', .3, .15)
      }
    }
  }

  // The two hands. At work each goes to a place on the table, or to the tray, and stays a moment. When somebody comes
  // near they are folded and held still, tools down
  work(a, b, dt, lo) {
    const R = a.d.rail
    const busy = a.st === 'work' && a.mending && this.w.powered(a.d.id)
    const T = p => V(...p.map((v, i) => v + a.d.org[i]))
    const across = V(a.n.z, 0, a.n.x)
    for (const h of a.hands) {
      const foot = b.clone().addScaledVector(a.n, h.s * .12)
      h.t -= dt
      if (h.t < 0 || !h.at) {
        const tray = R.tray && a.luck.chance(.35)
        const p = T(tray ? R.tray : R.mend)
        h.t = a.luck.r(1.4, 4.5)
        h.at = p.addScaledVector(a.n, h.s * a.luck.r(.03, tray ? .2 : .16)).addScaledVector(across, a.luck.r(-.12, .12))
          .add(V(0, a.luck.r(0, .02), 0))
        h.lean = a.luck.r(.1, .3)
      }
      const tip = busy
        ? h.at.clone().add(V(0, Math.sin(this.game.t * 2.1 + h.s) * .008, 0))
        : foot.clone().addScaledVector(a.n, h.s * .1).add(V(0, -.95, 0))
      const from = busy ? tip.clone().add(V(0, 1, 0)).addScaledVector(a.n, h.s * h.lean) : tip.clone().add(V(0, 1, 0))
      h.tip ||= foot.clone().add(V(0, -.95, 0))
      h.dir ||= V(0, -1, 0)
      const step = tip.clone().sub(h.tip)
      const l = step.length()
      if (l > .001) h.tip.addScaledVector(step, Math.min(1, dt * 3, dt * .7 / l))
      h.dir.lerp(tip.clone().sub(from).normalize(), Math.min(1, dt * 4)).normalize()
      const hand = h.tip.clone().addScaledVector(h.dir, -TIP)
      const v = hand.clone().sub(foot)
      const d = Math.max(.3, Math.min(ARM[0] + ARM[1] - .02, v.length()))
      v.normalize()
      hand.copy(foot).addScaledVector(v, d)
      h.tip.copy(hand).addScaledVector(h.dir, TIP)
      const q = (d * d + ARM[0] ** 2 - ARM[1] ** 2) / (2 * d)
      const out = Math.sqrt(Math.max(0, ARM[0] ** 2 - q * q))
      const pole = a.n.clone().multiplyScalar(d < 1.2 ? (a.u > a.L / 2 ? -1 : 1) : h.s)
      pole.addScaledVector(v, -pole.dot(v)).normalize()
      ;(h.pole ||= pole.clone()).lerp(pole, Math.min(1, dt * 3))
      const side = h.pole.clone().addScaledVector(v, -h.pole.dot(v))
      if (side.lengthSq() < .01) side.copy(across)
      side.normalize()
      const elbow = foot.clone().addScaledVector(v, q).addScaledVector(side, out)
      const [up, fore, tool] = h.m
      up.position.copy(lo(foot))
      up.quaternion.setFromUnitVectors(Z, elbow.clone().sub(foot).normalize())
      fore.position.copy(lo(elbow))
      fore.quaternion.setFromUnitVectors(Z, hand.clone().sub(elbow).normalize())
      tool.position.copy(lo(hand))
      tool.quaternion.setFromUnitVectors(Z, h.dir)
    }
  }

  servo(a, far) {
    if (far < 9) this.game.audio.tone([...a.eye], .025, .3, 380, 560, 'triangle', .3, .06)
  }
}
