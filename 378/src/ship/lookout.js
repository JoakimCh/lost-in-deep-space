// The lookouts, at the hull, looking out into space: coin viewers, benches bent to a back, planters behind them, and
// the enamel board that says what there is to see.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, TIMBER, CERAMIC, RUBBER, DIRT } = MATERIAL
const IRON = [.28, .29, .3]
const BRASS = [1.6, 1.2, .7]
const WORN = { rust: .45, grow: .1 }
const PAINTED = { rust: .25, grow: .12, variant: 4 }
const CLEAN = { rust: 0, grow: .05 }

export function viewer(site, nod) { // stands at the origin and looks along +z; the eye is at 1.24
  site.geo.loose(diceFor('telescope', site.seed, ...site.geo.spot()), (geo, room) => {
    const col = [[.3, .42, .4], [.5, .12, .08], [.2, .28, .42]][site.seed % 3]
    geo.set(STEEL, IRON, WORN).lathe(0, 0, 0, [[.21, 0], [.21, .022], [.17, .035], [.1, .06], [.065, .12], [.052, .2], [
      .047,
      .9
    ], [.06, .93], [.06, .96], [.045, .98], [.045, 1.03], [0, 1.03]], 18)
    geo.set(STEEL, BRASS, WORN)
    for (let i = 0; i < 4; i++) {
      const x = i * TAU / 4 + .785
      geo.cyl([Math.cos(x) * .17, .03, Math.sin(x) * .17], [Math.cos(x) * .17, .044, Math.sin(x) * .17], .014, .013, 6)
    }
    geo.set(STEEL, IRON, WORN).tube([[-.175, 1.24, 0], [-.175, 1.12, 0], [-.12, 1.045, 0], [.12, 1.045, 0], [.175, 1.12,
      0], [.175, 1.24, 0]], .016, 8)
    geo.push().move(0, 1.24, 0).rotX(nod)
    for (const side of [-1, 1]) {
      geo.set(STEEL, BRASS, WORN).cyl([side * .15, 0, 0], [side * .2, 0, 0], .03, .026, 14)
    }
    const axisZ = [-.17, -.165, -.12, -.02, .1, .2, .235, .235]
    const RADII = [.1, .122, .142, .152, .15, .138, .13, .118]
    const axisY = [.055, .075, .098, .112, .1, .078, .07, .058]
    const squarer = cosine => Math.sign(cosine) * Math.abs(cosine) ** .62
    geo.set(CERAMIC, col, PAINTED).sheet(28, geo.low ? 12 : 7, (u, v) => {
      const at = Math.min(6.999, v * 7)
      const i = at | 0
      const share = at - i
      const blend = table => table[i] + (table[i + 1] - table[i]) * share
      const x = u * TAU
      return [squarer(Math.cos(x)) * blend(RADII), squarer(Math.sin(x)) * blend(axisY), blend(axisZ)]
    }, 1)
    geo.set(CERAMIC, [.03, .03, .035], CLEAN).slab(-.112, -.05, .222, .112, .05, .226, 0).slab(-.098, -.052, -.168,
      .098, .052, -.164, 0)
    for (const place of [-.056, .056]) {
      geo.set(STEEL, BRASS, WORN).cyl([place, .005, .15], [place, .005, .236], .045, .047, 18)
      geo.set(CERAMIC, [.02, .035, .06], { rust: 0, grow: 0, variant: 2 }).cyl([place, .005, .232], [place, .005,
        .2375], .039, .036, 18)
      geo.set(STEEL, BRASS, WORN).cyl([place * .62, .012, -.16], [place * .62, .012, -.205], .024, .023, 14)
      geo.set(RUBBER, [.25, .25, .25], CLEAN).cyl([place * .62, .012, -.2], [place * .62, .012, -.232], .024, .031, 14)
      geo.set(CERAMIC, [.01, .015, .02], { rust: 0, grow: 0, variant: 2 }).cyl([place * .62, .012, -.23], [place * .62,
        .012, -.2325], .022, .022, 12)
    }
    geo.set(STEEL, BRASS, WORN).slab(.045, -.085, -.176, .1, -.03, -.166, .002)
    geo.set(CERAMIC, [.02, .02, .02], CLEAN).slab(.07, -.077, -.178, .075, -.045, -.1755, 0)
    for (const side of [-1, 1]) {
      geo.set(STEEL, IRON, WORN).tube(
        curve([[side * .13, -.03, -.12], [side * .19, -.05, -.17], [side * .2, -.05, -.26]], 7),
        .009,
        7
      ).set(RUBBER, [.25, .25, .25], CLEAN).cyl([side * .199, -.05, -.21], [side * .2, -.05, -.29], .015, .015, 10)
    }
    geo.pop()
  })
  site.geo.hit(0, .7, 0, .3, 1.4, .4)
}

