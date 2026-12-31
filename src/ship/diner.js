// The diner's counter: fluted on the side of the stools, a row of steel cupboards, drawers and shelves on the side
// where the work was done, and the coffee machine.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, PAPER, GLOW } = MATERIAL
const PAINTED = { rust: .25, grow: .14, variant: 4 }
const WORN = { rust: .3, grow: .06 }
const BRIGHT = [1.35, 1.35, 1.3]
const DARK = [.05, .05, .05]

// from `start` to `until` along x, .6 deep round z, the stools at -z
export function counter(site, col, start, until, z) {
  const { geo } = site
  const dice = diceFor('counter', site.seed)
  const wide = until - start
  geo.own(dice)
  geo.set(STEEL, [.55, .55, .55], WORN).slab(start + .03, 0, z - .25, until - .03, .1, z + .22, 0)
  geo.set(CERAMIC, col, PAINTED).slab(start, .1, z - .28, until, .98, z - .02, .004).slab(start, .1, z - .28,
    start + .03, .98, z + .3, .004)
    .slab(until - .03, .1, z - .28, until, .98, z + .3, .004).slab(start, .1, z - .02, until, .125, z + .28, 0)
  const ribs = Math.round(wide / .125)
  const seg = geo.low ? 3 : 6
  const from = geo.vertexCount
  geo.set(CERAMIC, col, PAINTED)
  {
    const count = ribs * seg
    const id = (i, j) => {
      const u = i / count
      const sine = Math.abs(Math.sin(u * ribs * Math.PI))
      return [until - wide * u, j ? .9 : .2, z - .283 - .022 * sine ** .7]
    }
    for (let i = 0; i < count; i++) {
      const corner1 = id(i, 0)
      const corner2 = id(i + 1, 0)
      const deltaZ = corner2[2] - corner1[2]
      const distance = Math.hypot(wide / count, deltaZ)
      geo.quad(corner1, corner2, id(i + 1, 1), id(i, 1), [deltaZ / distance, 0, -(wide / count) / distance], [
        corner1[0],
        .2,
        corner2[0],
        .2,
        corner2[0],
        .9,
        corner1[0],
        .9
      ])
    }
  }
  geo.set(STEEL, BRIGHT, WORN).slab(start - .004, .1, z - .312, until + .004, .2, z - .28, .004).slab(start - .004, .9,
    z - .312, until + .004, .98, z - .28, .004)
  geo.set(CERAMIC, [.7, .69, .64], { rust: .03, grow: .14, variant: 4 }).slab(start - .1, .985, z - .42, until + .1,
    1.043, z + .38, .012)
  geo.set(STEEL, BRIGHT, WORN)
  for (const [x0, z0, x1, z1] of [[start - .104, z - .424, until + .104, z - .416], [start - .104, z + .376,
    until + .104, z + .384], [
    start - .104,
    z - .42,
    start - .096,
    z + .38
  ], [until + .096, z - .42, until + .104, z + .38]]) {
    geo.slab(x0, .99, z0, x1, 1.036, z1, .001)
    for (const y of [1.003, 1.013, 1.023]) {
      if (z1 - z0 < .01) geo.slab(x0, y - .0016, z0 - .002, x1, y + .0016, z1 + .002, 0)
    }
  }
  // the working side
  const count = Math.max(3, Math.round(wide / .92))
  const fullWidth = (wide - .06) / count
  const depth = z + .285
  let last = ''
  for (let i = 0; i < count; i++) {
    const x = start + .03 + i * fullWidth
    const right = x + fullWidth
    let sort
    do sort = dice.pick(['doors', 'doors', 'drawers', 'shelf', 'shelf', 'cold'])
    while (sort === last && sort !== 'shelf')
    last = sort
    geo.set(STEEL, [.9, .9, .88], WORN).slab(right - .012, .125, z - .02, right, .985, depth, 0)
    if (!i) geo.slab(x, .125, z - .02, x + .012, .985, depth, 0)
    const handle = (x0, y0, x1, y1) =>
      geo.set(STEEL, BRIGHT, WORN).tube([[x0, y0, depth + .012], [x0, y0, depth + .045], [x1, y1, depth + .045], [x1,
        y1, depth + .012]], .008, 7)
    if (sort === 'doors') {
      for (const end of [0, 1]) {
        const u = x + .02 + end * (fullWidth / 2 - .008)
        const v = u + fullWidth / 2 - .03
        geo.set(STEEL, [1.05, 1.05, 1.02], WORN).slab(u, .14, depth - .02, v, .965, depth, .004).slab(u + .05, .19,
          depth, v - .05, .915, depth + .006, .004)
        const width = end ? u + .025 : v - .025
        handle(width, .62, width, .8)
      }
    } else if (sort === 'drawers') {
      let y = .14
      for (const height of [.33, .24, .21]) {
        const out = dice.chance(.12) ? dice.between(.05, .16) : 0
        geo.set(STEEL, [1.05, 1.05, 1.02], WORN).slab(x + .02, y, depth - .02 + out, right - .02, y + height,
          depth + out, .004)
        if (out) {
          geo.slab(x + .04, y + .02, depth - .2, x + .05, y + height - .04, depth + out - .01, 0).slab(right - .05,
            y + .02, depth - .2, right - .04, y + height - .04, depth + out - .01, 0).slab(x + .04, y + .02, depth - .2,
              right - .04, y + .03, depth + out - .01, 0)
        }
        geo.push().move(0, 0, out)
        handle(x + fullWidth / 2 - .11, y + height - .055, x + fullWidth / 2 + .11, y + height - .055)
        geo.pop()
        geo.set(PAPER, [1, .96, .85], { rust: 0, variant: 99 }).slab(x + .05, y + height - .09, depth + out, x + .13,
          y + height - .045, depth + out + .002, 0)
        y += height + .012
      }
    } else if (sort === 'cold') {
      geo.set(CERAMIC, [.86, .86, .82], PAINTED).slab(x + .02, .3, depth - .02, right - .02, .965, depth + .02, .018)
      geo.set(STEEL, [.3, .3, .3], WORN).slab(x + .02, .14, depth - .03, right - .02, .285, depth - .015, 0)
      geo.set(STEEL, [.8, .8, .8], WORN)
      for (let height = 0; height < 5; height++) {
        geo.slab(x + .04, .155 + height * .026, depth - .015, right - .04, .166 + height * .026, depth - .006, 0)
      }
      geo.set(STEEL, BRIGHT, WORN).slab(x + .07, .72, depth + .02, x + .1, .9, depth + .06, .008).slab(x + .06, .78,
        depth + .02, x + .13, .84, depth + .035, .005)
      geo.set(CERAMIC, [.2, .2, .2], PAINTED).slab(right - .17, .885, depth + .02, right - .06, .925, depth + .024,
        .001)
    } else {
      geo.set(STEEL, [.95, .95, .93], WORN).slab(x, .54, z - .02, right, .556, depth - .02, .001)
      for (const y of [.128, .558]) {
        for (let index = x + .12; index < right - .08; index += .2) {
          const roll = dice.random()
          const farZ = z + .13
          if (roll < .32) {
            geo.set(CERAMIC, [.9, .88, .8], PAINTED)
            const count = dice.whole(3, 11)
            geo.lathe(index, y, farZ, [[.045, 0], [.082, .014], [.086, .014 + count * .011], [.078,
              .014 + count * .011], [.05, .004 + count * .011], [0, .003 + count * .011]], 16)
          } else if (roll < .56) {
            for (let j = 0; j < 2; j++) {
              geo.set(CERAMIC, dice.pick([[.92, .9, .82], [.45, .1, .07]]), PAINTED).lathe(index, y + j * .085, farZ, [[
                0,
                0
              ], [.03, 0], [.04, .08], [.036, .08], [.028, .01], [0, .01]], 12)
            }
          } else if (roll < .7) {
            geo.set(STEEL, BRIGHT, WORN).lathe(index, y, farZ, [[0, 0], [.08, 0], [.085, .15], [.09, .155], [.078, .15],
              [.075, .01], [0, .01]], 16)
          } else if (roll < .82) {
            geo.set(CERAMIC, dice.pick([[.6, .1, .06], [.7, .5, .08], [.35, .2, .08]]), PAINTED).lathe(index, y, farZ, [
              [0, 0],
              [.034, 0],
              [.036, .12],
              [.02, .15],
              [.012, .19],
              [0, .19]
            ], 12)
          }
        }
      }
    }
  }
  geo.set(STEEL, BRIGHT, WORN).cyl([start + .1, .2, z - .47], [until - .1, .2, z - .47], .022, .022, 12)
  for (let i = 0, count = Math.max(2, Math.round(wide / 1.4)); i <= count; i++) {
    const x = start + .2 + (wide - .4) * i / count
    geo.tube([[x, .2, z - .47], [x, .2, z - .36], [x, .15, z - .31]], .014, 7).cyl([x, .15, z - .318], [x, .15,
      z - .31], .035, .035, 12)
  }
  geo.back()
  geo.hit((start + until) / 2, .52, z, wide + .2, 1.05, .76)
}

