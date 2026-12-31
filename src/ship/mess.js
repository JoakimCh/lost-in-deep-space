// Where people ate together, and where the children learned. Mess halls come in three moods: any day, a birthday, and
// closed for the night.
// Middle pieces: origin on the floor in the middle, the long side along x. Wall pieces: origin at the wall, z out into
// the room.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { MIDDLE } from './middle.js'
import { drape } from './craft.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, FABRIC, LAMP, CERAMIC, TIMBER, DIRT, GLOW } = MATERIAL
const CLEAN = { rust: 0, grow: 0 }
const WORN = { rust: .3, grow: .2 }
const TIN = [1.3, 1.3, 1.3]
const DARK = [.6, .6, .62]
const WOOD = [1.35, 1.02, .7]
const WHITE = [1, .98, .92]
const GAY = [[.85, .2, .14], [.95, .7, .2], [.2, .45, .6], [.35, .55, .3], [.9, .5, .45], [.92, .88, .76]]
const NAMES = ['MIA', 'OLE', 'ANA', 'JON', 'IDA', 'TOM', 'EVA', 'PER', 'LIV', 'SAM', 'NOA', 'KIM', 'ADA', 'BEN']
const plate = (geo, x, y, z, radius = .11, tint = WHITE) =>
  geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 }).lathe(x, y, z, [[0, .003], [radius * .6, 0], [radius, .016], [
    radius * .97,
    .019
  ], [radius * .62, .006], [0, .006]], 18)

const cup = (geo, x, y, z, tint) =>
  geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 }).lathe(x, y, z, [[0, 0], [.03, 0], [.038, .085], [.034, .085], [.027,
    .008], [0, .008]], 12).tube(
      curve([[x + .036, y + .068, z], [x + .062, y + .055, z], [x + .056, y + .026, z], [x + .033, y + .022, z]], 6),
      .005,
      5
    )

const spoon = (geo, x, y, z, angle) => {
  geo.push().move(x, y, z).rotY(angle)
  geo.set(STEEL, [1.7, 1.7, 1.7], CLEAN).slab(-.004, 0, -.07, .004, .003, .06, .001).blob(0, .003, .078, .014, .003,
    .021, 8, 0)
  geo.pop()
}

function table(...args) {
  return made('wood', table_, args)
}

