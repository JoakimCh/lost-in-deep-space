// A poster as it hangs there now: the clean picture, worn down by the seed. Its edge, round corners and tears are cut
// out of the sheet itself, so they stay sharp
// and the wall shows behind them; folds, fading, stains and rubbed spots go into its own small texture. Runs in the
// worker.
import { Geo, MATERIAL } from './geo.js'
import { SHEET } from './posters.js'
import { Dice } from '../lib/chance.js'

// edge: how ragged. corner: how round. fold, scuff, fade, stain, brown: 0 to 1. tears: how many. curl: how far a loose
// corner has come off the wall, metres
const WEAR = {
  kept: { edge: .0015, corner: .008, fold: 0, scuff: .08, fade: .03, stain: .05, brown: .08, tears: 0, curl: .006,
    count: 90 },
  worn: { edge: .005, corner: .026, fold: .55, scuff: .42, fade: .15, stain: .35, brown: .4, tears: 2, curl: .022,
    count: 200 },
  foul: { edge: .011, corner: .055, fold: .9, scuff: .85, fade: .28, stain: .95, brown: .9, tears: 5, curl: .045,
    count: 320 }
}

const PIXELS = 256

const smooth = (from, to, x) => {
  const share = x <= from ? 0 : x >= to ? 1 : (x - from) / (to - from)
  return share * share * (3 - 2 * share)
}

let tile = null

// one soft field that repeats, 0 to 1, eight waves across. Everything below reads it at its own place and size
function noise() {
  if (tile) return tile
  const dice = new Dice(9001)
  const field = new Float32Array(PIXELS * PIXELS)
  for (let innerIndex = 0, number = 8, index = 1; innerIndex < 4; innerIndex++, number *= 2, index /= 2) {
    const grid = Float32Array.from({ length: number * number }, () => dice.random())
    for (let y = 0; y < PIXELS; y++) {
      for (let x = 0; x < PIXELS; x++) {
        const u = x / PIXELS * number
        const v = y / PIXELS * number
        const i = u | 0
        const j = v | 0
        const shareX = smooth(0, 1, u - i)
        const shareY = smooth(0, 1, v - j)
        const row = (j + 1) % number * number
        const column = (i + 1) % number
        field[y * PIXELS + x] += index *
          ((grid[j * number + i] * (1 - shareX) + grid[j * number + column] * shareX) * (1 - shareY) +
            (grid[row + i] * (1 - shareX) + grid[row + column] * shareX) * shareY)
      }
    }
  }
  let lower = 9
  let upper = -9
  for (const index of field) {
    if (index < lower) lower = index
    if (index > upper) upper = index
  }
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - lower) / (upper - lower)
  return tile = field
}

