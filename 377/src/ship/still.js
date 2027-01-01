// The water recycler in some laboratories: one glass in, a column in the middle, one glass out. It is the ship's own,
// white, and runs on its own cell.
// Only the glass is drawn here. What stands in it is drawn picture by picture in src/game/still.js, at the points
// handed over with the use.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, GLOW, LAMP, RUBBER } = MATERIAL
const SHELL = [.93, .93, .9]
const PAINTED = { rust: .2, grow: .14, variant: 4 }
const SMOOTH = { rust: 0, grow: .02, variant: 2 }
const CHROME = [1.4, 1.4, 1.38]
const WORN = { rust: .05, grow: .02 }
const CLEAN = { rust: 0, grow: 0 }
// x, radius, height of the three glasses; the liquid stands on FLOOR
const FLOOR = .935
export const GLASS = [[-.36, .06, .27], [0, .045, .36], [.36, .06, .27]]
const OUT = .3

// glass without see-through: rims, a few long highlights and the marks of a scale. The liquid fills what is between
// them
const jar = (geo, x, radius, height) => {
  geo.set(GLOW, [.4, .46, .47], CLEAN)
  const ring = y =>
    geo.tube(
      Array.from({ length: 29 },
        (_, i) => [x + Math.sin(i / 28 * TAU) * radius, y, OUT + Math.cos(i / 28 * TAU) * radius]),
      .0022,
      5
    )
  ring(FLOOR + height)
  ring(FLOOR + .004)
  for (const index of [-1.25, 1.12, 1.34, 2.6, -2.6]) {
    const radius0 = index === 1.12 ? .0024 : .0011
    geo.cyl([x + Math.sin(index) * radius, FLOOR, OUT + Math.cos(index) * radius], [x + Math.sin(index) * radius,
      FLOOR + height, OUT + Math.cos(index) * radius], radius0, radius0, 5, false)
  }
  geo.set(CERAMIC, [.12, .14, .15], SMOOTH)
  for (let i = 1; i < 9; i++) {
    const y = FLOOR + height * i / 9
    const halfAngle = i % 4 ? .16 : .3
    geo.sheet(4, 1, (u, v) => {
      const angle = -.75 + u * halfAngle
      return [x + Math.sin(angle) * (radius + .001), y + v * .0016, OUT + Math.cos(angle) * (radius + .001)]
    })
  }
  geo.set(STEEL, CHROME, WORN).lathe(x, FLOOR - .03, OUT, [[radius + .016, 0], [radius + .016, .02], [radius + .006,
    .032], [0, .029]], 28)
}

