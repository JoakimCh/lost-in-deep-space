// The middle of the technical rooms: what the pipes along the walls lead to. Same frame as middle.js: origin at the
// centre of the floor, x along the
// longer side, A and B half the usable length and width. Everything stands on a painted plinth inside a yellow line,
// the way yards do it.
import { numberOf } from '../lib/chance.js'
import { sysOf, picture, caseOf } from './screens.js'
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { front } from './mainframe.js'
import { PROPS } from './props.js'
import { valve, gauge, pipe } from './fittings.js'
import { screen, keys, lights } from './controls.js'

const { PANEL, STEEL, RUBBER, CERAMIC, GLOW, PAPER } = MATERIAL
const DARK = [.7, .7, .72]
const YEL = [1.15, .75, .12]
const OLD = { rust: .55, grow: .18 }
const WORN = { rust: .3, grow: .2 }
const PAINT = [[.26, .42, .34], [.24, .36, .5], [.5, .17, .11], [.56, .5, .4], [.62, .44, .16]]
const COPPER = [2.4, 1.25, .75]

const plinth = (geo, wide, reach, height = .16) => { // a kerb, and the line you were meant to stay behind
  geo.set(PANEL, [.55, .54, .5], OLD).slab(-wide, 0, -reach, wide, height, reach, .03)
  const solid = geo.solid
  geo.solid = false
  geo.set(PANEL, YEL, { rust: .7, grow: .5 })
  const width = wide + .42
  const deep = reach + .42
  const depth = .07
  for (const side of [-1, 1]) {
    geo.slab(-width, 0, side * deep - depth / 2, width, .006, side * deep + depth / 2, 0).slab(side * width - depth / 2,
      0, -deep, side * width + depth / 2, .006, deep, 0)
  }
  geo.solid = solid
}

const bolts = (geo, x, radius, y, z, count = 8) => {
  geo.set(STEEL, [1.1, 1, .9], OLD)
  for (let i = 0; i < count; i++) {
    const angle = i / count * 6.2832
    geo.cyl([x, y + Math.sin(angle) * radius, z + Math.cos(angle) * radius], [x + .03, y + Math.sin(angle) * radius,
      z + Math.cos(angle) * radius], .018, .018, 6)
  }
}

