// Things along the walls of lounges and sickbays that give the room a reason, and what can stand in the middle of them.
// Wall pieces: origin at the wall,
// z out into the room. Middle pieces: origin at the centre of the floor.
import { blanket } from './bedding.js'
import { MATERIAL, curve } from './geo.js'
import { cushion } from './cushion.js'
import { PROPS } from './props.js'
import { screen } from './controls.js'
import { clutter } from './loose.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, FABRIC, LAMP, CERAMIC, PAPER, TIMBER, GLOW } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const WORN = { rust: .3, grow: .2 }
const WALNUT = [.62, .36, .2]
const BRASS = [2, 1.5, .62]

const PIECES = {
  piano(site) { // an upright. It can be played, after a fashion
    const { geo, dice } = site
    const wood = dice.pick([WALNUT, [.32, .2, .14], [.85, .6, .36]])
    const clean = { rust: 0, grow: .2 }
    geo.set(TIMBER, wood, clean).slab(-.76, .1, .06, .76, 1.27, .42, .01).slab(-.8, 1.27, .04, .8, 1.31, .46, .008)
      .slab(-.76, .6, .4, .76, .7, .76, .012).slab(-.76, 0, .06, -.7, .72, .74, .008).slab(.7, 0, .06, .76, .72, .74,
        .008)
    geo.hit(0, .65, .4, 1.6, 1.3, .7)
    geo.solid = false
    geo.set(TIMBER, wood.map(v => v * .7), clean).slab(-.68, .16, .42, .68, .56, .428, .003).slab(-.6, .8, .42, -.06,
      1.18, .428, .004).slab(.06, .8, .42, .6, 1.18, .428, .004).slab(-.7, .7, .42, .7, .78, .5, .006)
    geo.push().move(0, .84, .44).rotX(-.22).slab(-.3, 0, 0, .3, .02, .05, .003).slab(-.3, 0, 0, .3, .24, .008, .002)
    geo.set(PAPER, [1, .96, .84], { ...CLEAN, variant: 1 })
    for (const x of [-.12, .1]) geo.slab(x - .1, .02, .01, x + .1, .3, .012, 0)
    geo.pop()
    const keyDown = dice.whole(3, 30)
    geo.set(CERAMIC, [1.05, 1, .86], { ...CLEAN, variant: 2 })
    for (let i = 0; i < 36; i++) {
      const height = i === keyDown ? .012 : 0
      geo.slab(-.665 + i * .037, .7 - height, .52, -.63 + i * .037, .724 - height, .74, .002)
    }
    geo.set(CERAMIC, [.05, .05, .05], CLEAN)
    for (let i = 0; i < 35; i++) {
      if (![2, 6].includes(i % 7)) {
        geo.slab(-.64 + i * .037, .72, .52, -.62 + i * .037, .738, .65, .002)
      }
    }
    geo.set(STEEL, BRASS, CLEAN)
    for (const x of [-.07, .03]) geo.slab(x, .05, .4, x + .04, .064, .54, .004)
    for (const index of [-.62, .62]) {
      geo.cyl([index, 1, .42], [index, 1, .5], .009, .009, 7).lathe(index, .995, .5, [[0, 0], [.035, .005], [.036,
        .012], [.013, .014], [.013, .04], [0, .04]], 12)
      geo.set(CERAMIC, [1.1, 1.02, .82], CLEAN).cyl([index, 1.03, .5], [index, 1.03 + dice.between(.02, .1), .5], .009,
        .009, 8)
      geo.set(STEEL, BRASS, CLEAN)
    }
    geo.solid = true
    geo.push().move(dice.between(-.12, .12), 0, 1.18).rotY(dice.between(-.25, .25))
    geo.set(TIMBER, wood, clean).slab(-.32, .42, -.17, .32, .46, .17, .008)
    for (const x of [-.28, .28]) {
      for (const z of [-.13, .13]) geo.slab(x - .018, 0, z - .018, x + .018, .42, z + .018, .004)
    }
    geo.set(FABRIC, [.45, .16, .12], WORN).push().move(0, .455, 0)
    cushion(geo, dice, .63, .07, .33, { sag: .022, crown: .012, piping: [.6, .45, .2] })
    geo.pop()
    geo.hit(0, .26, 0, .62, .52, .34)
    geo.pop()
    site.surf([.5, 1.315, .25])
    site.use('piano', [0, .85, .72], { facing: [0, 0, -1] })
  },
  bar(site) { // a cocktail cabinet, doors open, somebody's collection
    const { geo, dice } = site
    const width = .75
    const variant = site.lampState(.8)
    geo.set(TIMBER, WALNUT, WORN).slab(-width, .12, .03, width, .86, .48, .01).slab(-width - .02, .86, .02, width + .02,
      .9, .52, .01).slab(
        -width,
        .9,
        .03,
        -width + .025,
        1.62,
        .42,
        .004
      ).slab(width - .025, .9, .03, width, 1.62, .42, .004).slab(-width, 1.6, .03, width, 1.64, .44, .008)
    for (const x of [-.68, .68]) {
      for (const z of [.08, .42]) geo.cyl([x, 0, z], [x, .13, z], .014, .024, 8)
    }
    geo.hit(0, .8, .25, 1.55, 1.6, .5)
    geo.solid = false
    for (const x of [-width, 0]) geo.slab(x + .02, .16, .48, x + width - .02, .82, .495, .004)
    geo.set(STEEL, BRASS, CLEAN)
    for (const x of [-.04, .04]) geo.cyl([x, .5, .5], [x, .5, .525], .013, .016, 9)
    geo.set(CERAMIC, [.34, .37, .36], CLEAN).slab(-width + .03, .91, .035, width - .03, 1.59, .04, 0)
    geo.set(CERAMIC, [.8, .85, .85], CLEAN).slab(-width + .03, 1.24, .05, width - .03, 1.248, .2, .001)
    for (const side of [-1, 1]) {
      geo.push().move(side * width, .9, .42).rotY(side * dice.between(-.7, -.2))
      geo.set(TIMBER, WALNUT, WORN).slab(side < 0 ? -.36 : 0, 0, -.01, side < 0 ? 0 : .36, .7, .012, .004)
      geo.pop()
    }
    for (const [y, z, count] of [[.9, .16, 7], [1.248, .12, 6]]) {
      for (let i = 0; i < count; i++) {
        const x = -.6 + i * 1.2 / (count - 1) + dice.between(-.03, .03)
        const height = dice.between(.2, .29)
        const radius = dice.between(.032, .045)
        const tint = dice.pick([[.5, .22, .06], [.12, .3, .12], [.9, .85, .7], [.7, .4, .1], [.2, .12, .08], [.16, .24,
          .4]])
        if (dice.random() < .14) continue
        geo.set(CERAMIC, tint, CLEAN).lathe(x, y, z, [[0, 0], [radius, 0], [radius, height * .58], [radius * .35,
          height * .72], [radius * .33, height], [0, height]], 12)
        geo.set(PAPER, [1, .92, .72], { ...CLEAN, variant: 99 }).lathe(x, y + height * .16, z, [[radius + .001, 0], [
          radius + .001,
          height * .3
        ]], 12)
      }
    }
    geo.set(CERAMIC, [.75, .8, .8], CLEAN)
    for (let i = 0; i < 4; i++) {
      geo.lathe(-.2 + i * .13, .9, .38, [[0, .006], [.027, 0], [.033, .085], [.03, .085], [.025, .012], [0, .012]], 12)
    }
    geo.set(LAMP, variant ? [1, .68, .34] : [.1, .09, .08], { variant }).cyl([-.6, 1.585, .12], [.6, 1.585, .12], .009,
      .009, 6)
    if (variant) { site.lamp([0, 1.45, .4], [1.4, .85, .42], variant, 4.5) }
    geo.solid = true
    site.surf([.45, .905, .4])
    site.surf([-.5, 1.645, .22])
    site.use('look', [0, 1.15, .4], { what: 'bar', label: 'A cabinet of bottles', facing: [0, 0, -1] })
  },
  telly(site) { // the good set, on legs, with its ears up
    const { geo, dice } = site
    const on = dice.chance(.5)
    const y = .92
    const width = .68
    geo.set(TIMBER, WALNUT, WORN).slab(-width, .5, .05, width, .56, .5, .008).slab(-width, 1.26, .05, width, 1.32, .5,
      .008).slab(-width, .5, .05, -width + .05, 1.32, .5, .008).slab(width - .05, .5, .05, width, 1.32, .5, .008).slab(
        -width,
        .5,
        .05,
        width,
        1.32,
        .09,
        .006
      )
    for (const x of [-.58, .58]) {
      for (const z of [.12, .43]) geo.cyl([x * 1.06, 0, z], [x, .5, z], .013, .024, 8)
    }
    geo.hit(0, .66, .28, 1.4, 1.32, .5)
    geo.solid = false
    screen(site, -.17, y, .47, .8, .6, on, 0, site.dice.whole(1, 15), 0)
    geo.set(PANEL, [.75, .68, .5], WORN).slab(.33, .57, .4, .63, 1.25, .48, .006)
    geo.set(STEEL, BRASS, CLEAN)
    for (const index of [1.13, .97]) geo.cyl([.48, index, .48], [.48, index, .52], .045, .04, 18)
    geo.set(RUBBER, [.6, .6, .6], CLEAN)
    for (let i = 0; i < 7; i++) {
      geo.slab(.37, .62 + i * .032, .48, .59, .632 + i * .032, .484, .001)
    }
    geo.set(STEEL, [1.6, 1.6, 1.6], CLEAN)
    for (const side of [-1, 1]) {
      geo.cyl([.1, 1.34, .26], [.1 + side * dice.between(.25, .4), 1.34 + dice.between(.35, .5), .22], .005, .003, 5)
    }
    geo.set(RUBBER, [.7, .7, .7], CLEAN).lathe(.1, 1.32, .26, [[.07, 0], [.05, .035], [0, .045]], 14)
    if (on) site.lamp([-.17, y, .95], [.3, .8, .5], 1, 4)
    geo.solid = true
    site.surf([-.45, 1.325, .28])
    site.use('look', [-.17, y, .5], { what: on ? 'tellyon' : 'telly', label: 'Television', facing: [0, 0, -1] })
  },
  xray(site) { // light boxes with the last films still clipped to them, over a narrow desk
    const { geo, dice } = site
    const variant = site.lampState(.85)
    geo.set(PANEL, [.9, .92, .88], WORN).slab(-1.05, 1.15, .01, 1.05, 1.85, .09, .012)
    geo.solid = false
    for (let i = 0; i < 3; i++) {
      const x = -.68 + i * .68
      geo.set(LAMP, variant ? [.5, .6, .66] : [.3, .33, .33], { variant, ...CLEAN }).slab(x - .31, 1.2, .09, x + .31,
        1.8, .094, 0)
      if (dice.random() < .15) continue
      geo.set(RUBBER, [.35, .4, .5], CLEAN).slab(x - .24, 1.23, .096, x + .24, 1.79, .099, 0)
      geo.set(GLOW, variant ? [.3, .38, .42] : [.05, .06, .065], { variant: 1, ...CLEAN })
      const kind = dice.whole(0, 2)
      const wire = (points, radius) => geo.tube(points.map(([across, up]) => [x + across, 1.5 + up, .101]), radius, 4)
      if (kind === 0) {
        wire([[0, .24], [.008, .1], [-.006, -.05], [0, -.24]], .014)
        for (let j = 0; j < 7; j++) {
          for (const side of [-1, 1]) {
            const y = .19 - j * .055
            const width = .1 + Math.sin((j + 1) * .42) * .07
            wire(
              curve([[side * .012, y], [side * width * .8, y + .025], [side * width, y - .03], [side * width * .55,
                y - .075]], 8),
              .0055
            )
          }
        }
      } else if (kind === 1) {
        for (let j = 0; j < 5; j++) {
          const angle = (j - 2) * .24 + (j ? 0 : -.25)
          const length = [.13, .2, .22, .2, .16][j]
          for (let index = 0; index < 3; index++) {
            const u = .04 + index * length * .38
            const v = u + length * .33
            wire([[Math.sin(angle) * u, -.06 + Math.cos(angle) * u], [Math.sin(angle) * v, -.06 + Math.cos(angle) * v]],
              .011 - index * .002)
          }
        }
        for (const place of [-.028, .028]) wire([[place, -.09], [place * .9, -.25]], .011)
      } else {
        wire(curve(Array.from({ length: 13 }, (_, i) => {
          const angle = i / 12 * 6.283
          return [Math.sin(angle) * .13, .06 + Math.cos(angle) * .15]
        }), 24), .012)
        for (const place of [-.05, .05]) {
          wire(curve(Array.from({ length: 9 }, (_, i) => {
            const angle = i / 8 * 6.283
            return [place + Math.sin(angle) * .03, .03 + Math.cos(angle) * .028]
          }), 14), .007)
        }
        wire([[-.07, -.13], [-.05, -.19], [.05, -.19], [.07, -.13]], .012)
        for (let j = 0; j < 5; j++) wire([[-.03 + j * .015, -.085], [-.03 + j * .015, -.11]], .005)
      }
    }
    if (variant) site.lamp([0, 1.5, .6], [.5, .62, .7], variant, 5.5)
    geo.solid = true
    geo.set(CERAMIC, [.72, .74, .7], WORN).slab(-1, .78, .02, 1, .82, .5, .01)
    geo.set(STEEL, [1.1, 1.1, 1.1], WORN)
    for (const x of [-.94, .94]) {
      geo.slab(x - .02, 0, .42, x + .02, .78, .46, .005).slab(x - .02, 0, .06, x + .02, .78, .1, .005)
    }
    geo.hit(0, .4, .26, 2, .82, .48)
    clutter(site, 0, .82, .25, 1.6, .3, 5)
    site.surf([.3, .83, .3])
    site.use('look', [0, 1.45, .12], { what: 'xray', label: 'X-ray films', facing: [0, 0, -1] })
  },
  bones(site) { // somebody to practise on, beside the scales and the chart
    const { geo, dice } = site
    const x = -.55
    const z = .48
    const bone = [1.25, 1.14, .92]
    const finish = { ...CLEAN, variant: 2 }
    const tilt = dice.between(-.1, .1)
    geo.set(RUBBER, [.7, .7, .7], WORN).cyl([x, 0, z], [x, .05, z], .26, .22, 5)
    geo.set(STEEL, [1.3, 1.3, 1.3], WORN).cyl([x, .05, z - .06], [x, 1.86, z - .06], .011, .011, 8)
    geo.solid = false
    geo.push().move(x, 0, z).rotY(dice.between(-.4, .4))
    geo.set(CERAMIC, bone, finish)
    const wire = (points, radius, segments = 5) => geo.tube(points, radius, segments)
    wire(curve([[0, .98, -.02], [0, 1.1, .01], [0, 1.3, -.035], [0, 1.5, -.01], [0, 1.58, .005]], 14),
      angle => .016 + .004 * Math.sin(angle * 88), 7)
    geo.push().move(0, 1.68, .02).rotZ(tilt).rotX(.08)
    geo.blob(0, .025, -.015, .072, .085, .092, 16, .02).blob(0, -.045, .035, .047, .045, .048, 12, .04).slab(-.035,
      -.094, .02, .035, -.07, .082, .012)
    geo.set(RUBBER, [.12, .1, .09], CLEAN)
    for (const index of [-.028, .028]) geo.blob(index, .005, .066, .019, .018, .016, 9, .02)
    geo.blob(0, -.028, .077, .008, .013, .008, 7, .02).slab(-.026, -.069, .076, .026, -.065, .0835, 0)
    geo.pop()
    geo.set(CERAMIC, bone, finish)
    for (let j = 0; j < 9; j++) {
      for (const side of [-1, 1]) {
        const y = 1.49 - j * .036
        const width = .075 + Math.sin((j + 1.4) * .34) * .065
        wire(
          curve([[side * .012, y, -.03], [side * width * .8, y - .01, -.055], [side * width, y - .04, .02], [
            side * width * .55,
            y - .065,
            .085
          ], [side * .012, y - .05 + j * .008, .1]], 9),
          .0055,
          4
        )
      }
    }
    geo.slab(-.014, 1.2, .093, .014, 1.46, .105, .004)
    for (const side of [-1, 1]) {
      wire([[side * .01, 1.485, .07], [side * .09, 1.5, .03], [side * .165, 1.49, -.02]], .0075)
      const elbow = [side * .2, 1.19, -.03]
      const hand = [side * .215, .95, .02 + dice.between(-.02, .04)]
      wire([[side * .172, 1.47, -.015], elbow], angle => .011 + .004 * Math.cos(angle * 6.28))
      wire([elbow, hand], .007)
      wire([[elbow[0] + .018, elbow[1], elbow[2]], [hand[0] + .018, hand[1], hand[2]]], .006)
      for (let j = 0; j < 4; j++) {
        wire([[hand[0] - .012 + j * .011, hand[1] - .01, hand[2]], [hand[0] - .02 + j * .015, hand[1] - .1,
          hand[2] + .012], [
          hand[0] - .02 + j * .015,
          hand[1] - .165 + Math.abs(j - 1.5) * .012,
          hand[2] + .03
        ]], .0042, 4)
      }
      wire(
        curve([[side * .012, .97, -.03], [side * .085, 1.03, -.02], [side * .125, .98, .01], [side * .08, .9, .02], [
          side * .015,
          .885,
          .045
        ]], 11),
        .015,
        6
      )
      const knee = [side * .085, .5, .02]
      const ankle = [side * .085, .1, -.015]
      wire([[side * .1, .92, 0], [side * .125, .87, 0], knee], angle => .014 + .006 * Math.cos(angle * 6.28), 6)
      wire([knee, ankle], angle => .011 + .004 * Math.cos(angle * 6.28))
      wire([[knee[0] + side * .026, .47, 0], [ankle[0] + side * .022, .12, -.015]], .005)
      for (let j = 0; j < 3; j++) {
        wire([[ankle[0], .1, -.02], [ankle[0] - .016 + j * .016, .075, .07], [ankle[0] - .02 + j * .02, .06, .15]],
          .006, 4)
      }
    }
    geo.pop()
    geo.solid = true
    geo.set(PANEL, [.92, .93, .88], WORN).slab(.3, .02, .16, .72, .09, .72, .015).slab(.45, .09, .16, .57, 1.3, .24,
      .012)
      .slab(.25, 1.3, .15, .77, 1.36, .25, .008)
    geo.set(RUBBER, [.8, .8, .8], WORN).slab(.33, .09, .27, .69, .1, .69, .004)
    geo.set(STEEL, BRASS, CLEAN).slab(.27, 1.39, .19, .75, 1.41, .205, .002).box(.42, 1.4, .2, .05, .07, .04, .006)
    geo.set(STEEL, [1.2, 1.2, 1.2], CLEAN).cyl([.51, 1.36, .2], [.51, 1.98, .2], .008, .008, 6).slab(.49, 1.86, .19,
      .53, 1.88, .42, .003)
    geo.hit(.51, .7, .4, .5, 1.4, .6)
    geo.hit(x, .9, z, .4, 1.8, .4)
    geo.set(CERAMIC, [1.05, 1.02, .92], { ...CLEAN, variant: 2 }).slab(-.14, 1.22, .008, .2, 1.84, .014, 0)
    text(geo, ' ', .03, 1.53, .0147, .62, [1.05, 1.02, .92], { ink: 1, pad: 0, width: .34 })
    ;[['E', .13, 1.73], ['F P', .075, 1.59], ['T O Z', .05, 1.495], ['L P E D', .035, 1.42], ['P E C F D', .024, 1.36],
      ['E D F C Z P', .016, 1.31]].forEach(([str, high, y]) =>
        text(geo, str, .03, y, .0155, high, [1.05, 1.02, .92], { ink: 1, pad: 0 })
      )
    site.surf([.1, .02, .5])
    site.use('look', [x, 1.5, z + .16], { what: 'bones', label: 'A skeleton on a stand', facing: [0, 0, -1] })
    site.use('look', [.51, 1.3, .3], { what: 'scales', label: 'Scales', facing: [0, 0, -1] })
  }
}