export function wearSheet(src, fullWidth, fullHeight, level, seed, low) { // src: RGBA, fullWidth x fullHeight
  const wear = WEAR[level]
  const dice = new Dice(seed)
  const otherField = noise()
  const aspect = fullHeight / fullWidth
  const field = freq => {
    const offX = dice.between(0, PIXELS)
    const offY = dice.between(0, PIXELS)
    const scale = freq * PIXELS / 8
    return (u, v) => {
      const x = offX + u * scale
      const y = offY + v * scale
      const i = Math.floor(x)
      const j = Math.floor(y)
      const shareX = x - i
      const shareY = y - j
      const firstIndex = i & 255
      const lastIndex = i + 1 & 255
      const row0 = (j & 255) << 8
      const row1 = (j + 1 & 255) << 8
      return (otherField[row0 + firstIndex] * (1 - shareX) + otherField[row0 + lastIndex] * shareX) * (1 - shareY) +
        (otherField[row1 + firstIndex] * (1 - shareX) + otherField[row1 + lastIndex] * shareX) * shareY
    }
  }
  const noise9 = field(9)
  const fineNoise = field(50)
  const damp = field(3)
  const ring = field(2.2)
  const near = field(12)
  const foot = field(6)
  const fade = field(2)
  const bend = field(8)
  const crack = field(30)
  const scuff = field(40)
  const jag = field(25)
  const corners = [0, 1, 2, 3].map(() => wear.corner * dice.between(.5, 1.6))
  const table = Array.from({ length: wear.tears },
    () => ({ size: dice.whole(0, 3), at: dice.between(.12, .88), long: dice.between(.04, .13),
      wide: dice.between(.006, .016), a: dice.between(-.5, .5) }))
  const foldX = .5 + dice.between(-.015, .015)
  const foldY = aspect * (.5 + dice.between(-.01, .01))
  const lift = wear.curl * dice.between(.5, 1.2)
  // how far in from the edge of the paper, in widths of it; below 0 there is none
  const inside = (u, v) => {
    const corner = corners[(u > .5 ? 1 : 0) + (v > aspect / 2 ? 2 : 0)]
    const x = Math.min(u, 1 - u)
    const y = Math.min(v, aspect - v)
    let distance = x < corner && y < corner ? corner - Math.hypot(corner - x, corner - y) : Math.min(x, y)
    distance -= wear.edge * (noise9(u, v) * 1.2 + fineNoise(u, v) * .8)
    for (const tear of table) {
      const scale = tear.size === 0 ? v : tear.size === 1 ? aspect - v : tear.size === 2 ? u : 1 - u
      const at = tear.size < 2 ? u : v / aspect
      if (scale < tear.long) {
        distance = Math.min(distance,
          Math.abs(at - tear.at - scale * tear.a + (jag(u, v) - .5) * .03) - tear.wide * (1 - scale / tear.long))
      }
    }
    return distance
  }
  const out = new Uint8Array(fullWidth * fullHeight * 4)
  for (let y = 0, i = 0; y < fullHeight; y++) {
    for (let x = 0; x < fullWidth; x++, i += 4) {
      const u = (x + .5) / fullWidth
      const v = (y + .5) / fullWidth
      const depth = Math.max(0, inside(u, v))
      let radius = src[i] / 255
      let innerGreen = src[i + 1] / 255
      let innerBlue = src[i + 2] / 255
      const mix = (red, green, blue, share) => {
        radius += (red - radius) * share
        innerGreen += (green - innerGreen) * share
        innerBlue += (blue - innerBlue) * share
      }
      const gray = (radius + innerGreen + innerBlue) / 3 * .55
      mix(gray + .42, gray + .41, gray + .38, wear.fade * (.7 + .6 * fade(u, v)))
      const ringEdge = (ring(u, v) - .55) / .012
      const stain = Math.min(.85,
        (depth < .4 ? .75 * wear.brown * Math.exp(-depth / (.018 + .05 * wear.brown)) * (.5 + .8 * near(u, v)) : 0) +
          wear.stain *
            (.34 * smooth(.52, .78, damp(u, v)) + (ringEdge * ringEdge < 9 ? .3 * Math.exp(-ringEdge * ringEdge) : 0) +
              .45 * smooth(aspect * .55, aspect, v) * foot(u, v)))
      radius *= 1 - stain * .38
      innerGreen *= 1 - stain * .53
      innerBlue *= 1 - stain * .7
      // ink breaks along the folds, one side catches the light
      if (wear.fold) {
        for (let index = 0; index < 2; index++) {
          const fold = (index ? v - foldY : u - foldX) + (bend(u, v) - .5) * .006
          if (fold > .08 || fold < -.08) continue
          if (fold < .008 && fold > -.008) {
            mix(.88, .84, .73, wear.fold * .8 * Math.exp(-((fold / .0024) ** 2)) * smooth(.25, .6, crack(u, v)))
          }
          const scale = 1 + wear.fold * .1 * Math.sign(fold) * Math.exp(-Math.abs(fold) / .02)
          radius *= scale
          innerGreen *= scale
          innerBlue *= scale
        }
      }
      // rubbed to bare paper; torn paper is paler along the edge
      mix(.88, .84, .73,
        .75 * smooth(0, .06, scuff(u, v) - 1.02 + wear.scuff * (.2 + (depth < .3 ? .3 * Math.exp(-depth / .05) : 0))))
      if (wear.edge > .003 && depth < .012) mix(.93, .89, .79, .6 * Math.exp(-((depth / .0035) ** 2)))
      out[i] = Math.min(255, radius * 255)
      out[i + 1] = Math.min(255, innerGreen * 255)
      out[i + 2] = Math.min(255, innerBlue * 255)
      out[i + 3] = 255
    }
  }
  // The sheet: rings from the cut edge inwards, then a fan to the middle. Two pins hold it at the top, one below; the
  // fourth corner has come loose
  const geo = new Geo(new Dice(1))
  const count = low ? wear.count >> 1 : wear.count
  const [width, height] = SHEET
  const AROUND = 2 * (1 + aspect)
  const RINGS = [0, .05, .13, .3]
  const z = (u, v) => {
    const curl = Math.max(0, 1 - Math.hypot(1 - u, aspect - v) / .42)
    return .0015 + lift * curl * curl
  }
  const put = (u, v) => {
    const STEP = .01
    const slopeX = (z(u + STEP, v) - z(u - STEP, v)) / (2 * STEP * width)
    const slopeY = -(z(u, v + STEP) - z(u, v - STEP)) / (2 * STEP * width)
    const distance = Math.hypot(slopeX, slopeY, 1)
    geo.vertex([(u - .5) * width, height / 2 - v * width, z(u, v)], [-slopeX / distance, -slopeY / distance,
      1 / distance], u, v / aspect)
  }
  geo.solid = false
  geo.dirt = 20
  geo.set(MATERIAL.PAPER, [1, 1, 1], { variant: 40, rust: .3, grow: .1 })
  for (let i = 0; i < count; i++) {
    let along = i / count * AROUND
    let u
    let v
    if (along < 1) {
      ;[u, v] = [along, 0]
    } else if ((along -= 1) < aspect) {
      ;[u, v] = [1, along]
    } else if ((along -= aspect) < 1) {
      ;[u, v] = [1 - along, aspect]
    } else {
      ;[u, v] = [0, aspect - (along - 1)]
    }
    let inward = 0
    while (inward < .29 && inside(u + (.5 - u) * inward, v + (aspect / 2 - v) * inward) < 0) inward += .002
    for (const innerRing of RINGS) {
      const ring = Math.max(inward, innerRing)
      put(u + (.5 - u) * ring, v + (aspect / 2 - v) * ring)
    }
  }
  const ringCount = RINGS.length
  const mid = geo.vertexCount
  put(.5, aspect / 2)
  for (let i = 0; i < count; i++) {
    const corner = i * ringCount
    const nextCorner = (i + 1) % count * ringCount
    for (let column = 0; column < ringCount - 1; column++) {
      geo.tri(corner + column, corner + column + 1, nextCorner + column)
      geo.tri(nextCorner + column, corner + column + 1, nextCorner + column + 1)
    }
    geo.tri(corner + ringCount - 1, mid, nextCorner + ringCount - 1)
  }
  return { pix: out, geo: geo.finish() }
}
