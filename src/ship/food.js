// Where the ship's food was made and kept. Same kit as the rooms in odd.js.
import { M } from './geo.js'
import { PROPS, pipe } from './props.js'
import { coldRoom } from './plan.js'
import { burners, controls, flue, hang, kettle, trough } from './cook.js'
import { carcass, frozen } from './gear.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, DIRT } = M
const BRIGHT = [1.35, 1.35, 1.32]

const strip = (c, x, y, z, col, p, X, range = 9) => {
  const { g } = c
  const s = c.lampState(p)
  const a = X ? .7 : .07
  const b = X ? .07 : .7
  g.solid = false
  g.set(STEEL, [.7, .7, .7], { rust: .4, grow: .15 }).slab(x - a - .04, y, z - b - .04, x + a + .04, y + .08,
    z + b + .04, .01)
  g.set(LAMP, s ? col : [.09, .09, .09], { ex: s }).slab(x - a, y - .02, z - b, x + a, y, z + b, .004)
  g.solid = true
  if (s) c.lamp([x, y - .15, z], col, s, range)
}

const pot = (g, r, x, y, z, R, h) =>
  g.set(STEEL, r.chance(.3) ? [1.9, 1, .55] : BRIGHT, { rust: .35 }).lathe(x, y, z, [[0, 0], [R, 0], [R * 1.03,
    h * .05], [R * 1.03, h], [R * .96, h], [R * .94, h * .1], [0, h * .08]], 18)

