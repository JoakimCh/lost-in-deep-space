// The sketchbook. The picture on screen is turned into a pencil drawing: lines where the light changes, hatching laid
// by tone. Tones are ranked, not
// measured, so a dark hall still leaves half the paper bare. Kept apart from the save, which is written every few
// seconds.
import { saveKey } from './game.js'

const WIDE = 440
const HIGH = 293
const MAX = 24
const key = () => saveKey() + '.book'

export const book = () => {
  try {
    return JSON.parse(localStorage.getItem(key())) || []
  } catch {
    return []
  }
}

export const burn = () => {
  try {
    localStorage.removeItem(key())
  } catch {}
}

// one page per seat; the oldest go when there is no room
export function keep(page) {
  let to = book().filter(at => at.id !== page.id)
  to.push(page)
  to = to.slice(-MAX)
  for (;;) {
    try {
      localStorage.setItem(key(), JSON.stringify(to))
      return to.length
    } catch {
      if (to.length < 2) return 0
      to.shift()
    }
  }
}

const smooth = (low, high, v) => {
  v = Math.min(1, Math.max(0, (v - low) / (high - low)))
  return v * v * (3 - 2 * v)
}

export async function pencil(renderer) { // call right after a frame has been drawn
  const pixels = await renderer.photo(WIDE, HIGH)
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  canvas.width = WIDE
  canvas.height = HIGH
  const total = WIDE * HIGH
  const light = new Float32Array(total)
  const darkness = new Float32Array(total)
  const bins = new Uint32Array(1024)
  for (let i = 0; i < total; i++) {
    light[i] = Math.sqrt((pixels[i * 4] * .3 + pixels[i * 4 + 1] * .59 + pixels[i * 4 + 2] * .11) / 255)
  }
  const blur = (source, count) => {
    const out = new Float32Array(total)
    const rows = new Float32Array(total)
    for (let j = 0; j < HIGH; j++) {
      for (let i = 0; i < WIDE; i++) {
        let sum = 0
        for (let index = -count; index <= count; index++)
          sum += source[j * WIDE + Math.min(WIDE - 1, Math.max(0, i + index))]
        out[j * WIDE + i] = sum / (2 * count + 1)
      }
    }
    for (let j = 0; j < HIGH; j++) {
      for (let i = 0; i < WIDE; i++) {
        let sum = 0
        for (let index = -count; index <= count; index++)
          sum += out[Math.min(HIGH - 1, Math.max(0, j + index)) * WIDE + i]
        rows[j * WIDE + i] = sum / (2 * count + 1)
      }
    }
    return rows
  }
  // 0 brightest, 1 darkest
  const fine = blur(light, 1)
  const coarse = blur(blur(light, 3), 3)
  for (let i = 0; i < total; i++) bins[Math.min(1023, coarse[i] * 1023 | 0)]++
  let sum = 0
  const rank = Float32Array.from(bins, count => (sum += count) / total)
  for (let i = 0; i < total; i++) darkness[i] = 1 - rank[Math.min(1023, coarse[i] * 1023 | 0)]
  const edges = new Float32Array(total)
  const strengths = new Uint32Array(1024)
  let top = 1e-4
  for (let j = 1; j < HIGH - 1; j++) {
    for (let i = 1; i < WIDE - 1; i++) {
      const at = j * WIDE + i
      const slopeX = fine[at + 1] * 2 - fine[at - 1] * 2 + fine[at - WIDE + 1] - fine[at - WIDE - 1] +
        fine[at + WIDE + 1] - fine[at + WIDE - 1]
      const slopeY = fine[at + WIDE] * 2 - fine[at - WIDE] * 2 + fine[at + WIDE - 1] - fine[at - WIDE - 1] +
        fine[at + WIDE + 1] - fine[at - WIDE + 1]
      edges[at] = Math.hypot(slopeX, slopeY) / (.12 + coarse[at])
      if (edges[at] > top) top = edges[at]
    }
  }
  // the strongest eighth of the picture becomes line
  for (let i = 0; i < total; i++) strengths[Math.min(1023, edges[i] / top * 1023 | 0)]++
  let taken = 0
  let least = 1023
  while (least > 1 && (taken += strengths[least]) < total * .13) least--
  const cut = least / 1023 * top
  const grain = (i, j) => {
    const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const wob = (i, j) => Math.sin(i * .021 + j * .013) * 2.2 + Math.sin(j * .037 - i * .009) * 1.6
  for (let j = 0; j < HIGH; j++) {
    for (let i = 0; i < WIDE; i++) {
      const at = j * WIDE + i
      const tone = darkness[at]
      const count = grain(i, j)
      const u = wob(i, j)
      const hatch = (source, factor, low, high) => smooth(.25, .95, Math.sin(source * factor)) * smooth(low, high, tone)
      let v = 0
      v += hatch(i * .75 + j + u, 1.35, .46, .8) * .42
      v += hatch(i - j * .55 + u, 1.45, .68, .95) * .42
      v += hatch(i * .15 + j + u * 1.4, 1.7, .84, 1) * .4
      v += smooth(.55, 1, tone) * .16
      v += smooth(cut * .55, cut * 1.7, edges[at]) * .78
      // the drawing stops short of the edge of the page
      const margin = Math.min(i, WIDE - 1 - i, j, HIGH - 1 - j)
      const edge = smooth(4, 26, margin + (count - .5) * 9 + u * 2)
      v = Math.min(.93, v * (.62 + count * .55)) * edge
      const paper = 1 - (grain(j, i) - .5) * .035
      pixels[at * 4] = (228 - 188 * v) * paper
      pixels[at * 4 + 1] = (219 - 181 * v) * paper
      pixels[at * 4 + 2] = (196 - 156 * v) * paper
      pixels[at * 4 + 3] = 255
    }
  }
  pen.putImageData(new ImageData(pixels, WIDE, HIGH), 0, 0)
  return canvas.toDataURL('image/jpeg', .6)
}
