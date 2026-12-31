// What the big store rooms hold: everything for the day they arrive. Boats for a lake nobody has seen, skis, a
// playground, kites. One kind to a room.
// Same frame as middle.js: origin at the centre of the floor, x along the longer side, A and B half the usable length
// and width.
import { M, curve, V } from './geo.js'
import { text } from './signs.js'
import { PROPS } from './props.js'
import { covered } from './covered.js'

const { PANEL, STEEL, RUBBER, FABRIC, TIMBER } = M
const WOOD = [1.35, 1, .65]
const O = { rust: .15, grow: .2 }
const NEAT = { rust: .3, grow: .2 }
const GAY = [[.85, .25, .15], [1.1, .8, .2], [.25, .5, .6], [.35, .55, .3], [1.15, 1.1, .95]]
const TAU = 6.28318
const ring = (R, n) =>
  Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 6.28318) * R, Math.sin(i / n * 6.28318) * R, 0])

// evenly along a line
const spread = (half, step, most = 99) => {
  const n = Math.max(1, Math.min(most, Math.floor(half * 2 / step) + 1))
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step)
}

export function skin(g, P) { // a curved sheet through rows of points, seen from both sides
  const m = P[0].length
  const dir = (a, b) => {
    const n = V.cross(a, b)
    const l = V.len(n)
    return l > 1e-9 ? V.mul(n, 1 / l) : 0
  }
  const all = dir(V.sub(P.at(-1).at(-1), P[0].at(-1)), V.sub(P[0].at(-1), P[0][0])) || [0, 1, 0]
  for (const s of [1, -1]) {
    const base = g.n
    P.forEach((R, i) =>
      R.forEach((p, j) => {
        const u = V.sub(P[Math.min(P.length - 1, i + 1)][j], P[Math.max(0, i - 1)][j])
        const w = V.sub(R[Math.min(m - 1, j + 1)], R[Math.max(0, j - 1)])
        const n = V.mul(dir(u, w) || all, s)
        g.v(V.add(p, V.mul(n, .006)), n, i * .3, j * .14)
      })
    )
    for (let i = 0; i < P.length - 1; i++) {
      for (let j = 0; j < m - 1; j++) {
        const a = base + i * m + j
        const b = a + m
        if (s > 0) {
          g.tri(a, b, b + 1)
          g.tri(a, b + 1, a + 1)
        } else {
          g.tri(a, b + 1, b)
          g.tri(a, a + 1, b + 1)
        }
      }
    }
  }
}

function boat(k, col) { // a rowing boat three metres long, keel at y = 0
  const { g } = k
  const n = 11
  const at = (t, q) => {
    const b = .012 + .15 * (1 - t ** 5) +
      .48 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, .09 + t * .91))), .7)
    const top = .42 + .16 * (2 * t - 1) ** 2
    const low = .22 * t ** 5
    const a = q * 1.5708
    return [-1.5 + t * 3, low + (top - low) * (1 - Math.cos(a)) ** .8, b * Math.sin(a)]
  }
  g.solid = false
  for (const [q0, q1, c] of [[0, .72, col], [.72, 1, col.map(v => v * .45 + .5)]]) {
    g.set(PANEL, c, NEAT)
    for (const s of [-1, 1]) {
      skin(g, Array.from({ length: n + 1 }, (_, i) =>
        Array.from({ length: 4 }, (_, j) => {
          const p = at(i / n, q0 + (q1 - q0) * j / 3)
          return [p[0], p[1], p[2] * s]
        })))
    }
  }
  g.set(TIMBER, WOOD, O)
  for (const s of [-1, 1]) {
    g.tube(Array.from({ length: n + 1 }, (_, i) => {
      const p = at(i / n, 1)
      return [p[0], p[1], p[2] * s]
    }), .02, 6)
  }
  {
    g.rng.f()
    const p = at(0, 1)
    const rows = x =>
      Array.from({ length: 8 }, (_, i) => {
        const q = at(0, i / 7)
        return [-1, -.5, 0, .5, 1].map(u => [x, q[1], q[2] * u])
      })
    for (const x of [-1.507, -1.482]) skin(g, rows(x))
    g.slab(-1.515, p[1] - .012, -p[2] - .012, -1.474, p[1] + .012, p[2] + .012, .005)
  } /* the stern board has the shape of the hull */
  for (const t of [.25, .55]) {
    const p = at(t, .85)
    g.slab(p[0] - .11, p[1] - .06, -p[2], p[0] + .11, p[1] - .035, p[2], .006)
  }
  g.tube([...[0, .3, .55, .7, .8, .88, .94, 1].map(t => {
    const p = at(t, 0)
    return [p[0], p[1] - .012, 0]
  }), [1.515, .4, 0], [1.525, .62, 0]], .022, 6)
}