Object.assign(PROPS, PIECES)

const dish = (geo, x, y, z, radius, variant, col) => {
  geo.set(PANEL, [.95, .97, .92], WORN).lathe(x, y, z, [[radius, 0], [radius * 1.02, .03], [radius * .8, .12], [
    radius * .25,
    .19
  ], [0, .2]], 30)
  geo.set(PANEL, [1.2, 1.2, 1.15], CLEAN).lathe(x, y - .003, z, [[0, .1], [radius * .7, .09], [radius, 0]], 30)
  geo.set(LAMP, variant ? col : [.12, .12, .12], { variant })
  for (let i = 0; i < 7; i++) {
    const angle = i * 1.047
    const width = i === 6 ? 0 : radius * .58
    geo.lathe(x + Math.cos(angle) * width, y + .035, z + Math.sin(angle) * width, [[0, 0], [radius * .17, .004], [
      radius * .19,
      .04
    ]], 14)
  }
}

export function surgery(kit) { // the table under the big lamp, with the tray left ready
  const { site, geo, dice, height: roomHeight } = kit
  const state = site.lampState(.85)
  geo.set(CERAMIC, [.78, .82, .8], WORN).lathe(0, 0, 0, [[.36, 0], [.36, .05], [.16, .09], [.13, .5], [.2, .62], [0,
    .62]], 24)
  geo.set(STEEL, [1.3, 1.3, 1.3], WORN).slab(-.95, .66, -.3, .95, .7, .3, .01)
  geo.set(RUBBER, [.55, .7, .62], WORN).slab(-.36, .7, -.28, .5, .77, .28, .025).slab(.53, .7, -.26, .94, .77, .26,
    .025)
  geo.push().move(-.38, .7, 0).rotZ(-.32).slab(-.56, 0, -.27, 0, .07, .27, .025)
  geo.pop()
  geo.hit(0, .4, 0, 1.9, .8, .62)
  geo.solid = false
  blanket(geo, dice, () => .77, .08, .92, -.3, .3, { drop: .34, heap: dice.chance(.35) ? .9 : 0,
    colour: [.45, .62, .52] })
  for (const z of [-.12, .12]) {
    geo.set(FABRIC, [.6, .4, .22], CLEAN).slab(-.12, .77, z - .02, -.06, .776, z + .02, 0)
  }
  const y = 2.02
  const elbow = [-.1, y, .1]
  const joint = [.75, 2.45, -.35]
  geo.set(PANEL, [.95, .97, .92], WORN).cyl([joint[0], roomHeight, joint[2]], [joint[0], joint[1], joint[2]], .05, .05,
    14).blob(...joint, .075, .075, .075, 12, 0).cyl(joint, [.2, 2.4, .1], .032, .032, 10).blob(.2, 2.4, .1, .05, .05,
      .05, 10, 0).cyl([.2, 2.4, .1], [elbow[0], y + .2, elbow[2]], .026, .026, 10)
  dish(geo, ...elbow, .4, state, [1, .97, .86])
  if (state) site.lamp([elbow[0], y - .12, elbow[2]], [1.35, 1.3, 1.12], state, 7)
  geo.solid = true
  geo.push().move(-.35, 0, .95).rotY(dice.between(-.4, .4))
  geo.set(STEEL, [1.25, 1.25, 1.25], WORN)
  for (const x of [-.3, .3]) {
    for (const z of [-.2, .2]) geo.cyl([x, .06, z], [x, .86, z], .011, .011, 7)
  }
  geo.set(RUBBER, [1, 1, 1], WORN)
  for (const x of [-.3, .3]) {
    for (const z of [-.2, .2]) {
      geo.cyl([x - .012, .035, z], [x + .012, .035, z], .035, .035, 10)
    }
  }
  geo.set(STEEL, [1.35, 1.35, 1.35], WORN).slab(-.33, .84, -.23, .33, .86, .23, .006).slab(-.33, .34, -.23, .33, .355,
    .23, .006)
  geo.hit(0, .44, 0, .66, .88, .46)
  geo.solid = false
  geo.set(FABRIC, [.5, .66, .56], CLEAN).slab(-.3, .86, -.18, .16, .866, .18, .002)
  geo.set(STEEL, [2, 2, 2], CLEAN)
  for (let i = 0; i < 7; i++) {
    const x = -.26 + i * .06
    const length = dice.between(.13, .18)
    geo.push().move(x, .869, 0).rotY(dice.between(-.06, .06))
    geo.cyl([0, 0, length / 2], [0, 0, -length / 4], .0035, .003, 5)
    if (i & 1) {
      geo.tube(
        Array.from({ length: 9 },
          (_, i) => [Math.cos(i * .785) * .011, 0, length / 2 + .01 + Math.sin(i * .785) * .011]),
        .0022,
        4
      )
    } else {
      geo.slab(-.005, -.001, -length / 2, .005, .001, -length / 4, 0)
    }
    geo.pop()
  }
  geo.lathe(.24, .86, .02, [[0, .004], [.05, 0], [.085, .055], [.08, .055], [.047, .008], [0, .01]], 18)
  geo.solid = true
  geo.pop()
  site.surf([-.35, .87, 1.12])
  site.surf([-.2, .78, 0])
  geo.push().move(.6, 0, 1).rotY(dice.between(0, 3))
  geo.set(STEEL, [1.1, 1.1, 1.1], WORN).cyl([0, .02, 0], [0, .52, 0], .022, .022, 9).cyl([0, 0, 0], [0, .03, 0], .2,
    .17, 20)
  geo.set(RUBBER, [.9, .9, .9], WORN).cyl([0, .52, 0], [0, .58, 0], .17, .165, 20)
  geo.hit(0, .3, 0, .32, .58, .32)
  geo.pop()
  site.use('look', [0, .85, 0], { what: 'surgery', label: 'Operating table' })
  // the arm on the rail works here (rail.js)
  if (kit.sort === 'surgery' && kit.stateful) {
    site.mend = geo.point([.1, .84, 0])
    site.tray = geo.point([-.35, .88, .95])
    site.job = 'surgery'
  }
}

