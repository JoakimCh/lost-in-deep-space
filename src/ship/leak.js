// Where the ceiling drips. In the rooms people looked after something was put under it: a pail, a pot, a washing-up
// bowl. Elsewhere there is a puddle. The drops themselves: src/game/drips.js
import { M } from './geo.js'
import { spin } from './shared.js'
import { diceFor } from '../lib/chance.js'

const { CERAMIC, STEEL, TIMBER, GRATE, CARPET } = M
const TAU = Math.PI * 2
const L4 = { rust: .3, grow: .1, ex: 4 }
const S = { rust: .4, grow: .04 }
const ODDS = { kept: .06, worn: .16, green: .26, foul: .3 }
const NOT = new Set(['duct', 'tram', 'quiet', 'lift', 'ladder', 'drift', 'freezer', 'station', 'planetarium', 'pool',
  'arbor', 'garden', 'upside', 'cinema'])

// A puddle is a patch of the floor it lies on, with the same tiles and the same joints. How deep it stands is kept
// where the shading is: 0 in the middle, 1 (dry) along the rim, see soak in render/lib.js
const pool = (g, x, z, R, r, f, uvo, grow) => {
  const a = r.r(0, 6)
  const b = r.r(0, 6)
  const k = r.r(.12, .26)
  const n = g.n
  g.set(f.k[0], f.tint).sheet(28, 5, (u, v) => {
    const t = -u * TAU
    const q = v * R * (1 + k * Math.sin(2 * t + a) + k * .5 * Math.sin(3 * t + b))
    return [Math.sin(t) * q, .005, Math.cos(t) * q]
  })
  for (let i = n; i < g.n; i++) {
    const v = g.uv[i * 2 + 1]
    const X = g.pos[i * 3]
    const Z = g.pos[i * 3 + 2]
    g.col[i * 4 + 3] = 255 * Math.max(0, (v - .76) / .24)
    g.uv[i * 2] = X + uvo[0]
    g.uv[i * 2 + 1] = Z + uvo[1]
    g.nor[i * 4] = g.nor[i * 4 + 2] = 0
    g.nor[i * 4 + 1] = 127
    for (let q = 1; q < 4; q++) g.mat[i * 4 + q] = f.k[q]
    if (grow) g.mat[i * 4 + 2] = 255 * grow(X, Z)
  }
}

const VESSEL = { // each returns how high the water stands in it
  pail(g, r) {
    const y = r.r(.12, .23)
    const at = h => .105 + (h - .002) / .268 * .035
    g.set(CERAMIC, r.pick([[.16, .3, .5], [.55, .14, .1], [.7, .68, .6], [.5, .53, .54]]), L4)
    for (const q of [[[.105, .002], [.14, .27]], [[.14, .27], [.148, .272]], [[.148, .272], [.148, .286]], [[.148,
      .286], [.134, .286]], [[.134, .286], [at(y) - .006, y - .01]]])
    {
      spin(g, 28, q)
    }
    g.set(STEEL, [1, 1, 1], S).tube(Array.from({ length: 13 }, (_, i) => {
      const a = i / 12 * Math.PI
      return [Math.cos(a) * .15, .265 - Math.sin(a) * .035, Math.sin(a) * .15]
    }), .004, 5)
    return [y, at(y) - .005]
  },
  pot(g, r) {
    const R = r.r(.11, .14)
    const h = R * 1.05
    const y = h * r.r(.45, .85)
    g.set(CERAMIC, r.pick([[.5, .52, .53], [.62, .2, .14], [.2, .33, .3]]), L4)
    for (const q of [[[R - .01, .002], [R, .014]], [[R, .014], [R, h]], [[R, h], [R + .006, h + .003]], [[R + .006,
      h + .003], [R - .005, h + .003]], [[R - .005, h + .003], [R - .005, y - .01]]])
    {
      spin(g, 28, q)
    }
    g.set(CERAMIC, [.08, .08, .08], L4)
    for (const s of [-1, 1]) {
      g.tube([[s * R, h - .035, -.035], [s * (R + .035), h - .03, -.028], [s * (R + .035), h - .03, .028], [s * R,
        h - .035, .035]], .007, 6)
    }
    return [y, R - .005]
  },
  bowl(g, r) {
    const y = r.r(.05, .1)
    const at = h => .13 + h * .4
    g.set(CERAMIC, r.pick([[.7, .62, .36], [.4, .58, .56], [.75, .42, .34]]), L4)
    for (const q of [[[.13, .002], [at(.12), .12]], [[at(.12), .12], [at(.12) + .016, .122]], [[at(.12) + .016, .122], [
      at(.12) - .006,
      .126
    ]], [[at(.12) - .006, .126], [at(y) - .008, y - .008]]]) {
      spin(g, 30, q)
    }
    return [y, at(y) - .006]
  }
}

export function leaks({ c, g, room, W, D, H, T, corr, wet, cond, meets, crossing, floors, uvo, grow }) {
  if (wet || NOT.has(room.type) || room.h > 1 || room.nest || room.start || room.den) return
  const r = diceFor('leak', room.seed)
  const was = g.rng
  const solid = g.solid
  if (!r.chance(ODDS[cond] || 0)) return
  g.rng = r
  g.solid = false
  for (let n = corr ? r.i(1, 3) : 1; n--;) {
    for (let t = 0; t < 16; t++) {
      const X = W >= D
      const e = T + r.r(.32, .7)
      const k = r.chance(.5)
      const a = T + .45 + r.f() * ((X ? W : D) - 2 * T - .9)
      const b = corr ? k ? e : (X ? D : W) - e : T + .5 + r.f() * ((X ? D : W) - 2 * T - 1)
      const [x, z] = X ? [a, b] : [b, a]
      if (c.drips.some(q => Math.hypot(q.p[0] - x, q.p[2] - z) < 4) || crossing.some(q =>
        Math.hypot(q[0] - x, q[1] - z) < 1.35
      ) || meets(g.aabb(x, .9, z, .5, 1.7, .5), 0)) {
        continue
      }
      let y = .006
      let R = r.r(.38, .75)
      const f = floors.find(q =>
        ![GRATE, CARPET, TIMBER].includes(q.k[0]) && x - R > q.b[0] && x + R < q.b[2] && z - R > q.b[1] &&
        z + R < q.b[3]
      )
      const under = r.chance({ kept: .95, worn: .55, green: .15, foul: .2 }[cond]) || !f
      const kind = under ? r.weighted({ pail: 5, pot: 2, bowl: 2 }) : 'floor'
      g.push()
      if (under) {
        g.move(x, 0, z).rotY(r.r(0, 6))
        const pick = r.pick
        let tone
        r.pick = L => tone = pick.call(r, L)
        ;[y, R] = VESSEL[kind](g, r)
        delete r.pick
        g.set(CERAMIC, tone.map(v => .05 + v * .3), { rust: 0, grow: 0, ex: 2 }).sheet(24, 1,
          (u, v) => [Math.sin(-u * TAU) * R * (.02 + .98 * v), y, Math.cos(-u * TAU) * R * (.02 + .98 * v)])
        g.hit(0, .13, 0, .26, .26, .26)
      } else {
        g.move(x, 0, z)
        pool(g, x, z, R, r, f, uvo, grow)
      }
      g.pop()
      c.drips.push({ p: [x, y, z], kind, R, every: r.r(1.4, 6.5), t: r.f() })
      if (under) {
        c.use('look', [x, .3, z], { what: 'leak',
          label: { pail: 'Bucket', pot: 'Pot', bowl: 'Washing-up bowl' }[kind] })
      }
      break
    }
  }
  g.rng = was
  g.solid = solid
}
