// What stands in the shop windows of the arcade, one builder per trade, and the pressure suits of the airlocks. A
// window runs from -1.2 to 1.2, its floor lies at y .5, .6 deep.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, FABRIC, CERAMIC, GLOW, TIMBER, PAPER, DIRT } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const WORN = { rust: .15, grow: .12 }
const CANVAS = { ...CLEAN, variant: 2 }
const BRASS = [2, 1.5, .62]
const CHROME = [1.6, 1.62, 1.66]
const WALNUT = [.75, .46, .28]
const LEVEL = .5

const ring = (geo, x, y, z, round, radius, seg = 20, flat = 0) =>
  geo.tube(Array.from({ length: seg + 1 }, (_, i) => {
    const angle = i / seg * 6.28319
    return flat
      ? [x + Math.cos(angle) * round, y, z + Math.sin(angle) * round]
      : [x + Math.cos(angle) * round, y + Math.sin(angle) * round, z]
  }), radius, 6)

const shelf = (geo, y, depth = .3) => {
  geo.set(TIMBER, [1.2, .8, .5], WORN).slab(-1.2, y - .025, .03, 1.2, y, depth, .004)
  geo.set(STEEL, BRASS, WORN)
  for (const x of [-1, 0, 1]) {
    geo.slab(x - .008, y - .12, .03, x + .008, y - .025, .045, .001).slab(x - .008, y - .04, .03, x + .008, y - .025,
      depth * .8, .001)
  }
}

const card = (geo, x, y, z, str, width = .05) => {
  geo.push().move(x, y, z).rotX(-.25)
  geo.set(PAPER, [1, .96, .84], { ...CLEAN, variant: 99 }).slab(-str.length * width * .36 - .01, 0, 0,
    str.length * width * .36 + .01, width * 1.5, .003, 0)
  text(geo, str, 0, width * .75, .0035, width, [1, .96, .84], { ink: 1, pad: 0 })
  geo.pop()
}

const bottle = (geo, x, y, z, high, color, radius = high * .2) =>
  geo.set(CERAMIC, color, CANVAS).lathe(x, y, z, [[0, 0], [radius, 0], [radius, high * .62], [radius * .4, high * .78],
    [
      radius * .36,
      high * .92
    ], [radius * .45, high * .92], [radius * .45, high], [0, high]], 14)

// a body of cloth or plaster: rows of [height, half width, half depth, how far forward]
export const body = (geo, x, y, z, rows, stepsU = 20) => {
  const at = at => {
    const cur = at * (rows.length - 1)
    const i = Math.min(rows.length - 2, Math.floor(cur))
    const u = cur - i
    const eased = u * u * (3 - 2 * u)
    return rows[i].map((v, index) => v + ((rows[i + 1][index] ?? 0) - (v ?? 0)) * eased)
  }
  return geo.sheet(stepsU, rows.length * 2, (u, v) => {
    const [high, radius0, halfDeep, shade = 0] = at(v)
    const angle = -u * 6.28319
    return [x + Math.cos(angle) * radius0, y + high, z + shade + Math.sin(angle) * halfDeep]
  })
}

const TORSO = [[0, .15, .11], [.1, .165, .125], [.24, .125, .1], [.4, .165, .13, .015], [.52, .175, .115], [.6, .13,
  .085], [.64, .055, .05], [.7, .05, .048], [.705, .001, .001]]

function shoe(geo, x, y, z, tint, angle, tall) { // toe towards the glass
  geo.push().move(x, y, z).rotY(angle)
  geo.set(RUBBER, [.25, .18, .13], CLEAN).slab(-.036, 0, -.09, .036, .014, .15, .012).slab(-.03, 0, -.1, .03, .032,
    -.04, .006)
  geo.set(CERAMIC, tint, CANVAS)
  body(geo, 0, .012, 0, tall
    ? [[0, .038, .125, .03], [.03, .038, .12, .022], [.06, .034, .085, -.02], [.09, .031, .05, -.055], [.2, .034, .05,
      -.06], [.201, .028, .044, -.06], [.12, .024, .036, -.055]]
    : [[0, .038, .125, .03], [.03, .037, .118, .02], [.052, .031, .08, -.02], [.075, .028, .056, -.045], [.076, .022,
      .048, -.045], [.03, .02, .04, -.04]], 16)
  geo.set(FABRIC, [.9, .85, .75], CLEAN)
  for (let i = 0; i < 3; i++) {
    geo.slab(-.016, .062 - i * .009, .012 + i * .017, .016, .066 - i * .009, .016 + i * .017, .001)
  }
  geo.pop()
}

const HAT = {
  bowler: [[.15, .0], [.155, .012], [.105, .014], [.105, .07], [.085, .115], [.05, .135], [0, .14]],
  top: [[.15, .012], [.155, .02], [.1, .014], [.094, .1], [.104, .19], [.1, .196], [0, .198]],
  wide: [[.24, .005], [.243, .012], [.11, .02], [.1, .09], [.075, .125], [.04, .112], [0, .105]],
  cap: [[.1, 0], [.11, .02], [.125, .05], [.09, .078], [.03, .085], [0, .088]],
  cloche: [[.135, -.03], [.137, -.02], [.108, .02], [.106, .07], [.075, .12], [0, .138]]
}

const wood = (geo, x, z, high) => {
  geo.set(TIMBER, WALNUT, CLEAN).lathe(x, LEVEL, z, [[.075, 0], [.075, .015], [.03, .03], [.014, .06], [.012,
    high - .06], [.02, high - .03], [0, high - .02]], 16)
}

