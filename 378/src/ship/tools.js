// Hand tools on a board with their outlines painted behind them, a vice, and the bench under it all.
import { MATERIAL, curve, plank } from './geo.js'
import { plate } from './guns.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TIMBER } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const WOOD = [1.05, .72, .42]
const WORN = { rust: .35, grow: .05 }
const METAL = [1.1, 1.08, 1.04]
const BLACK = [.5, .5, .5]
const steel = (geo, shade = 1) => geo.set(STEEL, METAL.map(v => v * shade), WORN)
const wood = geo => geo.set(TIMBER, WOOD, CLEAN)
const GRIP = [[.5, .06, .04], [.62, .42, .05], [.06, .16, .3], [.05, .05, .05]]

// each hangs from [0, 0] downwards; side views are [across, up]. out: the outline on the board
const KIT = {
  hammer: {
    width: .17,
    out: [[-.07, .012], [-.066, .038], [.03, .044], [.065, .026], [.092, -.018], [.05, -.006], [.02, -.01], [.02, -.33],
      [-.02, -.33], [-.02, -.01], [-.07, -.008]],
    draw(geo) {
      wood(geo)
      plate(geo, [[-.013, -.32], [.013, -.32], [.015, -.2], [.009, -.09], [.011, .03], [-.011, .03], [-.009, -.09], [
        -.015,
        -.2
      ]], .009, .003)
      steel(geo)
      plate(geo, [[-.05, .004], [-.05, .028], [-.02, .034], [.024, .036], [.056, .02], [.084, -.014], [.05, .004], [
        .022,
        0
      ], [-.02, 0]], .011, .003)
      geo.cyl([0, .016, -.066], [0, .016, -.048], .0155, .0135, 14)
    }
  },
  saw: {
    width: .2,
    out: [[-.075, .03], [.075, .03], [.08, -.1], [.018, -.56], [-.03, -.56], [-.075, -.1]],
    draw(geo) {
      steel(geo, .9)
      plate(geo, [[-.06, -.1], [.066, -.1], [.01, -.55], [-.022, -.55]], .0009, .0002)
      wood(geo)
      plate(geo, [[-.066, -.13], [.066, -.13], [.066, -.085], [.034, -.074], [.03, -.03], [.066, -.008], [.05, .02], [
        -.05,
        .02
      ], [-.066, -.01], [-.03, -.03], [-.034, -.074], [-.066, -.085]], .011, .004)
      steel(geo, 1.2)
      for (const [x, y] of [[-.045, -.108], [.045, -.108]]) {
        for (const side of [-1, 1]) geo.cyl([side * .009, y, x], [side * .0125, y, x], .006, .005, 9)
      }
    }
  },
  spanner: {
    width: .075,
    out: [[-.034, .02], [-.03, .05], [.03, .05], [.034, .02], [.016, -.02], [.016, -.2], [.028, -.22], [.02, -.256], [
      -.02,
      -.256
    ], [-.028, -.22], [-.016, -.2], [-.016, -.02]],
    draw(geo) {
      steel(geo, 1.15)
      plate(geo, [[-.026, .012], [-.022, .038], [-.011, .046], [-.009, .02], [0, .013], [.009, .02], [.011, .046], [
        .022,
        .038
      ], [.026, .012], [.018, -.006], [.0075, -.02], [.0065, -.19], [.019, -.204], [.022, -.224], [.013, -.244], [
        -.013,
        -.244
      ], [-.022, -.224], [-.019, -.204], [-.0065, -.19], [-.0075, -.02], [-.018, -.006]], .004, .0015)
      geo.set(CERAMIC, [.03, .03, .03], CLEAN)
      for (const side of [-1, 1]) {
        geo.cyl([side * .0038, -.224, 0], [side * .0044, -.224, 0], .0115, .0115, 6)
      }
    }
  },
  driver: {
    width: .055,
    out: [[-.024, .03], [.024, .03], [.024, -.1], [.01, -.11], [.01, -.26], [-.01, -.26], [-.01, -.11], [-.024, -.1]],
    draw(geo, dice) {
      steel(geo, 1.2)
      geo.cyl([0, -.235, 0], [0, -.08, 0], .0033, .0033, 8).slab(-.0012, -.25, -.0045, .0012, -.232, .0045, .0004)
      const tint = dice.pick(GRIP)
      geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 }).lathe(0, 0, 0, [[0, -.092], [.009, -.09], [.011, -.078], [.0085,
        -.07], [
        .0145,
        -.055
      ], [.0155, -.02], [.0145, .005], [.009, .018], [0, .02]], 10)
    }
  },
  chisel: {
    width: .055,
    out: [[-.024, .03], [.024, .03], [.022, -.1], [.018, -.24], [-.018, -.24], [-.022, -.1]],
    draw(geo) {
      steel(geo, 1.2)
      plate(geo, [[-.011, -.23], [.011, -.225], [.011, -.13], [.005, -.1], [-.005, -.1], [-.011, -.13]], .0025, .0008)
      geo.set(STEEL, [1.6, 1.2, .55], WORN).cyl([0, -.108, 0], [0, -.088, 0], .0115, .0105, 12)
      wood(geo).lathe(0, 0, 0, [[0, -.09], [.011, -.088], [.0155, -.05], [.0145, -.01], [.016, .01], [.012, .024], [0,
        .025]], 12)
    }
  },
  pliers: { width: .1,
    out: [[-.024, .05], [.024, .05], [.026, -.02], [.042, -.08], [.036, -.18], [-.036, -.18], [-.042, -.08], [-.026,
      -.02]], draw(geo, dice) {
    steel(geo)
    for (const side of [-1, 1]) {
      plate(geo, [[side * .0012, .044], [side * .006, .044], [side * .016, .008], [side * .015, -.016], [side * .004,
        -.03], [side * .0012, -.01]], .0055, .0015)
    }
    geo.cyl([-.0075, -.006, 0], [.0075, -.006, 0], .0085, .0085, 12)
    geo.set(CERAMIC, dice.pick(GRIP), { ...CLEAN, variant: 2 })
    for (const side of [-1, 1]) {
      geo.tube(
        curve([[0, -.02, side * .008], [0, -.055, side * .022], [0, -.1, side * .027], [0, -.165, side * .019]], 9),
        .0062,
        7,
        true
      )
    }
  } },
  square: {
    width: .2,
    out: [[-.09, .03], [-.05, .03], [-.05, -.006], [.1, -.006], [.1, -.052], [-.05, -.052], [-.05, -.17], [-.09, -.17]],
    draw(geo) {
      wood(geo)
      plate(geo, [[-.084, -.16], [-.056, -.16], [-.056, .02], [-.084, .02]], .009, .002)
      steel(geo, 1.2).slab(-.001, -.046, -.07, .001, -.012, .092, .0002)
      geo.set(STEEL, [1.6, 1.2, .55], WORN)
      for (const y of [-.02, -.038]) {
        for (const side of [-1, 1]) geo.cyl([side * .0088, y, -.07], [side * .0098, y, -.07], .003, .003, 7)
      }
    }
  },
  clamp: {
    width: .15,
    out: [[-.07, .03], [.05, .03], [.05, -.03], [-.03, -.03], [-.03, -.15], [.05, -.15], [.075, -.24], [.0, -.24], [.0,
      -.19], [-.07, -.19]],
    draw(geo) {
      geo.set(CERAMIC, [.05, .14, .24], { ...WORN, variant: 4 })
      plate(geo, [[-.06, -.175], [.042, -.175], [.042, -.155], [-.03, -.15], [-.038, -.13], [-.038, -.02], [-.03, 0], [
        .042,
        .004
      ], [.042, .022], [-.06, .022]], .0075, .002)
      steel(geo)
      geo.cyl([0, -.235, .03], [0, -.075, .03], .0052, .0052, 9).cyl([0, -.077, .03], [0, -.07, .03], .011, .0125, 12)
        .cyl([0, -.228, .008], [0, -.228, .066], .0032, .0032, 6)
    }
  }
}

