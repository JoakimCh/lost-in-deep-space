// What else a gym has: wall bars, a rack of kit, and two bicycles that go nowhere.
// Wall pieces: the wall is z = 0, the room +z.
import { MATERIAL, curve, plank } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, TIMBER } = MATERIAL
const CLEAN = { rust: 0, grow: .04 }
const HOUSE = { rust: .3, grow: .1, variant: 4 }
const CHROME = [1.3, 1.3, 1.28]
const DARK = [.2, .2, .22]
const ring = (geo, round, radius, count = 32) =>
  geo.tube(
    Array.from({ length: count + 1 },
      (_, i) => [Math.sin(i * TAU / count) * round, Math.cos(i * TAU / count) * round, 0]),
    radius,
    7
  )

function rope(geo, dice, tint) { // a skipping rope doubled over a peg at the origin
  geo.set(FABRIC, tint, CLEAN)
  const long = dice.between(.75, .95)
  const spread = dice.between(.05, .09)
  for (const side of [-1, 1]) {
    geo.tube(
      curve([[0, .012, .03], [side * spread, -.1, .035], [side * spread * 1.25, -long * .5, .03], [side * spread * .8,
        -long, .03]], 14),
      .0055,
      6
    )
    geo.set(TIMBER, [1.3, .55, .3], CLEAN).cyl([side * spread * .8, -long + .01, .03], [side * spread * .75,
      -long - .13, .03], .013, .017, 10)
    geo.set(FABRIC, tint, CLEAN)
  }
  geo.tube(
    curve([[-spread * .4, 0, .04], [-spread * .5, -long * .62, .05], [0, -long * .7, .05], [spread * .5, -long * .62,
      .05], [spread * .4, 0, .04]], 16),
    .0055,
    6
  )
}