export const FOOD = {
  // feeds a few hundred: a range down the middle under its hood, pans where the cook left them
  kitchen(k) {
    const { c, g, r, W, D, H } = k
    const X = W >= D
    const L = X ? W : D
    const Q = X ? D : W
    const n = Math.min(4, Math.floor((L - 3.4) / 1.2))
    const len = n * 1.2
    let i = 0
    if (Q >= 8 && n > 0) {
      g.push().move(W / 2, 0, D / 2)
      if (!X) g.rotY(Math.PI / 2)
      const a = -len / 2
      const b = len / 2
      g.set(STEEL, BRIGHT, { rust: .45, grow: .15 }).slab(a, .1, -.62, b, .9, .62, .02)
      g.set(STEEL, [.35, .35, .35], { grow: .15 }).slab(a + .05, 0, -.55, b - .05, .1, .55, .01)
      g.hit(0, .45, 0, len, .9, 1.24)
      for (let q = 0; q < n; q++) {
        for (const s of [-1, 1]) {
          const x = a + .6 + q * 1.2
          g.push()
          if (s < 0) g.rotY(Math.PI)
          const u = s < 0 ? -x : x
          burners(c, u)
          g.solid = false
          for (const e of [-.27, .27]) {
            if (r.chance(.4)) {
              pot(g, r, u + e, .952, .305, r.pick([.11, .15, .17]), r.pick([.07, .16, .28]))
            }
          }
          g.solid = true
          if (q % 2 === 0) c.use('stove', [u, .98, .5])
          g.pop()
        }
      }
      flue(c, a, b)
      const y = Math.min(H - .55, 2.25)
      g.set(STEEL, [1.1, 1.1, 1.08], { rust: .55, grow: .15 }).slab(a - .1, y, -.75, b + .1, y + .12, .75, .02).slab(
        a + .15,
        y + .12,
        -.4,
        b - .15,
        y + .4,
        .4,
        .03
      )
      pipe(c, [[0, y + .4, 0], [0, H, 0]], .2, [.8, .8, .8])
      g.solid = false
      for (const s of [-.68, .68]) {
        g.set(STEEL, BRIGHT, { rust: .3, grow: .15 }).cyl([a, y - .1, s], [b, y - .1, s], .012, .012, 8)
        for (let x = a + .2; x < b - .1; x += .27) {
          if (r.chance(.6)) hang(c, x, y - .1, s)
        }
      }
      g.solid = true
      g.pop()
      c.surf([W / 2 + (X ? b - .15 : 0), .91, D / 2 + (X ? 0 : b - .15)])
    }
    k.each(() => {
      const t = i++ % 6
      // steel sinks, deep enough to bathe a child
      if (t === 0) {
        PROPS.galley(c)
        c.surf([.35, .9, .3])
      } else if (t === 1) {
        trough(c)
        g.hit(0, .45, .36, 2.6, .9, .7)
        c.use('water', [-.6, 1.05, .5])
        c.surf([.95, .912, .4])
      } else if (t === 2 || t === 5) { // stacked ovens and a kettle the size of a man
        g.set(STEEL, [1.2, 1.2, 1.18], { rust: .5, grow: .15 }).slab(-1.25, .08, .02, .05, 1.9, .12, .01).slab(-1.25,
          .08, .04, -1.17, 1.9, .85, .015).slab(-.2, .08, .04, .05, 1.9, .85, .015).slab(-1.2, .08, .04, -.18, .18, .85,
            .01).slab(-1.2, .92, .04, -.18, 1.02, .85, .01).slab(-1.2, 1.76, .04, -.18, 1.9, .85, .01)
        {
          const was = g.solid
          g.solid = false
          g.set(STEEL, [.9, .9, .9], { rust: .6, grow: .15 })
          for (const y of [.44, .7, 1.28, 1.54]) {
            for (let q = 0; q < 9; q++) {
              g.cyl([-1.12 + q * .11, y, .16], [-1.12 + q * .11, y, .8], .004, .004, 4, false)
            }
            g.slab(-1.17, y - .006, .78, -.2, y + .006, .79, 0)
          }
          g.set(STEEL, [.5, .45, .4], { rust: .8, grow: .15 }).slab(-1.05, .446, .25, -.4, .49, .7, .01)
          g.solid = was
        }
        g.hit(-.6, 1, .43, 1.3, 1.9, .84)
        for (const y of [.18, 1.02]) {
          c.stash([-.45, y + .3, .6], c.part([-.68, y, .86], 'door', () => {
            g.set(STEEL, [1.05, 1.05, 1.02], { rust: .4, grow: .1 }).slab(-1.17, y, .85, -.2, y + .74, .888, .008)
            g.set(STEEL, BRIGHT, { rust: .3, grow: .1 }).slab(-1.03, y + .12, .888, -.34, y + .55, .894, .003)
            g.set(CERAMIC, [.03, .03, .035], { rust: 0, grow: .05 }).slab(-1, y + .15, .894, -.37, y + .52, .897, .001)
            g.set(STEEL, BRIGHT, { rust: .2, grow: .1 }).cyl([-1.08, y + .645, .945], [-.29, y + .645, .945], .013,
              .013, 10)
            for (const q of [-1.02, -.35]) {
              g.cyl([q, y + .645, .888], [q, y + .645, .945], .009, .009, 8)
            }
          }, { ax: [1, 0, 0], to: 1.42, at: [-.68, y + .45, .92], name: 'oven' }))
        }
        controls(c, -.075, .22, 1.06, .85)
        kettle(c, .78, .5)
        pipe(c, [[.31, .5, .3], [.31, .5, .12], [.31, H, .12]], .03)
        g.hit(.78, .5, .5, 1.1, 1, .85)
      } else if (t === 3) {
        PROPS.shelf(c)
      } else { // plates, hundreds of them
        g.set(STEEL, [1.15, 1.15, 1.12], { rust: .5, grow: .15 })
        for (const y of [.12, .7, 1.28, 1.86]) g.slab(-1.2, y, .04, 1.2, y + .03, .5, .006)
        for (const x of [-1.18, 1.18]) {
          for (const z of [.07, .47]) g.slab(x - .02, 0, z - .02, x + .02, 2, z + .02, .004)
        }
        g.hit(0, 1, .28, 2.4, 2, .48)
        g.solid = false
        for (const y of [.15, .73, 1.31]) {
          for (let x = -1; x < 1.1; x += .29) {
            const m = r.i(0, 9)
            if (m > 1) {
              g.set(CERAMIC, [1.45, 1.42, 1.3], { rust: .05, grow: .3 }).lathe(x, y, .27, [[.05, 0], [.12, .012 * m], [
                .125,
                .013 * m + .01
              ], [0, .013 * m]], 14)
            }
          }
        }
        g.solid = true
        c.surf([.6, .74, .4])
      }
    })
    for (let x = 2; x < W; x += 4) {
      for (let z = 2; z < D; z += 4) strip(c, x, H - .1, z, [.85, .95, 1], .75, X)
    }
  },
  freezer(k) { // still cold, or not: a century of holding out against a century of warm pipes
    const { c, g, r, W, D, H, T, room } = k
    const cold = coldRoom(room)
    const X = W >= D
    const L = X ? W : D
    const Q = X ? D : W
    const ice = [1.75, 1.95, 2.1]
    const F = { rust: 0, grow: 0 }
    let i = 0
    k.each(() => {
      const t = i++ % 3
      if (t === 0) { // the unit, choked with its own ice
        g.set(PANEL, [1, 1.05, 1.1], { rust: .3, grow: .15 }).slab(-1.1, 1.75, .02, 1.1, 2.6, .6, .03)
        g.set(STEEL, [.2, .2, .2], { ao: .5, grow: .15 }).cyl([-.5, 2.17, .6], [-.5, 2.17, .605], .3, .3, 24).cyl([.5,
          2.17, .6], [.5, 2.17, .605], .3, .3, 24)
        g.set(STEEL, [1, 1, 1], { rust: .3, grow: .15 })
        for (const x of [-.5, .5]) {
          for (let a = 0; a < 5; a++) {
            g.cyl([x, 2.17, .61], [x + Math.cos(a * 1.257) * .27, 2.17 + Math.sin(a * 1.257) * .27, .61], .03, .06, 6)
          }
        }
        pipe(c, [[1, 2.6, .3], [1, H, .3]], .05)
        if (cold) {
          g.solid = false
          g.set(CERAMIC, ice, F)
          for (let q = 0; q < 14; q++) {
            const x = r.r(-1, 1)
            const h = r.r(.1, .55)
            g.cyl([x, 1.78, r.r(.1, .55)], [x, 1.78 - h, .35], r.r(.02, .06), .003, 7, false)
          }
          g.solid = true
        }
        g.push().move(-.2, 0, 0)
        PROPS.crates(c)
        g.pop()
        c.surf([-1.1, .02, 1.1])
      } else {
        g.set(STEEL, [1, 1, 1], { rust: cold ? .2 : .9, grow: .15 })
        for (const y of [.15, .75, 1.35, 1.95]) g.slab(-1.3, y, .04, 1.3, y + .03, .55, .006)
        for (const x of [-1.28, 0, 1.28]) {
          for (const z of [.07, .52]) g.slab(x - .02, 0, z - .02, x + .02, 2.1, z + .02, .004)
        }
        g.hit(0, 1, .3, 2.6, 2.1, .54)
        for (const y of [.18, .78, 1.38]) {
          for (let x = -1.1; x < 1.15; x += .37) {
            if (r.chance(cold ? .85 : .5)) {
              const h = r.r(.18, .42)
              const w = r.r(.12, .17)
              const top = frozen(g, r, x, y, w, h, cold)
              if (cold && r.chance(.6)) {
                g.solid = false
                g.set(CERAMIC, ice, F).blob(x, y + top, .29, w * .85, .02, .15, 11, .15)
                g.solid = true
              }
            }
          }
        }
        c.surf([-.55, .8, .5])
        c.surf([.55, 1.4, .5])
      }
    })
    if (Q >= 8 || L >= 8) { // hooks on a rail
      g.push().move(W / 2, 0, D / 2)
      if (!X) g.rotY(Math.PI / 2)
      const m = Math.floor((L - 3) / .8)
      const coat = r.i(0, m - 1)
      g.set(STEEL, [.8, .8, .8], { rust: .4, grow: .15 }).slab(-L / 2 + .6, H - .3, -.04, L / 2 - .6, H - .2, .04, .008)
      for (let q = 0; q < m; q++) {
        const x = (q - (m - 1) / 2) * .8
        const y = H - .35
        g.solid = false
        g.set(STEEL, BRIGHT, { rust: .3, grow: .15 }).cyl([x, H - .3, 0], [x, y - .3, 0], .01, .01, 6)
        const a = r.r(-.3, .3)
        if (q === coat) {
          const T0 = [.3, .34, .45]
          const P = [[.27, -1.32], [.255, -1.1], [.215, -.85], [.225, -.6], [.24, -.46], [.2, -.37], [.08, -.31], [.07,
            -.27]]
          g.set(STEEL, BRIGHT, { rust: .2, grow: .15 }).tube([[x - .2, y - .42, 0], [x, y - .3, 0], [x + .2, y - .42,
            0]], .008, 5)
          g.set(FABRIC, T0, F).push().move(x, y, 0).basis([1, 0, 0], [0, 1, 0], [0, 0, .5]).lathe(0, 0, 0, P, 20).pop()
          for (const s of [-1, 1]) {
            g.tube([[x + s * .17, y - .42, 0], [x + s * .25, y - .5, 0], [x + s * .3, y - .8, .02], [x + s * .29,
              y - 1.05, .04]], t => .072 - t * .014, 10)
          }
          g.set(FABRIC, T0.map(v => v * .55), F).slab(x - .012, y - 1.3, .1, x + .012, y - .4, .128, .004)
          for (const s of [-1, 1]) {
            g.push().move(x + s * .05, y - .37, .085).rotZ(s * .5).slab(-.03, -.09, 0, .03, .03, .02, .006).pop().slab(
              x + s * .13 - .05,
              y - .98,
              .105,
              x + s * .13 + .05,
              y - .94,
              .125,
              .004
            )
          }
          g.set(CERAMIC, [1.2, 1, .7], F)
          for (let b = 0; b < 4; b++) {
            g.blob(x + .035, y - .55 - b * .16, .125, .011, .011, .006, 8, 0)
          }
          g.solid = true
          c.use('look', [x, y - .7, .2], { what: 'coat', label: 'A coat on a hook' })
        } else if (r.chance(.62)) {
          g.push().move(x, y - .28, 0).rotY(r.r(0, 6.28))
          carcass(g, r, cold ? [1.2, 1.14, 1.02] : [.9, .55, .4], cold, F)
          g.pop()
          g.solid = true
          g.hit(x, y - .9, 0, .3, 1.2, .26)
        }
        g.solid = true
      }
      g.pop()
    }
    // rime drifted up against the foot of the walls
    g.solid = false
    if (cold) {
      g.set(CERAMIC, ice, F)
      for (const [len, flip, put] of [[W, 1, (a, d) => [a, T + d]], [W, 0, (a, d) => [a, D - T - d]], [D, 0,
        (a, d) => [T + d, a]], [D, 1, (a, d) => [W - T - d, a]]])
      {
        for (let a = T + .1; a < len - T - .6;) {
          const w = Math.min(r.r(.7, 2.2), len - T - a)
          const a0 = a
          const wd = r.r(.14, .42)
          const h = r.r(.03, .11)
          const ph = r.r(0, 9)
          const [mx, mz] = put(a + w / 2, .2)
          a += w + (r.chance(.4) ? r.r(.2, 1.6) : -.15)
          if ((k.crossing || []).some(q => Math.hypot(q[0] - mx, q[1] - mz) < 1 + w / 2)) continue
          g.sheet(Math.ceil(w * 11), 5, (u, v) => {
            const t = flip ? 1 - u : u
            const s = Math.max(0, Math.sin(t * Math.PI)) ** .6 *
              (.75 + .25 * Math.sin(t * w * 9 + ph) * Math.sin(t * w * 23 + ph * 2))
            const [x, z] = put(a0 + t * w, v * wd * s)
            return [x, .004 + h * s * (1 - v) ** 1.7, z]
          })
        }
      }
      for (let q = 0; q < W * D * .7; q++) {
        const x = r.r(T, W - T)
        const z = r.r(T, D - T)
        g.cyl([x, H, z], [x, H - r.r(.04, .3), z], r.r(.008, .03), .002, 6, false)
      }
    } else {
      g.set(DIRT, [.5, .4, .3], F)
      for (let q = 0; q < W * D * .3; q++) {
        g.blob(r.r(T, W - T), 0, r.r(T, D - T), r.r(.1, .4), .012, r.r(.1, .4), 9, .3, true)
      }
    }
    g.solid = true
    for (let q = 0; q < Math.ceil(L / 4); q++) {
      const u = (q + .5) * L / Math.ceil(L / 4)
      strip(c, X ? u : W / 2 + .6, H - .1, X ? D / 2 + .6 : u, cold ? [.6, .85, 1] : [.8, .7, .4], cold ? 1.6 : .3, X)
    }
  }
}