const UTIL = {
  pumps(kit, halfWide) { // motor, coupling, pump: two or three alike, side by side, one of them opened up
    const { site, geo, dice, height: roomHeight } = kit
    const count = halfWide > 3 ? 3 : 2
    const tint = dice.pick(PAINT)
    const SEGMENTS = geo.low ? 16 : 26
    const width = count * .62
    plinth(geo, width, .95)
    const open = dice.whole(0, count * 2)
    for (let i = 0; i < count; i++) {
      geo.push().move((i - (count - 1) / 2) * 1.2, .16, 0).rotY(-Math.PI / 2)
      const y = .42
      geo.set(STEEL, DARK, OLD).slab(-.85, 0, -.26, .8, .08, .26, .015)
      geo.set(PANEL, tint, WORN).cyl([-.75, y, 0], [-.12, y, 0], .23, .23, SEGMENTS)
      geo.set(PANEL, tint.map(v => v * .8), WORN).cyl([-.84, y, 0], [-.75, y, 0], .17, .24, SEGMENTS)
      if (!geo.low) {
        for (let index = 0; index < 14; index++) {
          const angle = index * .4488
          if (Math.sin(angle) < -.7) continue
          geo.slab(-.7, y + Math.sin(angle) * .225, Math.cos(angle) * .225 - .006, -.18,
            y + Math.sin(angle) * .225 + .045 * Math.sign(Math.sin(angle) + .001), Math.cos(angle) * .225 + .006, .002)
        }
      }
      geo.slab(-.6, .08, -.2, -.25, .25, .2, .01).slab(-.52, y + .2, -.09, -.3, y + .34, .09, .012)
      geo.set(STEEL, [1.5, 1.5, 1.45], WORN).cyl([-.12, y, 0], [.2, y, 0], .035, .035, 10)
      if (i !== open) {
        geo.set(PANEL, YEL, { rust: .5 }).slab(-.08, y - .12, -.13, .14, y + .13, .13, .03)
      }
      geo.set(PANEL, tint, WORN).cyl([.24, y, 0], [.46, y, 0], .3, .3, SEGMENTS).slab(.28, .08, -.16, .42, .2, .16, .01)
        .cyl([.46, y, 0], [.62, y, 0], .11, .11, 14).cyl([.35, y + .2, .19], [.35, y + .52, .19], .085, .085, 14)
      bolts(geo, .455, .255, y, 0)
      geo.set(STEEL, [1.1, 1, .9], OLD).cyl([.6, y, 0], [.64, y, 0], .16, .16, 16).cyl([.35, y + .5, .19], [.35,
        y + .54, .19], .135, .135, 16)
      pipe(site, [[.35, y + .54, .19], [.35, roomHeight - .18, .19]], .075, dice.pick([DARK, COPPER, tint]))
      pipe(site, [[.64, y, 0], [.82, y, 0], [.82, -.1, 0]], .09, DARK)
      geo.push().move(.35, 1.25, .19 + .16)
      valve(site, 0, 0, 0, .1)
      geo.pop()
      gauge(site, .35, y + .8, .3)
      geo.pop()
    }
    geo.hit(0, .5, 0, width * 2, 1, 1.9)
  },
  boiler(kit, halfWide) { // a riveted drum with a round door, and the fire long out. Or nearly
    const { site, geo, dice, height: roomHeight } = kit
    const halfLong = Math.min(1.7, halfWide + .1)
    const radius = .72
    const y = 1.05
    const tint = dice.pick(PAINT)
    const SEGMENTS = geo.low ? 22 : 34
    const variant = site.lampState(.45)
    plinth(geo, halfLong + .15, .85)
    geo.set(STEEL, DARK, OLD)
    for (const x of [-halfLong * .6, halfLong * .55]) geo.slab(x - .12, .16, -.6, x + .12, y - .3, .6, .03)
    geo.set(PANEL, tint, { rust: .6, grow: .3 }).cyl([-halfLong, y, 0], [halfLong - .15, y, 0], radius, radius,
      SEGMENTS)
    geo.set(STEEL, [1.1, 1.05, 1], OLD)
    for (const x of [-halfLong, -halfLong * .35, halfLong * .3, halfLong - .2]) {
      geo.cyl([x, y, 0], [x + .06, y, 0], radius + .025, radius + .025, SEGMENTS)
    }
    geo.set(PANEL, [.16, .16, .17], WORN).cyl([halfLong - .15, y, 0], [halfLong - .06, y, 0], radius * .93, radius * .9,
      SEGMENTS)
    geo.push().move(halfLong - .06, y, 0).rotY(Math.PI / 2)
    geo.set(STEEL, [.8, .78, .75], OLD).cyl([0, -.1, 0], [0, -.1, .07], .33, .31, 26)
    geo.set(GLOW, variant ? [1, .3, .06] : [.05, .03, .02], { variant, grow: 0 }).cyl([0, -.1, .07], [0, -.1, .078],
      .11, .11, 18)
    geo.set(STEEL, [1.2, 1.1, 1], OLD).cyl([0, -.1, .066], [0, -.1, .085], .135, .125, 18, false)
    valve(site, .23, -.3, .13, .07)
    gauge(site, -.25, .4, .06)
    gauge(site, 0, .47, .06)
    gauge(site, .25, .4, .06)
    if (variant) site.lamp([0, -.1, .4], [1.6, .5, .12], variant, 5)
    site.use('look', [0, .1, .25], { what: 'boiler', label: 'A boiler' })
    geo.pop()
    pipe(site, [[-halfLong * .5, y + radius - .05, 0], [-halfLong * .5, roomHeight - .1, 0]], .16, [.5, .5, .52])
    pipe(site, [[.1, y + radius - .05, .15], [.1, y + radius + .35, .15], [halfLong * .6, y + radius + .35, .15], [
      halfLong * .6,
      roomHeight - .1,
      .15
    ]], .05, COPPER)
    geo.push().move(.1, y + radius + .2, .2)
    valve(site, 0, 0, .1, .1)
    geo.pop()
    geo.hit(-.05, 1, 0, halfLong * 2 + .1, 2, radius * 2 + .1)
  },
  transformer(kit, halfWide) { // cooling ribs, three white horns, and a rail to keep the children off
    const { site, geo, dice, height: roomHeight } = kit
    const wide = Math.min(.95, halfWide * .55)
    const tint = dice.pick(PAINT)
    const on = site.lampState(.6)
    plinth(geo, wide + .5, 1)
    geo.set(PANEL, tint, { rust: .45 }).slab(-wide, .16, -.4, wide, 1.45, .4, .03).slab(-wide - .05, 1.45, -.46,
      wide + .05, 1.52, .46, .012)
    const count = geo.low ? 9 : 14
    for (let i = 0; i < count; i++) {
      const x = -wide + .08 + i * (2 * wide - .16) / (count - 1)
      for (const side of [-1, 1]) {
        geo.slab(x - .012, .3, side > 0 ? .4 : -.6, x + .012, 1.34, side > 0 ? .6 : -.4, .004)
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * wide * .62
      const points = [[.06, 0]]
      for (let index = 0; index < 5; index++) {
        const radius = .118 - index * .009
        const height = .045 + index * .07
        points.push([.052, height], [radius * .8, height + .004], [radius, height - .012], [radius + .003,
          height - .004], [radius * .82, height + .018], [.056, height + .034], [.048, height + .046])
      }
      geo.set(CERAMIC, [.62, .3, .16], { rust: 0, grow: .2, variant: 2 }).lathe(x, 1.52, 0, [...points, [0, .42]], 18)
      geo.set(STEEL, COPPER, WORN).cyl([x, 1.92, 0], [x, 2.02, 0], .022, .022, 8).tube(
        curve([[x, 2, 0], [x + .04, 2.25, .1], [x * .4, roomHeight - .5, .05], [x * .4, roomHeight, 0]], 12),
        .018,
        6
      )
    }
    geo.push().move(0, 0, .6)
    geo.set(PANEL, [.75, .74, .66], WORN).slab(-.24, .7, 0, .24, 1.28, .09, .012)
    gauge(site, -.1, 1.12, .12)
    gauge(site, .1, 1.12, .12)
    lights(site, 0, .88, .1, 4, 2, .07, .06)
    geo.pop()
    geo.set(PANEL, YEL, { rust: .5 })
    const width = wide + .42
    const depth = .92
    for (const x of [-width, width]) {
      for (const z of [-depth, depth]) geo.cyl([x, .16, z], [x, 1.1, z], .022, .022, 8)
    }
    for (const y of [.62, 1.08]) {
      for (const side of [-1, 1]) {
        geo.cyl([-width, y, side * depth], [width, y, side * depth], .018, .018, 7)
        geo.cyl([side * width, y, -depth], [side * width, y, depth], .018, .018, 7)
      }
    }
    if (on) site.lamp([0, 1.3, .9], [.5, .7, .4], on, 3)
    geo.hit(0, .8, 0, width * 2 + .05, 1.6, depth * 2 + .05)
    site.use('look', [0, 1.1, depth], { what: 'hum', label: 'A transformer' })
    site.hold?.('volts', 0, .8, 0, wide * 2, 1.3, .8)
  },
  blower(kit, halfWide) { // a snail as tall as a man, breathing for the deck above
    const { site, geo, dice, height: roomHeight } = kit
    const tint = dice.pick(PAINT)
    const SEGMENTS = geo.low ? 24 : 40
    const width = .78
    const y = 1.05
    plinth(geo, 1.25, .85)
    geo.set(PANEL, tint, { rust: .55 }).cyl([0, y, -.32], [0, y, .32], width, width, SEGMENTS).slab(-width, y, -.32,
      -width + .62, roomHeight, .32, .02)
      .slab(-.5, .16, -.36, .5, .5, .36, .02)
    geo.set(STEEL, [1.1, 1.05, 1], OLD)
    for (const z of [-.33, .3]) geo.cyl([0, y, z], [0, y, z + .03], width + .03, width + .03, SEGMENTS)
    for (const height of [1.7, 2.5]) {
      if (height < roomHeight - .1) geo.slab(-width - .03, height, -.35, -width + .65, height + .05, .35, .006)
    }
    geo.set(PANEL, [.05, .05, .055], WORN).cyl([0, y, .33], [0, y, .336], .42, .42, 28)
    geo.set(STEEL, [1, .95, .9], OLD)
    geo.push().move(0, y, .35)
    for (let i = 0; i < 9; i++) {
      geo.push().rotZ(i * .698).slab(.07, -.05, -.004, .4, .05, .004, .002)
      geo.pop()
    }
    geo.cyl([0, 0, -.02], [0, 0, .05], .08, .06, 16)
    for (const place of [.16, .29, .42]) {
      geo.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i * .2618) * place, Math.sin(i * .2618) * place, .06]),
        .007, 5)
    }
    for (let i = 0; i < 4; i++) {
      const angle = i * .7854
      geo.cyl([-Math.cos(angle) * .43, -Math.sin(angle) * .43, .06], [Math.cos(angle) * .43, Math.sin(angle) * .43,
        .06], .006, .006, 5)
    }
    geo.pop()
    geo.set(PANEL, tint.map(v => v * .75), WORN).cyl([.5, .5, 0], [1.05, .5, 0], .2, .2, 20).slab(.55, .16, -.18, 1,
      .36, .18, .01)
    geo.set(PANEL, YEL, { rust: .5 }).slab(.36, .32, -.42, .5, .68, .42, .02)
    gauge(site, .45, 1.6, .36)
    geo.hit(-.05, 1, 0, 2.1, 2, 1)
    site.use('look', [0, y, .5], { what: 'blower', label: 'A blower' })
  }
}

