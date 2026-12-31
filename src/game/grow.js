// Growing things. A seed box takes one plant; it needs water now and then, and simply waits when it is dry: nothing
// here ever dies of neglect.
// save.plots[key] = { k: kind, g: hours grown, t: when that was reckoned, w: when it was last watered, n: times picked
// }. Shown as separate small meshes.
import { Mesh } from '../lib/things.js'
import { Geo, M, curve } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { diceFor, chanceOf, numberOf } from '../lib/chance.js'

export const MOIST = 22 // hours one watering lasts

// name, hours to ripe, how many to pick, again: where it goes on from after picking (0: pulled up)
export const SEEDS = {
  radish: { name: 'Radish', h: 15, n: 2, again: 0, ripe: 'Pull the radishes',
    got: ['Two radishes, hot enough to make your eyes water. It could be that.',
      'They come up with a small sound, like a kiss.'] },
  bean: { name: 'Beans', h: 24, n: 3, again: .55, ripe: 'Pick the beans',
    got: ['Beans. You eat the first one standing there. It snaps.',
      'A pocketful. More flowers are already on the way.'] },
  tomato: { name: 'Tomato', h: 30, n: 3, again: .6, ripe: 'Pick the tomatoes',
    got: ['It is warm from the lamp. It smells of something you have no word for any more. Green, perhaps.',
      'Three, red all the way round. You turned them yourself, every day you were here.'] },
  strawberry: { name: 'Strawberries', h: 34, n: 2, again: .6, ripe: 'Pick the strawberries',
    got: ['You had forgotten that food could do this.', 'You leave the smallest one, for whoever.'] },
  sunflower: { name: 'Sunflower', h: 36, n: 0, again: 1, ripe: 'Sunflower',
    got: ['It has turned to face the door. You decide that this is on your account.',
      'Somebody has swept up the petals and left them in a little heap.',
      'You stand face to face for a while. Neither of you has anything to add.'] },
  snowdrop: { name: 'Snowdrops', h: 20, n: 0, again: 1, ripe: 'Snowdrops',
    got: ['White, and very small, and not at all impressed by a hundred and eighty years.',
      'They nod when you breathe out.'] }
}

export const KINDS = Object.keys(SEEDS)
export const keyOf = u => u.room.id + ':' + Math.round(u.p[0] * 4) + ',' + Math.round(u.p[2] * 4)

// bring one plant up to date
export function tend(p, now) {
  const until = Math.min(now, p.w + MOIST)
  p.g = Math.min(SEEDS[p.k].h, p.g + Math.max(0, until - p.t))
  p.t = now
  return p
}

// What has seeded itself. It needs nobody: always wet, and it grows back after it was picked. Only a picked one is
// written down
export function wild(u, s) {
  const S = s.plots ||= {}
  const k = keyOf(u)
  if (S[k]) {
    S[k].w = s.hours
    return S[k]
  }
  const h = chanceOf('wild plant', u.room.room.seed, u.n)
  const D = SEEDS[u.wild]
  return { k: u.wild, g: Math.min(D.h, D.h * (h < .55 ? 1 : h) + s.hours * .8), t: s.hours, w: s.hours, v: s.hours,
    n: 0 }
}

export const stage = p => {
  const f = p.g / SEEDS[p.k].h
  return f >= 1 ? 4 : f > .62 ? 3 : f > .32 ? 2 : f > .1 ? 1 : 0
}

export const STAGE = ['just planted', 'coming up', 'putting out leaves', 'in flower', 'ready']