// tools in a row with their tops at height y, on a board whose face is at z
function wall(geo, dice, x0, x1, y, z) {
  const names = Object.keys(KIT)
  let x = x0
  let last = ''
  geo.solid = false
  while (x < x1) {
    let name = dice.pick(names)
    if (name === last) name = dice.pick(names)
    last = name
    const table = KIT[name]
    const count = name === 'spanner' ? dice.whole(3, 5) : name === 'driver' || name === 'chisel' ? dice.whole(2, 4) : 1
    for (let i = 0; i < count; i++) {
      const scale = (count > 1 ? 1.12 - i * .13 : 1) * 1.22
      const width = table.width * scale
      if (x + width > x1) return
      const farX = x + width / 2
      geo.push().move(farX, y, z).rotY(Math.PI / 2).basis([scale, 0, 0], [0, scale, 0], [0, 0, scale])
      geo.set(CERAMIC, [.03, .032, .03], { rust: .3, grow: .03, variant: 4 })
      plate(geo, table.out, .0006, 0, -.0006)
      steel(geo)
      for (const place of [-.02, .02]) {
        geo.cyl([0, -.03, place * .6], [-.03, -.026, place * .6], .0022, .0022, 5)
      }
      // one in five was never hung back
      if (dice.chance(.8)) {
        geo.move(-.018, 0, 0)
        const angle = dice.chance(.12) ? dice.between(-.14, .14) : 0
        if (angle) geo.rotX(angle)
        table.draw(geo, dice)
      }
      geo.pop()
      x += width + .035
    }
    x += .03
  }
}