const shade = (kit, x, z, y) => {
  const { site, geo, height: roomHeight } = kit
  const variant = site.lampState(.85)
  geo.solid = false
  geo.set(RUBBER, [1, 1, 1], CLEAN)
  for (const place of [-.5, .5]) {
    geo.cyl([x + place, y + .16, z], [x + place, roomHeight, z], .006, .006, 5, false)
  }
  geo.set(PANEL, [.16, .36, .24], WORN)
  const width = .72
  const distance = .26
  geo.slab(x - width, y + .15, z - .1, x + width, y + .17, z + .1, .004)
  for (const side of [-1, 1]) {
    geo.quad([x - width, y, z + side * distance], [x + width, y, z + side * distance], [x + width, y + .17,
      z + side * .1], [x - width, y + .17, z + side * .1], [0, .75, side * .65], [0, 0, 1, 0, 1, 1, 0, 1])
    geo.quad([x + width, y, z + side * distance], [x - width, y, z + side * distance], [x - width, y + .168,
      z + side * .1], [x + width, y + .168, z + side * .1], [
      0,
      -.75,
      -side * .65
    ], [0, 0, 1, 0, 1, 1, 0, 1])
  }
  geo.set(LAMP, variant ? [1, .84, .55] : [.1, .09, .08], { variant }).cyl([x - .6, y + .1, z], [x + .6, y + .1, z],
    .022, .022, 9)
  if (variant) {
    for (const place of [-.4, .4]) site.lamp([x + place, y - .05, z], [1.5, 1.2, .75], variant, 5.5)
  }
  geo.solid = true
}

