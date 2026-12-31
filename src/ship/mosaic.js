// A picture laid in tiles high on the wall of the baths: a whale and her calf under the waves. Some of it has come
// down.
import { MATERIAL } from './geo.js'
import { diceFor, numberOf } from '../lib/chance.js'

const { CERAMIC } = MATERIAL
const PAINTED = { rust: 0, grow: .1, variant: 4 }
const SMOOTH = { rust: 0, grow: .05, variant: 2 }

const soft = (from, to, x) => {
  const share = Math.max(0, Math.min(1, (x - from) / (to - from)))
  return share * share * (3 - 2 * share)
}

const NAVY = [.045, .075, .13]
const BACK = [.07, .12, .19]
const SIDE = [.13, .2, .28]
const CREAM = [.9, .84, .68]
const FOAM = [.95, .95, .88]
const SUN = [.92, .5, .16]
const SAND = [.6, .43, .2]
const WEED = [.2, .42, .24]
const FISH = [.88, .36, .16]
const SEA = [[.14, .42, .48], [.22, .56, .58], [.36, .68, .65], [.56, .8, .72]]

// its colour here, or nothing. Head towards -x, or +x when face is -1
function whale(x, y, cx, cy, size, face) {
  x = (x - cx) / size * face
  y = (y - cy) / size
  const share = x / 5 + .5
  if (share < -.02 || share > 1.16) return null
  const along = Math.max(0, Math.min(1, share))
  const thick = .8 * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - along / .26) ** 2.4)) * (1 - .9 * soft(.34, .98, along))
  const mid = .5 * along ** 3
  const dy = y - mid
  // the flukes
  const dx = x - 2.25
  const away = Math.abs(y - .47)
  if (dx > 0 && away < .06 + dx * 1.15 && dx < .34 + away * .55 && away < .78) return NAVY
  // the fin
  const finX = x + .55 - (y + .72) * -.55
  const finY = y + .85
  if ((finX / .3) ** 2 + (finY / .52) ** 2 < 1 && dy < -.1) return NAVY
  if (share < 0 || share > 1 || Math.abs(dy) > thick) return null
  if (Math.hypot(x + 1.55, dy + .02) < .085) return FOAM
  if (Math.hypot(x + 1.55, dy + .02) < .16) return NAVY
  if (along < .2 && Math.abs(dy + .2 + along * .5) < .045) return NAVY
  if (dy < -.34 * thick - .05 && along < .6) {
    return Math.floor((dy + 2) / .14) & 1 ? CREAM : CREAM.map(v => v * .82)
  }
  return dy > thick * .35 ? BACK : SIDE
}

// on a wall: middle of its lower edge at the origin, looking along +z
export function mosaic(geo, seed, len, high) {
  const dice = diceFor('mosaic', seed)
  const cur = geo.low ? .145 : .092
  const total = Math.floor(len / cur)
  const rows = Math.floor(high / cur)
  const x0 = -total * cur / 2
  const MARGIN = 2
  const side = dice.chance(.5) ? 1 : -1
  const pos = [dice.between(0, 6), dice.between(0, 6), dice.between(0, 6)]
  const sun = side * len * .3
  const fullHeight = rows * cur
  const was = geo.solid
  geo.solid = false
  const shoal = Array.from({ length: 9 },
    () => [-side * len * .33 + dice.between(-.9, .9), fullHeight * .56 + dice.between(-.35, .35)])
  const gone = (x, y) =>
    Math.sin(x * 1.3 + pos[0]) + Math.sin(y * 2.1 + pos[1] + x * .7) + .8 * Math.sin(x * 3.7 - y * 2.9 + pos[2]) +
    .5 * Math.sin(x * 9 + y * 7)
  const at = (x, y) => { // the drawing, in metres from the middle of the lower edge
    const top = fullHeight - .62 + .07 * Math.sin(x * 2.1) + .05 * Math.sin(x * 4.7 + 1)
    if (y > top + .1) {
      const distance = Math.hypot(x - sun, y - (fullHeight - .6))
      return distance < .34
        ? SUN
        : distance < .43
        ? CREAM
        : distance < .52
        ? SUN.map((v, i) => v * .5 + CREAM[i] * .5)
        : [.8, .78, .64]
    }
    if (y > top) return FOAM
    const big = whale(x, y, side * len * .08, fullHeight * .47, Math.min(1.02, len / 9), side)
    if (big) return big
    const calf = whale(x, y, side * len * -.3, fullHeight * .32, Math.min(.36, len / 25), side)
    if (calf) return calf
    for (const [u, v] of shoal) {
      const farX = (x - u) * side
      const place = y - v
      if ((farX / .13) ** 2 + (place / .062) ** 2 < 1 ||
        farX > .1 && farX < .22 && Math.abs(place) < (farX - .08) * .7)
      {
        return FISH
      }
    }
    const bed = .34 + .1 * Math.sin(x * 1.1 + pos[0])
    if (y < bed) return y > bed - .1 ? CREAM : SAND
    const weed = Math.sin(x * 3.3 + pos[1]) > .72 && y < bed + .75 + .3 * Math.sin(x * 11) &&
      Math.abs(((x + .06 * Math.sin(y * 6)) * 3.2 % 1 + 1) % 1 - .5) < .24
    if (weed) return WEED
    return SEA[Math.max(0, Math.min(3, Math.floor(y / top * 3.6 + .35 * Math.sin(x * 1.7 + y * 2.2) + .1)))]
  }
  geo.set(CERAMIC, [.34, .33, .3], PAINTED).slab(x0 - .05, -.05, 0, -x0 + .05, fullHeight + .05, .022, .004)
  geo.set(CERAMIC, [.62, .6, .54], PAINTED)
  for (const [step, index, width, height] of [[x0 - .09, -.09, -x0 + .09, -.04], [x0 - .09, fullHeight + .04, -x0 + .09,
    fullHeight + .09], [x0 - .09, -.04, x0 - .04, fullHeight + .04], [-x0 + .04, -.04, -x0 + .09, fullHeight + .04]])
  {
    geo.slab(step, index, 0, width, height, .04, .006)
  }
  let down = 0
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < total; i++) {
      const x = x0 + (i + .5) * cur
      const y = (j + .5) * cur
      const number = numberOf('mosaic stone', seed, i, j)
      const roll = number % 1000 / 1000
      const loose = gone(x, y)
      if (loose > 2.45 || loose > 2.05 && roll < .5 || roll < .004) {
        down++
        continue
      }
      const rim = Math.min(i, j, total - 1 - i, rows - 1 - j)
      const color = rim < MARGIN ? ((i + j) & 1 ? [.1, .22, .36] : CREAM) : at(x, y)
      const shade = .84 + .3 * ((number >>> 10) % 100) / 100
      const half = cur * .45
      const z = .0245
      geo.set(CERAMIC, color.map(v => v * shade), SMOOTH).quad([x - half, y - half, z], [x + half, y - half, z], [
        x + half,
        y + half,
        z
      ], [x - half, y + half, z], [((number >>> 3) % 17 - 8) * .006, ((number >>> 7) % 17 - 8) * .006, 1])
    }
  }
  geo.solid = was
  return down
}
