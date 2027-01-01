// What the regulations want in a room (src/plan/rules.js): the first aid box, the eye wash, the drain in the floor. The
// extinguisher is the one from the corridors (extinguisher.js).
// left: 'there', or 'gone' when somebody took it long ago and only the bracket and its outline on the wall are left.
// Origin at the foot of the wall, z out into the room.
import { MATERIAL } from './geo.js'
import { extinguisher } from './extinguisher.js'

const { STEEL, CERAMIC, PANEL, RUBBER } = MATERIAL
const WORN = { rust: .3, grow: .1 }
const WHITE = [.93, .93, .88]
const GREEN = [.06, .42, .2]

const cross = (geo, x, y, z, width) =>
  geo.set(CERAMIC, GREEN, { rust: 0, grow: 0, variant: 4 }).slab(x - width, y - width * .34, z, x + width,
    y + width * .34, z + .003, 0).slab(
      x - width * .34,
      y - width,
      z,
      x + width * .34,
      y + width,
      z + .003,
      0
    )

const screws = (geo, width, y0, y1) => {
  geo.set(STEEL, [.8, .8, .8], { rust: .8 })
  for (const x of [-width, width]) {
    for (const y of [y0, y1]) geo.cyl([x, y, .002], [x, y, .012], .008, .008, 6)
  }
}

const KITS = {
  extinguisher(site, geo, dice, left) {
    if (left === 'there') return extinguisher(site, geo, dice)
    geo.set(CERAMIC, [.84, .83, .77], { rust: .1, grow: .05, variant: 4 }).slab(-.13, .54, .004, .13, 1.36, .012, .003)
    geo.set(STEEL, [1, 1, 1], { rust: .5 }).slab(-.1, 1, .012, .1, 1.03, .05, .003).slab(-.08, .608, .012, .08, .62,
      .19, .003)
    site.use('look', [0, .95, .12], { what: 'bracket', label: 'An empty bracket' })
  },
  firstaid(site, geo, dice, left) {
    const width = .19
    const y0 = 1.3
    const y1 = 1.72
    if (left !== 'there') {
      geo.set(CERAMIC, [1, 1, .97], { rust: 0, grow: 0, variant: 4 }).slab(-width, y0, .001, width, y1, .004, 0)
      screws(geo, width - .04, y0 + .05, y1 - .05)
      return site.use('look', [0, 1.5, .1], { what: 'bracket', label: 'A pale square on the wall' })
    }
    geo.set(PANEL, WHITE, WORN).slab(-width, y0, 0, width, y1, .012, .003).slab(-width, y0, .012, -width + .012, y1,
      .13, .002).slab(
        width - .012,
        y0,
        .012,
        width,
        y1,
        .13,
        .002
      ).slab(-width, y0, .012, width, y0 + .012, .13, .002).slab(-width, y1 - .012, .012, width, y1, .13, .002).slab(
        -width + .012,
        (y0 + y1) / 2,
        .012,
        width - .012,
        (y0 + y1) / 2 + .008,
        .12,
        .001
      )
    const id = site.part([-width, y0, .132], 'door', () => {
      geo.push().move(-width, y0, .132)
      geo.set(PANEL, WHITE, WORN).slab(0, 0, 0, width * 2, y1 - y0, .014, .004)
      cross(geo, width, (y1 - y0) / 2, .014, .085)
      geo.set(STEEL, [1.2, 1.2, 1.2], WORN).slab(width * 2 - .035, .18, .014, width * 2 - .02, .25, .026, .003)
      geo.pop()
    })
    if (id >= 0) site.stash([.02, y0 + .03, .07], id)
    geo.hit(0, (y0 + y1) / 2, .07, width * 2, y1 - y0, .14)
    site.use('look', [0, 1.5, .16], { what: 'firstaid', label: 'A first aid box' })
  },
  eyewash(site, geo, dice) { // a small bowl with two nozzles, a wide green lever, and its sign
    geo.set(CERAMIC, [.84, .95, .88], { ...WORN, variant: 4 }).slab(-.15, 1.42, .002, .15, 1.66, .008, .003)
    geo.set(CERAMIC, GREEN, { rust: 0, grow: 0, variant: 4 }).slab(-.13, 1.44, .008, .13, 1.64, .01, 0)
    geo.set(CERAMIC, [.95, .97, .95], { rust: 0, grow: 0, variant: 4 })
    for (const x of [-.045, .045]) geo.cyl([x, 1.56, .01], [x, 1.56, .013], .028, .028, 14)
    geo.slab(-.08, 1.47, .01, .08, 1.49, .013, 0)
    geo.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([0, 0, .1], [0, .9, .1], .021, .021, 10).cyl([0, .82, .1], [0, .82, .2],
      .018, .018, 8).lathe(0, .86, .2, [[.03, 0], [.12, .05], [.15, .1], [.145, .1], [.11, .056], [0, .02]],
        geo.low ? 16 : 24)
    geo.set(RUBBER, [.9, .75, .15], WORN)
    for (const x of [-.045, .045]) geo.cyl([x, .9, .2], [x, .985, .2], .012, .02, 10)
    geo.set(PANEL, GREEN, WORN).slab(.15, .94, .13, .2, 1.06, .27, .008)
    geo.set(STEEL, [1, 1, 1], WORN).cyl([.1, .92, .2], [.18, .97, .2], .008, .008, 6)
    geo.hit(0, .5, .2, .34, 1, .36)
    site.use('look', [0, 1, .3], { what: 'eyewash', label: 'An eye wash' })
  }
}

export const hang = (kind, ...a) => KITS[kind](...a)
export const HANGS = kind => kind in KITS

// a round grate let into the floor, a little lower than the tiles, and dark round it where the water stood
export function floorDrain(geo, dice, x, z) {
  const radius0 = .11
  const segments = geo.low ? 14 : 22
  geo.solid = false
  geo.set(STEEL, [.5, .5, .5], { rust: .9, grow: .3 }).cyl([x, .001, z], [x, .005, z], radius0 + .025, radius0 + .02,
    segments)
  geo.set(RUBBER, [.02, .02, .02], { rust: 0, grow: 0 }).cyl([x, .005, z], [x, .0065, z], radius0, radius0, segments)
  geo.set(STEEL, [1, 1, 1], { rust: .7, grow: .2 })
  for (let i = -3; i <= 3; i++) {
    const v = i * .028
    const length = Math.sqrt(radius0 * radius0 - v * v)
    geo.slab(x + v - .006, .0065, z - length, x + v + .006, .01, z + length, 0)
  }
  geo.solid = true
}
