// Furniture under sheets, each with its own shape under the cloth.
import { MATERIAL } from './geo.js'

const { FABRIC } = MATERIAL
const TAU = Math.PI * 2

const smooth = (from, to, distance) => {
  const share = Math.max(0, Math.min(1, (distance - from) / (to - from)))
  return share * share * (3 - 2 * share)
}

// Each thing is a few boxes [x, z, half width, half depth, height]; the cloth hangs from the highest it can reach
const UNDER = [
  // an armchair
  [[0, .06, .34, .32, .5], [0, -.3, .38, .08, 1.02], [-.4, .02, .06, .33, .67], [.4, .02, .06, .33, .67]],
  // a sofa
  [[0, .06, .84, .34, .46], [0, -.32, .88, .08, .9], [-.88, .02, .07, .34, .64], [.88, .02, .07, .34, .64]],
  [[0, 0, .15, .15, 1.62], [0, 0, .19, .19, .1]], // a standing lamp
  // a table with a chair upside down on it
  [[0, 0, .62, .4, .76], [.05, -.14, .02, .02, 1.24], [.42, -.14, .02, .02, 1.22], [.05, .2, .02, .02, 1.2], [.42, .2,
    .02, .02, 1.24]],
  [[0, -.16, .72, .16, 1.26], [0, .16, .68, .14, .74]], // a piano
  [[0, 0, .24, .16, 1.98], [0, 0, .29, .2, .3]], // a tall clock
  [[0, 0, .46, .22, .84], [.2, 0, .1, .1, 1.3]] // a chest of drawers with a lamp on it
]

export function covered(site, dice, kind) {
  const { geo } = site
  const boxes = UNDER[kind]
  const phase = [dice.between(0, 6), dice.between(0, 6), dice.between(0, 6)]
  const stepsU = 84
  const rows = 30
  const hem = dice.between(.015, .05)
  const tint = dice.between(1.15, 1.45)
  const heightAt = (x, z) => {
    let height = 0
    for (const [middleX, middleZ, halfWide, halfDeep, y] of boxes) {
      const distance = Math.hypot(Math.max(0, Math.abs(x - middleX) - halfWide),
        Math.max(0, Math.abs(z - middleZ) - halfDeep))
      const swell = .07 + .13 * y
      height = Math.max(height,
        y * (1 - smooth(-.02, swell + .03, distance) * .55 - .45 * Math.min(1, distance / (swell + .05))))
    }
    return height
  }
  const tops = Array.from({ length: stepsU }, (_, i) => {
    const from = i / stepsU * TAU
    const cosine = Math.cos(from)
    const sine = Math.sin(from)
    const fold = .5 + .5 * Math.sin(from * 11 + phase[0] + Math.sin(from * 3 + phase[1]) * 1.3)
    const place = []
    let wide = 1.9
    while (wide > .1 && heightAt(cosine * wide, sine * wide) < hem) wide -= .01
    for (let j = 0; j <= 60; j++) {
      const width = wide * j / 60
      place.push([width, heightAt(cosine * width, sine * width)])
    }
    const walked = [0]
    for (let j = 1; j <= 60; j++) {
      walked.push(walked[j - 1] + Math.hypot(place[j][0] - place[j - 1][0], place[j][1] - place[j - 1][1]))
    }
    const row = []
    let piece = 0
    for (let j = 0; j <= rows; j++) {
      const want = walked[60] * j / rows
      while (piece < 59 && walked[piece + 1] < want) piece++
      const share = (want - walked[piece]) / (walked[piece + 1] - walked[piece] || 1)
      const x = place[piece][0] + (place[piece + 1][0] - place[piece][0]) * share
      const y = place[piece][1] + (place[piece + 1][1] - place[piece][1]) * share
      const low = 1 - Math.min(1, y / .8)
      row.push([x + (.015 + .09 * low) * fold * (j / rows) + .012 * Math.sin(from * 23 + phase[2]) * low,
        Math.max(.008, y + .012 * Math.sin(x * 17 + from * 5 + phase[1]) * (1 - low) * (j / rows))])
    }
    return row
  })
  const at = (i, j) => {
    const pos = tops[((i % stepsU) + stepsU) % stepsU][j]
    const from = i / stepsU * TAU
    return [Math.cos(from) * pos[0], pos[1], Math.sin(from) * pos[0]]
  }
  const mix = (from, to, share) => from.map((v, index) => v + (to[index] - v) * share)
  const firstVertex = geo.vertexCount
  geo.set(FABRIC, [tint, tint * .97, tint * .87], { rust: .1, grow: .12 }).sheet(stepsU, rows, (u, v) => {
    const x = u * stepsU
    const y = v * rows
    const i = Math.floor(x)
    const j = Math.min(rows - 1, Math.floor(y))
    const partX = x - i
    const factor = y - j
    return mix(mix(at(i, j), at(i + 1, j), partX), mix(at(i, j + 1), at(i + 1, j + 1), partX), factor)
  })
  geo.weave(firstVertex, 14, 5)
  const was = geo.solid
  geo.solid = true
  for (const [x, z, width, depth, y] of boxes) {
    if (width > .1) geo.hit(x, y / 2, z, width * 2 + .06, y, depth * 2 + .06)
  }
  geo.solid = was
  return Math.max(...boxes.map(box => box[4]))
}
