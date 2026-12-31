// Small things that lie about on a surface, and crates of every kind.
import { carton } from './carton.js'
import { MATERIAL, plank } from './geo.js'
import { DARK, BONE, RED, YEL, TEAL, OLIVE } from './palette.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, CERAMIC, GLOW, PAPER } = MATERIAL

export function clutter(site, x, y, z, wide, deep, count) { // small things on a surface
  const { geo, dice } = site
  geo.solid = false
  for (let i = 0; i < count; i++) {
    // each has a part of the surface to itself, so that no two stand in one another
    const place = [dice.between(-wide, wide) / 2, dice.between(-deep, deep) / 2]
    const long = wide >= deep ? 0 : 1
    const span = [wide, deep][long]
    place[long] = span * ((i + .5) / count - .5) + place[long] / count * .6
    geo.push().move(x + place[0], y, z + place[1]).rotY(dice.between(0, 6))
    const kind = dice.whole(0, 6)
    if (kind === 0) {
      geo.set(CERAMIC, dice.pick([BONE, TEAL, [.6, .2, .15]]), { grow: .4 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [
        .038,
        .012
      ], [.04, .09], [.037, .092], [.034, .014], [0, .012]], 12)
    }
    if (kind === 1) {
      geo.set(PAPER, [1, .95, .8], { variant: dice.whole(0, 2), grow: .4 }).box(0, .003 + i * .001, 0, .21, .004, .29,
        .001)
    }
    if (kind === 2) geo.set(RUBBER, [2, 2, 2]).cyl([0, .03, -.06], [0, .03, .06], .03, .03, 10)
    if (kind === 3) {
      geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .7 }).lathe(0, 0, 0, [[0, 0], [.033, 0], [.035, .004], [.033, .1], [.035,
        .106], [0, .104]], 12)
    }
    if (kind === 4) geo.set(PANEL, dice.pick([YEL, RED, DARK])).box(0, .04, 0, .2, .08, .12)
    if (kind === 5) {
      geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .6 }).box(0, .012, 0, .02, .02, .22, .004)
    }
    if (kind === 6) {
      geo.set(GLOW, [.05, .12, .1], { rust: 0 }).lathe(0, 0, 0, [[0, 0], [.03, 0], [.034, .02], [.034, .12], [.012,
        .16], [.012, .2], [0, .2]], 12)
    }
    geo.pop()
  }
  geo.solid = true
}