const SHOP = {
  TAILOR(site, geo, dice) {
    ;[-.72, .02, .7].forEach((x, i) => {
      const z = .34
      const y = LEVEL + .72
      const tint = dice.pick([[.14, .16, .24], [.3, .27, .22], [.4, .12, .1], [.2, .28, .22]])
      wood(geo, x, z, .76)
      if (i === 1) {
        geo.set(FABRIC, [.95, .86, .7], CLEAN)
        body(geo, x, y, z, TORSO)
        geo.set(STEEL, [1.3, 1.3, 1.3], CLEAN)
        for (let index = 0; index < 9; index++) {
          geo.cyl([x + dice.between(-.12, .12), y + dice.between(.3, .5), z + .11], [x + dice.between(-.12, .12),
            y + dice.between(.3, .5), z + .15], .0012, .0012, 4, false)
        }
        geo.set(PAPER, [1, .85, .25], CLEAN).tube(
          curve([[x - .07, y + .32, z + .13], [x - .085, y + .56, z + .1], [x, y + .63, z - .06], [x + .085, y + .56,
            z + .1], [x + .075, y + .25, z + .135]], 18),
          .006,
          4
        )
        return
      }
      geo.set(FABRIC, tint, CLEAN)
      body(geo, x, y - .16, z, [[0, .2, .15, 0], [.2, .185, .14], [.4, .15, .12], [.56, .185, .145, .01], [.68, .195,
        .125], [.77, .13, .085], [.8, .06, .055], [.86, .055, .05], [.861, .001, .001]])
      for (const side of [-1, 1]) {
        geo.tube(
          curve([[x + side * .13, y + .56, z], [x + side * .215, y + .45, z + .005], [x + side * .235, y + .2, z + .02],
            [
              x + side * .22,
              y - .04,
              z + .06
            ]], 10),
          angle => .058 - angle * .016,
          10
        )
      }
      geo.set(CERAMIC, [.95, .93, .86], CANVAS)
      geo.quad([x - .035, y + .56, z + .122], [x + .035, y + .56, z + .122], [x + .002, y + .3, z + .168], [x - .002,
        y + .3, z + .168], [0, .2, 1])
      geo.set(FABRIC, tint.map(v => v * .62), CLEAN)
      for (const side of [-1, 1]) {
        geo.push().move(x + side * .045, y + .45, z + .143).rotX(-.17).rotZ(side * .28).slab(-.02, -.15, 0, .02, .13,
          .007, .003).pop()
      }
      geo.set(CERAMIC, [.1, .08, .07], CANVAS)
      for (let height = 0; height < 3; height++) {
        geo.blob(x, y + .24 - height * .09, z + .153 - height * .006, .008, .008, .005, 8, 0)
      }
    })
    shelf(geo, 1.98, .28)
    for (let i = 0; i < 9; i++) {
      const x = -1.02 + i * .25
      const tint = dice.pick([[.2, .26, .4], [.5, .14, .1], [.34, .42, .28], [.72, .62, .42], [.28, .24, .22]])
      geo.set(FABRIC, tint, CLEAN).cyl([x, 2.045, .05], [x, 2.045, .28], .055, .055, 16)
      geo.set(PAPER, [.85, .7, .5], CLEAN).cyl([x, 2.045, .281], [x, 2.045, .286], .018, .018, 10)
    }
  },
  HATS(site, geo, dice) {
    const kind = dice.shuffle(['bowler', 'top', 'wide', 'cap', 'cloche', 'bowler', 'wide', 'cap'])
    ;[[-.92, .5, .34], [-.46, .34, .82], [-.36, .52, .28], [.1, .3, .62], [.42, .52, .36], [.62, .3, .95], [.98, .48,
      .5]].forEach(([x, z, height], i) => {
        const tint = dice.pick([[.12, .11, .12], [.42, .27, .15], [.5, .5, .47], [.55, .13, .1], [.75, .64, .42], [.18,
          .24, .2]])
        const name = kind[i]
        const y = LEVEL + height
        wood(geo, x, z, height)
        geo.set(TIMBER, [1.1, .74, .46], CLEAN).blob(x, y, z, .085, .06, .095, 14, 0)
        geo.push().move(x, y + .02, z).rotY(dice.between(-.6, .6)).rotX(dice.between(-.06, .14))
        geo.set(FABRIC, tint, CLEAN).lathe(0, 0, 0, HAT[name], 26)
        geo.set(FABRIC, tint.map(v => v > .4 ? v * .35 : v * 2.4), CLEAN).cyl([0, .016, 0], [0, .04, 0],
          name === 'cap' ? .122 : name === 'cloche' ? .1095 : .1068,
          name === 'cap' ? .126 : name === 'cloche' ? .1085 : .106, 26, false)
        if (name === 'cap') geo.set(FABRIC, tint, CLEAN).slab(-.08, .004, .07, .08, .012, .19, .004)
        if (name === 'cloche') {
          geo.set(FABRIC, [.8, .3, .25], CLEAN).blob(.1, .035, .045, .03, .03, .03, 9, .3)
        }
        geo.pop()
      })
    // round boxes
    shelf(geo, 1.86, .34)
    for (let i = 0; i < 6; i++) {
      const x = -.98 + i * .39
      const tint = dice.pick([[.8, .62, .5], [.35, .45, .5], [.7, .3, .26], [.9, .85, .72]])
      const height = dice.between(.13, .2)
      geo.set(PAPER, tint, CLEAN).cyl([x, 1.86, .19], [x, 1.86 + height, .19], .14, .14, 24).cyl([x, 1.86 + height,
        .19], [x, 1.86 + height + .035, .19], .146, .146, 24)
      geo.set(FABRIC, [.95, .9, .8], CLEAN).slab(x - .147, 1.86 + height + .034, .18, x + .147, 1.86 + height + .039,
        .2, .001)
    }
  },
  SHOES(site, geo, dice) {
    for (let index = 0; index < 3; index++) {
      const y = LEVEL + index * .22
      const z0 = .66 - index * .2
      if (index) { geo.set(TIMBER, [1.15, .78, .48], WORN).slab(-1.18, LEVEL, .04, 1.18, y, z0, .006) }
      for (let i = 0; i < 6; i++) {
        if (dice.chance(.12)) continue
        const x = -1 + i * .4
        const tint = dice.pick([[.12, .1, .1], [.42, .22, .12], [.62, .4, .22], [.55, .1, .1], [.85, .8, .7], [.2, .26,
          .36]])
        const tall = dice.chance(.3)
        const angle = dice.between(-.3, .3)
        shoe(geo, x - .05, y, z0 - .15, tint, angle, tall)
        shoe(geo, x + .05, y, z0 - .15 + dice.between(-.03, .03), tint, angle + dice.between(-.1, .1), tall)
        card(geo, x, y, z0 - .012, dice.whole(4, 39) + '0', .03)
      }
    }
    shelf(geo, 1.62, .3)
    shelf(geo, 2.0, .3)
    for (const y of [1.62, 2]) {
      for (let x = -1.12; x < 1;) {
        const width = dice.between(.2, .3)
        const count = dice.whole(1, 2)
        const tint = dice.pick([[.8, .72, .55], [.5, .56, .6], [.72, .4, .3]])
        for (let i = 0; i < count; i++) {
          geo.set(PAPER, tint, CLEAN).slab(x, y + i * .115, .05, x + width - .02, y + .11 + i * .115, .28, .003)
        }
        x += width
      }
    }
  },
  BARBER(site, geo, dice) {
    geo.set(CERAMIC, [.16, .19, .19], { ...CLEAN, variant: 6 }).slab(-.75, 1.12, .034, .75, 2.02, .04, 0)
    geo.set(STEEL, BRASS, WORN)
    for (const y of [1.11, 2.02]) geo.slab(-.77, y, .03, .77, y + .02, .055, .003)
    for (const x of [-.77, .75]) geo.slab(x, 1.11, .03, x + .02, 2.04, .055, .003)
    geo.push().move(-.32, LEVEL, .36).rotY(.5)
    geo.set(STEEL, CHROME, WORN).lathe(0, 0, 0, [[.2, 0], [.2, .02], [.06, .05], [.045, .2], [0, .2]], 22)
    geo.set(CERAMIC, [.55, .1, .08], CANVAS).slab(-.21, .22, -.2, .21, .3, .2, .035).push().move(0, .3, -.19).rotX(-.2)
      .slab(
        -.19,
        0,
        -.05,
        .19,
        .44,
        .02,
        .03
      ).slab(-.09, .47, -.05, .09, .58, .02, .025).pop()
    geo.set(STEEL, CHROME, WORN)
    for (const side of [-1, 1]) {
      geo.tube(
        curve([[side * .22, .24, .14], [side * .23, .42, .15], [side * .23, .44, .1], [side * .23, .44, -.16]], 10),
        .011,
        7
      )
    }
    geo.set(CERAMIC, [.12, .09, .08], CANVAS)
    for (const side of [-1, 1]) {
      geo.slab(side * .23 - .025, .445, -.15, side * .23 + .025, .475, .13, .01)
    }
    geo.set(STEEL, CHROME, WORN).slab(-.13, .06, .22, .13, .075, .34, .004).cyl([0, .22, .15], [0, .07, .27], .013,
      .013, 7)
    geo.pop()
    // the pole
    const width = .98
    const on = site.lampState(.7)
    geo.set(STEEL, CHROME, WORN).cyl([width, 1.02, .4], [width, 1.08, .4], .075, .075, 20).cyl([width, 1.76, .4], [
      width,
      1.82,
      .4
    ], .075, .075, 20).blob(width, 1.86, .4, .06, .055, .06, 14, 0).slab(width - .02, 1.03, .03, width + .02, 1.07, .4,
      .004)
      .slab(width - .02, 1.77, .03, width + .02, 1.81, .4, .004)
    geo.set(CERAMIC, [1, 1, .96], CANVAS).cyl([width, 1.08, .4], [width, 1.76, .4], .055, .055, 20)
    site.turning([width, 1.42, .4], () => {
      for (const [color, amount] of [[[.75, .06, .05], 0], [[.08, .16, .5], 3.1416]]) {
        geo.set(PAPER, color, CLEAN)
        geo.sheet(4, 40, (u, v) => {
          const angle = -(u * .85 + amount + v * 14)
          return [width + Math.cos(angle) * .0565, 1.085 + v * .67, .4 + Math.sin(angle) * .0565]
        })
      }
    }, 'y', .8)
    geo.set(CERAMIC, [.92, .92, .88], CANVAS).slab(.12, 1, .04, .78, 1.03, .24, .008)
    for (let i = 0; i < 6; i++) {
      bottle(geo, .19 + i * .1, 1.03, .13 + dice.between(-.03, .03), dice.between(.11, .2),
        dice.pick([[.2, .5, .42], [.8, .55, .15], [.25, .4, .65], [.85, .8, .7]]))
    }
    geo.set(CERAMIC, [.85, .8, .68], CANVAS).lathe(.4, LEVEL, .45, [[0, 0], [.055, 0], [.06, .07], [.054, .07], [.045,
      .02], [0, .02]], 16)
    geo.set(TIMBER, WALNUT, CLEAN).cyl([.42, .54, .45], [.46, .64, .47], .012, .009, 8)
    geo.set(FABRIC, [.9, .85, .7], CLEAN).blob(.41, .53, .45, .02, .03, .02, 8, .1)
    geo.set(STEEL, CHROME, CLEAN).slab(.6, LEVEL, .42, .8, .506, .45, .001).slab(.62, LEVEL, .5, .76, .512, .515, .002)
    geo.set(CERAMIC, [.09, .08, .08], CANVAS).slab(.12, LEVEL, .56, .3, .508, .59, .002)
    for (let i = 0; i < 4; i++) {
      geo.set(FABRIC, [.9, .92, .9], CLEAN).slab(-1.12, LEVEL + i * .035, .14, -.8, LEVEL + .032 + i * .035, .36, .012)
    }
    geo.set(PAPER, [1, .95, .82], { ...CLEAN, variant: 99 }).slab(-1.14, 1.3, .031, -.84, 1.86, .036, .001)
    ;['CUT 4', 'SHAVE 3', 'CHILD 2', 'TALK 0'].forEach((str, i) =>
      text(geo, str, -.99, 1.74 - i * .115, .037, .05, [1, .95, .82], { ink: 1, pad: 0 })
    )
  },
  PAWN(site, geo, dice) {
    shelf(geo, 1.28, .3)
    shelf(geo, 1.8, .26)
    let no = dice.whole(20, 80)
    const tag = (x, level, z) => card(geo, x, level, z, 'NO ' + (no += dice.whole(1, 40)), .03)
    // a guitar
    geo.push().move(-.86, LEVEL, .3).rotX(-.16)
    geo.set(TIMBER, [1.3, .7, .32], CLEAN)
    body(geo, 0, .02, 0, [[0, .001, .045], [.02, .11, .045], [.12, .165, .047], [.22, .13, .046], [.27, .105, .045], [
      .36,
      .125,
      .045
    ], [.44, .07, .045], [.46, .001, .045]], 24)
    geo.set(TIMBER, [.4, .26, .16], CLEAN).slab(-.022, .4, .03, .022, .84, .055, .004).slab(-.034, .84, .02, .034, .98,
      .04, .004)
    geo.set(CERAMIC, [.03, .025, .02], CANVAS).cyl([0, .27, .046], [0, .27, .049], .045, .045, 20)
    geo.set(STEEL, CHROME, CLEAN)
    for (let i = 0; i < 6; i++) {
      geo.cyl([-.015 + i * .006, .13, .06], [-.015 + i * .006, .86, .058], .0008, .0008, 3, false)
    }
    geo.pop()
    tag(-.86, LEVEL, .56)
    // a typewriter
    geo.push().move(-.28, LEVEL, .34).rotY(.3)
    geo.set(PANEL, [.18, .22, .2], WORN).slab(-.17, 0, -.15, .17, .09, .16, .02).slab(-.17, .08, -.15, .17, .16, -.02,
      .02)
    geo.set(RUBBER, [.2, .2, .2], CLEAN).cyl([-.21, .175, -.09], [.21, .175, -.09], .022, .022, 12)
    geo.set(PAPER, [1, .97, .88], { ...CLEAN, variant: 1 }).slab(-.11, .18, -.1, .11, .36, -.097, 0)
    geo.set(CERAMIC, [.9, .87, .78], CANVAS)
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 9; i++) {
        geo.cyl([-.13 + i * .031 + j * .006, .092 - j * .004, .02 + j * .032], [-.13 + i * .031 + j * .006,
          .104 - j * .004, .02 + j * .032], .011, .011, 8)
      }
    }
    geo.pop()
    tag(-.28, LEVEL, .58)
    // a radio
    geo.push().move(.32, LEVEL, .36).rotY(-.35)
    geo.set(TIMBER, WALNUT, CLEAN).slab(-.2, 0, -.09, .2, .24, .09, .03)
    geo.set(FABRIC, [.8, .62, .35], CLEAN).slab(-.17, .05, .088, .03, .21, .093, .002)
    geo.set(CERAMIC, [1, .93, .75], CANVAS).cyl([.11, .15, .088], [.11, .15, .094], .055, .055, 20)
    geo.set(STEEL, BRASS, CLEAN)
    for (const x of [.07, .15]) geo.cyl([x, .05, .088], [x, .05, .108], .017, .015, 12)
    geo.pop()
    tag(.32, LEVEL, .56)
    geo.set(TIMBER, WALNUT, CLEAN).slab(.78, LEVEL, .2, 1.04, LEVEL + .06, .42, .01).slab(.81, LEVEL + .06, .23, 1.01,
      LEVEL + .44, .4, .02)
    geo.set(CERAMIC, [1, .97, .88], CANVAS).cyl([.91, LEVEL + .31, .4], [.91, LEVEL + .31, .406], .075, .075, 24)
    geo.set(CERAMIC, [.05, .05, .06], CANVAS).slab(.906, LEVEL + .31, .406, .914, LEVEL + .37, .409, 0).slab(.91,
      LEVEL + .306, .406, .955, LEVEL + .314, .409, 0)
    geo.set(STEEL, BRASS, CLEAN).cyl([.91, LEVEL + .12, .4], [.91, LEVEL + .12, .407], .03, .03, 16)
    tag(.91, LEVEL, .56)
    // candlesticks, a camera
    for (const x of [-1.02, -.86]) {
      geo.set(STEEL, BRASS, WORN).lathe(x, 1.28, .16, [[.05, 0], [.052, .012], [.014, .03], [.012, .1], [.02, .12], [
        .01,
        .15
      ], [.024, .2], [.02, .21], [0, .21]], 14)
      geo.set(CERAMIC, [.95, .92, .82], CANVAS).cyl([x, 1.49, .16], [x, 1.49 + dice.between(.03, .12), .16], .01, .009,
        8)
    }
    tag(-.94, 1.28, .27)
    geo.set(CERAMIC, [.1, .1, .1], CANVAS).slab(-.6, 1.28, .1, -.42, 1.39, .18, .012)
    geo.set(STEEL, CHROME, CLEAN).cyl([-.51, 1.335, .18], [-.51, 1.335, .24], .038, .036, 18).slab(-.58, 1.39, .12,
      -.55, 1.4, .16, .002)
    geo.set(GLOW, [.02, .03, .06], CANVAS).cyl([-.51, 1.335, .24], [-.51, 1.335, .241], .028, .028, 16)
    tag(-.51, 1.28, .28)
    for (let i = 0; i < 5; i++) {
      const x = -.12 + i * .1
      geo.set(FABRIC, [.25, .06, .09], CLEAN).slab(x - .04, 1.28, .12, x + .04, 1.31, .22, .012)
      geo.set(STEEL, i & 1 ? CHROME : BRASS, CLEAN)
      ring(geo, x, 1.325, .17, .012, .0024, 14)
    }
    for (const x of [.52, .7, .88, 1.04]) {
      bottle(geo, x, 1.28, .16, dice.between(.14, .3),
        dice.pick([[.25, .35, .6], [.8, .75, .62], [.55, .2, .15], [.2, .42, .36]]), dice.between(.04, .07))
    }
    tag(.78, 1.28, .28)
    for (let i = 0; i < 7; i++) {
      const x = -1 + i * .33
      const kind = dice.whole(0, 2)
      if (kind === 0) {
        geo.set(FABRIC, dice.pick([[.4, .22, .12], [.16, .2, .28]]), CLEAN).slab(x - .13, 1.8, .06, x + .13, 1.98, .22,
          .025)
        geo.set(STEEL, BRASS, CLEAN).slab(x - .02, 1.96, .22, x + .02, 1.985, .226, .002).tube(
          curve([[x - .04, 1.98, .14], [x - .03, 2.015, .14], [x + .03, 2.015, .14], [x + .04, 1.98, .14]], 8),
          .007,
          6
        )
      } else if (kind === 1) {
        geo.set(TIMBER, WALNUT, CLEAN).slab(x - .1, 1.8, .06, x + .1, 2.06, .075, .004)
        geo.set(PAPER, [1, .96, .86], { ...CLEAN, variant: dice.whole(8, 15) }).slab(x - .08, 1.82, .075, x + .08, 2.04,
          .077, 0)
      } else {
        geo.set(CERAMIC, dice.pick([[.3, .45, .55], [.8, .7, .5]]), CANVAS).lathe(x, 1.8, .14, [[0, 0], [.05, 0], [.085,
          .08], [
          .07,
          .15
        ], [.035, .19], [.05, .22], [.042, .22], [0, .18]], 20)
      }
    }
  },
  OPTICIAN(site, geo, dice) {
    geo.set(PAPER, [1, .98, .92], { ...CLEAN, variant: 99 }).slab(-1.1, 1.1, .031, -.55, 2.1, .036, .001)
    text(geo, ' ', -.825, 1.6, .0364, .99, [1, .98, .92], { ink: 1, pad: 0, width: .54 })
    ;['E', 'F P', 'T O Z', 'L P E D', 'P E C F D'].forEach((str, i) =>
      text(geo, str, -.825, [1.93, 1.71, 1.55, 1.42, 1.32][i], .037, [.2, .14, .1, .07, .05][i], [1, .98, .92], {
        ink: 1,
        pad: 0
      })
    )
    const spec = (x, y, z, width, color) => {
      geo.push().move(x, y, z)
      geo.set(CERAMIC, color, CANVAS)
      for (const side of [-1, 1]) {
        ring(geo, side * .034 * width, .03 * width, 0, .025 * width, .0026 * width, 18)
        geo.cyl([side * .058 * width, .038 * width, 0], [side * .062 * width, .038 * width, -.1 * width], .002 * width,
          .002 * width, 5, false)
      }
      geo.tube(curve([[-.01 * width, .034 * width, 0], [0, .04 * width, .002], [.01 * width, .034 * width, 0]], 6),
        .0022 * width, 5)
      geo.pop()
    }
    spec(.45, 1.62, .1, 7, [.6, .12, .08])
    shelf(geo, 1.12, .32)
    for (let index = 0; index < 2; index++) {
      for (let i = 0; i < 9 - index * 3; i++) {
        const x = (index ? -.32 : -1.04) + i * .26
        const level = index ? 1.12 : LEVEL
        const z = index ? .2 : .42
        geo.set(TIMBER, WALNUT, CLEAN).slab(x - .045, level, z - .04, x + .045, level + .07, z + .0, .008)
        spec(x, level + .06, z + .012, 1.15, dice.pick([[.1, .08, .08], [.5, .26, .1], [.62, .5, .2], [.3, .1, .12]]))
      }
    }
  },
  REPAIRS(site, geo, dice) {
    shelf(geo, 1.3, .32)
    shelf(geo, 1.78, .26)
    // a radio with its back off
    geo.push().move(-.8, LEVEL, .34).rotY(.25)
    geo.set(TIMBER, WALNUT, CLEAN).slab(-.24, 0, -.12, .24, .02, .14, .003).slab(-.24, .28, -.12, .24, .3, .14, .003)
      .slab(
        -.24,
        .02,
        -.12,
        -.22,
        .28,
        .14,
        .003
      ).slab(.22, .02, -.12, .24, .28, .14, .003)
    geo.set(PANEL, [.3, .42, .32], CLEAN).slab(-.2, .03, -.08, .2, .035, .1, .001)
    for (let i = 0; i < 5; i++) {
      const x = -.16 + i * .08
      geo.set(GLOW, [.14, .12, .1], CANVAS).lathe(x, .035, dice.between(-.05, .06), [[.018, 0], [.02, .05], [.014,
        .075], [0, .085]], 12)
      geo.set(STEEL, CHROME, CLEAN).cyl([x, .035, 0], [x, .05, 0], .017, .017, 10)
    }
    geo.set(RUBBER, [2.6, .5, .3], CLEAN).tube(
      curve([[-.1, .04, .08], [-.02, .09, .16], [.12, .02, .2], [.2, .005, .24]], 12),
      .003,
      5
    )
    geo.pop()
    // a fan
    geo.push().move(-.12, LEVEL, .36)
    geo.set(STEEL, [1.1, 1.1, 1.12], WORN).lathe(0, 0, 0, [[.09, 0], [.085, .02], [.02, .04], [.015, .16], [0, .16]],
      18)
    ring(geo, 0, .28, .02, .13, .004, 26)
    ring(geo, 0, .28, .02, .08, .002, 20)
    geo.set(PANEL, [.35, .5, .5], WORN)
    for (let i = 0; i < 4; i++) {
      geo.push().move(0, .28, 0).rotZ(i * 1.5708).rotY(.45).slab(-.03, .02, -.002, .035, .115, .002, .002).pop()
    }
    geo.cyl([0, .28, -.07], [0, .28, .005], .035, .03, 14)
    geo.pop()
    geo.set(STEEL, CHROME, WORN).slab(.26, LEVEL, .24, .58, LEVEL + .2, .42, .04)
    geo.set(CERAMIC, [.05, .05, .05], CANVAS).slab(.31, LEVEL + .196, .28, .53, LEVEL + .203, .3, 0).slab(.31,
      LEVEL + .196, .35, .53, LEVEL + .203, .37, 0).slab(.58, LEVEL + .1, .31, .61, LEVEL + .125, .35, .004)
    card(geo, .42, LEVEL, .5, 'READY', .035)
    geo.set(PANEL, [.6, .16, .1], WORN).slab(.76, LEVEL, .2, 1.1, LEVEL + .15, .42, .012)
    geo.set(STEEL, [.7, .7, .7], WORN).tube(
      curve([[.82, LEVEL + .15, .31], [.84, LEVEL + .21, .31], [1.02, LEVEL + .21, .31], [1.04, LEVEL + .15, .31]], 8),
      .008,
      6
    )
    for (let i = 0; i < 6; i++) {
      const x = -1 + i * .4
      const innerRadius0 = dice.between(.07, .11)
      geo.set(TIMBER, WALNUT, CLEAN).cyl([x, 1.3 + innerRadius0, .1], [x, 1.3 + innerRadius0, .17], innerRadius0,
        innerRadius0, 24)
      geo.set(CERAMIC, [1, .96, .85], CANVAS).cyl([x, 1.3 + innerRadius0, .17], [x, 1.3 + innerRadius0, .173],
        innerRadius0 * .86, innerRadius0 * .86, 24)
      const radius0 = dice.between(0, 6)
      const angle = dice.between(0, 6)
      geo.set(CERAMIC, [.05, .05, .06], CANVAS).cyl([x, 1.3 + innerRadius0, .175], [
        x + Math.sin(radius0) * innerRadius0 * .5,
        1.3 + innerRadius0 + Math.cos(radius0) * innerRadius0 * .5,
        .175
      ], .004, .003, 4).cyl([x, 1.3 + innerRadius0, .176], [x + Math.sin(angle) * innerRadius0 * .75,
        1.3 + innerRadius0 + Math.cos(angle) * innerRadius0 * .75, .176], .003, .002, 4)
    }
    for (let x = -1.1; x < 1; x += .3) {
      geo.set(PAPER, dice.pick([[.8, .66, .45], [.7, .6, .45]]), CLEAN).slab(x, 1.78, .05, x + .26,
        1.78 + dice.between(.12, .26), .24, .005)
      card(geo, x + .13, 1.8, .243, String(dice.whole(100, 999)), .04)
    }
  },
  SWEETS(site, geo, dice) {
    const jar = (x, y, z, tall, width) => {
      const tint = dice.pick([[.85, .12, .1], [.95, .7, .1], [.3, .65, .25], [.9, .45, .6], [.95, .92, .85], [.45, .22,
        .12]])
      const color = dice.chance(.4) ? [.95, .9, .85] : tint
      const shade = dice.between(.8, .96)
      let name = 0
      for (let height = .025; height < tall * shade; height += .036) {
        for (let i = 0; i < 9; i++) {
          const angle = i * .698 + height * 20
          geo.set(CERAMIC, name++ % 3 ? tint : color, CANVAS).blob(x + Math.cos(angle) * (width - .022), y + height,
            z + Math.sin(angle) * (width - .022), .021, .019, .021, 6, 0)
        }
      }
      geo.set(CERAMIC, color, CANVAS).cyl([x, y + tall * shade - .02, z], [x, y + tall * shade - .005, z], width - .03,
        width - .03, 12)
      geo.set(STEEL, [1.2, 1.3, 1.3], CLEAN)
      ring(geo, x, y + .006, z, width, .004, 20, 1)
      ring(geo, x, y + tall, z, width * .85, .006, 20, 1)
      geo.set(STEEL, dice.pick([BRASS, [1.2, .3, .2]]), WORN).lathe(x, y + tall, z, [[width * .9, 0], [width * .9,
        .025], [width * .3, .04], [
        .012,
        .045
      ], [.018, .065], [0, .07]], 18)
    }
    shelf(geo, 1.15, .32)
    shelf(geo, 1.68, .28)
    for (let i = 0; i < 7; i++) jar(-1.02 + i * .34, 1.15, .18, dice.between(.2, .28), .085)
    for (let i = 0; i < 6; i++) jar(-.95 + i * .38, 1.68, .16, dice.between(.2, .3), .08)
    for (let i = 0; i < 4; i++) {
      const x = -.9 + i * .36
      geo.set(TIMBER, [1.2, .82, .5], WORN).slab(x - .15, LEVEL, .3, x + .15, LEVEL + .05, .6, .006)
      for (let j = 0; j < 20; j++) {
        geo.set(PAPER, [[.85, .2, .15], [.95, .75, .2], [.4, .6, .3], [.6, .4, .7]][(i + (j % 5 === 0)) % 4], CLEAN)
          .blob(
            x + dice.between(-.12, .12),
            LEVEL + .06,
            .45 + dice.between(-.12, .12),
            .02,
            .014,
            .014,
            6,
            .1
          )
      }
    }
    geo.set(PANEL, [.6, .14, .1], WORN).slab(.66, LEVEL, .3, 1.02, LEVEL + .12, .56, .03)
    geo.set(STEEL, BRASS, WORN).cyl([.84, LEVEL + .12, .43], [.84, LEVEL + .34, .43], .014, .014, 8).slab(.64,
      LEVEL + .33, .42, 1.04, LEVEL + .345, .44, .003)
    for (const side of [-1, 1]) {
      geo.lathe(.84 + side * .19, LEVEL + .2, .43, [[0, 0], [.07, .008], [.085, .03], [.08, .03], [0, .012]], 20).cyl([
        .84 + side * .19,
        LEVEL + .22,
        .43
      ], [.84 + side * .19, LEVEL + .33, .43], .002, .002, 4, false)
    }
  },
  TOYS(site, geo, dice) {
    shelf(geo, 1.2, .32)
    shelf(geo, 1.72, .28)
    const bear = (x, level, z, height, tint) => {
      geo.push().move(x, level, z).rotY(dice.between(-.4, .4))
      geo.set(FABRIC, tint, CLEAN).blob(0, .12 * height, 0, .085 * height, .1 * height, .075 * height, 14, .02).blob(0,
        .265 * height, .01, .07 * height, .065 * height, .062 * height, 14, .02)
      for (const side of [-1, 1]) {
        geo.blob(side * .052 * height, .322 * height, 0, .026 * height, .026 * height, .014 * height, 9, 0).blob(
          side * .09 * height,
          .16 * height,
          .03 * height,
          .028 * height,
          .065 * height,
          .03 * height,
          10,
          0
        ).blob(side * .06 * height, .032 * height, .085 * height, .034 * height, .034 * height, .07 * height, 10, 0)
      }
      geo.set(FABRIC, tint.map(v => Math.min(1.3, v * 1.5)), CLEAN).blob(0, .248 * height, .06 * height, .03 * height,
        .025 * height, .025 * height, 10, 0)
      geo.set(CERAMIC, [.03, .025, .02], CANVAS).blob(0, .258 * height, .084 * height, .009 * height, .007 * height,
        .006 * height, 7, 0)
      for (const side of [-1, 1]) {
        geo.blob(side * .026 * height, .285 * height, .064 * height, .007 * height, .008 * height, .005 * height, 7, 0)
      }
      geo.pop()
    }
    bear(-.9, LEVEL, .36, 1.35, [.72, .46, .24])
    bear(-.5, LEVEL, .4, .9, [.55, .52, .48])
    for (let i = 0; i < 6; i++) {
      const y = LEVEL + (i > 3 ? .16 : i > 1 ? .08 : 0) + (i === 5 ? .08 : 0)
      const x = .02 + (i % 2) * .09 + (i > 3 ? .03 : 0) - (i > 1 && i < 4 ? .01 : 0)
      geo.set(TIMBER, [[1.5, .4, .25], [.4, .75, 1.1], [1.5, 1.1, .3], [.6, 1, .45]][i % 4], CLEAN).slab(x - .038, y,
        .38, x + .038, y + .076, .456, .004)
      text(geo, 'ABCDEF'[i], x, y + .038, .457, .05, [1, .95, .85], { ink: 1, pad: .02 })
    }
    geo.push().move(.68, LEVEL, .4)
    ring(geo, 0, .008, 0, .4 * .8, .004, 30, 1)
    geo.set(PANEL, [.62, .12, .08], CLEAN).slab(-.2, .05, .28, .02, .13, .36, .008).cyl([-.12, .13, .32], [.02, .13,
      .32], .034, .034, 14)
    geo.set(CERAMIC, [.1, .1, .1], CANVAS).cyl([0, .15, .32], [0, .22, .32], .012, .018, 10)
    for (const x of [-.16, -.06, .0]) {
      for (const place of [.275, .365]) {
        geo.cyl([x, .035, place - .004], [x, .035, place + .004], .03, .03, 14)
      }
    }
    geo.set(PANEL, [.2, .4, .3], CLEAN).slab(.06, .05, .28, .24, .12, .36, .008)
    geo.pop()
    for (let i = 0; i < 5; i++) {
      const x = -.95 + i * .46
      const kind = dice.whole(0, 3)
      const tint = dice.pick([[.85, .2, .14], [.2, .5, .75], [.95, .75, .2], [.4, .7, .4]])
      if (kind === 0) {
        bear(x, 1.2, .16, .85, dice.pick([[.6, .38, .2], [.85, .78, .66]]))
      } else if (kind === 1) {
        geo.set(CERAMIC, tint, CANVAS).blob(x, 1.31, .16, .11, .11, .11, 18, 0)
        geo.set(CERAMIC, [1, .97, .9], CANVAS)
        ring(geo, x, 1.31, .16, .11, .005, 24, 1)
      } else if (kind === 2) {
        geo.set(TIMBER, [1.4, 1, .6], CLEAN).lathe(x, 1.2, .16, [[.05, 0], [.052, .01], [.012, .02], [.012, .2], [0,
          .2]], 14)
        for (let j = 0; j < 5; j++) {
          geo.set(CERAMIC, [[.85, .2, .14], [.95, .6, .15], [.95, .85, .25], [.4, .7, .35], [.25, .45, .75]][j], CANVAS)
            .cyl([
              x,
              1.222 + j * .032,
              .16
            ], [x, 1.25 + j * .032, .16], .075 - j * .009, .073 - j * .009, 18)
        }
      } else {
        geo.set(PANEL, tint, CLEAN).slab(x - .13, 1.235, .1, x + .13, 1.3, .22, .02).slab(x - .06, 1.3, .11, x + .08,
          1.36, .21, .02)
        geo.set(CERAMIC, [.08, .08, .08], CANVAS)
        for (const hereX of [-.08, .08]) {
          for (const place of [.095, .225]) {
            geo.cyl([x + hereX, 1.232, place - .008], [x + hereX, 1.232, place + .008], .032, .032, 14)
          }
        }
      }
    }
    for (let x = -1.1; x < 1; x += .32) {
      const height = dice.between(.14, .3)
      const tint = dice.pick([[.85, .3, .2], [.25, .5, .7], [.95, .8, .35]])
      geo.set(PAPER, tint, CLEAN).slab(x, 1.72, .05, x + .27, 1.72 + height, .22, .004)
      geo.set(PAPER, [1, .95, .85], { ...CLEAN, variant: dice.whole(8, 15) }).slab(x + .03, 1.74, .22, x + .24,
        1.7 + height, .222, 0)
    }
  },
  RECORDS(site, geo, dice) {
    for (const y of [LEVEL + .02, 1.14, 1.72]) {
      if (y > .6) shelf(geo, y, .2)
      for (let i = 0; i < 6; i++) {
        if (dice.chance(.15) || y < .6 && i > 3) continue
        const x = -1 + i * .4
        geo.push().move(x, y, y < .6 ? .34 : .13).rotX(-.16)
        geo.set(PAPER, dice.pick([[.85, .35, .2], [.2, .4, .5], [.9, .78, .4], [.3, .28, .34], [.92, .88, .78]]), CLEAN)
          .slab(
            -.155,
            0,
            0,
            .155,
            .31,
            .006,
            .001
          )
        geo.set(PAPER, [1, .95, .86], { ...CLEAN, variant: dice.whole(8, 15) }).slab(-.13, .05, .006, .13, .29, .0075,
          0)
        if (dice.chance(.35)) {
          geo.set(CERAMIC, [.03, .03, .035], CANVAS).cyl([.09, .16, -.004], [.09, .16, -.001], .15, .15, 30)
          geo.set(PAPER, [.8, .2, .12], CLEAN).cyl([.09, .16, -.001], [.09, .16, 0], .05, .05, 16)
        }
        geo.pop()
      }
    }
    geo.push().move(.82, LEVEL, .4)
    geo.set(TIMBER, WALNUT, CLEAN).slab(-.2, 0, -.18, .2, .13, .18, .012)
    geo.set(CERAMIC, [.03, .03, .035], CANVAS).cyl([0, .135, .02], [0, .142, .02], .15, .15, 30)
    geo.set(PAPER, [.8, .2, .12], CLEAN).cyl([0, .142, .02], [0, .143, .02], .05, .05, 16)
    geo.set(STEEL, BRASS, WORN).tube(curve([[.05, .16, .06], [.17, .2, -.02], [.17, .3, -.12], [.05, .42, -.1]], 12),
      .012, 8)
    geo.push().move(.05, .42, -.1).rotX(1.1).lathe(0, 0, 0, [[.014, 0], [.03, .1], [.07, .18], [.16, .25], [.2, .262], [
      .156,
      .245
    ], [.064, .17], [.024, .1]], 24).pop()
    geo.pop()
  },
  BOOKS(site, geo, dice) {
    for (const y of [1.08, 1.5, 1.92]) {
      shelf(geo, y, .26)
      for (let x = -1.14; x < 1.08;) {
        const width = dice.between(.02, .055)
        const height = dice.between(.2, .31)
        geo.set(PAPER,
          dice.pick([[.55, .14, .1], [.16, .3, .32], [.75, .62, .35], [.2, .22, .34], [.38, .4, .24], [.85, .8, .68]]),
          {
            ...CLEAN,
            variant: 99
          }).slab(x, y, .05, x + width - .002, y + height, .05 + height * .7, .003)
        if (width > .035) {
          geo.set(STEEL, BRASS, CLEAN).slab(x + .004, y + height * .72, .05 + height * .7, x + width - .006,
            y + height * .76, .051 + height * .7, 0)
        }
        x += dice.chance(.05) ? width + .16 : width
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = -.92 + i * .46
      const tint = dice.pick([[.62, .16, .12], [.18, .36, .4], [.8, .66, .34], [.26, .26, .4]])
      geo.push().move(x, LEVEL, .44).rotX(-.3)
      geo.set(PAPER, [1, .97, .86], CLEAN).slab(-.095, .005, -.02, .1, .285, .006, .001)
      geo.set(PAPER, tint, { ...CLEAN, variant: 99 }).slab(-.1, 0, .006, .102, .29, .01, .001)
      geo.set(PAPER, [1, .95, .85], { ...CLEAN, variant: dice.whole(8, 15) }).slab(-.07, .07, .01, .07, .25, .0112, 0)
      geo.pop()
    }
    for (let i = 0; i < 6; i++) {
      geo.set(PAPER, dice.pick([[.55, .14, .1], [.2, .3, .4], [.8, .7, .5]]), { ...CLEAN, variant: 99 }).slab(
        -.16 + dice.between(-.01, .01),
        LEVEL + i * .035,
        .56,
        .08,
        LEVEL + .033 + i * .035,
        .72,
        .003
      )
    }
  },
  CLOCKS(site, geo, dice) {
    shelf(geo, 1.02, .3)
    const time0 = dice.between(0, 12)
    const face = (x, y, z, width) => {
      const time = dice.chance(.6) ? time0 : dice.between(0, 12)
      const angle = time / 12 * 6.28319
      const minuteTurn = time % 1 * 6.28319
      geo.set(CERAMIC, [1, .97, .88], CANVAS).cyl([x, y, z], [x, y, z + .004], width, width, 28)
      geo.set(CERAMIC, [.05, .05, .06], CANVAS)
      for (let i = 0; i < 12; i++) {
        const angle = i * .5236
        geo.push().move(x + Math.sin(angle) * width * .82, y + Math.cos(angle) * width * .82, z + .004).rotZ(-angle)
          .slab(-width * .02, -width * .08, 0, width * .02, width * .08, .001, 0).pop()
      }
      geo.cyl([x, y, z + .007], [x + Math.sin(angle) * width * .5, y + Math.cos(angle) * width * .5, z + .007],
        width * .035, width * .02, 4).cyl(
          [x, y, z + .009],
          [x + Math.sin(minuteTurn) * width * .78, y + Math.cos(minuteTurn) * width * .78, z + .009],
          width * .025,
          width * .015,
          4
        )
    }
    for (const [x, y] of [[-.95, 1.8], [-.5, 1.62], [-.05, 1.86], [.42, 1.6], [.9, 1.82], [-.98, 1.36], [.02, 1.38], [
      .92,
      1.36
    ]]) {
      const width = dice.between(.11, .17)
      const kind = dice.whole(0, 2)
      const wood = dice.pick([WALNUT, [1.3, .9, .55], [.5, .3, .2]])
      if (kind === 0) {
        geo.set(TIMBER, wood, CLEAN).cyl([x, y, .03], [x, y, .08], width * 1.15, width * 1.15, 28)
        geo.set(STEEL, BRASS, CLEAN)
        ring(geo, x, y, .083, width * 1.02, .007, 28)
      } else if (kind === 1) {
        geo.set(TIMBER, wood, CLEAN)
        geo.push().move(x, y, .055)
        for (let i = 0; i < 2; i++) {
          geo.push().rotZ(i * .7854).slab(-width, -width, -.025, width, width, .025, .006).pop()
        }
        geo.pop()
      } else {
        geo.set(STEEL, CHROME, CLEAN).cyl([x, y, .03], [x, y, .08], width * 1.08, width * 1.08, 28)
      }
      face(x, y, .08, width)
    }
    for (let i = 0; i < 4; i++) {
      const x = -.9 + i * .6
      if (i & 1) {
        geo.set(TIMBER, WALNUT, CLEAN).slab(x - .2, LEVEL, .3, x + .2, LEVEL + .05, .5, .01).slab(x - .13, LEVEL + .05,
          .32, x + .13, LEVEL + .26, .48, .04)
        face(x, LEVEL + .16, .48, .08)
      } else {
        geo.set(STEEL, BRASS, CLEAN).cyl([x, LEVEL + .11, .38], [x, LEVEL + .11, .44], .075, .075, 22)
        for (const side of [-1, 1]) {
          geo.cyl([x + side * .04, LEVEL, .41], [x + side * .05, LEVEL + .05, .41], .007, .007, 6).blob(x + side * .045,
            LEVEL + .195, .41, .032, .025, .032, 12, 0)
        }
        face(x, LEVEL + .11, .44, .066)
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = -.9 + i * .45
      geo.set(FABRIC, [.2, .1, .1], CLEAN).slab(x - .05, 1.02, .12, x + .05, 1.06, .24, .015)
      geo.set(STEEL, i & 1 ? CHROME : BRASS, CLEAN).cyl([x, 1.062, .18], [x, 1.07, .18], .024, .024, 16)
      ring(geo, x, 1.066, .212, .008, .002, 10, 1)
    }
  },
  FLOWERS(site, geo, dice) {
    for (let index = 0; index < 3; index++) {
      const y = LEVEL + index * .26
      const z = .56 - index * .2
      if (index) geo.set(TIMBER, [1.15, .78, .48], WORN).slab(-1.18, LEVEL, .04, 1.18, y, z + .09, .006)
      for (let i = 0; i < 6; i++) {
        const x = -1 + i * .4 + dice.between(-.05, .05)
        const radius = dice.between(.055, .08)
        const dead = dice.chance(.45)
        geo.set(CERAMIC, dice.pick([[.8, .4, .22], [.75, .36, .2], [.4, .5, .5]]), WORN).lathe(x, y, z, [[radius * .7,
          0], [radius, radius * 1.7], [radius * 1.12, radius * 1.7], [radius * 1.12, radius * 2.05], [radius * .95,
          radius * 2.05], [radius * .9, radius * 1.8], [0, radius * 1.8]], 18)
        geo.set(DIRT, [1, 1, 1], CLEAN).cyl([x, y + radius * 1.8, z], [x, y + radius * 1.84, z], radius * .9,
          radius * .9, 14)
        if (!dead) {
          site.plant([x, y + radius * 1.8, z], dice.between(.14, .24))
        } else {
          geo.set(MATERIAL.BARK, [1.4, 1.1, .7], CLEAN)
          for (let j = 0; j < 4; j++) {
            const angle = dice.between(0, 6.28)
            const length = dice.between(.06, .16)
            geo.tube(
              curve([[x, y + radius * 1.8, z], [x + Math.cos(angle) * length * .4, y + radius * 1.8 + length,
                z + Math.sin(angle) * length * .4], [
                x + Math.cos(angle) * length,
                y + radius * 1.8 + length * .7,
                z + Math.sin(angle) * length
              ]], 6),
              angle => .003 - angle * .002,
              4
            )
          }
        }
      }
    }
    geo.set(STEEL, [.9, 1.05, 1], WORN).lathe(.95, 1.5, .3, [[.07, 0], [.075, .17], [.065, .18], [.06, .02], [0, .02]],
      18)
      .cyl([1.02, 1.54, .3], [1.14, 1.7, .3], .01, .012, 8)
  },
  SEEDS(site, geo, dice) {
    shelf(geo, 1.16, .24)
    shelf(geo, 1.62, .22)
    const entries = ['BEAN', 'PEA', 'OAT', 'BEET', 'LEEK', 'DILL', 'KALE', 'CORN']
    for (const y of [1.16, 1.62]) {
      for (let i = 0; i < 9; i++) {
        if (dice.chance(.25)) continue
        const x = -1.04 + i * .26
        const tint = dice.pick([[.9, .84, .66], [.75, .82, .6], [.95, .75, .5]])
        const str = dice.pick(entries)
        for (let j = dice.whole(1, 3); j--;) {
          geo.push().move(x + j * .008, y, .14 - j * .02).rotX(-.14)
          geo.set(PAPER, tint, { ...CLEAN, variant: 99 }).slab(-.07, 0, 0, .07, .21, .005, .001)
          if (!j) {
            text(geo, str, 0, .175, .0055, .035, tint, { ink: 1, pad: 0 })
            geo.set(PAPER, [.35, .55, .25], CLEAN).leaf([0, .05, .008], [.1, 1, .02], .09, .05, .1, 3, 0).leaf([0, .05,
              .008], [-.6, 1, .02], .07, .04, .1, 3, 0)
          }
          geo.pop()
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = -.95 + i * .47
      const tint = dice.pick([[1.1, .8, .45], [.55, .35, .2], [1, .95, .8], [.6, .62, .3]])
      geo.set(FABRIC, [.72, .6, .4], CLEAN)
      body(geo, x, LEVEL, .4, [[0, .13, .13], [.06, .17, .16], [.2, .165, .155], [.27, .175, .165], [.29, .165, .155], [
        .26,
        .145,
        .135
      ]], 18)
      geo.set(DIRT, tint.map(v => v * 3), CLEAN).blob(x, LEVEL + .235, .4, .145, .05, .135, 14, .06, true)
      card(geo, x, LEVEL + .28, .42, dice.pick(entries), .035)
    }
  }
}

export function shopWindow(site, dice, name) {
  const { geo } = site
  const was = [geo.solid, site.dice]
  geo.solid = false
  site.dice = dice
  SHOP[name](site, geo, dice)
  ;[geo.solid, site.dice] = was
}

// A pressure suit hanging from its rack: hard chest, bellows at the joints, metal rings where the gloves, boots and
// helmet lock on. Feet at the origin
export function helmet(geo) { // its neck ring at 1.5, where a suit has it
  const RINGS = [1.3, 1.3, 1.32]
  const worn = { rust: .25, grow: .06 }
  geo.set(STEEL, RINGS, worn).cyl([0, 1.5, 0], [0, 1.545, 0], .137, .137, 28)
  geo.set(CERAMIC, [.95, .95, .92], { rust: .1, grow: .1, variant: 4 }).blob(0, 1.68, -.012, .158, .172, .165, 26, 0)
  geo.set(CERAMIC, [.07, .075, .085], CANVAS).blob(0, 1.69, .03, .13, .122, .142, 24, 0)
  geo.set(GLOW, [.03, .022, .008], CLEAN).blob(0, 1.69, .0365, .1275, .117, .1385, 24, 0)
  geo.set(CERAMIC, [.85, .85, .82], CANVAS).tube(Array.from({ length: 29 }, (_, i) => {
    const angle = i * .2244
    return [Math.cos(angle) * .134, 1.69 + Math.sin(angle) * .124, .085 - .035 * Math.abs(Math.cos(angle))]
  }), .009, 7)
  for (const side of [-1, 1]) {
    geo.set(CERAMIC, [.3, .31, .33], CANVAS).slab(side * .165 - .022, 1.7, -.02, side * .165 + .022, 1.77, .07, .012)
    geo.set(GLOW, [.5, .5, .45], CLEAN).cyl([side * .165, 1.735, .07], [side * .165, 1.735, .073], .017, .017, 12)
  }
}

export function suit(geo, dice, tint) {
  const clean = { rust: 0, grow: .1 }
  const RINGS = [1.3, 1.3, 1.32]
  const worn = { rust: .25, grow: .06 }
  const band = dice.pick([[.75, .1, .07], [.1, .25, .5], [.85, .5, .1], null])
  const pleat = (from, to, deep, count) => angle =>
    angle > from && angle < to
      ? deep * (.5 + .5 * Math.cos((angle - from) / (to - from) * count * 6.28319))
      : 0
  geo.set(FABRIC, tint, clean)
  body(geo, 0, .8, 0, [[0, .115, .1], [.05, .175, .135], [.14, .195, .145], [.22, .18, .135], [.235, .17, .13]], 24)
  const knee = pleat(.42, .66, .011, 5)
  const ankle = pleat(.84, .95, .008, 3)
  const elbow = pleat(.38, .62, .009, 5)
  const shd = pleat(.06, .24, .01, 3)
  for (const side of [-1, 1]) {
    const lean = dice.between(-.02, .03)
    geo.set(FABRIC, tint, clean).tube(
      curve([[side * .085, .95, 0], [side * .1, .72, .01], [side * .112, .46, .035 + lean], [side * .118, .2, .01]],
        40),
      angle => .102 - angle * .026 + knee(angle) + ankle(angle),
      16
    )
    if (band) {
      geo.set(FABRIC, band, clean).cyl([side * .1, .69, .012], [side * .102, .64, .016], .095, .094, 18, false)
    }
    geo.set(STEEL, RINGS, worn).cyl([side * .118, .2, .01], [side * .118, .225, .01], .082, .082, 20)
    geo.set(FABRIC, tint.map(v => v * .82), clean)
    body(geo, side * .118, .02, .01, [[0, .058, .13, .045], [.05, .062, .13, .045], [.09, .062, .105, .025], [.13, .066,
      .078, 0], [.185, .073, .073]], 18)
    geo.set(RUBBER, [.9, .9, .92], clean)
    body(geo, side * .118, 0, .01, [[0, .06, .134, .045], [.02, .067, .14, .045], [.032, .066, .138, .045], [.033, .05,
      .11, .045]], 18)
    const points = curve([[side * .17, 1.36, 0], [side * .27, 1.28, .015], [side * .325, 1.05, .03 + lean], [
      side * .305,
      .82,
      .1
    ]], 40)
    geo.set(FABRIC, tint, clean).tube(points, angle => .088 - angle * .03 + elbow(angle) + shd(angle), 14)
    if (band) {
      const start = points[13]
      const end = points[15]
      geo.set(FABRIC, band, clean).cyl(start, end, .083, .082, 18, false)
    }
    const edge = points[points.length - 1]
    const dir = points[points.length - 4]
    const v = edge.map((x, i) => (x - dir[i]) / Math.hypot(edge[0] - dir[0], edge[1] - dir[1], edge[2] - dir[2]))
    const at = kind => edge.map((x, i) => x + v[i] * kind)
    geo.set(STEEL, RINGS, worn).cyl(at(-.01), at(.018), .063, .063, 18)
    // gloves with the fingers a little bent
    geo.set(FABRIC, [.34, .35, .37], clean).tube([at(.015), at(.045), at(.075), at(.115), at(.14)], radius =>
      .05 - Math.abs(radius - .55) * .022, 12, true)
    for (let index = 0; index < 4; index++) {
      const offset = (index - 1.5) * .021
      const root = at(.125)
      const knuckle = at(.175)
      const tip = at(.212)
      geo.tube(
        curve([[root[0], root[1], root[2] + offset], [knuckle[0], knuckle[1], knuckle[2] + offset * 1.1 + .006], [
          tip[0] - side * .016,
          tip[1],
          tip[2] + offset + .012
        ]], 6),
        .0125,
        7,
        true
      )
    }
    {
      const root = at(.06)
      const knuckle = at(.11)
      const tip = at(.145)
      geo.tube(
        curve([[root[0] - side * .02, root[1], root[2] + .035], [knuckle[0] - side * .03, knuckle[1],
          knuckle[2] + .058], [tip[0] - side * .03, tip[1], tip[2] + .056]], 6),
        .0135,
        7,
        true
      )
    }
  }
  geo.set(STEEL, RINGS, worn)
  for (const [y, radius0, amount] of [[1.035, .176, .134]]) {
    geo.tube(Array.from({ length: 29 }, (_, i) => [Math.cos(i * .2244) * radius0, y, Math.sin(i * .2244) * amount]),
      .013, 8)
  }
  geo.set(CERAMIC, [tint[0] * .72, tint[1] * .72, tint[2] * .72].map(v => Math.min(.98, v)), { rust: .1, grow: .12,
    variant: 4 })
  body(geo, 0, 1.045, 0, [[0, .172, .13], [.06, .185, .14], [.2, .225, .16], [.3, .235, .155], [.39, .21, .135], [.45,
    .15, .125], [.475, .125, .12]], 28)
  helmet(geo)
  geo.set(CERAMIC, [.9, .9, .87], { rust: .2, grow: .12, variant: 4 }).slab(-.2, 1, -.29, .2, 1.58, -.12, .05)
  geo.set(PANEL, [.35, .37, .4], worn).slab(-.12, 1.13, .13, .12, 1.3, .205, .015)
  geo.set(STEEL, RINGS, worn).cyl([-.07, 1.25, .205], [-.07, 1.25, .222], .02, .018, 12).cyl([.0, 1.25, .205], [.0,
    1.25, .216], .014, .012, 10)
  geo.set(PAPER, [1, 1, .95], { ...CLEAN, variant: 3 }).cyl([.07, 1.25, .205], [.07, 1.25, .209], .026, .026, 14)
  geo.set(CERAMIC, [.75, .1, .07], CANVAS).slab(-.09, 1.155, .205, -.05, 1.185, .215, .003)
  geo.set(CERAMIC, [.9, .75, .15], CANVAS).slab(-.03, 1.155, .205, .01, 1.185, .215, .003)
  text(geo, 'S' + dice.whole(10, 99), .06, 1.17, .2065, .03, [.9, .9, .85], { ink: 1, pad: .05 })
  geo.set(RUBBER, [1.1, 1.1, 1.15], CLEAN)
  for (const side of [-1, 1]) {
    geo.tube(
      curve([[side * .09, 1.17, .17], [side * .2, 1.13, .2], [side * .245, 1.24, .1], [side * .2, 1.36, -.12]], 16),
      .0125,
      8
    )
  }
  geo.set(FABRIC, [.3, .3, .33], CLEAN)
  for (const side of [-1, 1]) {
    geo.tube(
      curve([[side * .13, 1.055, .125], [side * .15, 1.3, .163], [side * .14, 1.46, .1], [side * .13, 1.5, -.1]], 14),
      .013,
      5
    )
  }
}
