// What crept in: cobwebs in the upper corners, and nests. Shells and scratches are the warning, live eggs are the
// problem.
import { M } from './geo.js'
import { eggshell } from './props.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, PAPER, CERAMIC } = M

export function cobwebs({ g, room, W, D, H, T, condName }) {
  const r = diceFor('nest', room.seed)
  const was = g.rng
  const often = { kept: .04, worn: .3, green: .45, foul: .55 }[condName]
  g.rng = r
  g.solid = false
  for (const [x, z, a, b] of [[T, T, 1, 1], [W - T, T, -1, 1], [T, D - T, 1, -1], [W - T, D - T, -1, -1]]) {
    if (r.chance(often)) {
      const L = r.r(.45, .95)
      const y = H - .12
      const hub = [x + a * L * .36, y - L * .34, z + b * L * .36]
      const ends = [[x + a * L, y, z + .05 * b], [x + a * L * .9, y - L * .25, z + .04 * b], [x + .05 * a, y - L,
        z + .05 * b], [x + .04 * a, y - L * .3, z + b * L * .9], [x + .05 * a, y, z + b * L], [x + a * L * .55, y + .06,
        z + b * L * .55]]
      g.set(PAPER, [.85, .85, .8], { rust: 0, grow: 0 })
      for (const e of ends) g.cyl(hub, e, .0011, .0011, 3, false)
      for (let k = 1; k < 6; k++) {
        for (let i = 0; i < 6; i++) {
          if (r.chance(.12)) continue
          const f = k / 6 + r.r(-.02, .02)
          const m = (p, q) => p.map((v, j) => v + (q[j] - v) * f)
          g.cyl(m(hub, ends[i]), m(hub, ends[(i + 1) % 6]), .0008, .0008, 3, false)
        }
      }
    }
  }
  g.solid = true
  g.rng = was
}

// none: nothing nests in such a room
export function nest({ g, room, W, D, T, crossing, sides, inWall, plant, surfs, none }) {
  const eggs = []
  const spots = []
  const r = diceFor('eggs', room.seed)
  const close = room.infest || 0
  const brood = close > .4
  if (none || close <= 0) return { eggs, spots, brood }
  const was = g.rng
  g.rng = r
  const free = P => {
    const b = g.colliders
    for (let i = 0; i < b.length; i += 6) {
      if (P[0] > b[i] - .3 && P[0] < b[i + 3] + .3 && P[2] > b[i + 2] - .3 && P[2] < b[i + 5] + .3 && b[i + 4] > .05 &&
        b[i + 1] < 1)
      {
        return false
      }
    }
    return true
  }
  const spot = () => {
    for (let t = 0; t < 12; t++) {
      const x = r.r(T + .4, W - T - .4)
      const z = r.r(T + .4, D - T - .4)
      if (!crossing.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.3) && free(g.pt([x, 0, z]))) {
        return [x, 0, z]
      }
    }
  }
  const shells = room.nest ? 9 : brood ? Math.round(W * D / 16 * close * .8) : r.chance(.55) ? r.i(1, 3) : 0
  for (let i = 0; i < shells; i++) {
    const p = spot()
    if (p) eggshell(g, r, ...p, r.r(.2, .3))
  }
  if (brood) {
    for (let i = room.nest ? r.i(5, 8) : r.chance(.3) ? r.i(1, 2) : 0; i--;) {
      const p = spot()
      if (p) eggs.push({ p, s: r.r(.8, 1.15) })
    }
    for (let i = 0; i < 4; i++) {
      const p = spot()
      if (p) spots.push(p)
    }
  }
  if (room.nest) {
    for (let i = 0; i < 26; i++) {
      const p = spot()
      if (!p) continue
      if (i < 12) {
        plant(p, r.r(.4, .9), r.pick(['polyp', 'tendril', 'sac']))
        continue
      }
      // bones
      g.solid = false
      g.set(CERAMIC, [1.3, 1.2, 1], { rust: 0, grow: .3 })
      const a = r.r(0, 6)
      const l = r.r(.1, .3)
      g.cyl([p[0], .03, p[2]], [p[0] + Math.cos(a) * l, .03, p[2] + Math.sin(a) * l], .014, .012, 6)
      g.blob(p[0], .03, p[2], .025, .025, .025, 6, .1)
      g.solid = true
    }
    for (let i = 0; i < 4; i++) {
      const p = spot()
      if (p) surfs.push(g.pt([p[0], .02, p[2]]))
    }
  }
  // claw marks
  for (const s of ['z0', 'z1', 'x0', 'x1']) {
    inWall(s, len => {
      for (let k = 0; k < Math.ceil(len / 7); k++) {
        if (r.chance(brood ? close : .3)) {
          const u = r.r(1, len - 1)
          const y = r.r(.7, 1.6)
          if (sides[s].some(h => Math.abs(h.u - u) < h.w / 2 + .4)) continue
          g.solid = false
          g.set(STEEL, [1.6, 1.5, 1.4], { rust: 0, grow: 0 })
          for (let i = 0; i < 4; i++) {
            g.tube([[u + i * .07, y, T + .034], [u + i * .07 - .1, y - .25, T + .036], [u + i * .07 - .22,
              y - r.r(.45, .6), T + .034]], t => .006 * (1.1 - t), 4)
          }
          g.solid = true
        }
      }
    })
  }
  g.rng = was
  return { eggs, spots, brood }
}
