// Fetches a poster picture, once, and hands it over worn. Browser and worker only (sheets.js does the wearing and runs
// anywhere).
import { wearSheet } from './sheets.js'

// the address comes from outside: the worker is packed into the main file and does not know where it lies
const had = new Map()

const pixels = (url, W, H) => {
  const k = url + W
  if (!had.has(k)) {
    if (had.size > 5) had.delete(had.keys().next().value)
    had.set(k, (async () => {
      const f = await fetch(url)
      if (!f.ok) throw new Error('No picture ' + url)
      const b = await createImageBitmap(await f.blob())
      const c = new OffscreenCanvas(W, H)
      const x = c.getContext('2d', { willReadFrequently: true })
      x.imageSmoothingQuality = 'high'
      x.drawImage(b, 0, 0, W, H)
      b.close()
      return x.getImageData(0, 0, W, H).data
    })())
    had.get(k).catch(() => had.delete(k))
  }
  return had.get(k)
}

export const makeSheet = async s => ({ sheet: s.tag, W: s.W, H: s.W * 1.5,
  ...wearSheet(await pixels(s.url, s.W, s.W * 1.5), s.W, s.W * 1.5, s.level, s.seed, s.low) })
