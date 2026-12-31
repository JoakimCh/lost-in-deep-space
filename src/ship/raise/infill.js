// The wall over and under a door or a window. It goes on with the bands of the wall beside it: the steel skirting, the
// dark paint to the shoulder, the light paint, the bare steel at the top. In a tiled room it is tiled.
import { MATERIAL, TILED as PITCH } from '../geo.js'

const { PANEL, STEEL, TILE } = MATERIAL

// where the plates of a wall end, from the floor up
export function bandsOf({ big, fullHeight, lining, style }) {
  return lining && big
    ? [0, 2.2, LINED, 6.3, fullHeight]
    : fullHeight > 9
    ? [0, .3, 2.2, 5.2, 9, 13, fullHeight]
    : big
    ? [0, .3, 2.2, 4.2, 6.3, fullHeight]
    : !lining && style[1] === TILE
    ? [0, PITCH * 2, PITCH * 7, PITCH * 15, fullHeight]
    : [0, .28, 1.12, 2.35, fullHeight]
}

// how high people covered the walls of a hall
export const LINED = 4.2

// the two colours meet here
export const shoulder = big => big ? 2.4 : 1.3

// from x0 to x1 and from bottom to top. plain: what it is made of where people put something over the bare wall
export function infill(build, x0, x1, bottom, top, { plain = build.over, rust = .55, bevel = .01 } = {}) {
  const { geo, thick, big, lining, style, duo, wallTint, TILED } = build
  if (lining) {
    // in a hall people only covered the lowest part
    const covered = big ? Math.min(top, LINED) : top
    if (covered - bottom > .04) geo.set(...plain, { rust }).slab(x0, bottom, 0, x1, covered, thick, bevel)
    if (top - covered < .04) return
    bottom = Math.max(bottom, covered)
  }
  const tiled = !lining && style[1] === TILE
  const bands = bandsOf(build)
  const ends = [bottom, ...bands.filter(y => y > bottom + .04 && y < top - .04), top]
  for (let i = 0; i < ends.length - 1; i++) {
    const middle = (ends[i] + ends[i + 1]) / 2
    const band = bands.findLastIndex(y => y < middle)
    if (band === 0) {
      geo.set(STEEL, [.8, .8, .8], { rust: .8, grow: .8 }).slab(x0, ends[i], 0, x1, ends[i + 1], thick + .015, bevel)
      continue
    }
    if (tiled) geo.set(TILE, TILED?.wall || wallTint, { rust })
    else if (band === bands.length - 2 && !duo) geo.set(STEEL, [1, 1, 1], { rust })
    else geo.set(PANEL, duo ? duo[bands[band + 1] < shoulder(big) ? 0 : 1] : wallTint, { rust })
    geo.slab(x0, ends[i], 0, x1, ends[i + 1], thick, tiled ? 0 : bevel)
  }
}