// .8 wide on the counter, worked from +z, its back to the customers
export function coffee(site, x, y, z, name) {
  const { geo } = site
  const dice = diceFor('till', site.seed)
  const cream = [.8, .76, .64]
  geo.own(dice)
  for (const u of [-.34, .34]) {
    for (const v of [-.14, .16]) {
      geo.set(RUBBER, [.3, .3, .3], { rust: 0 }).cyl([x + u, y, z + v], [x + u, y + .03, z + v], .025, .022, 10)
    }
  }
  geo.set(STEEL, BRIGHT, WORN).slab(x - .4, y + .03, z - .2, x + .4, y + .1, z + .26, .012)
  geo.set(CERAMIC, cream, PAINTED).slab(x - .4, y + .1, z - .2, x + .4, y + .5, z + .05, .045).slab(x - .4, y + .34, z,
    x + .4, y + .5, z + .22, .04)
  geo.set(STEEL, BRIGHT, WORN).slab(x - .385, y + .5, z - .185, x + .385, y + .512, z + .2, .004)
  for (const side of [-1, 1]) {
    geo.tube([[x + side * .375, y + .51, z - .17], [x + side * .375, y + .56, z - .17], [x + side * .375, y + .56,
      z + .18], [
      x + side * .375,
      y + .51,
      z + .18
    ]], .006, 6)
  }
  geo.tube([[x - .375, y + .56, z - .17], [x + .375, y + .56, z - .17]], .006, 6)
  geo.set(STEEL, [.35, .35, .35], WORN)
  for (let i = 0; i < 15; i++) {
    geo.slab(x - .36 + i * .05, y + .1, z + .07, x - .335 + i * .05, y + .108, z + .25, 0)
  }
  for (const u of [-.17, .1]) {
    geo.set(STEEL, BRIGHT, WORN).cyl([x + u, y + .35, z + .13], [x + u, y + .29, z + .13], .045, .045, 20).cyl([x + u,
      y + .29, z + .13], [x + u, y + .262, z + .13], .037, .034, 20).tube([[x + u, y + .262, z + .13], [x + u, y + .235,
        z + .13]], .009, 7).cyl([x + u, y + .277, z + .165], [x + u, y + .27, z + .2], .009, .009, 8)
    geo.set(CERAMIC, DARK, PAINTED).cyl([x + u, y + .27, z + .2], [x + u, y + .245, z + .32], .013, .017, 10)
  }
  geo.set(STEEL, BRIGHT, WORN).tube(
    curve([[x + .32, y + .36, z + .2], [x + .33, y + .3, z + .25], [x + .34, y + .14, z + .24]], 9),
    .006,
    7
  )
  geo.set(CERAMIC, DARK, PAINTED).cyl([x + .32, y + .42, z + .22], [x + .32, y + .42, z + .255], .028, .024, 12)
  geo.set(STEEL, BRIGHT, WORN).cyl([x - .32, y + .42, z + .22], [x - .32, y + .42, z + .232], .042, .042, 18)
  geo.set(PAPER, [1, 1, .95], { rust: 0, variant: 3 }).cyl([x - .32, y + .42, z + .232], [x - .32, y + .42, z + .234],
    .036, .036, 18)
  for (let i = 0; i < 4; i++) {
    geo.set(GLOW, [[.2, .03, .01], [.02, .12, .04], [.14, .08, .01], [.05, .05, .05]][i], { variant: 0, rust: 0,
      grow: 0 })
      .cyl([x - .17 + i * .09, y + .43, z + .22], [x - .17 + i * .09, y + .43, z + .232], .014, .013, 12)
  }
  geo.push().move(x, y + .33, z - .203).rotY(Math.PI)
  text(geo, name, 0, 0, 0, .075, [.42, .06, .04], { pad: .5 })
  geo.set(STEEL, BRIGHT, WORN).slab(-.37, -.13, 0, .37, -.118, .006, .001).slab(-.37, .12, 0, .37, .132, .006, .001)
  geo.pop()
  for (let i = 0; i < 7; i++) {
    if (dice.chance(.75)) {
      geo.set(CERAMIC, dice.pick([[.92, .9, .82], [.45, .1, .07]]), PAINTED).lathe(x - .3 + i * .1, y + .512,
        z - .08 + (i % 2) * .13, [[0, .07], [.025, .07], [.036, 0], [.031, 0], [.022, .06], [0, .06]], 12)
    }
  }
  geo.back()
  geo.hit(x, y + .28, z, .8, .56, .46)
}