function table_(kit, x, z, list, mood) { // two metres and more, with a bench on either side
  const { site, geo, dice } = kit
  const wide = list / 2
  const top = dice.pick([[.92, .9, .8], [.75, .85, .8], [.95, .82, .62]])
  geo.push().move(x, 0, z).rotY(mood === 0 && dice.chance(.12) ? dice.between(-.12, .12) : 0)
  geo.set(CERAMIC, top, { rust: 0, grow: .2, variant: 4 }).slab(-wide, .73, -.38, wide, .765, .38, .012)
  geo.set(STEEL, TIN, WORN).slab(-wide - .006, .735, -.386, wide + .006, .755, .386, .004)
  for (const x of [-wide + .3, wide - .3]) {
    geo.slab(x - .025, 0, -.3, x + .025, .73, -.25, .006).slab(x - .025, 0, .25, x + .025, .73, .3, .006).slab(x - .03,
      0, -.36, x + .03, .03, .36, .006)
  }
  geo.hit(0, .39, 0, list, .78, .78)
  const bench = (y, zz, flip) => {
    geo.push().move(0, y, zz)
    if (flip) geo.rotX(Math.PI)
    geo.set(TIMBER, WOOD, { rust: 0, grow: .26 }).slab(-wide + .05, .41, -.15, wide - .05, .45, .15, .01)
    geo.set(STEEL, DARK, WORN)
    for (const x of [-wide + .35, wide - .35]) {
      geo.slab(x - .02, 0, -.13, x + .02, .41, -.1, .004).slab(x - .02, 0, .1, x + .02, .41, .13, .004)
        .slab(x - .02, 0, -.13, x + .02, .025, .13, .004)
    }
    geo.pop()
  }
  if (mood === 2) {
    for (const index of [-.19, .19]) bench(1.217, index, true)
    geo.hit(0, 1, 0, list - .1, .46, .7)
  } else {
    for (const index of [-.62, .62]) {
      bench(0, index)
      geo.hit(0, .22, index, list - .1, .45, .3)
    }
  }
  geo.solid = false
  const y = .766
  if (mood < 2) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < Math.floor(list / .62); i++) {
        const x = -wide + .36 + i * .62
        if (dice.random() < (mood ? .15 : .58)) continue
        if (mood) {
          plate(geo, x, y, side * .23, .115)
          geo.set(CERAMIC, GAY[(i + (side > 0 ? 3 : 0)) % 6], { ...CLEAN, variant: 2 }).lathe(x, y + .02, side * .23, [[
            .055,
            0
          ], [
            .002,
            .15
          ], [0, .15]], 14)
          cup(geo, x + .16, y, side * .13, GAY[(i * 2 + 1) % 6])
          spoon(geo, x - .15, y, side * .23, 0)
        } else {
          geo.push().move(x, y, side * .2).rotY(dice.between(-.2, .2))
          geo.set(PANEL, dice.pick([[.5, .62, .6], [.7, .45, .3], [.62, .62, .56]]), WORN).slab(-.2, 0, -.14, .2, .012,
            .14, .004)
          geo.pop()
          plate(geo, x - .05, y + .012, side * .2, .095)
          if (dice.chance(.6)) cup(geo, x + .12, y + .012, side * .16, dice.pick(GAY))
          spoon(geo, x + .07, y + .013, side * .22, dice.between(-.6, .6))
        }
      }
    }
    geo.set(CERAMIC, [.8, .16, .1], { ...CLEAN, variant: 2 }).lathe(.05, y, 0, [[0, 0], [.03, 0], [.032, .13], [.008,
      .17], [.006, .2], [0, .2]], 12)
    geo.set(CERAMIC, WHITE, { ...CLEAN, variant: 2 }).lathe(.14, y, .02, [[0, 0], [.022, 0], [.018, .07], [.02, .08], [
      0,
      .088
    ]], 10)
    if (dice.chance(.5)) {
      geo.set(CERAMIC, [.4, .55, .55], CLEAN).lathe(-.16, y, 0, [[0, 0], [.045, 0], [.05, .1], [.03, .16], [.034, .18],
        [0, .17]], 14)
      geo.solid = true
      site.plant([-.16, y + .15, 0], .22, dice.pick(['fern', 'broad']))
      geo.solid = false
    }
  }
  geo.solid = true
  if (mood < 2) site.surf([dice.between(-wide * .6, wide * .6), .775, dice.between(-.05, .05)])
  geo.pop()
}

// paper flags from corner to corner, lanterns, and what is left of a cake
function party(kit, halfWide, halfDeep) {
  const { site, geo, dice, height: roomHeight } = kit
  const y = Math.min(roomHeight - .25, 3.1)
  geo.solid = false
  for (const [x0, z0, x1, z1] of [[-halfWide - 1, -halfDeep - .8, halfWide + 1, halfDeep + .8], [-halfWide - 1,
    halfDeep + .8, halfWide + 1, -halfDeep - .8], [-halfWide - 1, 0, halfWide + 1, 0]])
  {
    const count = Math.round(Math.hypot(x1 - x0, z1 - z0) / .34)
    const at = share => [x0 + (x1 - x0) * share, y - .55 * (1 - (share * 2 - 1) ** 2), z0 + (z1 - z0) * share]
    geo.set(FABRIC, WHITE, CLEAN).tube(Array.from({ length: 21 }, (_, i) => at(i / 20)), .005, 4)
    for (let i = 1; i < count; i++) {
      if (dice.chance(.09)) continue
      const corner1 = at((i - .33) / count)
      const corner4 = at((i + .33) / count)
      const tint = GAY[i % 6]
      const corner2 = [(corner1[0] + corner4[0]) / 2 + dice.between(-.03, .03), (corner1[1] + corner4[1]) / 2 - .24,
        (corner1[2] + corner4[2]) / 2 + dice.between(-.03, .03)]
      geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 }).quad(corner1, corner2, corner2, corner4).quad(corner4, corner2,
        corner2, corner1)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = -halfWide + i * halfWide / 2
    const z = (i & 1 ? 1 : -1) * halfDeep * .55
    const height = y - .55 - (i % 3) * .12
    const on = site.lampState(.75)
    const tint = GAY[i % 5]
    geo.set(STEEL, DARK, CLEAN).cyl([x, height + .16, z], [x, roomHeight, z], .003, .003, 4, false)
    geo.set(on ? LAMP : CERAMIC, on ? tint.map(v => v * .5 + .1) : tint, { ...CLEAN, variant: on ? 1 : 2 }).lathe(x,
      height, z, [[0, -.14], [
      .06,
      -.14
    ], [.14, -.07], [.16, 0], [.14, .07], [.06, .14], [0, .14]], 16)
    if (on) site.lamp([x, height - .3, z], tint.map(v => v * 1.1 + .25), on, 6.5)
  }
  geo.solid = true
}