const oar = (g, a, b) => {
  const d = V.norm(V.sub(b, a))
  const e = V.sub(b, V.mul(d, .5))
  g.set(TIMBER, WOOD, O).cyl(a, b, .017, .017, 7).push().move(...V.mul(V.add(b, e), .5)).basis(
    ...(f => [f[0], f[1], f[2]])(g.frame(d))
  ).slab(-.065, -.008, -.25, .065, .008, .25, .004).pop()
}

const trestle = (g, x, w, h) => {
  g.set(TIMBER, WOOD, O).slab(x - .04, h - .08, -w, x + .04, h, w, .005)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      g.cyl([x + q * .2, 0, s * (w - .06)], [x, h - .04, s * (w - .1)], .022, .022, 6)
    }
  }
}

// a pan pressed from one sheet: round corners, steeper at the back, a rolled edge
function tray(g, y) {
  const at = (a, v, out) => {
    const t = Math.max(0, (v - .4) / .6)
    const k = Math.min(1, v / .4)
    const co = Math.cos(a)
    const si = Math.sin(a)
    const e = (Math.abs(co) ** 5 + Math.abs(si) ** 5) ** -.2
    const b = t ** .8
    return [.03 + co * e * ((co < 0 ? .27 + .26 * b : .3 + .15 * b) * k + out),
      y + .02 + .29 * t ** 1.25 + (co < 0 ? .04 * t * co * co : 0) - out, si * e * ((.18 + .15 * b) * k + out)]
  }
  g.sheet(28, 8, (u, v) => at(-u * TAU, v, 0))
  g.sheet(28, 8, (u, v) => at(u * TAU, v, .004))
  g.tube(Array.from({ length: 29 }, (_, i) => at(i / 28 * TAU, 1, .004)), .009, 5)
}

