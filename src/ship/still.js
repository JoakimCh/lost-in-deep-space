// The water recycler in some laboratories: one glass in, a column in the middle, one glass out. It is the ship's own,
// white, and runs on its own cell.
// Only the glass is drawn here. What stands in it is drawn picture by picture in src/game/still.js, at the points
// handed over with the use.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, GLOW, LAMP, RUBBER } = M
const TAU = Math.PI * 2
const SHELL = [.93, .93, .9]
const S2 = { rust: .2, grow: .14, ex: 4 }
const K = { rust: 0, grow: .02, ex: 2 }
const CHROME = [1.4, 1.4, 1.38]
const N = { rust: .05, grow: .02 }
const G = { rust: 0, grow: 0 }
// x, radius, height of the three glasses; the liquid stands on FLOOR
export const FLOOR = .935
export const GLASS = [[-.36, .06, .27], [0, .045, .36], [.36, .06, .27]]
const Z = .3

// glass without see-through: rims, a few long highlights and the marks of a scale. The liquid fills what is between
// them
const jar = (g, x, R, h) => {
  g.set(GLOW, [.4, .46, .47], G)
  const ring = y =>
    g.tube(Array.from({ length: 29 }, (_, i) => [x + Math.sin(i / 28 * TAU) * R, y, Z + Math.cos(i / 28 * TAU) * R]),
      .0022, 5)
  ring(FLOOR + h)
  ring(FLOOR + .004)
  for (const a of [-1.25, 1.12, 1.34, 2.6, -2.6]) {
    const s = a === 1.12 ? .0024 : .0011
    g.cyl([x + Math.sin(a) * R, FLOOR, Z + Math.cos(a) * R], [x + Math.sin(a) * R, FLOOR + h, Z + Math.cos(a) * R], s,
      s, 5, false)
  }
  g.set(CERAMIC, [.12, .14, .15], K)
  for (let i = 1; i < 9; i++) {
    const y = FLOOR + h * i / 9
    const w = i % 4 ? .16 : .3
    g.sheet(4, 1, (u, v) => {
      const a = -.75 + u * w
      return [x + Math.sin(a) * (R + .001), y + v * .0016, Z + Math.cos(a) * (R + .001)]
    })
  }
  g.set(STEEL, CHROME, N).lathe(x, FLOOR - .03, Z, [[R + .016, 0], [R + .016, .02], [R + .006, .032], [0, .029]], 28)
}