function build(kind, st, seed) {
  const r = diceFor('plant', seed)
  const g = new Geo(r)
  const L = [.42, .72, .28]
  const O = { rust: 0, grow: 0 }
  const s = [0, .25, .62, .9, 1][st]
  g.solid = false
  g.dirt = 6
  const leaf = (p, a, up, len, w, droop = .8) =>
    g.set(M.LEAF, L.map(v => v * r.r(.8, 1.2)), O).leaf(p, [Math.cos(a), up, Math.sin(a)], len, w, droop, 4, .5)
  const blob = (p, q, c, lay = M.CERAMIC) =>
    g.set(lay, c, { ...O, ex: lay === M.CERAMIC ? 2 : 0 }).blob(...p, q, q, q, 10, .03)
  // turned earth, and a label
  g.set(M.DIRT, [.7, .62, .55], O)
  for (let i = 0; i < 7; i++) {
    g.blob(r.r(-.11, .11), -.002, r.r(-.07, .07), .012, .007, .012, 6, .2)
  }
  g.set(M.TIMBER, [1.9, 1.7, 1.4], O).slab(-.135, -.02, .05, -.11, .075, .054, .001)
  if (!st) return toGeometry(g.finish())
  if (kind === 'radish') {
    for (const x of [-.06, .06]) {
      for (let i = 0; i < 3 + st; i++) {
        leaf([x, 0, 0], i * 2.4 + x * 9, 2, .16 * s, .055 * s, 1)
      }
      if (st > 2) blob([x, .002, 0], st === 4 ? .024 : .014, [.95, .13, .22])
    }
  } else if (kind === 'snowdrop') {
    for (let i = 0; i < 5; i++) {
      const x = r.r(-.09, .09)
      const z = r.r(-.05, .05)
      const h = r.r(.14, .2) * s
      for (let q = 0; q < 3; q++) leaf([x, 0, z], i + q * 2.1, 4, h * .95, .012, .5)
      if (st > 2) {
        const a = r.r(0, 6)
        const e = [x + Math.cos(a) * .03, h * 1.02, z + Math.sin(a) * .03]
        g.set(M.LEAF, L, O).tube(
          curve([[x, 0, z], [x, h, z], [x + Math.cos(a) * .015, h * 1.12, z + Math.sin(a) * .015], e], 8),
          .0022,
          4
        )
        g.set(M.CERAMIC, [1.2, 1.2, 1.15], { ...O, ex: 2 })
        for (let q = 0; q < 3; q++) {
          g.blob(e[0] + Math.cos(q * 2.09) * .005, e[1] - .014, e[2] + Math.sin(q * 2.09) * .005, .006, .014, .006, 6,
            0)
        }
      }
    }
  } else if (kind === 'strawberry') {
    for (let i = 0; i < 5 + st * 3; i++) {
      const a = i * 2.4
      const q = .11 * s * r.r(.7, 1.2)
      const e = [Math.cos(a) * q, .05 * s + r.r(.02, .06) * s, Math.sin(a) * q * .7]
      g.set(M.LEAF, L, O).tube([[0, 0, 0], [e[0] * .5, e[1] * .8, e[2] * .5], e], .002, 4)
      for (const b of [-.8, 0, .8]) leaf(e, a + b, .5, .052 * s, .042 * s, .6)
    }
    if (st > 2) {
      for (let i = 0; i < 4; i++) {
        const a = .5 + i * .72
        const e = [Math.cos(a) * .125, st === 4 ? .014 : .085, Math.sin(a) * .05 + .035]
        if (st === 4) {
          g.set(M.CERAMIC, [1, .09, .07], { ...O, ex: 2 }).blob(...e, .015, .019, .015, 9, .06)
        } else {
          for (let q = 0; q < 5; q++) {
            blob([e[0] + Math.cos(q * 1.257) * .007, e[1], e[2] + Math.sin(q * 1.257) * .007], .005, [1.2, 1.2, 1.1])
          }
        }
      }
    }
  } else if (kind === 'sunflower') {
    const h = .5 * s
    g.set(M.LEAF, L.map(v => v * .8), O).tube(curve([[0, 0, 0], [.012, h * .5, 0], [0, h, .01]], 8), .007 * s + .002, 7)
    for (let i = 0; i < 2 + st * 2; i++) {
      leaf([.008, h * (.15 + i * .1), 0], i * 2.4, .7, .15 * s, .1 * s, .9)
    }
    if (st > 2) {
      g.push().move(0, h, .02).rotX(st === 4 ? .12 : -.6)
      const R = st === 4 ? .052 : .024
      g.set(M.DIRT, [1.6, 1, .6], O).blob(0, 0, 0, R, R, .016, 14, .04)
      if (st === 4) {
        for (const k of [0, 1]) {
          for (let i = 0; i < 17; i++) {
            const a = i * .3696 + k * .18
            g.set(M.LEAF, [4, 2.4 - k * .3, .15], O).leaf([Math.cos(a) * R * .85, Math.sin(a) * R * .85, k * .004], [
              Math.cos(a),
              Math.sin(a),
              .25 - k * .2
            ], .058, .022, .1, 2, .1)
          }
        }
      }
      g.pop()
    }
  } else { // tomato and beans, tied to sticks
    const bean = kind === 'bean'
    const h = .48 * s
    g.set(M.TIMBER, [1.6, 1.3, .9], O)
    const P = bean ? [[-.08, 0], [.08, 0]] : [[0, 0]]
    for (const [x] of P) g.cyl([x, -.02, 0], [x * (bean ? .3 : 1), .5, 0], .005, .004, 6)
    for (const [x] of P) {
      const at = t => [x * (bean ? 1 - t * .7 : 1) + Math.cos(t * 14) * .011, t * h, Math.sin(t * 14) * .011]
      g.set(M.LEAF, L.map(v => v * .75), O).tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), .0035, 5)
      const n = 3 + st * (bean ? 2 : 3)
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / n
        const a = i * 2.4 + x * 30
        if (bean) {
          for (const b of [-.6, 0, .6]) leaf(at(t), a + b, .4, .06 * s, .045 * s, .7)
        } else {
          for (let q = 0; q < 3; q++) {
            leaf(at(t), a + (q - 1) * .7, .5, (.1 - q % 2 * .02) * s, .034 * s, 1)
          }
        }
      }
      if (st > 2) {
        for (let i = 0; i < (bean ? 4 : 5); i++) {
          const a = i * 2.1 + 1
          const t = .35 + i * .13
          const q = at(t)
          const e = [q[0] + Math.cos(a) * .045, q[1] - .02, q[2] + Math.abs(Math.sin(a)) * .05 + .01]
          if (st === 3) {
            for (let j = 0; j < 4; j++) {
              blob([e[0] + Math.cos(j * 1.57) * .005, e[1] + .02, e[2] + Math.sin(j * 1.57) * .005], .005,
                bean ? [1.2, .9, 1.05] : [1.3, 1.05, .12])
            }
          } else if (bean) {
            g.set(M.LEAF, [.5, .95, .3], O).tube(
              curve([[q[0], q[1], q[2]], e, [e[0] * 1.1, e[1] - .06, e[2] + .01], [e[0] * 1.05, e[1] - .11, e[2]]], 7),
              t => .0085 * Math.sin(.4 + t * 2.5),
              6
            )
          } else {
            blob(e, .021 + (i % 3) * .003, i === 3 ? [1, .5, .08] : [1, .1, .05])
          }
        }
      }
    }
  }
  return toGeometry(g.finish())
}