// the board itself, 2.4 m wide and .8 high, in a wooden frame, with its foot at `y`
export function toolBoard(geo, dice, y, frame) {
  geo.set(CERAMIC, [.3, .33, .27], { rust: .35, grow: .06, variant: 4 }).slab(-1.2, y, .02, 1.2, y + .8, .042, .003)
  geo.set(TIMBER, frame, { rust: .4, grow: .08 }).slab(-1.22, y + .78, .018, 1.22, y + .82, .055, .004).slab(-1.22,
    y - .02, .018, 1.22, y + .02, .055, .004)
  wall(geo, dice, -1.14, 1.16, y + .7, .043)
}

export function vice(geo, dice, x, y, z) { // z: the front edge of the bench, y its top
  const tint = dice.pick([[.05, .15, .27], [.09, .22, .15], [.36, .07, .05]])
  const painted = { rust: .45, grow: .05, variant: 4 }
  const depth = .035
  geo.solid = false
  geo.push().move(x, y, z)
  geo.set(CERAMIC, tint, painted).cyl([0, 0, -.13], [0, .022, -.13], .085, .08, 20).lathe(0, 0, -.13, [[.05, .02], [
    .045,
    .045
  ], [
    .052,
    .06
  ]], 18).slab(-.045, .055, -.21, .045, .125, -.05, .012).slab(-.072, .1, -.085, .072, .165, -.05, .008).slab(-.032,
    .058, -.06, .032, .1, .06, .006).slab(-.072, .1, -.05 + depth, .072, .165, -.015 + depth, .008).slab(-.045, .05,
      -.05 + depth, .045, .125, .06, .014)
  geo.slab(-.05, .125, -.21, .05, .14, -.13, .006)
  steel(geo, .9).slab(-.071, .128, -.052, .071, .166, -.046, .001).slab(-.071, .128, -.054 + depth, .071, .166,
    -.048 + depth, .001).cyl([0, .083, .055], [0, .083, .1], .0135, .0135, 14).blob(0, .083, .105, .021, .021, .017, 12,
      0)
  const otherX = dice.between(-.5, .5)
  const handleDir = [Math.sin(otherX) * .095, Math.cos(otherX) * .095]
  geo.cyl([handleDir[0], .083 + handleDir[1], .106], [-handleDir[0], .083 - handleDir[1], .106], .0058, .0058, 8)
  for (const side of [-1, 1]) {
    geo.blob(side * handleDir[0], .083 + side * handleDir[1], .106, .0095, .0095, .0095, 8, 0)
  }
  geo.set(STEEL, BLACK, WORN)
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.094 + .5
    geo.cyl([Math.cos(angle) * .068, .021, -.13 + Math.sin(angle) * .068], [Math.cos(angle) * .068, .03,
      -.13 + Math.sin(angle) * .068], .009, .009, 6)
  }
  // somebody's piece, still held
  wood(geo).push().move(.01, .11, -.046 + depth / 2).rotZ(dice.between(-.06, .06)).slab(-.05, 0, -depth / 2 + .008, .05,
    .21, depth / 2 - .009, .001).pop()
  geo.pop()
}