const cake = (site, geo, dice) => {
  const y = .775
  geo.solid = false
  geo.set(CERAMIC, [.75, .82, .8], { ...CLEAN, variant: 2 }).cyl([0, y, 0], [0, y + .012, 0], .24, .24, 26)
  geo.set(CERAMIC, [.96, .86, .78], { ...CLEAN, variant: 2 })
  for (let i = 0; i < 9; i++) {
    const angle = i * .5236
    const angle1 = angle + .26
    geo.push().move(Math.cos(angle1) * .004, 0, Math.sin(angle1) * .004)
    for (const [step, index] of [[y + .012, 0], [y + .15, 1]]) {
      geo.quad(
        ...(index
          ? [[0, step, 0], [Math.cos(angle + .5) * .19, step, Math.sin(angle + .5) * .19], [
            Math.cos(angle) * .19,
            step,
            Math.sin(angle) * .19
          ], [0, step, 0]]
          : [[0, step, 0], [Math.cos(angle) * .19, step, Math.sin(angle) * .19], [Math.cos(angle + .5) * .19, step,
            Math.sin(angle + .5) * .19], [0, step, 0]]),
        [0, index ? 1 : -1, 0]
      )
    }
    const pointAt = (angle, height) => [Math.cos(angle) * .19, height, Math.sin(angle) * .19]
    geo.quad(pointAt(angle, y + .012), pointAt(angle, y + .15), pointAt(angle + .5, y + .15),
      pointAt(angle + .5, y + .012))
    geo.pop()
    geo.set(CERAMIC, i % 2 ? [.85, .2, .2] : [.96, .86, .78], { ...CLEAN, variant: 2 }).blob(Math.cos(angle1) * .15,
      y + .16, Math.sin(angle1) * .15, .018, .016, .018, 8, 0).set(CERAMIC, [.96, .86, .78], { ...CLEAN, variant: 2 })
  }
  for (const [step, index] of [[0, 1], [4.71, -1]]) {
    const points = [[0, y + .012, 0], [Math.cos(step) * .19, y + .012, Math.sin(step) * .19], [Math.cos(step) * .19,
      y + .15, Math.sin(step) * .19], [0, y + .15, 0]]
    geo.set(CERAMIC, [.6, .36, .2], { ...CLEAN, variant: 2 }).quad(...points).quad(points[3], points[2], points[1],
      points[0])
  }
  geo.solid = true
  site.use('look', [0, 1, 0], { what: 'cake', label: 'A cake' })
}

Object.assign(MIDDLE, {
  mess(kit, halfWide, halfDeep) {
    const { site, geo, dice } = kit
    const mood = dice.weighted({ 0: 5, 1: 3, 2: 3 }) | 0
    const rows = Math.max(1, Math.floor((halfDeep * 2 + .5) / 2.15))
    const count = Math.max(1, Math.floor((halfWide * 2 + .9) / 3.5))
    const list = Math.min(2.7, halfWide * 2 / count - .6)
    const skip = mood === 1 ? dice.whole(0, count * rows - 1) : -1
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 3.5
        const z = (j - (rows - 1) / 2) * 2.15
        if (j * count + i === skip) {
          table(kit, x, z, list, 3)
          geo.push().move(x, 0, z)
          cake(site, geo, dice)
          geo.pop()
        } else if (dice.random() > .06) table(kit, x, z, list, mood)
      }
    }
    if (mood === 1) party(kit, halfWide, halfDeep)
  }
})

