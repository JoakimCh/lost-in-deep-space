// Laboratories: benches with the instruments still where somebody left them, a fume cupboard, and a tall warm cupboard
// for things that were meant to grow.
// Wall pieces: the wall is z = 0, the room +z. Own dice by place (stream 296), so nothing here moves the rest of the
// room.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, CERAMIC, GLOW, LAMP, PAPER, SCREEN } = MATERIAL
const PAINTED = { rust: .2, grow: .16, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const WORN = { rust: .12, grow: .05 }
const WHITE = [.86, .87, .84]
const RESIN = [.055, .06, .062]
const CHROME = [1.4, 1.4, 1.38]
const BRASS = [1.8, 1.25, .55]
const LIQ = [[.05, .14, .1], [.16, .08, .02], [.03, .06, .17], [.14, .02, .04], [.13, .13, .03]]
const GLASS = [.055, .075, .075]
const CLEAN = { rust: 0, grow: 0 }

const at = (geo, x, y, z, angle, draw) => {
  geo.push().move(x, y, z).rotY(angle)
  draw()
  geo.pop()
}

const flask = (geo, dice, x, y, z, scale = 1) => {
  const liquid = dice.pick(LIQ)
  const height = dice.between(.3, .6)
  geo.set(GLOW, liquid, CLEAN).lathe(x, y, z, [[0, 0], [.048 * scale, 0], [.052 * scale, .008], [
    .052 * scale - .036 * scale * height,
    .1 * scale * height
  ]], 14)
  geo.set(GLOW, GLASS, CLEAN).lathe(x, y, z, [[.052 * scale - .036 * scale * height, .1 * scale * height], [
    .016 * scale,
    .1 * scale
  ], [.015 * scale, .135 * scale], [.021 * scale, .14 * scale], [.013 * scale, .14 * scale], [.012 * scale,
    .1 * scale]], 14)
}

const beaker = (geo, dice, x, y, z, radius = .035, height = .09) => {
  const fill = dice.between(.15, .7)
  geo.set(GLOW, dice.pick(LIQ), CLEAN).lathe(x, y, z, [[0, 0], [radius, 0], [radius, height * fill], [0,
    height * fill]], 14)
  geo.set(GLOW, GLASS, CLEAN).lathe(x, y, z, [[radius, height * fill], [radius, height], [radius * 1.1, height * 1.03],
    [radius * .94, height], [radius * .94, height * fill]], 14)
}

const bottle = (geo, dice, x, y, z) => {
  const wide = dice.between(.028, .042)
  const height = dice.between(.1, .17)
  const tint = dice.pick([[.1, .035, .01], [.1, .035, .01], [.05, .06, .06], [.02, .05, .03]])
  geo.set(GLOW, tint, CLEAN).lathe(x, y, z, [[0, 0], [wide, 0], [wide, height * .66], [wide * .45, height * .8], [
    wide * .45,
    height * .92
  ]], 12)
  geo.set(CERAMIC, dice.pick([[.05, .05, .05], [.7, .1, .06], [.85, .83, .76]]), SMOOTH).lathe(x, y, z, [[wide * .55,
    height * .88], [
    wide * .55,
    height
  ], [0, height]], 10)
  geo.set(PAPER, [1, .96, .84], { ...CLEAN, variant: 99 }).sheet(5, 1, (u, v) => {
    const angle = (u - .5) * 1.7
    return [x + Math.sin(angle) * (wide + .001), y + height * (.15 + v * .38), z + Math.cos(angle) * (wide + .001)]
  })
}

export const TOOLS = {
  microscope(geo, room) { // looks along -z: the eyepieces lean towards the room
    geo.set(CERAMIC, [.8, .8, .74], PAINTED).slab(-.085, 0, -.12, .085, .035, .1, .014)
    geo.sheet(14, 10, (u, v) => {
      const angle = u * TAU
      const phase = v
      const y = .03 + phase * .3
      const z = -.085 - .035 * Math.sin(phase * 3.1) + (phase > .75 ? (phase - .75) * .3 : 0)
      return [Math.sin(angle) * .036, y, z + Math.cos(angle) * .03 * (1 + .2 * Math.cos(phase * 6))]
    })
    geo.slab(-.035, .3, -.12, .035, .36, .045, .014)
    geo.set(CERAMIC, [.05, .05, .055], PAINTED).slab(-.075, .13, -.07, .075, .145, .08, .003)
    geo.set(STEEL, CHROME, WORN).cyl([0, .245, .015], [0, .305, .015], .026, .034, 14)
    for (let i = 0; i < 3; i++) {
      const angle = i * 2.1 + .5
      geo.cyl([Math.sin(angle) * .013, .25, .015 + Math.cos(angle) * .013], [Math.sin(angle) * .024, .185 + i * .012,
        .015 + Math.cos(angle) * .024], .009, .006, 9)
    }
    for (const side of [-1, 1]) {
      geo.set(CERAMIC, [.8, .8, .74], PAINTED).cyl([side * .03, .34, .02], [side * .032, .41, .09], .019, .017, 12)
      geo.set(CERAMIC, [.04, .04, .045], SMOOTH).cyl([side * .032, .405, .085], [side * .033, .435, .115], .021, .021,
        14)
      geo.set(STEEL, CHROME, WORN).cyl([side * .038, .1, -.09], [side * .06, .1, -.09], .026, .026, 14).cyl([side * .06,
        .1, -.09], [
        side * .07,
        .1,
        -.09
      ], .014, .014, 10)
    }
    geo.set(GLOW, [.35, .4, .42], CLEAN).slab(-.035, .1455, -.012, .035, .147, .012, 0)
    geo.set(CERAMIC, [.9, .9, .88], SMOOTH).cyl([0, .035, .012], [0, .06, .012], .03, .026, 14)
  },
  centrifuge(geo, dice) {
    const lay = dice.between(.9, 1.5)
    const tint = dice.pick([WHITE, [.45, .6, .62], [.75, .62, .4]])
    geo.set(CERAMIC, tint, PAINTED).lathe(0, 0, 0, [[.17, 0], [.185, .02], [.185, .16], [.17, .19], [.14, .2], [.135,
      .19], [.13, .11], [0, .1]], 28)
    geo.set(STEEL, CHROME, WORN).lathe(0, .1, 0, [[.1, 0], [.105, .02], [.04, .06], [.02, .075], [0, .08]], 22)
    geo.set(CERAMIC, [.08, .2, .35], SMOOTH)
    for (let i = 0; i < 8; i++) {
      const angle = i * TAU / 8
      geo.cyl([Math.cos(angle) * .075, .1, Math.sin(angle) * .075], [Math.cos(angle) * .062, .155,
        Math.sin(angle) * .062], .011, .011, 8)
    }
    geo.push().move(0, .19, -.165).rotX(-lay)
    geo.set(CERAMIC, tint, PAINTED).lathe(0, 0, .165, [[.18, 0], [.182, .015], [.15, .045], [.06, .06], [0, .062]], 26)
    geo.set(CERAMIC, [.12, .12, .12], SMOOTH).cyl([0, -.001, .165], [0, .001, .165], .13, .13, 22)
    geo.pop()
    geo.set(CERAMIC, [.06, .06, .06], SMOOTH).slab(-.075, .04, .17, .075, .12, .195, .008)
    geo.set(CERAMIC, [.8, .16, .1], SMOOTH).cyl([.045, .08, .194], [.045, .08, .205], .014, .013, 12)
  },
  rack(geo, dice) {
    const tint = dice.pick([[.75, .77, .72], [.2, .4, .55], [.72, .5, .15]])
    const count = 7
    geo.set(CERAMIC, tint, SMOOTH)
    for (const y of [.004, .055, .085]) geo.slab(-.15, y, -.04, .15, y + .006, .04, .001)
    for (const x of [-.15, .146]) geo.slab(x, 0, -.04, x + .004, .09, .04, .001)
    for (let i = 0; i < count; i++) {
      for (const z of [-.02, .02]) {
        if (dice.chance(.75)) {
          const x = -.125 + i * .042
          const fill = dice.between(.02, .08)
          geo.set(GLOW, dice.pick(LIQ), CLEAN).lathe(x, .01, z, [[0, 0], [.007, .004], [.009, .012], [.009, fill]], 8)
          geo.set(GLOW, GLASS, CLEAN).lathe(x, .01, z, [[.009, fill], [.009, .12], [.0105, .123], [.007, .123]], 8)
        }
      }
    }
  },
  stirrer(geo, dice) {
    geo.set(CERAMIC, WHITE, PAINTED).slab(-.09, 0, -.1, .09, .07, .13, .012)
    geo.set(CERAMIC, [.93, .93, .9], SMOOTH).slab(-.08, .07, -.09, .08, .08, .07, .004)
    geo.set(CERAMIC, [.05, .05, .05], SMOOTH)
    for (const x of [-.045, .045]) geo.cyl([x, .035, .13], [x, .035, .147], .017, .015, 14)
    flask(geo, dice, 0, .08, -.01, 1.25)
    geo.set(STEEL, CHROME, WORN).cyl([.11, 0, -.08], [.11, .42, -.08], .005, .005, 8).cyl([.11, .3, -.08], [.02, .3,
      -.02], .004, .004, 6)
    geo.slab(.07, 0, -.13, .17, .012, -.02, .004)
    geo.cyl([.016, .33, -.012], [.004, .11, -.01], .0025, .0025, 6)
  },
  balance(geo, room) {
    geo.set(CERAMIC, WHITE, PAINTED).slab(-.12, 0, -.13, .12, .06, .17, .012)
    geo.set(CERAMIC, [.05, .06, .06], SMOOTH).slab(-.06, .025, .168, .06, .05, .173, .001)
    geo.set(STEEL, CHROME, WORN).lathe(0, .06, -.02, [[.01, 0], [.01, .02], [.055, .022], [.057, .026], [0, .026]], 20)
    for (const x of [-.1, .1]) {
      for (const z of [-.12, .08]) {
        geo.slab(x - .004, .06, z - .004, x + .004, .29, z + .004, .001)
      }
    }
    geo.slab(-.105, .29, -.125, .105, .298, .085, .001)
    geo.set(CERAMIC, [.85, .8, .5], SMOOTH).blob(.004, .088, -.018, .02, .008, .02, 9, .2)
  },
  burettes(geo, dice) {
    geo.set(CERAMIC, [.9, .89, .84], SMOOTH).slab(-.12, 0, -.06, .12, .015, .09, .003)
    geo.set(STEEL, CHROME, WORN).cyl([0, .015, -.03], [0, .62, -.03], .0055, .0055, 8)
    for (const side of [-1, 1]) {
      const fill = dice.between(.3, .52)
      geo.set(STEEL, CHROME, WORN).cyl([0, .42, -.03], [side * .06, .42, 0], .004, .004, 6)
      geo.set(GLOW, dice.pick(LIQ), CLEAN).cyl([side * .06, .2, 0], [side * .06, fill, 0], .0075, .0075, 9, false)
      geo.set(GLOW, GLASS, CLEAN).cyl([side * .06, fill, 0], [side * .06, .62, 0], .0075, .0075, 9, false).cyl([
        side * .06,
        .13,
        0
      ], [
        side * .06,
        .2,
        0
      ], .002, .006, 7, false)
      geo.set(CERAMIC, [.75, .7, .6], SMOOTH).cyl([side * .06 - .018, .2, 0], [side * .06 + .018, .2, 0], .005, .005, 7)
      beaker(geo, dice, side * .06, .015, 0, .03, .07)
    }
  },
  meter(geo, dice, on) {
    const tint = dice.pick([[.6, .64, .6], [.72, .66, .5], [.4, .5, .55]])
    geo.set(CERAMIC, tint, PAINTED).slab(-.19, 0, -.14, .19, .2, .13, .018).slab(-.16, .2, -.1, .16, .212, .02, .005)
    geo.set(CERAMIC, [.06, .065, .065], SMOOTH).slab(-.165, .06, .125, .02, .175, .133, .004)
    geo.set(SCREEN, on ? [1, 1, 1] : [.5, .5, .5], { ...CLEAN, variant: on ? dice.whole(1, 15) : 0 }).quad([-.155, .068,
      .1335], [.01, .068, .1335], [.01, .167, .1335], [-.155, .167, .1335], [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
    geo.set(CERAMIC, [.05, .05, .05], SMOOTH).cyl([.065, .13, .13], [.065, .13, .146], .021, .019, 16).cyl([.13, .13,
      .13], [
      .13,
      .13,
      .146
    ], .021, .019, 16)
    for (let i = 0; i < 4; i++) {
      geo.set(CERAMIC, i ? [.85, .84, .78] : [.7, .14, .08], SMOOTH).slab(.045 + i * .031, .055, .128, .068 + i * .031,
        .075, .138, .003)
    }
  },
  dishes(geo, dice) {
    for (let index = 0; index < 3; index++) {
      const x = -.11 + index * .11
      const count = dice.whole(1, 6)
      for (let i = 0; i < count; i++) {
        geo.set(GLOW, [.09, .1, .09], CLEAN).lathe(x, i * .017, dice.between(-.004, .004), [[.044, 0], [.045, .013], [
          .04,
          .015
        ], [0, .015]], 18)
      }
      const y = count * .017 - .0015
      geo.set(CERAMIC, dice.pick([[.7, .55, .25], [.55, .6, .45], [.6, .3, .25]]), SMOOTH).cyl([x, y, 0], [x, y + .0008,
        0], .037, .037, 16)
      geo.set(CERAMIC, [.9, .9, .8], SMOOTH)
      for (let index = 0; index < 5; index++) {
        const angle = dice.between(0, 6.3)
        const radius = dice.between(0, .03)
        geo.cyl([x + Math.cos(angle) * radius, y, Math.sin(angle) * radius], [x + Math.cos(angle) * radius, y + .002,
          Math.sin(angle) * radius], .004, .003, 6)
      }
    }
  },
  notes(geo, dice) {
    geo.set(PAPER, [1, .96, .84], { ...CLEAN, variant: 99 }).slab(-.15, 0, -.1, -.004, .012, .1, .002).slab(.004, 0,
      -.1, .15, .009, .1, .002)
    geo.set(CERAMIC, [.12, .14, .28], SMOOTH)
    for (let i = 0; i < 11; i++) {
      for (const side of [-1, 1]) {
        if (side < 0 || i < 6) {
          const list = dice.between(.05, .115)
          const x = side < 0 ? -.14 : .018
          const y = side < 0 ? .0124 : .0094
          const z = -.08 + i * .015
          geo.quad([x, y, z + .0011], [x + list, y, z + .0011], [x + list, y, z - .0011], [x, y, z - .0011], [0, 1, 0])
        }
      }
    }
    geo.set(CERAMIC, [.75, .12, .07], SMOOTH).push().move(.07, .014, .05).rotY(.5).cyl([-.07, 0, 0], [.06, 0, 0], .0042,
      .0042, 7).cyl([.06, 0, 0], [.075, 0, 0], .0042, .001, 7).pop()
  }
}

const drawers = (...args) => made('iron', drawers_, args)

const drawers_ = (site, dice, geo, x0, x1, count) => {
  const tint2 = site.tint2
  geo.set(CERAMIC, tint2.map(v => v * .85), PAINTED).slab(x0, .1, .04, x1, .86, .07, .004).slab(x0, .1, .04, x0 + .018,
    .86, .53, .004).slab(x1 - .018, .1, .04, x1, .86, .53, .004).slab(x0, .1, .04, x1, .118, .53, .004)
  geo.set(STEEL, [.4, .4, .4], WORN).slab(x0 + .03, 0, .08, x1 - .03, .1, .48, .004)
  const height = .735 / count
  const width = (x1 - x0) / 2 - .012
  const x = (x0 + x1) / 2
  for (let i = 0; i < count; i++) {
    const y = .12 + i * height
    const lidOpen = dice.chance(.12) ? dice.between(.06, .2) : 0
    const z = .53 + lidOpen
    const id = site.part([x, y + height / 2, z], 'slide', () => {
      geo.push().move(x, y, z)
      geo.set(CERAMIC, tint2, PAINTED).slab(-width, .004, 0, width, height - .004, .02, .005)
      geo.set(CERAMIC, tint2.map(v => v * .7), PAINTED).slab(-width + .02, .02, -.42, width - .02, .028, 0, 0).slab(
        -width + .02,
        .02,
        -.42,
        -width + .028,
        height - .04,
        0,
        0
      ).slab(width - .028, .02, -.42, width - .02, height - .04, 0, 0).slab(-width + .02, .02, -.42, width - .02,
        height - .04, -.412, 0)
      geo.set(STEEL, CHROME, WORN).slab(-.06, height - .055, .02, .06, height - .045, .042, .003)
      geo.set(PAPER, [1, .96, .85], { ...CLEAN, variant: 99 }).slab(-.045, height - .1, .02, .045, height - .07, .0212,
        0)
      geo.pop()
    }, { slide: [0, 0, .32 - lidOpen], at: [x, y + height / 2, z + .03], name: 'drawer' })
    site.stash([x, y + .05, .36 + lidOpen], id)
  }
}

const swivel = (geo, dice) => {
  geo.set(STEEL, CHROME, WORN)
  for (let i = 0; i < 5; i++) {
    const angle = i * TAU / 5
    geo.tube(
      curve([[0, .1, 0], [Math.cos(angle) * .13, .085, Math.sin(angle) * .13], [Math.cos(angle) * .24, .05,
        Math.sin(angle) * .24]], 6),
      .013,
      7
    ).cyl([Math.cos(angle) * .24, .028, Math.sin(angle) * .24 - .012], [Math.cos(angle) * .24, .028,
      Math.sin(angle) * .24 + .012], .027, .027, 10)
  }
  geo.cyl([0, .08, 0], [0, .56, 0], .02, .016, 10)
  geo.set(CERAMIC, dice.pick([[.12, .13, .14], [.4, .12, .08], [.12, .28, .3]]), PAINTED).lathe(0, .56, 0, [[.05, 0], [
    .16,
    .01
  ], [
    .18,
    .03
  ], [.175, .06], [.15, .075], [0, .065]], 24)
}

const cupboard = (...args) => made('iron', cupboard_, args)

// two laminate doors, bottles behind them. Same outline as a stack of drawers
const cupboard_ = (site, dice, geo, x0, x1, back = .86) => {
  const tint2 = site.tint2
  const middle = (x0 + x1) / 2
  const breadth = middle - x0 - .006
  geo.set(CERAMIC, tint2.map(v => v * .85), PAINTED).slab(x0, .1, .04, x1, back, .07, .004).slab(x0, .1, .04, x0 + .018,
    .86, .53, .004).slab(x1 - .018, .1, .04, x1, .86, .53, .004).slab(x0, .1, .04, x1, .118, .53, .004).slab(x0 + .018,
      .46, .07, x1 - .018, .476, .5, .002)
  geo.set(STEEL, [.4, .4, .4], WORN).slab(x0 + .03, 0, .08, x1 - .03, .1, .48, .004)
  for (const y of [.118, .476]) {
    for (let x = x0 + .1; x < x1 - .08; x += dice.between(.1, .2)) bottle(geo, dice, x, y, dice.between(.25, .42))
  }
  for (const index of [1, 0]) {
    const halfX = index ? x0 + .004 : x1 - .004
    const open = dice.chance(.1)
    const angle = open ? dice.between(.3, 1.3) : 0
    const id = site.part([halfX, .12, .53], 'door', () => {
      geo.push().move(halfX, .12, .53)
      if (open) geo.rotY(index ? -angle : angle)
      const wide = index ? 0 : -breadth
      geo.set(CERAMIC, tint2, PAINTED).slab(wide, 0, 0, wide + breadth, .732, .02, .005)
      geo.set(STEEL, CHROME, WORN)
      const x = index ? breadth - .05 : -breadth + .05
      geo.slab(x - .006, .52, .02, x + .006, .66, .045, .003)
      geo.pop()
    }, { to: open ? (index ? angle : -angle) : index ? -1.7 : 1.7, open,
      at: [halfX + (index ? breadth / 2 : -breadth / 2), .5, .55], name: 'cupboard' })
    site.stash([halfX + (index ? breadth / 2 : -breadth / 2), .13, .4], id)
  }
}

// the bench in the middle, worked at from both sides: a sink at one end, taps and bottles down the spine
export function island(site, span) {
  // the sink
  const { geo } = site
  let seats = []
  site.geo.loose(diceFor('laboratory', site.seed, 3, ...site.geo.spot()), (_, dice) => {
    const many = Math.max(2, Math.round(2 * span / .86))
    const broad = 2 * span / many
    const on = site.lampState ? dice.chance(.7) : 0
    const breadth = span - .6
    const wide = span - .12
    for (const side of [0, 1]) {
      geo.push().rotY(side * Math.PI)
      for (let i = 0; i < many; i++) {
        const x0 = -span + i * broad
        const x1 = x0 + broad
        const sink = side ? !i : i === many - 1
        const knee = !sink && (i + side) % 3 === 1
        if (sink) {
          cupboard(site, dice, geo, x0, x1, .64)
        } else if (!knee) {
          dice.chance(.68) ? drawers(site, dice, geo, x0, x1, dice.whole(3, 4)) : cupboard(site, dice, geo, x0, x1)
        } else {
          geo.set(CERAMIC, site.tint2.map(v => v * .8), PAINTED).slab(x0, .1, .03, x1, .86, .05, .003)
          seats.push([(x0 + x1) / 2, side])
        }
      }
      for (let x = -span + broad * .5, i = 0; x < span - .8; x += broad, i++) {
        const hereX = side ? -x : x
        const roll = dice.pick(['microscope', 'centrifuge', 'rack', 'stirrer', 'balance', 'burettes', 'meter', 'dishes',
          'notes', 'notes'])
        if (dice.chance(.78)) {
          at(geo, hereX + dice.between(-.1, .1), .895, dice.between(.34, .4), dice.between(-.25, .25), () =>
            TOOLS[roll](geo, dice, on))
        }
      }
      geo.pop()
    }
    geo.set(CERAMIC, site.tint2, PAINTED)
    for (const x of [-span - .018, span]) geo.slab(x, .1, -.55, x + .018, .86, .55, .004)
    geo.set(STEEL, [.4, .4, .4], WORN)
    for (const x of [-span - .004, span - .01]) geo.slab(x, 0, -.48, x + .014, .1, .48, .003)
    // four pieces round the hole
    geo.set(CERAMIC, RESIN, PAINTED).slab(-span - .04, .86, -.62, breadth, .895, .62, .008).slab(wide, .86, -.62,
      span + .04, .895, .62, .008).slab(breadth, .86, -.62, wide, .895, -.2, .004).slab(breadth, .86, .2, wide, .895,
        .62, .004)
    {
      const basin = [[breadth, -.2], [wide, -.2], [wide, .2], [breadth, .2]]
      const y = .66
      const NORMALS = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]]
      geo.set(CERAMIC, [.3, .31, .31], PAINTED)
      for (let i = 0; i < 4; i++) {
        const [corner, nextCorner] = [basin[i], basin[(i + 1) % 4]]
        geo.quad([corner[0], y, corner[1]], [nextCorner[0], y, nextCorner[1]], [nextCorner[0], .86, nextCorner[1]], [
          corner[0],
          .86,
          corner[1]
        ], NORMALS[i])
      }
      geo.quad([breadth, y, .2], [wide, y, .2], [wide, y, -.2], [breadth, y, -.2], [0, 1, 0])
      geo.set(STEEL, CHROME, WORN).lathe((breadth + wide) / 2, y, 0, [[.034, 0], [.034, .004], [.02, .002], [0, .001]],
        16)
    }
    // the spine: gas, sockets, two shelves
    geo.set(CERAMIC, WHITE, PAINTED).slab(-span + .1, .895, -.06, breadth - .08, .985, .06, .006)
    for (const side of [0, 1]) {
      geo.push().rotY(side * Math.PI)
      for (let x = -span + .45; x < breadth - .3; x += .8) {
        const hereX = side ? -x : x
        geo.set(CERAMIC, RESIN, SMOOTH)
        for (const place of [-.035, .035]) {
          geo.cyl([hereX + place, .94, .06], [hereX + place, .94, .063], .017, .017, 12)
        }
        geo.set(STEEL, BRASS, WORN).cyl([hereX + .3, .94, .06], [hereX + .3, .94, .1], .013, .011, 10).cyl([hereX + .3,
          .94, .095], [
          hereX + .3,
          .925,
          .15
        ], .009, .006, 8)
        geo.set(CERAMIC, [.8, .6, .1], SMOOTH).slab(hereX + .275, .955, .078, hereX + .325, .967, .09, .003)
      }
      geo.pop()
    }
    const width = -span + .2
    const total = breadth - .18
    for (let i = 0, count = Math.max(1, Math.round((total - width) / 1.3)); i <= count; i++) {
      const x = width + (total - width) * i / count
      geo.set(STEEL, CHROME, WORN).cyl([x, .985, 0], [x, 1.62, 0], .011, .011, 10)
    }
    for (const y of [1.24, 1.52]) {
      geo.set(CERAMIC, [.78, .8, .78], PAINTED).slab(width - .06, y, -.13, total + .06, y + .016, .13, .003)
      geo.set(STEEL, CHROME, WORN)
      for (const z of [-.125, .125]) {
        geo.cyl([width - .06, y + .05, z], [total + .06, y + .05, z], .004, .004, 6)
      }
      for (const z of [-.065, .065]) {
        for (let x = width; x < total; x += dice.between(.1, .24)) {
          if (dice.chance(y < 1.4 ? .7 : .45)) {
            const roll = dice.random()
            roll < .75
              ? bottle(geo, dice, x, y + .016, z)
              : roll < .88
              ? flask(geo, dice, x, y + .016, z, .85)
              : beaker(geo, dice, x, y + .016, z)
          }
        }
      }
    }
    for (const side of [-1, 1]) {
      const x = (breadth + wide) / 2 + side * .1
      geo.set(STEEL, CHROME, WORN).cyl([x, .895, side * .27], [x, .92, side * .27], .022, .018, 14).tube(
        curve([[x, .9, side * .27], [x, 1.17, side * .27], [x, 1.23, side * .2], [x, 1.2, side * .12], [x, 1.13,
          side * .11]], 12),
        .0095,
        8
      ).cyl([x, .93, side * .27], [x + .06, .945, side * .27], .006, .005, 7)
    }
    seats = seats.filter((seat, i) => i < 4 && dice.chance(.8)).map((
      [x, side]
    ) => [side ? -x + dice.between(-.15, .15) : x + dice.between(-.15, .15), (side ? -1 : 1) * dice.between(.76, .98)])
    for (const [x, z] of seats) at(geo, x, 0, z, dice.between(0, 6), () => swivel(geo, dice))
  })
  geo.hit(0, .45, 0, span * 2 + .06, .9, 1.24)
  geo.hit((-span + span - .78) / 2, 1.25, 0, 2 * span - .9, .7, .28)
  for (const [x, z] of seats) geo.hit(x, .3, z, .34, .6, .34)
}

export const LAB = {
  labbench(site) { // two stacks of drawers, a place to sit between them, a shelf of bottles over it
    const { geo } = site
    site.geo.loose(diceFor('laboratory', site.seed, 0, ...site.geo.spot()), (_, dice) => {
      const side = dice.chance(.5) ? 1 : -1
      const on = site.lampState ? dice.chance(.7) : 0
      drawers(site, dice, geo, -1.2, -.62, dice.whole(3, 4))
      drawers(site, dice, geo, .62, 1.2, dice.whole(3, 4))
      geo.set(CERAMIC, RESIN, PAINTED).slab(-1.23, .86, .02, 1.23, .895, .62, .008).slab(-1.23, .895, .02, 1.23, 1,
        .045, .004)
      geo.set(CERAMIC, site.tint2.map(v => v * .85), PAINTED).slab(-.62, .74, .05, .62, .86, .07, .003)
      for (const x of [-1.05, 0, 1.05]) {
        geo.set(STEEL, CHROME, WORN).slab(x - .012, 1, .03, x + .012, 1.72, .05, .002).slab(x - .008, 1.37, .05,
          x + .008, 1.4, .21, .001).slab(x - .008, 1.65, .05, x + .008, 1.68, .21, .001)
      }
      for (const y of [1.4, 1.68]) {
        geo.set(CERAMIC, [.78, .8, .78], PAINTED).slab(-1.18, y, .04, 1.18, y + .018, .23, .003)
        geo.set(STEEL, CHROME, WORN).cyl([-1.18, y + .05, .225], [1.18, y + .05, .225], .004, .004, 6)
        for (const x of [-1.17, -.4, .4, 1.17]) geo.cyl([x, y + .015, .225], [x, y + .05, .225], .004, .004, 6)
        for (let x = -1.1; x < 1.1; x += dice.between(.08, .17)) {
          if (dice.chance(y < 1.5 ? .8 : .55)) {
            const roll = dice.random()
            const z = dice.between(.11, .16)
            roll < .72
              ? bottle(geo, dice, x, y + .018, z)
              : roll < .87
              ? flask(geo, dice, x, y + .018, z, .85)
              : beaker(geo, dice, x, y + .018, z)
          }
        }
      }
      for (const x of [-.55, .3, .95]) {
        geo.set(CERAMIC, WHITE, PAINTED).slab(x - .07, .92, .044, x + .07, .985, .055, .003)
        geo.set(CERAMIC, RESIN, SMOOTH)
        for (const place of [-.035, .035]) {
          geo.cyl([x + place, .952, .054], [x + place, .952, .057], .017, .017, 12)
        }
      }
      for (const x of [-.9, -.05]) {
        geo.set(STEEL, BRASS, WORN).cyl([x, .895, .13], [x, .99, .13], .013, .011, 10).cyl([x, .98, .13], [x, .965, .2],
          .009, .006, 8)
        geo.set(CERAMIC, dice.pick([[.8, .6, .1], [.15, .35, .6]]), SMOOTH).slab(x - .025, .99, .124, x + .025, 1.002,
          .136, .003)
      }
      const kinds = dice.shuffle(['microscope', 'centrifuge', 'rack', 'stirrer', 'balance', 'burettes', 'meter',
        'dishes'])
      ;[-.88, -.42, .42, .88].forEach((x, i) =>
        at(geo, x + dice.between(-.05, .05), .895, dice.between(.31, .36), dice.between(-.22, .22), () =>
          TOOLS[kinds[i]](geo, dice, on))
      )
      at(geo, dice.between(-.04, .04), .895, .45, dice.between(-.25, .25), () => TOOLS.notes(geo, dice))
      at(geo, side * 1.12, .895, .5, 0, () => beaker(geo, dice, 0, 0, 0))
      at(geo, dice.between(-.2, .2), 0, dice.between(.72, .95), dice.between(0, 6), () => swivel(geo, dice))
    })
    geo.hit(-.91, .47, .32, .6, .94, .62)
    geo.hit(.91, .47, .32, .6, .94, .62)
    geo.hit(0, .86, .32, 1.3, .12, .62)
    geo.hit(0, 1.55, .13, 2.36, .36, .22)
    geo.hit(0, .3, .84, .34, .6, .34)
    site.surf([.2, .9, .5])
    site.use('look', [0, 1.05, .6], { what: 'labbench', label: 'The bench' })
  },
  // the glass is up as far as an elbow. A lamp inside, and a pipe to somewhere that is not here
  fumehood(site) {
    const { geo, height: roomHeight } = site
    const variant = site.lampState(.75)
    site.geo.loose(diceFor('laboratory', site.seed, 1, ...site.geo.spot()), (_, dice) => {
      const paint = [.8, .81, .77]
      const width = .8
      drawers(site, dice, geo, -width, -.02, 2)
      drawers(site, dice, geo, .02, width, 2)
      geo.set(CERAMIC, RESIN, PAINTED).slab(-width - .03, .86, .02, width + .03, .9, .78, .006)
      geo.set(CERAMIC, paint, PAINTED)
      for (const side of [-1, 1]) {
        geo.slab(side * width - (side > 0 ? .13 : 0), .9, .02, side * width + (side > 0 ? 0 : .13), 2.15, .74, .01)
      }
      geo.slab(-width, 1.86, .02, width, 2.35, .74, .012).slab(-width + .13, .9, .02, width - .13, 1.86, .04, .002)
      geo.set(CERAMIC, paint.map(v => v * .7), PAINTED)
      for (const y of [.98, 1.27, 1.56]) geo.slab(-width + .15, y, .09, width - .15, y + .24, .1, .002)
      geo.set(LAMP, variant ? [.85, .95, 1] : [.1, .1, .1], { ...CLEAN, variant }).slab(-.5, 1.83, .3, .5, 1.858, .4,
        .006)
      const y = dice.between(1.3, 1.5)
      geo.set(STEEL, CHROME, WORN).slab(-width + .13, y, .7, width - .13, y + .03, .725, .004).slab(-width + .13, 1.84,
        .7, width - .13, 1.86, .725, .002)
      for (const x of [-width + .13, -.012, width - .154]) geo.slab(x, y, .7, x + .024, 1.86, .72, .002)
      geo.set(CERAMIC, [.05, .05, .05], SMOOTH).slab(-.12, y - .012, .725, .12, y + .012, .745, .005)
      geo.set(STEEL, [.9, .9, .88], WORN).cyl([0, 2.35, .36], [0, roomHeight, .36], .15, .15, 24, false).lathe(0, 2.35,
        .36, [[.24, 0], [.22, .03], [.15, .09]], 24).lathe(0, (2.35 + roomHeight) / 2, .36, [[.15, -.02], [.165, -.015],
          [.165, .015], [.15, .02]], 24)
      text(geo, 'FUMES', 0, 2.1, .7525, .09, paint, { ink: 1, pad: 0 })
      for (const [x, tapColor] of [[-.735, [.15, .35, .6]], [.735, [.75, .55, .1]]]) {
        for (const v of [1.1, 1.22]) {
          geo.set(STEEL, CHROME, WORN).cyl([x, v, .74], [x, v, .765], .014, .012, 10)
          geo.set(CERAMIC, tapColor, SMOOTH).lathe(x, v - .009, .775, [[0, 0], [.026, 0], [.028, .009], [.026, .018], [
            0,
            .018
          ]], 10)
        }
      }
      geo.set(CERAMIC, variant ? [.1, .5, .2] : [.05, .12, .07], SMOOTH).cyl([.735, 1.4, .74], [.735, 1.4, .752], .016,
        .014, 12)
      at(geo, -.38, .9, .36, .2, () => TOOLS.stirrer(geo, dice))
      at(geo, .36, .9, .34, -.2, () => TOOLS.burettes(geo, dice))
      at(geo, .02, .9, .42, .1, () => {
        flask(geo, dice, 0, 0, 0, 1.6)
        beaker(geo, dice, .13, 0, .08)
      })
      geo.set(CERAMIC, [.2, .1, .03], SMOOTH)
      for (let i = 0; i < 5; i++) {
        const x = dice.between(-.2, .25)
        const z = dice.between(.3, .6)
        const radius0 = dice.between(.02, .06)
        geo.cyl([x, .9, z], [x, .9012, z], radius0, radius0, 14)
      }
    })
    if (variant) site.lamp([0, 1.6, .85], [.55, .66, .7], variant, 4)
    geo.hit(0, .45, .39, 1.66, .9, .78)
    geo.hit(0, 1.65, .37, 1.62, 1.5, .72)
    site.use('look', [0, 1.2, .8], { what: 'fumehood', label: 'Fume cupboard' })
  },
  incubator(site) { // still warm where there is power
    const { geo } = site
    const variant = site.lampState(.7)
    site.geo.loose(diceFor('laboratory', site.seed, 2, ...site.geo.spot()), (_, dice) => {
      const tint = dice.pick([WHITE, [.62, .72, .7], [.8, .74, .6]])
      const width = .44
      const x0 = -width
      const open = dice.chance(.75)
      const angle = open ? dice.between(.7, 1.9) : 0
      geo.set(CERAMIC, tint, PAINTED).slab(-width, .08, .02, width, .12, .6, .01).slab(-width, 1.78, .02, width, 2, .62,
        .02).slab(-width, .12, .02, -width + .05, 1.78, .6, .008).slab(width - .05, .12, .02, width, 1.78, .6, .008)
      geo.set(STEEL, [1.1, 1.1, 1.08], WORN).slab(-width + .05, .12, .02, width - .05, 1.78, .06, 0)
      geo.set(STEEL, [.4, .4, .4], WORN).slab(-width + .03, 0, .06, width - .03, .08, .56, .004)
      geo.set(CERAMIC, [.05, .06, .06], SMOOTH).slab(-.3, 1.84, .615, -.02, 1.94, .625, .003)
      text(geo, variant ? '37.0' : '--.-', -.16, 1.89, .6255, .075, [.02, .025, .02], { lamp: 1, ink: variant ? 2 : 0,
        pad: 0 })
      geo.set(CERAMIC, [.06, .06, .06], SMOOTH).cyl([.12, 1.89, .62], [.12, 1.89, .64], .025, .022, 16).cyl([.24, 1.89,
        .62], [
        .24,
        1.89,
        .64
      ], .025, .022, 16)
      geo.set(LAMP, variant ? [1, .62, .3] : [.1, .09, .08], { ...CLEAN, variant }).slab(-.3, 1.755, .3, .3, 1.775, .36,
        .004)
      for (const y of [.42, .78, 1.12, 1.44]) {
        geo.set(STEEL, CHROME, WORN)
        for (let i = 0; i < 9; i++) {
          geo.cyl([-width + .05, y, .1 + i * .055], [width - .05, y, .1 + i * .055], .0035, .0035, 5, false)
        }
        for (let i = 0; i < 3; i++) {
          if (dice.chance(.85)) {
            at(geo, -.24 + i * .24, y + .004, .3, 0, () => {
              const roll = dice.random()
              if (roll < .45) {
                geo.push().basis([.7, 0, 0], [0, .9, 0], [0, 0, .9])
                TOOLS.dishes(geo, dice)
                geo.pop()
              } else if (roll < .7) {
                flask(geo, dice, 0, 0, 0, 1.1)
              } else {
                geo.push().basis([.66, 0, 0], [0, 1, 0], [0, 0, 1])
                TOOLS.rack(geo, dice)
                geo.pop()
              }
            })
          }
        }
      }
      geo.set(CERAMIC, [.35, .45, .25], SMOOTH)
      for (let i = 0; i < 6; i++) {
        geo.blob(dice.between(-.3, .3), .13, dice.between(.15, .5), dice.between(.03, .08), dice.between(.008, .02),
          dice.between(.03, .08), 9, .3)
      }
      site.part([x0, .12, .61], 'door', () => {
        geo.push().move(x0, .12, .61)
        if (open) geo.rotY(-angle)
        geo.set(CERAMIC, tint, PAINTED).slab(0, 0, 0, width * 2, 1.65, .055, .016)
        geo.set(CERAMIC, [.13, .13, .13], SMOOTH).slab(.03, .03, -.008, width * 2 - .03, 1.62, .004, .003)
        geo.set(CERAMIC, [.8, .8, .75], PAINTED).slab(.06, .06, -.02, width * 2 - .06, 1.59, 0, .008).slab(.12, .14,
          -.028, width * 2 - .12, 1.51, -.01, .01)
        geo.set(STEEL, CHROME, WORN).tube([[width * 2 - .07, .7, .055], [width * 2 - .07, .7, .1], [width * 2 - .07,
          1.05, .1], [
          width * 2 - .07,
          1.05,
          .055
        ]], .01, 8)
        geo.set(PAPER, [1, .96, .82], { ...CLEAN, variant: 99 }).slab(.22, 1.1, .055, .48, 1.42, .0565, 0)
        geo.pop()
      }, { to: open ? angle : -1.7, open, at: [0, 1, .64], name: 'cupboard' })
    })
    if (variant) site.lamp([0, 1.1, .8], [.6, .36, .16], variant, 3.5)
    geo.hit(0, 1, .31, .9, 2, .6)
    site.use('look', [.2, 1.6, .7], { what: 'incubator', label: 'Warm cupboard' })
  }
}