// the line he sits on, from the front edge up to the shoulders: z, y
const BACK = [[.27, .4], [.285, .43], [.22, .452], [.1, .445], [-.04, .43], [-.16, .427], [-.24, .455], [-.29, .54], [
  -.33,
  .66
], [-.37, .79], [-.4, .9]]

export function bench(site, list, what = 'view') { // looks along +z
  site.geo.loose(diceFor('telescope bench', site.seed, ...site.geo.spot([0, .4, 0])), (geo, dice) => {
    const wood = [1.35, 1.02, .7]
    for (let i = 1; i < BACK.length - 1; i++) {
      if (i > 7 && dice.chance(.06)) continue
      const [z0, y0] = BACK[i]
      const [z1, y1] = BACK[i + 1]
      const distance = Math.hypot(z1 - z0, y1 - y0)
      geo.push().move(0, (y0 + y1) / 2, (z0 + z1) / 2).rotX(Math.atan2(-(y1 - y0), z1 - z0))
      const shade = dice.between(.85, 1.1)
      geo.set(TIMBER, wood.map(v => v * shade), { rust: .1, grow: .12 }).box(0, 0, 0, list, .024, distance - .014, .005)
      geo.pop()
    }
    geo.set(STEEL, IRON, WORN)
    const count = Math.max(2, Math.round(list / 1.1))
    for (let i = 0; i < count; i++) {
      const x = -list / 2 + .18 + i * (list - .36) / (count - 1)
      geo.tube(BACK.slice(1).map(([z, y]) => [x, y - .03, z - (y > .5 ? .022 : 0)]), .017, 7)
      geo.tube(curve([[x, .41, .2], [x, .25, .16], [x, .1, .22], [x, .012, .29]], 9), .018, 7)
      geo.tube(curve([[x, .4, -.18], [x, .22, -.16], [x, .1, -.24], [x, .012, -.33]], 9), .018, 7)
      geo.tube([[x, .2, .16], [x, .2, -.17]], .011, 6)
      for (const z of [.29, -.33]) geo.cyl([x, 0, z], [x, .014, z], .034, .03, 10)
      if (!i || i === count - 1) {
        geo.tube(curve([[x, .42, .23], [x, .6, .24], [x, .655, .17], [x, .65, -.05], [x, .66, -.31]], 12), .015, 7)
      }
    }
  })
  const { geo } = site
  geo.hit(0, .24, 0, list, .47, .58)
  geo.hit(0, .7, -.36, list, .45, .1)
  site.use('seat', [0, .6, 0], { what, facing: [0, 0, 1] })
}

export function planter(site, list) { // a long trough, still full of something
  const count = Math.round(list / .34)
  site.geo.loose(diceFor('telescope cup', site.seed, ...site.geo.spot([0, .2, 0])), (geo, room) => {
    geo.set(CERAMIC, [.62, .6, .54], PAINTED).slab(-list / 2, .05, -.2, list / 2, .5, -.17, .008).slab(-list / 2, .05,
      .17, list / 2, .5, .2, .008).slab(-list / 2, .05, -.17, -list / 2 + .03, .5, .17, .008).slab(list / 2 - .03, .05,
        -.17, list / 2, .5, .17, .008)
      .slab(-list / 2 - .012, .47, -.212, list / 2 + .012, .5, -.16, .006).slab(-list / 2 - .012, .47, .16,
        list / 2 + .012, .5, .212, .006)
    geo.set(STEEL, IRON, WORN).slab(-list / 2 + .05, 0, -.15, list / 2 - .05, .05, .15, 0)
    geo.set(DIRT, [.6, .5, .4], { grow: .5, rust: 0 }).sheet(count * 2, 3,
      (u, v) => [(u - .5) * (list - .06), .455 + .02 * Math.sin(u * 23) * Math.sin(v * 5), .17 - v * .34], 2)
  })
  const { geo } = site
  const dice = diceFor('telescope turn', site.seed, Math.round(geo.point([0, 0, 0])[0] * 20))
  geo.hit(0, .25, 0, list, .5, .4)
  for (let i = 0; i < count; i++) {
    if (dice.chance(.72)) {
      site.plant([-list / 2 + .2 + i * (list - .4) / Math.max(1, count - 1), .46, dice.between(-.07, .07)],
        dice.between(.28, .62))
    }
  }
}