export function utility(...args) {
  return made('iron', utility_, args)
}

function utility_(kit, halfWide, halfDeep) {
  const { dice } = kit
  const was = kit.geo.solid
  UTIL[dice.weighted({ pumps: 3, boiler: 2, transformer: 2, blower: 2 })](kit, halfWide, halfDeep)
  kit.geo.solid = was
}

// A double row of tape cabinets with the operator's desk at the end, and a floor plate left up beside it.
export function server(...args) {
  return made('iron', server_, args)
}

function server_(kit, halfWide) {
  const { site, geo, dice } = kit
  const count = Math.max(2, Math.floor((halfWide * 2 - .9) / .74))
  const wide = .74
  const x0 = -halfWide + .1
  const tint = dice.pick([[.8, .78, .68], [.42, .5, .5], [.75, .74, .72]])
  const hue = dice.pick([[.2, .36, .5], [.6, .22, .1], [.25, .42, .32]])
  const was = geo.solid
  let turned = 0
  geo.solid = false
  for (const side of [1, -1]) {
    for (let i = 0; i < count; i++) {
      const x = x0 + (i + .5) * wide
      geo.push().move(side * x + (side < 0 ? (x0 + x0 + count * wide) : 0), 0, 0)
      if (side < 0) geo.rotY(Math.PI)
      geo.set(PANEL, tint, { rust: .25, grow: .3 }).slab(-wide / 2 + .006, 0, .01, wide / 2 - .006, 1.95, .52, .014)
      geo.set(PANEL, hue, WORN).slab(-wide / 2 + .006, 1.78, .515, wide / 2 - .006, 1.93, .535, .006)
      geo.set(PANEL, [.1, .1, .11], WORN).slab(-wide / 2 + .05, .92, .515, wide / 2 - .05, 1.72, .53, .006)
      const live = site.lampState(.6)
      const tape = dice.chance(.45)
      const spin = tape && live && turned < 2
      if (spin) turned++
      geo.push().move(0, .33, .524).basis([.6, 0, 0], [0, .6, 0], [0, 0, .6])
      front(site, i, side, 9, { live, tape, body: tint, spin })
      geo.pop()
      geo.set(PANEL, tint.map(v => v * .8), WORN).slab(-wide / 2 + .05, .12, .515, wide / 2 - .05, .84, .53, .006)
      if (i % 2) {
        for (let j = 0; j < 6; j++) {
          geo.set(PANEL, tint.map(v => v * .35), WORN).slab(-.22, .2 + j * .05, .529, .22, .222 + j * .05, .533, .001)
        }
      }
      if (dice.chance(.1)) {
        geo.set(PAPER, [1, .97, .85], { rust: 0, variant: 99 }).slab(-.2, .6, .53, .02, .78, .534, 0)
      }
      geo.pop()
    }
  }
  geo.solid = was
  const middle = x0 + count * wide / 2
  geo.hit(middle, .98, 0, count * wide, 1.96, 1.06)
  const width = x0 + count * wide
  geo.push().move(width + .55, 0, 0).rotY(Math.PI / 2)
  geo.set(CERAMIC, [.62, .6, .54], { rust: .2, grow: .1, variant: 4 }).slab(-.75, .705, -.3, .75, .74, .32, .01)
  geo.set(CERAMIC, tint.map(v => v * .7), { rust: .3, grow: .12, variant: 4 }).slab(-.74, .02, -.28, -.71, .705, .28,
    .004).slab(
      -.71,
      .25,
      -.27,
      .3,
      .705,
      -.255,
      .002
    ).slab(.3, .06, -.28, .72, .705, .27, .006)
  geo.set(CERAMIC, [.08, .08, .08], { rust: 0, grow: 0, variant: 2 }).slab(.33, 0, -.25, .69, .06, .24, 0).slab(-.74, 0,
    -.28, -.71, .02, .28, 0)
  for (let i = 0; i < 3; i++) {
    const y = .08 + i * .205
    geo.set(CERAMIC, tint.map(v => v * .85), { rust: .3, grow: .1, variant: 4 }).slab(.315, y, .27, .705, y + .195,
      .288, .005)
    geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 }).slab(.44, y + .13, .288, .58, y + .142, .305, .003)
  }
  PROPS.chair(site, -.24 + dice.between(-.08, .08), .78)
  const on = site.lampState(.7)
  const sys = sysOf(site.type, site.seed, 80)
  const sid = numberOf('works computer', site.seed) % 1e6
  screen(site, -.3, 1.02, .02, .42, .32, on, -.08, picture(sys), 1, caseOf(sys.system, sid))
  keys(site, -.3, .745, .17, .42, .15, 4)
  geo.set(PAPER, [.9, 1, .88], { rust: 0, grow: 0, variant: 99 })
  for (let i = 0; i < 5; i++) {
    geo.push().move(.32 + dice.between(-.01, .01), .748 + i * .003, .05).rotY(dice.between(-.04, .04)).box(0, 0, 0, .34,
      .003, .26, 0).pop()
  }
  geo.hit(0, .5, 0, 1.5, 1, .62)
  site.surf([.55, .76, -.1])
  site.use('terminal', [-.3, 1.0, .2], { sid, system: sys.system, hue: sys.hue, dark: on ? 0 : 1, pic: picture(sys) })
  geo.pop()
}