export const recycler = site => {
  const { geo } = site
  const dice = diceFor('still', site.seed)
  geo.own(dice)
  geo.set(CERAMIC, SHELL, PAINTED).slab(-.62, .05, .02, .62, .87, .5, .035).slab(-.62, .87, .02, .62, 1.72, .13, .02)
    .slab(
      -.62,
      1.5,
      .02,
      .62,
      1.84,
      .44,
      .05
    )
  geo.set(RUBBER, [.3, .3, .32], WORN).slab(-.58, 0, .05, .58, .05, .46, 0)
  geo.set(STEEL, [1.2, 1.2, 1.18], WORN).slab(-.6, .87, .13, .6, .885, .49, .004)
  // a cool panel behind the glasses, so what is in them shows
  geo.set(LAMP, [.8, .92, 1], { ...CLEAN, variant: 1 }).slab(-.5, 1.488, .36, .5, 1.499, .385, 0)
  geo.set(CERAMIC, [.62, .72, .74], SMOOTH).slab(-.56, .91, .13, .56, 1.46, .134, 0)
  for (const [x, radius, height] of GLASS) {
    geo.set(CERAMIC, [.1, .11, .12], SMOOTH).cyl([x, .885, OUT], [x, FLOOR - .03, OUT], radius + .026, radius + .022,
      28)
    jar(geo, x, radius, height)
  }
  // lids, and the glass coil between the first and the column
  geo.set(STEEL, CHROME, WORN)
  for (const [x, radius, height] of GLASS) {
    geo.lathe(x, FLOOR + height, OUT, [[radius + .006, 0], [radius + .008, .014], [radius - .015, .024], [.012, .026], [
      .012,
      .05
    ], [0, .05]], 26).cyl([x, FLOOR + height + .05, OUT], [x, 1.5, OUT], .007, .007, 9)
  }
  geo.set(GLOW, [.36, .43, .44], CLEAN)
  {
    const points = []
    for (let i = 0; i <= 90; i++) {
      const u = i / 90
      points.push([-.3 + u * .245, 1.33 + Math.sin(u * TAU * 7) * .034, OUT + Math.cos(u * TAU * 7) * .034])
    }
    geo.tube(points, .0052, 6)
  }
  // three filters between the column and the clean glass
  for (let i = 0; i < 3; i++) {
    const x = .115 + i * .062
    geo.set(CERAMIC, [[.85, .8, .62], [.12, .12, .13], [.75, .86, .9]][i], SMOOTH).cyl([x, 1.06, .24], [x, 1.27, .24],
      .024, .024, 18)
    geo.set(STEEL, CHROME, WORN).cyl([x, 1.03, .24], [x, 1.06, .24], .027, .027, 18).cyl([x, 1.27, .24], [x, 1.3, .24],
      .027, .027, 18).tube(
        curve([[x - (i ? .062 : .07), i % 2 ? 1.02 : 1.31, .24], [x - .03, i % 2 ? .995 : 1.335, .24], [x,
          i % 2 ? 1.03 : 1.3, .24]], 8),
        .0045,
        6
      )
  }
  // the way in: a steel funnel at the front, on a hose
  geo.set(STEEL, CHROME, WORN).lathe(-.36, .66, .61, [[.012, -.05], [.014, 0], [.082, .085], [.087, .089], [.08, .086],
    [
      .012,
      .004
    ], [0, .003]], 32).cyl([-.36, .665, .5], [-.36, .665, .59], .011, .011, 10)
  geo.set(RUBBER, [.55, .56, .58], WORN).tube(
    curve([[-.36, .61, .6], [-.36, .5, .6], [-.4, .42, .56], [-.45, .43, .49]], 14),
    .011,
    9
  )
  geo.set(CERAMIC, [.8, .62, .08], SMOOTH).cyl([-.45, .43, .5], [-.45, .43, .508], .024, .024, 18)
  // the way out: a tap over a cup
  geo.set(CERAMIC, [.1, .11, .12], SMOOTH).slab(.24, .5, .44, .48, .8, .503, .012)
  geo.set(STEEL, CHROME, WORN).tube([[.36, .77, .5], [.36, .77, .55], [.36, .735, .555]], .009, 9).slab(.27, .515, .5,
    .45, .527, .6, .004)
  geo.set(CERAMIC, SHELL, SMOOTH).lathe(.36, .528, .555, [[0, 0], [.024, 0], [.033, .085], [.031, .085], [.023, .006], [
    0,
    .005
  ]], 22)
  text(geo, 'WATER RECOVERY', -.2, 1.72, .4415, .07, SHELL, { ink: 1, pad: 0 })
  text(geo, 'IN', -.36, .81, .5015, .06, SHELL, { ink: 1, pad: 0 })
  text(geo, 'OUT', .36, .83, .5015, .055, SHELL, { ink: 1, pad: 0 })
  geo.set(CERAMIC, [.1, .11, .12], SMOOTH)
  for (let i = 0; i < 3; i++) {
    geo.cyl([.34 + i * .07, 1.72, .43], [.34 + i * .07, 1.72, .446], .015, .014, 14)
  }
  geo.back()
  geo.hit(0, .92, .25, 1.24, 1.84, .5)
  site.lamp([0, 1.3, .62], [.5, .6, .64], 1, 4)
  site.use('recycler', [0, 1.12, .5], { at: GLASS.map(([x]) => geo.point([x, FLOOR, OUT])),
    fun: geo.point([-.36, .745, .61]), lamps: [0, 1, 2].map(i => geo.point([.34 + i * .07, 1.72, .447])),
    tap: geo.point([.36, .73, .555]) })
}
