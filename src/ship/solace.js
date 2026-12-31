// For the chapels: a small pedal organ with a board for the hymn numbers, and a branch hung with what people wished
// for. For the sickbay: a dressing trolley under an eye chart.
import { MATERIAL, curve, BLANK } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { spin } from './shared.js'
import { towel } from './lock.js'
import { text } from './signs.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, PAPER, RUBBER } = MATERIAL
const TAU = Math.PI * 2
const THE_WORN = { rust: .1, grow: .08 }
const CLEAN = { rust: 0, grow: 0 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const PAINTED = { rust: .2, grow: .1, variant: 4 }
const SHEET = { rust: 0, grow: .03, variant: BLANK }
const WORN = { rust: .15, grow: .03 }
const CHROME = [1.45, 1.45, 1.42]
const BRASS = [1.5, 1.1, .5]
const IVORY = [1.05, .98, .78]
const turned = (geo, stepsU, place) => {
  for (let i = 0; i + 1 < place.length; i++) spin(geo, stepsU, [place[i], place[i + 1]])
}

Object.assign(PROPS, alone({
  organ(site) { // blown by foot: two treadles, eleven stops, five octaves
    const { geo, dice } = site
    const wood = dice.pick([[.95, .55, .34], [.8, .5, .34], [1.05, .74, .48]])
    const dark = wood.map(v => v * .62)
    geo.solid = false
    geo.set(TIMBER, wood, THE_WORN)
    for (const side of [-1, 1]) {
      geo.slab(side * .6 - .022, 0, .04, side * .6 + .022, .98, .46, .005).slab(side * .6 - .022, .62, .44,
        side * .6 + .022, .84, .68, .012)
      geo.set(TIMBER, dark, THE_WORN).slab(side * .6 - .03, 0, .02, side * .6 + .03, .07, .5, .008).cyl([side * .6, .08,
        .62], [side * .6, .62, .62], .024, .034, 10)
      geo.set(TIMBER, wood, THE_WORN)
    }
    geo.slab(-.58, .3, .4, .58, .62, .42, .004).slab(-.6, .62, .06, .6, .66, .66, .006).slab(-.6, .96, .03, .6, .99,
      .46, .008)
    geo.set(TIMBER, dark, THE_WORN).slab(-.58, .07, .05, .58, .96, .07, .004).slab(-.58, .025, .36, .58, .09, .4, .004)
    // panels in the front
    for (const width of [-1, 0, 1]) {
      geo.set(TIMBER, dark, THE_WORN).slab(width * .37 - .16, .335, .418, width * .37 + .16, .585, .425, .003)
      geo.set(TIMBER, wood, THE_WORN).slab(width * .37 - .135, .36, .423, width * .37 + .135, .56, .43, .004)
    }
    // the treadles, carpeted, on their slope
    for (const side of [-1, 1]) {
      geo.push().move(side * .17, .07, .36).rotX(.42 + (side > 0 ? .1 : 0))
      geo.set(TIMBER, dark, THE_WORN).slab(-.13, -.012, 0, .13, .006, .3, .004)
      geo.set(FABRIC, [.42, .12, .1], { rust: 0, grow: .1 }).slab(-.118, .006, .01, .118, .013, .288, .003)
      geo.pop()
    }
    // keys
    const y = .725
    const z0 = .47
    const z1 = .655
    const keyWide = 1.12 / 36
    geo.set(TIMBER, [.12, .07, .05], CLEAN).slab(-.575, .66, .45, .575, .7, .662, .003)
    for (const side of [-1, 1]) {
      geo.slab(side * .568 - .008, .7, z0, side * .568 + .008, .745, z1 + .005, .003)
    }
    const stuck = dice.whole(4, 30)
    geo.set(CERAMIC, IVORY, SMOOTH)
    for (let i = 0; i < 36; i++) {
      const x0 = -.56 + i * keyWide + .0008
      const x1 = x0 + keyWide - .0016
      const distance = i === stuck ? .009 : 0
      geo.quad([x0, y - distance, z1], [x1, y - distance, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0]).quad([x0, .7, z1], [
        x1,
        .7,
        z1
      ], [x1, y - distance, z1], [x0, y - distance, z1], [0, 0, 1])
    }
    geo.set(CERAMIC, [.05, .045, .045], SMOOTH)
    for (let i = 0; i < 35; i++) {
      if (![2, 6].includes(i % 7)) {
        const x = -.56 + (i + 1) * keyWide
        geo.slab(x - .0075, y, z0, x + .0075, y + .013, z0 + .112, 0)
      }
    }
    // stops, each with its name on a white face; a few are pulled out
    geo.set(TIMBER, wood, THE_WORN).slab(-.58, .74, .42, .58, .87, .445, .003)
    for (let i = 0; i < 11; i++) {
      const x = -.5 + i * .1
      const pulledOut = dice.chance(.3) ? .045 : .012
      geo.push().move(x, .805, .445).rotX(Math.PI / 2)
      geo.set(TIMBER, [.1, .06, .045], CLEAN)
      turned(geo, 14, [[.008, 0], [.008, pulledOut], [.021, pulledOut + .004], [.021, pulledOut + .02]])
      geo.set(CERAMIC, IVORY, SMOOTH)
      turned(geo, 14, [[.0205, pulledOut + .02], [.001, pulledOut + .021]])
      geo.pop()
      geo.set(CERAMIC, [.12, .1, .09], SMOOTH).quad([x - .012, .803, .4672 + pulledOut], [x + .012, .803,
        .4672 + pulledOut], [
        x + .012,
        .808,
        .4672 + pulledOut
      ], [x - .012, .808, .4672 + pulledOut], [0, 0, 1])
    }
    // the back: pierced panel with cloth behind it, a shelf on brackets, and the desk for the book
    geo.set(TIMBER, wood, THE_WORN).slab(-.6, .99, .03, -.54, 1.42, .1, .005).slab(.54, .99, .03, .6, 1.42, .1, .005)
      .slab(-.62, 1.4, .02, .62, 1.44, .2, .008)
    geo.set(FABRIC, [.34, .16, .1], { rust: 0, grow: .05 }).slab(-.55, .99, .035, .55, 1.4, .045, 0)
    geo.set(TIMBER, dark, THE_WORN)
    for (let i = 0; i < 9; i++) {
      const x = -.48 + i * .12
      geo.tube(curve([[x - .06, 1.0, .06], [x, 1.1, .06], [x + .05, 1.2, .06], [x, 1.3, .06], [x - .06, 1.4, .06]], 14),
        .0075, 5).tube(
          curve([[x + .06, 1.0, .06], [x, 1.1, .06], [x - .05, 1.2, .06], [x, 1.3, .06], [x + .06, 1.4, .06]], 14),
          .0075,
          5
        )
    }
    geo.push().move(0, .995, .3).rotX(-.32)
    geo.set(TIMBER, wood, THE_WORN).slab(-.3, 0, -.012, .3, .3, 0, .004).slab(-.3, 0, 0, .3, .016, .05, .004)
    if (dice.chance(.85)) {
      for (const side of [-1, 1]) {
        geo.set(PAPER, [1.2, 1.14, .94], SHEET).sheet(5, 1, (u, v) => {
          const left = side < 0 ? 1 - u : u
          return [side * left * .165, .018 + v * .235, .008 + Math.sin(left * Math.PI) * .012 + (1 - left) * .002]
        })
        geo.set(CERAMIC, [.16, .14, .13], SMOOTH)
        for (let i = 0; i < 6; i++) {
          const radius = .045 + i * .034
          for (let index = 0; index < 3; index++) {
            geo.quad([side * .083 - .058, radius + index * .005, .0225], [side * .083 + .058, radius + index * .005,
              .0225], [side * .083 + .058, radius + index * .005 + .0011, .0225], [side * .083 - .058,
              radius + index * .005 + .0011, .0225], [0, 0, 1])
          }
        }
      }
    }
    geo.pop()
    for (const side of [-1, 1]) {
      geo.set(STEEL, BRASS, WORN).tube(curve([[side * .5, 1.12, .1], [side * .5, 1.1, .16], [side * .5, 1.13, .2]], 7),
        .006, 6)
      geo.push().move(side * .5, 1.13, .2)
      turned(geo, 18, [[.004, 0], [.035, .006], [.038, .014], [.013, .01], [.013, .03]])
      const height = dice.between(.015, .09)
      geo.set(CERAMIC, [1.05, 1, .85], SMOOTH)
      turned(geo, 12, [[.0105, .012], [.01, .03 + height], [.001, .028 + height]])
      geo.pop()
    }
    // the hymn board
    const wide = dice.pick([-1, 1]) * .1
    const height = 1.62
    geo.set(TIMBER, dark, THE_WORN).slab(wide - .2, height, .005, wide + .2, height + .5, .03, .006)
    geo.set(TIMBER, wood, THE_WORN)
    for (let i = 0; i < 4; i++) {
      geo.slab(wide - .175, height + .035 + i * .138, .028, wide + .175, height + .047 + i * .138, .044, .002)
    }
    const shown = dice.whole(2, 3)
    for (let i = 0; i < 3; i++) {
      if (i < shown) {
        const digits = String(dice.whole(11, 687))
        for (let width = 0; width < digits.length; width++) {
          text(geo, digits[width], wide + (width - (digits.length - 1) / 2) * .092, height + .385 - i * .138, .036, .1,
            [1, .95, .8], { ink: 1, pad: .16, grow: .05 })
        }
      }
    }
    // the stool, turned away a little
    geo.push().move(dice.between(-.12, .12), 0, 1.0).rotY(dice.between(-.7, .7))
    geo.set(TIMBER, wood, THE_WORN)
    turned(geo, 26, [[.001, .47], [.17, .47]].reverse())
    turned(geo, 26, [[.16, .43], [.175, .45], [.17, .47]])
    geo.set(FABRIC, [.42, .12, .1], { rust: 0, grow: .1 })
    turned(geo, 26, [[.155, .471], [.15, .495], [.08, .512], [.001, .515]])
    geo.set(TIMBER, dark, THE_WORN).cyl([0, .18, 0], [0, .43, 0], .022, .03, 12)
    for (let i = 0; i < 3; i++) {
      const angle = i * TAU / 3
      geo.tube(
        curve([[0, .2, 0], [Math.cos(angle) * .1, .15, Math.sin(angle) * .1], [Math.cos(angle) * .18, .02,
          Math.sin(angle) * .18], [
          Math.cos(angle) * .21,
          .015,
          Math.sin(angle) * .21
        ]], 9),
        .014,
        7
      )
    }
    geo.pop()
    geo.solid = true
    geo.hit(0, .5, .34, 1.26, 1, .66)
    geo.hit(0, 1.2, .1, 1.26, .5, .18)
    geo.hit(wide, height + .25, .03, .42, .5, .05)
    site.use('organ', [0, .78, .6])
  },
  wishes(site) { // a branch from the gardens on two hooks, tags on threads, and a shelf to write at
    const { geo, dice } = site
    const BARK = [.62, .5, .38]
    const tips = []
    geo.solid = false
    const arm = (pos, left, line, radius, shade) => {
      const count = 6
      const pts = [pos]
      let spot = pos
      let angle = left
      for (let i = 0; i < count; i++) {
        angle += dice.between(-.16, .16)
        spot = [spot[0] + Math.cos(angle) * line / count, spot[1] + Math.sin(angle) * line / count,
          Math.max(.06, Math.min(.34, spot[2] + dice.between(-.022, .03)))]
        pts.push(spot)
        if (i || !shade) tips.push(spot)
      }
      geo.tube(curve(pts, 14), share => radius * (1 - share * .72), shade ? 6 : 9)
      return pts
    }
    geo.set(TIMBER, BARK, { rust: 0, grow: .04 })
    const main = arm([-1.12, 1.68, .13], .1, 2.2, .034, 0)
    main[4][1] = Math.min(main[4][1], 2.1)
    for (let i = 1; i < 6; i++) {
      for (const side of [-1, 1]) {
        if (side < 0 || dice.chance(.75)) {
          const branch = arm(main[i], (side > 0 ? .9 : -.55) + dice.between(-.25, .25),
            dice.between(.32, .6) * (side > 0 ? .75 : .8), .016, 1)
          if (dice.chance(.6))
            arm(branch[3], (side > 0 ? .4 : .1) + dice.between(-.3, .3), dice.between(.18, .3), .008, 1)
        }
      }
    }
    for (const i of [1, 5]) {
      const pos = main[i]
      geo.set(STEEL, BRASS, WORN).tube(
        curve([[pos[0], pos[1] + .05, .005], [pos[0], pos[1] - .02, .06], [pos[0], pos[1] - .055, pos[2]], [pos[0],
          pos[1] - .02, pos[2] + .055], [pos[0], pos[1] + .02, pos[2] + .055]], 12),
        .008,
        6
      ).cyl([pos[0], pos[1] + .05, .001], [pos[0], pos[1] + .05, .008], .028, .028, 12)
    }
    // the tags: paper of all kinds, some long faded, a few on ribbon
    const TINT = [[1.25, 1.18, .95], [1.1, .92, .62], [.75, .9, .95], [1.05, .62, .5], [.8, .92, .62], [1.2, 1.15,
      1.05]]
    const tag = (x, y, z, line, tagWide, height, angle, tint, lines) => {
      geo.push().move(x, y, z).rotY(angle)
      geo.set(FABRIC, [.8, .7, .55], CLEAN).quad([-.0009, -line, 0], [.0009, -line, 0], [.0009, 0, 0], [-.0009, 0, 0], [
        0,
        0,
        1
      ])
        .quad([.0009, -line, 0], [-.0009, -line, 0], [-.0009, 0, 0], [.0009, 0, 0], [0, 0, -1])
      const lean = dice.between(-.02, .02)
      for (const side of [1, -1]) {
        geo.set(PAPER, tint, SHEET).sheet(2, 4,
          (u,
            v) => [side * (u - .5) * tagWide * (v > .9 ? .62 : 1), -line - height + v * height, Math.sin(v * 3) * lean])
      }
      geo.set(CERAMIC, [.2, .2, .28], SMOOTH)
      for (let i = 0; i < lines; i++) {
        const farY = -line - height * (.32 + i * .15)
        const indent = tagWide * dice.between(.1, .38)
        const farZ = Math.sin((1 - (.32 + i * .15)) * 3) * lean + .0012
        geo.quad([-tagWide * .38, farY - .0016, farZ], [indent, farY - .0016, farZ], [indent, farY + .0016, farZ], [
          -tagWide * .38,
          farY + .0016,
          farZ
        ], [0, 0, 1])
      }
      geo.pop()
    }
    for (const pos of dice.shuffle(tips).slice(0, 38)) {
      const line = dice.between(.03, .16)
      if (pos[1] - line < 1.12) continue
      if (dice.chance(.16)) {
        const tint = dice.pick([[.6, .14, .12], [.2, .34, .5], [.75, .55, .18]])
        const height = dice.between(.14, .3)
        const phase = dice.between(0, 6)
        const angle = dice.between(-.8, .8)
        geo.set(FABRIC, tint, { rust: 0, grow: .04 })
        geo.push().move(...pos).rotY(angle)
        for (const side of [1, -1]) {
          geo.sheet(2, 9,
            (u,
              v) => [side * (u - .5) * .022 + Math.sin(v * 5 + phase) * .012, -height + v * height,
              Math.cos(v * 6 + phase) * .012])
        }
        geo.pop()
      } else {
        tag(pos[0], pos[1], pos[2], line, dice.between(.036, .055), dice.between(.07, .11), dice.between(-.9, .9),
          dice.pick(TINT).map(v => v * dice.between(.75, 1)), dice.whole(1, 4))
      }
    }
    // the shelf: blank tags in a box, a ball of thread, a jar of pencils
    const y = .92
    geo.set(TIMBER, [.85, .58, .38], THE_WORN).slab(-.6, y - .03, .01, .6, y, .3, .008)
    for (const width of [-.46, .46]) {
      geo.slab(width - .014, y - .2, .01, width + .014, y - .03, .035, .003).tube([[width, y - .19, .03], [width,
        y - .04, .24]], .011, 6)
    }
    geo.set(TIMBER, [.7, .44, .27], THE_WORN).slab(-.42, y, .08, -.2, y + .012, .22, .002).slab(-.42, y, .08, -.412,
      y + .06, .22, .002).slab(-.208, y, .08, -.2, y + .06, .22, .002).slab(-.42, y, .212, -.2, y + .05, .22, .002)
      .slab(-.42, y, .08, -.2, y + .06, .088, .002)
    for (let i = 0; i < 5; i++) {
      geo.set(PAPER, dice.pick(TINT), SHEET).push().move(-.31 + dice.between(-.03, .03), y + .016 + i * .005, .15).rotY(
        dice.between(-.2, .2)
      )
        .box(0, 0, 0, .13, .003, .09, 0).pop()
    }
    geo.push().move(.24, y, .15)
    geo.set(CERAMIC, dice.pick([[.3, .45, .5], [.7, .3, .2], [.85, .8, .66]]), SMOOTH)
    turned(geo, 20, [[.034, 0], [.04, .004], [.04, .09], [.036, .09], [.035, .01], [.001, .01]])
    for (let i = 0; i < 4; i++) {
      const angle = dice.between(0, 6)
      const thick = dice.between(.02, .034)
      geo.set(TIMBER, dice.pick([[1.1, .5, .15], [.3, .45, .6], [1, .85, .3]]), CLEAN).cyl([0, .012, 0], [
        Math.cos(angle) * thick,
        dice.between(.13, .17),
        Math.sin(angle) * thick
      ], .0036, .0036, 6)
    }
    geo.pop()
    geo.set(FABRIC, [.95, .85, .62], CLEAN).blob(.02, y + .032, .17, .034, .032, .034, 14, .04)
    geo.set(FABRIC, [.95, .85, .62], CLEAN).tube(
      curve([[.05, y + .006, .18], [.1, y + .003, .22], [.14, y + .003, .17], [.17, y + .003, .24]], 10),
      .0012,
      4
    )
    geo.solid = true
    geo.hit(0, .86, .155, 1.2, .16, .31)
    geo.hit(0, 1.75, .06, 2.3, .8, .1)
    site.use('look', [0, 1.5, .2], { what: 'wishes', label: 'Read a few', facing: [0, 0, -1] })
  },
  // a trolley with everything laid out on a cloth, a bin, and the letters on the wall that get smaller
  dressings(site) {
    const { geo, dice } = site
    const x0 = dice.between(-.25, .1)
    const WHITE = [.8, .79, .72]
    geo.solid = false
    geo.push().move(x0, 0, .42).rotY(dice.between(-.1, .1))
    const width = .4
    const depth = .22
    for (const x of [-width, width]) {
      geo.set(CERAMIC, [.6, .61, .6], PAINTED).tube(
        curve([[x, .09, -depth], [x, .84, -depth], [x, .93, -depth + .06], [x, .93, depth - .06], [x, .84, depth], [x,
          .09, depth]], 20),
        .011,
        7
      )
      for (const z of [-depth, depth]) {
        geo.set(RUBBER, [1.2, 1.2, 1.2]).cyl([x - .011, .035, z], [x + .011, .035, z], .035, .035, 14)
        geo.set(STEEL, CHROME, WORN).cyl([x, .035, z], [x, .1, z], .015, .013, 8)
      }
    }
    for (const y of [.26, .82]) {
      geo.set(CERAMIC, WHITE, PAINTED).slab(-width, y, -depth, width, y + .014, depth, .003).slab(-width, y + .014,
        -depth, width, y + .045, -depth + .008, .002)
        .slab(-width, y + .014, depth - .008, width, y + .03, depth, .002)
    }
    // top: a cloth, and on it the tools in the order they are asked for
    geo.set(FABRIC, [1.15, 1.2, 1.15], { rust: 0, grow: .04 }).sheet(12, 8,
      (u, v) => [-.36 + u * .44, .836 + .0018 * Math.sin(u * 19) * Math.sin(v * 11), .19 - v * .34])
    const steel = () => geo.set(STEEL, CHROME, { rust: .08, grow: 0 })
    {
      let x = -.33
      for (let i = 0; i < 7; i++) {
        if (dice.chance(.16)) {
          x += .055
          continue
        }
        const kind = dice.whole(0, 2)
        const z = dice.between(-.01, .01)
        steel()
        if (kind === 0) {
          for (const side of [-1, 1]) {
            geo.tube(
              curve([[x + side * .012, .841, .13 + z], [x + side * .004, .841, .07 + z], [x - side * .003, .841,
                .0 + z], [
                x - side * .001,
                .841,
                -.05 + z
              ]], 8),
              .0022,
              5
            ).tube(
              Array.from({ length: 11 },
                (_, i) => [x + side * .013 + Math.cos(i * .628) * .0105, .841, .142 + z + Math.sin(i * .628) * .0125]),
              .0018,
              4
            )
          }
        } else if (kind === 1) {
          for (const side of [-1, 1]) {
            geo.tube(
              curve([[x, .8395, .13 + z], [x + side * .006, .842, .06 + z], [x + side * .0008, .841, -.03 + z]], 8),
              share => .0032 * (1.1 - share * .8),
              5
            )
          }
        } else {
          geo.slab(x - .0035, .8385, .02 + z, x + .0035, .8415, .14 + z, .001).quad([x - .0045, .84, -.03 + z], [
            x + .0035,
            .84,
            .02 + z
          ], [x + .0035, .841, .021 + z], [x - .0045, .841, -.029 + z], [0, 1, 0])
        }
        x += .055
      }
    }
    // a kidney dish, jars of wool and swabs, brown bottles
    {
      const placeAt = (angle, radius) => {
        const shade = 1 - .34 * Math.max(0, Math.cos(angle)) ** 3
        return [Math.sin(angle) * .11 * radius, -Math.cos(angle) * .058 * radius * shade]
      }
      geo.push().move(.23, .836, .1).rotY(dice.between(-.3, .3))
      steel()
      geo.sheet(34, 4, (u, v) => {
        const [x, z] = placeAt(u * TAU, .8 + v * .2)
        return [x, .001 + v * v * .034, -z]
      })
      geo.sheet(34, 4, (u, v) => {
        const [x, z] = placeAt(-u * TAU, .79 + v * .2)
        return [x, .003 + v * v * .034, -z]
      })
      geo.sheet(34, 1, (u, v) => {
        const [x, z] = placeAt(-u * TAU, v * .8)
        return [x, .004, -z]
      })
      geo.pop()
    }
    for (const [x, z, height] of [[.13, -.13, .13], [.235, -.14, .1], [.34, -.13, .115]]) {
      geo.push().move(x, .834, z)
      const wool = dice.chance(.6)
      geo.set(FABRIC, [1.25, 1.22, 1.12], CLEAN)
      if (wool) {
        for (let i = 0; i < 5; i++) {
          geo.blob(dice.between(-.012, .012), .022 + i * height * .13, dice.between(-.012, .012), .03, .02, .03, 9, .3)
        }
      } else {
        for (let i = 0; i < 5; i++) {
          geo.cyl([dice.between(-.025, .025), .005, dice.between(-.025, .025)], [dice.between(-.03, .03), height * .8,
            dice.between(-.03, .03)], .004, .006, 5)
        }
      }
      geo.set(CERAMIC, [.62, .68, .66], SMOOTH)
      turned(geo, 20, [[.046, 0], [.048, .008], [.048, .02]])
      turned(geo, 20, [[.048, height - .012], [.05, height], [.044, height]])
      geo.set(STEEL, CHROME, WORN)
      turned(geo, 20, [[.05, height], [.05, height + .012], [.012, height + .018], [.012, height + .03], [.001,
        height + .032]])
      for (let i = 0; i < 4; i++) {
        const angle = i * TAU / 4 + .4
        geo.set(CERAMIC, [.62, .68, .66], SMOOTH).quad([Math.cos(angle) * .0482, .02, -Math.sin(angle) * .0482], [
          Math.cos(angle + .1) * .0482,
          .02,
          -Math.sin(angle + .1) * .0482
        ], [Math.cos(angle + .1) * .0482, height - .012, -Math.sin(angle + .1) * .0482], [Math.cos(angle) * .0482,
          height - .012, -Math.sin(angle) * .0482], [Math.cos(angle), 0, -Math.sin(angle)])
      }
      geo.pop()
    }
    for (let i = dice.whole(2, 4); i--;) {
      const height = dice.between(.09, .15)
      geo.push().move(-.3 + i * .085, .834, -.16 + dice.between(-.01, .02))
      geo.set(CERAMIC, dice.pick([[.24, .1, .035], [.24, .1, .035], [.12, .26, .16], [.75, .76, .7]]), SMOOTH)
      turned(geo, 16, [[.028, 0], [.03, height * .62], [.012, height * .8], [.012, height * .9]])
      geo.set(CERAMIC, [.08, .08, .08], SMOOTH)
      turned(geo, 14, [[.015, height * .88], [.015, height], [.001, height + .002]])
      geo.set(PAPER, [1.15, 1.08, .85], SHEET).sheet(6, 1, (u, v) => {
        const angle = -.9 + u * 1.8
        return [Math.sin(angle) * .0302, height * .14 + v * height * .34, Math.cos(angle) * .0302]
      })
      geo.pop()
    }
    // below: folded linen and an enamel bowl
    for (let i = dice.whole(2, 5), y = .276; i--; y += .052) {
      towel(geo, dice, -.2, y, 0, .32, .27, dice.pick([[1.3, 1.28, 1.2], [.85, 1.08, 1.05]]))
    }
    geo.push().move(.19, .275, 0)
    geo.set(CERAMIC, [.95, .94, .88], SMOOTH)
    turned(geo, 28, [[.06, 0], [.12, .04], [.155, .095], [.165, .098]])
    turned(geo, 28, [[.165, .099], [.15, .095], [.115, .042], [.001, .008]])
    geo.set(CERAMIC, [.12, .18, .34], SMOOTH).tube(
      Array.from({ length: 29 }, (_, i) => [Math.cos(i / 28 * TAU) * .165, .099, Math.sin(i / 28 * TAU) * .165]),
      .0035,
      5
    )
    geo.pop()
    geo.pop()
    // the bin with its pedal
    {
      const x = x0 + .72
      geo.push().move(x, 0, .3)
      geo.set(CERAMIC, WHITE, PAINTED)
      turned(geo, 26, [[.13, 0], [.135, .02], [.135, .4], [.14, .405], [.14, .43], [.1, .46], [.001, .468]])
      geo.set(RUBBER, [1.2, 1.2, 1.2]).slab(-.035, .015, .13, .035, .028, .2, .004)
      geo.pop()
      geo.solid = true
      geo.hit(x, .23, .3, .27, .46, .27)
      geo.solid = false
    }
    // the chart
    {
      const x = x0
      const y = 1.28
      geo.set(CERAMIC, [.16, .16, .17], SMOOTH).slab(x - .21, y - .01, .005, x + .21, y + .73, .018, .003)
      for (let i = 0; i < 9; i++) {
        text(geo, ' ', x, y + .04 + i * .081, .0195, .0815, [1.05, 1.02, .92], { width: .4, pad: 0, grow: .06 })
      }
      const LINES = ['E', 'FP', 'TOZ', 'LPED', 'PECFD', 'EDFCZP', 'FELOPZD']
      const sizes = [.15, .105, .078, .056, .042, .03, .022]
      let farY = y + .7
      LINES.forEach((line, i) => {
        farY -= sizes[i] / 2
        const spots = [...line]
        spots.forEach((str, index) =>
          text(geo, str, x + (index - (spots.length - 1) / 2) * sizes[i] * .98, farY, .0205, sizes[i], [1.05, 1.02,
            .92], { ink: 1, pad: 0, grow: .06 })
        )
        farY -= sizes[i] / 2 + .021
      })
    }
    geo.solid = true
    geo.hit(x0, .48, .42, .86, .95, .5)
    geo.hit(x0, 1.64, .015, .44, .76, .035)
    site.surf([x0 + .02, .84, .42])
    site.use('look', [x0, 1.66, .05], { what: 'eyechart', label: 'Read the chart', facing: [0, 0, -1] })
  }
}))
