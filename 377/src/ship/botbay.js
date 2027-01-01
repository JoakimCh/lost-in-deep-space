// The robots' own bay: docks where they charge, shells, wheels and brushes on the wall, and a low table where the arm
// on the rail mends one of them
// (game/railarm.js). The ship's own tech, so white and orderly; the rust comes from the condition of the room. The plan
// puts one on every deck.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { scrubber, gardener, collector } from './bots.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC } = MATERIAL
const SHELL = [.92, .92, .89]
const SMOOTH = { rust: .06, grow: .04, variant: 2 }
const BLACK = [.035, .038, .042]
const WORN = { rust: .3, grow: .05 }
const light = (geo, on, col) =>
  geo.set(on ? LAMP : GLOW, on ? col : col.map(v => v * .06), { variant: on ? 1 : 0, rust: 0, grow: 0 })
const robot = (geo, kind, on) =>
  kind === 0 ? scrubber(geo, on) : kind === 1 ? gardener(geo, undefined, undefined, on) : collector(geo, undefined, on)

Object.assign(PROPS, {
  dock(site) { // three berths side by side under one white hood, a number over each
    const { geo, dice } = site
    const live = !site.cut
    const halfWidth = 1.32
    const count = 3
    const width = halfWidth * 2 / count
    const was = geo.solid
    geo.solid = false
    geo.set(CERAMIC, SHELL, SMOOTH).slab(-halfWidth, 0, .02, halfWidth, 1.15, .09, .02).slab(-halfWidth, 1.03, .05,
      halfWidth, 1.15, .34, .03)
    geo.set(RUBBER, [.3, .31, .32], WORN).slab(-halfWidth, 0, .08, halfWidth, .022, .98, .006)
    for (let i = 0; i <= count; i++) {
      geo.set(CERAMIC, SHELL, SMOOTH).slab(-halfWidth + i * width - .03, 0, .05, -halfWidth + i * width + .03, 1.05, .3,
        .02)
    }
    for (let i = 0; i < count; i++) {
      const x = -halfWidth + (i + .5) * width
      const state = dice.random()
      const kind = dice.whole(0, 2)
      const here = state < .62
      const on = live && state < .45 ? 1 : 0
      // the two contacts
      geo.set(CERAMIC, BLACK, SMOOTH).slab(x - .3, .1, .085, x + .3, .44, .1, .006)
      geo.set(STEEL, [1.5, 1.15, .6], { rust: .1, grow: 0 })
      for (const side of [-1, 1]) {
        geo.slab(x + side * .09 - .035, .15, .1, x + side * .09 + .035, .19, .125, .004)
      }
      geo.set(CERAMIC, [.9, .5, .08], SMOOTH).slab(x - .3, .0225, .93, x + .3, .024, .965, 0)
      text(geo, String(i + 1), x - .22, 1.09, .342, .08, [.1, .11, .11], { ink: 1, pad: 0 })
      light(geo, live, on ? [.25, .95, .45] : here ? [1, .5, .12] : [.35, .6, .7]).slab(x - .06, 1.08, .34, x + .24,
        1.1, .343, .001)
      if (here) {
        geo.push().move(x + dice.between(-.02, .02), .022, .46).rotY(dice.between(-.04, .04))
        robot(geo, kind, on)
        geo.pop()
      } // a cable nobody hung up
      else if (dice.chance(.4)) {
        geo.set(RUBBER, [.16, .16, .17], WORN).tube(
          curve([[x, .7, .1], [x + .05, .42, .2], [x - .1, .06, .36], [x + .12, .035, .52]], 14),
          .012,
          7
        )
      }
      geo.set(RUBBER, [.16, .16, .17], WORN).tube(
        curve([[x + .2, 1.03, .13], [x + .23, .85, .13], [x + .14, .6, .11], [x + .1, .3, .1]], 12),
        .013,
        7
      )
    }
    geo.solid = was
    geo.hit(0, .575, .2, halfWidth * 2, 1.15, .3)
    geo.hit(0, .15, .5, halfWidth * 2, .3, .56)
    if (live) site.lamp([0, .85, .7], [.12, .36, .2], 1, 3)
    site.use('look', [0, .6, .8], { what: 'dock', label: 'Charging docks' })
    site.front(0, .98, 2, .5)
  },
  // what they are made of, each on its own hook, with an outline behind it so that a missing piece is missed
  botparts(site) {
    const { geo, dice } = site
    const width = 1.25
    const was = geo.solid
    geo.solid = false
    geo.set(CERAMIC, SHELL, SMOOTH).slab(-width, .92, .015, width, 2.12, .045, .012).slab(-width, 0, .02, width, .84,
      .5, .02)
    geo.set(CERAMIC, SHELL.map(v => v * .86), SMOOTH).slab(-width - .02, .84, .01, width + .02, .88, .54, .01)
    for (let i = 0; i < 4; i++) {
      const x = -width + .02 + i * (width * 2 - .04) / 4
      const x1 = x + (width * 2 - .04) / 4 - .012
      for (const [y0, y1] of [[.06, .42], [.435, .82]]) {
        const id = site.part([(x + x1) / 2, (y0 + y1) / 2, .5], 'slide', () => {
          geo.set(CERAMIC, SHELL.map(v => v * dice.between(.93, 1)), SMOOTH).slab(x, y0, .5, x1, y1, .516, .006)
          geo.set(CERAMIC, BLACK, SMOOTH).slab(x + .08, y1 - .07, .515, x1 - .08, y1 - .045, .519, .001)
          // the drawer behind the front, out of sight until it is pulled out
          geo.set(CERAMIC, SHELL.map(v => v * .7), SMOOTH).slab(x + .03, y0 + .02, .2, x1 - .03, y0 + .03, .5, 0)
          for (const side of [x + .03, x1 - .04]) geo.slab(side, y0 + .02, .2, side + .01, y1 - .09, .5, 0)
        }, { slide: [0, 0, .28], at: [(x + x1) / 2, (y0 + y1) / 2, .53], name: 'drawer',
          open: dice.chance(.08) ? 1 : 0 })
        if (y0 > .4 && i & 1) site.stash([(x + x1) / 2, y0 + .035, .64], id)
      }
    }
    const hung = (x, y, width, height, draw) => {
      geo.set(PANEL, [.6, .64, .66], { rust: .1, grow: 0 }).slab(x - width, y - height, .0445, x + width, y + height,
        .0465, 0)
      if (dice.chance(.78)) {
        geo.push().move(x, y, .05)
        draw()
        geo.pop()
      } else {
        geo.set(STEEL, [1, 1, 1], WORN).cyl([x, y + height * .5, .045], [x, y + height * .5, .085], .006, .006, 7)
      }
    }
    // lids of scrubbers
    for (const x of [-.95, -.35]) {
      hung(x, 1.78, .27, .27, () => {
        geo.push().rotX(Math.PI / 2)
        geo.set(CERAMIC, SHELL, SMOOTH).lathe(0, 0, 0, [[.25, 0], [.264, .02], [.25, .09], [.2, .125], [0, .138]], 32)
        geo.pop()
      })
    }
    // wheels
    for (const x of [.22, .56, .9]) {
      hung(x, 1.86, .14, .14, () => {
        geo.set(RUBBER, [.2, .2, .21], WORN).cyl([0, 0, 0], [0, 0, .05], .12, .12, 26)
        geo.set(CERAMIC, SHELL, SMOOTH).cyl([0, 0, .05], [0, 0, .056], .07, .065, 22)
      })
    }
    // brushes
    for (const x of [-1, -.66, -.32]) {
      hung(x, 1.2, .14, .16, () => {
        geo.set(MATERIAL.FABRIC, [.5, .52, .5], WORN).cyl([0, 0, .01], [0, 0, .06], .13, .115, 24, false)
        geo.set(CERAMIC, BLACK, SMOOTH).cyl([0, 0, .06], [0, 0, .075], .1, .1, 24)
      })
    }
    // the leg of a welder
    hung(.36, 1.32, .22, .2, () => {
      geo.set(CERAMIC, SHELL, SMOOTH).tube([[-.16, -.12, .03], [-.02, .12, .04], [.16, .02, .03]], .024, 10)
      for (const pos of [[-.16, -.12, .03], [-.02, .12, .04], [.16, .02, .03]]) {
        geo.set(CERAMIC, BLACK, SMOOTH).blob(...pos, .034, .034, .03, 12, 0)
      }
    })
    hung(.92, 1.32, .2, .2, () => {
      geo.set(CERAMIC, SHELL, SMOOTH).slab(-.15, -.13, 0, .15, .13, .08, .02)
      light(geo, 0, [.4, 1, .6]).cyl([0, .02, .08], [0, .02, .084], .045, .045, 20)
    })
    geo.solid = was
    geo.hit(0, .44, .27, width * 2 + .04, .88, .54)
    geo.hit(0, 1.5, .06, width * 2, 1.2, .1)
    site.surf([dice.between(-.9, .9), .885, .28])
    site.use('look', [0, 1.4, .3], { what: 'botparts', label: 'Spare parts' })
  }
})

