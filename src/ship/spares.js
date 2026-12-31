// More of what is only kept: drums on a pallet, window panes on edge, light tubes in pigeonholes, ropes on pegs.
import { M, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { spin } from './shared.js'
import { text } from './signs.js'

const { STEEL, FABRIC, CERAMIC, TIMBER, GLOW } = M
const TAU = Math.PI * 2
const WOOD = [1.2, .92, .6]
const N = { rust: 0, grow: .1 }
const S = { rust: .25, grow: .06 }
const L4 = { rust: .12, grow: .14, ex: 4 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const turned = (g, n, P) => {
  for (let i = 0; i + 1 < P.length; i++) spin(g, n, [P[i], P[i + 1]])
}

Object.assign(PROPS, alone({
  drums(c) {
    const { g, r } = c
    const [name, t] = r.pick([['WATER', [.1, .25, .5]], ['SOAP', [.75, .76, .72]], ['BRINE', [.12, .3, .3]], ['SYRUP', [
      .55,
      .34,
      .1
    ]], ['OIL', [.28, .3, .3]]])
    const R = .285
    g.solid = false
    g.set(TIMBER, WOOD.map(v => v * .85), { rust: .2, grow: .12 })
    for (const x of [-.85, 0, .85]) g.slab(x - .05, 0, .06, x + .05, .09, 1.2, .004)
    for (let i = 0; i < 8; i++) {
      g.slab(-.92, .09, .06 + i * .146, .92, .112, .16 + i * .146, .003)
    }
    const drum = (x, y, z) => {
      g.push().move(x, y, z).rotY(r.r(-.25, .25))
      c.hold?.('water', 0, .43, 0, .56, .86, .56)
      const l = r.r(.85, 1.08)
      g.set(CERAMIC, t.map(v => v * l), L4)
      turned(g, 34, [[.262, 0], [R, .03], [R, .27], [R + .011, .285], [R + .011, .3], [R, .315], [R, .57], [R + .011,
        .585], [R + .011, .6], [R, .615], [R, .83], [.268, .868], [.25, .872], [.248, .852], [.001, .852]])
      g.set(CERAMIC, [.12, .12, .12], C2)
      for (const [a, b] of [[.13, .1], [-.14, -.1]]) {
        g.push().move(a, .852, b)
        turned(g, 14, [[.034, 0], [.034, .014], [.001, .015]])
        g.pop()
      }
      g.push().move(0, .44, 0)
      text(g, name, 0, .02, R + .013, .06, [.8, .78, .68], { ink: 1, pad: .4 })
      g.pop()
      g.pop()
    }
    for (const x of [-.61, 0, .61]) {
      for (const z of [.36, .93]) {
        if (z < .5 || r.chance(.72)) drum(x + r.r(-.01, .01), .112, z)
      }
    }
    const up = r.chance(.45)
    if (up) drum(r.pick([-.3, .3]), .984, .36)
    g.solid = true
    g.hit(0, up ? .9 : .5, .36, 1.85, up ? 1.8 : 1, .6)
    g.hit(0, .5, .93, 1.85, 1, .58)
    c.use('look', [0, .8, 1.15], { what: 'drums', label: 'Drums' })
  },
  // spare windows, on edge in a rack lined with felt, crossed with tape so that nobody walks into them
  panes(c) {
    const { g, r } = c
    const w = .78
    const h = 1.42
    g.solid = false
    g.set(TIMBER, WOOD, N).slab(-1.05, .06, .05, 1.05, .12, .75, .004)
    for (const x of [-1, 0, 1]) g.slab(x - .04, 0, .05, x + .04, .06, .75, .003)
    for (const s of [-1, 1]) {
      g.slab(s * 1.0 - .03, .12, .05, s * 1.0 + .03, 1.7, .11, .004).push().move(s * 1.0, .12, .72).rotX(-.4).slab(
        -.028,
        0,
        -.03,
        .028,
        1.55,
        .03,
        .004
      ).pop()
    }
    g.slab(-1.03, 1.2, .1, 1.03, 1.28, .13, .003)
    g.set(FABRIC, [.3, .36, .3], N).slab(-.95, .12, .12, .95, .132, .7, 0)
    const n = r.i(3, 5)
    for (let i = 0; i < n; i++) {
      const z = .2 + i * .085
      const x = r.r(-.1, .1)
      const front = i === n - 1
      const q = r.pick([[1.2, .92, .6], [1.35, 1.3, 1.15], [.7, .5, .32]])
      g.push().move(x, .134, z).rotX(-.075)
      g.set(TIMBER, q, N)
      for (const s of [-1, 1]) {
        g.slab(s * (w - .035) - .035, 0, 0, s * (w - .035) + .035, h, .045, .004).slab(-w + .07, s > 0 ? h - .07 : 0, 0,
          w - .07, s > 0 ? h : .07, .045, .004)
      }
      if (front) {
        g.slab(-.02, .07, .008, .02, h - .07, .038, .002)
        for (const s of [-1, 1]) {
          const a = s < 0 ? -w + .07 : .02
          const b = s < 0 ? -.02 : w - .07
          g.set(GLOW, [.045, .06, .06], { rust: 0, grow: 0 }).quad([a, .07, .02], [b, .07, .02], [b, h - .07, .02], [a,
            h - .07, .02], [0, 0, 1])
          g.set(GLOW, [.12, .14, .135], { rust: 0, grow: 0, ex: 1 })
          for (const [o, k] of [[.1, .05], [.19, .015]]) {
            g.quad([a + o, .2, .0208], [a + o + k, .2, .0208], [a + o + k + .22, h - .25, .0208], [a + o + .22, h - .25,
              .0208], [0, 0, 1])
          }
          g.set(CERAMIC, [.74, .69, .52], C2)
          g.quad([a, .07, .022], [a + .04, .07, .022], [b, h - .07, .022], [b - .04, h - .07, .022], [0, 0, 1]).quad([
            b - .04,
            .07,
            .0228
          ], [b, .07, .0228], [a + .04, h - .07, .0228], [a, h - .07, .0228], [0, 0, 1])
        }
        text(g, 'GLASS ↑', 0, .72, .0465, .06, [.85, .8, .62], { ink: 1, pad: .4 })
      }
      g.pop()
    }
    g.solid = true
    g.hit(0, .8, .4, 2.1, 1.6, .74)
    c.use('look', [0, .9, .75], { what: 'panes', label: 'Window panes' })
  },
  tubes(c) { // light tubes, end on, in a honeycomb of plywood
    const { g, r } = c
    const X = 1.0
    const nx = 9
    const ny = 6
    const cw = X * 2 / nx
    const y0 = .1
    const ch = .245
    const D = .52
    g.solid = false
    g.set(TIMBER, WOOD, N)
    for (let i = 0; i <= nx; i++) {
      g.slab(-X + i * cw - .007, y0, .03, -X + i * cw + .007, y0 + ny * ch, D, 0)
    }
    for (let j = 0; j <= ny; j++) {
      g.slab(-X - .007, y0 + j * ch - .007, .03, X + .007, y0 + j * ch + .007, D + .002, 0)
    }
    g.set(CERAMIC, [.1, .08, .06], L4).slab(-X, y0, .02, X, y0 + ny * ch, .03, 0)
    g.set(TIMBER, WOOD.map(v => v * .8), N)
    for (const x of [-.95, .95]) g.slab(x - .04, 0, .05, x + .04, y0, D - .02, .003)
    for (let j = 0; j < ny; j++) {
      const kind = r.i(0, 3)
      for (let i = 0; i < nx; i++) {
        const left = r.chance(.2) ? 0 : r.i(1, 5)
        const x = -X + (i + .5) * cw
        const y = y0 + j * ch + .008
        for (let q = 0; q < left; q++) {
          const R = [.019, .03, .038, .024][kind]
          const a = x + ((q % 3) - 1) * R * 2.05 + (q > 2 ? R : 0)
          const b = y + R + (q > 2 ? R * 1.75 : 0)
          const z = D - r.r(.02, .1)
          g.push().move(a, b, z).rotX(Math.PI / 2)
          if (kind === 2) {
            g.set(CERAMIC, [.62, .48, .3], L4)
            turned(g, 14, [[R, -.3], [R, 0], [R * .93, 0]])
            g.set(CERAMIC, [.12, .1, .08], C2)
            spin(g, 14, [[R * .93, -.006], [.0005, -.006]])
          } else {
            g.set(CERAMIC, [.9, .91, .9], C2)
            spin(g, 14, [[R, -.3], [R, -.028]])
            g.set(STEEL, [1.3, 1.3, 1.28], S)
            turned(g, 14, [[R + .001, -.028], [R + .001, 0], [.0005, .001]])
            g.set(STEEL, [1.6, 1.25, .6], S)
            for (const s of [-1, 1]) {
              g.quad([s * R * .4 - .002, .008, -.002], [s * R * .4 - .002, .008, .002], [s * R * .4 + .002, .008, .002],
                [s * R * .4 + .002, .008, -.002], [0, 1, 0])
            }
          }
          g.pop()
        }
      }
      text(g, ['L 600', 'L 900', 'PLANS', 'L 300'][kind], -X + cw * .5, y0 + j * ch, D + .004, .02, [.86, .83, .7], {
        ink: 1,
        pad: .2,
        grow: .06
      })
    }
    g.solid = true
    g.hit(0, .8, .28, 2.04, 1.6, .54)
    c.surf([.5, 1.59, .35])
    c.surf([-.5, 1.59, .35])
    c.use('look', [0, 1.1, .6], { what: 'tubes', label: 'Light tubes' })
  },
  coils(c) { // ropes, each on its own peg, made up the same way by the same hands
    const { g, r } = c
    g.solid = false
    g.set(TIMBER, WOOD, N).slab(-1.15, 1.72, .012, 1.15, 1.84, .038, .004)
    for (let i = 0; i < 6; i++) {
      const x = -.95 + i * .38
      g.set(TIMBER, WOOD.map(v => v * .75), N).tube([[x, 1.78, .03], [x, 1.795, .16]], .013, 8)
      if (!r.chance(.86)) continue
      const T = r.pick([[1.15, .9, .56], [1.1, .85, .5], [.95, .92, .82], [.25, .42, .62], [.8, .25, .15]])
      const R = r.r(.009, .016)
      const l = r.r(.2, .34)
      const w = r.r(.075, .11)
      const n = r.i(4, 6)
      g.set(FABRIC, T, { rust: .1, grow: .1 })
      for (let q = 0; q < n; q++) {
        const z = .05 + q * R * 1.9
        const a = l * r.r(.93, 1.06)
        const b = w * r.r(.9, 1.1)
        const o = r.r(-.012, .012)
        const from = g.n
        g.tube(Array.from({ length: 23 }, (_, j) => {
          const e = j / 22 * TAU
          const s = Math.sin(e)
          const k = Math.cos(e)
          return [x + s * b * (1 - .55 * Math.max(0, k)) + o * (1 - k), 1.8 - a + k * a, z]
        }), R, 6)
        g.weave(from, 2, 2)
      }
      // whipped round the waist, the end left hanging
      const y = 1.8 - l * .62
      const from = g.n
      for (let q = 0; q < 4; q++) {
        g.tube(Array.from({ length: 13 }, (_, j) => {
          const e = j / 12 * TAU
          return [x + Math.sin(e) * (w * .8), y + q * R * 1.9 + .004 * e, .05 + n * R * .95 + Math.cos(e) * (n * R + R)]
        }), R, 6)
      }
      g.tube(
        curve([[x + w * .7, y, .06 + n * R], [x + w * .5, y - l * .7, .07 + n * R * 2], [x + w * .3,
          1.8 - l * 2 - r.r(.05, .2), .06]], 9),
        R,
        6
      )
      g.weave(from, 2, 2)
    }
    // blocks
    {
      const x = 0
      const y = .55
      g.set(STEEL, [.5, .5, .5], S).slab(-1.1, y, .012, 1.1, y + .05, .03, .002)
      for (let i = 0; i < 4; i++) {
        if (!r.chance(.8)) continue
        const u = -.8 + i * .53
        const t = r.pick([[.7, .5, .12], [.55, .14, .1], [.35, .4, .4]])
        g.push().move(u, y - .02, .075)
        g.set(STEEL, [.9, .9, .9], S).tube(curve([[0, .06, -.04], [0, .075, 0], [0, .03, .012], [0, 0, 0]], 8), .007, 6)
        g.set(CERAMIC, t, L4)
        for (const s of [-1, 1]) {
          g.push().move(0, -.13, s * .026).rotX(Math.PI / 2).cyl([0, -.004, 0], [0, .004, 0], .085, .085, 20).pop()
        }
        g.set(STEEL, [.8, .8, .8], S).push().move(0, -.13, 0).rotX(Math.PI / 2).cyl([0, -.018, 0], [0, .018, 0], .062,
          .062, 18).cyl([0, -.04, 0], [0, .04, 0], .014, .014, 10).pop()
        g.pop()
      }
    }
    g.solid = true
    g.hit(0, 1.45, .08, 2.3, .8, .16)
    g.hit(0, .48, .07, 2.2, .34, .14)
    c.use('look', [0, 1.5, .2], { what: 'coils', label: 'Ropes' })
  }
}))
