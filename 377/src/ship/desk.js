// The control desk: two cheeks cut in one piece, room for the knees between two cupboards, a padded edge, and the
// screens set into a face that leans back under a hood.
import { MATERIAL } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, PAPER, RUBBER, LAMP } = MATERIAL
const SAY = ['TRIM', 'PUMP', 'VENT', 'LOCK', 'FEED', 'AUX', 'BUS', 'HEAT', 'FLOW', 'MAIN', 'RELAY', 'BILGE', 'LAMPS',
  'AIR']
const DARK = [.45, .45, .45]

// [height, depth] of the cheeks, from the deck up and over
const EDGE = [[0, .5], [.6, .55], [.69, .715], [.765, .715], [.955, .39], [1.72, .325], [1.79, .45], [1.95, .435], [
  1.985,
  .4
], [1.985, .02]]

export function desk(site, { screen, lights, keys, gaugeFlat, dangling }) {
  const { geo, dice: roomDice } = site
  const fullWidth = 2.9
  const wide = fullWidth / 2
  const lip = .035
  const deskDice = diceFor('desk', site.seed, ...geo.spot())
  const painted = { rust: .4, grow: .16, variant: 4 }
  const worn = { rust: .5, grow: .1 }
  const body = site.tint2.map(v => v * .8 + .06)
  const pale = deskDice.pick([[.6, .58, .5], [.5, .53, .5], [.44, .47, .5]])
  geo.own(deskDice)
  const over = (pts, x0, x1) => {
    for (let i = 1; i < pts.length; i++) {
      const [height0, depth0] = pts[i - 1]
      const [height1, depth1] = pts[i]
      geo.quad([x0, height0, depth0], [x1, height0, depth0], [x1, height1, depth1], [x0, height1, depth1], null)
    }
  }
  geo.set(CERAMIC, body, painted)
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -wide : wide - lip
    const x1 = x0 + lip
    over(EDGE, x0, x1)
    for (let i = 1; i < EDGE.length - 1; i++) {
      const [y0, z0] = EDGE[i - 1]
      const [y1, z1] = EDGE[i]
      geo.quad([x1, y0, z0], [x1, y0, .02], [x1, y1, .02], [x1, y1, z1], [1, 0, 0])
      geo.quad([x0, y0, .02], [x0, y0, z0], [x0, y1, z1], [x0, y1, .02], [-1, 0, 0])
    }
  }
  const left = -wide + lip
  const width = wide - lip
  geo.set(CERAMIC, pale, painted)
  over([[.9, .4], [.93, .372], [1.72, .31]], left, width)
  geo.set(CERAMIC, body, painted)
  over([[1.72, .31], [1.78, .436], [1.94, .425], [1.975, .39], [1.975, .02]], left, width)
  // under the desk: a cupboard at each end, a kick plate and a rail for the feet
  geo.set(CERAMIC, body.map(v => v * .55), painted)
  over([[0, .14], [.8, .14]], left, width)
  geo.quad([left, .71, .14], [width, .71, .14], [width, .695, .69], [left, .695, .69], [0, -1, 0])
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? left : width - .46
    const x1 = x0 + .46
    const x = x0 + .23
    geo.set(CERAMIC, body, painted).slab(x0, .08, .14, x1, .7, .5, .006)
    geo.set(CERAMIC, [.12, .12, .12], painted).slab(x0, 0, .14, x1, .08, .45, .004)
    geo.set(CERAMIC, body.map(v => v * .92), painted).slab(x0 + .02, .1, .5, x1 - .02, .675, .514, .005)
    geo.set(CERAMIC, [.05, .05, .05], painted)
    for (let i = 0; i < 6; i++) {
      geo.slab(x - .13, .16 + i * .034, .513, x + .13, .174 + i * .034, .5155, .001)
    }
    geo.set(STEEL, [.9, .9, .88], worn).cyl([x - side * .15, .56, .512], [x - side * .15, .56, .53], .017, .015, 12)
      .slab(
        x - side * .15 - .004,
        .535,
        .529,
        x - side * .15 + .004,
        .585,
        .537,
        .002
      )
  }
  geo.set(STEEL, [.8, .8, .8], worn).tube([[left + .45, .15, .4], [width - .45, .15, .4]], .017, 8)
  for (const x of [-.45, .45]) geo.tube([[x, 0, .3], [x, .13, .36], [x, .15, .4]], .011, 6)
  // the sloping top, with its plates let into it
  geo.push().move(0, .74, .62).rotX(.38)
  geo.set(CERAMIC, pale, painted).slab(left, 0, -.6, width, .05, .07, .006)
  geo.set(RUBBER, [.35, .33, .3], { rust: 0, grow: .08 }).tube([[left, .03, .085], [width, .03, .085]], .031, 10)
  for (let i = 0; i < 7; i++) {
    const x = -wide + .25 + i * .4
    const kind = roomDice.whole(0, 4)
    geo.set(CERAMIC, [.13, .135, .14], painted).slab(x - .185, .05, -.36, x + .185, .054, .025, .001)
    geo.set(CERAMIC, [.3, .31, .31], painted).slab(x - .178, .05, -.353, x + .178, .058, .018, .002)
    geo.set(STEEL, [1, 1, .95], worn)
    for (const u of [-.163, .163]) {
      for (const v of [-.338, .003]) geo.cyl([x + u, .058, v], [x + u, .0605, v], .007, .006, 7)
    }
    if (kind < 2) {
      for (let j = 0; j < 12; j++) {
        const keyX = x - .12 + (j % 4) * .08
        const keyZ = -.25 + (j / 4 | 0) * .1
        const on = roomDice.chance(.25)
        const col = on
          ? roomDice.pick([[1, .5, .1], [.3, 1, .3], [1, .15, .1]])
          : roomDice.pick([[.5, .5, .45], [.45, .12, .1], [.6, .5, .2]])
        geo.set(CERAMIC, [.06, .06, .06], { rust: 0, grow: .05, variant: 4 }).box(keyX, .06, keyZ, .062, .01, .062,
          .002)
        geo.set(on ? LAMP : CERAMIC, col, { rust: 0, grow: .08,
          variant: on ? roomDice.pick([1, roomDice.whole(2, 250)]) : 0 }).box(keyX, .07, keyZ, .05, .024, .05, .008)
      }
    } else if (kind === 2) {
      gaugeFlat(site, x - .085, .058, -.22)
      gaugeFlat(site, x + .085, .058, -.22)
      for (const u of [-.085, .085]) {
        const phase = deskDice.between(0, 6)
        geo.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: .05, variant: 4 }).cyl([x + u, .058, -.075], [x + u, .085,
          -.075], .03, .025, 16)
        geo.set(CERAMIC, [.8, .78, .7], { rust: 0, variant: 4 }).slab(x + u + Math.cos(phase) * .015 - .003, .085,
          -.075 + Math.sin(phase) * .015 - .003, x + u + Math.cos(phase) * .015 + .003, .087,
          -.075 + Math.sin(phase) * .015 + .003, .001)
      }
    } // sliders in their slots
    else if (kind === 3) {
      for (let j = 0; j < 4; j++) {
        const width = x - .12 + j * .08
        const v = -.15 + roomDice.between(-.07, .07)
        geo.set(CERAMIC, [.03, .03, .03], { rust: 0, grow: .05, variant: 4 }).slab(width - .006, .058, -.26,
          width + .006, .0595, -.04, .001)
        geo.set(STEEL, DARK, worn).cyl([width, .055, v], [width, .085, v], .005, .005, 6)
        geo.set(CERAMIC, j === 3 ? [.5, .08, .05] : [.55, .53, .47], { rust: 0, grow: .06, variant: 4 }).slab(
          width - .021,
          .08,
          v - .014,
          width + .021,
          .1,
          v + .014,
          .006
        )
      }
    } else {
      keys(site, x, .055, -.14, .31, .27, 5)
    }
  }
  geo.pop()
  // the screens, set into the face
  // what each plate is for
  geo.push().move(0, 1.32, .345).rotX(-.079)
  for (let i = 0; i < 4; i++) {
    const x = -wide + .42 + i * .69
    geo.set(CERAMIC, [.1, .1, .1], painted).slab(x - .315, -.29, -.03, x + .315, .285, .004, .003)
    screen(site, x, .005, .012, .5, .4, roomDice.chance(.4), 0)
    text(geo, String(i + 1), x - .28, .325, .004, .04, [.05, .055, .06])
  }
  for (let i = 0; i < 7; i++) {
    text(geo, deskDice.pick(SAY) + ' ' + deskDice.whole(1, 9), -wide + .25 + i * .4, -.343, .004, .03, [.05, .055, .06],
      {
        width: .3
      })
  }
  geo.pop()
  geo.push().move(0, 1.86, .432).rotX(-.07)
  lights(site, -1.3, -.03, .001, 26, 2, .104, .05)
  geo.pop()
  // somebody's note
  if (deskDice.chance(.55)) {
    const x = deskDice.between(-1.2, 1.1)
    geo.push().move(x, 1.7, .33).rotX(-.079).rotZ(deskDice.between(-.12, .12))
    geo.set(PAPER, [1, .9, .5], { rust: 0, grow: .1, variant: deskDice.whole(0, 7) % 2 }).quad([-.045, -.05, .001], [
      .045,
      -.05,
      .012
    ], [
      .045,
      .05,
      .001
    ], [-.045, .05, .001], null)
    geo.pop()
  }
  dangling(site, [deskDice.pick([-.7, .7]), .69, .3], .5, 3)
  geo.back()
  geo.hit(0, .45, .36, fullWidth, .9, .72)
  geo.hit(0, 1.45, .22, fullWidth, 1.1, .44)
}
