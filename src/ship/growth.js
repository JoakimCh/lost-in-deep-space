// What grows aboard: single plants, mushrooms and flesh, hanging vines, the tree in a great hall, and how all of it
// spreads over the floor, the walls and the ceiling of a room.
// How much grows at a spot comes from growth(x, y, z), which rooms.js makes from the condition of the section.
import { M, BULB, V, curve } from './geo.js'
import { diceFor } from '../lib/chance.js'

const { DIRT, LEAF, BARK, FLESH, GLOW } = M

// glowBudget: how many growths in the room have a lamp so far, three at most
export function plants({ g, r, c, growth, glowBudget }) {
  // what is drawn until the answer is called can be burst
  const bulb = () => {
    const i0 = g.ni
    const n0 = g.n
    const was = g.tough
    g.tough = 1
    return (yes = true) => {
      g.tough = was
      if (yes) g.lit(BULB, i0, n0)
    }
  }
  // far: only ever seen from below, coarse on a phone. wall: mushrooms on a wall that faces +z. The stem leaves the
  // wall and bends until the cap looks up
  function plant(p, s, kind, far, wall) {
    g.far = far
    const w = g.pt(p)
    const f = growth(...w)
    kind = kind ||
      (f.flesh > .5
        ? r.pick(['tendril', 'polyp', 'shroom', 'sac'])
        : r.pick(['fern', 'fern', 'blade', 'broad', 'shroom', 'bulb']))
    const was = g.solid
    g.solid = false
    const hue = r.f()
    if (kind === 'fern' || kind === 'broad' || kind === 'blade') {
      const n = kind === 'blade' ? r.i(9, 16) : r.i(6, 11)
      const tint = hue < .7 ? [.35 + hue * .5, .7, .25] : hue < .88 ? [.65, .3, .35] : [.3, .6, .75]
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + r.r(-.3, .3)
        const L = s * r.r(.6, 1.2)
        const d = [Math.cos(a), kind === 'blade' ? 2.4 : r.r(.7, 1.6), Math.sin(a)]
        g.set(LEAF, tint.map(t => t * r.r(.75, 1.2)), { rust: r.r(0, 1) })
        if (kind === 'fern') { // midrib with paired leaflets
          let q = p
          let v = V.norm(d)
          const m = far && g.low ? 1.25 : 1
          const st = Math.max(5, Math.min(9, Math.round(L * 16)))
          // on a phone every second pair, a bit bigger (the draws of the skipped ones are still made)
          for (let k = 1; k <= st; k++) {
            q = V.add(q, V.mul(v, L / st))
            v = V.norm(V.add(v, [0, -1.5 / st, 0]))
            const sd = V.norm(V.cross(v, [0, 1, 0]))
            const l = L * .34 * Math.sin(k / st * 2.6 + .35)
            if (far && g.low && (st - k) & 1) {
              r.f()
              r.f()
              continue
            }
            for (const z of [-1, 1]) {
              g.leaf(q, V.add(V.mul(sd, z), V.mul(v, .6)), l * m, l * .34 * m * m, .5, 2, 1.2 * k / st)
            }
          }
        } else {
          g.leaf(p, d, L, kind === 'blade' ? L * .07 : L * .38, kind === 'blade' ? 1.1 : 1.6, kind === 'blade' ? 5 : 4,
            1)
        }
      }
    } else if (kind === 'shroom') {
      const glow = r.chance(.35) && glowBudget.n < 3
      const col = r.pick([[.15, .8, .7], [.35, .9, .25], [.8, .45, .1]])
      for (let i = r.i(4, 9); i--;) {
        const x = p[0] + r.r(-.5, .5) * s
        const z = p[2] + r.r(-.5, .5) * s
        const h = s * r.r(.12, .4)
        const R = h * r.r(.35, .75)
        const tx = r.r(-.05, .05)
        const y = wall ? p[1] + (z - p[2]) * 1.3 : p[1]
        const out = p[2] + R * .75 + h * .22
        g.set(BARK, [2.6, 2.4, 2], { grow: 0, rust: 0 })
        if (wall) {
          g.tube(
            curve([[x, y, p[2] - .02], [x + tx * .3, y + h * .08, p[2] + (out - p[2]) * .62], [x + tx * .7, y + h * .42,
              out - R * .06], [x + tx, y + h, out]], g.low ? 6 : 9),
            t => h * (.1 - .035 * t) + .003,
            7
          )
        } else {
          g.cyl([x, y - .03, z], [x + tx, y + h, z], h * .09 + .004, h * .06 + .003, 7, false)
        }
        const juicy = bulb()
        g.set(glow ? GLOW : FLESH, glow ? col.map(v => v * .5) : r.pick([[1.6, 1.1, .8], [1.3, .7, .5], [2, 1.9, 1.6]]),
          { grow: 0, rust: 0, ex: 1 }).lathe(x + tx, y + h - R * .3, wall ? out : z, [[R * .1, R * .1], [R * .9, 0], [R,
            R * .06], [R * .82, R * .34], [R * .45, R * .55], [0, R * .62]], g.low ? R < .06 ? 6 : 8 : 12)
        juicy(glow)
      }
      if (glow) {
        glowBudget.n++
        c.lamp([p[0], p[1] + s * .5, p[2]], col.map(v => v * .5), 1, 3.2)
      }
    } else if (kind === 'bulb') {
      const col = r.pick([[.2, .9, .8], [.55, .3, 1], [.3, 1, .3]])
      const glow = glowBudget.n < 3
      for (let i = r.i(2, 5); i--;) {
        const h = s * r.r(.5, 1.3)
        const x = p[0] + r.r(-.3, .3) * s
        const z = p[2] + r.r(-.3, .3) * s
        const top = [x + r.r(-.3, .3) * h, p[1] + h * .8, z + r.r(-.3, .3) * h]
        g.set(BARK, [1, 1.4, .8], { grow: .3 }).tube(curve([[x, p[1] - .03, z], [x, p[1] + h, z], top], 7), t =>
          .012 * s * 2 * (1.2 - t * .7), 6)
        const juicy = bulb()
        g.set(GLOW, glow ? col.map(v => v * .6) : [.08, .1, .07], { ex: 1 }).blob(...top, .05 * s * 2, .075 * s * 2,
          .05 * s * 2, 9, .06)
        juicy()
        for (let k = 0; k < 4; k++) {
          g.set(LEAF, [.4, .6, .4])
          g.leaf([x, p[1] + h * .25 * k, z], [r.r(-1, 1), .8, r.r(-1, 1)], s * .3, s * .09, 1, 3, .6)
        }
      }
      if (glow) {
        glowBudget.n++
        c.lamp([p[0], p[1] + s * .8, p[2]], col.map(v => v * .5), 1, 3.5)
      }
    } else if (kind === 'tendril') {
      for (let i = r.i(5, 9); i--;) {
        const a = r.r(0, 6.28)
        const h = s * r.r(.7, 1.7)
        g.set(FLESH, [1.1, .8, .75], { grow: 0, rust: 0 }).tube(
          thinned(
            curve([[p[0], p[1] - .04, p[2]], [p[0] + Math.cos(a) * h * .2, p[1] + h * .5, p[2] + Math.sin(a) * h * .2],
              [p[0] + Math.cos(a) * h * .5, p[1] + h * r.r(.4, 1), p[2] + Math.sin(a) * h * .5], [
              p[0] + Math.cos(a + 1) * h * .5,
              p[1] + h * r.r(.3, 1.1),
              p[2] + Math.sin(a + 1) * h * .5
            ]], 11)
          ),
          t => .035 * s * (1.1 - t),
          6
        )
      }
    } else if (kind === 'polyp') {
      for (let i = r.i(7, 16); i--;) {
        const R = s * r.r(.05, .16)
        const a = r.r(0, 6.28)
        const q = s * r.f() * .5
        g.set(FLESH, r.pick([[1.5, 1.05, .8], [1.2, .7, .65], [1, .9, .5]]), { grow: 0, rust: 0 }).blob(
          p[0] + Math.cos(a) * q,
          p[1] + R * .4,
          p[2] + Math.sin(a) * q,
          R,
          R * r.r(.7, 1.4),
          R,
          g.low ? 6 : 9,
          .1
        )
      }
    } else if (kind === 'sac') {
      const glow = r.chance(.5) && glowBudget.n < 3
      const col = [.9, .3, .06]
      const juicy = bulb()
      g.set(glow ? GLOW : FLESH, glow ? col.map(v => v * .35) : [1.2, .8, .6], { ex: 1, grow: 0 }).blob(p[0],
        p[1] + s * .22, p[2], s * .24, s * .32, s * .24, 14, .12)
      juicy()
      g.set(FLESH, [1, .7, .6], { grow: 0 })
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + r.r(-.3, .3)
        g.tube(
          curve([[p[0] + Math.cos(a) * s * .8, p[1] - .02, p[2] + Math.sin(a) * s * .8], [p[0] + Math.cos(a) * s * .35,
            p[1] + s * .06, p[2] + Math.sin(a) * s * .35], [p[0] + Math.cos(a) * s * .2, p[1] + s * .35,
            p[2] + Math.sin(a) * s * .2]], 7),
          t => s * (.025 + .02 * t),
          6
        )
      }
      if (glow) {
        glowBudget.n++
        c.lamp([p[0], p[1] + s * .6, p[2]], col.map(v => v * .5), 1, 3.5)
      }
    }
    g.solid = was
    g.far = false
  }
  // stems on a phone: every second point
  const thinned = P => g.low && P.length > 6 ? P.filter((_, i) => !(i & 1) || i === P.length - 1) : P
  function vine(p, len, sway) { // hanging, with leaves or flesh strands
    const f = growth(...g.pt(p))
    const n = Math.max(5, Math.round(len * 5))
    const pts = [p]
    let q = p
    let dx = 0
    let dz = 0
    for (let i = 0; i < n; i++) {
      dx += r.r(-.02, .02)
      dz += r.r(-.02, .02)
      q = [q[0] + dx, q[1] - len / n, q[2] + dz]
      pts.push(q)
    }
    const s = g.solid
    g.solid = false
    if (f.flesh > .5) {
      const w = r.r(.008, .03)
      g.set(FLESH, [1.1, .85, .7], { grow: 0, rust: 0 }).tube(thinned(pts), t =>
        w * (1.2 - t * .9 + .5 * Math.max(0, t - .85) * 6), 6)
    } else {
      g.set(BARK, [.8, 1, .6], { grow: .8 }).tube(thinned(pts), t => .009 * (1.4 - t), g.low ? 3 : 5)
      const tint = r.pick([[.35, .65, .22], [.45, .6, .2], [.55, .45, .2]])
      for (let i = 1; i < pts.length; i++) {
        for (let k = r.i(1, 3); k--;) {
          g.set(LEAF, tint.map(t => t * r.r(.7, 1.25)), { rust: r.f() })
          const l = r.r(.05, .13)
          g.leaf(pts[i], [r.r(-1, 1), r.r(-.3, .4), r.r(-1, 1)], l, l * .7, 1.2, 2, .4)
        }
      }
    }
    g.solid = s
  }
  return { plant, vine, bulb, thinned }
}

