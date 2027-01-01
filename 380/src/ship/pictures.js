// Fetches a poster picture, once, and hands it over worn. Browser and worker only (sheets.js does the wearing and runs
// anywhere).
import { wearSheet } from './sheets.js'

// the address comes from outside: the worker is packed into the main file and does not know where it lies
const fetched = new Map()

const pixels = (url, width, height) => {
  const key = url + width
  if (!fetched.has(key)) {
    if (fetched.size > 5) fetched.delete(fetched.keys().next().value)
    fetched.set(key, (async () => {
      const answer = await fetch(url)
      if (!answer.ok) throw new Error('No picture ' + url)
      const bitmap = await createImageBitmap(await answer.blob())
      const offscreenCanvas = new OffscreenCanvas(width, height)
      const pen = offscreenCanvas.getContext('2d', { willReadFrequently: true })
      pen.imageSmoothingQuality = 'high'
      pen.drawImage(bitmap, 0, 0, width, height)
      bitmap.close()
      return pen.getImageData(0, 0, width, height).data
    })())
    fetched.get(key).catch(() => fetched.delete(key))
  }
  return fetched.get(key)
}

export const makeSheet = async sheet => ({ sheet: sheet.tag, width: sheet.width, height: sheet.width * 1.5,
  ...wearSheet(await pixels(sheet.url, sheet.width, sheet.width * 1.5), sheet.width, sheet.width * 1.5, sheet.level,
    sheet.seed, sheet.low) })