const KIND = {
  boats(k, A, B) {
    const { c, g, r } = k
    let first = 1
    for (const z of spread(B - .5, 1.75, 3)) {
      for (const x of spread(A - 1.1, 3.5, 4)) {
        const col = r.pick(GAY)
        const up = r.chance(.65)
        g.push().move(x + r.r(-.1, .1), 0, z)
        trestle(g, -.8, .5, up ? .62 : .5)
        trestle(g, .8, .5, up ? .62 : .5)
        g.push()
        if (up) {
          g.move(0, 1.1, 0).rotX(Math.PI)
        } else {
          g.move(0, .53, 0)
        }
        boat(k, col)
        g.pop()
        if (!up) {
          oar(g, [-1.1, 1.0, .12], [1.35, 1.12, .2])
          oar(g, [-1.1, 1.0, -.1], [1.3, 1.12, -.16])
          c.surf([-.35, .93, 0])
        }
        g.hit(0, .55, 0, 3, 1.1, 1.15)
        if (first) {
          first = 0
          c.use('look', [0, 1.05, .45], { what: 'boat', label: 'A rowing boat' })
        }
        g.pop()
      }
    }
    return ['BOATS', 'LAKE OR SEA']
  },
  skis(k, A, B) {
    const { c, g, r } = k
    let first = 1
    for (const z of spread(B - .4, 1.9, 3)) {
      for (const x of spread(A - .9, 2.5, 5)) {
        g.push().move(x, 0, z)
        g.solid = false
        g.set(TIMBER, WOOD, O)
        for (const u of [-1.05, 1.05]) {
          for (const s of [-1, 1]) g.cyl([u, 0, s * .42], [u, 1.35, 0], .025, .025, 6)
        }
        g.slab(-1.1, 1.32, -.03, 1.1, 1.38, .03, .006)
        for (const s of [-1, 1]) g.slab(-1.1, .1, s * .4 - .03, 1.1, .14, s * .4 + .03, .006)
        for (const s of [-1, 1]) {
          for (let i = 0; i < 6; i++) {
            if (r.chance(.12)) continue
            const col = r.pick(GAY)
            const h = r.r(1.65, 1.95)
            const u = -.88 + i * .35
            for (const q of [-.045, .045]) {
              g.push().move(u + q, .14, s * .43).rotX(-s * .27 + r.r(-.015, .015))
              g.set(PANEL, col, O).slab(-.036, 0, -.007, .036, h, .007, .003)
              g.push().move(0, h, 0).rotX(s * .5).slab(-.036, 0, -.005, .036, .13, .005, .002).pop()
              g.set(STEEL, [.7, .7, .7], NEAT).slab(-.03, h * .42, s > 0 ? .007 : -.035, .03, h * .42 + .13,
                s > 0 ? .035 : -.007, .004)
              g.pop()
            }
          }
        }
        g.hit(0, .85, 0, 2.3, 1.7, .95)
        g.solid = true
        if (first) {
          first = 0
          c.use('look', [0, 1.2, .4], { what: 'skis', label: 'Forty pairs of skis' })
        }
        g.pop()
      }
    }
    return ['SKIS', 'IN CASE OF SNOW']
  },
  play(k, A) {
    const { c, g, r } = k
    const a = GAY[0]
    const b = GAY[1]
    g.solid = false
    g.push().move(A > 2.6 ? -1.6 : 0, 0, 0)
    g.set(PANEL, a, NEAT)
    for (const x of [-1.25, 1.25]) {
      for (const s of [-1, 1]) g.cyl([x, 0, s * .75], [x, 2.15, 0], .035, .035, 10)
    }
    g.set(PANEL, b, NEAT).cyl([-1.35, 2.15, 0], [1.35, 2.15, 0], .04, .04, 12)
    for (const x of [-1.25, 1.25]) g.hit(x, 1, 0, .16, 2, 1.4)
    for (const x of [-.55, .55]) {
      const t = r.r(-.05, .05)
      c.part([x, 2.12, 0], 'swing', () => {
        g.push().move(x, 2.12, 0).rotX(t)
        g.set(STEEL, [1.2, 1.2, 1.2], NEAT)
        for (const q of [-.2, .2]) g.cyl([q, 0, 0], [q, -1.6, 0], .008, .008, 5, false)
        g.set(TIMBER, WOOD, O).slab(-.25, -1.64, -.1, .25, -1.605, .1, .008)
        g.pop()
      }, { ax: [1, 0, 0], at: [x, .75, 0], name: 'swing', quiet: x < 0 })
    }
    c.use('seat', [-.55, .62, .1], { what: 'swing', f: [0, 0, 1] })
    g.pop()
    if (A > 2.6) {
      g.push().move(1.9, 0, 0).rotY(.12)
      g.set(PANEL, b, NEAT)
      for (const s of [-.24, .24]) {
        g.cyl([-1.05, 0, s], [-.8, 1.7, s], .025, .025, 8)
        g.tube(curve([[-.8, 1.72, s], [-.62, 1.68, s], [.75, .36, s], [1.25, .3, s]], 12), .025, 7)
      }
      for (let i = 1; i < 6; i++) {
        g.cyl([-1.05 + i * .042, i * .28, -.24], [-1.05 + i * .042, i * .28, .24], .016, .016, 6, false)
      }
      g.set(STEEL, [1.6, 1.6, 1.6], { rust: .1, grow: .1 })
      skin(g, curve([[-.8, 1.62, 0], [-.62, 1.58, 0], [.75, .28, 0], [1.25, .24, 0]], 12).map(p =>
        [-.22, 0, .22].map(z => [p[0], p[1], z])
      ))
      g.hit(-.3, .8, 0, 1.4, 1.6, .6)
      g.hit(.8, .25, 0, 1, .5, .6)
      g.pop()
    }
    g.solid = true
    return ['PLAYGROUND 1 OF 12', 'ASSEMBLE ON GRASS']
  },
  bikes(k, A, B) {
    const { c, g, r } = k
    let first = 1
    for (const z of spread(B - .8, 2.3, 2)) {
      g.solid = false
      g.set(STEEL, [1, 1, 1], NEAT)
      for (const y of [.02, .3]) g.cyl([-A, y, z - .62], [A, y, z - .62], .016, .016, 6)
      for (const x of spread(A - .25, .52, 14)) {
        if (r.chance(.14)) continue
        const col = r.pick(GAY)
        const small = r.chance(.3) ? .72 : 1
        g.push().move(x, 0, z).rotY(-Math.PI / 2 + r.r(-.05, .05)).rotX(r.r(-.07, .07))
        g.basis([small, 0, 0], [0, small, 0], [0, 0, small])
        const F = [-.52, .33, 0]
        const H = [.52, .33, 0]
        const S = [.2, .78, 0]
        const K = [.05, .32, 0]
        const N = [-.36, .82, 0]
        for (const w of [F, H]) {
          g.push().move(...w)
          g.set(RUBBER, [1, 1, 1], O).tube(ring(.31, 20), .019, 6)
          g.set(STEEL, [1.6, 1.6, 1.6], NEAT)
          if (!g.low) {
            for (let i = 0; i < 9; i++) {
              const a = i * .698
              g.cyl([0, 0, .02], [Math.cos(a) * .295, Math.sin(a) * .295, 0], .0015, .0015, 3, false)
            }
          }
          g.cyl([0, 0, -.04], [0, 0, .04], .02, .02, 7)
          g.pop()
        }
        g.set(PANEL, col, NEAT)
        for (const [p, q] of [[N, S], [N, K], [S, K], [K, H], [S, H], [N, F]]) {
          g.cyl(p, q, .015, .015, 7, false)
        }
        g.set(STEEL, [1.6, 1.6, 1.6], NEAT).cyl(N, [-.34, .95, 0], .012, .012, 6).tube([[-.2, .98, -.26], [-.33, .97,
          -.12], [-.35, .95, 0], [-.33, .97, .12], [-.2, .98, .26]], .012, 6).cyl(S, [.23, .88, 0], .012, .012, 6).cyl([
            .05,
            .32,
            -.05
          ], [.05, .32, .02], .075, .075, 12)
        g.set(RUBBER, [1.3, .8, .5], O).blob(.24, .9, 0, .13, .035, .07, 9, 0)
        g.pop()
      }
      g.hit(0, .5, z, A * 2, 1, 1.5)
      if (first) {
        first = 0
        c.use('look', [0, .95, z + .4], { what: 'bikes', label: 'A row of bicycles' })
      }
    }
    g.solid = true
    return ['BICYCLES', 'ROADS TO FOLLOW']
  },
  kites(k, A, B) {
    const { c, g, r, H } = k
    g.solid = false
    for (const x of spread(A, 1.35, 6)) {
      for (const z of spread(B, 1.4, 4)) {
        const col = r.pick(GAY)
        const e = r.pick(GAY.filter(v => v !== col))
        const w = r.r(.34, .5)
        const h = w * 1.4
        g.push().move(x + r.r(-.2, .2), H - r.r(.75, 1.05), z + r.r(-.2, .2)).rotY(r.r(0, 6)).rotX(r.r(.5, 1)).rotZ(
          r.r(-.3, .3)
        )
        const T = [0, h * .55, 0]
        const D = [0, -h, 0]
        const L = [-w, 0, 0]
        const R = [w, 0, 0]
        const C = [0, 0, .05]
        for (const [p, q, t] of [[T, L, col], [L, D, e], [D, R, col], [R, T, e]]) {
          g.set(FABRIC, t.map(v => v * 1.15), { rust: 0, grow: .1 })
          skin(g, [[C, p], [C, q]])
        }
        g.set(TIMBER, WOOD, O).cyl(T, D, .005, .005, 4, false).cyl(L, R, .005, .005, 4, false)
        const tail = curve([D, [.08, -h - .25, .05], [-.07, -h - .55, .02], [.05, -h - .85, .06]], 9)
        g.set(FABRIC, [1.2, 1.15, 1], { rust: 0, grow: 0 }).tube(tail, .004, 4)
        for (let i = 2; i < 9; i += 2) {
          g.set(FABRIC, r.pick(GAY), { rust: 0, grow: 0 })
          g.box(...tail[i], .1, .035, .006, .002)
        }
        g.pop()
        g.set(FABRIC, [1, 1, 1], O).cyl([x, H - .8, z], [x, H, z], .0025, .0025, 3, false)
      }
    }
    g.solid = true
    for (const x of spread(A - 1, 3, 3)) {
      g.push().move(x, 0, -.45)
      PROPS.crates(c)
      g.pop()
    }
    c.use('look', [0, 1.7, .3], { what: 'kites', label: 'Kites' })
    return ['KITES', 'NO WIND ABOARD']
  },
  barrows(k, A, B) {
    const { c, g, r } = k
    let first = 1
    for (const z of spread(B - .5, 1.7, 3)) {
      for (const x of spread(A - .5, 1.6, 6)) {
        const col = r.pick([[.35, .55, .3], [.85, .25, .15], [.7, .72, .7]])
        g.push().move(x, 0, z).rotY(r.r(-.2, .2))
        g.solid = false
        const n = r.i(1, 3)
        g.set(TIMBER, WOOD, O)
        for (const s of [-1, 1]) g.cyl([-.62, .2, s * .1], [.85, .58, s * .3], .02, .02, 7)
        g.set(STEEL, [.7, .7, .7], NEAT)
        for (const s of [-1, 1]) {
          g.tube([[.15, .4, s * .2], [.3, 0, s * .26], [.45, .47, s * .24]], .014, 6)
        }
        g.push().move(-.6, .2, 0)
        g.set(RUBBER, [1, 1, 1], O).tube(ring(.17, 16), .035, 8)
        g.set(STEEL, [1, .4, .2], NEAT).cyl([0, 0, -.03], [0, 0, .03], .13, .13, 14)
        g.pop()
        for (let i = 0; i < n; i++) {
          const y = .42 + i * .13
          g.set(PANEL, col, NEAT)
          tray(g, y)
        }
        if (r.chance(.6)) { g.set(TIMBER, WOOD, O).cyl([-.3, .55, .05], [.75, 1.25, r.r(-.2, .2)], .016, .016, 7) }
        g.hit(0, .5, 0, 1.3, 1, .7)
        if (first) {
          first = 0
          c.use('look', [0, .8, .3], { what: 'barrow', label: 'Wheelbarrows' })
        } else if (r.chance(.4)) c.surf([0, .47 + (n - 1) * .13, 0])
        g.solid = true
        g.pop()
      }
    }
    return ['WHEELBARROWS', 'FOR SOIL']
  },
  sheets(k, A, B) {
    const { c, g, r } = k
    const kinds = r.shuffle([0, 1, 2, 3, 4, 5, 6])
    let n = 0
    for (const z of spread(B - .7, 1.9, 3)) {
      for (const x of spread(A - 1, 2.4, 4)) {
        if (n > 1 && r.chance(.2)) continue
        g.push().move(x + r.r(-.12, .12), 0, z).rotY((r.chance(.5) ? Math.PI : 0) + r.r(-.25, .25))
        const h = covered(c, r, kinds[n % 7])
        if (n < 2) {
          c.use('look', [0, h * .7, .4], { what: 'sheet', n, label: 'Something under a sheet' })
        }
        n++
        g.pop()
      }
    }
    g.solid = true
    return ['HOUSEHOLD', 'KEEP COVERED']
  },
  rows(k, A, B) {
    const { c, g, r } = k
    for (const z of spread(B - .6, 2.4, 3)) {
      for (const x of spread(A - 1.2, 2.8, 4)) {
        const s = r.chance(.5)
        g.push().move(x, 0, z)
        PROPS[s ? 'shelf' : 'crates'](c)
        g.rotY(Math.PI)
        PROPS[s ? 'shelf' : 'crates'](c)
        g.pop()
      }
    }
    return [r.pick(['SEED', 'BOOTS - LEFT', 'LAMP GLASS', 'RIVER STONES', 'WINDOW FRAMES', 'BLANKETS']), 'FOR ARRIVAL']
  }
}

export const STORE = Object.keys(KIND)

export function storage(k, A, B) {
  // and a board on two chains that says what it is
  const { g, r, H } = k
  const t = KIND[r.weighted({ boats: 2, skis: 2, play: 1.6, bikes: 2, kites: 1.6, barrows: 1.8, sheets: 2, rows: 3 })](
    k,
    A,
    B
  )
  const y = H - .62
  g.solid = false
  for (const s of [0, Math.PI]) {
    g.push().rotY(s)
    if (!s) {
      g.set(TIMBER, [.55, .42, .3], O).slab(-.75, y - .19, -.015, .75, y + .19, .015, .006)
      g.set(STEEL, [1, 1, 1], NEAT)
      for (const x of [-.65, .65]) g.cyl([x, y + .19, 0], [x, H, 0], .005, .005, 4, false)
    }
    text(g, t[0], 0, y + .055, .018, .13, [1.1, 1, .8], { ink: 1, width: 1.35 })
    text(g, t[1], 0, y - .1, .018, .075, [.9, .75, .45], { ink: 1, width: 1.35 })
    g.pop()
  }
  g.solid = true
}