const OLIVE = [.3, .36, .2]
const BRASS = [2.1, 1.45, .55]
const clean = { rust: 0, grow: 0 }

// The armourer's bench: a gun taken apart in the order it goes back together, boxes counted into rows, and the book
// everybody signed.
export function armory(kit, halfWide) {
  const { site, geo, dice } = kit
  const wide = Math.min(halfWide, 1.35)
  const HALF_HIGH = .905
  const SEGMENTS = geo.low ? 12 : 20
  geo.set(MATERIAL.TIMBER, [1.1, .85, .6], { rust: .1, grow: .2 }).slab(-wide, .84, -.5, wide, .9, .5, .012)
  geo.set(PANEL, OLIVE, WORN).slab(-wide + .08, .06, -.42, wide - .08, .84, .36, .012)
  geo.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: .1, variant: 2 }).slab(-wide + .12, 0, -.38, wide - .12, .06, .32,
    0)
  geo.set(PANEL, OLIVE.map(v => v * 1.2), WORN)
  for (const y of [.06, .76]) geo.slab(-wide + .08, y, -.436, wide - .08, y + .08, -.42, .004)
  for (let i = 0; i < 4; i++) {
    const x = -wide + .08 + i * (wide * 2 - .24) / 3
    geo.slab(x, .14, -.436, x + .08, .76, -.42, .004)
  }
  for (let i = 0; i < 4; i++) {
    const width = (wide * 2 - .2) / 4
    const x = -wide + .1 + i * width
    for (const y of [.1, .46]) {
      geo.set(PANEL, OLIVE.map(v => v * 1.25), WORN).slab(x + .012, y, .355, x + width - .012, y + .33, .378, .008)
      geo.set(STEEL, [1.2, 1.1, .9], WORN).slab(x + width / 2 - .06, y + .2, .376, x + width / 2 + .06, y + .222, .4,
        .006)
    }
  }
  geo.hit(0, .45, 0, wide * 2, .9, 1)
  const was = geo.solid
  geo.solid = false
  geo.push().move(-wide * .42, HALF_HIGH, .06).rotY(dice.between(-.06, .06))
  geo.set(RUBBER, [1.1, 1.9, 1.3], clean).slab(-.42, 0, -.27, .42, .006, .27, .002)
  const GUN = [.5, .5, .54]
  const curveAt = () => dice.between(-.05, .05)
  // the slide
  geo.push().move(-.2, .006, -.16).rotY(curveAt())
  geo.set(STEEL, GUN, { rust: .1, grow: 0 }).slab(-.1, 0, -.014, .1, .028, .014, .004)
  for (let i = 0; i < 6; i++) {
    geo.set(STEEL, [.2, .2, .2], clean).slab(-.092 + i * .007, .004, -.0148, -.089 + i * .007, .026, .0148, 0)
  }
  geo.set(STEEL, [.1, .1, .1], clean).slab(.0, .0275, -.008, .05, .0286, .008, 0)
  geo.pop()
  // the barrel
  geo.push().move(-.2, .015, -.08).rotY(curveAt())
  geo.set(STEEL, [1, 1, 1.05], { rust: .1, grow: 0 }).cyl([-.055, 0, 0], [.055, 0, 0], .0075, .0075, SEGMENTS).slab(
    -.06,
    -.009,
    -.01,
    -.03,
    .011,
    .01,
    .002
  )
  geo.pop()
  // its spring
  geo.push().move(-.2, .013, -.02).rotY(curveAt())
  geo.set(STEEL, [1.6, 1.6, 1.6], clean).tube(
    Array.from({ length: geo.low ? 60 : 110 },
      (_, i,
        count = geo.low ? 60 : 110) => [-.05 + i / count * .11, Math.cos(i / count * 82) * .0055,
        Math.sin(i / count * 82) * .0055]),
    .001,
    4
  ).cyl([-.058, 0, 0], [-.05, 0, 0], .0075, .0075, 10)
  geo.pop()
  // the frame, lying on its side
  geo.push().move(-.17, .012, .13).rotY(curveAt()).rotX(Math.PI / 2)
  geo.set(PANEL, [.16, .16, .17], { rust: .1, grow: 0 }).slab(-.09, -.012, -.012, .085, .012, .012, .004)
  geo.push().move(-.07, .0, 0).rotZ(.28).slab(-.022, -.012, -.013, .024, .1, .013, .006).pop()
  geo.tube([[-.03, .01, 0], [-.02, .036, 0], [.012, .036, 0], [.018, .01, 0]], .003, 5)
  geo.pop()
  // nine places, eight rounds
  geo.push().move(.02, .006, .1).rotY(.12 + curveAt())
  geo.set(STEEL, GUN, { rust: .15, grow: 0 }).slab(-.011, 0, -.055, .011, .02, .055, .003).slab(-.014, 0, .055, .014,
    .022, .062, .002)
  geo.pop()
  const brass = (x, z) => {
    geo.set(STEEL, BRASS, clean).cyl([x, .006, z], [x, .025, z], .0049, .0049, 10)
    geo.set(STEEL, COPPER, clean).cyl([x, .025, z], [x, .035, z], .0045, .0018, 10)
  }
  for (let i = 0; i < 9; i++) {
    if (i !== 6) brass(.09 + (i % 9) * .018, .19)
  }
  geo.set(PAPER, [1, .96, .84], { ...clean, variant: 99 }).push().move(.17, .007, -.1).rotY(.3).slab(-.07, 0, -.055,
    .07, .002, .055, 0).pop()
  geo.set(STEEL, [1.2, 1.2, 1.2], clean).cyl([.05, .011, 0], [.33, .011, .03], .0025, .0025, 6)
  geo.set(PANEL, [.5, .16, .08], clean).cyl([.33, .011, .03], [.4, .011, .037], .008, .009, 10)
  geo.set(STEEL, [1.4, .5, .2], WORN).lathe(.34, .006, -.16, [[0, 0], [.036, 0], [.036, .055], [.012, .085], [.004,
    .15], [
    0,
    .15
  ]], SEGMENTS)
  geo.pop()
  let x = wide * .3
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4 - i % 2 * (1 + dice.whole(0, 1)); j++) {
      geo.push().move(x + i * .2, HALF_HIGH + j * .093, -.3).rotY(dice.between(-.04, .04))
      geo.set(PANEL, OLIVE.map(v => v * 1.1), WORN).slab(-.085, 0, -.06, .085, .09, .06, .006)
      geo.set(PANEL, YEL, { rust: .2, grow: 0 }).slab(-.0855, .03, -.0605, .0855, .042, .0605, 0)
      geo.pop()
    }
  }
  geo.push().move(wide * .68, HALF_HIGH, .17).rotY(-.12)
  geo.set(PANEL, [.28, .09, .07], clean).slab(-.23, 0, -.155, .23, .008, .155, .003)
  for (const side of [-1, 1]) {
    geo.push().rotZ(side * .05)
    geo.set(PAPER, [1, .97, .86], { ...clean, variant: 99 }).slab(side > 0 ? .002 : -.22, .008, -.147,
      side > 0 ? .22 : -.002, .02, .147, .002)
    for (let i = 0; i < 9; i++) {
      if (side > 0 && i > 5) break
      const z = -.115 + i * .029
      geo.set(PANEL, [.08, .1, .3], clean).slab(side > 0 ? .02 : -.2, .0202, z,
        (side > 0 ? .02 : -.2) + .06 + dice.between(0, .035), .0206, z + .004, 0).slab(side > 0 ? .13 : -.08, .0202, z,
          (side > 0 ? .13 : -.08) + dice.between(.03, .06), .0206, z + .004, 0)
    }
    geo.pop()
  }
  geo.set(STEEL, [.2, .25, .5], clean).cyl([.06, .027, .06], [.17, .027, .1], .005, .005, 8)
  site.use('look', [0, .05, 0], { what: 'signout', label: 'The sign-out book' })
  geo.pop()
  geo.solid = was
  geo.push().move(wide + .55, 0, -.1)
  geo.set(PANEL, [.5, .14, .08], OLD).cyl([0, 0, 0], [0, .78, 0], .27, .27, SEGMENTS + 8)
  geo.set(STEEL, DARK, OLD)
  for (const y of [.02, .26, .52, .76]) {
    geo.cyl([0, y, 0], [0, y + .02, 0], .282, .282, SEGMENTS + 8)
  }
  geo.set(MATERIAL.FABRIC, [.75, .62, .4], { rust: 0, grow: .3 }).cyl([0, .77, 0], [0, .785, 0], .255, .24, SEGMENTS)
  geo.set(STEEL, [.8, .8, .82], OLD).cyl([0, .7, -.02], [0, 1.02, .16], .075, .075, SEGMENTS)
  geo.set(RUBBER, [.3, .3, .3], clean).cyl([0, 1.0, .149], [0, 1.026, .1636], .066, .066, SEGMENTS)
  text(geo, 'UNLOAD', 0, .42, .2725, .055, [.62, .6, .5], { ink: 1, width: .3 })
  geo.hit(0, .4, 0, .56, .8, .56)
  geo.pop()
  kit.pendant(kit, -wide * .3, 0, 2.05, [1, .8, .52], 2.2)
  site.surf([wide * .22, HALF_HIGH + .005, .26])
  site.surf([wide * .22, HALF_HIGH + .005, .05])
}