Object.assign(PROPS, alone({
  wallbars(site) { // three bays, fifteen bars, worn pale where the feet go
    const { geo, dice } = site
    const tint = [1.9, 1.42, .92]
    geo.solid = false
    geo.set(TIMBER, tint.map(v => v * .8), CLEAN)
    for (const x of [-1.27, -.42, .42, 1.27]) {
      geo.slab(x - .02, .02, .03, x + .02, 2.36, .13, .005).slab(x - .02, 2.22, .1, x + .02, 2.36, .24, .008)
      geo.set(STEEL, CHROME, { rust: .3, grow: .02 })
      for (const y of [.3, 1.3, 2.1]) geo.slab(x + .02, y, .012, x + .055, y + .05, .034, .002)
      geo.set(TIMBER, tint.map(v => v * .8), CLEAN)
    }
    for (let i = 0; i < 15; i++) {
      const top = i === 14
      const y = top ? 2.31 : .14 + i * .148
      const z = top ? .2 : .088
      for (let index = 0; index < 3; index++) {
        geo.set(TIMBER, plank(dice, i < 5 ? tint.map(v => v * 1.15) : tint, .92, 1.08), { rust: 0, grow: 0 }).cyl([
          -1.27 + index * .847,
          y,
          z
        ], [-1.27 + (index + 1) * .847, y, z], .0165, .0165, 10, false)
      }
    }
    if (dice.chance(.6)) {
      const x = dice.between(-.2, .2) + dice.pick([-.85, 0, .85]) - .18
      const y = .14 + dice.whole(7, 10) * .148
      const width = .36
      const tint = dice.pick([[1.5, 1.45, 1.3], [.5, .8, .85], [1.2, .75, .5]])
      const above = dice.between(.35, .5)
      const below = dice.between(.2, .4)
      const firstVertex = geo.vertexCount
      geo.set(FABRIC, tint, CLEAN)
      const band = (pos, edge) => {
        const distance = edge - Math.abs(pos)
        return distance > .05 && distance < .11
      }
      for (const side of [1, -1]) {
        const firstVertex = geo.vertexCount
        geo.sheet(26, 20, (u, v) => {
          const along = side > 0 ? u : 1 - u
          const lay = .021 + side * .0015
          const place = (v - above / (above + below)) * (above + below)
          const angle = Math.PI * .5 * Math.max(-1, Math.min(1, place / .035))
          const spread = Math.min(1, Math.abs(place) * 4)
          const wave = spread *
            (.011 + .009 * Math.sin(along * 21 + place * 3) + .003 * Math.sin(along * 47 + 1 - place * 6))
          const end = Math.max(0, Math.abs(place) - .035)
          return [x + width * (.5 + (along - .5) * (.93 + .1 * spread)) + .008 * spread * Math.sin(place * 9),
            y + Math.cos(angle) * lay - end * (1 - .035 * along + .015 * Math.sin(along * 5)),
            .088 - Math.sin(angle) * (lay + wave)]
        })
        geo.paint(firstVertex, (u, v) => {
          const place = (v - above / (above + below)) * (above + below)
          return band(place, place < 0 ? above : below) ? tint.map(z => z * .45) : tint
        })
      }
      geo.weave(firstVertex, width * 3, 2)
    } // a towel over a bar
    geo.solid = true
    geo.hit(0, 1.18, .1, 2.6, 2.36, .16)
    site.use('look', [0, 1.3, .16], { what: 'wallbars', label: 'The wall bars' })
  },
  kit(site) { // hoops, ropes, and heavy balls on two shelves
    const { geo, dice } = site
    const tint = [1.05, .76, .5]
    geo.solid = false
    geo.set(TIMBER, tint, CLEAN).slab(-.95, 1.72, .012, .95, 1.84, .034, .004)
    for (const x of [-.95, .93]) geo.slab(x, 0, .02, x + .022, .95, .36, .003)
    for (const y of [.12, .62]) {
      geo.slab(-.93, y, .02, .93, y + .02, .36, .002).slab(-.93, y + .02, .345, .93, y + .055, .36, .002)
    }
    const pegs = [-.75, -.42, -.09, .24, .5, .75]
    for (const peg of pegs) {
      geo.set(TIMBER, [1.4, 1, .62], CLEAN).push().move(peg, 1.78, .03).rotX(1.35).cyl([0, 0, 0], [0, .13, 0], .011,
        .013, 9)
        .pop()
    }
    const HOOP = [[.7, .12, .07], [.1, .32, .55], [.75, .55, .1], [.15, .42, .2]]
    for (let i = 0, count = dice.whole(2, 4); i < count; i++) {
      geo.push().move(-.585 + dice.between(-.02, .02), 1.795 - .37, .055 + i * .02).rotZ(dice.between(-.05, .05))
      geo.set(CERAMIC, HOOP[(i + site.who[0]) % 4], { rust: 0, grow: .06, variant: 4 })
      ring(geo, .36, .0095)
      geo.pop()
    }
    for (const peg of pegs.slice(2)) {
      if (dice.chance(.75)) {
        geo.push().move(peg, 1.8, .05)
        rope(geo, dice, dice.pick([[1.1, 1, .8], [.7, .16, .1], [.2, .35, .5]]))
        geo.pop()
      }
    }
    for (const y of [.14, .64]) {
      for (let x = -.8; x < .85;) {
        const radiusX = dice.between(.095, .135)
        if (dice.chance(.85) && x + 2 * radiusX < .92) {
          geo.push().move(x + radiusX, y + radiusX * .97, .19).rotY(dice.between(0, 6)).rotX(dice.between(0, 3))
          geo.set(CERAMIC, dice.pick([[.3, .15, .07], [.22, .1, .05], [.4, .24, .12]]), { rust: 0, grow: .08,
            variant: 4 }).blob(
              0,
              0,
              0,
              radiusX,
              radiusX,
              radiusX,
              18,
              0
            )
          geo.set(CERAMIC, [.09, .05, .03], CLEAN)
          for (const angle of [0, 1.05, 2.09]) {
            geo.push().rotY(angle)
            ring(geo, radiusX + .0004, .0022, 22)
            geo.pop()
          }
          geo.pop()
        }
        x += 2 * radiusX + dice.between(.03, .09)
      }
    }
    geo.solid = true
    geo.hit(0, .48, .19, 1.92, .96, .36)
    geo.hit(0, 1.5, .06, 1.92, .7, .1)
    site.use('look', [0, 1.1, .3], { what: 'kit', label: 'The kit' })
  },
  // two of them, nose to the wall, a heavy wheel in front and a strap round it to make it harder
  bicycle(site) {
    const { geo, dice } = site
    const pale = dice.pick([[.74, .73, .68], [.55, .13, .09], [.2, .34, .46]])
    for (const x of [-.45, .45]) {
      geo.solid = false
      geo.push().move(x + dice.between(-.04, .04), 0, .02).rotY(dice.between(-.05, .05))
      const height = dice.between(.86, .96)
      geo.set(CERAMIC, DARK, HOUSE)
      for (const z of [.2, 1.12]) {
        geo.slab(-.24, .012, z - .025, .24, .05, z + .025, .008)
        geo.set(RUBBER, [.3, .3, .3], CLEAN)
        for (const side of [-1, 1]) geo.cyl([side * .22, 0, z], [side * .22, .055, z], .03, .028, 12)
        geo.set(CERAMIC, DARK, HOUSE)
      }
      geo.set(CERAMIC, pale, HOUSE).tube([[0, .06, .2], [0, .1, .4], [0, .1, .95], [0, .06, 1.12]], .03, 9).tube([[0,
        .1, .72], [0, .55, .9]], .028, 10).tube([[0, .1, .42], [0, .5, .46], [0, .92, .36]], .026, 10).tube([[0, .5,
          .47], [
          0,
          .42,
          .84
        ]], .022, 9)
      geo.set(STEEL, CHROME, { rust: .2, grow: .02 }).tube([[0, .54, .895], [0, height, 1.03]], .016, 10).tube([[0, .9,
        .365], [0, 1.08, .32]], .015, 10)
      // saddle
      geo.push().move(0, height, 1.03)
      geo.set(CERAMIC, [.06, .06, .065], { rust: 0, grow: .05, variant: 4 })
      for (const top of [1, 0]) {
        geo.sheet(18, 9, (u, v) => {
          const angle = (top ? u : 1 - u) * TAU
          const share = .03 + v * .97
          const cosine = Math.cos(angle)
          const width = cosine > 0 ? .115 : .115 * (1 + cosine * .72)
          return [Math.sin(angle) * width * share,
            .05 + .014 * cosine * share + (top ? .012 - .042 * share ** 4 : -.03),
            cosine * (cosine > 0 ? .11 : .17) * share]
        })
      }
      geo.pop()
      geo.set(STEEL, CHROME, { rust: .2, grow: .02 }).tube(
        curve([[-.23, 1.06, .5], [-.24, 1.1, .36], [-.14, 1.1, .29], [0, 1.08, .32], [.14, 1.1, .29], [.24, 1.1, .36], [
          .23,
          1.06,
          .5
        ]], 22),
        .0125,
        8
      )
      geo.set(RUBBER, [.25, .25, .25], CLEAN)
      for (const side of [-1, 1]) {
        geo.cyl([side * .23, 1.063, .49], [side * .239, 1.095, .385], .018, .018, 10)
      }
      for (const side of [-1, 1]) {
        geo.push().move(side * .05, .33, .36).rotZ(Math.PI / 2)
        geo.set(CERAMIC, [.12, .12, .13], HOUSE).cyl([0, -.012, 0], [0, .012, 0], .24, .24, 30)
        geo.set(STEEL, CHROME, { rust: .2, grow: 0 }).cyl([0, -.02, 0], [0, .02, 0], .035, .035, 14)
        geo.pop()
      }
      geo.set(FABRIC, [.8, .7, .5], CLEAN).sheet(24, 1, (u, v) => {
        const angle = -.4 + u * 3.6
        return [(v - .5) * .05 * -1, .33 + Math.sin(angle) * .247, .36 + Math.cos(angle) * -.247]
      })
      const angle0 = dice.between(0, 6)
      geo.set(CERAMIC, pale, HOUSE).slab(.055, .24, .32, .085, .43, .8, .014)
      geo.set(STEEL, CHROME, { rust: .2, grow: 0 })
      for (const side of [-1, 1]) {
        const angle = angle0 + (side > 0 ? Math.PI : 0)
        const y = .34 + Math.sin(angle) * .16
        const z = .72 + Math.cos(angle) * .16
        geo.tube([[side * .1, .34, .72], [side * .115, y, z]], .01, 7)
        geo.set(CERAMIC, [.07, .07, .07], CLEAN).slab(side * .165 - .045, y - .012, z - .045, side * .165 + .045,
          y + .012, z + .045, .004)
        geo.set(STEEL, CHROME, { rust: .2, grow: 0 })
      }
      geo.cyl([-.1, .34, .72], [.1, .34, .72], .014, .014, 10)
      geo.push().move(0, 1.11, .3).rotX(.9)
      geo.set(CERAMIC, [.1, .1, .1], CLEAN).lathe(0, 0, 0, [[.055, 0], [.06, .008], [.06, .03], [.054, .034]], 24)
      geo.set(CERAMIC, [.85, .83, .74], { rust: 0, grow: 0, variant: 2 }).cyl([0, 0, 0], [0, .03, 0], .054, .054, 24)
      geo.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: 0, variant: 2 })
      for (let i = 0; i < 9; i++) {
        geo.push().rotY(-2.2 + i * .55)
        geo.slab(-.002, .0302, -.047, .002, .031, -.036, 0)
        geo.pop()
      }
      geo.set(CERAMIC, [.6, .07, .04], { rust: 0, grow: 0, variant: 2 }).push().rotY(2.2).slab(-.0015, .031, -.04,
        .0015, .0325, .01, 0).pop()
      geo.pop()
      geo.pop()
      geo.solid = true
      geo.hit(x, .5, .66, .5, 1, 1.1)
    }
    site.use('look', [0, .95, .7], { what: 'bicycle', label: 'The bicycles' })
  }
}))