export function workbench(site, clutter) { // against the wall, 2.6 m wide, .78 deep
  const { geo, dice: ownDice } = site
  const dice = diceFor('tool wall', site.seed, ...geo.spot())
  const kept = [geo.solid, geo.dice]
  const worn = { rust: .4, grow: .08 }
  const parts = [.95, .72, .48]
  geo.solid = false
  geo.dice = dice
  // four thick planks
  for (let i = 0; i < 4; i++) {
    geo.set(TIMBER, plank(dice, parts, .85, 1.1), worn).slab(-1.3, .84, .04 + i * .186, 1.3, .9, .04 + i * .186 + .183,
      .005)
  }
  const u = parts.map(v => v * .72)
  geo.set(TIMBER, u, worn)
  for (const x of [-1.2, 1.2]) {
    for (const z of [.12, .7]) geo.slab(x - .042, 0, z - .042, x + .042, .84, z + .042, .005)
  }
  geo.slab(-1.24, .72, .7, 1.24, .84, .725, .004)
  for (const x of [-1.2, 1.2]) geo.slab(x - .02, .16, .12, x + .02, .23, .7, .003)
  for (let i = 0; i < 4; i++) {
    geo.set(TIMBER, plank(dice, u, .85, 1.1), worn).slab(-1.24, .23, .1 + i * .16, 1.24, .25, .1 + i * .16 + .15, .003)
  }
  const id = site.part([-.5, .77, .72], 'slide', () => {
    geo.set(TIMBER, parts.map(v => v * .85), worn).slab(-.8, .735, .722, -.2, .828, .742, .004).slab(-.78, .74, .3,
      -.22, .75, .722, .002)
    for (const x of [-.78, -.23]) geo.slab(x, .75, .3, x + .01, .81, .722, .002)
    geo.set(STEEL, BLACK, WORN).slab(-.57, .775, .742, -.43, .787, .756, .003)
  }, { slide: [0, 0, .32], at: [-.5, .78, .74], name: 'drawer' })
  site.stash([-.5, .755, .55], id)
  for (let i = 0; i < 5; i++) {
    const x = -1.05 + i * .47 + dice.between(-.06, .06)
    const kind = dice.whole(0, 3)
    if (kind === 0) {
      geo.set(CERAMIC, dice.pick([[.3, .06, .04], [.08, .2, .28], [.4, .3, .08]]), { rust: .5, grow: .08, variant: 4 })
        .slab(
          x - .17,
          .25,
          .25,
          x + .17,
          .41,
          .5,
          .012
        ).slab(x - .175, .37, .245, x + .175, .43, .505, .014).set(STEEL, BLACK, WORN).tube([[x - .07, .43, .375], [
          x - .06,
          .465,
          .375
        ], [x + .06, .465, .375], [x + .07, .43, .375]], .008, 6)
    } else if (kind === 1) {
      for (let j = 0; j < 4; j++) {
        geo.set(TIMBER, plank(dice, [1.1, .82, .54], .8, 1.15), CLEAN).slab(x - .2 + dice.between(-.03, .03),
          .25 + j * .036, .2 + dice.between(0, .08), x + .2 + dice.between(-.03, .03), .283 + j * .036,
          .45 + dice.between(0, .1), .002)
      }
    } else if (kind === 2) {
      for (const width of [-.09, .06]) {
        const radius = dice.between(.05, .065)
        const height = radius * 2.1
        geo.set(STEEL, [.9, .9, .9], WORN).lathe(x + width, .25, .36, [[0, 0], [radius, 0], [radius + .003, .005], [
          radius,
          .01
        ], [radius, height - .01], [radius + .003, height - .004], [radius, height], [radius - .01, height - .004], [0,
          height - .004]], 16)
      }
    }
  }
  toolBoard(geo, dice, 1.1, u)
  vice(geo, dice, .9, .9, .782)
  // shavings
  for (let i = 0; i < 9; i++) {
    geo.set(TIMBER, [1.2, .9, .6], CLEAN).push().move(dice.between(.3, 1.15), .901, dice.between(.3, .7)).rotY(
      dice.between(0, 6)
    ).tube(
      Array.from({ length: 8 }, (_, i) => [Math.cos(i * .9) * .014, .009 + Math.sin(i * .9) * .009, i * .008]),
      .0025,
      3
    ).pop()
  }
  // the second keeps posters and cables off the board
  geo.solid = true
  geo.dice = kept[1]
  clutter(site, -.45, .9, .4, 1.3, .45, 6)
  geo.solid = kept[0]
  geo.hit(0, .45, .41, 2.6, .9, .76)
  geo.hit(0, 1.5, .04, 2.44, .84, .08)
  for (const z of [.55, .3]) site.surf([ownDice.between(-1.1, .4), .92, z])
}