Object.assign(PROPS, {
  // the serving hatch: steel, wells for the pans, a rail to push a tray along, the menu of a day like any other
  counter(site) {
    const { geo, dice } = site
    geo.set(STEEL, [1.15, 1.15, 1.12], { rust: .25, grow: .1 }).slab(-1.42, .1, .06, 1.42, .86, .72, .02).slab(-1.46,
      .86, .03, 1.46, .9, .78, .008)
    geo.hit(0, .45, .42, 2.9, .9, .84)
    geo.solid = false
    geo.set(RUBBER, [.6, .6, .6], CLEAN).slab(-1.4, 0, .1, 1.4, .1, .68, 0)
    geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .1 })
    for (const z of [.86, .93, 1]) geo.cyl([-1.44, .84, z], [1.44, .84, z], .011, .011, 8)
    for (const x of [-1.2, 0, 1.2]) geo.slab(x - .015, .8, .72, x + .015, .83, 1.01, .003)
    for (let i = 0; i < 4; i++) {
      const x = -1.02 + i * .52
      geo.set(STEEL, [.35, .35, .34], WORN).slab(x - .22, .9, .16, x + .22, .903, .6, 0)
      geo.set(STEEL, [1.4, 1.4, 1.4], WORN).slab(x - .22, .9, .14, x + .22, .912, .165, .002).slab(x - .22, .9, .595,
        x + .22, .912, .62, .002).slab(x - .235, .9, .14, x - .21, .912, .62, .002).slab(x + .21, .9, .14, x + .235,
          .912, .62, .002)
      if (i !== 2) {
        geo.set(DIRT, [[.9, .5, .25], [.5, .6, .3], [1, .9, .6], [.5, .3, .2]][i], { rust: 0, grow: .7 }).blob(x, .895,
          .38, .19, .025, .19, 12, .1, true)
      } else {
        geo.tube(curve([[x + .1, .915, .3], [x + .02, .93, .44], [x - .14, 1.0, .62]], 6), .008, 5)
      }
    }
    const on = site.lampState(.75)
    geo.set(STEEL, [1.2, 1.2, 1.2], WORN).slab(-1.35, 1.52, .22, 1.35, 1.56, .6, .006)
    for (const x of [-1.3, 1.3]) geo.cyl([x, .9, .25], [x, 1.52, .25], .014, .014, 8)
    geo.set(on ? LAMP : GLOW, on ? [1, .55, .25] : [.06, .05, .05], { ...CLEAN, variant: on ? 1 : 0 })
    for (const x of [-.8, 0, .8]) {
      geo.cyl([x - .28, 1.5, .4], [x + .28, 1.5, .4], .016, .016, 8)
    }
    if (on) site.lamp([0, 1.35, .75], [.5, .27, .12], on, 4.5)
    geo.set(CERAMIC, [.1, .14, .12], { ...CLEAN, variant: 2 }).slab(-1.15, 1.72, .02, 1.15, 2.42, .05, .01)
    geo.set(TIMBER, WOOD, CLEAN).slab(-1.18, 1.69, .015, 1.18, 1.72, .06, .003).slab(-1.18, 2.42, .015, 1.18, 2.45, .06,
      .003)
    const DISHES = [['BEANS', 'WITH BREAD'], ['SOUP', 'ASK WHICH'], ['PIE', 'WHILE IT LASTS'], ['CARP', 'AGAIN'], [
      'NOODLES',
      'BRING A BOWL'
    ]]
    const pick = site.who[0] % 5
    text(geo, ' ', 0, 2.07, .0512, .69, [.1, .14, .12], { pad: 0, width: 2.28 })
    text(geo, 'TODAY', -.78, 2.31, .052, .12, [.1, .14, .12], { pad: 0 })
    DISHES[pick].forEach((str, i) => text(geo, str, 0, 2.1 - i * .23, .052, i ? .12 : .2, [.1, .14, .12], { pad: 0 }))
    for (let i = 0, count = dice.whole(4, 13); i < count; i++) {
      geo.set(PANEL, i % 5 ? [.5, .62, .6] : [.7, .45, .3], CLEAN).slab(1.02, .912 + i * .014, .2, 1.4, .922 + i * .014,
        .52, .003)
    }
    geo.solid = true
    site.surf([.52, .92, .4])
    site.use('look', [0, 1.6, .5], { what: 'menu', label: 'Today', facing: [0, 0, -1] })
  },
  frames(site) { // the wall of teams, choirs and winners
    const { geo, dice } = site
    geo.solid = false
    for (let i = 0; i < 9; i++) {
      const x = -.92 + (i % 5) * .46 + dice.between(-.03, .03) + (i > 4 ? .2 : 0)
      const y = (i > 4 ? 1.98 : 1.5) + dice.between(-.03, .03)
      const width = dice.between(.14, .2)
      const height = dice.between(.11, .16)
      geo.push().move(x, y, .012).rotZ(dice.between(-.035, .035) * (dice.chance(.15) ? 5 : 1))
      geo.set(TIMBER, dice.pick([WOOD, [.5, .32, .2], [.25, .22, .2]]), CLEAN).slab(-width, -height, 0, width, height,
        .022, .004)
      geo.set(CERAMIC, [.95, .9, .78], { ...CLEAN, variant: 2 }).slab(-width + .018, -height + .018, .0215,
        width - .018, height - .018, .024, 0)
      geo.set(CERAMIC, [.5, .45, .37], { ...CLEAN, variant: 2 }).slab(-width + .04, -height + .04, .0235, width - .04,
        height - .04, .0255, 0)
      const rows = dice.whole(4, 7)
      for (let depth = 0; depth < 2; depth++) {
        for (let j = 0; j < rows; j++) {
          const u = (j - (rows - 1) / 2) * (width * 1.35 / rows) + (depth ? .008 : 0)
          const v = -height * .32 + depth * height * .34
          geo.set(CERAMIC, dice.pick([[.16, .13, .11], [.3, .25, .2], [.75, .7, .6]]), { ...CLEAN, variant: 2 }).slab(
            u - width * .5 / rows,
            v - height * .3,
            .025,
            u + width * .5 / rows,
            v + height * .08,
            .0265 - depth * .0004,
            0
          ).set(CERAMIC, [.78, .68, .56], { ...CLEAN, variant: 2 }).blob(u, v + height * .16, .0262, width * .3 / rows,
            height * .1, .0008, 8, 0)
        }
      }
      geo.pop()
    }
    geo.solid = true
    site.use('look', [0, 1.7, .1], { what: 'teams', label: 'Old photographs', facing: [0, 0, -1] })
  },
  trolley(site) { // trays that were cleared away and never washed
    const { geo, dice } = site
    geo.set(STEEL, TIN, WORN)
    for (const x of [-.36, .36]) {
      for (const z of [.12, .62]) {
        geo.cyl([x, .1, z], [x, 1.5, z], .015, .015, 8).cyl([x, .05, z - .015], [x, .05, z + .015], .05, .05, 12)
      }
    }
    geo.hit(0, .75, .37, .8, 1.5, .58)
    geo.solid = false
    for (let i = 0; i < 9; i++) {
      const y = .22 + i * .145
      for (const x of [-.36, .36]) {
        geo.set(STEEL, TIN, WORN).slab(x - .012, y - .008, .12, x + .012, y, .62, .001)
      }
      if (dice.random() < .3) continue
      geo.set(PANEL, dice.pick([[.5, .62, .6], [.7, .45, .3], [.62, .62, .56]]), WORN).slab(-.345, y,
        .15 + dice.between(-.03, .06), .345, y + .012, .62, .004)
      if (dice.random() < .7) plate(geo, dice.between(-.18, .05), y + .012, .38, .1)
      if (dice.random() < .6) cup(geo, .2, y + .012, .3, dice.pick(GAY))
    }
    geo.solid = true
    if (dice.chance(.4)) site.surf([.05, 1.53, .4])
  },
  cubbies(site) { // a hook, a name and a pair of boots each
    const { geo, dice } = site
    const count = 6
    geo.set(TIMBER, WOOD, WORN).slab(-1.25, 1.18, 0, 1.25, 1.28, .03, .006).slab(-1.25, .3, .02, 1.25, .335, .36, .008)
      .slab(
        -1.25,
        1.42,
        .02,
        1.25,
        1.445,
        .26,
        .006
      )
    for (const x of [-1.24, 1.21]) geo.slab(x, 0, .02, x + .03, 1.6, .34, .005)
    geo.hit(0, .2, .2, 2.5, .4, .36)
    geo.hit(0, 1.4, .14, 2.5, .42, .26)
    geo.solid = false
    for (let i = 0; i < count; i++) {
      const x = -1.03 + i * .41
      const shade = GAY[(site.who[0] + i * 5) % 6]
      geo.set(CERAMIC, shade, { ...CLEAN, variant: 2 }).slab(x - .1, 1.305, .012, x + .1, 1.385, .02, .002)
      text(geo, ' ', x, 1.345, .0205, .078, shade, { width: .198, pad: 0 })
      text(geo, NAMES[(site.who[1] + i * 3) % 14], x, 1.345, .0215, .05, shade, { ink: 1, pad: 0 })
      geo.set(STEEL, [2, 1.5, .62], CLEAN).tube(curve([[x, 1.24, .03], [x, 1.22, .075], [x, 1.25, .1]], 6), .006, 5)
      const roll = dice.random()
      const tint = dice.pick(GAY)
      if (roll < .36) {
        geo.set(FABRIC, tint.map(v => v * .85), CLEAN)
        const phase = dice.between(0, 6)
        drape(geo, 7, 4,
          (hereU,
            u) => [x + (hereU - .5) * (.13 + .17 * Math.min(1, u * 1.6)), 1.22 - u * .55,
            .085 + Math.sin(hereU * 3.14) * .05 + Math.sin(hereU * 11 + phase) * .012 * u])
        for (const side of [-1, 1]) {
          geo.tube(curve([[x + side * .07, 1.14, .1], [x + side * .15, .98, .1], [x + side * .15, .78, .11]], 7), .03,
            7)
        }
      } else if (roll < .6) {
        geo.set(FABRIC, tint, CLEAN).blob(x, .98, .12, .12, .15, .065, 13, .05).slab(x - .09, .93, .17, x + .09, 1.02,
          .19, .01)
          .tube(curve([[x - .07, 1.1, .1], [x, 1.25, .07], [x + .07, 1.1, .1]], 7), .008, 5)
      }
      if (dice.random() < .62) {
        for (const offset of [-.055, .055]) {
          geo.set(RUBBER, tint.map(v => v * 2), CLEAN).blob(x + offset, .035, .24, .034, .035, .078, 10, 0).cyl([
            x + offset,
            .03,
            .2
          ], [
            x + offset,
            .2,
            .19
          ], .033, .038, 12)
        }
      }
      if (dice.random() < .3) geo.set(TIMBER, WOOD, CLEAN).slab(x - .1, 1.447, .06, x + .08, 1.48, .22, .004)
    }
    geo.solid = true
    site.surf([.2, .345, .2])
    site.use('look', [0, 1.3, .15], { what: 'cubbies', label: 'Names and hooks', facing: [0, 0, -1] })
  },
  nature(site) { // the nature table: beans in jars, shells, a skull, all with labels
    const { geo, dice } = site
    geo.set(TIMBER, WOOD, WORN).slab(-1.1, .6, .04, 1.1, .635, .62, .008)
    for (const x of [-1.04, 1.04]) {
      for (const z of [.1, .56]) geo.slab(x - .025, 0, z - .025, x + .025, .6, z + .025, .005)
    }
    geo.hit(0, .32, .33, 2.2, .64, .58)
    geo.solid = false
    for (let i = 0; i < 6; i++) {
      const x = -.92 + i * .22
      const height = dice.between(.12, .7)
      geo.set(CERAMIC, [.62, .72, .7], CLEAN).lathe(x, .636, .2, [[0, 0], [.045, 0], [.048, .1], [.038, .12], [.04,
        .13], [
        .034,
        .13
      ], [.03, .1], [0, .09]], 14)
      if (dice.random() < .8) {
        geo.solid = true
        site.plant([x, .72, .2], .1 + height * .45, 'broad')
        geo.solid = false
        geo.set(TIMBER, WOOD, CLEAN).cyl([x + .01, .66, .2], [x + .02, .75 + height, .19], .003, .002, 4)
      }
      geo.set(CERAMIC, WHITE, { ...CLEAN, variant: 2 }).slab(x - .04, .636, .28, x + .04, .67, .284, 0)
      text(geo, NAMES[(site.who[1] + i * 3) % 14], x, .653, .2855, .024, WHITE, { ink: 1, pad: 0 })
    }
    for (let i = 0; i < 6; i++) {
      const x = .42 + (i % 3) * .17
      const z = .2 + (i > 2 ? .22 : 0)
      geo.set(CERAMIC, dice.pick([[.95, .85, .72], [.8, .6, .5], [.7, .75, .72]]), { ...CLEAN, variant: 2 })
      if (i % 2) {
        geo.tube(Array.from({ length: 18 }, (_, i) => {
          const share = i / 17
          return [x + Math.cos(i * .75) * .04 * (1 - share), .65 + share * .045,
            z + Math.sin(i * .75) * .04 * (1 - share)]
        }), share => .019 * (1.1 - share), 7)
      } else {
        geo.blob(x, .65, z, dice.between(.025, .045), .018, dice.between(.025, .04), 9, .25)
      }
    }
    geo.solid = true
    site.surf([.95, .64, .4])
    site.use('look', [-.3, .95, .3], { what: 'nature', label: 'The nature table', facing: [0, 0, -1] })
  },
  gallery(site) { // three lines of children's pictures, pegged up
    const { geo, dice } = site
    const SUN = [.98, .8, .2]
    geo.solid = false
    for (let j = 0; j < 2; j++) {
      const y = 2.02 - j * .52
      const at = x => y - .06 * (1 - (x / 1.3) ** 2)
      geo.set(FABRIC, WHITE, CLEAN).tube(
        Array.from({ length: 11 }, (_, i) => [-1.3 + i * .26, at(-1.3 + i * .26), .03]),
        .003,
        4
      )
      for (let i = 0; i < 6; i++) {
        if (dice.random() < .13) continue
        const x = -1.08 + i * .43
        const height = .3
        const width = .19
        const farY = at(x) - height / 2 - .01
        geo.push().move(x, farY, .035).rotZ(dice.between(-.06, .06))
        const board = (tint, x0, y0, x1, y1, z) =>
          geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 }).slab(x0, y0, z, x1, y1, z + .0006, 0)
        const night = dice.random() < .3
        board(WHITE, -width, -height / 2, width, height / 2, 0)
        board(night ? [.1, .13, .3] : [.62, .8, .9], -width + .015, -.03, width - .015, height / 2 - .015, .001)
        board(dice.pick([[.3, .6, .25], [.2, .4, .65], [.7, .55, .35]]), -width + .015, -height / 2 + .015,
          width - .015, -.02, .002)
        const kind = dice.whole(0, 3)
        const tint = dice.pick(GAY)
        const paint = (tint, x, y, x1, y1) =>
          geo.set(CERAMIC, tint, { ...CLEAN, variant: 2 }).blob(x, y, .004, x1, y1, .0012, 9, 0)
        paint(night ? WHITE : SUN, width * .6, height * .3, .024, .024)
        if (kind === 0) {
          board(tint, -.09, -.05, .01, .04, .003)
          geo.quad([-.105, .04, .0045], [.025, .04, .0045], [-.04, .095, .0045], [-.04, .095, .0045], [0, 0, 1])
          board([.3, .18, .1], -.055, -.05, -.03, -.005, .004)
        } else if (kind === 1) {
          for (let index = 0; index < 3; index++) {
            const u = -.1 + index * .07
            const height = [.1, .13, .065][index]
            const point = GAY[(i + index) % 6]
            board(point, u - .015, -.06, u + .015, -.06 + height * .6, .003)
            paint([.85, .66, .5], u, -.06 + height * .78, .015, .016)
            for (const place of [-.007, .007]) {
              board([.15, .15, .2], u + place - .003, -.09, u + place + .003, -.06, .003)
            }
          }
        } else if (kind === 2) {
          paint([.9, .55, .2], -.04, -.02, .055, .03)
          paint([.9, .55, .2], .025, .02, .026, .024)
          for (const place of [-.012, .012]) {
            geo.set(CERAMIC, [.9, .55, .2], { ...CLEAN, variant: 2 }).quad([.025 + place - .009, .037, .0045], [
              .025 + place + .009,
              .037,
              .0045
            ], [.025 + place, .058, .0045], [.025 + place, .058, .0045], [0, 0, 1])
          }
          geo.tube([[-.09, -.01, .004], [-.12, .03, .004], [-.11, .06, .004]], .004, 4)
        } else {
          board([.75, .75, .72], -.12, -.005, .07, .03, .003)
          board(tint, -.14, -.02, -.1, .045, .0035)
          for (let index = 0; index < 5; index++) board(SUN, -.08 + index * .028, .008, -.07 + index * .028, .018, .004)
        }
        geo.pop()
        geo.set(TIMBER, WOOD, CLEAN).slab(x - .006, at(x) - .03, .03, x + .006, at(x) + .02, .046, .001)
      }
    }
    geo.solid = true
    site.use('look', [0, 1.7, .1], { what: 'gallery', label: 'Pictures on a line', facing: [0, 0, -1] })
  }
})
