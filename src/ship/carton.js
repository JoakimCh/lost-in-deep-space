// A cardboard box: shut and taped, or opened, with the flaps standing and what is left inside. Origin at the middle of
// its foot.
import { made } from './made.js'
import { MATERIAL } from './geo.js'
import { text } from './signs.js'

const { PAPER, CERAMIC, FABRIC } = MATERIAL
const PAINTED = { rust: 0, grow: .12, variant: 4 }
const KRAFT = [[.42, .28, .16], [.36, .24, .135], [.47, .33, .2], [.5, .46, .39]]
const SAY = ['SOCKS', 'LAMPS', 'SOAP', 'FUSES', 'SEED', 'WICK', 'CUPS', 'GLOVES', 'STRING', 'RAGS', 'FORMS', 'BULBS',
  'SPARES', 'TEA', 'KEEP DRY', 'DECK 12', 'MISC']
export function carton(...args) {
  return made('card', carton_, args)
}

// say: what is written on it, and then it is shut. surelyOpen: surely open
function carton_(geo, dice, wide, high, deep, say = '', surelyOpen = false) {
  const fullWidth = wide / 2 * .96
  const fullDepth = deep / 2 * .94
  const fullHeight = high * .96
  const kraft = dice.pick(KRAFT).map(v => v * dice.between(.85, 1.12))
  const open = (dice.chance(.2) || surelyOpen) && fullHeight < .36 && !say
  const inside = kraft.map(v => v * .8)
  const dark = kraft.map(v => v * .3)
  geo.set(CERAMIC, kraft, PAINTED)
  if (!open) {
    // where the flaps meet
    geo.slab(-fullWidth, 0, -fullDepth, fullWidth, fullHeight, fullDepth, .003)
    geo.set(CERAMIC, dark, PAINTED).quad([-fullWidth * .985, fullHeight + .0006, .0011], [fullWidth * .985,
      fullHeight + .0006, .0011], [fullWidth * .985, fullHeight + .0006, -.0011], [-fullWidth * .985,
      fullHeight + .0006, -.0011], [0, 1, 0])
    // tape over it and down both ends
    const y = fullHeight - Math.min(.07, fullHeight * .35)
    const halfTape = .024
    const tint = dice.pick([[.42, .27, .11], [.52, .44, .3], [.3, .2, .12]])
    geo.set(CERAMIC, tint, { rust: 0, grow: .05, variant: 2 }).quad([-fullWidth, fullHeight + .0012, halfTape], [
      fullWidth,
      fullHeight + .0012,
      halfTape
    ], [fullWidth, fullHeight + .0012, -halfTape], [
      -fullWidth,
      fullHeight + .0012,
      -halfTape
    ], [0, 1, 0])
    for (const side of [-1, 1]) {
      geo.quad([side * (fullWidth + .0008), y, side * halfTape], [side * (fullWidth + .0008), y, -side * halfTape], [
        side * (fullWidth + .0008),
        fullHeight,
        -side * halfTape
      ], [side * (fullWidth + .0008), fullHeight, side * halfTape], [side, 0, 0])
    }
  } else {
    const depth = .004
    const wall = (x0, z0, x1, z1) => geo.slab(x0, 0, z0, x1, fullHeight, z1, 0)
    wall(-fullWidth, fullDepth - depth, fullWidth, fullDepth)
    wall(-fullWidth, -fullDepth, fullWidth, -fullDepth + depth)
    wall(-fullWidth, -fullDepth, -fullWidth + depth, fullDepth)
    wall(fullWidth - depth, -fullDepth, fullWidth, fullDepth)
    geo.set(CERAMIC, inside, PAINTED).slab(-fullWidth, 0, -fullDepth, fullWidth, .006, fullDepth, 0)
    const flap = (pos, otherEnd, out, length, angle) => {
      const normal = [out[0] * Math.cos(angle) * length, Math.sin(angle) * length, out[1] * Math.cos(angle) * length]
      const place = [pos, otherEnd, [otherEnd[0] + normal[0], otherEnd[1] + normal[1], otherEnd[2] + normal[2]], [
        pos[0] + normal[0],
        pos[1] + normal[1],
        pos[2] + normal[2]
      ]]
      geo.set(CERAMIC, kraft, PAINTED).quad(place[0], place[1], place[2], place[3], null)
      geo.set(CERAMIC, inside, PAINTED).quad(place[3], place[2], place[1], place[0], null)
    }
    const list = Math.min(fullDepth, .16)
    flap([-fullWidth, fullHeight, fullDepth], [fullWidth, fullHeight, fullDepth], [0, 1], list, dice.between(-1.2, .5))
    flap([fullWidth, fullHeight, -fullDepth], [-fullWidth, fullHeight, -fullDepth], [0, -1], list,
      dice.between(.9, 1.5))
    flap([fullWidth, fullHeight, fullDepth], [fullWidth, fullHeight, -fullDepth], [1, 0], list * .8,
      dice.between(-1.3, -.7))
    flap([-fullWidth, fullHeight, -fullDepth], [-fullWidth, fullHeight, fullDepth], [-1, 0], list * .8,
      dice.between(-1.3, -.7))
    const count = Math.max(1, Math.floor(fullWidth * 2 / .11))
    const rows = Math.max(1, Math.floor(fullDepth * 2 / .12))
    const cloth = dice.chance(.4)
    const tint = dice.pick([[.4, .1, .07], [.1, .2, .26], [.4, .36, .28], [.1, .18, .1]])
    if (cloth) {
      for (let i = 0; i < 3; i++) {
        geo.set(FABRIC, tint.map(v => v * dice.between(.8, 1.2)), PAINTED).slab(-fullWidth + .01,
          .01 + i * fullHeight * .22, -fullDepth + .01, fullWidth - .01, .005 + (i + 1) * fullHeight * .22,
          fullDepth - .01, .012)
      }
    } else {
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < rows; j++) {
          if (dice.chance(.65)) {
            const x = -fullWidth + (i + .5) * fullWidth * 2 / count
            const z = -fullDepth + (j + .5) * fullDepth * 2 / rows
            const level = fullHeight * dice.between(.6, .85)
            geo.set(MATERIAL.STEEL, [1, 1, .95], { rust: .4, grow: .05 }).cyl([x, .006, z], [x, level, z], .042, .042,
              12).set(
                CERAMIC,
                tint,
                PAINTED
              ).cyl([x, .02, z], [x, level - .012, z], .0428, .0428, 12, false)
          }
        }
      }
    }
  }
  const width = Math.min(.1, fullWidth * .7)
  const height = width * .72
  const u = dice.between(-fullWidth + width / 2 + .012, fullWidth - width / 2 - .012)
  const v = fullHeight * dice.between(.2, .32) + height / 2
  geo.set(PAPER, [.95, .9, .76], { rust: 0, grow: .1, variant: dice.whole(0, 2) }).slab(u - width / 2, v - height / 2,
    fullDepth, u + width / 2, v + height / 2, fullDepth + .0012, 0)
  // what somebody wrote on it
  if (say || dice.chance(.6)) {
    const words = say || dice.pick(SAY)
    const thick = Math.min(.05, fullHeight * .18, fullWidth * 1.5 / words.length / .52)
    geo.push().move(0, 0, 0).rotZ(dice.between(-.03, .03))
    text(geo, words, 0, fullHeight * .74, fullDepth + .0014, thick, kraft, { ink: 1, pad: 0 })
    geo.pop()
  }
}