// in the middle of the floor. site.mend tells the arm where its work is
export function mendTable(kit) {
  const { site, geo, dice } = kit
  const on = !site.cut
  const was = geo.solid
  geo.solid = false
  geo.set(CERAMIC, SHELL, SMOOTH).cyl([0, 0, 0], [0, .03, 0], .42, .4, 36).cyl([0, .03, 0], [0, .56, 0], .13, .11, 28,
    false)
    .slab(-.72, .56, -.44, .72, .63, .44, .03)
  geo.set(RUBBER, [.25, .27, .28], WORN).slab(-.66, .629, -.38, .66, .636, .38, .003)
  geo.set(CERAMIC, [.9, .5, .08], SMOOTH).slab(-.725, .585, -.3, .725, .605, .3, .002)
  light(geo, on, [.8, .86, .9]).slab(-.6, .632, -.425, .6, .637, -.41, .001)
  // on its side, its lid off beside it
  geo.push().move(-.3, .74, .02).rotZ(1.32).move(0, -.14, 0)
  scrubber(geo, 0)
  geo.pop()
  geo.push().move(.42, .637, -.16).rotY(.4)
  geo.set(CERAMIC, SHELL, SMOOTH).lathe(0, 0, 0, [[.25, 0], [.264, .02], [.25, .09], [.2, .125], [0, .138]], 32)
  geo.pop()
  for (let i = 0; i < 5; i++) {
    const width = dice.between(-.5, .6)
    const depth = dice.between(.18, .34)
    if (i & 1) {
      geo.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([width, .637, depth], [width, .65, depth], .016, .016, 10)
    } else {
      geo.set(CERAMIC, BLACK, SMOOTH).slab(width, .637, depth, width + .05, .652, depth + .03, .003)
    }
  }
  geo.set(RUBBER, [.55, .2, .08], WORN).tube(
    curve([[-.3, .8, .1], [-.05, .9, .16], [.1, .66, .24], [.3, .645, .2]], 14),
    .006,
    6
  )
  geo.set(RUBBER, [.12, .3, .5], WORN).tube(
    curve([[-.3, .82, .04], [0, .86, .1], [.12, .655, .1], [.2, .645, .02]], 14),
    .005,
    6
  )
  geo.solid = was
  geo.hit(0, .32, 0, 1.44, .64, .88)
  geo.hit(-.25, .78, 0, .5, .3, .5)
  site.mend = geo.point([-.12, .84, 0])
  site.job = 'bots'
  site.use('look', [0, .7, 0], { what: 'mending', label: 'A robot being mended' })
  if (on) site.lamp([0, 2.3, 0], [.62, .68, .72], 1, 5)
}