export function pie(geo, x, y, z, dice) { // on its stand since the last shift
  const was = geo.solid
  geo.solid = false
  geo.set(CERAMIC, [.92, .9, .82], PAINTED).lathe(x, y, z, [[.1, 0], [.1, .008], [.02, .025], [.018, .1], [.03, .112], [
    .17,
    .118
  ], [.178, .13], [.165, .126], [0, .124]], 26)
  const crust = [.42, .24, .09]
  const count = 24
  const cut = dice.between(.7, 1.5)
  const surfaceAt = (end, v) => {
    const from = cut / 2 + end * (Math.PI * 2 - cut)
    const radius = v < .3 ? .11 + v / .3 * .035 : .145 * (1 - (v - .3) / .7) + (v < .4 ? .006 * Math.cos(from * 26) : 0)
    const height = v < .3
      ? v / .3 * .04
      : .04 + .012 * Math.sin((v - .3) / .7 * 2.2) + .002 * Math.sin(from * 9 + v * 11)
    return [x + Math.cos(from) * radius, y + .126 + height, z - Math.sin(from) * radius]
  }
  geo.set(CERAMIC, crust, { rust: 0, grow: .1, variant: 4 }).sheet(geo.low ? count : count * 3, 9, surfaceAt, 1)
  geo.set(CERAMIC, [.2, .03, .04], { rust: 0, grow: .1, variant: 4 })
  for (const end of [0, 1]) {
    const corner3 = surfaceAt(end, .3)
    const corner4 = surfaceAt(end, 1)
    geo.quad([x, y + .126, z], [corner3[0], y + .126, corner3[2]], corner3, corner4, null)
    geo.quad(corner4, corner3, [corner3[0], y + .126, corner3[2]], [x, y + .126, z], null)
  }
  geo.solid = was
}