// small ones for shelves: a carton or a tin. Big ones: a steel locker, a slatted wooden crate, or a ribbed case
export function crate(site, x, y, z, wide, rise, deep, only) {
  let kindOf = ''
  const { geo, dice } = site
  const was = geo.solid
  geo.solid = false
  geo.push().move(x, y, z)
  const width = wide / 2
  const depth = deep / 2
  const board = (x0, back, out, width, height, depth, bevel) => geo.slab(x0, back, out, width, height, depth, bevel)
  if (wide <= .4 || rise < .34) {
    if (dice.chance(.6)) {
      carton(geo, dice, wide, rise, deep)
    } else {
      const paint = dice.pick([OLIVE, [.75, .7, .6], YEL, site.tint2, [.4, .5, .56], [.62, .2, .14]])
      geo.set(PANEL, paint, { rust: .6 })
      board(-width * .94, 0, -depth * .92, width * .94, rise * .7, depth * .92, .012)
      board(-width * .97, rise * .7, -depth * .95, width * .97, rise * .95, depth * .95, .014)
      geo.set(STEEL, [1.2, 1.15, 1], { rust: .4 })
      board(-.03, rise * .58, depth * .93, .03, rise * .78, depth * .99, .003)
    }
  } else {
    const thisKindOf = kindOf = only || dice.weighted({ locker: 4, wood: 4, ribbed: 3 })
    const code = dice.pick(['EREB', 'STORE', 'DECK', 'SPARE', 'KEEP', 'HOLD']) + ' ' + dice.whole(10, 99)
    const tall = Math.min(.1, rise * .16)
    if (thisKindOf === 'locker') {
      const paint = dice.pick([OLIVE, OLIVE, [.42, .5, .54], YEL, site.tint2, [.68, .64, .55]])
      const length = rise * .76
      geo.set(PANEL, paint, { rust: .6 })
      board(-width * .95, .03, -depth * .95, width * .95, length - .008, depth * .95, .02)
      board(-width * .97, length, -depth * .97, width * .97, rise - .012, depth * .97, .025)
      geo.set(STEEL, DARK, { rust: .7 })
      for (const leftRight of [-1, 1]) {
        for (const side of [-1, 1]) {
          for (const height of [0, rise - .07]) {
            geo.box(leftRight * width * .95, height + .035, side * depth * .95, .07, .07, .07, .012)
          }
        }
        board(leftRight * width * .55 - .03, length - .07, depth * .95, leftRight * width * .55 + .03, length + .05,
          depth * .95 + .022, .004)
        board(leftRight * width * .97 - .012, rise * .4, -.09, leftRight * width * .97 + .012, rise * .43, .09, .004)
        geo.cyl([leftRight * (width + .025), rise * .36, -.07], [leftRight * (width + .025), rise * .36, .07], .01, .01,
          6)
      }
      text(geo, code, 0, rise * .38, depth * .95 + .003, tall, paint.map(v => v * .8))
    } else if (thisKindOf === 'wood') {
      const parts = [1.35, 1.05, .72].map(v => v * dice.between(.75, 1.05))
      const count = Math.max(3, Math.round(rise / .13))
      const height = rise / count
      geo.set(MATERIAL.TIMBER, parts.map(v => v * .35), { rust: 0 })
      board(-width * .9, .02, -depth * .9, width * .9, rise * .97, depth * .9, .002)
      for (let i = 0; i < count; i++) {
        geo.set(MATERIAL.TIMBER, plank(dice, parts, .85, 1.1), { rust: 0 })
        board(-width * .97, i * height + .005, depth * .9, width * .97, (i + 1) * height - .007, depth * .95, .003)
        board(-width * .97, i * height + .005, -depth * .95, width * .97, (i + 1) * height - .007, -depth * .9, .003)
        for (const side of [-1, 1]) {
          board(side * width * .94 - .01, i * height + .005, -depth * .93, side * width * .94 + .01,
            (i + 1) * height - .007, depth * .93, .003)
        }
      }
      for (let i = 0; i < 4; i++) {
        geo.set(MATERIAL.TIMBER, plank(dice, parts, .85, 1.1), { rust: 0 })
        board(-width * .97, rise - .022, -depth * .95 + i * depth * .475 + .005, width * .97, rise,
          -depth * .95 + (i + 1) * depth * .475 - .005, .003)
      }
      geo.set(MATERIAL.TIMBER, parts.map(v => v * .8), { rust: 0 })
      for (const leftRight of [-1, 1]) {
        for (const side of [-1, 1]) {
          board(leftRight * width * .86 - .04, 0, side * depth * .97 - .014, leftRight * width * .86 + .04, rise,
            side * depth * .97 + .014, .004)
        }
      }
      const distance = Math.hypot(width * 1.6, rise * .86)
      geo.push().move(0, rise / 2, depth * .97).rotZ(Math.atan2(rise * .8, width * 1.55) * (dice.chance(.5) ? 1 : -1))
      geo.box(0, 0, 0, distance * .93, .07, .022, .004)
      geo.pop()
    } else {
      const tint = dice.pick([[.2, .22, .24], [.75, .28, .12], [.24, .36, .5], [.8, .62, .2], [.7, .7, .66]])
      const count = Math.max(3, Math.round(wide / .16))
      geo.set(PANEL, tint.map(v => v * .85), { rust: .15 })
      board(-width * .92, 0, -depth * .92, width * .92, rise * .82, depth * .92, .03)
      for (let i = 0; i < count; i++) {
        const x = -width * .8 + (i + .5) * width * 1.6 / count
        for (const side of [-1, 1]) {
          board(x - .022, .04, side * depth * .92 - .02, x + .022, rise * .8, side * depth * .92 + .02, .008)
        }
      }
      geo.set(PANEL, tint, { rust: .15 })
      board(-width * .98, rise * .82, -depth * .98, width * .98, rise * .97, depth * .98, .025)
      board(-width * .8, rise * .965, -depth * .8, width * .8, rise, depth * .8, .01)
      geo.set(PAPER, [1, .92, .74], { variant: dice.whole(0, 2) })
      const u = dice.between(-width * .6, width * .2)
      board(u, rise * .35, depth * .92 + .02, u + .15, rise * .35 + .11, depth * .92 + .024, .001)
    }
  }
  geo.pop()
  geo.solid = was
  return kindOf
}