export class Grow {
  constructor(R, w, save) {
    Object.assign(this, { R, w, save, on: new Map(), T: 0 })
  }

  update(dt) {
    if ((this.T -= dt) < 0) {
      this.T = .6
      const S = this.save.plots ||= {}
      const seen = new Set()
      let made = 0
      for (const d of this.w.rooms.values()) {
        for (const u of d.uses) {
          if (u.t === 'plot') {
            const k = keyOf(u)
            const p = u.wild ? wild(u, this.save) : S[k]
            if (!p) continue
            seen.add(k)
            let m = this.on.get(k)
            const now = this.save.hours
            if (!m && !u.wild && now - p.v > 7 && now - p.w > MOIST * .8 &&
              numberOf('tended', d.room.seed, Math.floor(now / 5)) % 100 < 38)
            {
              tend(p, now - 3)
              p.w = p.t = now - 3
              p.else = 1
            }
            p.v = now
            const sig = p.k + stage(tend(p, now))
            if (m?.sig !== sig && made++) {
              this.T = 0 /* one at a time, the next in the next picture */
            } else if (m?.sig !== sig) {
              if (m) this.drop(k)
              m = { sig, d, w: u.w,
                mesh: new Mesh(build(p.k, +sig.at(-1), numberOf('plant shape', d.room.seed, u.n)), this.R.mat) }
              m.mesh.rotation.y = u.face || (u.wild ? u.n : 0)
              if (u.wild && !u.face) {
                m.mesh.scale.setScalar(1.75)
                m.w = [u.w[0], u.w[1] + .035, u.w[2]]
              } /* out on the ground there is nobody to keep it small */
              this.R.scene.add(m.mesh)
              this.on.set(k, m)
            }
          }
        }
      }
      for (const k of [...this.on.keys()]) {
        if (!seen.has(k)) this.drop(k)
      }
    }
    const O = this.R.O
    for (const m of this.on.values()) {
      m.mesh.visible = this.w.visible.has(m.d.id)
      m.mesh.position.set(m.w[0] - O[0], m.w[1] - O[1], m.w[2] - O[2])
    }
  }

  drop(k) {
    const m = this.on.get(k)
    this.R.scene.remove(m.mesh)
    m.mesh.geometry.dispose()
    this.on.delete(k)
  }
}