// breast high, tipped towards whoever reads it. The names have been rubbed away by fingers
export function board(site) {
  site.geo.loose(diceFor('telescope rail', site.seed, ...site.geo.spot([0, .9, 0])), (geo, dice) => {
    geo.set(STEEL, IRON, WORN)
    for (const x of [-.55, .55]) {
      geo.slab(x - .03, 0, -.04, x + .03, .84, .04, .006).slab(x - .1, 0, -.12, x + .1, .02, .12, .004)
    }
    geo.push().move(0, .9, 0).rotY(Math.PI).rotX(-Math.PI / 2 + .55)
    geo.set(STEEL, IRON, WORN).slab(-.79, -.27, -.03, .79, .27, -.008, .006)
    geo.set(CERAMIC, [.74, .74, .66], { rust: .1, grow: .1, variant: 4 }).slab(-.76, -.24, -.008, .76, .24, 0, .003)
    geo.set(STEEL, BRASS, WORN)
    for (const x of [-.73, .73]) {
      for (const y of [-.21, .21]) geo.cyl([x, y, 0], [x, y, .004], .009, .008, 8)
    }
    text(geo, 'THE SKY FROM HERE', -.44, .175, .001, .05, [.1, .2, .24], { pad: .4 })
    const ink = [.1, .16, .18]
    const line = place => {
      for (let i = 0; i < place.length - 1; i++) {
        const [hereX, hereY] = place[i]
        const [nextX, nextY] = place[i + 1]
        const distance = Math.hypot(nextX - hereX, nextY - hereY) || 1
        const x = -(nextY - hereY) / distance * .0016
        const y = (nextX - hereX) / distance * .0016
        geo.quad([hereX - x, hereY - y, .0012], [nextX - x, nextY - y, .0012], [nextX + x, nextY + y, .0012], [
          hereX + x,
          hereY + y,
          .0012
        ], [0, 0, 1])
      }
    }
    // the stars one could see when it was drawn, some of them joined by lines, four of them numbered
    geo.set(CERAMIC, ink, CLEAN)
    line(Array.from({ length: 33 }, (_, i) => [-.7 + i / 32 * 1.4, .11 - .05 * (i / 16 - 1) ** 2]))
    line([[-.72, -.12], [.72, -.12]])
    const at = []
    const dot = (x, y, size) =>
      geo.quad([x - size, y, .0013], [x, y - size, .0013], [x + size, y, .0013], [x, y + size, .0013], [0, 0, 1])
    for (let index = 0; index < 60; index++) {
      const points = [dice.between(-.68, .68), dice.between(-.1, .055)]
      at.push(points)
      dot(...points, dice.between(.0015, .0045))
    }
    for (let width = 0; width < 4; width++) {
      const x = -.54 + width * .36
      const points = at.filter(point => Math.abs(point[0] - x) < .15).sort((a, b) => a[0] - b[0]).slice(0, 5)
      line(points)
      if (points[0]) {
        text(geo, String(width + 1), points[0][0], points[0][1] + .022, .0014, .022, [.42, .09, .05], { pad: .5 })
      }
      text(geo, String(width + 1), -.68 + width * .36, -.17, .0014, .022, [.42, .09, .05], { pad: .5 })
    }
    geo.pop()
  })
  site.geo.hit(0, .48, 0, 1.4, .96, .4)
  site.use('look', [0, .95, 0], { what: 'skyboard', label: 'A board about the view' })
}

export function lantern(site, variant) { // a street lamp, for a street indoors
  site.geo.loose(diceFor('telescope foot', site.seed, ...site.geo.spot()), geo => {
    geo.set(STEEL, [.5, .55, .52], WORN).lathe(0, 0, 0, [[.2, 0], [.2, .05], [.15, .09], [.13, .3], [.09, .36], [.075,
      .42], [.05, .5], [.04, 1.2], [.052, 1.22], [.052, 1.27], [.036, 1.3], [.03, 2.42], [.055, 2.45], [.055, 2.5], [
      .09,
      2.56
    ], [.1, 2.6], [0, 2.6]], 18)
    for (let i = 0; i < 8; i++) {
      const x = i * TAU / 8
      geo.cyl([Math.cos(x) * .128, .1, Math.sin(x) * .128], [Math.cos(x) * .108, .3, Math.sin(x) * .108], .012, .01, 5)
    }
    geo.tube([[-.24, 2.3, 0], [.24, 2.3, 0]], .011, 6)
    for (const side of [-1, 1]) geo.blob(side * .25, 2.3, 0, .02, .02, .02, 8, 0)
    geo.set(MATERIAL.LAMP, variant ? [1, .8, .52] : [.16, .155, .14], { variant }).blob(0, 2.78, 0, .185, .195, .185,
      20, 0)
    geo.set(STEEL, [.5, .55, .52], WORN).lathe(0, 2.95, 0, [[.1, 0], [.09, .03], [.03, .06], [.012, .13], [0, .14]], 14)
  })
  site.geo.hit(0, 1.2, 0, .32, 2.4, .32)
  if (variant) site.lamp([0, 2.72, 0], [2.2, 1.7, 1.05], variant, 7)
}
