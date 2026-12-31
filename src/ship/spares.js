// More of what is only kept: drums on a pallet, window panes on edge, light tubes in pigeonholes, ropes on pegs.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { spin } from './shared.js'
import { text } from './signs.js'

const { STEEL, FABRIC, CERAMIC, TIMBER, GLOW } = MATERIAL
const TAU = Math.PI * 2
const WOOD = [1.2, .92, .6]
const CLEAN = { rust: 0, grow: .1 }
const WORN = { rust: .25, grow: .06 }
const PAINTED = { rust: .12, grow: .14, variant: 4 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const turned = (geo, stepsU, place) => {
  for (let i = 0; i + 1 < place.length; i++) spin(geo, stepsU, [place[i], place[i + 1]])
}

Object.assign(PROPS, alone({
  drums(site) {
    const { geo, dice } = site
    const [name, tint] = dice.pick([['WATER', [.1, .25, .5]], ['SOAP', [.75, .76, .72]], ['BRINE', [.12, .3, .3]], [
      'SYRUP',
      [
        .55,
        .34,
        .1
      ]
    ], ['OIL', [.28, .3, .3]]])
    const depth = .285
    geo.solid = false
    geo.set(TIMBER, WOOD.map(v => v * .85), { rust: .2, grow: .12 })
    for (const x of [-.85, 0, .85]) geo.slab(x - .05, 0, .06, x + .05, .09, 1.2, .004)
    for (let i = 0; i < 8; i++) {
      geo.slab(-.92, .09, .06 + i * .146, .92, .112, .16 + i * .146, .003)
    }
    const drum = (x, y, z) => {
      geo.push().move(x, y, z).rotY(dice.between(-.25, .25))
      site.hold?.('water', 0, .43, 0, .56, .86, .56)
      const shade = dice.between(.85, 1.08)
      geo.set(CERAMIC, tint.map(v => v * shade), PAINTED)
      turned(geo, 34, [[.262, 0], [depth, .03], [depth, .27], [depth + .011, .285], [depth + .011, .3], [depth, .315], [
        depth,
        .57
      ], [depth + .011, .585], [depth + .011, .6], [depth, .615], [depth, .83], [.268, .868], [.25, .872], [.248, .852],
        [.001, .852]])
      geo.set(CERAMIC, [.12, .12, .12], SMOOTH)
      for (const [x, index] of [[.13, .1], [-.14, -.1]]) {
        geo.push().move(x, .852, index)
        turned(geo, 14, [[.034, 0], [.034, .014], [.001, .015]])
        geo.pop()
      }
      geo.push().move(0, .44, 0)
      text(geo, name, 0, .02, depth + .013, .06, [.8, .78, .68], { ink: 1, pad: .4 })
      geo.pop()
      geo.pop()
    }
    for (const x of [-.61, 0, .61]) {
      for (const z of [.36, .93]) {
        if (z < .5 || dice.chance(.72)) drum(x + dice.between(-.01, .01), .112, z)
      }
    }
    const up = dice.chance(.45)
    if (up) drum(dice.pick([-.3, .3]), .984, .36)
    geo.solid = true
    geo.hit(0, up ? .9 : .5, .36, 1.85, up ? 1.8 : 1, .6)
    geo.hit(0, .5, .93, 1.85, 1, .58)
    site.use('look', [0, .8, 1.15], { what: 'drums', label: 'Drums' })
  },
  // spare windows, on edge in a rack lined with felt, crossed with tape so that nobody walks into them
  panes(site) {
    const { geo, dice } = site
    const width = .78
    const height = 1.42
    geo.solid = false
    geo.set(TIMBER, WOOD, CLEAN).slab(-1.05, .06, .05, 1.05, .12, .75, .004)
    for (const x of [-1, 0, 1]) geo.slab(x - .04, 0, .05, x + .04, .06, .75, .003)
    for (const side of [-1, 1]) {
      geo.slab(side * 1.0 - .03, .12, .05, side * 1.0 + .03, 1.7, .11, .004).push().move(side * 1.0, .12, .72).rotX(-.4)
        .slab(
          -.028,
          0,
          -.03,
          .028,
          1.55,
          .03,
          .004
        ).pop()
    }
    geo.slab(-1.03, 1.2, .1, 1.03, 1.28, .13, .003)
    geo.set(FABRIC, [.3, .36, .3], CLEAN).slab(-.95, .12, .12, .95, .132, .7, 0)
    const count = dice.whole(3, 5)
    for (let i = 0; i < count; i++) {
      const z = .2 + i * .085
      const x = dice.between(-.1, .1)
      const front = i === count - 1
      const tint = dice.pick([[1.2, .92, .6], [1.35, 1.3, 1.15], [.7, .5, .32]])
      geo.push().move(x, .134, z).rotX(-.075)
      geo.set(TIMBER, tint, CLEAN)
      for (const side of [-1, 1]) {
        geo.slab(side * (width - .035) - .035, 0, 0, side * (width - .035) + .035, height, .045, .004).slab(
          -width + .07,
          side > 0 ? height - .07 : 0,
          0,
          width - .07,
          side > 0 ? height : .07,
          .045,
          .004
        )
      }
      if (front) {
        geo.slab(-.02, .07, .008, .02, height - .07, .038, .002)
        for (const side of [-1, 1]) {
          const x0 = side < 0 ? -width + .07 : .02
          const x1 = side < 0 ? -.02 : width - .07
          geo.set(GLOW, [.045, .06, .06], { rust: 0, grow: 0 }).quad([x0, .07, .02], [x1, .07, .02], [x1, height - .07,
            .02], [x0, height - .07, .02], [0, 0, 1])
          geo.set(GLOW, [.12, .14, .135], { rust: 0, grow: 0, variant: 1 })
          for (const [first, amount] of [[.1, .05], [.19, .015]]) {
            geo.quad([x0 + first, .2, .0208], [x0 + first + amount, .2, .0208], [x0 + first + amount + .22,
              height - .25, .0208], [x0 + first + .22, height - .25, .0208], [0, 0, 1])
          }
          geo.set(CERAMIC, [.74, .69, .52], SMOOTH)
          geo.quad([x0, .07, .022], [x0 + .04, .07, .022], [x1, height - .07, .022], [x1 - .04, height - .07, .022], [0,
            0, 1]).quad([
              x1 - .04,
              .07,
              .0228
            ], [x1, .07, .0228], [x0 + .04, height - .07, .0228], [x0, height - .07, .0228], [0, 0, 1])
        }
        text(geo, 'GLASS ↑', 0, .72, .0465, .06, [.85, .8, .62], { ink: 1, pad: .4 })
      }
      geo.pop()
    }
    geo.solid = true
    geo.hit(0, .8, .4, 2.1, 1.6, .74)
    site.use('look', [0, .9, .75], { what: 'panes', label: 'Window panes' })
  },
  tubes(site) { // light tubes, end on, in a honeycomb of plywood
    const { geo, dice } = site
    const wide = 1.0
    const count = 9
    const rows = 6
    const width = wide * 2 / count
    const y0 = .1
    const height = .245
    const depth = .52
    geo.solid = false
    geo.set(TIMBER, WOOD, CLEAN)
    for (let i = 0; i <= count; i++) {
      geo.slab(-wide + i * width - .007, y0, .03, -wide + i * width + .007, y0 + rows * height, depth, 0)
    }
    for (let j = 0; j <= rows; j++) {
      geo.slab(-wide - .007, y0 + j * height - .007, .03, wide + .007, y0 + j * height + .007, depth + .002, 0)
    }
    geo.set(CERAMIC, [.1, .08, .06], PAINTED).slab(-wide, y0, .02, wide, y0 + rows * height, .03, 0)
    geo.set(TIMBER, WOOD.map(v => v * .8), CLEAN)
    for (const x of [-.95, .95]) geo.slab(x - .04, 0, .05, x + .04, y0, depth - .02, .003)
    for (let j = 0; j < rows; j++) {
      const kind = dice.whole(0, 3)
      for (let i = 0; i < count; i++) {
        const tubes = dice.chance(.2) ? 0 : dice.whole(1, 5)
        const x = -wide + (i + .5) * width
        const y = y0 + j * height + .008
        for (let index = 0; index < tubes; index++) {
          const radius = [.019, .03, .038, .024][kind]
          const hereX = x + ((index % 3) - 1) * radius * 2.05 + (index > 2 ? radius : 0)
          const hereY = y + radius + (index > 2 ? radius * 1.75 : 0)
          const z = depth - dice.between(.02, .1)
          geo.push().move(hereX, hereY, z).rotX(Math.PI / 2)
          if (kind === 2) {
            geo.set(CERAMIC, [.62, .48, .3], PAINTED)
            turned(geo, 14, [[radius, -.3], [radius, 0], [radius * .93, 0]])
            geo.set(CERAMIC, [.12, .1, .08], SMOOTH)
            spin(geo, 14, [[radius * .93, -.006], [.0005, -.006]])
          } else {
            geo.set(CERAMIC, [.9, .91, .9], SMOOTH)
            spin(geo, 14, [[radius, -.3], [radius, -.028]])
            geo.set(STEEL, [1.3, 1.3, 1.28], WORN)
            turned(geo, 14, [[radius + .001, -.028], [radius + .001, 0], [.0005, .001]])
            geo.set(STEEL, [1.6, 1.25, .6], WORN)
            for (const side of [-1, 1]) {
              geo.quad([side * radius * .4 - .002, .008, -.002], [side * radius * .4 - .002, .008, .002], [
                side * radius * .4 + .002,
                .008,
                .002
              ], [side * radius * .4 + .002, .008, -.002], [0, 1, 0])
            }
          }
          geo.pop()
        }
      }
      text(geo, ['L 600', 'L 900', 'PLANS', 'L 300'][kind], -wide + width * .5, y0 + j * height, depth + .004, .02, [
        .86,
        .83,
        .7
      ], {
        ink: 1,
        pad: .2,
        grow: .06
      })
    }
    geo.solid = true
    geo.hit(0, .8, .28, 2.04, 1.6, .54)
    site.surf([.5, 1.59, .35])
    site.surf([-.5, 1.59, .35])
    site.use('look', [0, 1.1, .6], { what: 'tubes', label: 'Light tubes' })
  },
  coils(site) { // ropes, each on its own peg, made up the same way by the same hands
    const { geo, dice } = site
    geo.solid = false
    geo.set(TIMBER, WOOD, CLEAN).slab(-1.15, 1.72, .012, 1.15, 1.84, .038, .004)
    for (let i = 0; i < 6; i++) {
      const x = -.95 + i * .38
      geo.set(TIMBER, WOOD.map(v => v * .75), CLEAN).tube([[x, 1.78, .03], [x, 1.795, .16]], .013, 8)
      if (!dice.chance(.86)) continue
      const tint = dice.pick([[1.15, .9, .56], [1.1, .85, .5], [.95, .92, .82], [.25, .42, .62], [.8, .25, .15]])
      const radius = dice.between(.009, .016)
      const length = dice.between(.2, .34)
      const width = dice.between(.075, .11)
      const count = dice.whole(4, 6)
      geo.set(FABRIC, tint, { rust: .1, grow: .1 })
      for (let index = 0; index < count; index++) {
        const z = .05 + index * radius * 1.9
        const long = length * dice.between(.93, 1.06)
        const wide = width * dice.between(.9, 1.1)
        const offset = dice.between(-.012, .012)
        const from = geo.vertexCount
        geo.tube(Array.from({ length: 23 }, (_, i) => {
          const angle = i / 22 * TAU
          const sine = Math.sin(angle)
          const cosine = Math.cos(angle)
          return [x + sine * wide * (1 - .55 * Math.max(0, cosine)) + offset * (1 - cosine), 1.8 - long + cosine * long,
            z]
        }), radius, 6)
        geo.weave(from, 2, 2)
      }
      // whipped round the waist, the end left hanging
      const y = 1.8 - length * .62
      const from = geo.vertexCount
      for (let index = 0; index < 4; index++) {
        geo.tube(Array.from({ length: 13 }, (_, i) => {
          const angle = i / 12 * TAU
          return [x + Math.sin(angle) * (width * .8), y + index * radius * 1.9 + .004 * angle,
            .05 + count * radius * .95 + Math.cos(angle) * (count * radius + radius)]
        }), radius, 6)
      }
      geo.tube(
        curve([[x + width * .7, y, .06 + count * radius], [x + width * .5, y - length * .7, .07 + count * radius * 2], [
          x + width * .3,
          1.8 - length * 2 - dice.between(.05, .2),
          .06
        ]], 9),
        radius,
        6
      )
      geo.weave(from, 2, 2)
    }
    // blocks
    {
      const x = 0
      const y = .55
      geo.set(STEEL, [.5, .5, .5], WORN).slab(-1.1, y, .012, 1.1, y + .05, .03, .002)
      for (let i = 0; i < 4; i++) {
        if (!dice.chance(.8)) continue
        const u = -.8 + i * .53
        const tint = dice.pick([[.7, .5, .12], [.55, .14, .1], [.35, .4, .4]])
        geo.push().move(u, y - .02, .075)
        geo.set(STEEL, [.9, .9, .9], WORN).tube(curve([[0, .06, -.04], [0, .075, 0], [0, .03, .012], [0, 0, 0]], 8),
          .007, 6)
        geo.set(CERAMIC, tint, PAINTED)
        for (const side of [-1, 1]) {
          geo.push().move(0, -.13, side * .026).rotX(Math.PI / 2).cyl([0, -.004, 0], [0, .004, 0], .085, .085, 20).pop()
        }
        geo.set(STEEL, [.8, .8, .8], WORN).push().move(0, -.13, 0).rotX(Math.PI / 2).cyl([0, -.018, 0], [0, .018, 0],
          .062, .062, 18).cyl([0, -.04, 0], [0, .04, 0], .014, .014, 10).pop()
        geo.pop()
      }
    }
    geo.solid = true
    geo.hit(0, 1.45, .08, 2.3, .8, .16)
    geo.hit(0, .48, .07, 2.2, .34, .14)
    site.use('look', [0, 1.5, .2], { what: 'coils', label: 'Ropes' })
  }
}))