// What goes around a turbine: a kerb and a line, and the telegraph the bridge gave its orders by.
export function engineroom(kit, halfLong, radius, withTelegraph) {
  const { site, geo } = kit
  const depth = radius * .8 + .2
  plinth(geo, halfLong / 2 + .1, depth, .07)
  if (!withTelegraph) return
  const SEGMENTS = geo.low ? 20 : 32
  const y = 1.16
  const on = site.lampState(.6)
  const names = ['FULL', 'HALF', 'SLOW', 'STOP', 'SLOW', 'HALF', 'FULL']
  geo.push().move(halfLong / 2 + 1.05, 0, 0).rotY(Math.PI / 2)
  geo.set(STEEL, BRASS, { rust: .25, grow: .3 }).lathe(0, 0, 0, [[0, 0], [.2, 0], [.2, .03], [.13, .07], [.06, .14], [
    .05,
    .5
  ], [.058, .52], [.05, .54], [.05, .86], [.09, .93], [0, .93]], SEGMENTS)
  geo.cyl([0, y, -.1], [0, y, .1], .25, .25, SEGMENTS)
  for (const place of [.1, -.112]) geo.cyl([0, y, place], [0, y, place + .012], .262, .262, SEGMENTS)
  geo.set(CERAMIC, [.62, .59, .48], { ...clean, variant: 2 }).cyl([0, y, .112], [0, y, .114], .225, .225, SEGMENTS)
  const was = geo.solid
  geo.solid = false
  for (let i = 0; i < 7; i++) {
    const angle = (i - 3) * .62
    const middle = angle + .31
    geo.push().move(0, y, .1145).rotZ(-angle)
    text(geo, names[i], 0, .165, .0006, .034, [.62, .59, .48], { ink: 1, width: .11 })
    geo.pop()
    if (i < 6) {
      geo.push().move(0, y, .1145).rotZ(-middle)
      geo.set(PANEL, [.1, .1, .1], clean).slab(-.002, .07, 0, .002, .222, .001, 0)
      geo.pop()
    }
  }
  geo.set(PANEL, [.1, .1, .1], clean)
  for (const [str, width] of [['ASTERN', -1], ['AHEAD', 1]]) {
    text(geo, str, width * .075, y - .115, .1152, .026, [.62, .59, .48], { ink: 1, width: .13 })
  }
  const at = 2 * .62 + .62
  geo.push().move(0, y, .118).rotZ(-at)
  geo.set(PANEL, [.75, .1, .06], clean).slab(-.007, -.05, 0, .007, .2, .004, .002)
  geo.pop()
  geo.set(STEEL, BRASS, WORN).cyl([0, y, .114], [0, y, .135], .022, .018, 14)
  geo.push().move(0, y, 0).rotZ(-at)
  for (const index of [-.135, .135]) geo.cyl([0, 0, index], [0, .3, index], .011, .009, 8)
  geo.set(MATERIAL.TIMBER, [.9, .45, .25], clean).cyl([0, .3, -.15], [0, .3, .15], .017, .017, 12)
  geo.pop()
  geo.solid = was
  if (on) site.lamp([0, y + .55, .7], [.22, .16, .09], on, 3)
  geo.hit(0, .6, 0, .5, 1.2, .4)
  site.use('look', [0, y, .15], { what: 'telegraph', label: 'The telegraph', facing: [0, 0, -1] })
  geo.pop()
}