export function billiards(kit) { // the game stopped with four left
  const { site, geo } = kit
  const width = 1.25
  const depth = .7
  const y = .8
  geo.set(TIMBER, WALNUT, WORN)
  for (const x of [-width + .12, width - .12]) {
    for (const z of [-depth + .12, depth - .12]) {
      geo.lathe(x, 0, z, [[.055, 0], [.06, .05], [.04, .09], [.055, .35], [.08, .58], [.08, .62], [0, .62]], 14)
    }
  }
  geo.slab(-width, .6, -depth, width, .76, depth, .015).slab(-width - .06, .74, -depth - .06, width + .06, y + .035,
    -depth + .05, .015).slab(-width - .06, .74, depth - .05, width + .06, y + .035, depth + .06, .015).slab(
      -width - .06,
      .74,
      -depth + .05,
      -width + .05,
      y + .035,
      depth - .05,
      .015
    )
    .slab(width - .05, .74, -depth + .05, width + .06, y + .035, depth - .05, .015)
  geo.set(FABRIC, [.12, .42, .24], { rust: 0, grow: .35 }).slab(-width + .04, .75, -depth + .04, width - .04, y - .005,
    depth - .04, 0)
  geo.hit(0, .42, 0, width * 2 + .1, .84, depth * 2 + .1)
  geo.solid = false
  for (const side of [-1, 1]) {
    geo.slab(-width + .1, y - .01, side * (depth - .055) - .02, width - .1, y + .022, side * (depth - .055) + .02, .008)
      .slab(
        side * (width - .055) - .02,
        y - .01,
        -depth + .1,
        side * (width - .055) + .02,
        y + .022,
        depth - .1,
        .008
      )
  }
  geo.set(RUBBER, [.12, .12, .12], CLEAN)
  for (const x of [-width + .05, 0, width - .05]) {
    for (const z of [-depth + .05, depth - .05]) {
      geo.cyl([x, y - .004, z], [x, y + .037, z], .05, .05, 16)
    }
  }
  // the balls belong to game/parlour.js
  geo.set(TIMBER, [1.5, 1.05, .65], CLEAN)
  geo.push().move(width + .02, 0, -depth - .1).rotX(-.12)
  geo.cyl([0, .02, 0], [0, 1.42, 0], .014, .006, 9)
  geo.pop()
  geo.set(CERAMIC, [.25, .5, .75], CLEAN).box(-width + .3, y + .046, -depth, .024, .022, .024, .003)
  geo.solid = true
  shade(kit, 0, 0, 1.72)
  site.surf([width - .35, y + .005, .3])
  const pos = geo.point([0, 0, 0])
  const point = geo.point([1, 0, 0])
  site.use('billiards', [0, y - .005, 0], { axis: Math.abs(point[0] - pos[0]) > .5 ? 'x' : 'z' })
}

