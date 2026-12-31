// The table in the middle of the clock room, where somebody came to set and mend them: a movement in pieces on green
// baize, every part in its own dish, and a chair pushed back.
// `clocktable` stands anywhere on y = 0, its long side along x, worked at from +z. Own dice (stream 365). Fitting the
// wheels is in src/game/deeds.js.
import { MATERIAL } from './geo.js'
import { chair } from './household.js'
import { leg } from './turner.js'
import { openbook, banker } from './reading.js'
import { dial } from './clocks.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { TIMBER, FABRIC, STEEL, CERAMIC, GLOW } = MATERIAL
const CLEAN = { rust: 0, grow: .04 }
const WORN = { rust: .08, grow: .02 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const SHINE = [CERAMIC, [.8, .5, .14], SMOOTH]
const GREY = [CERAMIC, [.55, .56, .6], SMOOTH]
const BLUED = [.12, .2, .55]
const OAK = [.5, .3, .17]

// lies flat: a rim with teeth, five spokes and a hub, all of it seen from above
function cog(geo, x, y, z, radius, teeth, thick = .003) {
  const at = (angle, distance, up) => [x + Math.cos(angle) * distance, y + up, z + Math.sin(angle) * distance]
  const flat = (turn0, turn1, inner, outer) =>
    geo.quad(at(turn1, inner, thick), at(turn0, inner, thick), at(turn0, outer, thick), at(turn1, outer, thick), [0, 1,
      0])
  const count = 20
  for (let i = 0; i < count; i++) {
    const turn = i / count * TAU
    const angle = (i + 1) / count * TAU
    flat(turn, angle, radius * .7, radius * .9)
    geo.quad(at(turn, radius * .9, 0), at(turn, radius * .9, thick), at(angle, radius * .9, thick),
      at(angle, radius * .9, 0), null)
  }
  for (let i = 0; i < teeth; i++) {
    const x = i / teeth * TAU
    const width = TAU / teeth * .27
    flat(x - width, x + width, radius * .9, radius)
  }
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * TAU
    geo.quad(at(angle + .5, radius * .14, thick), at(angle - .5, radius * .14, thick),
      at(angle - .07, radius * .72, thick), at(angle + .07, radius * .72, thick), [0, 1, 0])
  }
  geo.cyl([x, y, z], [x, y + thick * 2.6, z], radius * .17, radius * .15, 10)
}