export function overgrowth(
  { g, r, c, room, W, D, H, T, big, cond, condName, density, growth, sides, crossing, inWall, taken, plant, vine, bulb,
    thinned }
) {
  const isLadder = room.type === 'ladder'
  function tree(x, z, h) { // a hall-sized growth: roots, trunk, canopy pressed against the ceiling
    const flesh = growth(x, 0, z).flesh > .5
    const lay = BARK
    const tint = flesh ? [2, 1.2, 1.05] : [1.7, 1.6, 1.4]
    g.set(DIRT, [1, 1, 1], { grow: 1 }).blob(x, 0, z, Math.min(W, D) * .32, .5, Math.min(W, D) * .32, g.low ? 30 : 40,
      .12, true)
    {
      const R = Math.min(W, D) * .32
      g.hit(x, .11, z, R * 1.25, .22, R * 1.25)
      g.hit(x, .21, z, R * .85, .42, R * .85)
    }
    g.set(lay, tint, { grow: .8 })
    const R0 = Math.min(W, D) * .3
    r.apart(() => {
      for (let i = Math.round(60 * density); i--;) {
        const a = r.r(0, 6.28)
        const q = Math.sqrt(r.f()) * R0
        if (q > .9) {
          plant([x + Math.cos(a) * q, .5 * Math.sqrt(Math.max(0, 1 - (q / R0 * .92) ** 2)) - .06, z + Math.sin(a) * q],
            r.r(.3, .8))
        }
      }
    })
    const top = [x + r.r(-1, 1), h * .62, z + r.r(-1, 1)]
    const TP = curve([[x, .1, z], [x + r.r(-.3, .3), h * .3, z + r.r(-.3, .3)], top], 12)
    const TR = t => .5 - .22 * t + .34 * Math.exp(-t * 9)
    g.set(lay, tint, { grow: .5 }).stem(TP, TR)
    g.solid = false
    const keep = g.rng
    g.rng = diceFor('growth', room.seed)
    g.cords(TP, TR, 9)
    g.rng = keep
    g.solid = true
    g.hit(x, h / 3, z, .9, h * .66, .9)
    for (let i = 0; i < 9; i++) {
      const a = i * .698 + r.r(-.2, .2)
      const L = r.r(1.2, Math.min(W, D) * .42)
      g.set(lay, tint, { grow: .8 }).tube(
        curve([[x + Math.cos(a) * .2, .7, z + Math.sin(a) * .2], [x + Math.cos(a) * .9, .35, z + Math.sin(a) * .9], [
          x + Math.cos(a + .2) * L * .7,
          .1,
          z + Math.sin(a + .2) * L * .7
        ], [x + Math.cos(a) * L, -.05, z + Math.sin(a) * L]], 12),
        t => .2 * (1.1 - t),
        9
      )
    }
    for (let i = 0; i < 11; i++) {
      const a = i * .571 + r.r(-.2, .2)
      const L = r.r(1.6, Math.min(W, D) * .42)
      const e = [Math.min(W - .5, Math.max(.5, x + Math.cos(a) * L)), h * r.r(.7, .96),
        Math.min(D - .5, Math.max(.5, z + Math.sin(a) * L))]
      const P = curve([[top[0], top[1] - .5, top[2]], [(top[0] + e[0]) / 2, h * .74, (top[2] + e[2]) / 2], e], 9)
      g.set(lay, tint, { grow: .8 }).tube(P, t => .16 * (1.15 - t), 8)
      r.apart(() => {
        for (let k = 3; k < 10; k++) {
          for (let q = 0; q < (density < 1 ? 1 : 2); q++) vine(P[k], r.r(.5, 2.6))
          if (!flesh) plant(P[k], r.r(.4, .8), r.pick(['fern', 'broad']), true)
        }
      })
      if (i % 4 === 0) {
        const juicy = bulb()
        g.set(GLOW, [.12, .5, .42], { ex: 1 }).blob(e[0], e[1] - .3, e[2], .13, .2, .13, 10, .1)
        juicy()
        c.lamp([e[0], e[1] - .5, e[2]], [.25, .9, .75], 1, 9)
      }
    }
  }
  function grow(k) {
    r.apart(() => sprout(k))
  }
  function sprout(k) {
    const per = 2 * (W + D)
    // floor plants, biased to wall/floor corners
    for (let i = Math.round(W * D * 1.5 * k * density); i--;) {
      const e = r.f() < .72
      const s = r.f() * per
      let x
      let z
      if (e) {
        const o = T + r.r(.03, .35)
        if (s < W) {
          x = s, z = o
        } else if (s < 2 * W) {
          x = s - W, z = D - o
        } else if (s < 2 * W + D) {
          x = o, z = s - 2 * W
        } else {
          x = W - o, z = s - 2 * W - D
        }
      } else {
        x = r.r(T, W - T), z = r.r(T, D - T)
      }
      x = Math.max(T + .02, Math.min(W - T - .02, x))
      z = Math.max(T + .02, Math.min(D - T - .02, z))
      const f = growth(x, 0, z)
      if (isLadder && Math.abs(x - W / 2) < .7 && Math.abs(z - D / 2) < .7) continue
      if (r.f() * .9 > f.growth || taken(g.pt([x, .1, z]))) continue
      if (!e && crossing.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.1)) continue
      const roll = r.f()
      g.solid = false
      // no cushions of moss: whatever their shape, on a clean floor they look like something dropped. The moss on the
      // floor itself does it better
      if (roll < .45) {
        r.f()
        r.f()
        r.f()
      } else {
        plant([x, 0, z], r.r(.18, .3 + .45 * f.growth))
      }
      g.solid = true
    }
    if (room.type !== 'planetarium') {
      for (let i = Math.round(W * D * .8 * k * density); i--;) {
        const x = r.r(T, W - T)
        const z = r.r(T, D - T)
        const f = growth(x, H, z)
        if (r.f() < f.growth * .75 && !crossing.some(q => Math.hypot(q[0] - x, q[1] - z) < .8)) {
          vine([x, H - .02, z], r.r(.2, big ? 3.5 : 1.3))
        }
      }
    }
    for (const side of ['z0', 'z1', 'x0', 'x1']) {
      inWall(side, len => { // creepers and wall fungus
        for (let i = Math.round(len * .9 * k * density); i--;) {
          const u = r.r(T, len - T)
          if (sides[side].some(h => Math.abs(h.u - u) < h.w / 2 + .3)) continue
          const f = growth(...g.pt([u, 1.2, T]))
          if (r.f() > f.growth) continue
          g.solid = false
          const P = [[u, r.chance(.7) ? 0 : H, T + .02]]
          let a = P[0][1] ? -1.57 : 1.57
          let q = P[0]
          const n = r.i(8, 20)
          for (let j = 0; j < n; j++) {
            a += r.r(-.45, .45)
            q = [q[0] + Math.cos(a) * .16, q[1] + Math.sin(a) * .16, T + r.r(.012, .035)]
            if (q[1] < 0 || q[1] > H || q[0] < T || q[0] > len - T ||
              sides[side].some(h => Math.abs(h.u - q[0]) < h.w / 2 + .1))
            {
              break
            }
            P.push(q)
          }
          if (P.length > 3) {
            const w = r.r(.008, .03)
            g.set(f.flesh > .5 ? FLESH : BARK, [1, 1, .9], { grow: .7, rust: 0 }).tube(thinned(P), t => w * (1.15 - t),
              6)
            if (f.flesh < .5) {
              for (const p of P) {
                if (r.chance(.8)) {
                  g.set(LEAF, [.35, .62, .22].map(t => t * r.r(.7, 1.3)), { rust: r.f() })
                  const l = r.r(.06, .16)
                  g.leaf(p, [r.r(-1, 1), r.r(-.5, .8), .9], l, l * .8, .9, 2, .25)
                }
              }
            }
          }
          if (r.chance(.3)) {
            const y = r.r(.3, H - .4)
            if (!taken(g.pt([u, y, T + .08]))) {
              const s = r.r(.2, .45)
              const kind = r.pick(['shroom', 'polyp', 'shroom'])
              g.push().move(u, y, T)
              if (kind === 'polyp') g.rotX(1.35)
              plant([0, 0, 0], s, kind, false, kind === 'shroom')
              g.pop()
            }
          }
          g.solid = true
        }
      })
    }
    for (let i = Math.round(W * D * .3 * k); i--;) {
      const x = r.r(T, W - T)
      const z = r.r(T, D - T)
      const f = growth(x, H, z)
      if (cond.flesh || condName === 'green' && r.chance(.3) ? r.f() < f.wet * .9 : false) {
        const L = r.r(.05, .5)
        const w = r.r(.008, .03)
        g.solid = false
        g.set(FLESH, [.7, .8, .4], { grow: 0, rust: 0 }).tube([[x, H, z], [x, H - .03, z], [x, H - L * .5, z], [x,
          H - L * .9, z], [x, H - L, z]], t => t < .1 ? w * 2.5 : t > .9 ? w * .3 : w * (t > .6 ? 1 : .5), 7)
        g.solid = true
      }
    }
  }
  return { tree, grow }
}