export function cards(kit) { // four hands dealt, nobody holding them
  const { site, geo, dice } = kit
  const radius = .62
  geo.set(TIMBER, WALNUT, WORN).lathe(0, 0, 0, [[.32, 0], [.32, .04], [.07, .08], [.06, .66], [.2, .7], [radius + .05,
    .71], [
    radius + .06,
    .74
  ], [radius, .765], [radius, .75], [0, .75]], 34)
  geo.set(FABRIC, [.13, .36, .22], { rust: 0, grow: .3 }).cyl([0, .74, 0], [0, .757, 0], radius - .005, radius - .005,
    34)
  geo.hit(0, .38, 0, 1.1, .76, 1.1)
  const gone = dice.whole(0, 3)
  for (let i = 0; i < 4; i++) {
    geo.push().rotY(i * 1.5708 + .4)
    if (i !== gone) PROPS.chair(site, dice.between(-.08, .08), .98)
    geo.solid = false
    for (let j = 0; j < 5; j++) {
      const up = i === gone
      geo.push().move(-.09 + j * .04, .759 + j * .0011, .42).rotY(.3 - j * .15)
      geo.set(CERAMIC, up ? [1.1, 1.06, .95] : [.5, .12, .1], { ...CLEAN, variant: up ? 2 : 0 }).slab(-.03, 0, -.044,
        .03, .001, .044, 0)
      if (up) {
        geo.set(PANEL, j < 3 ? [.9, .08, .06] : [.06, .06, .07], CLEAN)
        geo.push().rotY(.785).slab(-.008, .001, -.008, .008, .0016, .008, 0).pop()
      }
      geo.pop()
    }
    geo.set(CERAMIC, [[.9, .2, .1], [.15, .3, .7], [1, .95, .8]][dice.whole(0, 2)], { ...CLEAN, variant: 2 })
    for (let j = dice.whole(1, 7), index = 0; index < j; index++) {
      geo.cyl([.22 + dice.between(-.003, .003), .757 + index * .0062, .32], [.22, .7625 + index * .0062, .32], .019,
        .019, 12)
    }
    geo.solid = true
    geo.pop()
  }
  geo.solid = false
  for (let i = 0; i < 16; i++) {
    const angle = dice.between(0, 6.28)
    const radius = Math.sqrt(dice.random()) * .12
    geo.set(CERAMIC, dice.pick([[.9, .2, .1], [.15, .3, .7], [1, .95, .8]]), { ...CLEAN, variant: 2 }).cyl([
      Math.cos(angle) * radius,
      .757 + i * .0012,
      Math.sin(angle) * radius
    ], [Math.cos(angle) * radius, .7625 + i * .0012, Math.sin(angle) * radius], .019, .019, 12)
  }
  geo.solid = true
  site.surf([-.3, .76, .1])
  site.use('look', [0, .8, 0], { what: 'cards', label: 'Four hands, dealt' })
}
