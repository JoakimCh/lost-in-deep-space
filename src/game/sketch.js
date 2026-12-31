// The sketchbook. The picture on screen is turned into a pencil drawing: lines where the light changes, hatching laid
// by tone. Tones are ranked, not
// measured, so a dark hall still leaves half the paper bare. Kept apart from the save, which is written every few
// seconds.
import { saveKey } from './game.js'

const W = 440
const H = 293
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
  let b = book().filter(p => p.id !== page.id)
  b.push(page)
  b = b.slice(-MAX)
  for (;;) {
    try {
      localStorage.setItem(key(), JSON.stringify(b))
      return b.length
    } catch {
      if (b.length < 2) return 0
      b.shift()
    }
  }
}

const smooth = (a, b, v) => {
  v = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return v * v * (3 - 2 * v)
}

export async function pencil(R) { // call right after a frame has been drawn
  const D = await R.photo(W, H)
  const c = document.createElement('canvas')
  const x = c.getContext('2d')
  c.width = W
  c.height = H
  const N = W * H
  const L = new Float32Array(N)
  const T = new Float32Array(N)
  const bins = new Uint32Array(1024)
  for (let i = 0; i < N; i++) {
    L[i] = Math.sqrt((D[i * 4] * .3 + D[i * 4 + 1] * .59 + D[i * 4 + 2] * .11) / 255)
  }
  const blur = (a, r) => {
    const o = new Float32Array(N)
    const q = new Float32Array(N)
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        let s = 0
        for (let d = -r; d <= r; d++) s += a[j * W + Math.min(W - 1, Math.max(0, i + d))]
        o[j * W + i] = s / (2 * r + 1)
      }
    }
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        let s = 0
        for (let d = -r; d <= r; d++) s += o[Math.min(H - 1, Math.max(0, j + d)) * W + i]
        q[j * W + i] = s / (2 * r + 1)
      }
    }
    return q
  }
  // 0 brightest, 1 darkest
  const A = blur(L, 1)
  const B = blur(blur(L, 3), 3)
  for (let i = 0; i < N; i++) bins[Math.min(1023, B[i] * 1023 | 0)]++
  let sum = 0
  const rank = Float32Array.from(bins, n => (sum += n) / N)
  for (let i = 0; i < N; i++) T[i] = 1 - rank[Math.min(1023, B[i] * 1023 | 0)]
  const G = new Float32Array(N)
  const gb = new Uint32Array(1024)
  let top = 1e-4
  for (let j = 1; j < H - 1; j++) {
    for (let i = 1; i < W - 1; i++) {
      const p = j * W + i
      const gx = A[p + 1] * 2 - A[p - 1] * 2 + A[p - W + 1] - A[p - W - 1] + A[p + W + 1] - A[p + W - 1]
      const gy = A[p + W] * 2 - A[p - W] * 2 + A[p + W - 1] - A[p - W - 1] + A[p + W + 1] - A[p - W + 1]
      G[p] = Math.hypot(gx, gy) / (.12 + B[p])
      if (G[p] > top) top = G[p]
    }
  }
  // the strongest eighth of the picture becomes line
  for (let i = 0; i < N; i++) gb[Math.min(1023, G[i] / top * 1023 | 0)]++
  let s = 0
  let e = 1023
  while (e > 1 && (s += gb[e]) < N * .13) e--
  const cut = e / 1023 * top
  const grain = (i, j) => {
    const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const wob = (i, j) => Math.sin(i * .021 + j * .013) * 2.2 + Math.sin(j * .037 - i * .009) * 1.6
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const p = j * W + i
      const t = T[p]
      const n = grain(i, j)
      const u = wob(i, j)
      const hatch = (a, f, lo, hi) => smooth(.25, .95, Math.sin(a * f)) * smooth(lo, hi, t)
      let v = 0
      v += hatch(i * .75 + j + u, 1.35, .46, .8) * .42
      v += hatch(i - j * .55 + u, 1.45, .68, .95) * .42
      v += hatch(i * .15 + j + u * 1.4, 1.7, .84, 1) * .4
      v += smooth(.55, 1, t) * .16
      v += smooth(cut * .55, cut * 1.7, G[p]) * .78
      // the drawing stops short of the edge of the page
      const m = Math.min(i, W - 1 - i, j, H - 1 - j)
      const edge = smooth(4, 26, m + (n - .5) * 9 + u * 2)
      v = Math.min(.93, v * (.62 + n * .55)) * edge
      const g = 1 - (grain(j, i) - .5) * .035
      D[p * 4] = (228 - 188 * v) * g
      D[p * 4 + 1] = (219 - 181 * v) * g
      D[p * 4 + 2] = (196 - 156 * v) * g
      D[p * 4 + 3] = 255
    }
  }
  x.putImageData(new ImageData(D, W, H), 0, 0)
  return c.toDataURL('image/jpeg', .6)
}