export const recycler = c => {
  const { g } = c
  const r = diceFor('still', c.seed)
  g.own(r)
  g.set(CERAMIC, SHELL, S2).slab(-.62, .05, .02, .62, .87, .5, .035).slab(-.62, .87, .02, .62, 1.72, .13, .02).slab(
    -.62,
    1.5,
    .02,
    .62,
    1.84,
    .44,
    .05
  )
  g.set(RUBBER, [.3, .3, .32], N).slab(-.58, 0, .05, .58, .05, .46, 0)
  g.set(STEEL, [1.2, 1.2, 1.18], N).slab(-.6, .87, .13, .6, .885, .49, .004)
  // a cool panel behind the glasses, so what is in them shows
  g.set(LAMP, [.8, .92, 1], { ...G, ex: 1 }).slab(-.5, 1.488, .36, .5, 1.499, .385, 0)
  g.set(CERAMIC, [.62, .72, .74], K).slab(-.56, .91, .13, .56, 1.46, .134, 0)
  for (const [x, R, h] of GLASS) {
    g.set(CERAMIC, [.1, .11, .12], K).cyl([x, .885, Z], [x, FLOOR - .03, Z], R + .026, R + .022, 28)
    jar(g, x, R, h)
  }
  // lids, and the glass coil between the first and the column
  g.set(STEEL, CHROME, N)
  for (const [x, R, h] of GLASS) {
    g.lathe(x, FLOOR + h, Z, [[R + .006, 0], [R + .008, .014], [R - .015, .024], [.012, .026], [.012, .05], [0, .05]],
      26).cyl([x, FLOOR + h + .05, Z], [x, 1.5, Z], .007, .007, 9)
  }
  g.set(GLOW, [.36, .43, .44], G)
  {
    const P = []
    for (let i = 0; i <= 90; i++) {
      const u = i / 90
      P.push([-.3 + u * .245, 1.33 + Math.sin(u * TAU * 7) * .034, Z + Math.cos(u * TAU * 7) * .034])
    }
    g.tube(P, .0052, 6)
  }
  // three filters between the column and the clean glass
  for (let i = 0; i < 3; i++) {
    const x = .115 + i * .062
    g.set(CERAMIC, [[.85, .8, .62], [.12, .12, .13], [.75, .86, .9]][i], K).cyl([x, 1.06, .24], [x, 1.27, .24], .024,
      .024, 18)
    g.set(STEEL, CHROME, N).cyl([x, 1.03, .24], [x, 1.06, .24], .027, .027, 18).cyl([x, 1.27, .24], [x, 1.3, .24], .027,
      .027, 18).tube(
        curve([[x - (i ? .062 : .07), i % 2 ? 1.02 : 1.31, .24], [x - .03, i % 2 ? .995 : 1.335, .24], [x,
          i % 2 ? 1.03 : 1.3, .24]], 8),
        .0045,
        6
      )
  }
  // the way in: a steel funnel at the front, on a hose
  g.set(STEEL, CHROME, N).lathe(-.36, .66, .61, [[.012, -.05], [.014, 0], [.082, .085], [.087, .089], [.08, .086], [
    .012,
    .004
  ], [0, .003]], 32).cyl([-.36, .665, .5], [-.36, .665, .59], .011, .011, 10)
  g.set(RUBBER, [.55, .56, .58], N).tube(
    curve([[-.36, .61, .6], [-.36, .5, .6], [-.4, .42, .56], [-.45, .43, .49]], 14),
    .011,
    9
  )
  g.set(CERAMIC, [.8, .62, .08], K).cyl([-.45, .43, .5], [-.45, .43, .508], .024, .024, 18)
  // the way out: a tap over a cup
  g.set(CERAMIC, [.1, .11, .12], K).slab(.24, .5, .44, .48, .8, .503, .012)
  g.set(STEEL, CHROME, N).tube([[.36, .77, .5], [.36, .77, .55], [.36, .735, .555]], .009, 9).slab(.27, .515, .5, .45,
    .527, .6, .004)
  g.set(CERAMIC, SHELL, K).lathe(.36, .528, .555, [[0, 0], [.024, 0], [.033, .085], [.031, .085], [.023, .006], [0,
    .005]], 22)
  text(g, 'WATER RECOVERY', -.2, 1.72, .4415, .07, SHELL, { ink: 1, pad: 0 })
  text(g, 'IN', -.36, .81, .5015, .06, SHELL, { ink: 1, pad: 0 })
  text(g, 'OUT', .36, .83, .5015, .055, SHELL, { ink: 1, pad: 0 })
  g.set(CERAMIC, [.1, .11, .12], K)
  for (let i = 0; i < 3; i++) {
    g.cyl([.34 + i * .07, 1.72, .43], [.34 + i * .07, 1.72, .446], .015, .014, 14)
  }
  g.back()
  g.hit(0, .92, .25, 1.24, 1.84, .5)
  c.lamp([0, 1.3, .62], [.5, .6, .64], 1, 4)
  c.use('recycler', [0, 1.12, .5], { at: GLASS.map(([x]) => g.pt([x, FLOOR, Z])), fun: g.pt([-.36, .745, .61]),
    lamps: [0, 1, 2].map(i => g.pt([.34 + i * .07, 1.72, .447])), tap: g.pt([.36, .73, .555]) })
}