export function clocktable(site, x, z, turn, hour, minute) {
  const { geo } = site
  const dice = diceFor('clockmaker', site.seed)
  const wide = .62
  const deep = .34
  const height = .745
  geo.own(dice)
  geo.push().move(x, 0, z).rotY(turn)
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.push().move(leftRight * (wide - .06), .74, side * (deep - .06)).rotZ(-Math.PI / 2)
      geo.set(TIMBER, OAK, CLEAN)
      leg(geo)
      geo.pop()
    }
  }
  geo.set(TIMBER, OAK.map(v => v * .85), CLEAN).slab(-wide + .07, .63, -deep + .045, wide - .07, .72, -deep + .065,
    .003).slab(-wide + .07, .63, deep - .065, wide - .07, .72, deep - .045, .003)
  for (const side of [-1, 1]) {
    geo.slab(side * (wide - .055) - .01, .63, -deep + .07, side * (wide - .055) + .01, .72, deep - .07, .003)
  }
  // a low edge, so that nothing rolls off
  geo.set(TIMBER, OAK, CLEAN).slab(-wide, .72, -deep, wide, height, deep, .007)
  for (const [x0, y0, x1, y1] of [[-wide, -deep, wide, -deep + .012], [-wide, -deep, -wide + .012, .1], [
    wide - .012,
    -deep,
    wide,
    .1
  ]]) {
    geo.slab(x0, height, y0, x1, height + .028, y1, .003)
  }
  geo.set(FABRIC, [.12, .34, .2], CLEAN).slab(-.33, height, -.2, .3, height + .003, .27, .001)
  const y = height + .003
  // the movement: the lower plate with its pillars, three wheels in place, the upper plate laid beside it
  const width = -.1
  const depth = .02
  geo.set(...SHINE).slab(width - .075, y, depth - .095, width + .075, y + .004, depth + .095, .001)
  for (const leftRight of [-1, 1]) {
    for (const side of [-1, 1]) {
      geo.cyl([width + leftRight * .062, y, depth + side * .082], [width + leftRight * .062, y + .04,
        depth + side * .082], .005, .004, 8)
    }
  }
  cog(geo, width - .012, y + .008, depth + .038, .04, 26)
  cog(geo, width + .03, y + .015, depth - .012, .03, 20)
  geo.set(...GREY)
  cog(geo, width - .018, y + .012, depth - .05, .026, 16)
  geo.set(...GREY).cyl([width + .035, y + .004, depth + .06], [width + .035, y + .03, depth + .06], .024, .024, 16)
  geo.push().move(.14, y, .03).rotY(dice.between(-.4, .4))
  geo.set(...SHINE).slab(-.075, 0, -.095, .075, .004, .095, .001)
  geo.set(CERAMIC, [.03, .03, .03], SMOOTH)
  for (const [step, index, radius0] of [[-.012, .038, .006], [.03, -.012, .005], [-.018, -.05, .005], [.035, .06, .007],
    [.062, .082, .004], [-.062, .082, .004], [.062, -.082, .004], [-.062, -.082, .004]])
  {
    geo.cyl([step, .004, index], [step, .0046, index], radius0, radius0, 8)
  }
  geo.pop()
  const on = site.lampState(.8)
  geo.push().move(.17, height, -.245)
  banker(geo, on)
  geo.pop()
  // four dishes with what is still to go in
  for (let i = 0; i < 4; i++) {
    const farX = -.255 + i * .082 + dice.between(-.006, .006)
    const farZ = -.255
    geo.set(CERAMIC, [1.05, 1.03, .95], SMOOTH).lathe(farX, height, farZ, [[.022, 0], [.034, .013], [.032, .014], [.021,
      .004], [0, .004]], 16)
    if (i < 2) {
      geo.set(...(i ? GREY : SHINE))
      cog(geo, farX, height + .005, farZ, .017 - i * .003, 12, .002)
    } else {
      geo.set(...(i > 2 ? [CERAMIC, BLUED, SMOOTH] : SHINE))
      for (let index = 0; index < 7; index++) {
        const x = dice.between(0, TAU)
        const distance = dice.between(0, .014)
        geo.cyl([farX + Math.cos(x) * distance, height + .005, farZ + Math.sin(x) * distance], [
          farX + Math.cos(x) * distance,
          height + .009,
          farZ + Math.sin(x) * distance
        ], .0028, .0028, 6)
      }
    }
  }
  // screwdrivers in a row, tweezers, a loupe, a bottle of oil with its pin
  for (let i = 0; i < 5; i++) {
    const farX = .335 + i * .024
    const list = .05 + i * .012
    const angle = dice.between(-.08, .08)
    geo.push().move(farX, height + .006, .1).rotY(angle)
    geo.set(...SHINE).cyl([0, 0, .0], [0, 0, .055], .0052, .0052, 8).cyl([0, 0, .055], [0, 0, .062], .0065, .0065, 8)
    geo.set(STEEL, [1.2, 1.2, 1.25], WORN).cyl([0, 0, 0], [0, 0, -list], .0024, .0018, 6)
    geo.pop()
  }
  geo.set(STEEL, [1.3, 1.3, 1.35], WORN)
  for (const side of [-1, 1]) {
    geo.quad([.055 + side * .001, y + .003, .215], [.055 + side * .006, y + .003, .215], [.17 + side * .004, y + .003,
      .235], [.17, y + .003, .235], [0, 1, 0]).quad([.17, y + .003, .235], [.17 + side * .004, y + .003, .235], [
        .055 + side * .006,
        y + .003,
        .215
      ], [.055 + side * .001, y + .003, .215], [0, 1, 0])
  }
  geo.set(CERAMIC, [.03, .03, .032], SMOOTH).lathe(-.24, y, .19, [[.021, 0], [.017, .02], [.013, .034], [.01, .034], [
    .014,
    .018
  ], [.017, .002]], 16)
  geo.set(GLOW, [.03, .04, .045], { rust: 0, grow: 0 }).cyl([-.24, y + .012, .19], [-.24, y + .013, .19], .014, .014,
    14)
  geo.set(CERAMIC, [.34, .2, .06], SMOOTH).lathe(-.52, height, .16, [[.017, 0], [.018, .03], [.008, .04], [.007, .05], [
    0,
    .05
  ]], 14)
  geo.set(CERAMIC, [.03, .03, .03], SMOOTH).cyl([-.52, height + .05, .16], [-.52, height + .062, .16], .009, .008, 10)
  // the face and the hands, waiting, and the book where they are all written down
  geo.push().move(-.45, height + .006, -.12).rotX(-Math.PI / 2).rotZ(dice.between(-.5, .5))
  dial(geo, dice, 0, 0, 0, .1, hour, minute)
  geo.pop()
  geo.push().move(.445, height + .002, -.19).rotY(-.1)
  openbook(geo, dice)
  geo.pop()
  geo.pop()
  geo.back()
  geo.push().move(x, 0, z).rotY(turn)
  geo.hit(0, .38, 0, wide * 2, .76, deep * 2)
  site.use('look', [0, .8, .1], { what: 'clocktable', label: 'A clock in pieces' })
  site.surf([.3, height, .27])
  if (on) site.lamp([.17, 1.32, -.1], [.62, .42, .2], on, 4.5)
  geo.push().move(.08, 0, .62).rotY(Math.PI + .35)
  {
    const kept = [geo.solid, geo.dice]
    geo.solid = false
    geo.dice = dice
    chair(geo, dice, OAK.map(v => v * .9))
    ;[geo.solid, geo.dice] = kept
  }
  geo.hit(0, .3, 0, .38, .6, .38)
  geo.pop()
  geo.pop()
}
